# Coloring Architecture Books — rules for Claude

## Interactive 3D models: default touch and mouse controls (always, no need to ask)

Ahmed wants every interactive 3D file in this repo to move the same way as the supermarket model.
Use this by default in every new 3D page, without being asked:

- **One finger / mouse drag** turns the model (three.js `OrbitControls`): sideways spins it 360°,
  down rises to a bird's view from above, up sinks to an ant's view at the ground.
- **Two fingers moved together (spacing unchanged)** do exactly what one finger does, so the view
  can be tilted to the top or down to the ground with two fingers too.
- **Pinch** zooms toward the point between the fingers; **twist** turns the model around that point.
  All of it works in one gesture, and letting go while moving glides to a stop.
- Two fingers are read from **touch events** (not pointer events), and Safari's own
  `gesturestart/gesturechange/gestureend` are prevented, so iPad never pushes back mid-gesture.

How to use it:

1. Copy `shared/touch.js` next to the new page (it imports `"three"` through the page's importmap).
2. In the page CSS: `html, body { touch-action: none; overscroll-behavior: none; }`
3. After creating `OrbitControls`:
   ```js
   import { mapTouch } from "./touch.js?v=1";
   mapTouch(controls, camera, renderer.domElement, scene);
   ```
4. Test two-finger tilt with real touch events (Playwright + CDP `Input.dispatchTouchEvent`,
   `hasTouch: true, isMobile: true`) before shipping.

`shared/touch.js` is the master copy (same as `supermarket/touch.js`). Improve it there and copy it out.

## Before sizing anything: `shared/design-standards.md` (always)

Read `shared/design-standards.md` before you place or size vehicles, parking, drives, drop-offs, loading,
kerbs, trees, gates or people. It also holds Ahmed's past decisions (trees in groups, square island corners
next to bays, sliding vehicle gates, few street details). Her numbers win over the table, and a maker's
drawing wins for a real product. Say where each number came from.

## Every model in the repo, by default

- Wherever two masses meet or cut into each other, draw a visible line along the seam.
- Vehicles and people stand exactly on the surface under them. Name them (`car`, `truck`, `ambulance`,
  `person`, `kid`...) or set `userData.onGround = true` so the check can test them.
- No drawn line or painted strip inside or under another surface (stall lines under planting, ground edge
  under a slab): stop it at the surface's edge. The iPad shows those through when zoomed out.
- Build only what Ahmed marked or asked for. Suggest extras first.
- Version stamp: `<meta name="model-version" content="N">` in the page and `version.js` (copy of
  `shared/version.js`) loaded after the import map. **Bump N on every change you publish.** The page
  shows "vN" and reloads itself when a newer N is on the site, so the iPad never shows an old copy.

## Before sending Ahmed a model: run the check (always)

```bash
node shared/check.cjs <model-folder>/ --out <scratch dir>        # add --three <dir> if cdn.jsdelivr.net is blocked
```

It loads the page, tests two-finger tilt with real touch events, vehicles touching the ground, lines hidden
under surfaces, and the version stamp, and writes a views sheet (start, whole site, far and low, back, top).
Fix every FAIL. Look at the sheet against her photo or mark-up before you send, and don't send until the
shape matches. If the CDN is blocked here: `npm i three@0.160.0` in a scratch folder and pass
`--three <that>/node_modules/three`.
