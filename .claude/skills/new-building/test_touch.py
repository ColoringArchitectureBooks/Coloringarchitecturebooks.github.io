#!/usr/bin/env python3
"""Two-finger touch test for a 3D page that uses ./touch.js.

Usage: python3 test_touch.py <page-folder> [--root <site-root>]
Exit code: 0 passed, 1 a check failed, 2 the test could not run.
"""
import argparse
import functools
import math
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SIGNATURE = "export function mapTouch(controls, camera, canvas, scene) {"
# Added only to the copy served to the test browser, so the test can read the camera.
HOOK = "\n  window.__touchTest = { controls, camera };"
VIEW = """() => {
  const { controls, camera } = window.__touchTest;
  const p = camera.position, t = controls.target;
  const d = Math.hypot(p.x - t.x, p.y - t.y, p.z - t.z);
  return { angle: Math.acos(Math.max(-1, Math.min(1, (p.y - t.y) / d))), distance: d };
}"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def cannot_run(reason):
    print(f"NOT TESTED: {reason}")
    sys.exit(2)


def gesture(page, cdp, start, end, steps=12):
    """Move two fingers from the start points to the end points, then lift them."""
    def points(f):
        return [{"id": i, "x": a[0] + (b[0] - a[0]) * f, "y": a[1] + (b[1] - a[1]) * f}
                for i, (a, b) in enumerate(zip(start, end))]

    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points(0)})
    for n in range(1, steps + 1):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": points(n / steps)})
        page.wait_for_timeout(30)
    page.wait_for_timeout(200)  # rest before lifting, so the view does not keep gliding
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_timeout(1000)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder")
    parser.add_argument("--root", default=str(Path(__file__).resolve().parents[3]))
    args = parser.parse_args()

    root = Path(args.root).resolve()
    folder = args.folder.strip("/")
    script = root / folder / "touch.js"
    if not (root / folder / "index.html").is_file() or not script.is_file():
        cannot_run(f"{folder}/ needs both index.html and touch.js")
    source = script.read_text(encoding="utf-8")
    if SIGNATURE not in source:
        cannot_run("touch.js does not have the expected mapTouch function line")

    try:
        from playwright.sync_api import Error, sync_playwright
    except ImportError:
        cannot_run("the Python package 'playwright' is not installed")

    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(root)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    failures = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--enable-unsafe-swiftshader"])
            page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
            errors, blocked = [], []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("requestfailed", lambda r: blocked.append(f"could not load {r.url}"))
            page.route(f"**/{folder}/touch.js*", lambda route: route.fulfill(
                content_type="text/javascript", body=source.replace(SIGNATURE, SIGNATURE + HOOK, 1)))
            page.goto(f"http://127.0.0.1:{server.server_port}/{folder}/")
            try:
                # ready when mapTouch has run and nothing (such as a loading message) covers the model
                page.wait_for_function(
                    "() => window.__touchTest && document.elementFromPoint(195, 420)?.tagName === 'CANVAS'",
                    timeout=30000)
            except Error:
                cannot_run("the page did not become ready. " + "; ".join((errors + blocked)[:3]))
            page.wait_for_timeout(500)
            cdp = page.context.new_cdp_session(page)

            def check(name, start, end, key, direction):
                before = page.evaluate(VIEW)[key]
                gesture(page, cdp, start, end)
                after = page.evaluate(VIEW)[key]
                ok = math.isfinite(after) and (after - before) * direction > 0.01
                print(f"{'PASS' if ok else 'FAIL'}: {name} ({key} {before:.3f} -> {after:.3f})")
                if not ok:
                    failures.append(name)

            check("two fingers down looks from above", [(140, 340), (250, 340)], [(140, 460), (250, 460)], "angle", -1)
            check("two fingers up looks from lower", [(140, 460), (250, 460)], [(140, 380), (250, 380)], "angle", 1)
            check("spreading fingers zooms in", [(165, 420), (225, 420)], [(100, 420), (290, 420)], "distance", -1)
            css = page.evaluate("""() => [document.documentElement, document.body].every((e) => {
                const s = getComputedStyle(e); return s.touchAction === 'none' && s.overscrollBehaviorY === 'none'; })""")
            print(f"{'PASS' if css else 'FAIL'}: touch-action and overscroll-behavior are none")
            if not css:
                failures.append("css")
            for e in errors:
                print(f"FAIL: page error: {e}")
                failures.append(e)
            browser.close()
    finally:
        server.shutdown()
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
