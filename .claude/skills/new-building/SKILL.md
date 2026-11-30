---
name: new-building
description: Add a new 3D building page to the Coloring Architecture Books site from a coloring page. Use when asked to create or add a new building, 3D model, or 3D page.
---

# New building

Follow **every rule in `CLAUDE.md`**. These steps do not replace them.

## Before starting

- You need the building's name and its coloring page (picture). Ask for whichever is missing.
- **Ask every time:** should anything move or make sound in this building?

## Always

- White model with black outlines (light grey is fine where a surface needs it), white
  background, soft even light, **no shadows**.
- Title and heading: `<Name> 3D Model` (for example `Zoo 3D Model`).
- Buttons: **Front**, **Aerial**, **Spin**. **No Top button** unless asked for.
- Widen the camera's view on a portrait phone screen (width / height below 0.8).
- Hint in English: `Drag to turn the <name>, pinch to zoom`.
- When Ahmed chooses something, record it in a code comment marked `(Ahmed)`.

## Defaults (unless asked otherwise)

- The opening view is close to the angle of the coloring page.
- The site around the building has a fence, streets and sidewalks.
- Cars and trees are the school's 3D models, not flat cut-outs:
  - Cars: copy `fire-station/cars.js` into the new folder and use its `parkCars`.
  - Trees: reuse the low-poly tree in `school/index.html` (the `tree` function and the crown and
    trunk geometry just above it).

## Motion and sound (only what was asked for)

- Make sounds in code with Web Audio, without recordings.
- Sound stays off until the reader taps. See `train-station/sound.js`, which also handles the
  iPhone silent switch.

## Steps

1. Create a folder named after the building, in lowercase with hyphens (for example `library/`),
   with `index.html` and `scene.js`. Use `supermarket/` as the reference for the file layout, the
   importmap (three.js 0.160.0) and the loading message. Do **not** copy its Top button or its
   flat tree and car cut-outs.
2. Copy `shared/touch.js` into the new folder. Do not edit the copy.
3. In `index.html`:
   - CSS: `html, body { touch-action: none; overscroll-behavior: none; }`
   - Import `./touch.js?v=1` and `./scene.js?v=1`.
   - After creating `OrbitControls`:
     `const touch = mapTouch(controls, camera, renderer.domElement, scene);`
   - Call `touch.stop()` before a view button moves the camera.
4. Add a card to the home page (`index.html` at the root), in the same form as the others:
   `<a class="card" href="library/"><b>Library 3D Model</b><span>3D model of the coloring page</span></a>`
5. Leave the other buildings' pages unchanged.

## Test before shipping

From the repository root:

```bash
python3 .claude/skills/new-building/test_touch.py library/
```

It sends real two-finger touch events and checks that dragging down looks from above, dragging up
looks from lower, and spreading the fingers zooms in.

- Exit code 0: passed. 1: a check failed; fix it and run again. 2: the test could not run.
- It loads three.js from `cdn.jsdelivr.net`. If the network blocks that site, say the page was
  **not tested**. Never report a test that did not run as passed.
- Also compare screenshots of the page with the coloring page.
- The test imitates a touch screen. Ask for a final check on the iPad.
