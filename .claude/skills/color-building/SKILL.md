---
name: color-building
description: Show a child's colored page on an existing building as its own 3D page, like police-station/kids/adam. Use when asked to color a building from a child's drawing. Not for adding a new building.
---

# Color a building

Follow **every rule in `CLAUDE.md`**. These steps do not replace them.

## Before starting

Ask for whatever is missing:

- Which building.
- A flat, well-lit picture of the child's whole colored page.
- The child's **first name**, and confirmation that a parent agreed to publish it. The site and
  repository are public.

## What exists today

- `police-station/kids/adam/` is the reference page, in the style Ahmed approved. Its faces and
  large tiles come from `example_police.py`; its cut-outs and small tiles are older and kept.
- This folder holds the coloring scripts (Python with OpenCV and numpy):

| Script | What it does |
| --- | --- |
| `engine.py` | Evens out the photo's light, removes printed lines, cuts and joins patches |
| `example_police.py` | Worked example for one police-station drawing: where each face comes from |
| `standees.py` | Colors the cut-outs by finding them in the photo |
| `preview.py` | Draws a rough picture of the colored model without a browser |
| `strokes.py` | Builds the roof, plain-wall and sidewalk tiles from the child's real strokes |

  `example_police.py` coordinates fit one photo only.
- `police-station/model.json` has a texture for each face, which this method needs. Other
  buildings are built differently. Before starting on one, check how it is built and tell Ahmed
  what must change.

## Result

A new folder `<building>/kids/<name>/` containing:

| Item | Content |
| --- | --- |
| `index.html` | Copy of Adam's page, adjusted to this building |
| `touch.js` | Copy of `shared/touch.js` |
| `model.json` | Copy of the building's model |
| `colors.json` | Same structure as Adam's: `name`, `swatches`, `standees` |
| `textures/` | Black-and-white face images |
| `textures-color/` | The same images, same names and sizes, with the child's colors |
| `swatches/` | Square tiles of the child's strokes for plain faces and the ground (large ones as JPEG) |
| `standees/` | Cut-outs (such as car and bushes), each in `-bw` and `-color` |

## Steps

1. Never change the original building's page, or another child's page, unless Ahmed asks.
2. Copy `engine.py`, `strokes.py` and `example_police.py` together into a temporary folder, then measure the
   regions again on the new photo. Pick them by hand: automatic matching failed on the walls.
   - First match each wall in the drawing to its face in the model by **counting windows and
     checking the badge or signs**. Do not go by position: the police drawing's big wall is
     `rw_front`. Cut shown faces straight from the photo, window onto window.
3. Make the colored images: one per textured group in `model.json`. Keep the child's own colors
   and strokes, and keep black outlines crisp.
   - Faces the drawing does not show (such as the back) repeat the child's colors and strokes from
     the same material on faces it does show. Use brick without windows in it.
   - Do not add colors the child did not use. White areas on shown faces stay white.
   - Adam's folder has leftover files that his page never loads (the car textures, `windshield`,
     and the `@car` and `@bush` swatches). Do not copy them.
4. **Color as thickly as the child did** (Ahmed), also on surfaces the drawing does not show.
   - Measure the colored share of each kind of surface in the drawing with `Page.density`: upper
     wall, brick, glass, signs, ground, and the whole building. Never type a density in by hand.
   - Give every built tile the share of the surface it stands for, and hidden surfaces (roofs,
     inner and back walls) that of the whole building. Check the result with the same measure.
   - A surface the child left white where it **is** shown stays white.
5. Use the style Ahmed chose (Ahmed): large pieces of the child's real strokes, not small
   repeated ones.
   - Keep a similar photo-to-image scale on all walls. Walls cut straight from the drawing follow
     the model's windows, so their scale can differ.
   - Cover flags, poles and signs standing in front of a wall with strokes from beside them.
   - On repeated pieces, shift or turn them so they do not look mirrored.
   - Run `standees.py <photo> <cut-out folder> <output folder>` for the cut-outs.
   - **Roofs** (Ahmed): use the child's **real strokes**, cut from the drawing. He rejected
     strokes drawn by code as looking digital. Keep them at the same size as on the walls, with no
     visible repetition. `strokes.py` lifts **whole hand movements** from the drawing by color and
     lays them on one 2048 px tile per roof surface, covering 32 units or more. Pick them by eye
     for each new photo. Skip areas shaped like windows or signs, and small pieces repeated many
     times: both read as stamps.
     Two roofs exactly one tile apart show the same piece, so change that tile's size.
   - **Sidewalk and curb** (Ahmed): one tile longer than the sidewalk. First the long strokes drawn
     on the ground, each once, placed by hand (`strokes.place`); lift thin lines with
     `strokes.along` (shrinking first breaks them into dots). Then fill up to the ground's density
     with `strokes.tile(..., base=, band=)`, using patches with their own outlines in the ground's
     colors, no two cut from the same strokes, and enough of them (about a dozen) that none is laid
     more than twice. A few box-shaped patches used over and over looked like stamps.
     The page must sample it at (world x, world z) / size with default flipY (see `strokes.place`),
     or the sidewalk comes out blank.
   - Give each large tile its `"size"` (units covered) in `colors.json`; Adam's page reads it
     (3.2 when none is given). `example_police.py` does not write `colors.json`: edit it, using
     `walk.jpg` for both `@walk` and `@curb`.
   - Save large tiles as JPEG: as PNG they weigh about 5 MB each, too much for a tablet.
   - The plain `@wall` swatch is built like the roofs. Other swatches have no script; cut square
     tiles with `Page.cut` in `engine.py`.
   - Check the images at full size; small views hide leftover printed lines.
   - Run `preview.py <page folder> <textures-color> <standees> <out.png> [start|front|aerial|back|left]`.
     The page folder needs `model.json`, `colors.json` and `swatches/`. The camera is copied from
     the police page. The picture is an approximation, not the real page.
6. Keep from Adam's page: the sky background, the soft cartoon shading, the paint-in animation,
   the heading `Colored by <name>`, and the **Paint again**, **Spin** and **Front** buttons.
   Adjust the camera views and the paint-in width to the building.
7. Use the shared touch controls as `CLAUDE.md` says: copy `shared/touch.js` beside the new page and
   keep the `mapTouch` call and `touch.stop()` that Adam's page has.
8. Do not commit the original photo; it may show private details.
9. Do not add a home page card unless asked.

## Before publishing

- Show Ahmed the child's picture next to screenshots of the 3D page, and wait for his approval.
  Pushing to this public repository makes the child's work public, even in a pull request.
- Test touch from the repository root:
  `python3 .claude/skills/new-building/test_touch.py <building>/kids/<name>/`
  If it could not run, say the page was **not tested**.
