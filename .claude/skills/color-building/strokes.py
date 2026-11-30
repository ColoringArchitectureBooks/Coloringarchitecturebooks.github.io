"""Large non-repeating tiles (roofs, sidewalk) made from the child's REAL strokes, cut out of the photo.

No stroke is drawn by code: each is lifted from the drawing and laid down again, turned, mirrored or
placed by hand. Only where printed lines cross a stroke is its own nearby colour filled in.
Tiles wrap at their edges.
"""
import cv2, numpy as np

HUES = {"yellow": ((23, 36),), "orange": ((6, 22),), "red": ((0, 6), (165, 180)),
        "blue": ((85, 115),)}


def _lift(col, colours, close=9, floor=55):
    """Pull the given marker colours off a piece of the photo: (pixels, opacity)."""
    col = cv2.morphologyEx(col, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (close, close)))  # printed lines
    hsv = cv2.cvtColor(col, cv2.COLOR_BGR2HSV)
    h, s = hsv[:, :, 0].astype(int), hsv[:, :, 1].astype(np.float32)
    m = np.zeros(h.shape, bool)
    for lo, hi in (r for c in colours for r in HUES[c]):
        m |= (h >= lo) & (h <= hi)
    m = cv2.morphologyEx((m & (s > floor)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    return col, cv2.GaussianBlur(m.astype(np.float32), (0, 0), .8) * np.clip((s - floor + 10) / 70, 0, 1)   # thin ink stays thin


def along(page, colours, path, scale, reach=28):
    """One long thin stroke: only what lies within `reach` of `path` (view coordinates).

    Lifted from the photo with its printed lines still in (page.clean eats parts of a thin line),
    at full size, and shrunk afterwards; shrinking first breaks it into dots.
    """
    p = np.array(path, np.float32)
    (x0, y0), (x1, y1) = np.maximum(p.min(0) - reach, 0), p.max(0) + reach
    whole = cv2.resize(page.flat, None, fx=1 / page.k, fy=1 / page.k, interpolation=cv2.INTER_AREA)
    x1, y1 = min(x1, whole.shape[1]), min(y1, whole.shape[0])
    col, a = _lift(whole[int(y0):int(y1), int(x0):int(x1)], colours, close=3, floor=35)   # a thin line survives this
    hsv = cv2.cvtColor(col, cv2.COLOR_BGR2HSV)
    dark = (hsv[:, :, 2] < 85) | ((hsv[:, :, 2] < 150) & (hsv[:, :, 1] < 160))         # black print, not dark marker
    black = cv2.dilate(dark.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    a = np.where(black, 0, a)
    good = ((a > .6) & ~black).astype(np.float32)
    usual = np.median(hsv[:, :, 2][good > 0])
    ink = cv2.GaussianBlur(col.astype(np.float32) * good[..., None], (0, 0), 5)
    ink /= np.maximum(cv2.GaussianBlur(good, (0, 0), 5), 1e-4)[..., None]               # the marker colour nearby
    painted = np.maximum(a, cv2.morphologyEx(a, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))))
    over = cv2.dilate(black.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0           # wider gaps, only at print
    painted = np.where(over, np.maximum(painted, cv2.morphologyEx(a, cv2.MORPH_CLOSE, cv2.getStructuringElement(
        cv2.MORPH_ELLIPSE, (31, 31)))), painted)
    fleck = hsv[:, :, 2] < .75 * usual                                                 # print showing through
    col = np.where((black | fleck | (painted > a + .1))[..., None], np.clip(ink, 0, 255).astype(np.uint8), col)
    a = painted
    near = np.zeros(a.shape, np.float32)
    cv2.polylines(near, [(p - (int(x0), int(y0))).astype(np.int32)], False, 1., 2 * reach)
    a = a * cv2.GaussianBlur(near, (0, 0), 4)
    size = (int(a.shape[1] * scale), int(a.shape[0] * scale))
    return (cv2.resize(col, size, interpolation=cv2.INTER_AREA).astype(np.float32),
            cv2.resize(a, size, interpolation=cv2.INTER_AREA))


def piece(page, colours, box, scale):
    """A big area of the drawing: (pixels, opacity) of those colours inside box = (x0, y0, x1, y1), view coordinates."""
    x0, y0, x1, y1 = box
    r = lambda a: a[int(y0 * page.k):int(y1 * page.k), int(x0 * page.k):int(x1 * page.k)]
    size = (int((x1 - x0) * scale), int((y1 - y0) * scale))
    col = cv2.resize(r(page.clean), size, interpolation=cv2.INTER_AREA)
    col, a = _lift(col, colours)
    # where the box cuts through a stroke, end it raggedly instead of with a ruled edge
    height, width = a.shape
    yy, xx = np.mgrid[0:height, 0:width]
    edge = np.minimum.reduce([xx, yy, width - 1 - xx, height - 1 - yy]).astype(np.float32)
    noise = cv2.GaussianBlur(np.random.default_rng(width).random(a.shape).astype(np.float32), (0, 0), 5)
    noise = (noise - noise.min()) / (np.ptp(noise) + 1e-6)
    return col.astype(np.float32), a * np.clip((edge - noise * 28) / 4, 0, 1)


def _turned(col, a, angle, mirror):
    if mirror:
        col, a = col[:, ::-1], a[:, ::-1]
    h, w = a.shape
    M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1)
    c, s = abs(M[0, 0]), abs(M[0, 1])
    nw, nh = int(h * s + w * c) + 2, int(h * c + w * s) + 2
    M[:, 2] += (nw / 2 - w / 2, nh / 2 - h / 2)
    return (cv2.warpAffine(col, M, (nw, nh), borderMode=cv2.BORDER_REPLICATE),
            cv2.warpAffine(a, M, (nw, nh)))


def turned(piece, angle):
    """A piece rotated by `angle` degrees, for laying an upright stroke along a long surface."""
    return _turned(*piece, angle, 0) if angle else piece


def tile(pieces, coverage=.55, size=2048, seed=1, turn=20, base=None, band=None, used=None):
    """Lay whole hand gestures over a square until `coverage` of it is coloured. Large ones, few repeats.

    coverage: take it from the drawing (Page.density). base: a tile to build on, such as hand-placed
    lines. band: (top row, bottom row) when only that part of the tile is ever seen; strokes go there and
    coverage is measured there. used: a list that receives the number of each piece laid down.
    """
    rng = np.random.default_rng(seed)
    out = np.full((size, size, 3), 255, np.float32) if base is None else base.astype(np.float32)
    paint = np.clip((255 - out.min(axis=2)) / 90, 0, 1)
    seen = slice(*band) if band else slice(None)
    queue = []
    for _ in range(300):
        if (paint[seen] > .5).mean() >= coverage:
            break
        if not queue:                                         # every area gets its turn before any comes back
            queue = list(rng.permutation(len(pieces)))
        i = queue.pop()
        col, a = pieces[i]
        if used is not None:
            used.append(int(i))
        angle = rng.uniform(-turn, turn) + 180 * rng.integers(0, 2)
        col, a = _turned(col, a, angle, rng.integers(0, 2))
        h, w = a.shape
        small = a[::6, ::6]
        spots = rng.integers(0, size, (40, 2))                # of several places, take the emptiest
        if band:                                              # keep the piece's middle inside the seen part
            spots[:, 1] = rng.integers(band[0], band[1], 40) - h // 2
        def under(p):
            ys = (np.arange(0, h, 6) + p[1]) % size; xs = (np.arange(0, w, 6) + p[0]) % size
            w8 = small if not band else small * ((ys >= band[0]) & (ys < band[1]))[:, None]
            return (paint[np.ix_(ys, xs)] * w8).sum() / (w8.sum() + 1)
        x, y = min(spots, key=under)
        yy, xx = (np.arange(h) + y) % size, (np.arange(w) + x) % size
        for part_y in np.array_split(np.arange(h), 1 + h // size):    # an area may be wider than the square
            for part_x in np.array_split(np.arange(w), 1 + w // size):
                ix = np.ix_(yy[part_y], xx[part_x]); sub = np.ix_(part_y, part_x)
                base, old, new, c = out[ix], paint[ix], a[sub], col[sub]
                ink = c * (1 - .3 * old[..., None]) + base * c / 255 * (.3 * old[..., None])   # overlaps deepen a little
                out[ix] = base * (1 - new[..., None]) + ink * new[..., None]
                paint[ix] = np.maximum(old, new)
    return np.clip(out, 0, 255).astype(np.uint8)


def place(pieces, spots, units, size=2048):
    """Hand-placed instead of random, for a long narrow surface such as a sidewalk.

    spots: (piece number, x, z, degrees, mirrored) with x, z in model units; the tile covers `units`.
    Assumes the page samples a flat face at (world x, world z) / units with three.js's default flipY,
    as Adam's page and preview.py do. Only the painted part of the tile shows colour, so a page that
    maps it any other way gets a blank sidewalk.
    """
    out = np.full((size, size, 3), 255, np.float32)
    for i, x, z, angle, mirror in spots:
        col, a = _turned(*pieces[i], angle, mirror)
        h, w = a.shape
        left = int((x / units % 1) * size) - w // 2
        top = int(((1 - z / units) % 1) * size) - h // 2
        ix = np.ix_((np.arange(h) + top) % size, (np.arange(w) + left) % size)
        a = a[..., None]
        out[ix] = out[ix] * (1 - a) + col * a
    return np.clip(out, 0, 255).astype(np.uint8)
