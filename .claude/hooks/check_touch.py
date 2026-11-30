#!/usr/bin/env python3
"""Warn when a 3D page changed in this work doesn't use the master touch controls (shared/touch.js).

It only reads files. It never changes a page and never fails a run.

    python3 .claude/hooks/check_touch.py          list changed 3D pages that don't match
    python3 .claude/hooks/check_touch.py --all    list every 3D page that doesn't match
    ... --hook   as a Claude Code Stop hook: Claude is asked to put the question to the user,
                 once per session for each page

"Changed" is measured from where the branch left origin/main. In a shallow clone that point can be
unknown once main moves on; then only uncommitted and new files are seen.
"""
import json, re, subprocess, sys, tempfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MASTER = ROOT / "shared" / "touch.js"
LOG = Path(tempfile.gettempdir()) / "touch-check.log"
PROBLEMS = {
    "different": "its touch.js differs from the master (it may be the newer one: compare first)",
    "own": "has its own touch code inside the page (switching means editing the page)",
    "none": "does not use the shared controls",
    "new": "NEW page without the master controls: add them (CLAUDE.md: no need to ask)",
}


def git(*args):
    return subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True, text=True, check=True).stdout


def base_commit():
    try:
        return git("merge-base", "HEAD", "origin/main").strip()
    except subprocess.CalledProcessError:
        return "HEAD"


def changed_files(base):
    """Everything that differs from the base: committed, uncommitted and new files."""
    names = git("diff", "--name-only", "--no-renames", "-z", base).split("\0")
    names += git("ls-files", "--others", "--exclude-standard", "-z").split("\0")
    return [n for n in names if n]


def code(folder):
    """The page's own scripts, without comments. touch.js itself is judged separately."""
    text = "\n".join(f.read_text(errors="ignore") for f in sorted(folder.iterdir())
                     if f.suffix in (".html", ".js", ".mjs") and f.name != "touch.js" and f.is_file())
    return re.sub(r"(?m)^\s*//.*$", "", re.sub(r"/\*.*?\*/", "", text, flags=re.S))


def state(folder):
    """'same', 'different', 'own' or 'none' for a 3D page; None when the folder is not one."""
    if not (folder / "index.html").is_file():
        return None
    src = code(folder)
    if "OrbitControls" not in src:
        return None
    if re.search(r"function\s+mapTouch\b", src):
        return "own"
    imported = re.search(r"""import\s*\{[^}]*\bmapTouch\b[^}]*\}\s*from\s*["']([^"'?]+)""", src)
    if not imported or not re.search(r"\bmapTouch\s*\(", src):
        return "none"
    used = (folder / imported.group(1)).resolve()
    return "same" if used.is_file() and used.read_bytes() == MASTER.read_bytes() else "different"


def page_of(name):
    """The nearest folder with an index.html, so police-station/kids/adam is not police-station."""
    for folder in (ROOT / name).parents:
        if folder == ROOT:
            return None
        if (folder / "index.html").is_file():
            return folder


def findings(every):
    if not MASTER.is_file():
        return [], False
    base = base_commit()
    changed = changed_files(base)
    if every:
        pages = {f.parent for f in ROOT.rglob("index.html") if ".git" not in f.parts and f.parent != ROOT}
    else:
        pages = {page_of(n) for n in changed} - {None}
    existing = set(git("ls-tree", "-r", "--name-only", "-z", base).split("\0"))
    found = []
    for page in sorted(pages):
        name, kind = page.relative_to(ROOT).as_posix(), state(page)
        if kind in PROBLEMS:
            found.append((name, kind if f"{name}/index.html" in existing else "new"))
    return found, "shared/touch.js" in changed


def report(found, master_changed):
    lines = [f"- {page}: {PROBLEMS[kind]}" for page, kind in found]
    if master_changed:
        lines.append("- shared/touch.js itself changed: other pages keep their old copy until it is copied out")
    return "\n".join(lines)


def hook():
    event = json.load(sys.stdin)
    session = re.sub(r"\W", "", str(event.get("session_id", "none")))
    with LOG.open("a") as log:
        log.write(f"{time.strftime('%F %T')} hook called, session {session}\n")
    if event.get("stop_hook_active"):
        return
    found, master_changed = findings(every=False)
    record = Path(tempfile.gettempdir()) / f"touch-check-{session}.json"
    asked = set(json.loads(record.read_text())) if record.is_file() else set()
    fresh = [(p, s) for p, s in found if f"{p}|{s}" not in asked]
    new_master = master_changed and "master" not in asked
    if not fresh and not new_master:
        return
    asked |= {f"{p}|{s}" for p, s in fresh} | ({"master"} if new_master else set())
    record.write_text(json.dumps(sorted(asked)))      # saved first, so a "no" is not asked again
    reason = (
        "Touch controls check (a warning; nothing was changed). In this work:\n"
        + report(fresh, new_master)
        + "\nTell the user this in their language. For each existing page listed, ask whether they want it "
        "changed to the master controls, and change nothing until they say yes. If you already asked about a page "
        "in this conversation, do not ask again. On yes, follow the touch steps in CLAUDE.md, raise ?v=, "
        "run .claude/skills/new-building/test_touch.py, and say so if it could not test."
    )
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
        found, master_changed = findings(every="--all" in sys.argv)
        if not MASTER.is_file():
            print("Touch check: shared/touch.js is missing, nothing compared.")
        elif found or master_changed:
            print("Touch check (warning only):\n" + report(found, master_changed))
            if any(kind != "new" for _, kind in found):
                print("Ask the user whether to change an existing page to the master; change nothing without a yes.")
        else:
            print("Touch check: no 3D page to warn about.")
