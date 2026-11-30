#!/usr/bin/env python3
"""Warn about three easy mistakes before publishing.

  1. a script changed but a file that imports it still asks for the same ?v=
  2. a building folder without a card on the home page
  3. a page asking for a file that is not there

It only reads files. It never changes anything and never fails a run. It reports only what it can
prove: names built while the page runs (template strings) are skipped, except the colouring files
listed by model.json and colors.json.

    python3 .claude/hooks/check_site.py          list what it finds
    ... --hook   as a Claude Code Stop hook, after work that changed the site: Claude is asked to
                 tell the user, once per session for each finding

"This work" is measured from where the branch left origin/main. In a shallow clone that point can be
unknown once main moves on; then only uncommitted and new files are seen.
"""
import json, os, re, sys, tempfile, time
from pathlib import Path

sys.dont_write_bytecode = True                      # no __pycache__ in the repository
sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_touch import ROOT, base_commit, changed_files, git

LOG = Path(tempfile.gettempdir()) / "site-check.log"
REF = re.compile(
    r"""(?P<kind>\bfrom\s*|\bimport\s*\(?\s*|\bnew\s+URL\(\s*|\bfetch\(\s*|(?<![\w-])(?:src|href)\s*=\s*)"""
    r"""(?P<q>["'])(?P<url>[^"'`\s${}<>]+)(?P=q)(?P<meta>\s*,\s*import\.meta\.url)?""")


def refs(name, text):
    """(target path from the repository root, ?query) for each local file that `name` asks for."""
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"(?m)^\s*(//|/\*|\*).*$", "", text)
    out = []
    for m in REF.finditer(text):
        kind, url = m["kind"].strip(), m["url"]
        if re.match(r"[a-zA-Z][\w+.-]*:|//|#|\?", url):
            continue                                  # web address, data:, mailto:, anchor
        if kind.startswith(("from", "import")) and not url.startswith((".", "/")):
            continue                                  # a library name from the importmap
        if kind.startswith("new") and not m["meta"]:
            continue
        if name.endswith(".js") and not kind.startswith(("from", "import", "new")):
            continue                                  # relative to a page we cannot know
        path, _, query = url.split("#")[0].partition("?")
        if not path:
            continue
        folder = "" if path.startswith("/") else os.path.dirname(name)
        target = os.path.normpath(os.path.join(folder, path.lstrip("/")))
        if target.startswith(".."):
            continue
        if path.endswith("/") or (ROOT / target).is_dir():
            target = os.path.normpath(os.path.join(target, "index.html"))
        out.append((target, query))
    return out


def site_files():
    for f in sorted(ROOT.rglob("*")):
        parts = f.relative_to(ROOT).parts
        if f.suffix in (".html", ".js", ".mjs") and f.is_file() and not {".git", ".claude"} & set(parts):
            yield f.relative_to(ROOT).as_posix(), f.read_text(errors="ignore")


def data_refs(folder):
    """Colouring files a page builds names for: (data file, wanted path or None if unreadable)."""
    out, data = [], {}
    for file in ("model.json", "colors.json"):
        path = ROOT / folder / file
        if path.is_file():
            try:
                data[file] = json.loads(path.read_text())
            except ValueError:
                out.append((file, None))
    try:
        colors = data.get("colors.json")
        for group in data.get("model.json", {}).get("groups", []):
            if group.get("tex"):
                out.append(("model.json", f"textures/{group['key']}.png"))
                if colors:
                    out.append(("model.json", f"textures-color/{group['key']}.png"))
        if colors:
            plain = {g["key"] for g in data.get("model.json", {}).get("groups", []) if not g.get("tex")}
            for key, swatch in colors.get("swatches", {}).items():
                if key in plain | {"ground"}:         # the page loads no other swatch
                    out.append(("colors.json", f"swatches/{swatch['file']}"))
            for piece in colors.get("standees", {}).values():
                out += [("colors.json", f"standees/{piece[k]}") for k in ("color", "bw")]
    except (AttributeError, KeyError, TypeError):
        pass                                          # a layout this check does not know
    return out


def findings():
    """[(key, message, made in this work)] and whether this work touched the site at all."""
    base = base_commit()
    changed = set(changed_files(base))
    existing = set(git("ls-tree", "-r", "--name-only", "-z", base).split("\0"))
    work = any(not n.startswith(".claude/") and n != "CLAUDE.md" for n in changed)
    found = {}
    pages = dict(site_files())

    # 1. same ?v= as before for a script that changed
    scripts = {n for n in changed & existing if n.endswith((".js", ".mjs")) and (ROOT / n).is_file()}
    for name, text in pages.items():
        if name not in existing:
            continue
        wanted = [r for r in refs(name, text) if r[0] in scripts]
        if not wanted:
            continue
        before = set(refs(name, git("show", f"{base}:{name}")))
        for target, query in wanted:
            if (target, query) in before:
                shown = f"still asks for ?{query}" if query else "asks for it without ?v="
                found[f"v|{name}|{target}"] = (f"{target} changed, but {name} {shown}", True)

    # 2. building folder without a home card
    home = re.sub(r"<!--.*?-->", "", pages.get("index.html", ""), flags=re.S)
    for folder in sorted(p for p in ROOT.iterdir() if p.is_dir()):
        name = folder.name
        if name.startswith(".") or name == "shared" or not (folder / "index.html").is_file():
            continue
        card = rf"""href\s*=\s*["'](?:\./|/)?{re.escape(name)}(?:/|/index\.html)?(?:[?#][^"']*)?["']"""
        if "index.html" in pages and not re.search(card, home):
            found[f"card|{name}"] = (f"{name}/ has no card on the home page", f"{name}/index.html" not in existing)

    # 3. missing files
    for name, text in pages.items():
        for target, _ in refs(name, text):
            if not (ROOT / target).is_file():
                found[f"file|{name}|{target}"] = (f"{name} asks for a missing file: {target}",
                                                  name in changed or target in changed)
        if os.path.basename(name) == "index.html":
            folder = os.path.dirname(name)
            for source, wanted in data_refs(folder):
                data = os.path.join(folder, source)
                if wanted is None:
                    found[f"json|{data}"] = (f"{data} cannot be read (not valid JSON)", data in changed)
                    continue
                target = os.path.normpath(os.path.join(folder, wanted))
                if not (ROOT / target).is_file():
                    found[f"file|{data}|{target}"] = (f"{data} lists a missing file: {target}",
                                                      data in changed or target in changed)
    return [(key, *value) for key, value in sorted(found.items())], work


def report(found):
    return "\n".join(f"- {text} [{'from this work' if mine else 'older'}]" for _, text, mine in found)


ADVICE = ('Items marked "from this work": CLAUDE.md already requires the ?v= bump and the home card, so tell the user '
          'and put them right. Items marked "older": ask the user first and change nothing without a yes.')


def hook():
    event = json.load(sys.stdin)
    session = re.sub(r"\W", "", str(event.get("session_id", "none")))
    with LOG.open("a") as log:
        log.write(f"{time.strftime('%F %T')} hook called, session {session}\n")
    if event.get("stop_hook_active"):
        return
    found, work = findings()
    if not work:
        return
    record = Path(tempfile.gettempdir()) / f"site-check-{session}.json"
    told = set(json.loads(record.read_text())) if record.is_file() else set()
    fresh = [f for f in found if f[0] not in told]
    if not fresh:
        return
    record.write_text(json.dumps(sorted(told | {f[0] for f in fresh})))   # saved first, so it is said once
    reason = ("Site check (a warning; nothing was changed):\n" + report(fresh)
              + "\nUse the user's language. " + ADVICE)
    print(json.dumps({"decision": "block", "reason": reason}))


if __name__ == "__main__":
    if "--hook" in sys.argv:
        try:
            hook()
        except Exception as error:                      # a broken check must never get in the way
            try:
                with LOG.open("a") as log:
                    log.write(f"error: {error!r}\n")
            except OSError:
                pass
    else:
        found, _ = findings()
        if found:
            print("Site check (warning only):\n" + report(found) + "\n" + ADVICE)
        else:
            print("Site check: nothing to warn about.")
