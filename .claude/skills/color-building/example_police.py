"""Worked example: where one child's police-station drawing was cut from, face by face.

Usage: python3 example_police.py <photo> <police-station folder> <new output folder>

All coordinates belong to THAT photo (measured on a 2212-wide view of it). For a new drawing, copy
this file and measure again. The photo itself is never stored in the repository.
"""
import os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import Page, clone_fill, quilt, blend, wobble, finish, windows_of
import strokes

PHOTO, BUILDING, OUT = sys.argv[1:4]
pg = Page(PHOTO, 2212)
FLAG = [(680,140),(835,100),(835,560),(730,565),(680,410)]
POLE = [(820,60),(868,60),(868,1340),(820,1340)]
BADGE = [(735,962),(828,962),(828,1086),(735,1086)]
CANOPY = [(868,800),(1048,686),(1700,735),(1700,900),(868,900)]
def bw(n): return cv2.imread(os.path.join(BUILDING, "textures", n + ".png"))

# --- shared materials, all at about the same photo-to-texture scale ---
q = [(372,478),(1470,408),(1478,690),(372,790)]
UPPER = pg.cut(q, 1080, 344)
UPPER = clone_fill(UPPER, pg.mask(q, 1080, 344, [FLAG, POLE, CANOPY], 11), [(300,0),(-300,0),(520,0),(0,-110)])
bq = (355,815,815,1120)
BRICK_A = pg.cut(bq, 530, 352)
BRICK_A = clone_fill(BRICK_A, pg.mask(bq, 530, 352, [BADGE]), [(-120,0),(-220,0)])
TURN = lambda p: p[::-1, ::-1].copy()                 # half a circle, so a repeat never reads as a mirror
# right low wing brick, with its two windows covered so it can be reused on faces with other windows
rq = (1845,850,2186,1190)
BRICK_R = pg.cut(rq, 392, 392)
WIN_R = [[(1910,943),(2064,943),(2064,1168),(1910,1168)], [(2100,945),(2172,945),(2172,1168),(2100,1168)]]
BRICK_R = blend(BRICK_R, cv2.resize(TURN(BRICK_A), (392, 392)), pg.mask(rq, 392, 392, WIN_R, 5) > 0)[20:372]
FLIP = lambda p: p[:, ::-1].copy()

W_BLUE, W_ORANGE2 = (455,592,610,770), (718,582,806,766)
W_SMALL, W_MID, W_THIN = (983,576,1028,700), (1312,553,1395,697), (1494,546,1538,705)
R_WIDE, R_THIN = (1936,972,2038,1138), (2122,974,2150,1138)

def wall(name, split, upper, brick, shift=0):
    """Two-storey face: pale panels above, brick below, each window taken from a window the child coloured."""
    b = bw(name); H, W = b.shape[:2]
    out = np.full(b.shape, 255, np.uint8)
    out[:split] = quilt(upper, W, split, 90)
    out[split:] = quilt(brick, W, H - split)
    wide, thin = [W_BLUE, W_MID, W_ORANGE2, W_MID], [W_SMALL, W_THIN]
    nw = nt = 0
    for x0, y0, x1, y1 in windows_of(b, 0, split - 3):
        if x1 - x0 >= 55: src = wide[(nw + shift) % 4]; nw += 1
        else: src = thin[(nt + shift) % 2]; nt += 1
        out[y0:y1, x0:x1] = pg.cut(src, x1 - x0, y1 - y0)
    for x0, y0, x1, y1 in windows_of(b, split + 4, H):
        out[y0:y1, x0:x1] = pg.cut(R_WIDE if x1 - x0 >= 55 else R_THIN, x1 - x0, y1 - y0)
    return finish(out, b)

def low(name, brick):
    b = bw(name); H, W = b.shape[:2]
    out = quilt(brick, W, H)
    for x0, y0, x1, y1 in windows_of(b, 40, H):
        out[y0:y1, x0:x1] = pg.cut(R_WIDE if x1 - x0 >= 55 else R_THIN, x1 - x0, y1 - y0)
    return finish(out, b)

def lerp(n, points):
    """points = [(output position, view position), ...] -> view position of every output position."""
    t, v = np.float32(points).T
    return np.interp(np.arange(n), t, v)

def rw_front():
    """The big wall in the drawing (six upper windows, badge): cut straight from it, window onto window."""
    b = bw("rw_front"); H, W = b.shape[:2]; split = 320
    xs = lerp(W, [(0,372),(48,443),(146,628),(213,705),(290,825),(394,974),(435,1038),(522,1163),(563,1228),
                  (613,1301),(679,1406),(736,1483),(776,1549),(880,1630)])
    wall_top = 511 - .108 * (xs - 365)
    win_top = np.interp(xs, [443,628,705,825,974,1038,1163,1228,1301,1406,1483,1549],
                            [571,571,566,564,564,562,552,550,545,541,537,534])
    win_bot = np.interp(xs, [380,825,1549], [791,785,760])
    t = np.arange(split)[:, None]
    ys = np.where(t < 165, wall_top + (win_top - wall_top) * t / 165, win_top + (win_bot - win_top) * (t - 165) / 155)
    xx = np.repeat(xs[None, :], split, 0)
    front = pg.polys([FLAG, POLE, CANOPY])
    hidden = cv2.dilate((pg.warp(xx, ys, front) > 40).astype(np.uint8), np.ones((11, 11), np.uint8))
    upper = clone_fill(pg.warp(xx, ys), hidden, [(250,0),(340,0),(430,0),(0,-110),(-230,0)], 31)

    brick = quilt([cv2.resize(BRICK_R, (392, H - split)), TURN(BRICK_A)], W, H - split)
    bx = lerp(310, [(0,365),(252,781),(310,832)])             # the badge in the photo lands on the badge
    by = lerp(H - split, [(0,797),(155,1025),(280,1120),(H - split,1170)])
    bxx, byy = np.meshgrid(bx, by)
    car = [(150,1088),(470,1088),(610,1200),(150,1200)]
    hide = pg.warp(bxx, byy, pg.polys([BADGE, POLE, car]))
    hide = cv2.dilate((hide > 40).astype(np.uint8), np.ones((9, 9), np.uint8))
    patch = clone_fill(pg.warp(bxx, byy), hide, [(-70,0),(0,-90),(-140,0)])
    full = brick.copy(); full[:, :310] = patch
    keep = np.arange(W)[None, :] < 285 + wobble(H - split, 18)[:, None]
    brick = blend(brick, full, keep, 9)

    out = np.vstack([upper, brick])
    boxes = [(452,582,618,778), (714,578,815,774), W_SMALL, (1173,563,1218,690), W_MID, W_THIN]
    found = windows_of(b, 0, split - 3)
    assert len(found) == len(boxes)
    for (x0, y0, x1, y1), box in zip(found, boxes):
        out[y0:y1, x0:x1] = pg.cut(box, x1 - x0, y1 - y0)
    return finish(out, b)

def rlow_front():
    """The low wing at the right edge of the drawing; the part beyond the paper repeats its brick."""
    b = bw("rlow_front"); H, W = b.shape[:2]
    xs = lerp(290, [(0,1845),(59,1919),(140,2055),(187,2110),(222,2162),(290,2200)])
    ys = lerp(H, [(0,845),(113,953),(259,1156),(H,1215)])
    full = quilt([BRICK_R], W, H)
    full[:, :290] = pg.warp(*np.meshgrid(xs, ys))
    keep = np.arange(W)[None, :] < 260 + wobble(H, 18)[:, None]
    out = blend(quilt([TURN(BRICK_R), BRICK_R], W, H), full, keep, 9)
    for (x0, y0, x1, y1), box in zip(windows_of(b, 40, H), [R_WIDE, R_THIN, R_WIDE]):
        out[y0:y1, x0:x1] = pg.cut(box, x1 - x0, y1 - y0)
    return finish(out, b)

def band_front():
    b = bw("band_front")
    c = pg.cut([(1051,697),(1834,747),(1834,874),(1051,830)], 560, 120)
    return finish(c, b)

def band_side():
    b = bw("band_side")
    c = pg.cut([(878,788),(1046,696),(1046,832),(878,902)], 320, 120)
    c[:, -8:] = 255                       # this column is stretched along the rest of the side
    return finish(c, b)

def glass_front(): return finish(pg.cut((1285,868,1710,1215), 312, 232), bw("glass_front"))
def glass_recess(): return finish(pg.cut((900,915,1105,1225), 168, 232), bw("glass_recess"))
def glass_side():
    c = np.hstack([pg.cut((896,880,1112,1215), 300, 232), pg.cut((1115,900,1262,1275), 166, 232)])
    return finish(c, bw("glass_side"))

def link():
    b = bw("link"); c = np.full(b.shape, 255, np.uint8)
    c[330:382, 70:240] = pg.cut((140,892,292,940), 170, 52)       # blank in the drawing but for one dash
    return finish(c, b)

def fascia(): return bw("fascia")          # the child left the roof band white

def parking():
    b = bw("parking"); H, W = b.shape[:2]
    strip = pg.cut((0,1500,2212,1650), W, H // 3)        # three bands, so the zigzags are not pulled tall
    c = np.vstack([TURN(strip), strip, FLIP(strip)])
    return finish(cv2.resize(c, (W, H)), b)

U, UF, U2 = UPPER, FLIP(UPPER), UPPER[:, 360:].copy()
A, R_ = BRICK_A, BRICK_R
FACES = {
    "lw_front": lambda: wall("lw_front", 344, [U2, U], [R_, A, TURN(R_)], 3),
    "lw_back":  lambda: wall("lw_back", 344, [UF], [R_, A, TURN(R_)], 1),
    "lw_end":   lambda: wall("lw_end", 344, [U, U2, UF], [TURN(A), R_, A, TURN(R_)], 2),
    "rw_front": rw_front,
    "rw_back":  lambda: wall("rw_back", 320, [U], [TURN(R_), TURN(A)], 2),
    "rw_end":   lambda: wall("rw_end", 320, [UF, U2, U], [R_, TURN(A), TURN(R_), A], 1),
    "llow_front": lambda: low("llow_front", [TURN(R_)]),
    "llow_end":   lambda: low("llow_end", [R_, TURN(A), TURN(R_)]),
    "rlow_front": rlow_front,
    "rlow_back":  lambda: low("rlow_back", [TURN(R_)]),
    "rlow_end":   lambda: low("rlow_end", [TURN(R_), A, R_]),
    "band_front": band_front, "band_side": band_side, "glass_front": glass_front,
    "glass_recess": glass_recess, "glass_side": glass_side, "link": link, "fascia": fascia, "parking": parking,
}

os.makedirs(os.path.join(OUT, "textures-color"), exist_ok=True)
for name, make in FACES.items():
    img = make()
    assert img.shape == bw(name).shape, name
    cv2.imwrite(os.path.join(OUT, "textures-color", name + ".png"), img)
print(len(FACES), "faces written")

# --- roofs: one big tile each, put together from the child's real strokes, so nothing visibly repeats ---
AREAS = {          # whole hand movements in the drawing: (x0, y0, x1, y1), colour. No window or sign shapes.
    "sweeps_left": ((350,420,660,605), "yellow"), "sweeps_top": ((880,385,1645,505), "yellow"),
    "loops": ((860,500,1450,915), "yellow"),      "slash": ((1625,330,1755,630), "red"),
    "red_door": ((1440,950,1625,1215), "red"),    "flag": ((680,100,880,540), "orange"),
    "diagonal": ((1250,415,1585,545), "orange"),  "right_top": ((1790,755,2205,950), "orange"),
    "door": ((1100,925,1370,1290), "orange"),     "patch": ((1515,1180,1790,1495), "orange"),
    "brick_edge": ((320,745,860,905), "orange"),  "zigzag": ((545,1515,1935,1659), "orange"),
}
# --- how thickly he coloured each kind of surface; hidden surfaces get the same ---
FLAG = [(675, 44), (901, 44), (901, 575), (763, 575), (675, 420)]
POLE = [(824, 553), (874, 553), (874, 1327), (824, 1327)]
CAR = [(0, 1117), (177, 1089), (442, 1089), (641, 1183), (818, 1250), (857, 1383), (818, 1482), (476, 1537), (0, 1515)]
BUSHES = [[(863, 1172), (1018, 1172), (1018, 1322), (863, 1322)], [(890, 1266), (1095, 1266), (1095, 1396), (890, 1396)], [(1194, 1288), (1488, 1288), (1488, 1443), (1194, 1443)], [(1648, 1222), (2212, 1222), (2212, 1305), (1648, 1305)], [(2007, 1366), (2212, 1366), (2212, 1510), (2007, 1510)]]
PARTS = {
    "upper": ([[(365, 420), (1631, 420), (1631, 791), (365, 791)]], [FLAG, POLE]),
    "brick": ([[(359, 796), (824, 796), (824, 1095), (359, 1095)], [(1841, 830), (2173, 830), (2173, 1222), (1841, 1222)]], [CAR]),
    "glass": ([[(901, 857), (1731, 857), (1731, 1294), (901, 1294)]], BUSHES + [[(1543, 1217), (1587, 1217), (1587, 1410), (1543, 1410)]]),
    "sign":  ([[(1062, 719), (1819, 719), (1819, 857), (1062, 857)]], []),
    "ground": ([[(863, 1305), (1604, 1305), (2212, 1316), (2212, 1532), (1659, 1499), (1272, 1465), (863, 1427)]], BUSHES),
}
PARTS["building"] = tuple(sum((PARTS[n][i] for n in ("upper", "brick", "glass", "sign")), []) for i in (0, 1))
DENSITY = {name: pg.density(*part) for name, part in PARTS.items()}
print("coloured share in the drawing:", {n: f"{d:.0%}" for n, d in DENSITY.items()})

ORANGE = ["flag","diagonal","right_top","door","patch","brick_edge","zigzag"]; YELLOW = ["sweeps_left","sweeps_top","loops"]
ROOFS = {   # name: (areas, which part of the drawing sets the density, seed, units per tile)
    "roof_top": (list(AREAS), "building", 11, 32), "roof_under": (YELLOW+["slash","door","diagonal","zigzag"], "building", 9, 32),
    "lowtop": (ORANGE, "building", 7, 40), "canopy": (YELLOW + ["slash","flag","door"], "sign", 2, 32),
    "wall": (list(AREAS), "building", 5, 32),     # the plain walls between and on top of the two blocks
}
def save_tile(name, image):
    """Tiles are large, so they are saved as JPEG: a fifth of the PNG size, which matters on a tablet."""
    os.makedirs(os.path.join(OUT, "swatches"), exist_ok=True)
    assert cv2.imwrite(os.path.join(OUT, "swatches", name + ".jpg"), image, [cv2.IMWRITE_JPEG_QUALITY, 88])


for name, (areas, part, seed, units) in ROOFS.items():
    scale = .88 * 32 / units
    parts = [strokes.piece(pg, [AREAS[n][1]], AREAS[n][0], scale) for n in areas]
    save_tile(name, strokes.tile(parts, DENSITY[part], seed=seed))
print(len(ROOFS), "roof and wall tiles written; colors.json sizes:", {n: v[3] for n, v in ROOFS.items()})

# --- sidewalk: the long strokes he drew on the ground, each laid once along it, then bigger patches of his
# until it is as thickly coloured as the ground in the drawing. The tile is longer than the sidewalk (49 units).
LINES = [   # path along the middle of each long zigzag (view coordinates), colour
    ([(11,1537),(100,1592),(255,1542),(376,1514),(404,1564),(553,1514),(633,1514),(644,1570),(775,1526),(954,1472),
      (972,1542),(1052,1492),(1218,1444),(1378,1442),(1373,1503),(1528,1476),(1605,1487)], "blue"),               # 0
    ([(708,1620),(797,1601),(791,1642),(941,1626),(1079,1568),(1096,1614),(1223,1592),(1378,1581),
      (1406,1626),(1439,1576),(1528,1553),(1605,1542),(1661,1570),(1749,1581),(1755,1609),(1915,1614),(1926,1637)], "orange"),  # 1
    ([(1835,1510),(1882,1516),(1993,1531),(2092,1537),(2081,1592)], "blue"),              # 2
]
AREAS_G = [((1760,1300,2200,1495),"blue")]  # 3: filled band
SPOTS = [  # piece, x, z, degrees, mirrored: every stroke once, so nothing can repeat
    (0, -10, 14.3, 0, 0), (1, 11, 12.1, 0, 0), (2, 17.5, 15.2, 0, 0),
    (3, -17, 11.5, 0, 0),
]
WALK = 52
# 58 px of the drawing = 1 model unit: between the roofs (73, thinner) and the parking beside it
# (about 35, thicker), so the lines sit well next to both.
scale = 2048 / WALK / 58
parts = ([strokes.along(pg, [c], path, scale) for path, c in LINES] +
         [strokes.piece(pg, [c], box, scale) for box, c in AREAS_G])
lines = strokes.place(parts, SPOTS, WALK)
PATCHES = [   # (area, colour, degrees to lay it along the walk). Shapes with their own outline; no two from the same strokes
    ((1760,1300,2200,1495),"blue",0), ((500,850,830,1240),"blue",90), ((490,1245,825,1470),"blue",0),
    ((880,900,1100,1220),"blue",90),
    ((1515,1180,1790,1495),"orange",90), ((1105,925,1370,1290),"orange",80), ((680,100,880,540),"orange",75),
    ((1790,755,2205,950),"orange",0), ((1780,1150,2200,1300),"orange",0), ((320,745,860,845),"orange",0),
    ((1330,440,1520,640),"orange",0),
]
band = (int((1 - 16.8 / WALK) * 2048), int((1 - 10 / WALK) * 2048))    # the rows the sidewalk shows
size = 2048 / WALK / 50                     # patches a little larger than the lines, so each is needed less often
fill = [strokes.turned(strokes.piece(pg, [c], box, size), turn) for box, c, turn in PATCHES]
used = []
save_tile("walk", strokes.tile(fill, DENSITY["ground"], seed=3, turn=12, base=lines, band=band, used=used))
print("sidewalk: patches laid", len(used), "- one patch at most", max(map(used.count, used)), "times")
print('walk tile written; in colors.json use walk.jpg for both "@walk" and "@curb", with "size":', WALK)
