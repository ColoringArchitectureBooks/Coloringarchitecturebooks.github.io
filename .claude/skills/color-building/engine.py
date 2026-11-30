"""Generic helpers: flatten a photo of a coloured page, remove the printed ink, cut patches."""
import cv2, numpy as np

class Page:
    def __init__(self, path, view_w):
        p = cv2.imread(path)
        self.k = p.shape[1] / view_w          # region points are measured on a view_w-wide view
        small = cv2.resize(p, None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA)
        paper = cv2.GaussianBlur(cv2.dilate(small, np.ones((25, 25), np.uint8)), (0, 0), 12)
        paper = cv2.resize(paper, (p.shape[1], p.shape[0]))
        self.flat = np.clip(p.astype(np.float32) / np.maximum(paper, 1) * 255, 0, 255).astype(np.uint8)
        self.ink = self._ink(self.flat)
        self.clean = cv2.medianBlur(cv2.inpaint(self.flat, self.ink, 6, cv2.INPAINT_TELEA), 7)  # also drops faint mortar lines

    @staticmethod
    def _ink(img):
        """Thin dark printed lines (black-hat) plus solid black. Saturated marker is kept."""
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        s, v = hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
        bh = cv2.morphologyEx(v.astype(np.uint8), cv2.MORPH_BLACKHAT,
                              cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
        m = ((bh > 28) & ((s < 120) | (v < 150))) | (v < 90) | ((v < 135) & (s < 150))
        return cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8))

    def density(self, polys, holes=()):
        """How thickly the child coloured a surface: the coloured share of the paper inside `polys`
        (view coordinates, minus `holes`). Printed black lines are not counted either way."""
        h, w = self.flat.shape[:2]
        img = cv2.resize(self.flat, (int(w / self.k), int(h / self.k)), interpolation=cv2.INTER_AREA)
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        s, v = hsv[:, :, 1].astype(int), hsv[:, :, 2].astype(int)
        black = (v < 85) | ((v < 150) & (s < 110))
        m = np.zeros(s.shape, np.uint8)
        for group, value in ((polys, 1), (holes, 0)):
            for p in group:
                cv2.fillPoly(m, [np.array(p, np.int32)], value)
        return float((s[(m > 0) & ~black] > 60).mean())

    def pts(self, q):
        return np.float32(q) * self.k

    def cut(self, quad, w, h, src=None):
        """quad = tl,tr,br,bl (or x0,y0,x1,y1) in view coordinates, warped to w x h."""
        if len(quad) == 4 and np.isscalar(quad[0]):
            x0, y0, x1, y1 = quad
            quad = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        H = cv2.getPerspectiveTransform(self.pts(quad), np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
        return cv2.warpPerspective(self.clean if src is None else src, H, (int(w), int(h)),
                                   flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)

    def warp(self, xs, ys, src=None):
        """Piece-by-piece cut: xs, ys say which view point lands on every output pixel."""
        return cv2.remap(self.clean if src is None else src, (xs * self.k).astype(np.float32),
                         (ys * self.k).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)

    def polys(self, polys):
        m = np.zeros(self.flat.shape[:2], np.uint8)
        for p in polys:
            cv2.fillPoly(m, [self.pts(p).astype(np.int32)], 255)
        return m

    def mask(self, quad, w, h, polys, grow=9):
        """Where objects standing in front of a wall (flag, pole ...) land in the warped patch."""
        m = np.zeros(self.flat.shape[:2], np.uint8)
        for p in polys:
            cv2.fillPoly(m, [self.pts(p).astype(np.int32)], 255)
        m = self.cut(quad, w, h, m)
        return cv2.dilate((m > 40).astype(np.uint8), np.ones((grow, grow), np.uint8))


def clone_fill(img, mask, shifts, feather=21):
    """Cover masked pixels with the child's own strokes taken from (dx, dy) away, with a soft edge."""
    k = np.ones((feather, feather), np.uint8)
    big = cv2.dilate((mask > 0).astype(np.uint8), k)      # a ring around the object, to fade across
    out, todo = img.copy(), big.astype(bool)
    h, w = mask.shape
    yy, xx = np.mgrid[0:h, 0:w]
    for dx, dy in shifts:
        sx, sy = xx + dx, yy + dy
        ok = todo & (sx >= 0) & (sx < w) & (sy >= 0) & (sy < h)
        ok[ok] = mask[sy[ok], sx[ok]] == 0
        out[ok] = img[sy[ok], sx[ok]]
        todo &= ~ok
    left = todo & (mask > 0)
    if left.any():
        out = cv2.inpaint(out, left.astype(np.uint8), 7, cv2.INPAINT_TELEA)
    soft = cv2.GaussianBlur(cv2.dilate((mask > 0).astype(np.float32), k[:feather // 2, :feather // 2]), (0, 0), feather / 5)
    a = np.maximum(soft, mask > 0)[..., None]
    return (img.astype(np.float32) * (1 - a) + out.astype(np.float32) * a).astype(np.uint8)


def wobble(rows, size):
    """A wavy offset per row, so a join looks like the edge of a stroke instead of a ruled line."""
    y = np.arange(rows)
    return size * (.65 * np.sin(y / 29) + .35 * np.sin(y / 9 + 2))


def quilt(pieces, w, h, overlap=60):
    """Fill w x h from patches side by side (repeating the list), joined along wavy edges."""
    out = np.zeros((h, w, 3), np.float32)
    x, i = 0, 0
    while x < w:
        p = pieces[i % len(pieces)]
        p = cv2.resize(p, (int(p.shape[1] * h / p.shape[0]), h))
        n = min(p.shape[1], w - x)
        a = np.ones((h, n), np.float32)
        if x > 0:
            edge = overlap / 2 + wobble(h, overlap * .35)[:, None]
            a = np.clip((np.arange(n)[None, :] - edge) / 10 + .5, 0, 1).astype(np.float32)
        out[:, x:x + n] = out[:, x:x + n] * (1 - a[..., None]) + p[:, :n] * a[..., None]
        x += p.shape[1] - overlap; i += 1
    return out.astype(np.uint8)


def blend(base, other, mask, feather=21):
    """other where mask is set, base elsewhere, with a soft edge that fully covers the mask."""
    a = cv2.GaussianBlur(cv2.dilate(mask.astype(np.float32), np.ones((feather, feather), np.uint8)), (0, 0), feather / 4)
    a = np.clip(a, 0, 1)[..., None]
    return (base.astype(np.float32) * (1 - a) + other.astype(np.float32) * a).astype(np.uint8)


def finish(colour, bw):
    """White stays white, then the building's own black lines go on top."""
    colour = colour.copy()
    colour[cv2.cvtColor(colour, cv2.COLOR_BGR2HSV)[:, :, 1] < 38] = 255
    return (colour.astype(np.float32) * bw.astype(np.float32) / 255).astype(np.uint8)


def windows_of(bw, y0, y1):
    """Window rectangles = the thick black frames between rows y0 and y1 of a black-and-white face."""
    g = cv2.cvtColor(bw[y0:y1], cv2.COLOR_BGR2GRAY)
    thick = cv2.morphologyEx((g < 100).astype(np.uint8), cv2.MORPH_OPEN, np.ones((4, 4), np.uint8), borderValue=0)
    st = cv2.connectedComponentsWithStats(thick)[2][1:]
    return sorted((int(x), int(y) + y0, int(x + w), int(y + h) + y0) for x, y, w, h, a in st if 12 < w < 260 and h > 40)
