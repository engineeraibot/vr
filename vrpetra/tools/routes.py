"""Walks and rides from Petra: finds each route of data/routes.json on the paths of OpenStreetMap (from Overture Maps), between
the places it has to pass, measures its length and climb (terrain: IGN) and writes the line back into the file.

    python3 -B tools/routes.py
"""
import collections
import heapq
import json
import math
import os

import numpy as np
import pyarrow.fs as pafs
import pyarrow.parquet as pq
import shapely.wkb
from shapely.geometry import LineString

import fetch_data
from around import terrain

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache', 'routes')
FILE = os.path.join(HERE, '..', 'data', 'routes.json')
with open(FILE) as f:
    DATA = json.load(f)
if not os.path.exists(os.path.join(CACHE, 'segment.parquet')):
    os.makedirs(CACHE, exist_ok=True)
    fetch_data.CACHE = CACHE
    fetch_data.W, fetch_data.S, fetch_data.E, fetch_data.N = 3.02, 39.555, 3.23, 39.71
    fs = fetch_data.filesystem()
    release = sorted(i.path for i in fs.get_file_info(pafs.FileSelector(fetch_data.BUCKET)) if i.type == pafs.FileType.Directory)[-1]
    fetch_data.fetch_layer(fs, release, 'transportation/segment')

LAT,LON=39.6143884,3.1121998
KX=111320*math.cos(math.radians(LAT))*1.0025; KY=111030
def xy(lon,lat): return ((lon-LON)*KX,-(lat-LAT)*KY)
rows=pq.read_table(os.path.join(CACHE, 'segment.parquet'),columns=['id','names','class','subtype','connectors','geometry','routes','road_surface','access_restrictions','subclass']).to_pylist()
segs=[]
for r in rows:
    if r['subtype']!='road': continue
    g=[xy(*p[:2]) for p in shapely.wkb.loads(bytes(r['geometry'])).coords]
    segs.append(dict(id=r['id'],name=(r['names'] or {}).get('primary') or '',cls=r['class'],ref=[x.get('ref') for x in r['routes'] or []],surf=[s['value'] for s in r['road_surface'] or []],acc=r['access_restrictions'],con=[(c['connector_id'],c['at']) for c in r['connectors']],pts=g))
G=collections.defaultdict(list);P={}
MAIN={'motorway':9,'trunk':9,'primary':6,'secondary':4,'tertiary':1.6,'track':1,'path':1,'footway':1,'steps':1}
for s in segs:
    pts=s['pts'];acc=[0]
    for a,b in zip(pts,pts[1:]): acc.append(acc[-1]+math.dist(a,b))
    L=acc[-1]
    def cut(u,v):
        out=[]
        def at(d):
            for i in range(len(pts)-1):
                if acc[i+1]>=d-1e-6:
                    k=(d-acc[i])/((acc[i+1]-acc[i]) or 1);return tuple(pts[i][j]+(pts[i+1][j]-pts[i][j])*k for j in(0,1))
            return pts[-1]
        return [at(u)]+[p for p,a in zip(pts,acc) if u+.01<a<v-.01]+[at(v)]
    C=sorted(s['con'],key=lambda c:c[1])
    for (i,a),(j,b) in zip(C,C[1:]):
        c=cut(a*L,b*L);P[i]=c[0];P[j]=c[-1];l=(b-a)*L
        G[i].append((j,l,c,s));G[j].append((i,l,c[::-1],s))
def near(x,z,name=None):
    if name:
        ids={i for i in G for (_,_,_,s) in G[i] if name.lower() in s['name'].lower()}
        return min(ids,key=lambda i:math.dist(P[i],(x,z)))
    return min(G,key=lambda i:math.dist(P[i],(x,z)))
def path(a,b,main=1.0,avoid=()):
    D={a:0};prev={};Q=[(0,a)]
    while Q:
        d,i=heapq.heappop(Q)
        if i==b: break
        if d>D[i]: continue
        for e in G[i]:
            j,l,c,s=e;w=l*(MAIN.get(s['cls'],1) if main else 1)
            if any(x in s['name'] for x in avoid) : w*=20
            if d+w<D.get(j,1e18): D[j]=d+w;prev[j]=(i,e);heapq.heappush(Q,(D[j],j))
    out=[];i=b
    while i!=a: i,e=prev[i];out.append(e)
    return out[::-1]
def route(via,**k):
    n=[near(*v) for v in via];E=[]
    for a,b in zip(n,n[1:]):
        if a!=b: E+=path(a,b,**k)
    return E
def tell(E):
    out=[]
    for j,l,c,s in E:
        n=(s['name'] or '/'.join(filter(None,s['ref'])) or '-')+' ['+s['cls']+']'
        if out and out[-1][0]==n: out[-1][1]+=l
        else: out.append([n,l])
    print(round(sum(e[1] for e in E)),'m:',' > '.join(f'{n} {round(l)}' for n,l in out))
C=[(0,60)];ST=(-10,-170)
def rt(via,bike=False,**k):
    old=dict(MAIN)
    if bike: MAIN.update(track=5,path=12,footway=6,steps=99,primary=2,service=5)
    E=route(via,**k);MAIN.clear();MAIN.update(old);return E
R={
'bonany':[rt(C+[(-1819,1833,'vell de Bonany'),(-2130,2190)]),rt([(-2130,2190),(-1200,1450,'Camí de Bonany')]+C,bike=True)],
'valleta':[rt([ST,(39,213,'Califòrnia'),(249,237,'Son Fogó'),(434,97,"d'en Botelles"),(1478,878,'Son Dalmau'),(2233,536,'Sa Coma'),(3190,-20),(3660,360),(3720,770),(3330,1041),(2847,2149)]),rt([(2847,2149),(2270,1335),(1478,878,'Son Dalmau'),(434,97,"d'en Botelles"),ST])],
'ariany':[rt(C+[(76,-1294,'Son Reixac'),(40,-4030)]),rt([(40,-4030),(-246,-2260,'camí de Petra')]+C)],
'maria':[rt([ST,(-590,-1870),(-3142,-5786)],bike=True),rt([(-3142,-5786),(-1370,-4940),(-597,-4107,'camí de Maria'),(40,-4030)],bike=True),rt([(40,-4030),(76,-1294,'Son Reixac'),ST],bike=True)],
}
MAIN['primary']=2
from around import terrain
z=terrain(25,5000)
O={}
for k,legs in R.items():
    pts=[]
    for E in legs:
        for e in E:
            c=e[2]; pts+= c if not pts else c[1:] if math.dist(pts[-1],c[0])<1 else c
    L=LineString(pts)
    n=int(L.length//25);P=[L.interpolate(i*25) for i in range(n+1)]
    h=np.atleast_1d(z(np.array([p.x for p in P]),np.array([-p.y for p in P])));s=np.convolve(np.pad(h,3,mode='edge'),np.ones(7)/7,'valid')
    up=0;last=s[0]
    for v in s:
        if v>last+3: up+=v-last;last=v
        elif v<last-3: last=v
    s1=L.simplify(3)
    O[k]=dict(km=round(L.length/1000,1),up=round(up),lo=round(h.min()),hi=round(h.max()),line=[[round(a),round(b)] for a,b in s1.coords])
    print(k,O[k]['km'],O[k]['up'],O[k]['lo'],O[k]['hi'],len(O[k]['line']),[round(sum(e[1] for e in E)) for E in legs],L.bounds)
for r in DATA['routes']:
    r.update(O[r['id']])
S = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
with open(FILE, 'w') as f:
    f.write('{"photo":' + S(DATA['photo']) + ',\n"routes":[\n' + ',\n'.join(S(r) for r in DATA['routes']) + '\n]}\n')
