# Coloring Architecture Books — rules for Claude

## Project notes

Color a building on the page, then turn it around in 3D. Plain HTML and JavaScript with no build
step; three.js **0.160.0** is loaded from jsdelivr through each page's importmap.

- `index.html` — home page, one card per building. **Add a card for every new building.**
- 3D pages: `police-station/`, `hospital/`, `supermarket/`, `fire-station/`, `school/`,
  `train-station/` (each has its own `index.html`).
- `police-station/kids/adam/` — 3D page in a child's colors; `police-station/kids/colored-1/`
  redirects to it.
- `shared/` — master copies of shared code.
- Scripts are imported with a version number (`./scene.js?v=29`). **After changing a script, raise
  its `?v=` everywhere it is imported**, so browsers fetch the new file.
- **Before finishing work that changed the site**, run `python3 .claude/hooks/check_site.py` (also
  a Stop hook). It warns about a changed script with the same `?v=`, a building without a home card,
  and a page asking for a missing file. Tell the user what it lists. Put right what this work caused;
  for older pages ask first and change nothing without a yes.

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
5. Before finishing work that changed a 3D page, run `python3 .claude/hooks/check_touch.py` (a Stop
   hook in `.claude/settings.json` runs the same check). If it lists an **existing** page, ask the
   user whether to change it to the master controls, and change nothing until they say yes. A page
   that differs is not necessarily broken. New pages get the master without asking, as above.

`shared/touch.js` is the master copy (same as `supermarket/touch.js`). Improve it there and copy it out.
