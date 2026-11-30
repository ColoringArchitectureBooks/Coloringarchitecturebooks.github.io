"""Colour the flat cut-outs (car, bushes ...) from the child's photo.

Usage: python3 standees.py <photo> <folder with *-bw.png cut-outs> <new output folder>

Each black-and-white cut-out is found in the photo by matching its printed lines (SIFT). This worked
for the police-station cut-outs; it did NOT work for walls, which are redrawn and repetitive.
Look at every result: a wrong match is not always reported.
"""
import glob, os, sys
import cv2, numpy as np

photo_path, src, out_dir = sys.argv[1:4]
photo = cv2.imread(photo_path)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import Page
flat = Page(photo_path, photo.shape[1]).flat
os.makedirs(out_dir, exist_ok=True)
sift = cv2.SIFT_create(nfeatures=40000, contrastThreshold=0.02)
kp, de = sift.detectAndCompute(cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY), None)

for f in sorted(glob.glob(os.path.join(src, "*-bw.png"))):
    name = os.path.basename(f)[:-len("-bw.png")]
    bw = cv2.imread(f, cv2.IMREAD_UNCHANGED)
    h, w = bw.shape[:2]
    alpha = bw[:, :, 3] if bw.shape[2] == 4 else np.full((h, w), 255, np.uint8)
    a = alpha[:, :, None] / 255.0
    gray = cv2.cvtColor((bw[:, :, :3] * a + 255 * (1 - a)).astype(np.uint8), cv2.COLOR_BGR2GRAY)
    best, H = 0, None                                   # H maps cut-out -> photo
    for s in (0.6, 1.0, 1.6):
        k2, d2 = sift.detectAndCompute(cv2.resize(gray, None, fx=s, fy=s), None)
        if d2 is None or len(k2) < 8:
            continue
        m = [p[0] for p in cv2.BFMatcher().knnMatch(d2, de, k=2) if len(p) == 2 and p[0].distance < 0.8 * p[1].distance]
        if len(m) < 8:
            continue
        a_pts = np.float32([k2[x.queryIdx].pt for x in m]) / s
        b_pts = np.float32([kp[x.trainIdx].pt for x in m])
        found, mask = cv2.findHomography(a_pts, b_pts, cv2.RANSAC, 6)
        if found is not None and mask.sum() > best:
            best, H = int(mask.sum()), found
    if H is None:
        print(f"{name}: NOT FOUND in the photo")
        continue
    col = cv2.warpPerspective(flat, np.linalg.inv(H), (w, h), flags=cv2.INTER_CUBIC, borderValue=(255, 255, 255))
    # keep only the child's colours (not the printed black lines), then lay the clean lines on top
    hsv = cv2.cvtColor(col, cv2.COLOR_BGR2HSV)
    dark = ((hsv[:, :, 2] < 110) & (hsv[:, :, 1] < 140)).astype(np.uint8)
    col = cv2.inpaint(col, cv2.dilate(dark, np.ones((3, 3), np.uint8)), 4, cv2.INPAINT_TELEA)
    col[cv2.cvtColor(col, cv2.COLOR_BGR2HSV)[:, :, 1] < 35] = 255
    out = (col.astype(np.float32) * bw[:, :, :3].astype(np.float32) / 255).astype(np.uint8)
    # keep the white sticker edge of the cut-out clean
    inside = cv2.distanceTransform(np.pad((alpha > 127).astype(np.uint8), 1), cv2.DIST_L2, 5)[1:-1, 1:-1]
    out[inside < max(9, w // 40)] = 255
    cv2.imwrite(os.path.join(out_dir, name + "-color.png"), np.dstack([out, alpha]))
    print(f"{name}: {best} matching points")
