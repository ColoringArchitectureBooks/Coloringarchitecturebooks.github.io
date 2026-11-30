"""Rough offline picture of a coloured page: python3 preview.py <page dir> <textures-color dir> <standees dir> <out.png> [view]
No three.js: a small software rasteriser using model.json, the same camera as the page."""
import sys, json, cv2, numpy as np
page, tcol, stdir, out = sys.argv[1:5]; view = sys.argv[5] if len(sys.argv) > 5 else "start"
m = json.load(open(page + "/model.json")); C = json.load(open(page + "/colors.json"))
W, H, SS = 1600, 900, 2; w, h = W * SS, H * SS
fov = 40; asp = W / H
dirs = {"start": ([-.28,.14,1],[1.5,4,4]), "front": ([0,.05,1],[0,4,4]), "aerial": ([-.35,.8,1],[1.5,2,4]),
        "back": ([.45,.3,-1],[0,4,0]), "left": ([-1,.25,.35],[0,4,0])}
d, tgt = map(np.array, dirs[view]); tv = np.tan(np.radians(fov)/2); th = tv*asp
dist = max(25/th, 10/tv) if view in ("start","front") else 55
eye = tgt + d/np.linalg.norm(d)*dist
f = (tgt-eye)/np.linalg.norm(tgt-eye); r = np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u = np.cross(r,f)
y = np.linspace(0,1,h)[:,None,None]
img = (np.array([255,233,207])*(1-np.clip(y/.7,0,1)) + np.array([236,248,255])*np.clip(y/.7,0,1)) * np.ones((h,w,3))
zb = np.full((h,w), np.inf)
def sample(t, uv, tile):
    th_, tw = t.shape[:2]
    uv = uv % 1 if tile else np.clip(uv, 0, 1)
    x = np.clip((uv[:,0]*tw).astype(int), 0, tw-1); y = np.clip(((1-uv[:,1])*th_).astype(int), 0, th_-1)
    return t[y, x]
def tri(P, UV, shader):
    c = (P-eye) @ np.stack([r,u,f],1); poly=[]; att=np.hstack([c, P, UV])
    for i in range(3):                                   # clip against the near plane
        a, b = att[i], att[(i+1)%3]
        if a[2] > .5: poly.append(a)
        if (a[2] > .5) != (b[2] > .5): poly.append(a + (b-a)*(.5-a[2])/(b[2]-a[2]))
    for k in range(1, len(poly)-1):
        V = np.array([poly[0], poly[k], poly[k+1]]); z = V[:,2]
        s = np.stack([(V[:,0]/z/th+1)/2*w, (1-V[:,1]/z/tv)/2*h],1)
        x0,y0 = np.maximum(np.floor(s.min(0)).astype(int),0); x1,y1 = np.minimum(np.ceil(s.max(0)).astype(int),[w,h])
        if x1<=x0 or y1<=y0: continue
        gx,gy = np.meshgrid(np.arange(x0,x1)+.5, np.arange(y0,y1)+.5)
        A = (s[1,0]-s[0,0])*(s[2,1]-s[0,1])-(s[2,0]-s[0,0])*(s[1,1]-s[0,1])
        if abs(A)<1e-9: continue
        l1 = ((gx-s[0,0])*(s[2,1]-s[0,1])-(s[2,0]-s[0,0])*(gy-s[0,1]))/A
        l2 = ((s[1,0]-s[0,0])*(gy-s[0,1])-(gx-s[0,0])*(s[1,1]-s[0,1]))/A
        l0 = 1-l1-l2; ins = (l0>=-1e-6)&(l1>=-1e-6)&(l2>=-1e-6)
        if not ins.any(): continue
        L = np.stack([l0[ins],l1[ins],l2[ins]],1)/z; iz = L.sum(1); depth = 1/iz; L /= iz[:,None]
        px = gx[ins].astype(int); py = gy[ins].astype(int); near = depth < zb[py,px]-1e-4
        if not near.any(): continue
        at = L[near] @ V; px,py = px[near],py[near]
        col, alpha = shader(at[:,3:6], at[:,6:8])
        keep = alpha > .01; px,py,a = px[keep],py[keep],alpha[keep][:,None]
        img[py,px] = img[py,px]*(1-a) + col[keep]*a
        solid = alpha[keep] > .5; zb[py[solid],px[solid]] = depth[near][keep][solid]
def read(p, flags=cv2.IMREAD_COLOR):
    t = cv2.imread(p, flags); assert t is not None, p; return t
def swatch(key): return read(f"{page}/swatches/{C['swatches'][key]['file']}") if key in C["swatches"] else None
gs = swatch("ground")
ang = np.linspace(0,2*np.pi,65)
for i in range(64):                                      # ground disc, fading into the sky
    P = np.array([[0,-.02,0],[55*np.cos(ang[i]),-.02,55*np.sin(ang[i])],[55*np.cos(ang[i+1]),-.02,55*np.sin(ang[i+1])]])
    def sh(p, uv):
        rad = np.hypot(p[:,0],p[:,2])/55
        a = np.clip(1-(rad-.47)/.53, 0, 1)
        col = sample(gs, np.stack([(p[:,0]+55)/110*14, (55-p[:,2])/110*14],1), True) if gs is not None else np.full((len(p),3),255)
        return col.astype(float), a
    tri(P, np.zeros((3,2)), sh)
sun = np.array([-25,40,35.]); sun /= np.linalg.norm(sun)
for g in m["groups"]:
    P = np.array(g["pos"]).reshape(-1,3,3)
    U = np.array(g["uv"]).reshape(-1,3,2) if g["tex"] else np.zeros((len(P),3,2))
    t = read(f"{tcol}/{g['key']}.png") if g["tex"] else swatch(g["key"])
    for p, uv in zip(P, U):
        n = np.cross(p[1]-p[0], p[2]-p[0]); n /= np.linalg.norm(n)+1e-12
        k = 1.0 if abs(n@sun) > .5 else .93
        def sh(wp, q, g=g, t=t, n=n, k=k):
            if g["tex"]: col = sample(t, q, g["tile"])
            elif t is not None:
                an = np.abs(n); ax = (0,2) if an[1]>.6 else ((2,1) if an[0]>an[2] else (0,1))
                col = sample(t, wp[:,ax]/C['swatches'][g['key']].get('size', 3.2), True)
            else: col = np.full((len(wp),3),255)
            return col.astype(float)*k, np.ones(len(wp))
        tri(p, uv, sh)
E = np.array(m["edges"]).reshape(-1,2,3)
for a,b in E:                                            # black building edges, depth tested
    pts = a + (b-a)*np.linspace(0,1,1500)[:,None]; c = (pts-eye) @ np.stack([r,u,f],1)
    ok = c[:,2]>.5; c = c[ok]
    x = ((c[:,0]/c[:,2]/th+1)/2*w).astype(int); yy = ((1-c[:,1]/c[:,2]/tv)/2*h).astype(int)
    for dx in (0,1):
        for dy in (0,1):
            X,Y = x+dx, yy+dy; i = (X>=0)&(X<w)&(Y>=0)&(Y<h)
            X,Y,z = X[i],Y[i],c[:,2][i]; v = z < zb[Y,X]+.12
            img[Y[v],X[v]] = (28,23,21)
cx, cz = m["size"][0]/2, m["size"][1]/2
items = []
for st in C.get("standees",{}).values():
    for X,Y in st["at"]: items.append((np.array([X-cx, 0, -Y+cz]), st))
for pos, st in sorted(items, key=lambda it: -np.linalg.norm(it[0]-eye)):
    t = read(f"{stdir}/{st['color']}", cv2.IMREAD_UNCHANGED)
    yaw = np.arctan2(eye[0]-pos[0], eye[2]-pos[2]); ax = np.array([np.cos(yaw),0,-np.sin(yaw)])*st["width"]/2
    up = np.array([0,st["height"],0]); o = pos + [0,.02,0]
    Q = [o-ax, o+ax, o+ax+up, o-ax+up]; UVq = np.array([[0,0],[1,0],[1,1],[0,1]])
    def sh(wp, q, t=t):
        px = sample(t, q, False).astype(float); return px[:,:3], (px[:,3]>127).astype(float)
    for ids in ([0,1,2],[0,2,3]): tri(np.array([Q[i] for i in ids]), UVq[ids], sh)
cv2.imwrite(out, cv2.resize(np.clip(img,0,255).astype(np.uint8), (W,H), interpolation=cv2.INTER_AREA))
print(out)
