// Playground massing model, layout v3: every zone comes from the plan Ahmed agreed zone by zone (layout.json, plan metres).
// Plan coords in metres: (0, 0) = centre of the round playground, x east (right on the aerial), y north (toward the car park), z up.
// Three.js is y-up, so a plan point (x, y, z) maps to (x, z, -y).
// Coloring-book look: every face white, black outlines on every edge, and a line along every seam where two masses meet.
import * as THREE from "three";

export const V = (x, y, z) => new THREE.Vector3(x, z, -y);
const R = 36;                 // outer edge of the playground's concrete walks
const deg = Math.PI / 180;
const at = (r, a) => [r * Math.cos(a * deg), r * Math.sin(a * deg)];

// ---------- materials & textures ----------
const M = {};
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function tufts(n, len, seed) {   // grass tufts in line, for planted beds and the lawn
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#000"; g.lineWidth = 2; g.lineCap = "round";
    let k = seed; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h;
      for (const a of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len * 1.2); g.stroke(); } }
  });
}
function makeMats() {
  const L = (o) => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o });
  M.w = L({});
  M.pave = L({ color: 0xdcdcdc });   // a second paving, another colour (Dr. Yasmine's crescent)
  M.road = L({ color: 0xcfcfcf });   // the street
  M.glass = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.59, side: THREE.DoubleSide, depthWrite: false });   // clear glass (Ahmed)
  M.cloth = L({ color: 0xf7f5f0, transparent: true, opacity: 0.8, depthWrite: false });   // v212: sail fabric (Ahmed): plain, a touch warmer than the steel; v218: 80% opacity (Ahmed)
  const plant = tufts(90, 12, 7); plant.repeat.set(0.25, 0.25); M.plant = L({ map: plant });
  const lawn = tufts(25, 8, 3); lawn.repeat.set(0.1, 0.1); M.lawn = L({ map: lawn });
  const deck = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#000"; g.lineWidth = 2;
    for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });   // boards 0.25 m
  deck.repeat.set(0.5, 0.5); M.deck = L({ map: deck });
  const shingle = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#000"; g.lineWidth = 2;
    for (let r = 0; r < 8; r++) { const y = r * 32; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      for (let x = (r % 2) * 24; x < w; x += 48) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } });
  shingle.repeat.set(0.5, 0.5); M.shingle = L({ map: shingle });
  const siding = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#000"; g.lineWidth = 1.5;
    for (let y = 0; y <= h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  siding.repeat.set(0.5, 0.5); M.siding = L({ map: siding });
  const dots = (n, r, seed, dash) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = "#000"; g.lineWidth = 2;
    let k = seed; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h; if (dash) { const a = rnd() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * dash, y + Math.sin(a) * dash); g.stroke(); } else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } } });
  const sand = dots(700, 1.4, 11); sand.repeat.set(0.25, 0.25); M.sand = L({ map: sand });           // sand: fine dots
  const mulch = dots(500, 0, 5, 9); mulch.repeat.set(0.25, 0.25); M.mulch = L({ map: mulch });       // mulch: little chips
  const turf = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#000"; g.lineWidth = 1.5;
    let k = 9; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 600; i++) { const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y - 7); g.stroke(); } });
  turf.repeat.set(0.25, 0.25); M.turf = L({ map: turf });                                              // turf on the slide hill: short blades
  const pavers = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#000"; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  pavers.repeat.set(0.25, 0.25); M.pavers = L({ map: pavers });
  M.line = new THREE.LineBasicMaterial({ color: 0x000000 });
}

// ---------- helpers ----------
let ROOT;
const add = (m, o = {}) => { Object.assign(m.userData, o); ROOT.add(m); return m; };
function box(x0, x1, y0, y1, z0, z1, mat = M.w) {
  const g = new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0);
  if (mat.map) { const uv = g.attributes.uv, dx = x1 - x0, dz = z1 - z0, dy = y1 - y0, sz = [[dy, dz], [dy, dz], [dx, dy], [dx, dy], [dx, dz], [dx, dz]];   // textures in metres, like the extruded shapes
    for (let i = 0; i < uv.count; i++) { const [su, sv] = sz[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); } }
  const m = new THREE.Mesh(g, mat);
  m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); return add(m);
}
// a box turned in plan: centre (x, y), length l along angle a (degrees), width d, from z0 to z1
function rbox(x, y, a, l, d, z0, z1, mat = M.w) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, z1 - z0, d), mat);
  m.position.copy(V(x, y, (z0 + z1) / 2)); m.rotation.y = a * deg; return add(m);
}
function cyl(x, y, r, z0, z1, mat = M.w, seg = 48, r2 = r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, z1 - z0, seg), mat);
  m.position.copy(V(x, y, (z0 + z1) / 2)); return add(m, { hull: true });
}
// a wall in plan between an outer and an inner line (point lists), from the floor up to a top that changes along it (heights z)
function slopeWall(o, i, z, mat = M.w) {
  const P = [], tri = (a, b, c) => P.push(a, b, c), n = o.length;
  const Ot = (k) => V(o[k][0], o[k][1], z[k]), It = (k) => V(i[k][0], i[k][1], z[k]), Ob = (k) => V(o[k][0], o[k][1], 0), Ib = (k) => V(i[k][0], i[k][1], 0);
  for (let k = 0; k < n - 1; k++) {
    tri(Ot(k), It(k), It(k + 1)); tri(Ot(k), It(k + 1), Ot(k + 1));            // top
    tri(Ob(k), Ot(k), Ot(k + 1)); tri(Ob(k), Ot(k + 1), Ob(k + 1));            // outer face
    tri(Ib(k), Ib(k + 1), It(k + 1)); tri(Ib(k), It(k + 1), It(k));            // inner face
  }
  tri(Ob(0), Ib(0), It(0)); tri(Ob(0), It(0), Ot(0));
  const e = n - 1; tri(Ob(e), It(e), Ib(e)); tri(Ob(e), Ot(e), It(e));
  const g = new THREE.BufferGeometry().setFromPoints(P); g.computeVertexNormals();
  return add(new THREE.Mesh(g, mat));
}
// flat piece from a plan outline (THREE.Shape in plan x, y), z0..z1
const WALK = 0.12;   // top of the concrete walk floor
function prism(shape, z0, z1, mat = M.w, curved = false) {
  if (z0 === 0 && z1 > WALK && z1 <= 1.2) z0 = WALK;   // things sitting on the walk start on its top, so the line where they meet the ground is drawn right there (Ahmed)
  const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: 64 }); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.y = z0; add(m, { curved });
  if (SEAMON) m.userData.skipEdge = onSeam;   // v296: a raised curb's resting part draws no line where it meets the raised part
  return m;
}
let SEAMON = false, SEAMS = [];
function onSeam(a, b) {   // v296 (Ahmed's red marks): both ends of an edge on a joint between two curb pieces of the same height
  const near = (q) => SEAMS.some((L) => { for (let i = 0; i + 1 < L.length; i++) { const [x1, y1] = L[i], [x2, y2] = L[i + 1], dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((q.x - x1) * dx + (-q.z - y1) * dy) / l2)); if (Math.hypot(q.x - x1 - t * dx, -q.z - y1 - t * dy) < 0.006) return true; } return false; });
  return near(a) && near(b);
}
const poly = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
function sector(cx, cy, r0, r1, a0, a1) {   // ring piece between radii r0..r1 and angles a0..a1 (degrees); r0 = 0 gives a pie slice
  const s = new THREE.Shape();
  if (a1 - a0 >= 360) { s.absarc(cx, cy, r1, 0, Math.PI * 2, false); if (r0 > 0) { const h = new THREE.Path(); h.absarc(cx, cy, r0, 0, Math.PI * 2, true); s.holes.push(h); } return s; }
  s.absarc(cx, cy, r1, a0 * deg, a1 * deg, false);
  if (r0 > 0) s.absarc(cx, cy, r0, a1 * deg, a0 * deg, true); else s.lineTo(cx, cy);
  s.closePath(); return s;
}
const disc = (cx, cy, r) => sector(cx, cy, 0, r, 0, 360);
// raised area: surface disc plus a curb ring round it
function pad(shape, z, mat = M.w) { return prism(shape, 0, z, mat, true); }
function lines(pts) { return add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), M.line)); }
function tube(points, r, closed = false) {
  const c = new THREE.CatmullRomCurve3(points, closed);
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(24, points.length * 8), r, 10, closed), M.w); return add(m, { hull: true });
}
// shade sail: four corners [x, y, z] in order, a little sag in the middle (a real sail is a saddle pulled tight)
const NOSAILS = typeof location !== "undefined" && location.search.includes("nosails");   // ?nosails: hide the sails to see the ground plan
function sail(c, sag = 0.35) {
  if (NOSAILS) return;
  const n = 12, pos = [], idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, v = j / n, w = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
    const p = [0, 1, 2].map(k => w[0] * c[0][k] + w[1] * c[1][k] + w[2] * c[2][k] + w[3] * c[3][k]);
    p[2] -= sag * 16 * u * (1 - u) * v * (1 - v);
    // edges pulled in a little (sails are cut with curved edges)
    const e = 0.06 * (Math.sin(Math.PI * u) * (v === 0 ? 1 : v === 1 ? -1 : 0));
    pos.push(...V(p[0], p[1], p[2]).toArray());
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return add(new THREE.Mesh(g, M.w), { sail: true });
}
// v212 (Ahmed's photo + marks): a tensioned fabric sail on four columns. At each mark on a column: a pad eye, then a 30 cm fitting
// (turnbuckle + short wire) out to the sail's corner; the sail is a saddle between its corners, its edges cut curving in
function tensionSail(marks, R = 0.1, L = 0.3) {
  const G = [0, 1, 2].map((k) => marks.reduce((a, m) => a + m[k], 0) / 4), C = [];
  for (const [x, y, z] of marks) {
    const h = Math.hypot(G[0] - x, G[1] - y), hx = (G[0] - x) / h, hy = (G[1] - y) / h, a = [x + hx * R, y + hy * R, z];   // pad eye on the column's face toward the sail
    const d = [G[0] - a[0], G[1] - a[1], G[2] - a[2]], dl = Math.hypot(...d), u = d.map((q) => q / dl), at = (t) => a.map((q, k) => q + u[k] * t);
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), M.w); eye.position.copy(V(...at(0.018)));
    eye.lookAt(V(...at(0.018)).add(V(-hy, hx, 0))); add(eye, { hull: true, hw: 0.012 });   // the eye stands in the pull's plane
    bar(at(0.04), at(0.08), 0.008); bar(at(0.08), at(0.22), 0.02); bar(at(0.22), at(L - 0.03), 0.008);   // v214: thicker so it reads from afar
    { const pl = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16), M.w); pl.position.copy(V(...at(L - 0.015))); pl.lookAt(V(...at(L - 0.015)).add(V(-hy, hx, 0))); add(pl, { hull: true, hw: 0.012 }); }   // the sail corner's ring   // shackle stem, turnbuckle body, wire to the corner
    C.push(at(L)); }
  if (NOSAILS) return;
  const n = 24, pos = [], idx = [], E = 0.07;   // edge curve: 7% of its length in at the middle
  const lerp = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  const edge = (p, q, t) => { const m = lerp(p, q, t), len = Math.hypot(...q.map((v, k) => v - p[k])), mid = lerp(p, q, 0.5), w = G.map((g, k) => g - mid[k]), wl = Math.hypot(...w);
    return m.map((v, k) => v + w[k] / wl * E * len * Math.sin(Math.PI * t)); };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const uu = i / n, vv = j / n;   // Coons patch: curved edges, saddle inside
    const b0 = edge(C[0], C[1], uu), b1 = edge(C[3], C[2], uu), l0 = edge(C[0], C[3], vv), l1 = edge(C[1], C[2], vv);
    const bl = [0, 1, 2].map((k) => (1 - uu) * (1 - vv) * C[0][k] + uu * (1 - vv) * C[1][k] + uu * vv * C[2][k] + (1 - uu) * vv * C[3][k]);
    const p = [0, 1, 2].map((k) => (1 - vv) * b0[k] + vv * b1[k] + (1 - uu) * l0[k] + uu * l1[k] - bl[k]);
    pos.push(...V(...p).toArray()); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return add(new THREE.Mesh(g, M.cloth || M.w), { sail: true });
}
// blue post holding a sail corner: from the ground to a little above the corner
function sailPosts(c, extra = 0.4) { if (NOSAILS) return; for (const [x, y, z] of c) cyl(x, y, 0.16, 0, z + extra, M.w, 16); }
function bench(x, y, a) {   // park bench: seat, back, two legs
  rbox(x, y, a, 1.8, 0.45, 0.42, 0.48);
  const [dx, dy] = [Math.sin(a * deg) * 0.22, Math.cos(a * deg) * 0.22];
  rbox(x - dx, y - dy, a, 1.8, 0.06, 0.55, 0.9);
  for (const s of [-0.75, 0.75]) rbox(x + Math.cos(a * deg) * s, y - Math.sin(a * deg) * s, a, 0.08, 0.5, 0, 0.42);
}
function lamp(x, y) { cyl(x, y, 0.09, 0, 7, M.w, 12); rbox(x, y, 0, 1.4, 0.25, 6.9, 7.1); }

function ropeCone(x, y) {   // cone spinner (Ahmed's photo; Playworld Cone Spinner sizes): sized from Ahmed's photo with children for scale: 3.2 m floor disc, 3.7 m high, blue ring ~1.45 m over the floor, the floor held 16 cm clear of the ground on arms from a hub on a bearing; the mast stands still, disc and net turn on a bearing at the ground
  const z0 = FL, r = 1.6, zd = z0 + 0.23, top = z0 + 3.7, rm = 0.09, rc = 0.13;
  cyl(x, y, 0.35, z0, z0 + 0.02, M.w, 32); cyl(x, y, 0.16, z0 + 0.02, z0 + 0.07, M.w, 24);   // the turning gear under the floor: a base plate bolted to the footing, the fixed bearing housing on it,
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cyl(x + Math.cos(a) * 0.29, y + Math.sin(a) * 0.29, 0.022, z0 + 0.02, z0 + 0.045, M.w, 6); }   // anchor bolts
  cyl(x, y, 0.24, z0 + 0.07, z0 + 0.19, M.w, 32);   // the turning hub on the bearing (the joint line between them is where it spins)
  for (let i = 0; i < 8; i++) { const a = i / 8 * 360 + 22.5, c = Math.cos(a * deg), sn = Math.sin(a * deg), r0 = 0.235, r1 = r - 0.11;   // 8 steel arms from the hub out under the floor, 16 cm clear of the ground at the edge
    rbox(x + c * (r0 + r1) / 2, y + sn * (r0 + r1) / 2, a, r1 - r0, 0.06, z0 + 0.14, z0 + 0.19); }
  cyl(x, y, r - 0.05, z0 + 0.19, zd);   // bearing housing, then the floor disc on it, its edge held in a round blue rim tube (photo)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.05, 0.05, 10, 64), M.w); rim.rotation.x = Math.PI / 2; rim.position.copy(V(x, y, z0 + 0.21)); add(rim, { hull: true, hw: 0.012 });
  cyl(x, y, rm, zd, top - 0.02, M.w, 16); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.w); cap.position.copy(V(x, y, top - 0.02)); add(cap, { hull: true });
  const rk = (z) => r * 0.95 + (rc - r * 0.95) * (z - zd) / (top - 0.06 - zd);   // net radius at height z: from the disc edge to under the cap
  const zr = zd + 1.45, rr = rk(zr) + 0.05;   // the blue ring sits just outside the net
  const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.035, 8, 48), M.w); ring.rotation.x = Math.PI / 2; ring.position.copy(V(x, y, zr)); add(ring, { hull: true, hw: 0.01 });
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, c = Math.cos(a), sn = Math.sin(a), l = rr - 0.035 - rm, sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, l, 8), M.w);   // spokes from mast to ring, stopping at both faces
    sp.position.copy(V(x + c * (rm + l / 2), y + sn * (rm + l / 2), zr)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(c, 0, -sn)); add(sp, { hull: true, hw: 0.008 }); }
  const p = [], n = 24;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push(V(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, zd), V(x + Math.cos(a) * rc, y + Math.sin(a) * rc, top - 0.06)); }
  for (let k = 1; k < 12; k++) { const z = zd + k / 12 * (top - 0.06 - zd), q = rk(z);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; p.push(V(x + Math.cos(a) * q, y + Math.sin(a) * q, z), V(x + Math.cos(b) * q, y + Math.sin(b) * q, z)); } }
  lines(p);
}

function bowlSpinner(x, y, a = 0) {   // gyro seat spinner (Ahmed's photos, video and sketch): two thin steel hoops round one 0.9 m sphere, each leaning 45° off upright,
  // crossing like an X on a level line. The seat is the blue dished sheet that fills the sphere between the two hoops' low halves (its edges held in the hoops),
  // with a round steel tread plate at its lowest point; the two sides between the hoops stay open to climb in. On a thin stem: seat bottom 0.4 m over the floor, hoop tops ~1.17 m.
  const R = 0.45, th = 0.012, rt = 0.017, rh = R - th / 2, c = FL + 0.85, lean = 45 * deg;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a * deg, 0)), O = V(x, y, c);
  const put = (m) => { m.quaternion.premultiply(q); m.position.copy(O); return m; };
  const nT = 32, nF = 16, pos = [], idx = [];   // the seat: a lune of the sphere about the hoops' crossing line (local x), between the hoops, outer and inner faces
  for (const [r, flip] of [[R, false], [R - th, true]]) { const o = pos.length / 3;
    for (let i = 0; i <= nT; i++) { const t = i / nT * Math.PI; for (let j = 0; j <= nF; j++) { const f = -lean + 2 * lean * j / nF; pos.push(r * Math.cos(t), -r * Math.sin(t) * Math.cos(f), r * Math.sin(t) * Math.sin(f)); } }
    for (let i = 0; i < nT; i++) for (let j = 0; j < nF; j++) { const p = o + i * (nF + 1) + j, u = p + nF + 1; if (flip) idx.push(p, u, p + 1, p + 1, u, u + 1); else idx.push(p, p + 1, u, p + 1, u + 1, u); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(put(new THREE.Mesh(g, Object.assign(M.w.clone(), { side: THREE.DoubleSide }))), { curved: true });
  const tp = Math.asin(0.18 / (R - th));   // round tread plate, 0.36 m, lying on the seat at its lowest point
  add(put(new THREE.Mesh(new THREE.SphereGeometry(R - th - 0.005, 32, 4, 0, Math.PI * 2, Math.PI - tp, tp), Object.assign(M.w.clone(), { side: THREE.BackSide }))), { curved: true });
  { const e = [], rr = 0.18, hz = -Math.sqrt((R - th - 0.006) ** 2 - rr * rr), P = (f) => O.clone().add(new THREE.Vector3(rr * Math.cos(f), hz, rr * Math.sin(f)).applyQuaternion(q));   // the plate's edge, drawn as a line
    for (let i = 0; i < 48; i++) e.push(P(i / 48 * Math.PI * 2), P((i + 1) / 48 * Math.PI * 2)); lines(e); }
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(rh, rt, 10, 96), M.w); h.rotation.x = s * lean; add(put(h), { hull: true, hw: 0.008 }); }   // hoop in the local x-y plane turned about x: its low half runs along the seat edge
  const zb = c - Math.sqrt(R * R - 0.06 * 0.06);   // the stem meets the seat's underside at its lowest point
  cyl(x, y, 0.14, FL, FL + 0.02, M.w, 32); cyl(x, y, 0.06, FL + 0.02, zb, M.w, 24);   // foot plate on the ground, then the stem
}

function spinDisc(x, y, a = 0) {   // tilted spinner disc (Ahmed's photos; KOMPAN Spinner Disc GXY959 sizes: 1.75 m across, 0.74 m high at the top edge, tilted 7°, up to 7 children):
  // a thin blue disc in a 4 cm round outer ring, plain face (Ahmed's photos show no centre grip), on a thick post that leans with the disc; it spins and wobbles
  const R = 0.875, rr = 0.02, c = FL + 0.6, tilt = 7 * deg, rp = 0.15;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, a * deg, 0, "YXZ")), O = V(x, y, c), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  const put = (m, h = 0) => { m.quaternion.premultiply(q); m.position.copy(O).addScaledVector(up, h); return m; };
  add(put(new THREE.Mesh(new THREE.CylinderGeometry(R - rr, R - rr, 0.02, 96), M.w), -0.01));   // the deck, a thin 2 cm sheet (photo), its edge held inside the ring, top face at the disc's centre point
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R - rr, rr, 12, 96), M.w); ring.rotation.x = Math.PI / 2; add(put(ring, -0.01), { hull: true, hw: 0.012 });
  const L = (c - FL) / Math.cos(tilt) - 0.02 + 0.05;   // the post runs along the disc's axis from its underside down into the floor
  add(put(new THREE.Mesh(new THREE.CylinderGeometry(rp, rp, L, 32), M.w), -0.02 - L / 2), { hull: true });
}

function tentClimber(x, y, a = 0) {   // v315 (Ahmed's sketch): an A-frame climber, all wood 2.5 cm thick:
  // two sloping climbing boards: one runs up past the top, the other stops tight under it (its top end cut against the first board's underside);
  // under each end of each board an upright end board whose inner edge follows Ahmed's red line: from near the top down close to the middle,
  // curving out, then a small step back in to a short straight foot on the floor. Sizes estimated from the photo: ~1.07 m high, 2.1 m across the feet, boards 1.2 m long
  const H = 1.05, B = 1.05, t = 0.025, hl = 0.6, c = B / H, sa = H / Math.hypot(H, B), w = t / sa;   // w: the board's thickness measured level
  const Yo = H + w / (2 * c), Xo = -w / 2;   // where the lower (west) board's outer face meets the upper board's underside
  const G = new THREE.Group(); G.position.copy(V(x, y, FL)); G.rotation.y = a * deg; add(G);
  const put = (pts, z0, d) => { const sh = new THREE.Shape(pts.map(([X, Y]) => new THREE.Vector2(X, Y)));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 1 }), M.w); m.position.z = z0; G.add(m); return m; };
  // the upper board (east, +X): its underside on X = (H - Y) c, run up to Yo and cut level there
  put([[B, 0], [B + w, 0], [Xo + w, Yo], [Xo, Yo]], -hl, 2 * hl);
  // the lower board (west, -X): underside X = -(H - Y) c, outer face w further out; its top end cut along the upper board's underside
  put([[-B, 0], [0, H], [Xo, Yo], [-B - w, 0]], -hl, 2 * hl);
  // v319 (Ahmed): the end boards' inner edge = a straight upright line down from the top, then a true circle arc (tangent to it) out to the floor
  const u0 = 0, Y0 = 0.90, Xi = 0.60 * B,   // v321 (Ahmed): a bigger arc, a wider opening
  R = ((Xi - u0) ** 2 + Y0 ** 2) / (2 * (Xi - u0)), aEnd = Math.atan2(-Y0, Xi - u0 - R);   // arc centre (u0 + R, Y0)
  const arc = []; for (let i = 0; i <= 32; i++) { const th = Math.PI + (aEnd + 2 * Math.PI - Math.PI) * i / 32; arc.push([u0 + R + R * Math.cos(th), Y0 + R * Math.sin(th)]); }   // from (u0, Y0) down to (Xi, 0)
  // v320 (Ahmed): the two halves of each end board are ONE piece, closed on each other: under both boards from foot to foot, the inner edge
  // one arc up to the middle and the other arc down; one upright line marks where the halves meet, from the top down to where the arcs start
  const o = [[0, H], [B, 0], ...arc.slice().reverse().map(([X, Y]) => [X, Y]), ...arc.slice(1).map(([X, Y]) => [-X, Y]), [-B, 0]];
  for (const z0 of [hl - t - 0.12, -hl + 0.12]) {   // v317 (Ahmed): set 12 cm in from both ends of the board
    put(o, z0, t).userData.curved = true;
    for (const z of [z0 - 0.0005, z0 + t + 0.0005]) G.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, H - 0.001, z), new THREE.Vector3(0, Y0, z)]), M.line)); }
  // v322 (Ahmed): footholds laid out for a 2-5 year old to climb: little steps with a FLAT top (the foot stands on it, the hand grips its front edge),
  // 15 cm apart in height, swapping left and right of the middle (so each foot climbs 30 cm, like stairs), up to 15 cm under the top edge which the hands hold.
  // On a 45 deg board a step is a right triangle: its back on the board, a level top 8 cm deep, an upright front 8 cm high; 14 cm wide.
  for (const sg of [1, -1]) {
    const face = (Y) => sg * ((H - Y) * c + w);   // the board's top face at height Y (local X)
    const step = new THREE.Shape([[0, 0], [0.08, 0], [0.08, -0.08]].map(([X, Y]) => new THREE.Vector2(X, Y)));   // in (out from the face, height) from the top-back corner
    const geo = new THREE.ExtrudeGeometry(step, { depth: 0.14, bevelEnabled: false });
    [0.15, 0.30, 0.45, 0.60, 0.75, 0.90].forEach((y0, i) => {
      const m = new THREE.Mesh(geo, M.w); m.scale.x = sg; m.position.set(face(y0), y0, (i % 2 ? 1 : -1) * sg * 0.2 - 0.07); G.add(m); });
  }
}

function slidePad(S) {   // v278 (Ahmed, option 1 from her photos): the grey half-moon is a pad (v292: 1 m up, S.top), a short slide runs down from it into the grey circle,
  // and the walks that reach it (the outer walk both ways, the walk between the circle and the bed) rise to it: 1.5 m level, then 6 m ramps (1:12.5) down to the floor
  { const pos = []; for (const [x, y, z] of S.v) pos.push(...V(x, y, z).toArray());
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(S.f.flat()); g.computeVertexNormals();
    add(new THREE.Mesh(g, M.w), { curved: true, skipEdge: (a, b) => a.y < 0.126 && b.y < 0.126 }); }   // v296 (Ahmed's red marks): no line where a ramp runs out onto the floor
  { const pos = [], idx = []; for (const [ax, ay, at, ab, bx, by, bt, bb] of S.skirt) { const n = pos.length / 3;   // the ramps' side walls, from what they stand against up to the walk
      pos.push(...V(ax, ay, ab).toArray(), ...V(bx, by, bb).toArray(), ...V(bx, by, bt).toArray(), ...V(ax, ay, at).toArray()); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(new THREE.Mesh(g, M.w), { curved: true }); }
  if (S.curb) {   // v281 (Ahmed): the curbs along the ramps rise with them, the same height over the walk all the way, and the railing stands on them
    const C = S.curb, pos = []; for (const [x, y, z] of C.v) pos.push(...V(x, y, z).toArray());
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(C.f.flat()); g.computeVertexNormals(); add(new THREE.Mesh(g, M.w), { curved: true, skipEdge: onSeam });
    const wp = [], wi = []; for (const [ax, ay, at, bx, by, bt] of C.walls) { const n = wp.length / 3; wp.push(...V(ax, ay, 0).toArray(), ...V(bx, by, 0).toArray(), ...V(bx, by, bt).toArray(), ...V(ax, ay, at).toArray()); wi.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const w = new THREE.BufferGeometry(); w.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3)); w.setIndex(wi); w.computeVertexNormals(); add(new THREE.Mesh(w, M.w), { curved: true, skipEdge: onSeam }); }
  if (S.openlines) { const L = []; for (const e of S.openlines) for (let i = 0; i + 1 < e.length; i++) L.push(V(...e[i], FL + 0.012), V(...e[i + 1], FL + 0.012));   // v282 (Ahmed): the circle's curb opened between her two marks, its edges left light on the floor
    lines(L).material = new THREE.LineBasicMaterial({ color: 0x9a9a9a }); }
  for (const P of [S.post, S.post2]) if (P) {   // v283 (Ahmed): a post at the big curb's end by the lens, like the one at the music entrance (v284: same 45x45 cm size): 1.2 m on the circle side, its top sloping to 0.9 m outside; v296: a second one where the park fence on the sand curb ends at the ramp's foot
    const [cx, cy] = P.c, d = (x, y) => Math.hypot(x - cx, y - cy), ds = P.o.map(([x, y]) => d(x, y)), d0 = Math.min(...ds), d1 = Math.max(...ds);
    const m = prism(poly(P.o), 0, 1.2, M.w, true), pa = m.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) if (pa.getY(i) > 0.6) { const t = (d(pa.getX(i), -pa.getZ(i)) - d0) / (d1 - d0); pa.setY(i, 1.2 - 0.3 * t - m.position.y); }
    pa.needsUpdate = true; m.geometry.computeVertexNormals(); }
  S.rails.forEach((r, i) => (S.park || [5]).includes(i) ? parkFence(r) : rail(r, 1.0, 0.30));   // v285/v289 (Ahmed): along both sides of the ramp by the circle, the street's park fence on the low curbs   // v279 (Ahmed): the same railing as the site fence by the street       // railings both sides of the raised walks (photo: green rails)
  // v279 (Ahmed): no railing on the pad's edge over the circle
  if (S.bedrail) rail(S.bedrail, 1.0, 0.30);   // v280 (Ahmed): the pad stands high over the bed here, so the railing closes it     // and round the pad's edge over the circle, open where the slide starts
  // v279 (Ahmed): the slide taken away for now
}

function hut(x, y, face = 0) {   // v274 (Ahmed's photos): the pointed slatted hut by the bridge, a wooden "gothic" cocoon:
  // v276 (Ahmed): the open side 15 cm wider each way (1.30 m at the foot), the other seven share the rest; wider and squatter: 2.9 m across, shell 2.35 m high; v275: eight equal sides, 2.6 m across, 2.6 m high; was: 2.1 m across, shell 2.35 m high on 10 cm feet, about 2.7 m to the top of the ball; faceted from flat horizontal slats,
  // open at the front in one tall pointed arch framed by two curved timber ribs that meet under a small cap and ball
  const R = 1.45, H = 2.42, t = 0.04,   // v277 (Ahmed): 7 cm taller
  z0 = FL + 0.10, rho = (R * R + H * H) / (2 * R);
  const rz = (z) => Math.sqrt(rho * rho - z * z) - (rho - R);   // the pointed profile, from the base (z = 0) to the apex
  const rc = 0.09; const zc = Math.sqrt(rho * rho - (rc + rho - R) ** 2);   // the shell stops where the cap sits
  const open = 2 * Math.asin(0.65 / R), f = face * deg, nF = 7, a0 = f + open / 2, a1 = f + 2 * Math.PI - open / 2;
  const ang = []; for (let j = 0; j <= nF; j++) ang.push(a0 + (a1 - a0) * j / nF);
  const slat = 0.13, nZ = Math.max(2, Math.round(zc / slat)), zs = []; for (let k = 0; k <= nZ; k++) zs.push(zc * k / nZ);
  const P = (a, z, off = 0) => V(x + (rz(z) + off) * Math.cos(a), y + (rz(z) + off) * Math.sin(a), z0 + z);
  const pos = [], quad = (A, B, C, D) => pos.push(A, B, C, A, C, D);
  for (let j = 0; j < nF; j++) for (let k = 0; k < nZ; k++) {
    const [aa, ab] = [ang[j], ang[j + 1]], [za, zb] = [zs[k], zs[k + 1]];
    quad(P(aa, za), P(ab, za), P(ab, zb), P(aa, zb));                       // outer face
    quad(P(aa, za, -t), P(aa, zb, -t), P(ab, zb, -t), P(ab, za, -t));       // inner face
  }
  for (const [a, s] of [[a0, 1], [a1, -1]]) for (let k = 0; k < nZ; k++) quad(P(a, zs[k]), P(a, zs[k + 1]), P(a, zs[k + 1], -t), P(a, zs[k], -t));   // end faces at the opening
  for (let j = 0; j < nF; j++) { quad(P(ang[j], 0), P(ang[j], 0, -t), P(ang[j + 1], 0, -t), P(ang[j + 1], 0)); quad(P(ang[j], zc), P(ang[j + 1], zc), P(ang[j + 1], zc, -t), P(ang[j], zc, -t)); }   // bottom and top edges
  const g = new THREE.BufferGeometry().setFromPoints(pos); g.computeVertexNormals(); add(new THREE.Mesh(g, M.w));
  { const L = [];   // the slats: a line at every board joint, outside and in
    for (let k = 1; k < nZ; k++) for (let j = 0; j < nF; j++) for (const off of [0.003, -t - 0.003]) L.push(P(ang[j], zs[k], off), P(ang[j + 1], zs[k], off));
    lines(L); }
  // the two ribs: 10 cm timbers on the opening's edges, from the feet up to the cap; they butt the shell's end faces and stand 6 cm proud of it
  const rw = 0.10;
  for (const s of [1, -1]) { const p = [], aE = s > 0 ? a0 : a1;
    for (let k = 0; k < nZ; k++) { const z1 = zs[k], z2 = zs[k + 1];
      const aw = (z) => rw / Math.max(rz(z), rc);   // the rib's width as an angle at that height
      const C = (z, side, off) => { const a = aE - s * side * aw(z); return P(a, z, off); };
      const q = [[0, 0.06], [1, 0.06], [1, -t], [0, -t]];
      for (let m = 0; m < 4; m++) { const [s1, o1] = q[m], [s2, o2] = q[(m + 1) % 4]; quad(C(z1, s1, o1), C(z1, s2, o2), C(z2, s2, o2), C(z2, s1, o1)); }
      if (k === 0) quad(C(0, 0, 0.06), C(0, 0, -t), C(0, 1, -t), C(0, 1, 0.06));
      if (k === nZ - 1) quad(C(zc, 0, 0.06), C(zc, 1, 0.06), C(zc, 1, -t), C(zc, 0, -t)); }
    const rg = new THREE.BufferGeometry().setFromPoints(p.length ? p : pos.splice(pos.length - (nZ * 24 + 12), nZ * 24 + 12)); rg.computeVertexNormals(); add(new THREE.Mesh(rg, M.w)); }
  { const cap = new THREE.Mesh(new THREE.CylinderGeometry(rc + 0.03, rc + 0.03, 0.08, 24), M.w); cap.position.copy(V(x, y, z0 + zc + 0.04)); add(cap);   // v276 (Ahmed): cap and ball smaller
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 16), M.w); neck.position.copy(V(x, y, z0 + zc + 0.10)); add(neck, { hull: true });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), M.w); ball.position.copy(V(x, y, z0 + zc + 0.12 + 0.075 - 0.004)); add(ball, { hull: true }); }
  for (let j = 0; j <= nF; j++) { const a = ang[j], c = P(a, 0, -t / 2);   // short feet under the shell, 10 cm, from the floor to its underside
    const ft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.10, 0.06), M.w); ft.position.set(c.x, FL + 0.05, c.z); ft.rotation.y = -a; add(ft); }
}

function helica(x, y, a = 0) {   // inclusive carousel "Helica" (KBT 280.041.001.001, Ahmed's photos and the maker's drawing):
  // a 2.27 m tread-plate disc set in a pit so it is flush with the ground (178 mm deep), 864 mm from the pit bottom to the top rail (so 686 mm over the deck);
  // two seat units face each other across the disc, each a blue seat in a tube frame with a back rail along the rim and two arm rails; the open lane between them takes a wheelchair
  const R = 2.27 / 2, ca = Math.cos(a * deg), sa = Math.sin(a * deg), P = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca], W = (u, v, z) => V(...P(u, v), z);
  const pipe = (pts, r = 0.022) => {   // bent steel tube through local points [u, v, z], corners rounded
    const cp = new THREE.CurvePath(), p = pts.map(([u, v, z]) => W(u, v, z)), rb = 0.08;
    let cur = p[0];
    for (let i = 1; i < p.length; i++) { if (i < p.length - 1) { const a1 = p[i].clone().sub(p[i - 1]), a2 = p[i + 1].clone().sub(p[i]), e = Math.min(rb, a1.length() / 2, a2.length() / 2);
        const pin = p[i].clone().addScaledVector(a1.normalize(), -e), pout = p[i].clone().addScaledVector(a2.normalize(), e);
        cp.add(new THREE.LineCurve3(cur, pin)); cp.add(new THREE.QuadraticBezierCurve3(pin, p[i].clone(), pout)); cur = pout; }
      else cp.add(new THREE.LineCurve3(cur, p[i])); }
    add(new THREE.Mesh(new THREE.TubeGeometry(cp, 24 * p.length, r, 12, false), M.w), { hull: true, hw: 0.006 }); };
  const z0 = FL, zf = FL + 0.02, ring = (r) => { const q = []; for (let i = 0; i <= 96; i++) { const t = i / 96 * Math.PI * 2; q.push([r * Math.cos(t), r * Math.sin(t)]); } return q; };
  prism(poly(ring(R * 0.95).map(([u, v]) => P(u, v))), z0, zf);   // the turning tread-plate disc
  { const s2 = new THREE.Shape(ring(R).map(([u, v]) => new THREE.Vector2(...P(u, v)))); s2.holes.push(new THREE.Path(ring(R * 0.95).map(([u, v]) => new THREE.Vector2(...P(u, v))))); prism(s2, z0, zf); }   // its coloured edge band, turns with it
  { const s3 = new THREE.Shape(ring(R + 0.05).map(([u, v]) => new THREE.Vector2(...P(u, v)))); s3.holes.push(new THREE.Path(ring(R + 0.005).map(([u, v]) => new THREE.Vector2(...P(u, v))))); prism(s3, z0, z0 + 0.012); }   // fixed dark rim of the pit, a small gap from the disc
  lines(ring(0.2).map(([u, v]) => W(u, v, zf + 0.001)).flatMap((p, i, A) => i ? [A[i - 1], p] : []));   // centre bearing cover
  { const L = []; for (const t of [0, Math.PI]) L.push(W(0.2 * Math.cos(t), 0.2 * Math.sin(t), zf + 0.001), W(R * 0.95 * Math.cos(t), R * 0.95 * Math.sin(t), zf + 0.001)); lines(L); }   // plate joint
  // read from the maker's side drawing (2270 wide, 864 from the pit floor, deck 178): top rail 686 mm over the deck, middle rail about 0.50 m, seat top about 0.28 m;
  // each seat unit is about 0.66 m deep, standing right at the rim. From the photos: a long lens seat along the rim, a fence behind it (top and middle rail on three posts),
  // and at one end the top rail sweeps round and forward, over the end of the seat, down to a leg on the deck (the "helix"); the open middle takes the wheelchair
  const zt = zf + 0.686, zm = zf + 0.5, zs = zf + 0.28, rb = 0.99;
  for (const k of [0, 1]) {   // the two seat units, turned half round
    const S = k ? -1 : 1, pp = (u, v, z) => [S * u, S * v, z];
    const at = (deg_, r = rb) => [r * Math.cos(deg_ * deg), r * Math.sin(deg_ * deg)];
    const arc = (d0, d1, z, n = 12, r = rb) => { const q = []; for (let i = 0; i <= n; i++) q.push(pp(...at(d0 + (d1 - d0) * i / n, r), z)); return q; };
    const A0 = 118, A1 = 68, Am = 93;   // fence from the plain end (A0) to the helix end (A1), middle post at Am
    pipe([pp(...at(A0), zf), ...arc(A0, A1, zt).slice(0, -1), pp(...at(A1 - 4), zt), pp(0.62, 0.62, zt - 0.06), pp(0.5, 0.42, zt - 0.2), pp(0.42, 0.36, zf + 0.42), pp(0.42, 0.36, zf)], 0.022);   // top rail: up the end post, along the rim, then round and forward over the seat end, down to a leg
    pipe([pp(...at(Am), zf), pp(...at(Am), zt - 0.022)], 0.022);   // middle post
    pipe([pp(...at(A1 + 2), zf), pp(...at(A1 + 2), zt - 0.04)], 0.022);   // post under the helix end
    pipe(arc(A0, A1 + 2, zm, 12), 0.018);   // middle rail, post to post
    pipe([pp(...at(A1 + 2), zm - 0.16), pp(0.58, 0.52, zm - 0.12), pp(0.47, 0.38, zm - 0.1)], 0.018);   // lower helix rail from the end post round to the front leg
    // seat: a blue lens plate, long side along the rim, about 0.9 m by 0.26 m
    const L = 0.46, cv = 0.76, w = 0.13, sp = [];
    for (let i = 0; i <= 24; i++) { const t = -1 + 2 * i / 24; sp.push([S * (t * L - 0.04), S * (cv + w * (1 - t * t))]); }
    for (let i = 24; i >= 0; i--) { const t = -1 + 2 * i / 24; sp.push([S * (t * L - 0.04), S * (cv - w * (1 - t * t))]); }
    prism(poly(sp.map(([u, v]) => P(u, v))), zs - 0.03, zs);
    pipe([pp(...at(A0 - 3), zs - 0.045), pp(-0.3, cv, zs - 0.045), pp(0.3, cv, zs - 0.045), pp(0.42, 0.38, zs - 0.045)], 0.016);   // seat bearer: from the end post under the seat to the front leg
    pipe([pp(0.0, cv, zs - 0.06), pp(...at(Am), zs - 0.06)], 0.016);   // and back to the middle post
  }
}
function carousel(x, y, a = 0) {   // inclusive carousel (Ahmed's photos from Magical Bridge Morgan Hill; Goric Inclusive Carousel, takes two wheelchairs):
  // Goric Integration Carousel (Ahmed's photos and maker's renders): a 3.2 m steel tread-plate floor flush with the ground in a red rim, a stationary table in the middle;
  // two curved benches on the rim facing the table, and two wheelchair bays, each against a short wall on a square pillar, closed behind by safety bars
  const R = 1.6, ca = Math.cos(a * deg), sa = Math.sin(a * deg), P = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca], W = (u, v, z) => V(...P(u, v), z);
  const pipe = (pts, r = 0.02) => {   // a bent steel tube through local points [u, v, z], corners rounded
    const cp = new THREE.CurvePath(), p = pts.map(([u, v, z]) => W(u, v, z)), rb = 0.07;
    let cur = p[0];
    for (let i = 1; i < p.length; i++) { if (i < p.length - 1) { const a1 = p[i].clone().sub(p[i - 1]), a2 = p[i + 1].clone().sub(p[i]), e = Math.min(rb, a1.length() / 2, a2.length() / 2);
        const pin = p[i].clone().addScaledVector(a1.normalize(), -e), pout = p[i].clone().addScaledVector(a2.normalize(), e);
        cp.add(new THREE.LineCurve3(cur, pin)); cp.add(new THREE.QuadraticBezierCurve3(pin, p[i].clone(), pout)); cur = pout; }
      else cp.add(new THREE.LineCurve3(cur, p[i])); }
    add(new THREE.Mesh(new THREE.TubeGeometry(cp, 24 * p.length, r, 10, false), M.w), { hull: true, hw: 0.008 }); };
  const z0 = FL, zf = FL + 0.02;   // floor top, 2 cm over the ground
  const ring = []; for (let i = 0; i <= 96; i++) { const t = i / 96 * Math.PI * 2; ring.push([R * Math.cos(t), R * Math.sin(t)]); }
  prism(poly(ring.map(([u, v]) => P(u, v))), z0, zf);   // the turning tread-plate floor
  { const s2 = new THREE.Shape(ring.map(([u, v]) => new THREE.Vector2(...P(u * 1.05, v * 1.05)))); s2.holes.push(new THREE.Path(ring.map(([u, v]) => new THREE.Vector2(...P(u, v))))); prism(s2, z0, z0 + 0.012); }   // red rubber rim round it, fixed
  { const L = []; for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2 + Math.PI / 4; L.push(W(0.2 * Math.cos(t), 0.2 * Math.sin(t), zf + 0.001), W(R * Math.cos(t), R * Math.sin(t), zf + 0.001)); } lines(L); }   // plate joints
  cyl(...P(0, 0), 0.1, zf, FL + 0.3, M.w, 32); cyl(...P(0, 0), 0.065, FL + 0.3, FL + 0.74, M.w, 24);   // the stationary table: a post through the floor, wider at its foot
  cyl(...P(0, 0), 0.36, FL + 0.74, FL + 0.76, M.w, 48); cyl(...P(0, 0), 0.36, FL + 0.76, FL + 0.8, M.w, 48, 0.04);   // a round dish at 0.75 m (wheelchair height), a low cone in it
  // plan (photos 2/7, 3/7, 4/7): two parallel walls run straight across the floor, one on each side of the table, each through a dark post beside the table.
  // The lane between the walls holds a wheelchair bay at each end, facing the table, closed by a frame of safety bars; the two side pieces hold a curved bench each.
  const d = 0.48, zt = FL + 0.53, ue = 1.3;   // post 5 cm over the wall top (Ahmed)
  for (const k of [0, 1]) {   // the two walls (mirrored across the lane)
    const S = k ? -1 : 1;
    { const rr = 0.06, hx = 0.11, hy = 0.08, pts = [];   // dark post on the wall, beside the table: rounded corners like the photo (Ahmed, photo 6/7)
      for (const [cx, cy, t0] of [[hx - rr, hy - rr, 0], [-hx + rr, hy - rr, 90], [-hx + rr, -hy + rr, 180], [hx - rr, -hy + rr, 270]])
        for (let i = 0; i <= 6; i++) { const t = (t0 + i * 15) * deg; pts.push(P(cx + rr * Math.cos(t), S * d + cy + rr * Math.sin(t))); }
      prism(poly(pts), zf, zt, M.w, true); }
    for (const T of [1, -1]) {   // the wall's two panels, one each side of the post, in a tube frame
      rbox(...P(T * (0.11 + ue) / 2, S * d), a, ue - 0.11 - 0.02, 0.02, FL + 0.14, FL + 0.45);   // wall top a little over the bench seat (Ahmed: seat height + 7 cm)
      pipe([[T * ue, S * d, zf], [T * ue, S * d, FL + 0.48], [T * 0.11, S * d, FL + 0.48]]);
      pipe([[T * ue, S * d, FL + 0.11], [T * 0.11, S * d, FL + 0.11]], 0.016);
    }
  }
  for (const k of [0, 1]) {   // the same bay and bench at both ends, turned half round
    const S = k ? -1 : 1, Q = (u, v) => [S * u, S * v], pp = (u, v, z) => [S * u, S * v, z];
    // wheelchair bay at this end of the lane: a frame of bars at 0.9 m, across the rim end and along both walls, sloping down onto the two posts
    const zb = FL + 0.85, vb = d - 0.07, ur = 1.42, ui = 0.6;
    pipe([pp(0.06, d - 0.1, zt - 0.1), pp(ui, vb, zb), pp(ur, vb, zb), pp(ur, -vb, zb), pp(ui, -vb, zb), pp(0.06, -d + 0.1, zt - 0.1)]);   // ends fixed on the inner (lane) face of each post (Ahmed); no hinge/latch sleeves (Ahmed)
    for (const v of [vb, -vb]) pipe([pp(1.0, v, zb - 0.02), pp(0.78, v, zf)], 0.016);   // slanting braces (no upright legs at the rim end: Ahmed)
    // bench in the side piece beyond the wall, curved with the rim, facing the table, with a back rail
    const a0 = 55 * deg, a1 = 125 * deg, n = 14, seat = [], r0 = 1.08, r1 = 1.42;
    for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; seat.push(Q(r1 * Math.cos(t), r1 * Math.sin(t))); }
    for (let i = n; i >= 0; i--) { const t = a0 + (a1 - a0) * i / n; seat.push(Q(r0 * Math.cos(t), r0 * Math.sin(t))); }
    prism(poly(seat.map(([u, v]) => P(u, v))), FL + 0.38, FL + 0.41);   // seat
    const arc = (r, z) => { const q = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; q.push(pp(r * Math.cos(t), r * Math.sin(t), z)); } return q; };
    const rb = 1.5;   // back rail along the rim at 0.75 m, down to the floor at both ends, with a middle post
    pipe([pp(rb * Math.cos(a0), rb * Math.sin(a0), zf), ...arc(rb, FL + 0.75), pp(rb * Math.cos(a1), rb * Math.sin(a1), zf)]);
    pipe([...arc(1.38, FL + 0.38 - 0.016)], 0.016);   // seat bearer under the seat's back edge
    for (const t of [a0, a1]) pipe([pp(1.38 * Math.cos(t), 1.38 * Math.sin(t), FL + 0.38 - 0.032), pp(rb * Math.cos(t), rb * Math.sin(t), FL + 0.3)], 0.014);   // seat brackets to the back rail
    for (const t of [a0, a1]) pipe([pp(r0 * Math.cos(t), r0 * Math.sin(t), zf), pp(r0 * Math.cos(t), r0 * Math.sin(t), FL + 0.38)], 0.016);   // front legs
  }
}

function swing(x, y, a) {   // A-frame swing along the ring, a real playground size (Ahmed: smaller, thinner posts): 3.4 m beam, 2.3 m high, two seats on chains
  const t = [Math.cos((a + 90) * deg), Math.sin((a + 90) * deg)], n = [Math.cos(a * deg), Math.sin(a * deg)], L = 1.7, H = 2.3, rb = 0.045, rl = 0.035;
  const leg = (s, w) => { const b = V(x + t[0] * L * s + n[0] * w, y + t[1] * L * s + n[1] * w, FL), top = V(x + t[0] * L * s, y + t[1] * L * s, H - rb);   // legs stop under the beam
    const d = top.clone().sub(b), m = new THREE.Mesh(new THREE.CylinderGeometry(rl, rl, d.length(), 12), M.w);
    m.position.copy(b.clone().add(top).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); add(m, { hull: true, hw: 0.012 }); };
  for (const s of [-1, 1]) for (const w of [-0.8, 0.8]) leg(s, w);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(rb, rb, L * 2 + 0.2, 12), M.w); beam.position.copy(V(x, y, H));
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(t[0], t[1], 0).normalize()); add(beam, { hull: true, hw: 0.012 });
  const ch = [];
  for (const s of [-0.75, 0.75]) { const sx = x + t[0] * s, sy = y + t[1] * s;
    rbox(sx, sy, -a, 0.4, 0.2, 0.45, 0.5);
    for (const e of [-0.17, 0.17]) ch.push(V(sx + t[0] * e, sy + t[1] * e, 0.5), V(sx + t[0] * e, sy + t[1] * e, H - rb)); }
  lines(ch);
}

function parkFence(pts, H = 1.5, P = 0.08) {   // v290: a 4th value per point gives the fence top there (so it can follow the fence opposite)
  pts = pts.map((p) => p.length > 3 ? p : [p[0], p[1], p[2], p[2] + H]);   // v285 (Ahmed): the park fence by the street (posts every ~2.5 m, two rails, pickets every 12 cm), following a sloped run of plan points [x, y, z]
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const Lt = cum[cum.length - 1], n = Math.max(1, Math.round(Lt / 2.5)), at = (s) => { let j = 0; while (j < pts.length - 2 && cum[j + 1] < s) j++; const t = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1); return [0, 1, 2, 3].map((k) => pts[j][k] + (pts[j + 1][k] - pts[j][k]) * t); };
  const Q = []; for (let k = 0; k <= n; k++) Q.push(at(Math.min(Lt - P / 2, Math.max(P / 2, Lt * k / n))));
  const ob = (a, b, w, t) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), m = new THREE.Mesh(new THREE.BoxGeometry(d.length(), t, w), M.w);   // a bar from a to b, w wide across, t tall
    m.position.copy(A.clone().add(B).multiplyScalar(0.5)); const h = new THREE.Vector3(d.x, 0, d.z).normalize(); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), h);
    m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-h.z, 0, h.x), Math.atan2(d.y, Math.hypot(d.x, d.z)))); return add(m); };
  const L = [];
  Q.forEach((q, k) => { const a = Q[Math.max(0, k - 1)], b = Q[Math.min(n, k + 1)], ux = b[0] - a[0], uy = b[1] - a[1], ul = Math.hypot(ux, uy) || 1;
    const h = q[3] - q[2], m = new THREE.Mesh(new THREE.BoxGeometry(P, h, P), M.w); m.position.copy(V(q[0], q[1], q[2] + h / 2)); m.rotation.y = Math.atan2(uy / ul, ux / ul); add(m); });   // posts standing on the curb
  for (let k = 0; k < n; k++) {   // v286 (Ahmed): rails and pickets follow the curb's curve between the posts, not straight chords
    const s0 = Math.max(P / 2, Lt * k / n) + P / 2, s1 = Math.min(Lt - P / 2, Lt * (k + 1) / n) - P / 2, m = Math.max(2, Math.ceil((s1 - s0) / 0.15));
    for (const top of [false, true]) {
      const C = new THREE.CatmullRomCurve3(Array.from({ length: m + 1 }, (_, j) => { const p = at(s0 + (s1 - s0) * j / m); return V(p[0], p[1], (top ? p[3] - 0.1 : p[2] + 0.12) + 0.025); }));
      const sh = new THREE.Shape([new THREE.Vector2(-0.025, -(P - 0.04) / 2), new THREE.Vector2(0.025, -(P - 0.04) / 2), new THREE.Vector2(0.025, (P - 0.04) / 2), new THREE.Vector2(-0.025, (P - 0.04) / 2)]);
      add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { steps: m * 2, bevelEnabled: false, extrudePath: C }), M.w), { curved: true }); }
    for (let u = s0 + 0.12; u < s1 - 0.06; u += 0.12) { const [x, y, z, t] = at(u); L.push(V(x, y, z + 0.17), V(x, y, t - 0.1)); } }   // pickets between the rails, along the curve
  lines(L);
}

function rail(pts, h = 1.0, step = 1.0) {   // step: the spacing of the uprights
  const L = [];
  for (let i = 0; i < pts.length - 1; i++) { const [ax, ay, az = 0, at = az + h] = pts[i], [bx, by, bz = 0, bt = bz + h] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));   // v301: a 4th value per point gives the top there (one smooth top line)
    for (let k = 0; k <= n; k++) { const t = k / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; if (k < n || i === pts.length - 2) L.push(V(x, y, z), V(x, y, at + (bt - at) * t)); }
    for (const f of [0.5, 1]) L.push(V(ax, ay, at - h * (1 - f)), V(bx, by, bt - h * (1 - f))); }   // both rails run parallel to the top
  lines(L);
}

function ribbon(pts, w, z0, z1, mat) {   // a walk or trail of width w along a list of plan points
  const l = [], r = [];
  pts.forEach(([x, y], i) => { const [nx, ny] = pts[Math.min(i + 1, pts.length - 1)], [px, py] = pts[Math.max(i - 1, 0)], dx = nx - px, dy = ny - py, d = Math.hypot(dx, dy);
    l.push([x - dy / d * w / 2, y + dx / d * w / 2]); r.push([x + dy / d * w / 2, y - dx / d * w / 2]); });
  return prism(poly([...l, ...r.reverse()]), z0, z1, mat, true);
}

// ---------- the plan (layout v3): every outline below is Ahmed's agreed 2D layout, exported from the zone scripts ----------
const J = await (await fetch("./layout.json?v=119")).json();
const TOP = 2.0;   // the high level: car park / park entrance; the playground floor is 0 (Ahmed: 2 m, like the real slide bank)
const shp = (p) => { const s = poly(p.o); for (const h of p.h || []) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))); return s; };
const CUT = {}; for (const c of (J.slidepad && J.slidepad.curb && J.slidepad.curb.cut) || []) CUT[c.key + c.i] = c;
SEAMS = (J.slidepad && J.slidepad.seam) || [];   // v281: curbs partly raised along the slide pad's ramps
const each = (list, f) => list.forEach((p, i) => { const k = list === J.curb_play ? "curb_play" + i : list === J.curb_garden ? "curb_garden" + i : null;
  if (k && CUT[k]) { for (const r of CUT[k].rest) { SEAMON = true; try { f(shp(r), p); } finally { SEAMON = false; } } return; } f(shp(p), p); });
function garden(shape, h = 0.13) { const m = prism(shape, 0, h, M.plant, true); m.userData.noEdge = true; return m; }   // planting flush with the walk; its curb draws the edge, so no extra line along the curbs (Ahmed)
function line3(pts, z = 0.13, closed = false) {   // a drawn line on the ground
  const q = closed ? [...pts, pts[0]] : pts; lines(q.slice(1).flatMap((p, i) => [V(q[i][0], q[i][1], q[i][2] ?? z), V(p[0], p[1], p[2] ?? z)]));
}
const inEdge = (() => { const e = J.edge; return (x, y) => { let c = false; for (let i = 0, j = e.length - 1; i < e.length; j = i++) {
  const [xi, yi] = e[i], [xj, yj] = e[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }; })();
const inPoly = (o, x, y) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [xi, yi] = o[i], [xj, yj] = o[j];
  if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

function ground() {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), M.lawn); g.rotation.x = -Math.PI / 2; g.position.copy(V(0, 10, -0.02));   // the site ends at Ahmed's square: x -60..60, y -50..70
  g.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 120; }); add(g, { noEdge: true });
  { const s = poly(J.edge); s.holes.push(new THREE.Path(J.bed0x.o.map(([x, y]) => new THREE.Vector2(x, y)))); prism(s, 0, 0.12, M.w, true); }   // v246: the plaza bed is sunk into the floor (Ahmed)                 // the agreed outer edge: one concrete floor, the zones sit on it
  J.walkline.forEach((l) => line3(l, 0.125));                              // the 2.5 m walk all round, inside the edge
  each(J.plateau, (s) => { prism(s, -0.02, TOP, M.lawn).userData.skipEdge = (a, b) => {   // no line where the east land meets it flush (Ahmed crossed it out)
    const sy = (q) => Math.abs(-q.z - 28.554) < 0.01;
    if (J.terrain && [a, b].every((q) => q.x < J.terrain.l1[1][0] + 0.01 && Math.abs(-q.z - J.terrain.l1[0][1]) < 0.01)) return true;   // v143: no line where the slope leaves the high ground
    if ([a, b].every((q) => Math.abs(q.y) < 0.005 && (Math.abs(Math.abs(q.x) - 60) < 0.01 || Math.abs(-q.z - 70) < 0.01))) return true;   // v143: no line where the high ground sits on the ground's thickness   // v142: no line where the slope's cut meets the high ground's
    return (sy(a) && sy(b) && a.x > 19.6 && b.x > 19.6) || (Math.abs(a.x - 60) < 0.01 && Math.abs(b.x - 60) < 0.01 && sy(a) && sy(b)); }; });         // high ground north of the playground (car park / entrance level)
  for (const [L, mat] of [[J.eastland, M.lawn], [J.innerramp, M.w]]) if (L) {   // Ahmed: the land east of the walk goes down with it, at its slope; inside, the low ground by the house bridge is a ramp at an angle up to the walk's edge
    const pos = [], uv = [], idx = [];
    for (const [x, y, z] of L.v) { pos.push(...V(x, y, z).toArray()); uv.push(x, y); }
    for (const [a, b, c] of L.f) { const A = L.v[a], B = L.v[b], C = L.v[c]; ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0) ? idx.push(a, b, c) : idx.push(a, c, b); }
    const n = L.v.length; L.skirt.forEach(([x, y, z]) => { pos.push(...V(x, y, z).toArray(), ...V(x, y, -0.02).toArray()); uv.push(y, z, y, 0); });
    for (let i = 0; i < L.skirt.length - 1; i++) { const a = n + 2 * i; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); add(m, L === J.innerramp ? { curved: true, skipEdge: (p, q) => p.y < 0.2 && q.y < 0.2 } : { noEdge: true });   // Ahmed: the slope stays, no line where it runs out onto the floor   // the angled ramp draws its rim, so its meeting with the walls under the bridge shows (Ahmed)
  }
  if (J.eastland) { const K = J.eastland.skirt; lines(K.slice(1).flatMap((q, i) => [V(...K[i]), V(...q)])); lines([V(K[0][0], K[0][1], -0.01), V(K[0][0], 70, -0.01)]); }   // the east land's open side drawn like the walk's: its sloping top and its foot (Ahmed)
  {   // v142 (Dr. Yasmine): the ground has a 20 cm thickness, seen at the edges of the site
    const C = [[-60, -50], [60, -50], [60, 70], [-60, 70], [-60, -50]], R = [];   // in 1 m steps, so the lines draw like the rest
    for (let k = 0; k < 4; k++) { const [ax, ay] = C[k], [bx, by] = C[k + 1], n = Math.round(Math.hypot(bx - ax, by - ay)); for (let i = 0; i < n; i++) R.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]); } R.push(C[4]);
    meshL({ v: [], f: [], w: [{ p: R.map(([x, y]) => [x, y, -0.02, -0.22]) }], e: [R.map(([x, y]) => [x, y, -0.22]), ...(() => { const hi = (x, y) => { const px = x - Math.sign(x) * 0.05 * (Math.abs(x) > 59.9), py = y - (y > 69.9 ? 0.05 : 0) + (y < -49.9 ? 0.05 : 0); return J.plateau.some((q) => inPoly(q.o, px, py)) || (J.terrain && px < J.terrain.l1[1][0] && py > J.terrain.l2[0][1] - 0.01); }, out = []; let run = null;   // v143: the ground's top edge only where nothing stands on it
      for (let i = 0; i < R.length - 1; i++) { const [ax, ay] = R[i], [bx, by] = R[i + 1]; if (hi((ax + bx) / 2, (ay + by) / 2)) { run = null; continue; } if (!run) { run = [[ax, ay, -0.02]]; out.push(run); } run.push([bx, by, -0.02]); } return out; })()].concat(C.slice(0, 4).map(([x, y]) => [[x, y, -0.22], [x, y, -0.02]])) }, M.w);
  }
  if (J.terrain) { meshL(J.terrain.band, M.lawn); if (J.terrain.gplant) meshL(J.terrain.gplant, M.plant); if (J.terrain.gcurb) meshL(J.terrain.gcurb, M.w); }   // v140 (Dr. Yasmine): the slope between the two contour lines, and the high garden following the ground
  if (J.innerramp) J.innerramp.toe.forEach((l) => line3(l, 0.125));   // where the angled ramp by the house bridge meets the floor
  for (const f of J.edgefence) { const P = (f === J.edgefence[0] && J.slidepad) ? J.slidepad.ef0.map((q) => q.slice()) : f.p.map(([x, y]) => [x, y, f.z]);   // v278: over the raised walk by the slide pad the fence rides up with it
    if (f.z < 1 && J.ramp) { const e = J.ramp[J.ramp.length - 1]; if (Math.hypot(e[0] - P[0][0], e[1] - P[0][1]) < 1.5) P.unshift([e[0], e[1], f.z]); } rail(P, 1.0, 0.30); }   // v160 (Dr. Yasmine): lighter, every other upright   // v159: the edge railing starts right where the east walk's railing ends, no gap   // the same railing all round the outer edge (Ahmed)
}

const FL = 0.13;   // play floors: flush with the walk (Ahmed), only the material changes
function flat(shape, mat) { const m = prism(shape, 0, FL, mat, true); m.userData.noEdge = true; return m; }
function zones() {
  each(J.sand, (s) => flat(s, M.sand));                    // swings: sand
  each(J.spin, (s) => flat(s, M.w));                       // spinning zone: rubber
  each(J.grey, (s) => flat(s, M.w));                       // shade circle: rubber
  each(J.moval, (s) => flat(s, M.w));                      // music oval: one floor (photo)
  // v260 (Ahmed): the leaf's floor is the plaza floor itself, so the lines left where the curb was taken away lie flat on it
  prism(poly(J.leaf_curb_c), 0, 0.57, M.w, true);   // v260 (Ahmed): the big curb stops at her two marks; the south-east stretch is taken away
  { const L = []; for (const e of J.ring_cut_lines || []) for (let i = 0; i + 1 < e.length; i++) L.push(V(...e[i], FL + 0.012), V(...e[i + 1], FL + 0.012));   // v272 (Ahmed): where the music ring was opened up, its two edges stay as light lines on the floor
    lines(L).material = new THREE.LineBasicMaterial({ color: 0x9a9a9a }); }
  { const L = []; for (const e of J.sand_cut_lines || []) for (let i = 0; i + 1 < e.length; i++) L.push(V(...e[i], FL + 0.012), V(...e[i + 1], FL + 0.012));   // v287 (Ahmed): the sand pit's curb taken away on both long sides, only its outer edge (by the walk) stays as a light line
    lines(L).material = new THREE.LineBasicMaterial({ color: 0x9a9a9a }); }
  { const L = []; for (const e of J.leaf_cut_lines) for (let i = 0; i + 1 < e.length; i++) L.push(V(...e[i], WALK + 0.002), V(...e[i + 1], WALK + 0.002));
    lines(L).material = new THREE.LineBasicMaterial({ color: 0x9a9a9a }); }   // its two edges stay as light lines on the floor   // v259 (Ahmed): the big seat-height curb all round the west leaf, like the plaza                     // west leaf, lower part (use still open)
  each(J.gardens, (s, p) => p === J.gardens[0] ? garden(shp(J.bed0x), 0.07) : p === J.gardens[7] ? garden(shp(J.leaf_bed), p.low ? 0.01 : 0.13) : garden(s, p.low ? 0.01 : 0.13));   // v252: both plaza beds reach the thin curb (Ahmed)   // v246: the bed beside the spinning plaza sits 5 cm under the ground, no curb (Ahmed)   // v158b: a bed at the grass level                                     // all the agreed gardens
  each(J.curb_play, (s, p) => { if (p !== J.curb_play[1]) prism(s, 0, 0.57, M.w, true); });   // thick seat-height curb round each play area
  { // v247 (Ahmed's marks): the plaza curb cut at her six black lines: blue = small curb, red = none, the rest stays the big curb
    const p = J.curb_play[1], o = p.o, h = p.h[0], n = o.length, m = h.length;
    const near = (a, [x, y]) => a.reduce((b, q, i) => ((q[0] - x) ** 2 + (q[1] - y) ** 2 < (a[b][0] - x) ** 2 + (a[b][1] - y) ** 2 ? i : b), 0);
    const cut = [[-4.97, 3.26], [-0.88, 9.18], [12.96, 4.14], [15.62, -4.03], [14.61, -9.31], [-4.63, -10.82]].map((q) => { const i = near(o, q); return [i, near(h, o[i])]; });
    [[0, 0], [1, 0.27], [2, 0.57], [3, 0], [4, 0.27], [5, 0.57]].forEach(([k, z]) => {
      const [ia, ja] = cut[k], [ib, jb] = cut[(k + 1) % 6], pts = [];
      if (J.pc_fix && J.pc_fix[k]) { const f = J.pc_fix[k]; prism(Array.isArray(f) ? poly(f) : shp(f), 0, z, M.w, true); return; }   // v254 (Ahmed): the corner by the north bed closed clean: the big curb runs to the corner with a square end, the thin one stops at its face
      if (!z) {   // v248 (Ahmed): where the curb was taken away, its two edges stay as two lines on the floor
        const L = [];
        for (let i = ia; i !== ib; i = (i - 1 + n) % n) L.push(V(...o[i], FL + 0.002), V(...o[(i - 1 + n) % n], FL + 0.002));
        for (let j = jb; j !== ja; j = (j - 1 + m) % m) L.push(V(...(k === 0 && j === jb && J.pc_fix ? J.pc_fix.S : h[j]), FL + 0.002), V(...h[(j - 1 + m) % m], FL + 0.002));   // v255: the inner line runs up to the thin curb's face
        lines(L).material = new THREE.LineBasicMaterial({ color: 0x9a9a9a }); return;   // v249: a lighter grey (Ahmed)
      }
      if (z < 0.5) {   // v250 (Ahmed): the small curbs are the thin kind (15 cm, like the garden curbs), on the bed side of the old ring
        if (k === 1) {   // v253 (Ahmed): the north one goes back out against the bed, so the plaza grows and it meets the bed's own thin curb
          const out = [];
          for (let i = ia; ; i = (i - 1 + n) % n) { out.push(o[i]); if (i === ib) break; }
          const inn = out.map((q) => { const r = h[near(h, q)], d = Math.hypot(r[0] - q[0], r[1] - q[1]), t = 0.15 / d; return [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]; });
          prism(poly([...out, ...inn.reverse()]), 0, z, M.w, true); return;
        }
        const inn = [];   // v251 (Ahmed): on the inner edge of the old ring, the plaza side
        for (let j = jb; ; j = (j - 1 + m) % m) { inn.push(h[j]); if (j === ja) break; }
        const out = inn.map((q) => { const r = o[near(o, q)], d = Math.hypot(r[0] - q[0], r[1] - q[1]), t = 0.15 / d; return [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]; });
        prism(poly([...inn, ...out.reverse()]), 0, z, M.w, true); return;
      }
      for (let i = ia; ; i = (i - 1 + n) % n) { pts.push(o[i]); if (i === ib) break; }   // outer edge runs one way...
      for (let j = jb; ; j = (j - 1 + m) % m) { pts.push(h[j]); if (j === ja) break; }   // ...the inner edge back the other way
      prism(poly(pts), 0, z, M.w, true);
    });
  }
  each(J.curb_garden, (s, p) => { if (p === J.curb_garden[8]) prism(shp(J.leaf_bedcurb), 0, 0.27, M.w, true); else if (p !== J.curb_garden[0] && p !== J.curb_garden[1]) prism(s, 0, p.z || 0.27, M.w, true); });   // v291: the edge curb by the sand garden is thick (z 0.57)   // v256: the north bed's curb is one piece with the plaza's thin curb (pc_fix[1])   // v246: no curb round the plaza bed (Ahmed)
  each(J.highgarden || [], (s) => { prism(s, TOP, TOP + 0.13, M.plant, true).userData.noEdge = true; });   // v131 (Dr. Yasmine): the planted area on the high ground by the fence
  each(J.highcurb || [], (s) => prism(s, TOP, TOP + 0.27, M.w, true));
  each(J.crescent, (s) => J.slidepad ? prism(poly(J.slidepad.cres), 0, J.slidepad.top, M.pave, true) : flat(s, M.pave));   // v278 (Ahmed, option 1): the grey half-moon raised into a pad for the slide                               // crescent of different paving west of the grey circle
  each(J.curb_cres, (s) => prism(s, 0, J.slidepad ? J.slidepad.top : 0.27, M.w, true));   // v278: its curb is now the pad's retaining wall, flush with the pad
  if (J.slidepad) slidePad(J.slidepad);
  if (J.padslope) {   // v304 (Ahmed, her photos): the pad's edge over the circle slopes down to the floor as a bank, and two slides side by side run down it
    const P = J.padslope, mesh = (v, f) => { const pos = []; for (const [x, y, z] of v) pos.push(...V(x, y, z).toArray());
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(f.flat()); g.computeVertexNormals(); return g; };
    add(new THREE.Mesh(mesh(P.bv, P.bf), M.w), { curved: true });
    add(new THREE.Mesh(mesh(P.v, P.f), M.w), { curved: true });
    if (P.gate) padGate(P.gate);
    if (P.skirt.length) { const pos = [], idx = []; for (const [ax, ay, az, bx, by, bz] of P.skirt) { const n = pos.length / 3;
        pos.push(...V(ax, ay, FL).toArray(), ...V(bx, by, FL).toArray(), ...V(bx, by, bz).toArray(), ...V(ax, ay, az).toArray()); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(new THREE.Mesh(g, M.w), { curved: true }); } }                // its small curb along the curve              // thin low curb round each planted bed
  each(J.sail, (s) => garden(s));                                          // old sail garden (still to agree)
  each(J.planter, (s) => garden(s));                                  // the curved planter under the top-left bridges
  // spinning zone equipment round its centre
  const [cx, cy] = [4.1, -3.9]; ropeCone(5.64, -1.86); bowlSpinner(10.62, -6.68, 200);   // v245: moved to Ahmed's marked spots (rope cone right of its old place, gyro bowl further right)   // one gyro bowl in the plaza (Ahmed)
  carousel(4.7, -10.2, 15);   // v258: moved right to Ahmed's mark   // inclusive carousel (Ahmed's photo)
  spinDisc(-2.21, -5.98, 30); spinDisc(-2.74, -1.92, 160);
  tentClimber(-18.30, -6.62, 90);   // v310 (Ahmed's red circle): the A-frame tent climber in the slide circle
  hut(-13.2, 23.9, -45);   // v274 (Ahmed's red circle): the pointed hut by the bridge corner, open to the plaza   // v266: both moved to Ahmed's red marks; v258: the lower one moved left to Ahmed's mark; v245: both moved to Ahmed's marked spots   // two disc spinners side by side (Ahmed: aerial photo), 2 m apart at the rims
  // swings on the sand
  // v270 (Ahmed): the three swings taken away
  musicArch();
  { const [cx, cy] = J.music_panel.c, d = (x, y) => Math.hypot(x - cx, y - cy);   // the sign post: its top slopes down toward the people coming in, a lectern for the instructions (Ahmed)
    for (const q of J.music_panel.p) { const ds = q.o.map(([x, y]) => d(x, y)), d0 = Math.min(...ds), d1 = Math.max(...ds);
      const m = prism(shp(q), 0, 1.2, M.w, true), pa = m.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) if (pa.getY(i) > 0.6) { const t = (d(pa.getX(i), -pa.getZ(i)) - d0) / (d1 - d0); pa.setY(i, 1.2 - 0.3 * t - m.position.y); }
      pa.needsUpdate = true; m.geometry.computeVertexNormals(); } }   // the way in: a gap in the seat wall in the middle, an upright sign post on one side for the music instructions (Ahmed's sketch)
}

function musicArch() {   // the music arch (photo): a flat band, straight legs down into the two gardens, chimes hanging under its top, a string of beads
  const [[x0, y0], [x1, y1]] = J.music, L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
  const leg = 2.1, rise = 0.8, W = 0.32, T = 0.15, n = 40, P = [];   // lower, like the photo: about 2.1 m legs, top near 2.9 m   // centreline in (s along the line, z)
  for (let i = 0; i <= 8; i++) P.push([0, 0.14 + (leg - 0.14) * i / 8]);
  const R = (rise * rise + (L / 2) ** 2) / (2 * rise), zc = leg + rise - R, a0 = Math.asin((L / 2) / R);
  for (let i = 1; i < n; i++) { const a = -a0 + 2 * a0 * i / n; P.push([L / 2 + R * Math.sin(a), zc + R * Math.cos(a)]); }
  for (let i = 8; i >= 0; i--) P.push([L, 0.14 + (leg - 0.14) * i / 8]);
  const pos = [], idx = [];
  P.forEach(([s, z], i) => { const [ps, pz] = P[Math.max(0, i - 1)], [qs, qz] = P[Math.min(P.length - 1, i + 1)], ds = qs - ps, dz = qz - pz, d = Math.hypot(ds, dz), es = -dz / d * T / 2, ez = ds / d * T / 2;
    for (const [w, k] of [[-W / 2, -1], [W / 2, -1], [W / 2, 1], [-W / 2, 1]]) pos.push(...V(x0 + ux * (s + k * es) + nx * w, y0 + uy * (s + k * es) + ny * w, z + k * ez).toArray()); });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, b, b + 4, a, b + 4, a + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(new THREE.Mesh(g, M.w));

  // Ahmed's photo: the beads are flat coloured discs fixed on the front face, and four round sound discs (two on the top, one high on each leg)
  const f = ny > 0 ? -1 : 1, off = f * (W / 2 + 0.015);                       // front face = the side facing the way in (south)
  const N3 = new THREE.Vector3(nx * f, 0, -ny * f).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), N3);
  const sw = ux > 0 ? (sv) => sv : (sv) => L - sv;                               // measure from the left leg as seen from the way in
  const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = (u) => { const d = u * cum[cum.length - 1]; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;   // point on the band centreline, u = 0..1 from the left foot
    const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), sv = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t; return [sw(sv), z]; };
  const onFace = (sv, z, r, depth, o = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, depth, 28), M.w); m.quaternion.copy(q);
    m.position.copy(V(x0 + ux * sv + nx * (off + f * (depth / 2 + o)), y0 + uy * sv + ny * (off + f * (depth / 2 + o)), z)); return add(m, { curved: true }); };
  for (let k = 0; k < 24; k++) { const sv = sw(L * (0.12 + 0.8 * k / 23)), z = zc + Math.sqrt(R * R - (sv - L / 2) ** 2);   // 24 short chimes under the band, counted on Ahmed's photo, from just past the beads to near the right leg
    cyl(x0 + ux * sv, y0 + uy * sv, 0.065, z - T / 2 - 0.13, z - T / 2, M.w, 12); }
  // four sound discs built into the arch (Ahmed): two flush on the front of the top band, one flush on the inner side of each leg
  const disc = (c, a, b, R0 = 0.1) => { const L2 = [], ring = (r) => { for (let k = 0; k < 32; k++) { const t0 = k / 32 * 2 * Math.PI, t1 = (k + 1) / 32 * 2 * Math.PI;
      L2.push(c.clone().addScaledVector(a, r * Math.cos(t0)).addScaledVector(b, r * Math.sin(t0)), c.clone().addScaledVector(a, r * Math.cos(t1)).addScaledVector(b, r * Math.sin(t1))); } };
    ring(R0); ring(R0 * 0.35); for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3, d = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); L2.push(c.clone().addScaledVector(d, R0 * 0.35), c.clone().addScaledVector(d, R0)); }
    lines(L2); };
  const S3 = new THREE.Vector3(ux, 0, -uy), N3n = new THREE.Vector3(nx, 0, -ny), UP = new THREE.Vector3(0, 1, 0), P3 = (sv, w, z) => new THREE.Vector3(x0 + ux * sv + nx * w, z, -(y0 + uy * sv + ny * w));
  for (const u of []) {   // Ahmed: no sound discs on the top band
 const [sv, z] = at(u); const k = Math.min(P.length - 2, Math.max(1, Math.round(u * (P.length - 1)))), tg = new THREE.Vector3().subVectors(P3(P[k + 1][0], 0, P[k + 1][1]), P3(P[k - 1][0], 0, P[k - 1][1])).normalize();
    const nrm = new THREE.Vector3().crossVectors(tg, N3n).normalize(); disc(P3(sv, f * (W / 2 + 0.005), z), tg, nrm.y < 0 ? nrm.negate() : nrm, T / 2 - 0.012); }   // fits inside the band's height
  for (const [sv, dir] of [[T / 2 + 0.005, 1], [L - T / 2 - 0.005, -1]]) disc(P3(sv, 0, leg - 0.45), N3n, UP);   // inner faces of the legs, centred, not on the edge
}

// slide bank: crest = Ahmed's top line at the high level, sloping down to the slides' feet, then flat turf
function slideHill() {
  const { v, f } = J.hill, pos = [], uv = [], idx = [];
  for (const [x, y, z] of v) { pos.push(...V(x, y, z + 0.12 * (1 - z / TOP)).toArray()); uv.push(x, y); }
  const fp = J.hill.fp || []; const rim = J.hill.rim ? new Set(J.hill.rim) : null;
  for (const t of f) idx.push(...t);
  const nTurf = idx.length; for (const t of fp) idx.push(...t);   // rubber under the slides (Ahmed's photos): its own faces, plain, no turf blades
  // skirt: every open edge of the surface drops a wall to the floor
  const cnt = new Map(); const key = (a, b) => (a < b ? a + "," + b : b + "," + a);
  for (const t of [...f, ...fp]) for (let k = 0; k < 3; k++) { const K = key(t[k], t[(k + 1) % 3]); cnt.set(K, (cnt.get(K) || 0) + 1); }
  let n = v.length;
  for (const [K, c] of cnt) { if (c !== 1) continue; const [a, b] = K.split(",").map(Number);
    if (v[a][2] < 0.05 && v[b][2] < 0.05) continue;
    if (rim && !(rim.has(a) && rim.has(b))) continue;   // a seam inside the surface (two cells meeting) is not an edge: no wall there
    pos.push(...V(v[a][0], v[a][1], 0).toArray(), ...V(v[b][0], v[b][1], 0).toArray()); uv.push(0, 0, 0, 0);
    idx.push(a, b, n + 1, a, n + 1, n); n += 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  g.addGroup(0, nTurf, 0); g.addGroup(nTurf, fp.length * 3, 1); g.addGroup(nTurf + fp.length * 3, idx.length - nTurf - fp.length * 3, 0);
  const foot = new Set(); for (const t of [...f, ...fp]) if (t.some((i) => v[i][2] > 0.05)) for (const i of t) if (v[i][2] <= 0.05) foot.add(v[i][0].toFixed(3) + "," + v[i][1].toFixed(3));
  const isFoot = (q) => q.y < 0.2 && foot.has(q.x.toFixed(3) + "," + (-q.z).toFixed(3));
  const hillMesh = add(new THREE.Mesh(g, [M.turf, M.w])); hillMesh.userData.skipEdge = (a, b) => {   // Ahmed (green): no stray fold line on the ground at the stair's foot
    const inR = (q, x0, x1, y0, y1) => q.x > x0 && q.x < x1 && -q.z > y0 && -q.z < y1;
    if (isFoot(a) && isFoot(b)) return false;   // v269 (Ahmed): the bank's foot line runs right up to the stair wall
    return inR(a, -1.6, 1.2, 23.0, 25.8) && inR(b, -1.6, 1.2, 23.0, 25.8) && a.y < 0.8 && b.y < 0.8; };
  hillMesh.userData.lightEdge = (a, b) => isFoot(a) && isFoot(b);   // v267 (Ahmed): the foot of the bank, where it meets the flat turf, a lighter line
  for (const r of J.pads || []) lines(r.slice(0, -1).flatMap((p, i) => (p[2] > 1.99 && r[i + 1][2] > 1.99) ? [] : [V(...p), V(...r[i + 1])]));   // v269 (Ahmed): not along the crest, where the bank's own edge already draws the line   // the rubber's edge drawn on the bank
  // outline of the zone on the surface
  const o = J.tent[0].o, near = (x, y) => { let best = 0, d = 1e9; for (const [vx, vy, vz] of v) { const e = (vx - x) ** 2 + (vy - y) ** 2; if (e < d) { d = e; best = vz; } } return best; };
  if (J.tentline) for (const l of J.tentline) line3(l, 0, false); else line3(o.map(([x, y]) => [x, y, near(x, y) + 0.14]), 0, true);
  each(J.bank, (s) => { prism(s, 0, TOP, M.w).userData.noEdge = true; });   // v268 (Ahmed): the plaza block under the bank draws no lines of its own: its top edge doubled the crest line
  if (J.stair) { for (const q of J.stair.steps) prism(poly(q.o), 0, q.z, M.w); for (const q of J.stair.walls) prism(poly(q.o), 0, q.z, M.w); if (J.stair.rwall) slopeWall(J.stair.rwall.o, J.stair.rwall.i, J.stair.rwall.z); if (J.stair.rwall) stairRail(J.stair.rwall); if (J.stair.lrail) stairRail(J.stair.lrail); each(J.stair.floor || [], (s) => flat(s, M.w)); }   // Ahmed: the west end of the bank dug out to the floor, a stair down from the plaza in it                              // the high entrance plaza, plain: no paver grid (Ahmed)
  if (J.stair && J.stair.rwall && J.stair.rwall.foot) { const F = J.stair.rwall.foot; lines(F.slice(1).flatMap((q, i) => [V(...F[i]), V(...q)])); }   // v269 (Ahmed): where the bank's turf meets the stair's side wall, and the wall's end on the floor
  if (J.hillcurb) { slopeWall(J.hillcurb.o, J.hillcurb.i, J.hillcurb.z); const F = J.hillcurb.fill; if (F) slopeWall(F.o, F.i, F.z, M.lawn).userData.noEdge = true; }   // the turf filling the thin gap beside the moved curb: no lines   // Ahmed: a curb like the stair cheek wall down the bank edge by the house bridge, so nobody falls
  for (const r of J.bankrail) rail(r.map(([x, y]) => [x, y, TOP]), 1.0, 0.15);   // v151 (Dr. Yasmine): close uprights all along, the same look on the straight runs as on the curves       // railing where the plaza drops to the low level
  cyl(11.98, 22.41, 0.10, TOP, TOP + 3.4); cyl(4.95, 27.27, 0.10, TOP, TOP + 2.8);   // v211: 40 cm more each, 3.40 m and 2.80 m   // v208 (Ahmed's marks): two columns on the plaza, 10 cm radius; v209: each 20 cm taller, right 3.00 m, left 2.40 m
  cyl(3.11, 13.84, 0.10, 0.13, 0.13 + 6.0); cyl(-5.2, 18.65, 0.10, 0.13, 0.13 + 5.5); cyl(9.82, 10.12, 0.10, 0.13, 0.13 + 5.0);   // v210 (Ahmed's marks): three tall columns on the low ground, 10 cm radius: middle 6 m, left 5.5 m, right 5 m
  tensionSail([[4.95, 27.27, TOP + 2.31], [11.98, 22.41, TOP + 3.09], [9.82, 10.12, 0.13 + 4.40], [3.11, 13.84, 0.13 + 5.68]]);   // v212: the first sail, at Ahmed's four marks; v213: the right two corners raised to her new marks
  tensionSail([[4.95, 27.27, TOP + 1.57], [11.98, 22.41, TOP + 2.39], [3.11, 13.84, 0.13 + 3.0], [-5.2, 18.65, 0.13 + 4.81]]);   // v215: the second sail, at Ahmed's four marks (under the first on the shared columns); v216: two corners moved to her marks
  if (J.slides2) for (const [i, sl] of J.slides2.entries()) (i === 2 ? rollerSlide : benchSlide)(sl); else for (const pr of J.slideprof) slideOn(pr);
}
const SLW = 0.6;   // slide width (Ahmed: about 60 cm)
function bar(a, b, r) {   // straight round bar between two points [x, y, z]
  const A = V(...a), B = V(...b), d = new THREE.Vector3().subVectors(B, A), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), M.w);
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return add(m, { hull: true, hw: 0.012 });
}
function stairRail(W) {   // tube railing on the stair's cheek wall (Ahmed's photo): a top rail that turns down at both ends onto the wall,
  // a bottom rail, close vertical pickets between them, all following the wall's top
  const K = W.o.map((o, k) => [(o[0] + W.i[k][0]) / 2, (o[1] + W.i[k][1]) / 2, W.z[k]]);   // wall top, along its middle
  const L = [0]; for (let k = 1; k < K.length; k++) L.push(L[k - 1] + Math.hypot(K[k][0] - K[k - 1][0], K[k][1] - K[k - 1][1]));
  const at = (s) => { let k = 0; while (k < K.length - 2 && s > L[k + 1]) k++; const f = (s - L[k]) / (L[k + 1] - L[k]);
    return [K[k][0] + (K[k + 1][0] - K[k][0]) * f, K[k][1] + (K[k + 1][1] - K[k][1]) * f, K[k][2] + (K[k + 1][2] - K[k][2]) * f]; };
  const H = 0.85, B = 0.12, RT = 0.025, RB = 0.02, RP = 0.01, s0 = 0.08, s1 = L[L.length - 1] - 0.1;
  const up = (s, dz) => { const p = at(s); return [p[0], p[1], p[2] + dz]; };
  const knots = L.filter((s) => s > s0 + 0.05 && s < s1 - 0.05);
  const TOPR = [up(s0, 0), up(s0, H), ...knots.map((s) => up(s, H)), up(s1, H), up(s1, 0)], BOT = [up(s0 + RT, B), ...knots.map((s) => up(s, B)), up(s1 - RT, B)];
  bentTube(TOPR, RT, 0.12); bentTube(BOT, RB, 0.12);                                                     // top rail turned down at both ends; bottom rail post to post
  const P0 = at(0), P1 = at(L[L.length - 1]), ux = (P1[0] - P0[0]) / L[L.length - 1], uy = (P1[1] - P0[1]) / L[L.length - 1];
  const zOn = (P, s) => { const q = bentPts(P, 0.12).map((v) => [(v.x - P0[0]) * ux + (v.y - P0[1]) * uy, v.z]);   // the bent rail's height over plan distance s
    for (let i = 0; i < q.length - 1; i++) { const [d0, z0] = q[i], [d1, z1] = q[i + 1]; if (d1 - d0 > 1e-6 && s >= d0 && s <= d1) return z0 + (z1 - z0) * (s - d0) / (d1 - d0); } return null; };
  const a0 = s0 + RT, a1 = s1 - RT, n = Math.ceil((a1 - a0) / 0.1);                                    // pickets all along, end to end: no gap a child fits through
  for (let k = 1; k < n; k++) { const s = a0 + (a1 - a0) * k / n, zt = zOn(TOPR, s), zb = zOn(BOT, s); if (zt === null || zb === null) continue;
    const p = at(s); bar([p[0], p[1], zb + RB], [p[0], p[1], zt - RT], RP); }
}
function bentPts(P, rad) {   // the points of a bent tube's centre line (straight runs, round bends of radius rad)
  const pts = [];
  for (let i = 0; i < P.length; i++) { const p = new THREE.Vector3(...P[i]);
    if (i === 0 || i === P.length - 1) { pts.push(p); continue; }
    const a = new THREE.Vector3(...P[i - 1]).sub(p).normalize(), b = new THREE.Vector3(...P[i + 1]).sub(p).normalize();
    const p0 = p.clone().addScaledVector(a, rad), p1 = p.clone().addScaledVector(b, rad);
    for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(new THREE.Vector3().addScaledVector(p0, (1 - t) ** 2).addScaledVector(p, 2 * (1 - t) * t).addScaledVector(p1, t * t)); } }
  return pts;
}
function bentTube(P, r, rad) {   // a tube along straight runs with round bends of radius rad (a bent steel handle)
  const pts = [];
  for (let i = 0; i < P.length; i++) { const p = new THREE.Vector3(...P[i]);
    if (i === 0 || i === P.length - 1) { pts.push(p); continue; }
    const a = new THREE.Vector3(...P[i - 1]).sub(p).normalize(), b = new THREE.Vector3(...P[i + 1]).sub(p).normalize();
    const p0 = p.clone().addScaledVector(a, rad), p1 = p.clone().addScaledVector(b, rad);
    for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(new THREE.Vector3().addScaledVector(p0, (1 - t) ** 2).addScaledVector(p, 2 * (1 - t) * t).addScaledVector(p1, t * t)); } }
  const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) if (pts[i].distanceTo(pts[i + 1]) > 1e-6) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const m = new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 2, r, 10, false), M.w);
  m.geometry.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));   // plan (x, y, z) -> three (x, z, -y)
  return add(m, { hull: true, hw: 0.012 });
}
// slide on the bank, from Ahmed's photos: a steel U chute (60 cm wide, 25 cm sides) from the crest down the bank, a smooth curve
// at the foot into a flat run-out 35 cm over the ground (low 7 cm lips), two pairs of legs with a rail between them, bent grab
// handles at the end; at the top two posts and a bar over the way in
// v166 (Dr. Yasmine, photos): a roller slide: a bed of cross rollers between two low channel rails, lying on the bank from the
// crest to just over the ground, and an arch over the way in. Sizes of the usual roller slide: 1.0 m wide inside (two children
// side by side), rollers 5 cm thick every 7 cm, rails 8 cm wide standing 15 cm over the rollers, the end 15 cm over the ground.
function rollerSlide(sl) {   // v167 (Ahmed): one straight slope at the bank's own 30 deg, a 35 cm flat start, a short sloping exit; 85 cm inside
  const [ux, uy] = sl.u, nx = -uy, ny = ux, WI = 0.425, RW = 0.08, RH = 0.15, BT = 0.06, RR = 0.025, [tx0, ty0] = sl.top;
  const sp = sl.p.map(([x, y, z]) => [(x - tx0) * ux + (y - ty0) * uy, z]).filter(([s]) => s > 0.9 && s < 1.75);   // the chute's bed on the bank's straight part
  const k = (sp[0][1] - sp[sp.length - 1][1]) / (sp[sp.length - 1][0] - sp[0][0]), zl = (s) => sp[0][1] - k * (s - sp[0][0]);   // the bank's line: fall per metre, height at s
  const ZS = TOP + 0.02, si = sp[0][0] - (ZS - sp[0][1]) / k, R = 0.2;   // flat start meets the slope line at si
  const ZA = 0.5, sA = sp[0][0] + (sp[0][1] - ZA) / k, ZE = 0.26, kE = 0, LE = 0.8, d = (ZA - ZE) / k, FL = 0.5;   // exit (Ahmed): the slope turns flat 25 cm over the ground, a short straight run-out so the child doesn't drop
  // v207 (Ahmed's photo): the slide starts at the posts, its rollers level with a 32 cm step behind it, a short flat, then it eases down onto the bank's slope
  const ZR = TOP + 0.32, ZS2 = ZR - 2 * RR - BT, s1 = -0.1, sa = 0.1, sb = 0.8, Lh = sb - sa, hh = ZS2 - zl(sa), al = 3 * hh / Lh ** 2 + k / Lh, be = (-k - 2 * hh / Lh) / Lh ** 2;
  // v214 (Ahmed): no S-curve: after the flat start one straight slope (a touch steeper than the bank) right down to the exit's turn
  const RC2 = 0.15, k2 = (ZS2 - ZA) / (sA - sa), st = [[s1, ZS2]];
  for (let i = 0; i <= 8; i++) { const u = i / 8, a = [sa - RC2, ZS2], c = [sa, ZS2], b = [sa + RC2, ZS2 - k2 * RC2]; st.push([0, 1].map((j) => (1 - u) ** 2 * a[j] + 2 * (1 - u) * u * c[j] + u * u * b[j])); }
  for (let i = 0; i <= 12; i++) { const d2 = (ZA - ZE) / k2, u = i / 12, a = [sA, ZA], c = [sA + d2, ZA - k2 * d2], b = [sA + LE, ZE]; st.push([0, 1].map((j) => (1 - u) ** 2 * a[j] + 2 * (1 - u) * u * c[j] + u * u * b[j])); }
  st.push([sA + LE + FL, ZE]);
  const P = st.map(([s, z]) => [tx0 + ux * s, ty0 + uy * s, z + 2 * RR + BT]);   // roller tops; the bed lies on the bank
  const sweep = (S) => { const pos = [], idx = [], m = S.length;   // a closed section S ([across, up] pairs) swept along the slide
    for (const [x, y, z] of P) for (const [o, v] of S) pos.push(...V(x + nx * o, y + ny * o, z + v).toArray());
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m; idx.push(a, b, b + m, a, b + m, a + m); }
    for (const base of [0, (P.length - 1) * m]) for (let k = 1; k < m - 1; k++) idx.push(base, base + k, base + k + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mm = new THREE.Mesh(g, M.w); mm.material = M.w; add(mm, { curved: true }); };
  const zb = -2 * RR;   // rollers' underside: the bed's top
  sweep([[-WI, zb - BT], [WI, zb - BT], [WI, zb], [-WI, zb]]);   // bed under the rollers
  for (const sd of [-1, 1]) { const a = sd * WI, b = sd * (WI + RW); sweep(sd < 0 ? [[b, zb - BT], [a, zb - BT], [a, RH], [b, RH]] : [[a, zb - BT], [b, zb - BT], [b, RH], [a, RH]]); }   // the two channel rails, butting the bed's sides
  const L = [0]; for (let k = 1; k < P.length; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1], P[k][2] - P[k - 1][2]));
  const at = (s) => { let k = 0; while (k < P.length - 2 && s > L[k + 1]) k++; const f = (s - L[k]) / (L[k + 1] - L[k] || 1); return P[k].map((v, j) => v + (P[k + 1][j] - v) * f); };
  for (let s = 0.06; s < L[L.length - 1] - 0.04; s += 0.07) { const [x, y, z] = at(s);   // the rollers, across between the rails
    const m = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, 2 * WI - 0.004, 10), M.w); m.position.copy(V(x, y, z - RR));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(nx, ny, 0).normalize()); add(m, { hull: true, hw: 0.012 }); }
  { const sE = sA + LE + FL, ang = Math.atan2(uy, ux) / deg;   // two pairs of legs under the exit: ground to the bed's underside
    for (const s of [sE - 0.08, sA + LE]) { const zb_ = st.reduce((b, q) => (Math.abs(q[0] - s) < Math.abs(b[0] - s) ? q : b))[1];
      for (const sd of [-1, 1]) { const o = sd * (WI + RW / 2); rbox(tx0 + ux * s + nx * o, ty0 + uy * s + ny * o, ang, 0.05, 0.05, 0.12, zb_ - 0.002); } } }
  { const ang = Math.atan2(uy, ux) / deg, zb_ = ZS2 - 0.002;   // v207: a pair of legs under the raised start
    for (const sd of [-1, 1]) { const o = sd * (WI + RW / 2), s = s1 + 0.06; rbox(tx0 + ux * s + nx * o, ty0 + uy * s + ny * o, ang, 0.05, 0.05, TOP, zb_); }
    // the step (Ahmed's photo): a steel plate 32 cm up behind the slide's start, as wide as the slide, its back edge bent down, on four legs
    const SD = 0.4, SW = WI + RW, PT2 = 0.04, sm = s1 - SD / 2, P = (s, o) => [tx0 + ux * s + nx * o, ty0 + uy * s + ny * o];
    rbox(...P(sm, 0), ang, SD, 2 * SW, ZR - PT2, ZR);
    rbox(...P(s1 - SD + 0.015, 0), ang, 0.03, 2 * SW, ZR - 0.12, ZR - PT2);   // bent-down back lip, under the plate
    for (const s of [s1 - SD + 0.08, s1 - 0.06]) for (const sd of [-1, 1]) rbox(...P(s, sd * (SW - 0.08)), ang, 0.05, 0.05, TOP, ZR - PT2); }
  const [tx, ty] = sl.top, z0 = TOP, po = WI + RW + 0.15, UPC = 0.19;   // v207: posts and canopy up 19 cm with the start, the canopy keeping its height over the rollers   // v170 (Ahmed): the same way in as the slide beside it (two posts, a bar over the chute), as wide as this slide
  const P2 = [-1, 1].map((sd) => [tx + nx * sd * po - ux * 0.1, ty + ny * sd * po - uy * 0.1]);
  for (const [x, y] of P2) cyl(x, y, 0.045, z0, z0 + 1.25 + UPC, M.w, 20);
  { // v205 (Ahmed's photo): a small canopy instead of the bar: a curved panel like an upside-down U between the two posts, held by short clamps
    const T = 0.03, A = 0.55, HC = 1.0 + T / 2, YB = 0.45, RC = 0.15, D = 0.3, cx = A - RC, cy = HC - RC, Ao = A + T / 2, Ai = A - T / 2, ro = RC + T / 2, ri = RC - T / 2;
    // v206 (Ahmed's sketch + photo): seen from the side it slopes down: full depth along the top, the legs' front edge slanting back to the post at their foot
    const DB = 0.05, dep = (y) => (y >= cy ? D : DB + (D - DB) * (y - YB) / (cy - YB)), Z0 = -0.03, path = [];   // depth at a height; back edge 3 cm behind the posts' line
    path.push([[-A, YB], [-1, 0]], [[-A, cy], [-1, 0]]);
    for (let q = 1; q <= 12; q++) { const a = Math.PI - q * Math.PI / 24; path.push([[-cx + RC * Math.cos(a), cy + RC * Math.sin(a)], [Math.cos(a), Math.sin(a)]]); }
    for (let q = 0; q <= 12; q++) { const a = Math.PI / 2 - q * Math.PI / 24; path.push([[cx + RC * Math.cos(a), cy + RC * Math.sin(a)], [Math.cos(a), Math.sin(a)]]); }
    path.push([[A, YB], [1, 0]]);
    const pos = [], idx = [], n = path.length, vert = (x, y, z) => pos.push(x, y, z) / 3 - 1;
    const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    const ring = (f) => path.map(([[x, y], [ex, ey]]) => f(x, y, ex, ey));
    const oB = ring((x, y, ex, ey) => vert(x + ex * T / 2, y + ey * T / 2, Z0)), oF = ring((x, y, ex, ey) => vert(x + ex * T / 2, y + ey * T / 2, Z0 + dep(y)));
    const iB = ring((x, y, ex, ey) => vert(x - ex * T / 2, y - ey * T / 2, Z0)), iF = ring((x, y, ex, ey) => vert(x - ex * T / 2, y - ey * T / 2, Z0 + dep(y)));
    const bB = ring((x, y, ex, ey) => vert(x + ex * T / 2, y + ey * T / 2, Z0)), bI = ring((x, y, ex, ey) => vert(x - ex * T / 2, y - ey * T / 2, Z0));   // back face's own vertices
    const fB = ring((x, y, ex, ey) => vert(x + ex * T / 2, y + ey * T / 2, Z0 + dep(y))), fI = ring((x, y, ex, ey) => vert(x - ex * T / 2, y - ey * T / 2, Z0 + dep(y)));
    for (let q = 0; q < n - 1; q++) { quad(oB[q], oB[q + 1], oF[q + 1], oF[q]); quad(iB[q], iF[q], iF[q + 1], iB[q + 1]); quad(bB[q], bI[q], bI[q + 1], bB[q + 1]); quad(fB[q], fB[q + 1], fI[q + 1], fI[q]); }
    for (const q of [0, n - 1]) { const a = vert(...pos.slice(oB[q] * 3, oB[q] * 3 + 3)), b = vert(...pos.slice(iB[q] * 3, iB[q] * 3 + 3)), c = vert(...pos.slice(iF[q] * 3, iF[q] * 3 + 3)), d = vert(...pos.slice(oF[q] * 3, oF[q] * 3 + 3)); quad(a, b, c, d); }   // the feet
    for (let q = 1; q < pos.length; q += 3) pos[q] -= 0.4 * (pos[q + 1] - Z0);   // v207 (Ahmed's sketch): the top tilts down to the front, 12 cm over its 30 cm
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const Xd = V(nx, ny, 0).normalize(), Yd = new THREE.Vector3(0, 1, 0), Zd = new THREE.Vector3().crossVectors(Xd, Yd);   // Zd points down the slide
    const m = new THREE.Mesh(g, M.w); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xd, Yd, Zd));
    m.position.copy(V(tx - ux * 0.1, ty - uy * 0.1, z0 + UPC)); add(m, { curved: true });
    for (const sd of [-1, 1]) { const [px, py] = P2[sd < 0 ? 0 : 1];   // P2[0] is on the -n side
      for (const h of [0.8 + UPC, 0.52 + UPC]) { cyl(px, py, 0.055, z0 + h - 0.02, z0 + h + 0.02, M.w, 20);   // clamp round the post
        bar([px - nx * sd * 0.055, py - ny * sd * 0.055, z0 + h], [tx - ux * 0.1 + nx * sd * Ao, ty - uy * 0.1 + ny * sd * Ao, z0 + h], 0.012); } } }   // short arm to the panel's leg
}
function padGate(G) {   // v306 (Ahmed): the roller slide's way in (step, two posts, the small canopy) set on the pad's double slide, sized to it
  const [ux, uy] = G.u, nx = -uy, ny = ux, [tx, ty] = G.top, PT = G.pt, z0 = PT, ang = Math.atan2(uy, ux) / deg, SW = G.hw;
  const UPC = G.zs - PT, AH = SW + 0.045, po = SW + 0.15;   // canopy as much wider than this slide as on the roller slide; up with the start like there
  const ZR = G.zs, PT2 = 0.04, SD = 0.4, s1 = -0.0, P = (s, o) => [tx + ux * s + nx * o, ty + uy * s + ny * o];
  // the step: a plate behind the start, level with the chute's start, as wide as the slide, back edge bent down, standing on the pad
  rbox(...P(s1 - SD / 2, 0), ang, SD, 2 * SW, ZR - PT2, ZR);
  rbox(...P(s1 - SD + 0.015, 0), ang, 0.03, 2 * SW, PT, ZR - PT2);   // bent-down back lip, down to the pad
  rbox(...P(s1 - 0.015, 0), ang, 0.03, 2 * SW, PT, ZR - PT2);   // and the front one, so it stands on its edges
  const P2 = [-1, 1].map((sd) => [tx + nx * sd * po - ux * 0.1, ty + ny * sd * po - uy * 0.1]);
  for (const [x, y] of P2) cyl(x, y, 0.045, z0, z0 + 1.25 + UPC, M.w, 20);
  { // v205 (Ahmed's photo): a small canopy instead of the bar: a curved panel like an upside-down U between the two posts, held by short clamps
    const T = 0.03, A = AH, HC = 1.0 + T / 2, YB = 0.45, RC = 0.15, D = 0.3, cx = A - RC, cy = HC - RC, Ao = A + T / 2, Ai = A - T / 2, ro = RC + T / 2, ri = RC - T / 2;
    // v206 (Ahmed's sketch + photo): seen from the side it slopes down: full depth along the top, the legs' front edge slanting back to the post at their foot
    const DB = 0.05, dep = (y) => (y >= cy ? D : DB + (D - DB) * (y - YB) / (cy - YB)), Z0 = -0.03, path = [];   // depth at a height; back edge 3 cm behind the posts' line
    path.push([[-A, YB], [-1, 0]], [[-A, cy], [-1, 0]]);
    for (let q = 1; q <= 12; q++) { const a = Math.PI - q * Math.PI / 24; path.push([[-cx + RC * Math.cos(a), cy + RC * Math.sin(a)], [Math.cos(a), Math.sin(a)]]); }
    for (let q = 0; q <= 12; q++) { const a = Math.PI / 2 - q * Math.PI / 24; path.push([[cx + RC * Math.cos(a), cy + RC * Math.sin(a)], [Math.cos(a), Math.sin(a)]]); }
    path.push([[A, YB], [1, 0]]);
    const pos = [], idx = [], n = path.length, vert = (x, y, z) => pos.push(x, y, z) / 3 - 1;
    const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    const ring = (f) => path.map(([[x, y], [ex, ey]]) => f(x, y, ex, ey));
    const oB = ring((x, y, ex, ey) => vert(x + ex * T / 2, y + ey * T / 2, Z0)), oF = ring((x, y, ex, ey) => vert(x + ex * T / 2, y + ey * T / 2, Z0 + dep(y)));
    const iB = ring((x, y, ex, ey) => vert(x - ex * T / 2, y - ey * T / 2, Z0)), iF = ring((x, y, ex, ey) => vert(x - ex * T / 2, y - ey * T / 2, Z0 + dep(y)));
    const bB = ring((x, y, ex, ey) => vert(x + ex * T / 2, y + ey * T / 2, Z0)), bI = ring((x, y, ex, ey) => vert(x - ex * T / 2, y - ey * T / 2, Z0));   // back face's own vertices
    const fB = ring((x, y, ex, ey) => vert(x + ex * T / 2, y + ey * T / 2, Z0 + dep(y))), fI = ring((x, y, ex, ey) => vert(x - ex * T / 2, y - ey * T / 2, Z0 + dep(y)));
    for (let q = 0; q < n - 1; q++) { quad(oB[q], oB[q + 1], oF[q + 1], oF[q]); quad(iB[q], iF[q], iF[q + 1], iB[q + 1]); quad(bB[q], bI[q], bI[q + 1], bB[q + 1]); quad(fB[q], fB[q + 1], fI[q + 1], fI[q]); }
    for (const q of [0, n - 1]) { const a = vert(...pos.slice(oB[q] * 3, oB[q] * 3 + 3)), b = vert(...pos.slice(iB[q] * 3, iB[q] * 3 + 3)), c = vert(...pos.slice(iF[q] * 3, iF[q] * 3 + 3)), d = vert(...pos.slice(oF[q] * 3, oF[q] * 3 + 3)); quad(a, b, c, d); }   // the feet
    for (let q = 1; q < pos.length; q += 3) pos[q] -= 0.4 * (pos[q + 1] - Z0);   // v207 (Ahmed's sketch): the top tilts down to the front, 12 cm over its 30 cm
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const Xd = V(nx, ny, 0).normalize(), Yd = new THREE.Vector3(0, 1, 0), Zd = new THREE.Vector3().crossVectors(Xd, Yd);   // Zd points down the slide
    const m = new THREE.Mesh(g, M.w); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xd, Yd, Zd));
    m.position.copy(V(tx - ux * 0.1, ty - uy * 0.1, z0 + UPC)); add(m, { curved: true });
    for (const sd of [-1, 1]) { const [px, py] = P2[sd < 0 ? 0 : 1];   // P2[0] is on the -n side
      for (const h of [0.8 + UPC, 0.52 + UPC]) { cyl(px, py, 0.055, z0 + h - 0.02, z0 + h + 0.02, M.w, 20);   // clamp round the post
        bar([px - nx * sd * 0.055, py - ny * sd * 0.055, z0 + h], [tx - ux * 0.1 + nx * sd * Ao, ty - uy * 0.1 + ny * sd * Ao, z0 + h], 0.012); } } }   // short arm to the panel's leg
}
function benchSlide(sl) {   // v174 (Ahmed's photo): one straight slope on the bank, a short turn, then the chute's bed opens into a flat steel bench:
  // the far wall goes on along it as a fin with a round end, the near side is open with a grab handle, two legs at its ends and a box with a base plate under its middle
  const [ux, uy] = sl.u, nx = -uy, ny = ux, w = SLW / 2, t = 0.025, [tx0, ty0] = sl.top, ang = Math.atan2(uy, ux) / deg;
  const sp = sl.p.map(([x, y, z]) => [(x - tx0) * ux + (y - ty0) * uy, z]).filter(([s]) => s > 0.9 && s < 1.75);
  const k = (sp[0][1] - sp[sp.length - 1][1]) / (sp[sp.length - 1][0] - sp[0][0]), LIFT = 0.05, zl = (s) => sp[0][1] + LIFT - k * (s - sp[0][0]);   // v183 (Ahmed): the chute floats 5 cm over the bank
  const ZS = TOP + 0.02, si = sp[0][0] - (ZS - sp[0][1] - LIFT) / k, R = 0.2;
  const ZG = 0.12, ZE = ZG + 0.3, ZA = ZE + 0.25, sA = sp[0][0] + (sp[0][1] + LIFT - ZA) / k, d = (ZA - ZE) / k, sF = sA + 2 * d;   // v187 (Ahmed): the run-out's bed 30 cm over the ground there (ground at 0.12)
  const FLAT = 0.5, sEnd = sF + FLAT, H = 0.15, NR = 0.22, BD = 0.45, PT = 0.04;   // v175 (Ahmed): the chute ends as usual (50 cm flat, both walls, round ends); a steel bench lies across under its end
  const s0 = sp[0][0] - (TOP + 0.15 - LIFT - sp[0][1]) / k, RMP = 0.25, DIP = 0.03, DL = 0.45;   // v203: pad 7 cm clear + 5 cm thick = 12 cm   // v202 (Ahmed): the start stays where it was (15 cm line), but its bed eases down 7 cm to the rubber pad's top (3 cm clear + 5 cm thick), blending into the slope over 45 cm
  const zbed = (s) => zl(s) - DIP * Math.max(0, 1 - (s - s0) / DL) ** 2;   // v184/v185/v188 (Ahmed): no flat turn on top: the chute runs straight down the slope, its start 15 cm over the top level
  const st = []; for (let i = 0; i <= 9; i++) { const s = s0 + DL * i / 9; st.push([s, zbed(s)]); }
  for (let i = 0; i <= 12; i++) { const u = i / 12, a = [sA, ZA], c = [sA + d, ZE], b = [sF, ZE]; st.push([0, 1].map((j) => (1 - u) ** 2 * a[j] + 2 * (1 - u) * u * c[j] + u * u * b[j])); }
  for (let i = 1; i <= 12; i++) st.push([sF + FLAT * i / 12, ZE]);
  const lip = (s) => { const q = (s - (sEnd - NR)) / NR; return q <= 0 ? H : Math.max(0.0005, H * Math.sqrt(Math.max(0, 1 - q * q))); };   // the walls end round; at the top they start full height (v185)
  const sec = (lp) => [[-w, lp], [-w, -t], [w, -t], [w, lp], [w - t, lp], [w - t, 0], [-w + t, 0], [-w + t, lp]];
  const pos = [], idx = [];
  for (const [s, z] of st) for (const [o, v] of sec(lip(s))) pos.push(...V(tx0 + ux * s + nx * o, ty0 + uy * s + ny * o, z + v).toArray());
  const n = st.length;
  for (let i = 0; i < n - 1; i++) for (let kk = 0; kk < 8; kk++) { const a = i * 8 + kk, b = i * 8 + (kk + 1) % 8, c = a + 8, e = b + 8; idx.push(a, b, e, a, e, c); }
  for (const base of [0, (n - 1) * 8]) for (const q of [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]]) { const [a, b, c, e] = q.map((kk) => base + kk); idx.push(a, b, c, a, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(new THREE.Mesh(g, M.w), { curved: true });
  const at = (s, o) => [tx0 + ux * s + nx * o, ty0 + uy * s + ny * o];
  const rb = (s0, s1, o0, o1, z0, z1) => { const [x, y] = at((s0 + s1) / 2, (o0 + o1) / 2); rbox(x, y, ang, s1 - s0, o1 - o0, z0, z1); };
  const b0 = sEnd, b1 = sEnd + BD, zt = ZE, zb = zt - PT, zg = 0.12, oL = -w, oR = w + 0.6;   // v177 (Ahmed's sketch): the bench across right after the chute's end, flush with its bed,
  rb(b0, b1, oL, oR, zb, zt);                                       // from the chute's one wall out 60 cm past the other, where the child sits
  { const o = oR - 0.06, [p0x, p0y] = at(b0 + 0.07, o), [p1x, p1y] = at(b1 - 0.07, o);   // one grab handle at that far end
    bentTube([[p0x, p0y, zt], [p0x, p0y, zt + 0.15], [p1x, p1y, zt + 0.15], [p1x, p1y, zt]], 0.016, 0.05); }
  for (const o of [oL + 0.1, oR - 0.1]) { const [lx, ly] = at(b0 + BD / 2, o); rbox(lx, ly, ang, 0.06, 0.06, zg, zb); }   // only two legs, under its ends, set in from the edges
  rb(sEnd - 0.03, sEnd, -w, w, zg, ZE - t);                      // v180 (Ahmed): a thin steel plate (3 cm) right at the chute's end edge, as wide as the chute, ground to the bed
  { // v189/v190 (Ahmed's sketches + photo): the way in. A rubber pad (trapezoid) right behind the chute, its top level with the chute's start; only the back posts are thick;
    // a steel bar frame at the chute's top (two posts by its walls, a bar across); a short railing on each side flaring out to a post at the pad's back corner
    const zp = zbed(s0), PR = 0.02, fo = w + 0.15, sf = s0 - 0.05, sP = s0 - 0.5, oP = w + 0.5, sB = s0 - 0.4;   // v193 (Ahmed): the frame posts 15 cm clear of the walls, so a child sliding off doesn't knock them   // v192 (Ahmed's sketch): the thick posts stand past the pad's back corners, on the railing lines
    const ro = (s) => fo + (oP - fo) * (sf - s) / (sf - sP) + 0.03, FW = ro(s0), BW = ro(sB);   // v195 (Ahmed): the pad's sides run parallel to the railings, 3 cm outside them
    { const c = [at(s0 - 0.003, -FW), at(s0 - 0.003, FW), at(sB, BW), at(sB, -BW)], pos = [], idx = [];
      for (const z of [zp - 0.05, zp]) for (const [x, y] of c) pos.push(...V(x, y, z).toArray());
      idx.push(4, 5, 6, 4, 6, 7, 0, 2, 1, 0, 3, 2); for (let q = 0; q < 4; q++) { const a = q, b = (q + 1) % 4; idx.push(a, b, b + 4, a, b + 4, a + 4); }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g2.setIndex(idx); g2.computeVertexNormals();
      add(new THREE.Mesh(g2.toNonIndexed(), M.w)); }
    // v196 (Ahmed's sketch): no bar over the top; each side is one bent tube: the front post rises, turns into the top rail, drops at the back by the thick post
    // and returns as the bottom rail into the front post; two cross bars between the front posts; all thin
    const RR = 0.008, UP = 0.15, z1 = zp + 0.85 + UP, z0 = zp + 0.12;   // v204 (Ahmed): the whole frame stretched 15 cm higher so a child sitting down doesn't hit the bars
      // v197 (Ahmed): every tube as thin as the pickets; only the two back posts are thick
    for (const sd of [-1, 1]) { const [fx, fy] = at(sf, sd * fo), [bx, by] = at(sP, sd * oP), BH = zp + 1.1 + UP;
      cyl(bx, by, 0.045, TOP, BH, M.w, 20);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.w); cap.position.copy(V(bx, by, BH)); add(cap, { curved: true });
      const L = Math.hypot(bx - fx, by - fy), ex = (bx - fx) / L, ey = (by - fy) / L, e = L - 0.045 - 0.06 - RR, [ex2, ey2] = [fx + ex * e, fy + ey * e];
      bentTube([[fx, fy, zp], [fx, fy, z1], [ex2, ey2, z1], [ex2, ey2, z0], [fx + ex * RR, fy + ey * RR, z0]], RR, 0.06);   // stops 6 cm short of the thick post
      for (let d = 0.11; d < e - 0.06; d += 0.11) cyl(fx + ex * d, fy + ey * d, 0.008, z0 + RR, z1 - RR, M.w, 12).userData.hw = 0.012;    // pickets (outline as thin as the frame's, v201)
      const zc = z1 - 0.08; bentTube([[ex2 + ex * RR, ey2 + ey * RR, zc], [bx - ex * 0.045, by - ey * 0.045, zc]], RR, 0.01); }   // v198 (Ahmed's sketch): a bar ties the railing to its thick post
    { const [lx, ly] = at(sf, -fo + RR), [rx, ry] = at(sf, fo - RR);
      for (const z of [zp + 0.76 + UP, zp + 0.68 + UP]) bentTube([[lx, ly, z], [rx, ry, z]], RR, 0.01); 
      for (const sd of [-1, 1]) { const [vx, vy] = at(sf, sd * (w + 0.08)); cyl(vx, vy, RR, zp, zp + 0.68 + UP - RR, M.w, 12).userData.hw = 0.012; } }   // v198/v199: a bar down from the lower cross bar to the pad, 8 cm out from each chute wall   // two cross bars, post face to post face
  }

}
function bankSlide(sl) {
  const pr = sl.p, [ux, uy] = sl.u, nx = -uy, ny = ux, w = SLW / 2, t = 0.025;
  const sec = (lip) => [[-w, lip], [-w, -t], [w, -t], [w, lip], [w - t, lip], [w - t, 0], [-w + t, 0], [-w + t, lip]];
  const pos = [], idx = [];
  for (const [x, y, z, lip] of pr) for (const [o, v] of sec(lip)) pos.push(...V(x + nx * o, y + ny * o, z + v).toArray());
  const n = pr.length;
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 8; k++) { const a = i * 8 + k, b = i * 8 + (k + 1) % 8, c = a + 8, d = b + 8; idx.push(a, b, d, a, d, c); }
  for (const base of [0, (n - 1) * 8]) for (const q of [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]]) { const [a, b, c, d] = q.map((k) => base + k); idx.push(a, b, c, a, c, d); }   // end caps
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(new THREE.Mesh(g, M.w));
  const zr = pr[pr.length - 1][2], lipR = pr[pr.length - 1][3], ang = Math.atan2(uy, ux) / deg, lw = 0.05;
  const legAt = ([x, y]) => [-1, 1].map((sd) => [x + nx * sd * (w - lw / 2), y + ny * sd * (w - lw / 2)]);
  const L0 = legAt(sl.legs[0]), L1 = legAt(sl.legs[1]);
  for (const [x, y] of [...L0, ...L1]) rbox(x, y, ang, lw, lw, 0.12, zr - t);                            // legs: ground to the chute's underside
  for (let k = 0; k < 2; k++) { const [ax, ay] = L0[k], [bx, by] = L1[k], l = Math.hypot(bx - ax, by - ay) - lw;   // rail between the legs, butting their faces
    rbox((ax + bx) / 2, (ay + by) / 2, ang, l, 0.04, 0.2, 0.24); }
  const [ex, ey] = sl.end, hz = zr + lipR;                                                               // grab handles on both lips at the run-out end
  for (const sd of [-1, 1]) { const o = sd * (w - 0.015), px = ex + nx * o, py = ey + ny * o;
    bentTube([[px - ux * 0.04, py - uy * 0.04, hz], [px - ux * 0.04, py - uy * 0.04, hz + 0.13], [px - ux * 0.3, py - uy * 0.3, hz + 0.13], [px - ux * 0.3, py - uy * 0.3, hz]], 0.016, 0.04); }
  const [tx, ty] = sl.top, z0 = TOP, po = w + 0.15;                                                     // way in: two posts on the plaza and a bar over the chute
  const P2 = [-1, 1].map((sd) => [tx + nx * sd * po - ux * 0.1, ty + ny * sd * po - uy * 0.1]);
  for (const [x, y] of P2) cyl(x, y, 0.045, z0, z0 + 1.25, M.w, 20);
  bar([P2[0][0] + nx * 0.045, P2[0][1] + ny * 0.045, z0 + 1.0], [P2[1][0] - nx * 0.045, P2[1][1] - ny * 0.045, z0 + 1.0], 0.025);
}
function slideOn(pr) {   // chute lying on the bank, following its slope from the crest down to the ground (Ahmed)
  const [tx, ty] = pr[0], [bx, by] = pr[pr.length - 1], d = Math.hypot(bx - tx, by - ty), ux = (bx - tx) / d, uy = (by - ty) / d, nx = -uy, ny = ux, w = SLW / 2;
  const pos = [], idx = [], k = 0.18, lip = 0.22;
  const P = (x, y, z) => { pos.push(...V(x, y, z).toArray()); return pos.length / 3 - 1; };
  for (let i = 0; i < pr.length - 1; i++) { const [ax, ay, az] = pr[i], [cx, cy, cz] = pr[i + 1];
    const q = (o, h) => [P(ax + nx * o, ay + ny * o, az + k + h), P(cx + nx * o, cy + ny * o, cz + k + h)];
    const [l0, l1] = q(-w, 0), [r0, r1] = q(w, 0); idx.push(l0, r0, r1, l0, r1, l1);                 // bed
    for (const o of [-w, w]) { const [a, b] = q(o, 0), [c, e] = q(o, lip); idx.push(a, b, e, a, e, c); } }   // side lips
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  add(new THREE.Mesh(g, M.w));
  const L = []; for (const o of [-w, w]) for (let i = 0; i < pr.length - 1; i++) { const [ax, ay, az] = pr[i], [cx, cy, cz] = pr[i + 1];
    L.push(V(ax + nx * o, ay + ny * o, az + k + lip), V(cx + nx * o, cy + ny * o, cz + k + lip), V(ax + nx * o, ay + ny * o, az + k), V(cx + nx * o, cy + ny * o, cz + k)); }
  lines(L);
}
function slide(tx, ty, tz, bx, by) {   // straight chute with raised sides from (tx, ty, tz) down to a flat run-out ending at (bx, by)
  const dx = bx - tx, dy = by - ty, run = Math.hypot(dx, dy), ux = dx / run, uy = dy / run, out = 1.2;
  const ex = bx - ux * out, ey = by - uy * out, z0 = 0.45, L = Math.hypot(run - out, tz + 0.6 - z0);
  const grp = new THREE.Group(); grp.position.copy(V((tx + ex) / 2, (ty + ey) / 2, (tz + 0.6 + z0) / 2)); grp.lookAt(V(ex, ey, z0));
  const bed = new THREE.Mesh(new THREE.BoxGeometry(SLW, 0.08, L), M.w); grp.add(bed);
  for (const s of [-SLW / 2, SLW / 2]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, L), M.w); r.position.set(s, 0.1, 0); grp.add(r); }
  ROOT.add(grp);
  const flat = new THREE.Mesh(new THREE.BoxGeometry(SLW, 0.08, out), M.w); flat.position.copy(V(ex + ux * out / 2, ey + uy * out / 2, z0)); flat.lookAt(V(bx, by, z0)); add(flat);
  const gp = []; for (const s of [-0.45, 0.45]) { const px = tx - uy * s, py = ty + ux * s; gp.push(V(px, py, tz), V(px, py, tz + 1.1)); }
  gp.push(gp[1], gp[3]); lines(gp);   // start gate
}

// raised walk at the high level: deck, posts down to the playground floor, rails on the sides that are over the low level
const RB = { x0: 22.541, x1: 26.836, y0: 14.143, y1: 15.893 };   // the rope bridge on the house bridge (Ahmed's aerial photo)
const ropeGap = (x, y) => x > RB.x0 - 0.01 && x < RB.x1 + 0.01 && y > RB.y0 + 0.01 && y < RB.y1 - 0.01;
function ropeBridge(z = TOP) {   // wooden slats with gaps hung on ropes, sagging in the middle; rope nets on both sides; a post at each corner
  const { x0, x1, y0, y1 } = RB, sag = 0.18, zd = (x) => z - sag * Math.sin(Math.PI * (x - x0) / (x1 - x0)), zr = (x) => z + 1.0 - 0.06 * Math.sin(Math.PI * (x - x0) / (x1 - x0)), L = [];
  for (let x = x0 + 0.1; x + 0.12 < x1 - 0.06; x += 0.18) box(x, x + 0.12, y0 + 0.12, y1 - 0.12, zd(x + 0.06) - 0.04, zd(x + 0.06), M.w);   // slats, 6 cm gaps, plain (no texture, Ahmed)
  for (const y of [y0 + 0.2, y1 - 0.2]) { const P = []; for (let i = 0; i <= 24; i++) { const x = x0 + (x1 - x0) * i / 24; P.push(V(x, y, zd(x) - 0.065)); } tube(P, 0.025); }   // ropes under the slats
  for (const y of [y0 + 0.06, y1 - 0.06]) {
    box(x0, x0 + 0.12, y - 0.06, y + 0.06, 0, z + 1.15); box(x1 - 0.12, x1, y - 0.06, y + 0.06, 0, z + 1.15);   // corner posts
    const T = [], B = []; for (let i = 0; i <= 24; i++) { const x = x0 + 0.12 + (x1 - x0 - 0.24) * i / 24; T.push(V(x, y, zr(x))); B.push(V(x, y, zd(x) + 0.03)); } tube(T, 0.03); tube(B, 0.02);   // hand rope, foot rope
    const g = 0.2, xa = x0 + 0.12, xb = x1 - 0.12;   // diamond rope net between them
    for (let k = -6; xa + k * g < xb; k++) for (const d of [1, -1]) { const u0 = xa + k * g, u1 = u0 + d * 0.9, ta = (xa - u0) / (u1 - u0), tb = (xb - u0) / (u1 - u0);
      const t0 = Math.max(0, Math.min(ta, tb)), t1 = Math.min(1, Math.max(ta, tb)); if (t1 - t0 < 0.02) continue;
      const at = (t) => { const x = u0 + (u1 - u0) * t; return V(x, y, zd(x) + 0.03 + (zr(x) - zd(x) - 0.03) * t); }; L.push(at(t0), at(t1)); } }
  lines(L);
}
function slab(o, zf, th, mat) {   // a slab whose top follows zf(x, y) (a gently sloping deck), th thick, sides straight down
  const pos = [], uv = [], idx = [], n = o.length, P = (x, y, z) => { pos.push(...V(x, y, z).toArray()); uv.push(x, y); return pos.length / 3 - 1; };
  // zf.breaks: the y lines where the slope changes; the top is cut there so every piece is a true plane (no stray fold lines, Ahmed)
  const br = (zf.breaks || []).slice().sort((a, b) => a - b), bands = [-1e9, ...br, 1e9];
  const clip = (poly, lo, hi) => { let out = poly;
    for (const [k, sgn] of [[lo, 1], [hi, -1]]) { const inp = out; out = [];
      for (let i = 0; i < inp.length; i++) { const A = inp[i], Bq = inp[(i + 1) % inp.length], ia = sgn * (A[1] - k) >= 0, ib = sgn * (Bq[1] - k) >= 0;
        if (ia) out.push(A); if (ia !== ib) { const t = (k - A[1]) / (Bq[1] - A[1]); out.push([A[0] + (Bq[0] - A[0]) * t, k]); } } }
    return out; };
  for (let q = 0; q < bands.length - 1; q++) { const pc = clip(o, bands[q], bands[q + 1]); if (pc.length < 3) continue;
    const tri = THREE.ShapeUtils.triangulateShape(pc.map(([x, y]) => new THREE.Vector2(x, y)), []);
    const T = pc.map(([x, y]) => P(x, y, zf(x, y))), B = pc.map(([x, y]) => P(x, y, zf(x, y) - th));
    for (const [a, b, c] of tri) { idx.push(T[a], T[b], T[c]); idx.push(B[a], B[c], B[b]); } }
  const ring = []; for (let i = 0; i < n; i++) { const A = o[i], Bq = o[(i + 1) % n]; ring.push(A);
    const cut = br.map((k) => (k - A[1]) / (Bq[1] - A[1])).filter((t) => t > 1e-6 && t < 1 - 1e-6).sort((a, b) => (Bq[1] > A[1] ? a - b : a - b));
    for (const t of cut) ring.push([A[0] + (Bq[0] - A[0]) * t, A[1] + (Bq[1] - A[1]) * t]); }
  for (let i = 0; i < ring.length; i++) { const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
    const a = P(ax, ay, zf(ax, ay)), b = P(bx, by, zf(bx, by)), c = P(bx, by, zf(bx, by) - th), d = P(ax, ay, zf(ax, ay) - th); idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return add(new THREE.Mesh(g, mat));
}
function meshL(L, mat) {   // a surface {v:[[x,y,z]], f} with walls w:[{p:[[x,y,ztop,zbot]]}] and drawn lines e:[[[x,y,z]...]]
  const pos = [], uv = [], idx = [];
  for (const [x, y, z] of L.v) { pos.push(...V(x, y, z).toArray()); uv.push(x, y); }
  for (const [a, b, c] of L.f) { const A = L.v[a], B = L.v[b], C = L.v[c]; ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0) ? idx.push(a, b, c) : idx.push(a, c, b); }
  for (const w of L.w || []) for (let i = 0; i < w.p.length - 1; i++) { const n = pos.length / 3, [x0, y0, t0, b0] = w.p[i], [x1, y1, t1, b1] = w.p[i + 1], d = Math.hypot(x1 - x0, y1 - y0);
    pos.push(...V(x0, y0, t0).toArray(), ...V(x1, y1, t1).toArray(), ...V(x1, y1, b1).toArray(), ...V(x0, y0, b0).toArray()); uv.push(0, t0, d, t1, d, b1, 0, b0); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  add(new THREE.Mesh(g, mat), { noEdge: true });
  for (const l of L.e || []) lines(l.slice(1).flatMap((q, i) => [V(...l[i]), V(...q)]));
}
const groundZ = (x, y) => {   // v140: the ground under a point: the plaza (bank) at the top, the playground at 0, outside it the contours
  if (J.bank.some((s) => inPoly(s.o, x, y))) return TOP;
  if (inEdge(x, y)) return 0;
  const T = J.terrain; if (!T) return TOP; const [[ax, ay], [bx, by]] = T.l1; if (x > bx) return TOP;
  const yl = (L, x) => L[0][1] + (L[1][1] - L[0][1]) * (x - L[0][0]) / (L[1][0] - L[0][0]), y1 = yl(T.l1, x), y2 = yl(T.l2, x);
  const t = Math.min(1, Math.max(0, (y - y2) / (y1 - y2))); return T.zl + (TOP - T.zl) * t * t * (3 - 2 * t);   // v142: the soft S between the lines
};
const onEdgeLine = (x, y) => { const e = J.edge; for (let i = 0; i < e.length; i++) { const [ax, ay] = e[i], [bx, by] = e[(i + 1) % e.length], dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(ax + t * dx - x, ay + t * dy - y) < 0.05) return true; } return false; };
function deck(p, z = TOP) {
  const zf = typeof z === "function" ? z : () => z;   // z: a level, or a function of (x, y) for a deck that slopes
  if (typeof z === "function") slab(p.o, zf, 0.25, M.deck); else prism(shp(p), z - 0.25, z, M.deck);
  const o = p.o, [x0, x1] = [Math.min(...o.map((q) => q[0])), Math.max(...o.map((q) => q[0]))], [y0, y1] = [Math.min(...o.map((q) => q[1])), Math.max(...o.map((q) => q[1]))];
  for (let x = x0 + 0.3; x < x1; x += 2.4) for (let y = y0 + 0.3; y < y1; y += 2.4) if (inPoly(o, x, y)) { const g = Math.max(...[[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]].map(([u, w]) => groundZ(x + u, y + w))), zt = zf(x - 0.1, y - 0.1) - 0.25; if (g < zt - 0.3) box(x - 0.1, x + 0.1, y - 0.1, y + 0.1, inEdge(x, y) ? 0 : g, zt); }   // v140: posts stand on the ground below, longer where it is lower
  const L = []; let lb = null;   // lb: the last baluster, so short edges along a curve don't crowd them
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ex = b[0] - a[0], ey = b[1] - a[1], el = Math.hypot(ex, ey) || 1, inHi = (x, y) => J.high.some((q) => inPoly(q.o, x, y)) || J.bank.some((q) => inPoly(q.o, x, y)) || (J.ramparc && inPoly(J.ramparc.rows.map((r) => [r[0], r[1]]).concat(J.ramparc.rows.map((r) => [r[2], r[3]]).reverse()), x, y));
    if (inHi(mx - ey / el * 0.05, my + ex / el * 0.05) && inHi(mx + ey / el * 0.05, my - ex / el * 0.05)) continue;   // v144: no railing across the joint between two deck pieces
    const old = inEdge(mx, my), bld = J.building && J.building.some((q) => inPoly(q.o, mx, my) || [[0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]].every(([u, w]) => !inPoly(q.o, mx + u, my + w)) === false && [[0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]].some(([u, w]) => inPoly(q.o, mx + u, my + w)));
    const landing = mx > -19.2 && mx < -15.1 && my > 18.0 && my < 22.12;   // v163: also its curved side, where the floor's edge now follows it   // v154 (Dr. Yasmine): the ramp's landing is high above the ground here, so it gets its railing
    if (!old && (bld || (onEdgeLine(mx, my) && !landing) || groundZ(mx, my) > zf(mx, my) - 0.6)) continue;   // v140: also where the ground under the bridge has come down; not along the rectangle (its wall) or where the bridge meets the playground
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15)), atHouse = (x, y) => x > 20.85 && x < 28.6 && y > 5.5 && y < 10.45;   // no fence where the bridge meets the playhouse (Ahmed)
    let prev = null;   // fence posts and top rail, broken where the bridge meets the playhouse or the rope bridge
    for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n;
      if ((!old && groundZ(x, y) > zf(x, y) - 0.6) || (inHi(x - ey / el * 0.05, y + ex / el * 0.05) && inHi(x + ey / el * 0.05, y - ex / el * 0.05)) || atHouse(x, y) || ropeGap(x, y) || (Math.abs(y - 24.457) < 0.01 && x > 17.55 && x < 19.24)) { prev = null; continue; } /* Ahmed: the bridge end at the plaza is open */ const zz = zf(x, y); if (!lb || Math.hypot(x - lb[0], y - lb[1]) > 0.12) { L.push(V(x, y, zz), V(x, y, zz + 1.0)); lb = [x, y]; } if (prev) L.push(V(prev[0], prev[1], zf(prev[0], prev[1]) + 1.0), V(x, y, zz + 1.0)); prev = [x, y]; } }
  lines(L);
}

function topLeft() {   // park entrance building and its bridges, all at the high level; the leaf garden below is low
  const DZ = 0.15;   // v144 (Dr. Yasmine): the entrance and the bridges at the sidewalk's level; the slanted bridge eases down 15 cm to the plaza
  each(J.high, (s, p) => { if (p.zs) { const [a, bx, by] = p.zs; return bx === 0 && by === 0 ? deck(p, a) : deck(p, (x, y) => a + bx * x + by * y); }   // v146: each piece of the ramp at its own level or slope
    if (!p.r) return deck(p, TOP + DZ); const [ax, ay, dx, dy, s0, s1] = p.r;
    deck(p, (x, y) => TOP + DZ - DZ * Math.min(1, Math.max(0, (((x - ax) * dx + (y - ay) * dy) - s0) / (s1 - s0)))); });
  if (J.ramparc) {   // v147 (Dr. Yasmine): the ramp's last run, following the curved planter's own edge down to the playground floor
    const W = J.ramparc.rows, n = W.length, zB = (z) => Math.max(W[n - 1][4], z - 0.25);
    const pos = [], idx = [], uvs = [], quad = (a, b, c, d) => { const k = pos.length / 3; pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...d.toArray()); for (const q of [a, b, c, d]) uvs.push(q.x, -q.z); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const O = (r, z) => V(r[0], r[1], z), I = (r, z) => V(r[2], r[3], z);
    const side = (() => { const [a, b] = [W[0], W[1]]; return ((b[0] - a[0]) * (a[3] - a[1]) - (b[1] - a[1]) * (a[2] - a[0])) > 0; })();   // which way the rows turn, so every face looks out
    for (let i = 0; i < n - 1; i++) { const a = W[i], b = W[i + 1], f = side ? (p, q, r, t) => quad(p, q, r, t) : (p, q, r, t) => quad(t, r, q, p);
      f(O(a, a[4]), I(a, a[4]), I(b, b[4]), O(b, b[4]));   // top
      f(O(b, zB(b[4])), I(b, zB(b[4])), I(a, zB(a[4])), O(a, zB(a[4])));   // underside
      f(O(a, zB(a[4])), O(a, a[4]), O(b, b[4]), O(b, zB(b[4])));   // planter side
      f(I(b, zB(b[4])), I(b, b[4]), I(a, a[4]), I(a, zB(a[4]))); }   // inner side
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
    const key = (x, y) => Math.round(x * 200) + "," + Math.round(y * 200), tag = new Map(); W.forEach((r, i) => { tag.set(key(r[0], r[1]), [0, i]); tag.set(key(r[2], r[3]), [1, i]); });
    add(new THREE.Mesh(g, M.deck), { curved: true, skipEdge: (p, q) => { const A = tag.get(key(p.x, -p.z)), B = tag.get(key(q.x, -q.z)); if (!A || !B) return true;   // only its two long edges and its two ends draw
      if (A[0] === B[0] && Math.abs(A[1] - B[1]) === 1) return false; return !(A[1] === B[1] && (A[1] === 0 || A[1] === n - 1)); } });
    const L = []; for (const k of [0, 2]) { let prev = null, acc = 0.15;
      for (let i = 0; i < n - 1; i++) { const a = W[i], b = W[i + 1], d = Math.hypot(b[k] - a[k], b[k + 1] - a[k + 1]);
        while (acc <= d) { const t = acc / d, x = a[k] + (b[k] - a[k]) * t, y = a[k + 1] + (b[k + 1] - a[k + 1]) * t, z = a[4] + (b[4] - a[4]) * t, q = V(x, y, z + 1.0); L.push(V(x, y, z), q); if (prev) L.push(prev, q); prev = q; acc += 0.15; }
        acc -= d; } }
    lines(L);   // railings both sides, like the bridges'
    let m = 0.6; for (let i = 0; i < n - 1; i++) { const a = W[i], b = W[i + 1], ma = [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2], mb = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], d = Math.hypot(mb[0] - ma[0], mb[1] - ma[1]);
      while (m <= d) { const t = m / d, x = ma[0] + (mb[0] - ma[0]) * t, y = ma[1] + (mb[1] - ma[1]) * t, zt = a[4] + (b[4] - a[4]) * t - 0.25; if (zt > 0.4) box(x - 0.1, x + 0.1, y - 0.1, y + 0.1, 0, zt); m += 2.4; }
      m -= d; }   // posts under it
  }
  {   // Dr. Yasmine: not a building; a 25 cm wall round the rectangle, curb height, open where the bridge leaves it
    const o = J.building[0].o, x0 = Math.min(...o.map((q) => q[0])), x1 = Math.max(...o.map((q) => q[0])), y0 = Math.min(...o.map((q) => q[1])), y1 = Math.max(...o.map((q) => q[1]));
    const w = 0.25, ga = -21.16, gb = -19.11;   // the bridge's sides where it meets the rectangle
    // open on the fence side too (the sliding gate is there): two L-shaped pieces whose ends stop at the fence line (Dr. Yasmine, green marks)
    const PW = 0.4, PO = 0.08, PH = 1.2, pa = ga - PW, pb = gb + PW;   // v164 (Dr. Yasmine, photo): a pier each side of the opening, standing proud of the wall, and a gate between
    prism(poly([[x0, y0], [pa, y0], [pa, y0 + w], [x0 + w, y0 + w], [x0 + w, y1], [x0, y1]]), TOP + DZ, TOP + DZ + 0.57, M.w, true);
    prism(poly([[pb, y0], [x1, y0], [x1, y1], [x1 - w, y1], [x1 - w, y0 + w], [pb, y0 + w]]), TOP + DZ, TOP + DZ + 0.57, M.w, true);
    for (const [a, b] of [[pa, ga], [gb, pb]]) box(a, b, y0 - PO, y0 + w + PO, TOP + DZ, TOP + DZ + PH);   // the piers
    { const z0 = TOP + DZ + 0.06, z1 = TOP + DZ + 1.0, ym = y0 + w / 2, S = 0.05, g0 = ga + 0.02, g1 = gb - 0.02, sw = 0.45, L = [];   // v165 (Dr. Yasmine): symmetric: small panel, the big gate, small panel
      const xs = [g0, g0 + sw, g1 - sw, g1], st = [g0, g0 + sw - S / 2, g1 - sw - S / 2, g1 - S];
      for (const x of st) box(x, x + S, ym - S / 2, ym + S / 2, z0, z1);   // stiles
      const bays = [[g0 + S, g0 + sw - S / 2], [g0 + sw + S / 2, g1 - sw - S / 2], [g1 - sw + S / 2, g1 - S]];
      for (const [a, b] of bays) { for (const z of [z0, z0 + 0.42, z1 - S]) box(a, b, ym - S / 2, ym + S / 2, z, z + S);   // rails
        const n = Math.round((b - a) / 0.12); for (let k = 1; k < n; k++) { const x = a + (b - a) * k / n; L.push(V(x, ym, z0 + S), V(x, ym, z1 - S)); } }   // pickets
      lines(L); }
  }
}

function rampJoin(a, b) {   // where the east walk's top meets the plaza and the high ground flush: no line (Ahmed scribbled it out)
  const R = J.ramp, k = R.findIndex((r) => !r[5]), L = [];
  for (let i = 0; i < k; i++) L.push([R[i][2], R[i][3], R[i + 1][2], R[i + 1][3]]);
  L.push([R[0][0], R[0][1], R[0][2], R[0][3]]);
  const on = (q) => L.some(([x0, y0, x1, y1]) => { const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((q.x - x0) * dx + (-q.z - y0) * dy) / l2)); return Math.hypot(x0 + dx * t - q.x, y0 + dy * t + q.z) < 0.02; });
  return a.y > TOP - 0.1 && b.y > TOP - 0.1 && on(a) && on(b);   // only the top seam: the walls' corner lines stay
}
function eastRamp() {   // the east walk slopes from the high level (by the plaza and the house bridge) down to the playground (Ahmed)
  const R = J.ramp, pos = [], idx = [], uv = [];
  const P = (x, y, z) => { pos.push(...V(x, y, z).toArray()); uv.push(x, y); return pos.length / 3 - 1; };
  const T = (z) => z + 0.12 * (1 - z / TOP), TF = (r) => r[5] ? TOP : T(r[4]);   // rows lying on the plaza: exactly plaza level   // walk top: 12 cm over the plan level below, flush with the plaza and the high ground at the top (Ahmed: no step there)
  for (let i = 0; i < R.length - 1; i++) { const [ax, ay, bx, by, z] = R[i], [cx, cy, dx, dy, z2] = R[i + 1];
    const a = P(ax, ay, TF(R[i])), b = P(bx, by, TF(R[i])), c = P(cx, cy, TF(R[i + 1])), d = P(dx, dy, TF(R[i + 1])); idx.push(a, b, d, a, d, c);
    for (const [px, py, qx, qy] of R[i][5] ? [[ax, ay, cx, cy]] : [[ax, ay, cx, cy], [bx, by, dx, dy]]) { /* no side wall where the low-side end lies on the plaza: its own face is the wall */ const e = P(px, py, TF(R[i])), f = P(qx, qy, TF(R[i + 1])), g = P(qx, qy, 0), h = P(px, py, 0); idx.push(e, f, g, e, g, h); } }
  { const [ax, ay, bx, by, z] = R[0]; const a = P(ax, ay, TF(R[0])), b = P(bx, by, TF(R[0])), c = P(bx, by, 0), d = P(ax, ay, 0); idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  add(new THREE.Mesh(g, M.w)).userData.skipEdge = rampJoin;
  rail(R.filter((_, i) => i % 2 === 0 || i === R.length - 1).map((r) => [r[0], r[1], TF(r)]), 1.0, 0.30);   // v159 (Dr. Yasmine): the close railing, like all the others
  { const k = R.findIndex((r) => !r[5]); rail(R.filter((r, i) => i >= k && ((i - k) % 2 === 0 || i === R.length - 1)).map(([, , x, y, z]) => [x, y, T(z)]), 1.0, 0.30); }   // low-side railing starts at the plaza corner, then follows Ahmed's curve
}

function houseArea() {   // the playhouse: mulch yard, symmetric house, half-round step, log seats, bridge from the high ground into the 2nd floor
  each(J.h_yard, (s) => prism(s, 0, 0.15, M.mulch, true));
  playhouse();
  { const cx = 24.6275, y0 = 5.857, rx = 2.0925, ry = 2.3, o = [];   // half-round step, wider: pillar to pillar and deeper (Ahmed's sketch)
    for (let i = 0; i <= 96; i++) { const a = Math.PI * i / 96; o.push([cx - rx * Math.cos(a), y0 - ry * Math.sin(a)]); }
    each([{ o, h: [] }], (s) => prism(s, 0, 0.3, M.deck, true)); }
  for (const p of J.logs) {   // log benches (photo): a half log, flat seat on top, round underneath, on two short posts; cracked rings on the cut ends
    const o = p.o, n = o.length, A = o[0], B = o[Math.floor(n / 2) - 1], c0x = o.reduce((s, q) => s + q[0], 0) / n, c0y = o.reduce((s, q) => s + q[1], 0) / n;
    const away = 1.0, rx = c0x - 24.63, ry = c0y - 5.0, rd = Math.hypot(rx, ry), cx = c0x + rx / rd * away, cy = c0y + ry / rd * away;   // 1 m further from the stage (Ahmed)
    const dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy), len = dl * 0.92, ux = dx / dl, uy = dy / dl, px = -uy, py = ux, r = 0.21, zt = 0.15 + 0.5;   // seat 0.5 m above the mulch
    const sh = new THREE.Shape(); sh.moveTo(-r, 0); sh.absarc(0, 0, r, Math.PI, 2 * Math.PI, false); sh.lineTo(-r, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -len / 2);
    const m = new THREE.Mesh(g, M.w);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(px, 0, -py), new THREE.Vector3(0, 1, 0), new THREE.Vector3(ux, 0, -uy))); m.position.copy(V(cx, cy, zt)); add(m, { curved: true });
    for (const k of [-0.3, 0.3]) cyl(cx + ux * len * k, cy + uy * len * k, 0.07, 0.15, zt - r, M.w, 16);
    const L = [], P = (e, a, rr) => V(cx + ux * len * e + px * rr * Math.cos(a), cy + uy * len * e + py * rr * Math.cos(a), zt + rr * Math.sin(a));
    for (const e of [-0.501, 0.501]) { for (const rr of [0.07, 0.14]) for (let i = 0; i < 12; i++) { const a0 = Math.PI + i / 12 * Math.PI, a1 = Math.PI + (i + 1) / 12 * Math.PI; L.push(P(e, a0, rr), P(e, a1, rr)); }
      for (const a of [3.6, 4.7, 5.8]) L.push(P(e, a, 0.02), P(e, a + 0.2, 0.19)); }
    for (const k of [-0.4, -0.1, 0.2]) for (const w of [-0.08, 0.06]) L.push(V(cx + ux * len * k + px * w, cy + uy * len * k + py * w, zt + 0.003), V(cx + ux * len * (k + 0.2) + px * w, cy + uy * len * (k + 0.2) + py * w, zt + 0.003));   // grain on the seat
    lines(L);
  }
  { const o = J.h_bridge[0].o, A = [o[0], o[1], [RB.x0, RB.y0], [RB.x0, RB.y1], ...o.slice(9)], B = [[RB.x1, RB.y0], ...o.slice(4, 8), [RB.x1, RB.y1]];   // the house bridge in two decks, the rope bridge between them
    // Ahmed: the high level and the house's upper floor are both 2 m, so the bridge runs level (HF kept so it could slope if they ever differ)
    const HF = 2.6, yH = 9.81, yP = 20.26, zA = (x, y) => TOP + (HF - TOP) * Math.min(1, Math.max(0, (yP - y) / (yP - yH))), zR = zA(0, (RB.y0 + RB.y1) / 2); zA.breaks = [yH, yP];
    deck({ o: A }, zA); deck({ o: B }, zR); ropeBridge(zR); }
  { const o = J.h_yard[0].o, i0 = o.findIndex((p) => p[0] === 20.791 && p[1] === 14.576), i1 = o.findIndex((p) => p[0] === 26.72 && p[1] === 10.228), P = [];   // no fence round the yard (Ahmed): a small curb like the garden beds', 15 cm wide, along its open edge
    for (let i = i0; ; i = (i + 1) % o.length) { P.push(o[i]); if (i === i1) break; }
    const w = 0.15, nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; };
    let sg = 1; { const n = nrm(P[0], P[1]), m = [(P[0][0] + P[1][0]) / 2 + n[0] * 0.05, (P[0][1] + P[1][1]) / 2 + n[1] * 0.05]; if (inPoly(o, m[0], m[1])) sg = -1; }   // offset outward, onto the walk
    const Q = P.map((p, i) => { const a = nrm(P[Math.max(i - 1, 0)], P[Math.max(i, 1)]), b = nrm(P[Math.min(i, P.length - 2)], P[Math.min(i + 1, P.length - 1)]);
      let nx = a[0] + b[0], ny = a[1] + b[1]; const l = Math.hypot(nx, ny); nx /= l; ny /= l; const k = w / Math.max(0.5, nx * a[0] + ny * a[1]); return [p[0] + sg * nx * k, p[1] + sg * ny * k]; });
    prism(poly([...P, ...Q.reverse()]), 0, 0.27, M.w, true); }
  line3(J.offset, 0.14);
}

// the playhouse, built from Ahmed's photo: a two-storey front, a tall middle bay with a gable (open lattice in the triangle),
// lower side wings with lean-to roofs, an open stage with carved curtains below, porches with railings in the wings,
// three gridded windows under a shingle awning upstairs, a small window with its own awning in each wing, an oval sign on the beam
function shingleUV(m) {   // shingles laid in metres on the top face of every roof, all the same size (Ahmed); the slab's edges and underside stay plain
  m.updateMatrix(); let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; m.geometry = g;
  const P = g.attributes.position, uv = g.attributes.uv, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i).applyMatrix4(m.matrix); b.fromBufferAttribute(P, i + 1).applyMatrix4(m.matrix); c.fromBufferAttribute(P, i + 2).applyMatrix4(m.matrix);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    if (n.y < 0.3) { for (let j = 0; j < 3; j++) uv.setXY(i + j, 12 / 128, 16 / 128); continue; }   // edges, underside: a blank spot of the texture
    const e1 = new THREE.Vector3().crossVectors(up, n); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); const e2 = new THREE.Vector3().crossVectors(n, e1);
    [a, b, c].forEach((p, j) => uv.setXY(i + j, p.dot(e1), p.dot(e2)));
  }
  uv.needsUpdate = true;
}
function xzPrism(pts, yA, yB, mat = M.w, o = {}) {   // profile in (x, z), pushed back from plan y = yA to yB (yA < yB)
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))), { depth: yB - yA, bevelEnabled: false, curveSegments: 24 });
  const m = new THREE.Mesh(g, mat); m.position.set(0, 0, -yB); if (mat === M.shingle) shingleUV(m); return add(m, o);
}
function awning(xa, xb, yw, proj, zt, drop, mat = M.shingle) {   // a sloped slab off the wall at yw, its low edge out front
  const len = Math.hypot(proj, drop), m = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, 0.08, len), mat);
  m.rotation.x = Math.atan2(drop, proj); m.position.copy(V((xa + xb) / 2, yw - proj / 2, zt - drop / 2)); if (mat === M.shingle) shingleUV(m); add(m);
  const L = []; for (const x of [xa + 0.12, xb - 0.12]) L.push(V(x, yw - 0.01, zt - drop - 0.25), V(x, yw - proj * 0.7, zt - drop * 0.7 - 0.02));   // brackets
  lines(L);
}
function frontRect(L, y, xa, xb, za, zb) { L.push(V(xa, y, za), V(xb, y, za), V(xb, y, za), V(xb, y, zb), V(xb, y, zb), V(xa, y, zb), V(xa, y, zb), V(xa, y, za)); }
function gridWindow(L, y, xa, xb, za, zb, nx = 5, nz = 6) {   // window with its wire grid, and a sill
  frontRect(L, y, xa, xb, za, zb); frontRect(L, y, xa + 0.06, xb - 0.06, za + 0.06, zb - 0.06);
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa, zb - za), M.glass); g.position.copy(V((xa + xb) / 2, y + 0.06, (za + zb) / 2)); add(g, { noEdge: true }); }   // clear glass pane in the opening
  for (let i = 1; i < nx; i++) { const x = xa + 0.06 + (xb - xa - 0.12) * i / nx; L.push(V(x, y, za + 0.06), V(x, y, zb - 0.06)); }
  for (let i = 1; i < nz; i++) { const z = za + 0.06 + (zb - za - 0.12) * i / nz; L.push(V(xa + 0.06, y, z), V(xb - 0.06, y, z)); }
  box(xa - 0.05, xb + 0.05, y - 0.08, y + 0.01, za - 0.08, za, M.w);
}
function wallY(y, xa, xb, za, zb, holes = [], t = 0.12, mat = M.siding, top = null) {   // wall in the plane y (its face), thickness going back (+y); holes [xa, xb, za, zb] are open
  const sh = new THREE.Shape((top || [[xa, za], [xb, za], [xb, zb], [xa, zb]]).map(([x, z]) => new THREE.Vector2(x, z)));
  for (const hd of holes) sh.holes.push(Array.isArray(hd[0]) ? new THREE.Path(hd.map(([x, z]) => new THREE.Vector2(x, z)))   // a hole can be any outline [[x, z], ...]
    : new THREE.Path([new THREE.Vector2(hd[0], hd[2]), new THREE.Vector2(hd[1], hd[2]), new THREE.Vector2(hd[1], hd[3]), new THREE.Vector2(hd[0], hd[3])]));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }), mat); m.position.set(0, 0, -(y + t)); return add(m);
}
function wallX(x, ya, yb, za, zb, holes = [], t = 0.12, mat = M.siding) {   // wall in the plane x, thickness toward +x (negative t: toward -x)
  const sh = new THREE.Shape([[ya, za], [yb, za], [yb, zb], [ya, zb]].map(([y, z]) => new THREE.Vector2(y, z)));
  for (const [a, b, c, d] of holes) sh.holes.push(new THREE.Path([new THREE.Vector2(a, c), new THREE.Vector2(b, c), new THREE.Vector2(b, d), new THREE.Vector2(a, d)]));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: Math.abs(t), bevelEnabled: false }), mat);
  m.rotation.y = Math.PI / 2; m.position.set(t > 0 ? x : x + t, 0, 0); return add(m);
}
// ----- flat pieces on a wall face. plane "y": shape in (x, z), from plan y = pos to pos + d. plane "x": shape in (y, z), from x = pos to pos + d
function faceMesh(sh, plane, pos, d, o = {}) {
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 24 }), M.w);
  if (plane === "y") m.position.set(0, 0, -(pos + d)); else { m.rotation.y = Math.PI / 2; m.position.x = pos; }
  return add(m, o);
}
const faceV = (plane, u, p, z) => plane === "y" ? V(u, p, z) : V(p, u, z);   // a point on a face: u along it, p the depth
function fbox(plane, u0, u1, p0, p1, z0, z1) { return plane === "y" ? box(u0, u1, p0, p1, z0, z1) : box(p0, p1, u0, u1, z0, z1); }
const shapeOf = (pts) => new THREE.Shape(pts.map(([u, z]) => new THREE.Vector2(u, z)));
function pentPts(uc, w, z0, zs, zt) { return [[uc - w / 2, z0], [uc + w / 2, z0], [uc + w / 2, zs], [uc, zt], [uc - w / 2, zs]]; }   // a little house shape: square body, pointed top
function gothicPts(uc, w, z0, zs, m = 1.0, n = 10) {   // pointed (gothic) arch opening: two arcs that meet in a point
  const R = w / 2 * (1 + m), cx = uc + w / 2 - R, th = Math.acos((uc - cx) / R), P = [[uc - w / 2, z0], [uc + w / 2, z0]];
  for (let i = 0; i <= n; i++) { const a = th * i / n; P.push([cx + R * Math.cos(a), zs + R * Math.sin(a)]); }
  for (let i = n - 1; i >= 0; i--) { const a = th * i / n; P.push([2 * uc - (cx + R * Math.cos(a)), zs + R * Math.sin(a)]); }
  return P;
}
function wavyRun(P, a, b, nrm, bumps, amp) {   // add points from a to b, scalloped outward along nrm
  const N = bumps * 6; for (let i = 1; i <= N; i++) { const t = i / N, w = amp * Math.abs(Math.sin(Math.PI * bumps * t));
    P.push([a[0] + (b[0] - a[0]) * t + nrm[0] * w, a[1] + (b[1] - a[1]) * t + nrm[1] * w]); }
}
function scallopBand(plane, pos, u0, u1, ztop, h, r, d = 0.03) {   // a board with a row of half-round scallops hanging from its lower edge
  const n = Math.max(1, Math.round((u1 - u0) / (2 * r))), rr = (u1 - u0) / (2 * n), sh = new THREE.Shape();
  sh.moveTo(u0, ztop); sh.lineTo(u1, ztop); sh.lineTo(u1, ztop - h);
  for (let i = n - 1; i >= 0; i--) { const um = u0 + rr * (2 * i + 1); sh.absarc(um, ztop - h, rr, 0, Math.PI, true); }
  sh.closePath(); return faceMesh(sh, plane, pos, d, { curved: true });
}
function heartShape(u, z, s) {
  const h = new THREE.Shape(); h.moveTo(u, z - 0.5 * s);
  h.bezierCurveTo(u - 0.1 * s, z - 0.3 * s, u - 0.5 * s, z - 0.05 * s, u - 0.5 * s, z + 0.2 * s);
  h.bezierCurveTo(u - 0.5 * s, z + 0.5 * s, u - 0.05 * s, z + 0.55 * s, u, z + 0.3 * s);
  h.bezierCurveTo(u + 0.05 * s, z + 0.55 * s, u + 0.5 * s, z + 0.5 * s, u + 0.5 * s, z + 0.2 * s);
  h.bezierCurveTo(u + 0.5 * s, z - 0.05 * s, u + 0.1 * s, z - 0.3 * s, u, z - 0.5 * s); return h;
}
function starPts(u, z, R, k = 0.42) { const P = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * k : R; P.push([u + r * Math.cos(a), z + r * Math.sin(a)]); } return P; }
function loopLines(L, plane, p, pts) { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L.push(faceV(plane, a[0], p, a[1]), faceV(plane, b[0], p, b[1])); } }
function ornament(L, plane, pos, kind, u, z, s) {   // flat cut-out on the wall (photo): heart, star, diamond, moon, keyhole; a smaller one drawn inside
  const d = 0.03, pf = plane === "y" ? pos + d + 0.002 : pos + d + 0.002;
  if (kind === "heart") { faceMesh(heartShape(u, z, s), plane, pos, d, { curved: true }); loopLines(L, plane, pf, heartShape(u, z + 0.02 * s, s * 0.45).getPoints(8).map((v) => [v.x, v.y])); }
  if (kind === "star") { faceMesh(shapeOf(starPts(u, z, s)), plane, pos, d); loopLines(L, plane, pf, starPts(u, z, s * 0.38)); }
  if (kind === "diamond") { const D = (k) => [[u, z - s * k], [u + s * 0.7 * k, z], [u, z + s * k], [u - s * 0.7 * k, z]]; faceMesh(shapeOf(D(1)), plane, pos, d); loopLines(L, plane, pf, D(0.45)); }
  if (kind === "moon") { const P = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * (0.3 + 1.4 * i / 16); P.push([u + s * Math.cos(a), z + s * Math.sin(a)]); }
    for (let i = 16; i >= 0; i--) { const a = Math.PI * (0.38 + 1.24 * i / 16); P.push([u - 0.35 * s + 0.8 * s * Math.cos(a) + 0.35 * s, z + 0.8 * s * Math.sin(a)]); }
    faceMesh(shapeOf(P.map(([x, y]) => [2 * u - x, y])), plane, pos, d, { curved: true }); }
  if (kind === "keyhole") { const P = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 3 + (Math.PI * 5 / 3) * i / 14; P.push([u + s * 0.5 * Math.cos(a), z + s * 0.25 + s * 0.5 * Math.sin(a)]); }
    P.push([u - s * 0.4, z - s * 0.7], [u + s * 0.4, z - s * 0.7]); faceMesh(shapeOf(P), plane, pos, d, { curved: true }); }
}
function archBay(L, plane, p0, p1, u0, u1, zs, zt, w = 0.12) {   // a round arch between two posts (photo): springs out of the posts, crown under the beam; little posts fill the corners above it
  const c = (u1 - u0) / 2, uc = (u0 + u1) / 2, h = zt - zs, R = (c * c + h * h) / (2 * h), zc = zt - R, Ri = R - w;
  const zIn = zc + Math.sqrt(Math.max(Ri * Ri - c * c, 0)), top = (u) => zc + Math.sqrt(R * R - (u - uc) ** 2), sh = new THREE.Shape();
  const N = 40; sh.moveTo(u0, zs); for (let i = 1; i <= N; i++) { const u = u0 + 2 * c * i / N; sh.lineTo(u, top(u)); }
  sh.lineTo(u1, zIn); for (let i = N - 1; i >= 1; i--) { const u = u0 + 2 * c * i / N; sh.lineTo(u, zc + Math.sqrt(Math.max(Ri * Ri - (u - uc) ** 2, 0))); }
  sh.lineTo(u0, zIn); sh.closePath(); faceMesh(sh, plane, p0, p1 - p0, { curved: true });
  const pm = (p0 + p1) / 2, sw = 0.03;
  for (const side of [-1, 1]) for (let k = 1; k < 12; k++) {   // spandrel spindles, from the arch up to the beam
    const uu = side < 0 ? u0 + k * 0.14 : u1 - k * 0.14, hi = side < 0 ? uu + sw / 2 : uu - sw / 2, zb = top(Math.min(Math.max(hi, u0), u1));
    if (zt - zb < 0.08) break; fbox(plane, uu - sw / 2, uu + sw / 2, pm - 0.015, pm + 0.015, zb, zt); }
}
function netRail(L, plane, p0, p1, u0, u1, z0, posts) {   // balcony rail (photo): posts, a thick top rail with lashings, a bottom rail, diamond rope net between
  const zt0 = z0 + 0.9, zt1 = z0 + 1.0, zb0 = z0 + 0.06, zb1 = z0 + 0.14, cuts = [u0, ...posts.flatMap((q) => [q - 0.05, q + 0.05]), u1];
  for (const q of posts) fbox(plane, q - 0.05, q + 0.05, p0 - 0.01, p1 + 0.01, z0, zt1 + 0.02);
  for (let i = 0; i < cuts.length; i += 2) { const a = cuts[i], b = cuts[i + 1];
    fbox(plane, a, b, p0, p1, zt0, zt1); fbox(plane, a, b, p0, p1, zb0, zb1);
    const po = plane === "y" ? p1 + 0.002 : p1 + 0.002; for (let u = a + 0.08; u < b - 0.02; u += 0.09) L.push(faceV(plane, u, po, zt0), faceV(plane, u, po, zt1));   // lashings
    const pm = (p0 + p1) / 2, g = 0.13, H = zt0 - zb1;   // diamond net
    for (let k = -Math.ceil(H / g); k * g < b - a; k++) for (const dir of [1, -1]) {
      let ua = a + k * g, za = zb1, ub = ua + H, zb = zt0; if (dir < 0) { ua = b - k * g; ub = ua - H; }
      const clip = (t) => [ua + (ub - ua) * t, za + (zb - za) * t]; let t0 = 0, t1 = 1;
      const lo = (v) => (v - ua) / (ub - ua); const ta = lo(a), tb = lo(b); t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
      if (t1 - t0 > 0.01) { const A = clip(t0), B = clip(t1); L.push(faceV(plane, A[0], pm, A[1]), faceV(plane, B[0], pm, B[1])); } } }
}
function playhouse() {   // an open building (Ahmed): real walls with open windows and doorways, floors and roofs, so the inside shows
  const cx0 = 22.535, cx1 = 26.72, wx0 = 20.791, wx1 = 28.464, yf = 5.857, ywf = 6.555, yb = 10.391, ywb = 9.81, cm = (cx0 + cx1) / 2, t = 0.12;
  const F2 = 2.35, B2 = 2.6, WE = 4.15, WR = 4.6, CW = 5.1,   // WR: wing roof meets the middle wall here, under the main eave (Ahmed's side photo)
        AP = 6.2, L = [];   // ridge lowered to 6.2: flatter main roof whose eaves come down onto the wings (Ahmed's sketch)
          // beam/floor 2.35-2.6, wing eaves 4.55, middle walls 5.1, ridge 6.6 (photo, 1 m = 126 px)
  // ----- middle bay, ground floor: the stage
  const pw = 0.42, sd = 1.4;
  box(cx0, cx0 + pw, yf, yf + 0.35, 0, F2, M.w); box(cx1 - pw, cx1, yf, yf + 0.35, 0, F2, M.w);   // the two light pillars
  wallX(cx0, yf + 0.35, ywf, 0, F2); wallX(cx1, yf + 0.35, ywf, 0, F2, [], -t);                   // stage sides up to the porches
  const doorH = [cm - 0.45, cm + 0.45, 0.3, 1.85], winL = [cm - 1.0, cm - 0.55, 1.15, 1.8], winR = [cm + 0.55, cm + 1.0, 1.15, 1.8];
  wallY(yf + sd, cx0, cx1, 0, F2, [doorH, winL, winR]);                // back of the stage: an open doorway and two open windows into the room behind
  { const y = yf + sd - 0.01; gridWindow(L, y, ...winL, 2, 4); gridWindow(L, y, ...winR, 2, 4); frontRect(L, y, ...doorH); }
  box(cx0 + pw, cx1 - pw, yf, yf + sd, 0, 0.3, M.deck);                 // stage floor, level with the half-round step
  { const fw = 0.24, yA = yf - 0.18, yB = yf + 0.06;               // the dark wooden portal round the stage, in front of the curtains (photo): two posts, a header with ends past the posts, corner braces
    box(cx0 + pw, cx0 + pw + fw, yA, yB, 0.3, 2.02, M.w); box(cx1 - pw - fw, cx1 - pw, yA, yB, 0.3, 2.02, M.w);
    box(cx0 + pw, cx1 - pw, yA - 0.04, yf + 0.3, 2.02, F2, M.w);   // header right up under the beam
    box(cx0 + pw - 0.14, cx0 + pw, yA - 0.04, yf, 2.02, F2, M.w); box(cx1 - pw, cx1 - pw + 0.14, yA - 0.04, yf, 2.02, F2, M.w);   // its ends, in front of the pillars (no overlap)
    for (const sgn of [1, -1]) { const p = sgn > 0 ? cx0 + pw + fw : cx1 - pw - fw, X = (d) => p + sgn * d;
      xzPrism(sgn > 0 ? [[X(0), 1.35], [X(0.62), 2.02], [X(0.46), 2.02], [X(0), 1.52]] : [[X(0.62), 2.02], [X(0), 1.35], [X(0), 1.52], [X(0.46), 2.02]], yA + 0.04, yB - 0.04, M.w); } }
  for (const sgn of [1, -1]) {                                          // carved wooden curtains (photo): wide at the top, a board slanting in, gathered low near the post, flaring at the foot
    const xo = sgn > 0 ? cx0 + pw + 0.24 : cx1 - pw - 0.24, X = (d) => xo + sgn * d, sh = new THREE.Shape();
    sh.moveTo(X(0), 2.02); sh.lineTo(X(0.72), 2.02); sh.quadraticCurveTo(X(0.6), 1.35, X(0.24), 0.95);   // up to the underside of the header = the ground-floor ceiling at the front (Ahmed)
    sh.quadraticCurveTo(X(0.18), 0.6, X(0.46), 0.3); sh.lineTo(X(0), 0.3); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 16 }), m = new THREE.Mesh(g, M.w);
    m.position.set(0, 0, -(yf + 0.18)); add(m, { curved: true });   // right behind the wooden posts, at the front (Ahmed), touching the header above
    const y = yf + 0.055;
    for (const tt of [0.35, 0.6]) L.push(V(X(tt * 0.72), y, 2.02), V(X(0.1 + tt * 0.2), y, 1.0), V(X(0.1 + tt * 0.2), y, 0.85), V(X(0.12 + tt * 0.4), y, 0.32));   // carved folds
  }
  // back, ground floor (back photo): a narrow siding panel at each end with a diamond, posts, and one wide open arch between them
  wallY(yb - t, cx0, cx0 + 0.48, 0, F2); wallY(yb - t, cx1 - 0.48, cx1, 0, F2);
  box(cx0 + 0.48, cx0 + 0.6, yb - 0.14, yb, 0, F2); box(cx1 - 0.6, cx1 - 0.48, yb - 0.14, yb, 0, F2);
  archBay(L, "y", yb - 0.11, yb - 0.02, cx0 + 0.6, cx1 - 0.6, 1.45, F2);
  ornament(L, "y", yb, "diamond", cx0 + 0.24, 1.85, 0.15); ornament(L, "y", yb, "diamond", cx1 - 0.24, 1.85, 0.15);
  // ----- upstairs floor (its edge is the beam in the photo)
  box(cx0 - 0.05, cx1 + 0.05, yf - 0.12, yb, F2, B2, M.w);
  box(wx0 - 0.05, cx0 - 0.05, ywf - 0.12, ywb, F2, B2, M.w); box(cx1 + 0.05, wx1 + 0.05, ywf - 0.12, yb, F2, B2, M.w);   // east wing floor runs to the back: the open balcony (back photo)
  // ----- middle bay upstairs: front wall with three open windows, sides, back; open lattice gable; roof
  const xs = [cm - 1.65, cm - 0.5, cm + 0.65], W3 = xs.map((xa) => [xa, xa + 1.0, 3.05, 4.2]);   // three windows, 1.0 x 1.15 m, almost the full bay (photo)
  wallY(yf, cx0, cx1, B2, CW, W3); for (const w of W3) gridWindow(L, yf - 0.01, ...w);
  wallX(cx0, yf + t, ywf, B2, CW); wallX(cx1, yf + t, ywf, B2, CW, [], -t);   // walls butt, never overlap
  { // back, upstairs (back photo): two little house-shaped windows in wavy frames, a heart near each corner, a star between, corner boards, a scalloped board under the gable
    const BW = [cm - 0.78, cm + 0.78].map((uc) => pentPts(uc, 0.66, 3.22, 3.98, 4.24));
    wallY(yb - t, cx0, cx1, B2, CW, BW);
    for (const P of BW) { const uc = (P[0][0] + P[1][0]) / 2, f = 0.1, xa = P[0][0] - f, xb = P[1][0] + f, z0 = 3.22 - f, O = [[xa, z0]];
      wavyRun(O, [xa, z0], [xb, z0], [0, -1], 5, 0.03); wavyRun(O, [xb, z0], [xb, 3.98], [1, 0], 5, 0.03); O.push([uc, 4.24 + f * 1.35], [xa, 3.98]); wavyRun(O, [xa, 3.98], [xa, z0], [-1, 0], 5, 0.03); O.pop();
      const fs = shapeOf(O); fs.holes.push(new THREE.Path(P.map(([x, z]) => new THREE.Vector2(x, z)))); faceMesh(fs, "y", yb, 0.04, { curved: true });
      const g = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(P)), M.glass); g.position.z = -(yb - t / 2); add(g, { noEdge: true });   // clear glass
      const yl = yb - t / 2; L.push(V(uc, yl, 3.22), V(uc, yl, 4.24)); for (const z of [3.47, 3.72, 3.98]) L.push(V(P[0][0], yl, z), V(P[1][0], yl, z)); }   // window bars
    ornament(L, "y", yb, "heart", cm - 1.71, 4.32, 0.31); ornament(L, "y", yb, "heart", cm + 1.71, 4.32, 0.31); ornament(L, "y", yb, "star", cm, 4.47, 0.21);
    box(cx0 - 0.03, cx0 + 0.14, yb, yb + 0.03, B2, CW - 0.22); box(cx1 - 0.14, cx1 + 0.03, yb, yb + 0.03, B2, CW - 0.22);   // corner boards
    box(cx0 - 0.03, cx0, yb - 0.14, yb, B2, CW - 0.22); box(cx1, cx1 + 0.03, yb - 0.14, yb, B2, CW - 0.22);
    scallopBand("y", yb, cx0 - 0.03, cx1 + 0.03, CW, 0.16, 0.06);
    scallopBand("y", yb, cx0 - 0.05, wx1 + 0.05, F2, 0.1, 0.06, 0.025); scallopBand("x", wx1 + 0.05, ywf - 0.12, yb + 0.025, F2, 0.1, 0.06, 0.025);   // scalloped board under the upstairs floor
  }
  box(cx0 - 0.1, cx1 + 0.1, yf - 0.12, yf + 0.05, CW - 0.12, CW, M.w);   // band under the front gable
  const gable = (outer, dir) => {   // gable (photos): wooden rake boards just under the roof at its slope, a king post, a fine open grid; dir -1 front, +1 back
    const hw = (cx1 - cx0) / 2, b = 0.04, k = (AP - CW) / hw, bt = 0.22, ri = (bt - 0.05) / k;
    const R0 = dir < 0 ? outer : outer - 0.08, v0 = dir < 0 ? outer : outer - b, h0 = dir < 0 ? outer - b : outer;   // verticals inside, horizontals one layer out
    xzPrism([[cx0, CW], [cx0, CW + 0.05], [cm, AP + 0.05], [cm, AP + 0.05 - bt], [cx0 + ri, CW]], R0, R0 + 0.08, M.w);
    xzPrism([[cx1 - ri, CW], [cm, AP + 0.05 - bt], [cm, AP + 0.05], [cx1, CW + 0.05], [cx1, CW]], R0, R0 + 0.08, M.w);
    const hi = hw - ri, top = AP + 0.05 - bt - CW, inner = (z) => hi * (1 - (z - CW) / top);
    box(cm - 0.06, cm + 0.06, R0, R0 + 0.08, CW, AP + 0.05 - bt, M.w);                       // king post
    for (let x = cm + 0.33; x < cm + hi; x += 0.33) for (const xx of [x, 2 * cm - x]) { const zt = CW + top * (1 - Math.abs(xx - cm) / hi); if (zt > CW + 0.08) box(xx - b / 2, xx + b / 2, v0, v0 + b, CW, zt, M.w); }
    for (let z = CW + 0.27; z < CW + top - 0.1; z += 0.27) { const h = inner(z); box(cm - h, cm + h, h0, h0 + b, z - b / 2, z + b / 2, M.w); }
    return { zApex: AP + 0.05 - bt, face: dir < 0 ? h0 : h0 + b };
  };
  gable(yf - 0.02, -1);
  { const g = gable(yb + 0.02, 1), zc = g.zApex - 0.1, r = 0.17, sh = new THREE.Shape();   // back: a half-round sunburst under the peak (back photo)
    sh.moveTo(cm - r, zc); sh.absarc(cm, zc, r, Math.PI, 0, true); sh.closePath(); faceMesh(sh, "y", g.face, 0.03, { curved: true });
    for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; L.push(V(cm, g.face + 0.032, zc), V(cm + r * 0.85 * Math.cos(a), g.face + 0.032, zc + r * 0.85 * Math.sin(a))); } }
  for (const sgn of [-1, 1]) {                                          // roof slabs with an overhang
    const xe = sgn < 0 ? cx0 - 0.5 : cx1 + 0.5, ze = CW + 0.06 - 0.5 * (AP - CW) / ((cx1 - cx0) / 2), AR = AP + 0.06;   // underside parallel to the gable, 6 cm above the walls
    xzPrism(sgn < 0 ? [[xe, ze], [cm, AR], [cm, AR + 0.14], [xe, ze + 0.14]] : [[cm, AR], [xe, ze], [xe, ze + 0.14], [cm, AR + 0.14]], yf - 0.35, yb + 0.35, M.shingle);
  }
  awning(cx0 + 0.05, cx1 - 0.05, yf, 0.7, 4.78, 0.45);
  { const sg = new THREE.Shape(); sg.absellipse(cm, 2.75, 0.4, 0.2, 0, Math.PI * 2, false); const g = new THREE.ExtrudeGeometry(sg, { depth: 0.04, bevelEnabled: false, curveSegments: 32 });
    const m = new THREE.Mesh(g, M.w); m.position.set(0, 0, -(yf - 0.04)); add(m, { curved: true });   // the oval sign
    const e = new THREE.EllipseCurve(cm, 2.75, 0.33, 0.14).getPoints(32); for (let i = 0; i < 32; i++) L.push(V(e[i].x, yf - 0.05, e[i].y), V(e[i + 1].x, yf - 0.05, e[i + 1].y)); }
  // ----- side wings: porch below, room with a lean-to roof above, open to the middle bay inside
  for (const [xo, xi] of [[wx0, cx0], [wx1, cx1]]) {
    const a = Math.min(xo, xi), b = Math.max(xo, xi), s = Math.sign(xo - xi), pd = 1.0, wc = (a + b) / 2;
    const E = xo === wx1, yR = E ? yb - 1.2 : ywb;   // east wing: its rooms stop 1.2 m short of the back, an open balcony behind (back photo); west: the bridge lands at its back
    const pwin = [wc - 0.4, wc + 0.4, 0.9, 1.9];
    wallY(ywf + pd, a, b, 0, F2, [pwin]); gridWindow(L, ywf + pd - 0.01, ...pwin, 3, 5);   // back of the porch, an open window
    wallX(xo, ywf + pd + t, yR - t, 0, F2, [], -s * t); wallY(yR - t, a, b, 0, F2);              // ground-floor room: outer side and back
    box(a, b, ywf, ywf + pd, 0, 0.2, M.deck);                           // porch floor
    { const x = xo - s * 0.08; box(x - 0.08, x + 0.08, ywf, ywf + 0.16, 0, F2, M.w); box(x - 0.08, x + 0.08, ywf + pd - 0.16, ywf + pd, 0, F2, M.w); }   // corner posts
    const ra = s < 0 ? xo + 0.16 : a, rb = s < 0 ? b : xo - 0.16; box(ra, rb, ywf, ywf + 0.06, 0.95, 1.03, M.w); box(ra, rb, ywf, ywf + 0.06, 0.2, 0.26, M.w);   // front rail, post to wall
    for (let x = ra + 0.08; x < rb - 0.05; x += 0.11) box(x - 0.02, x + 0.02, ywf + 0.01, ywf + 0.05, 0.26, 0.95, M.w);   // balusters
    { const x = xo - s * 0.03; box(x - 0.03, x + 0.03, ywf + 0.16, ywf + pd - 0.16, 0.95, 1.03, M.w); box(x - 0.03, x + 0.03, ywf + 0.16, ywf + pd - 0.16, 0.2, 0.26, M.w);
      for (let y = ywf + 0.14; y < ywf + pd - 0.1; y += 0.11) box(x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0.26, 0.95, M.w); }
    for (const [p, d] of [[xo - s * 0.16, -s], [xi, s]]) xzPrism([[p, F2], [p + d * 0.55, F2], [p, F2 - 0.55]], ywf, ywf + 0.07, M.w);   // wooden corner brackets in the porch opening (photo)
    const prof = s < 0 ? [[xo, B2], [xi, B2], [xi, WR], [xo, WE]] : [[xi, B2], [xo, B2], [xo, WE], [xi, WR]];
    const uw = [wc - 0.34, wc + 0.34, 3.0, 3.7];                         // 0.68 x 0.8 m
    wallY(ywf, a, b, B2, CW, [uw], t, M.siding, prof); gridWindow(L, ywf - 0.01, ...uw, 4, 5);
    const ow = E ? [(ywf + yR) / 2 - 0.4, (ywf + yR) / 2 + 0.4] : [ywf + 1.2, ywb - 1.2];
    wallX(xo, ywf + t, yR - t, B2, WE, [[ow[0], ow[1], 3.25, 3.97]], -s * t);   // outer side, an open window, as high as the wall lets it (Ahmed)
    { const g = new THREE.Mesh(new THREE.PlaneGeometry(ow[1] - ow[0], 0.72), M.glass); g.rotation.y = Math.PI / 2; g.position.copy(V(xo - s * t / 2, (ow[0] + ow[1]) / 2, 3.61)); add(g, { noEdge: true }); }
    const door = xo === wx0 ? [[xi - 0.9, xi - 0.1, B2 + 0.4, 4.3]] : [];   // bridge door: 0.8 m wide, 10 cm from the middle bay's wall (Ahmed), under the lean-to   // the bridge from the high ground comes in at the back of the west wing
    if (!E) wallY(ywb - t, a, b, B2, CW, door, t, M.siding, prof);
    else {   // east room's back wall, onto the balcony (back photo): a little house-shaped window near the outside, a pointed-arch doorway by the middle bay
      const win = pentPts(xo - 0.45, 0.46, 3.3, 3.8, 4.02), dr = gothicPts(xi + 0.38, 0.6, B2 + 0.02, 3.85);
      wallY(yR - t, a, b, B2, CW, [win, dr], t, M.siding, prof);
      { const f = 0.08, O = pentPts(xo - 0.45, 0.46 + 2 * f, 3.3 - f, 3.8, 4.02 + f * 1.3), fs = shapeOf(O); fs.holes.push(new THREE.Path(win.map(([x, z]) => new THREE.Vector2(x, z)))); faceMesh(fs, "y", yR, 0.04); }
      { const f = 0.09, O = gothicPts(xi + 0.38, 0.6 + 2 * f, B2 + 0.02, 3.85), I = dr.slice(1).concat([dr[0]]);   // frame: up the outside, back down the inside
        faceMesh(shapeOf([...O.slice(1), O[0], ...dr.slice().reverse()].filter((p, i, A) => i === 0 || p[0] !== A[i - 1][0] || p[1] !== A[i - 1][1])), "y", yR, 0.04); }
      // the balcony: rope-net rail on the back and the outer side, a capped corner post; open arches below
      netRail(L, "y", yb - 0.1, yb - 0.02, xi, xo - 0.12, B2, [(xi + xo - 0.12) / 2]);
      netRail(L, "x", xo - 0.1, xo - 0.02, yR, yb - 0.12, B2, []);
      box(xo - 0.12, xo, yb - 0.12, yb, B2, B2 + 1.08); box(xo - 0.14, xo + 0.02, yb - 0.14, yb + 0.02, B2 + 1.08, B2 + 1.12); cyl(xo - 0.06, yb - 0.06, 0.035, B2 + 1.12, B2 + 1.2);
      box(xo - 0.14, xo, yb - 0.14, yb, 0, F2);
      archBay(L, "y", yb - 0.11, yb - 0.02, xi, xo - 0.14, 1.45, F2); archBay(L, "x", xo - 0.11, xo - 0.02, yR, yb - 0.14, 1.45, F2);
      ornament(L, "x", xi, "moon", yb - 0.5, 4.55, 0.12); ornament(L, "x", xi, "star", yb - 0.5, 4.15, 0.09); ornament(L, "x", xi, "keyhole", yb - 0.5, 3.78, 0.12);   // cut-outs on the middle bay's side (photo)
      scallopBand("x", xi, yR, yb, CW, 0.16, 0.06);
    }
    { const xe = xo + s * 0.4, zAt = (x) => WE + (WR - WE) * (x - xo) / (xi - xo), ze = zAt(xe);
      xzPrism(s < 0 ? [[xe, ze], [xi, WR], [xi, WR + 0.12], [xe, ze + 0.12]] : [[xi, WR], [xe, ze], [xe, ze + 0.12], [xi, WR + 0.12]], ywf - 0.3, yR + 0.3, M.shingle); }   // lean-to stops at the middle wall, under the main eave, no clash
    wallX(xi, ywf, yR, WR, CW, [], -s * t);                                  // middle wall above the lean-to
    wallX(xi, yR, yb - t, 0, F2, [], -s * t); wallX(xi, yR, yb - t, B2, CW, [], -s * t);   // middle bay's side walls behind the wing
    awning(wc - 0.6, wc + 0.6, ywf, 0.4, 4.05, 0.3);
  }
  lines(L);
}

function details() {
  // lamps and benches come back once their places are agreed
}

// ---------- outlines: black edges on every crease, every seam where masses meet, and a silhouette on curved parts ----------
function hullMat(w) {
  const m = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
  const k = (w / 0.025 * 0.0034).toFixed(5);   // outline kept the same thin width on screen, near or far (Ahmed: legs looked thick up close)
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
    { vec2 cn = (projectionMatrix * vec4(normalMatrix * normal, 0.0)).xy; if (dot(cn, cn) > 1e-8) { cn = normalize(cn); cn.x *= projectionMatrix[0][0] / projectionMatrix[1][1]; gl_Position.xy += cn * ${k} * gl_Position.w; } }`); };
  return m;
}
function outline(root) {
  const add = [], hulls = {};
  root.traverse(o => {
    if (!o.isMesh || o.userData.noEdge) return;
    const thr = o.userData.sail ? 60 : o.userData.hull ? 40 : o.userData.curved ? 50 : 20;   // curved walls: no seam lines down their sides (Ahmed)
    let eg = new THREE.EdgesGeometry(o.geometry, thr);
    if (o.userData.skipEdge) { const P = eg.attributes.position, keep = [], A = new THREE.Vector3(), B = new THREE.Vector3();
      for (let i = 0; i < P.count; i += 2) { A.fromBufferAttribute(P, i); B.fromBufferAttribute(P, i + 1); if (!o.userData.skipEdge(A, B)) keep.push(A.clone(), B.clone()); }
      eg = new THREE.BufferGeometry().setFromPoints(keep); }
    if (o.userData.lightEdge) { const P = eg.attributes.position, keep = [], lite = [], A = new THREE.Vector3(), B = new THREE.Vector3();   // v267 (Ahmed): some lines drawn light grey
      for (let i = 0; i < P.count; i += 2) { A.fromBufferAttribute(P, i); B.fromBufferAttribute(P, i + 1); (o.userData.lightEdge(A, B) ? lite : keep).push(A.clone(), B.clone()); }
      eg = new THREE.BufferGeometry().setFromPoints(keep);
      const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lite), new THREE.LineBasicMaterial({ color: 0x6e6e6e }));   // v269 (Ahmed): a touch darker
      l.position.copy(o.position); l.quaternion.copy(o.quaternion); l.scale.copy(o.scale); add.push([o.parent, l]); }
    const e = new THREE.LineSegments(eg, M.line);
    e.position.copy(o.position); e.rotation.copy(o.rotation); e.quaternion.copy(o.quaternion); e.scale.copy(o.scale); add.push([o.parent, e]);
    if (o.userData.hull || o.userData.sail) { const hw = o.userData.hw || 0.025, h = new THREE.Mesh(o.geometry, hulls[hw] ||= hullMat(hw)); h.position.copy(o.position); h.quaternion.copy(o.quaternion); h.scale.copy(o.scale);
      if (!o.userData.sail) add.push([o.parent, h]); }
  });
  for (const [p, e] of add) p.add(e);
}


function kidFence() {   // v153 (Dr. Yasmine, IMG_3720): a 1.20 m fence like the park's (square posts, two rails, close pickets) along her line,
  // so the children keep to the play area and off the ramp's underside
  if (J.kidfence) fenceAlong(J.kidfence, [0, 1, 2, 3, J.kidfence.length - 1]);
  if (J.kidfence2) fenceAlong(J.kidfence2.p, J.kidfence2.corners);   // v155 (IMG_3723): on from the ramp's inner rail, same curve, then along the edge line to the park fence
}
function fenceAlong(K, cornerIdx) {
  const H = 1.2, P = 0.08, Z = 0.12, L = [], seg = (a, b, w, z0, z1) => {   // a bar of square section w from plan point a to b
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-3) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(l, z1 - z0, w), M.w); m.position.copy(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (z0 + z1) / 2)); m.rotation.y = Math.atan2(dy, dx); add(m); };
  const S = [0]; for (let i = 1; i < K.length; i++) S.push(S[i - 1] + Math.hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1]));
  const at = (s) => { let i = 0; while (i < K.length - 2 && s > S[i + 1]) i++; const f = (s - S[i]) / (S[i + 1] - S[i] || 1); return [K[i][0] + (K[i + 1][0] - K[i][0]) * f, K[i][1] + (K[i + 1][1] - K[i][1]) * f]; };
  const T = S[S.length - 1], corners = cornerIdx.map((i) => S[i]), ps = [];   // posts at the ends and the corners, and every 2.5 m or less between
  for (let c = 0; c < corners.length - 1; c++) { const a = corners[c], b = corners[c + 1], n = Math.max(1, Math.ceil((b - a) / 2.5)); for (let k = 0; k < n; k++) ps.push(a + (b - a) * k / n); }
  ps.push(T);
  for (const s of ps) { const [x, y] = at(s); box(x - P / 2, x + P / 2, y - P / 2, y + P / 2, Z, Z + H); }
  const bar = (K, w, z0, z1) => {   // v155: one smooth bar along the whole line (mitred at the bends), so a curved run draws only its long edges
    const nrm = K.map((q, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l;
      if (i > 0 && i < K.length - 1) { const d1 = [q[0] - a[0], q[1] - a[1]], l1 = Math.hypot(...d1) || 1, c = Math.abs((-d1[1] / l1) * nx + (d1[0] / l1) * ny); const k = 1 / Math.max(0.5, c); nx *= k; ny *= k; } return [nx, ny]; });
    const pos = [], idx = []; K.forEach((q, i) => { const [nx, ny] = nrm[i]; for (const [u, z] of [[-1, z0], [1, z0], [1, z1], [-1, z1]]) pos.push(...V(q[0] + nx * u * w / 2, q[1] + ny * u * w / 2, z).toArray()); });
    for (let i = 0; i < K.length - 1; i++) for (let f = 0; f < 4; f++) { const a = i * 4 + f, b = i * 4 + (f + 1) % 4, c = b + 4, d = a + 4; idx.push(a, c, b, a, d, c); }
    for (const e of [0, (K.length - 1) * 4]) e ? idx.push(e, e + 1, e + 2, e, e + 2, e + 3) : idx.push(e, e + 2, e + 1, e, e + 3, e + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(new THREE.Mesh(g, M.w), { curved: true }); };
  const sub = (a, b) => [at(a), ...K.filter((q, i) => S[i] > a + 1e-3 && S[i] < b - 1e-3), at(b)];   // the line between two stations
  for (let i = 0; i < ps.length - 1; i++) if (ps[i + 1] - ps[i] > P + 0.01) for (const zr of [0.12, H - 0.1]) bar(sub(ps[i] + P / 2, ps[i + 1] - P / 2), P - 0.04, Z + zr, Z + zr + 0.05);   // bottom and top rails, post to post, following the line
  for (let s = 0.12; s < T - 0.06; s += 0.12) { if (ps.some((p) => Math.abs(p - s) < 0.07)) continue; const [x, y] = at(s); L.push(V(x, y, Z + 0.17), V(x, y, Z + H - 0.1)); }   // pickets between the rails
  lines(L);
}
function streetSide() {   // Dr. Yasmine (aerial): the park fence along the building's outer face, then a planted strip, the sidewalk and the street, all at the high level
  const FY = Math.max(...J.building[0].o.map((q) => q[1])), gm = (Math.min(...J.building[0].o.map((q) => q[0])) + Math.max(...J.building[0].o.map((q) => q[0]))) / 2, gx0 = gm - 1.25, gx1 = gm + 1.25;   // the gate opening: one bay like the fence's (2.5 m), in the middle of the walled rectangle (Dr. Yasmine)
  const H = 1.5, P = 0.08, Z = TOP;
  const rx0 = Math.min(...J.building[0].o.map((q) => q[0])), rx1 = Math.max(...J.building[0].o.map((q) => q[0]));
  for (const [x0, x1, Z] of [[-60, rx0, TOP], [rx0, gx0, TOP + 0.15], [gx1, rx1, TOP + 0.15], [rx1, 60, TOP]]) {   // v145 (Dr. Yasmine): the fence runs on to the end of the site   // v144: over the raised entrance the fence stands 15 cm higher   // the fence, open for the sliding gate in front of the walled rectangle (Dr. Yasmine)
    const n = Math.max(1, Math.round((x1 - x0) / 2.5)), d = (x1 - x0) / n, xs = []; for (let k = 0; k <= n; k++) xs.push(x0 + d * k);
    const L = [];
    xs.forEach((x, k) => { const a = k === 0 ? x : k === n ? x - P : x - P / 2; box(a, a + P, FY, FY + P, Z, Z + H); });   // posts (end posts sit flush at the building / fence end)
    for (let k = 0; k < n; k++) { const a = k === 0 ? xs[k] + P : xs[k] + P / 2, b = k === n - 1 ? xs[k + 1] - P : xs[k + 1] - P / 2;
      for (const zr of [0.12, H - 0.1]) box(a, b, FY + 0.02, FY + P - 0.02, Z + zr, Z + zr + 0.05);   // bottom and top rails, post to post
      for (let x = a + 0.12; x < b - 0.06; x += 0.12) L.push(V(x, FY + P / 2, Z + 0.17), V(x, FY + P / 2, Z + H - 0.1)); }   // pickets between the rails
    lines(L);
  }
  {   const ZG = Z + 0.15;   // v144: the gate stands on the raised entrance
    // sliding gate: two leaves like the fence, meeting in the middle of the opening (Dr. Yasmine); each runs on a track just inside the fence line and slides back along the inside of its side of the fence
    const W = gx1 - gx0, m = (gx0 + gx1) / 2, y1 = FY - 0.05, y0 = y1 - P, L = [];   // inside the fence, on the rectangle's deck (Dr. Yasmine: a sliding gate slides inward)
    for (const [a, b] of [[gx0, m - 0.01], [m + 0.01, gx1]]) {
      for (const x of [a, b - P]) box(x, x + P, y0, y1, ZG + 0.06, ZG + H);   // leaf's end stiles, on little wheels over the track
      for (const zr of [0.12, H - 0.1]) box(a + P, b - P, y0 + 0.02, y1 - 0.02, ZG + zr, ZG + zr + 0.05);   // leaf rails, stile to stile
      for (let x = a + P + 0.12; x < b - P - 0.06; x += 0.12) L.push(V(x, (y0 + y1) / 2, ZG + 0.17), V(x, (y0 + y1) / 2, ZG + H - 0.1));
    }
    lines(L);
    box(gx0 - W / 2, gx1 + W / 2, y0 + 0.01, y1 - 0.01, ZG, ZG + 0.04);   // the track: under the closed gate and the runs each leaf slides back along
    for (const x of [gx0 - 0.12, gx1]) box(x, x + 0.12, y0 - 0.14, y0 - 0.02, ZG, ZG + H + 0.1);   // guide posts at the opening's two ends
  }
  const W0 = FY + 3.2, W1 = FY + 5.3, R1 = W1 + 9;
  const bx1 = Math.max(...J.building[0].o.map((q) => q[0]));   // v144 (Dr. Yasmine): from the site edge to the entrance, the strip outside the fence is raised with the sidewalk, one piece
  prism(poly([[-60, FY + P], [bx1, FY + P], [bx1, W0], [60, W0], [60, W1], [-60, W1]]), Z, Z + 0.15);   // sidewalk, 15 cm over the strip and the street
  box(-60, 60, W1, R1, Z, Z + 0.02, M.road);   // street
  const D = []; for (let x = -60; x < 60; x += 6) D.push(V(x, (W1 + R1) / 2, Z + 0.025), V(x + 3, (W1 + R1) / 2, Z + 0.025)); lines(D);   // centre line, dashed
}

export function buildScene(scene) {
  makeMats();
  ROOT = new THREE.Group(); scene.add(ROOT);
  ground(); zones(); slideHill(); topLeft(); streetSide(); kidFence(); eastRamp(); houseArea(); details();
  outline(ROOT);
  scene.background = new THREE.Color(0xffffff);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xeeeeee, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(-40, 80, 70); scene.add(sun);
  return ROOT;
}
