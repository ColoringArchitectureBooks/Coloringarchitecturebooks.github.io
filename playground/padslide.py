# v304 (Ahmed): a slope (bank) down from the slide pad's curved edge to the circle's floor, with two slides side by side in it (her photos)
import json, math, sys
from shapely.geometry import Polygon, Point, LineString, box, MultiPolygon
from shapely.ops import unary_union, nearest_points
from shapely import constrained_delaunay_triangles
LP='/home/user/coloringarchitecturebooks/playground/layout.json'
J=json.load(open(LP)); S=J['slidepad']
TOP=S['top']; FL=0.13
W=1.75          # bank width from the pad's wall (her sketch, ~100 px at ~57 px/m)
POS=float(sys.argv[1]) if len(sys.argv)>1 else 0.52   # where along the bank the slides sit (her two boxes)
BED,T,WH=0.60,0.10,0.25   # each slide's bed width, the side walls' thickness and height over the bed
RUN=1.45; OUT=0.50; ZO=FL+0.20   # the chute's run, the flat run-out, the run-out 20 cm over the floor
def zb(u):   # the bed's height u metres out from the pad's wall
  if u<=0: return TOP
  if u>=RUN: return ZO-0.02*min(1,(u-RUN)/OUT)
  s=u/RUN; return TOP-(TOP-ZO)*s*s*(3-2*s)
P=lambda o: Polygon(o['o'] if isinstance(o,dict) else o).buffer(0)
pad=unary_union([P(S['cres'])]+[P(c) for c in (J['curb_cres'] if isinstance(J['curb_cres'],list) else [J['curb_cres']])]).buffer(0)
grey=P(J['grey'][0])
band=grey.intersection(pad.buffer(W,join_style=1)).difference(pad)
band=max(getattr(band,'geoms',[band]),key=lambda g:g.area)
# the pad's edge along the bank
edge=pad.exterior.intersection(grey.buffer(0.02))
edge=max(getattr(edge,'geoms',[edge]),key=lambda g:g.length) if edge.geom_type!='LineString' else edge
from shapely.ops import linemerge
if edge.geom_type=='MultiLineString': edge=linemerge(edge)
print('bank',round(band.area,2),'edge',round(edge.length,2),edge.coords[0],edge.coords[-1])
# start the arc at the corner by the street fence (her top end)
c0=edge.coords[0]; 
if math.dist(c0,(-29.75,-17.26))>math.dist(edge.coords[-1],(-29.75,-17.26)): edge=LineString(list(edge.coords)[::-1])
AB=LineString([(-29.75,-17.26),(-24.25,-24.26)])   # the pad's straight side
if False: POS=max((k/200 for k in range(201)),key=lambda f:AB.distance(edge.interpolate(f*edge.length)))   # her two boxes sit at the bulge's tip, the point farthest from the straight side
print('POS',POS)
p0=edge.interpolate(POS*edge.length)
a=edge.interpolate(POS*edge.length-0.3); b=edge.interpolate(POS*edge.length+0.3)
tx,ty=b.x-a.x,b.y-a.y; L=math.hypot(tx,ty); tx,ty=tx/L,ty/L
nx,ny=-ty,tx
if pad.contains(Point(p0.x+nx*0.2,p0.y+ny*0.2)): nx,ny=-nx,-ny
print('slides at',round(p0.x,3),round(p0.y,3),'out',round(nx,3),round(ny,3))
# v305 (Ahmed: a plastic slide set on the bank, not a built structure): one moulded double embankment slide, like a 1 m catalogue one
# (KOMPAN embankment slide 1.0 m high: 2.25 m long, 1.04 m wide single; a 3 ft double embankment slide: 1.18 m wide), EN 1176-3:
# a start section ~35 cm nearly flat, the sliding part on average under 40 deg, a run-out 50 cm long ending about 20 cm over the floor
TW=1.18; t=0.03; LIP=0.15; DV=0.08   # overall width, shell thickness, side lips over the bed, the middle divider
ZS=TOP+0.06; S0=-0.05; SA=0.35; SB=1.75; SE=2.25; ZE=FL+0.08   # v307 (Ahmed: a small gap under it): bed: 6 cm over the pad at the start (shell clears the pad's edge), down to 20 cm over the floor
def at(l,u): return (p0.x+tx*l+nx*u, p0.y+ty*l+ny*u)
def bz0(x,y): d=pad.distance(Point(x,y)); return max(FL,TOP-(TOP-FL)*min(1,d/W))
GAP=0.05   # v307 (Ahmed): a small gap under the slide all along, ~5 cm over the bank and the floor
_ss=[S0+(SE-S0)*k/400 for k in range(401)]
_lo=[max(bz0(*at(o,s_)) for o in (-TW/2,-TW/4,0,TW/4,TW/2))+t+GAP for s_ in _ss]   # lowest the bed may sit here
_raw=[max(lo, ZE if s_>=SA else ZS-0.02*max(0,(s_-S0)/(SA-S0))) if s_>SA else ZS-0.02*max(0,(s_-S0)/(SA-S0)) for s_,lo in zip(_ss,_lo)]
# v309 (Ahmed: one slope, not broken): a short start, then ONE straight slope (~27 deg) down to a short flat run-out at the end,
# the two bends just rounded a little; it stays over the bank's gap line all along
S1=0.20; S2=1.85   # the slope runs from S1 (bed ZS-0.01) to S2 (bed ZE), flat after it to the end
_raw=[]
for s_ in _ss:
  if s_<=S1: _raw.append(ZS-0.01*max(0,(s_-S0)/(S1-S0)))
  elif s_<S2: _raw.append(ZS-0.01+(ZE-(ZS-0.01))*(s_-S1)/(S2-S1))
  else: _raw.append(ZE)
assert all(r>=l-1e-9 for x,r,l in zip(_ss,_raw,_lo) if x>0.06)   # (the start sits 3 cm over the pad itself, as before)
_z=_raw[:]
for _ in range(120):   # round the two bends a little (~7 cm), never below the gap line
  _z=[_z[0]]+[max(_lo[i],(_z[i-1]+2*_z[i]+_z[i+1])/4) if _ss[i]>S0+0.1 else _z[i] for i in range(1,len(_z)-1)]+[_z[-1]]
def zbed(s_):
  k=min(399,max(0,int((s_-S0)/(SE-S0)*400))); f=(s_-_ss[k])/(_ss[k+1]-_ss[k]); return _z[k]+(_z[k+1]-_z[k])*f
a_,b_,c_,d_,e_,f_=-TW/2,-TW/2+t,-DV/2,DV/2,TW/2-t,TW/2
SEC=[(a_,LIP),(a_,-t),(f_,-t),(f_,LIP),(e_,LIP),(e_,0),(d_,0),(d_,LIP),(c_,LIP),(c_,0),(b_,0),(b_,LIP)]
V=[];F=[]
N=60; ss=[S0+(SE-S0)*k/N for k in range(N+1)]
for s_ in ss:
  for o,v in SEC: x,y=at(o,s_); V.append([round(x,5),round(y,5),round(zbed(s_)+v,5)])
m=len(SEC)
for i in range(N):
  for k in range(m):
    a1=i*m+k; b1=i*m+(k+1)%m; c1=a1+m; d1=b1+m; F.append([a1,b1,d1]); F.append([a1,d1,c1])
for base in (0,N*m):   # end caps, column by column
  for q in [(0,1,11,None),(1,2,3,4)]: pass
  cols=[(1,10,11,0),(10,9,6,5),(9,8,7,6)]   # outer-left wall, the beds and the divider handled below
  P=lambda k: base+k
  # left wall column (a..b): 1(a,-t) -> b(-t) is not a vertex; use the outline's own vertices: 0,1 ... close as fan of convex pieces
  for quad_ in [(0,1,10,11),(1,2,5,10),(9,8,7,6),(2,3,4,5)]:
    A,B,C,D=[P(k) for k in quad_]; F.append([A,B,C]); F.append([A,C,D])
# legs: 5 cm posts at both sides, from the bank up to the shell's underside (two pairs)
for sl_ in (0.85,SE-0.10):   # v308 (Ahmed): the lower pair under the run-out's end
  for o in (a_+0.05,f_-0.05):
    cx,cy=at(o,sl_); h=0.025
    cs=[(cx+tx*dx_+nx*dy_, cy+ty*dx_+ny*dy_) for dx_,dy_ in ((-h,-h),(h,-h),(h,h),(-h,h))]
    zt=zbed(sl_)-t; zb_=min(bz0(*c) for c in cs)
    n0=len(V)
    for (x,y) in cs: V.append([round(x,5),round(y,5),round(zb_,5)])
    for (x,y) in cs: V.append([round(x,5),round(y,5),round(zt,5)])
    for k in range(4): F.append([n0+k,n0+(k+1)%4,n0+4+(k+1)%4]); F.append([n0+k,n0+4+(k+1)%4,n0+4+k])
print('slide: start bed',round(zbed(0),3),'max slope deg',round(max(math.degrees(math.atan((zbed(s_)-zbed(s_+0.01))/0.01)) for s_ in ss[:-1]),1),'avg',round(math.degrees(math.atan((zbed(SA)-zbed(SB))/(SB-SA))),1))
print('clearance over bank min',round(min(zbed(s_)-t-max(bz0(*at(o,s_)) for o in (a_,0,f_)) for s_ in ss if s_>0.02),3))
# the bank, with the slides' footprint cut out
bank=band
bank=MultiPolygon([g for g in getattr(bank,'geoms',[bank]) if g.area>0.01]) if bank.geom_type!='Polygon' else bank
def dens(ring,st=0.08):
  c=list(ring.coords); out=[]
  for p,q in zip(c,c[1:]):
    n=max(1,math.ceil(math.dist(p,q)/st))
    for j in range(n): out.append((p[0]+(q[0]-p[0])*j/n,p[1]+(q[1]-p[1])*j/n))
  return out
def bz(x,y): d=pad.distance(Point(x,y)); return max(FL,TOP-(TOP-FL)*min(1,d/W))
BV=[];BF=[];bix={}
def bvid(x,y):
  k=(round(x,5),round(y,5))
  if k not in bix: bix[k]=len(BV); BV.append([k[0],k[1],round(bz(x,y),5)])
  return bix[k]
for g in getattr(bank,'geoms',[bank]):
  g2=Polygon(dens(g.exterior),[dens(h) for h in g.interiors]).buffer(0)
  for t in constrained_delaunay_triangles(g2).geoms:
    c=list(t.exterior.coords)[:3]; BF.append([bvid(*p) for p in c])
# the bank's open ends (where it stops against other curbs): side faces down to the floor
skirt=[]
for g in getattr(bank,'geoms',[bank]):
  c=dens(g.exterior)+[dens(g.exterior)[0]]
  for p,q in zip(c,c[1:]):
    m=Point((p[0]+q[0])/2,(p[1]+q[1])/2)
    if pad.distance(m)<0.02: continue
    if bz(*p)>FL+0.005 or bz(*q)>FL+0.005: skirt.append([p[0],p[1],bz(*p),q[0],q[1],bz(*q)])
print('slide mesh',len(V),len(F),'bank',len(BV),len(BF),'skirt',len(skirt))
gate={'top':[round(p0.x+nx*S0,4),round(p0.y+ny*S0,4)],'u':[round(nx,6),round(ny,6)],'hw':TW/2,'zs':round(ZS,4),'pt':TOP}
J['padslope']={'gate':gate,'v':V,'f':F,'bv':BV,'bf':BF,'skirt':skirt,'toe':[[round(x,4),round(y,4)] for x,y in []]}
json.dump(J,open(LP,'w'),separators=(',',':'))
