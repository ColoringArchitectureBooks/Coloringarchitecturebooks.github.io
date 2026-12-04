#!/usr/bin/env node
// Pre-send check for a 3D model page. Run it before every message that sends Ahmed a model.
//
//   node shared/check.cjs supermarket/ [--out DIR] [--three DIR]
//
// It serves the repo locally, opens the page in Chromium and checks the things Ahmed kept having to point out:
//   1. the page loads with no errors
//   2. two-finger touch: the page uses mapTouch, and a real two-finger drag down tilts the view
//   3. vehicles and people touch the ground (objects named car/truck/van/bus/ambulance/person/kid...
//      or with userData.onGround = true): no floating, no sinking
//   4. lines lying under another surface (parking lines under grass, a ground edge under a slab): the iPad shows
//      them through that surface when zoomed out
//   5. the version number (meta model-version + version.js) is on the page
// and it writes a sheet of views (start, zoomed out x1 and x3, low far view, top) to look at
// before sending: check seams have lines, nothing shows through, and the shape matches the reference.
//
// --three DIR: a local copy of three@0.160.0 (folder holding build/ and examples/), used when the CDN is
// blocked. Default: tries require.resolve("three") from the current folder.
// Exit code 1 when a check FAILs; WARN lines don't fail the run.

const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const pagePath = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!pagePath) { console.error("usage: node shared/check.cjs <model-folder>/ [--out DIR] [--three DIR]"); process.exit(2); }
const ROOT = path.resolve(__dirname, "..");
const OUT = path.resolve(opt("--out", path.join(require("os").tmpdir(), "model-check")));
fs.mkdirSync(OUT, { recursive: true });
let THREE_DIR = opt("--three", null);
if (!THREE_DIR) { try { THREE_DIR = path.resolve(path.dirname(require.resolve("three/package.json", { paths: [process.cwd()] }))); } catch (e) {} }

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".glb": "model/gltf-binary",
  ".mp3": "audio/mpeg", ".wav": "audio/wav", ".css": "text/css" };
function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

async function routeThree(ctx) {
  if (!THREE_DIR) return;
  await ctx.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/(.*)$/, (route) => {
    const rel = route.request().url().match(/three@[^/]+\/([^?#]*)/)[1];
    const f = path.join(THREE_DIR, rel);
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: "" });
    route.fulfill({ status: 200, contentType: rel.endsWith(".json") ? "application/json" : "text/javascript", body: fs.readFileSync(f) });
  });
}

// Runs in the page before anything else: three.js announces every renderer and scene to __THREE_DEVTOOLS__.
const HOOK = () => {
  const hub = new EventTarget();
  window.__THREE_DEVTOOLS__ = hub;
  window.__chk = { renderers: [], scenes: [], cam: null, frames: 0 };
  hub.addEventListener("observe", (e) => {
    const o = e.detail;
    if (o && o.isScene) window.__chk.scenes.push(o);
    else if (o && typeof o.render === "function" && o.domElement) {
      window.__chk.renderers.push(o);
      const r = o.render.bind(o);
      o.render = (s, c) => { if (s && s.isScene) { window.__chk.scene = s; window.__chk.cam = c; window.__chk.frames++; } return r(s, c); };
    }
  });
};

const results = [];
const say = (level, msg) => { results.push(`${level.padEnd(4)} ${msg}`); console.log(`${level.padEnd(4)} ${msg}`); };

async function waitForModel(page) {
  await page.waitForFunction(() => window.__chk && window.__chk.frames > 5 && window.__chk.scene, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
}

async function main() {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const url = base + pagePath.replace(/^\/+/, "");
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    // ---------- desktop pass: load, errors, ground contact, buried lines, sheet ----------
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await routeThree(ctx);
    await ctx.addInitScript(HOOK);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("requestfailed", (r) => errors.push("failed to load " + r.url()));
    await page.goto(url, { waitUntil: "load" });
    try { await waitForModel(page); } catch (e) { say("FAIL", "the model never rendered (no three.js scene drawn within 30 s)"); }
    errors.length ? say("FAIL", `page errors (${errors.length}): ` + [...new Set(errors)].slice(0, 5).join(" | ")) : say("OK", "page loads with no errors");

    const html = fs.readFileSync(path.join(ROOT, pagePath.replace(/\/?$/, "/index.html").replace(/index\.html\/index\.html$/, "index.html")), "utf8");
    const scriptsText = html + fs.readdirSync(path.join(ROOT, pagePath)).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(path.join(ROOT, pagePath, f), "utf8")).join("\n");
    /mapTouch\s*\(/.test(scriptsText) ? say("OK", "page calls mapTouch (supermarket touch controls)") : say("FAIL", "page does not call mapTouch: copy shared/touch.js and call mapTouch(controls, camera, renderer.domElement, scene)");
    /touch-action\s*:\s*none/.test(html) && /overscroll-behavior\s*:\s*none/.test(html) ? say("OK", "touch-action and overscroll-behavior are off")
      : say("WARN", "CSS is missing html, body { touch-action: none; overscroll-behavior: none; } (the iPad page can bounce or scroll)");
    const ver = html.match(/<meta\s+name="model-version"\s+content="(\d+)"/);
    ver && /version\.js/.test(html) ? say("OK", `version stamp v${ver[1]} with auto-refresh`)
      : say("WARN", "no version stamp: add <meta name=\"model-version\" content=\"N\"> and version.js (copy shared/version.js), bump N on every change");

    const geo = await page.evaluate(async () => {
      const THREE = await import("three");
      const scene = window.__chk.scene;
      scene.updateMatrixWorld(true);
      const meshes = [];
      scene.traverseVisible((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry) meshes.push(o); });
      // spatial grid of mesh boxes (x/z cells) so each ray only tests nearby meshes
      const CELL = 6, grid = new Map(), boxes = new Map();
      for (const m of meshes) {
        const b = new THREE.Box3().setFromObject(m); if (b.isEmpty()) continue; boxes.set(m, b);
        if ((b.max.x - b.min.x) > 600 || (b.max.z - b.min.z) > 600) { (grid.get("big") || grid.set("big", []).get("big")).push(m); continue; }
        for (let i = Math.floor(b.min.x / CELL); i <= Math.floor(b.max.x / CELL); i++)
          for (let k = Math.floor(b.min.z / CELL); k <= Math.floor(b.max.z / CELL); k++) {
            const key = i + "," + k; (grid.get(key) || grid.set(key, []).get(key)).push(m);
          }
      }
      const near = (x, z) => (grid.get(Math.floor(x / CELL) + "," + Math.floor(z / CELL)) || []).concat(grid.get("big") || []);
      const ray = new THREE.Raycaster(); ray.params.Line.threshold = 0; ray.params.Points.threshold = 0;
      const up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);
      const solid = (m) => { const mt = Array.isArray(m.material) ? m.material[0] : m.material; return mt && mt.visible !== false && !(mt.transparent && mt.opacity < 0.5); };

      // site box: everything except huge ground/sky planes
      const site = new THREE.Box3();
      for (const [m, b] of boxes) if ((b.max.x - b.min.x) < 2000 && (b.max.z - b.min.z) < 2000) site.union(b);

      // --- ground contact for movers ---
      const MOVER = /\b(car|cars|truck|lorry|van|bus|ambulance|fire.?engine|firetruck|vehicle|person|people|kid|child|walker|cyclist|bike)\b/i;
      const movers = [];
      scene.traverseVisible((o) => { if (o.userData && o.userData.onGround === true || (o.name && MOVER.test(o.name.replace(/[_-]/g, " ")))) movers.push(o); });
      const top = movers.filter((o) => !movers.some((p) => p !== o && (() => { let q = o.parent; while (q) { if (q === p) return true; q = q.parent; } return false; })()));
      const contact = [];
      for (const o of top) {
        const own = new Set(); o.traverse((c) => own.add(c));
        const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) continue;
        const c = b.getCenter(new THREE.Vector3());
        ray.set(new THREE.Vector3(c.x, b.min.y + Math.max(0.6, (b.max.y - b.min.y) * 0.5), c.z), down); ray.far = 50;
        const hit = ray.intersectObjects(near(c.x, c.z).filter((m) => !own.has(m) && solid(m)), false)[0];
        if (!hit) { contact.push({ name: o.name || o.type, gap: null, at: [c.x, c.z] }); continue; }
        contact.push({ name: o.name || o.type, gap: b.min.y - hit.point.y, at: [c.x, c.z] });
      }

      // --- lines lying on the ground but under another surface (parking lines under planting, ground edge under a slab) ---
      // On the iPad these show through that surface when zoomed out. A line counts when it lies on something (within 3 cm
      // below it) and a different, flat-topped mesh covers it from above, 3 to 16 cm higher (further apart than that, the depth test keeps them hidden).
      // drawn marks only: a mesh's own outline (EdgesGeometry) under a neighbouring slab is hidden from every side anyway
      const lineObjs = []; scene.traverseVisible((o) => { if ((o.isLineSegments || o.isLine) && o.geometry.type !== "EdgesGeometry") lineObjs.push(o); });
      let total = 0; for (const l of lineObjs) total += (l.geometry.attributes.position?.count || 0) / (l.isLineSegments ? 2 : 1);
      const stride = Math.max(1, Math.ceil(total / 30000));
      const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), mid = new THREE.Vector3(), q = new THREE.Vector3(), nrm = new THREE.Vector3();
      let tested = 0; const buried = [];
      for (const l of lineObjs) {
        const pos = l.geometry.attributes.position; if (!pos) continue;
        const step = l.isLineSegments ? 2 : 1;
        for (let i = 0; i + 1 < pos.count; i += step * stride) {
          p0.fromBufferAttribute(pos, i).applyMatrix4(l.matrixWorld); p1.fromBufferAttribute(pos, i + 1).applyMatrix4(l.matrixWorld);
          if (Math.abs(p1.y - p0.y) > 0.05 * p0.distanceTo(p1) + 0.01) continue;      // flat lines only
          if (Math.min(p0.y, p1.y) > site.min.y + 0.5) continue;                       // ground-level marks only (stalls, kerbs, slab edges)
          for (const t of [0.25, 0.5, 0.75]) {
            mid.lerpVectors(p0, p1, t); tested++;
            const cands = near(mid.x, mid.z).filter(solid);   // includes a slab the line runs inside of
            ray.set(q.set(mid.x, mid.y + 0.002, mid.z), up); ray.far = 0.16;
            const hit = ray.intersectObjects(cands, false)[0];
            if (!hit || !hit.face || hit.distance < 0.03) continue;                    // 0-3 cm: paint laid over a line, harmless
            if (nrm.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).y < 0.9) continue;   // the line is inside a slab or under a ground plane (an upward face), not under an overhang
            ray.set(q.set(mid.x, mid.y + 0.01, mid.z), down); ray.far = 0.04;
            if (!ray.intersectObjects(near(mid.x, mid.z).filter(solid), false)[0]) continue;   // and lying on something
            buried.push([+mid.x.toFixed(1), +mid.y.toFixed(2), +mid.z.toFixed(1), +(hit.distance * 100).toFixed(0)]);
            break;
          }
        }
      }
      // painted marks drawn as thin flat strips (stall lines, arrows): same test along the strip's middle
      for (const [m, b] of boxes) {
        const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z;
        if (b.max.y - b.min.y > 0.03 || Math.min(sx, sz) > 0.5 || Math.max(sx, sz) < 0.5 || b.min.y > site.min.y + 0.5) continue;
        const covered = (x, y, z) => {
          ray.set(q.set(x, y + 0.002, z), up); ray.far = 0.16;
          const hit = ray.intersectObjects(near(x, z).filter((o) => o !== m && solid(o)), false)[0];
          if (!hit || !hit.face || hit.distance < 0.03) return 0;
          return nrm.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).y >= 0.9 ? hit.distance : 0;   // upward face: inside a slab, not under an overhang
        };
        const across = Math.min(sx, sz) * 0.4;
        for (const t of [0.3, 0.5, 0.7]) {   // not the very ends, which may just touch the edge of a slab
          const x = sx > sz ? b.min.x + sx * t : (b.min.x + b.max.x) / 2, z = sz >= sx ? b.min.z + sz * t : (b.min.z + b.max.z) / 2; tested++;
          const dx = sx > sz ? 0 : across, dz = sx > sz ? across : 0;
          // covered across its whole width, not a line that runs along a slab's edge
          const h = covered(x, b.max.y, z), h1 = covered(x - dx, b.max.y, z - dz), h2 = covered(x + dx, b.max.y, z + dz);
          if (h && h1 && h2) { buried.push([+x.toFixed(1), +b.max.y.toFixed(2), +z.toFixed(1), +(h * 100).toFixed(0)]); break; }
        }
      }
      return { meshes: meshes.length, site: [site.min.toArray(), site.max.toArray()], contact, tested, buried, stride };
    });

    if (!geo.contact.length) say("WARN", "no vehicles or people found to test: name them (car, truck, ambulance, person, kid...) or set userData.onGround = true");
    else {
      const bad = geo.contact.filter((c) => c.gap === null || Math.abs(c.gap) > 0.02);
      if (!bad.length) say("OK", `all ${geo.contact.length} vehicles/people touch the ground (within 2 cm)`);
      else say("FAIL", `${bad.length} of ${geo.contact.length} vehicles/people don't touch the ground: ` + bad.slice(0, 8).map((c) =>
        `${c.name} @(${c.at.map((v) => v.toFixed(1)).join(",")}) ` + (c.gap === null ? "nothing below" : (c.gap > 0 ? `floats ${(c.gap * 100).toFixed(1)} cm` : `sunk ${(-c.gap * 100).toFixed(1)} cm`))).join("; "));
    }
    if (geo.buried.length) say("WARN", `${geo.buried.length} line pieces lie inside or just under another surface and may show through it when zoomed out on the iPad` +
      (geo.stride > 1 ? ` (1 in ${geo.stride} lines tested)` : "") + ". Stop them at the surface's edge (the supermarket's stall lines under the planting were this). First ones (x, height, z in m / cm under the surface): " +
      geo.buried.slice(0, args.includes("--all") ? 1e9 : 6).map((b) => `(${b[0]}, ${b[1]}, ${b[2]}) ${b[3]}`).join("; "));
    else say("OK", `no lines hidden under other surfaces (${geo.tested} points on flat lines tested)`);

    // ---------- the sheet of views ----------
    const sheet = await page.evaluate(async () => {
      const THREE = await import("three");
      const r = window.__chk.renderers[window.__chk.renderers.length - 1], scene = window.__chk.scene, pageCam = window.__chk.cam;
      r.setAnimationLoop(null);
      const box = new THREE.Box3();
      scene.traverseVisible((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty() && b.max.x - b.min.x < 2000 && b.max.z - b.min.z < 2000) box.union(b); } });
      const c = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() / 2;
      const W = r.domElement.width, H = r.domElement.height;
      const shots = [];
      const snap = (label, cam) => { cam.aspect = W / H; cam.updateProjectionMatrix(); r.render(scene, cam); shots.push({ label, url: r.domElement.toDataURL("image/png") }); };
      if (pageCam) snap("start view (as the page opens)", pageCam);
      const cam = (dir, k, pitchDeg, label) => {
        const fov = 40, d = R * k / Math.sin(fov / 2 * Math.PI / 180);
        const p = THREE.MathUtils.degToRad(pitchDeg), a = THREE.MathUtils.degToRad(dir);
        const cm = new THREE.PerspectiveCamera(fov, W / H, Math.max(0.5, d * 0.01), d * 3 + 700);   // the pages' depth range rule (supermarket)
        cm.position.set(c.x + d * Math.cos(p) * Math.sin(a), c.y + d * Math.sin(p), c.z + d * Math.cos(p) * Math.cos(a));
        cm.lookAt(c); snap(label, cm);
      };
      cam(30, 0.8, 35, "whole site, 35° from above");
      cam(30, 1.8, 18, "zoomed out, low and far");
      cam(210, 0.8, 12, "back side, low");
      cam(0, 0.75, 89.5, "top");
      const imgs = await Promise.all(shots.map((s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = s.url; })));
      const tw = 640, th = Math.round(tw * H / W), cols = 2, rows = Math.ceil(imgs.length / cols);
      const cv = document.createElement("canvas"); cv.width = tw * cols; cv.height = (th + 26) * rows;
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
      imgs.forEach((im, i) => {
        const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + 26);
        g.drawImage(im, x, y + 26, tw, th); g.strokeStyle = "#ccc"; g.strokeRect(x + 0.5, y + 26.5, tw - 1, th - 1);
        g.fillStyle = "#222"; g.font = "15px sans-serif"; g.fillText(shots[i].label, x + 8, y + 18);
      });
      return cv.toDataURL("image/png");
    });
    const sheetFile = path.join(OUT, pagePath.replace(/\W+/g, "-").replace(/^-|-$/g, "") + "-check-views.png");
    fs.writeFileSync(sheetFile, Buffer.from(sheet.split(",")[1], "base64"));
    /camera\.near\s*=/.test(scriptsText) || say("WARN", "the page keeps a fixed depth range; copy the supermarket rule (camera.near = max(0.5, distance*0.01), far = distance*3+700 each frame) so far views keep clean lines");
    say("LOOK", `views sheet: ${sheetFile} (check seams have lines, nothing shows through, shape matches the reference)`);
    await ctx.close();

    // ---------- touch pass: real two-finger drag on an iPad-sized touch screen ----------
    const tctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    await routeThree(tctx);
    await tctx.addInitScript(HOOK);
    const tp = await tctx.newPage();
    await tp.goto(url, { waitUntil: "load" });
    try {
      await waitForModel(tp);
      const pitch = () => tp.evaluate(() => { const c = window.__chk.cam; c.updateMatrixWorld(); const d = c.getWorldDirection(c.position.clone()); return Math.asin(-d.y) * 180 / Math.PI; });
      const cdp = await tctx.newCDPSession(tp);
      const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
      const drag = async (dy) => {
        let a = [[452, 384], [572, 384]];
        await touch("touchStart", a);
        for (let s = 1; s <= 12; s++) { a = a.map(([x, y]) => [x, y + dy / 12]); await touch("touchMove", a); await tp.waitForTimeout(16); }
        await touch("touchEnd", []); await tp.waitForTimeout(900);
      };
      const p0 = await pitch(); await drag(160); const p1 = await pitch(); await drag(-160); const p2 = await pitch();
      if (p1 - p0 > 3 && p1 - p2 > 3) say("OK", `two fingers together tilt the view: down ${p0.toFixed(0)}°→${p1.toFixed(0)}° (looks more from above), up →${p2.toFixed(0)}°`);
      else say("FAIL", `two-finger drag did not tilt the view as one finger does (pitch ${p0.toFixed(1)}° → down ${p1.toFixed(1)}° → up ${p2.toFixed(1)}°)`);
    } catch (e) { say("FAIL", "touch test could not run: " + e.message.split("\n")[0]); }
    await tctx.close();
  } finally { await browser.close(); srv.close(); }

  fs.writeFileSync(path.join(OUT, "report.txt"), results.join("\n") + "\n");
  process.exit(results.some((l) => l.startsWith("FAIL")) ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
