"""Turn the downloaded map data into data/petra.json and data/ground.png.

    pip install pyarrow requests shapely pyproj numpy pillow scipy
    python fetch_data.py && python fetch_official.py && python build_data.py

Coordinates in the output are centimetres east / north of the Junipero Serra monument.
CORE is the part of the map (west, south, east, north, in metres) whose houses get doors and windows: now all of it.
"""
import json
import math
import os

import numpy as np
import pyarrow.parquet as pq
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy.ndimage import distance_transform_edt
from shapely import STRtree, contains_xy, linestrings, points, prepare, wkb
from shapely import transform as shp_transform
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, polygonize, substring, unary_union

import aerial
from official import Official, Properties, assign, edges, is_flat, read_lidar

LAT0, LON0 = 39.6143884, 3.1121998
CORE = (-640, -640, 640, 640)     # houses here get windows, doors, eaves...
HALF = 640                        # the whole model is 2 * HALF metres wide
CELL = 5                          # terrain grid step
MASK = 2048                       # ground.png size
ROAD_HALF = {'primary': 4.0, 'secondary': 4.0, 'tertiary': 3.8, 'track': 1.8, 'path': 1.0, 'footway': 1.2, 'steps': 1.2,
             'service': 2.4}
CONVENT_DOOR = Point(-59, -312)
SKIP_ROADS = {'standard_gauge'}

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'cache')
OUT = os.path.join(HERE, '..', 'data')
PROJ = f'+proj=tmerc +lat_0={LAT0} +lon_0={LON0} +ellps=GRS80'
to_xy = Transformer.from_crs(4326, PROJ, always_xy=True)
to_ll = Transformer.from_crs(PROJ, 4326, always_xy=True)
AREA = box(-HALF, -HALF, HALF, HALF)


def layer(name):
    for row in pq.read_table(os.path.join(CACHE, name + '.parquet')).to_pylist():
        g = wkb.loads(row['geometry'])
        yield row, shp_transform(g, lambda c: np.column_stack(to_xy.transform(c[:, 0], c[:, 1])))


def polygons(g):
    if g.is_empty:
        return []
    if g.geom_type == 'Polygon':
        return [g]
    return [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']


def lines(g):
    if g.is_empty:
        return []
    if g.geom_type in ('LineString', 'LinearRing'):
        return [LineString(g.coords)]
    return [x for p in getattr(g, 'geoms', []) for x in lines(p)]


def cm(points):
    return [round(v * 100) for p in points for v in p[:2]]


# ---------------------------------------------------------------- buildings
def load_buildings():
    rows = []
    for row, g in layer('building'):
        source = row['sources'][0]['dataset']
        for p in polygons(g):
            if AREA.contains(p) and p.area > 6:
                rows.append((source != 'OpenStreetMap', -p.area, p.buffer(0), row))
    rows.sort(key=lambda r: (r[0], r[1]))
    kept = []
    for other, _, p, row in rows:
        if p.geom_type != 'Polygon':
            continue
        if other:       # other sources only fill what OpenStreetMap has not mapped
            clash = sum(p.intersection(q).area for q, _ in kept if p.intersects(q))
            if clash > 0.15 * p.area:
                continue
        p = p.simplify(0.12)
        kept.append((Polygon(p.exterior.coords, [h.coords for h in p.interiors if Polygon(h).area > 4]), row))
    return kept


# ---------------------------------------------------------------- streets
def load_streets():
    roads = []
    for row, g in layer('segment'):
        if row['subtype'] != 'road' or row['class'] in SKIP_ROADS:
            continue
        g = g.intersection(AREA)
        for ln in lines(g):
            roads.append((ln, row['class'], row['names']['primary'] if row['names'] else None))
    return roads


def standing(walls):
    """The parts of the garden walls that the laser survey met, and their height in dm. The survey map also draws kerbs,
    steps and plot borders as walls; where nothing stands there, there is no wall."""
    with Image.open(os.path.join(HERE, 'lidar-low.png')) as im:
        low = np.asarray(im) / 50.0 - 0.02
    n, out, heights = len(low), [], []
    for w in walls:
        ln = LineString(np.reshape(w, (-1, 2)) / 100)
        k = max(2, round(ln.length / 0.5))
        at = [(i + 0.5) / k * ln.length for i in range(k)]
        xy = np.array([ln.interpolate(t).coords[0] for t in at])
        i, j = ((HALF - xy[:, 1]) * 2).astype(int).clip(1, n - 2), ((xy[:, 0] + HALF) * 2).astype(int).clip(1, n - 2)
        h = np.max([low[i, j], low[i - 1, j], low[i + 1, j], low[i, j - 1], low[i, j + 1]], 0)
        h[(h < 0) | (h > 2.6)] = np.nan                    # not measured, or under a tree or an eave
        up = np.where(np.isnan(h), np.nan, h > 0.35)
        share = np.full(k, np.nan)
        for m in range(k):                                 # judged over four and a half metres
            u = up[max(0, m - 4):m + 5]
            if (~np.isnan(u)).sum() > 1:
                share[m] = np.nanmean(u)
        judged = np.flatnonzero(~np.isnan(share))
        # where trees hide the wall it goes on as it does beside them; without any measurement it stays as drawn
        keep = [not len(judged) or share[judged[abs(judged - m).argmin()]] > 0.35 for m in range(k)]
        m = 0
        while m < k:
            e = m
            while e + 1 < k and keep[e + 1] == keep[m]:
                e += 1
            if e + 1 - m < min(k, 7):                      # a short stump is a car or a bin beside the line
                keep[m] = False
            if keep[m]:
                part = substring(ln, m / k * ln.length, (e + 1) / k * ln.length)
                if part.length > 0.8:
                    q = h[m:e + 1][up[m:e + 1] == 1]
                    out.append(cm(part.coords))
                    heights.append(round(10 * float(np.median(q))) if len(q) > 2 else 0)      # 0: not known
            m = e + 1
    print(len(walls), 'garden walls drawn,', round(sum(LineString(np.reshape(w, (-1, 2)) / 100).length for w in walls)), 'm;',
          len(out), 'parts stand,', round(sum(LineString(np.reshape(w, (-1, 2)) / 100).length for w in out)), 'm')
    return out, heights


def bow(pts, flags):
    """The survey cuts the round corner of Es Casino into three straight walls; this draws the curve they stand for."""
    pts, n = [np.array(p[:2]) for p in pts], len(pts)
    short = [flags[i] == 's' and np.hypot(*(pts[(i + 1) % n] - pts[i])) < 1.6 for i in range(n)]
    if sum(short) != 3:
        return pts, flags
    first = next(i for i in range(n) if short[i] and not short[i - 1])
    a, b = pts[first], pts[(first + 3) % n]
    into, out = a - pts[first - 1], pts[(first + 4) % n] - b
    into, out = into / np.hypot(*into), out / np.hypot(*out)
    turn = np.arccos(np.clip(into @ out, -1, 1))
    reach = 4 / 3 * np.tan(turn / 4) * np.hypot(*(b - a)) / (2 * np.sin(turn / 2))
    p, q = a + into * reach, b - out * reach
    curve = [(1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * q + t ** 3 * b for t in np.arange(10) / 10]
    rest = [(first + 3 + i) % n for i in range(n - 3)]
    return [*curve, *(pts[i] for i in rest)], 's' * 10 + ''.join(flags[i] for i in rest)


def level(height, track):
    """Lowers the 5 m grid where its slopes would stick out through the bed of the railway."""
    line, grid = np.array(track), height.copy()
    n = grid.shape[0]
    way = np.gradient(line[:, :2], axis=0)
    way /= np.hypot(*way.T)[:, None]
    spots = []
    for k in np.arange(0, len(line) - 1, 0.125):
        i = int(k)
        p, w = line[i] + (line[i + 1] - line[i]) * (k - i), way[i]
        # the station, 480 to 690 m from the start, has a second track to the north
        for o in np.arange(-2, 7 if 60 <= k <= 86 else 2.1, 0.5):
            spots.append((p[0] - w[1] * o, p[1] + w[0] * o, p[2] - 0.06))
    for _ in range(12):
        for x, y, z in spots:
            fx, fy = (x + HALF) / CELL, (y + HALF) / CELL
            i, j = int(fx), int(fy)
            if not (0 <= i < n - 1 and 0 <= j < n - 1):
                continue
            u, v = fx - i, fy - j
            at = [((j, i), 1 - u - v), ((j, i + 1), u), ((j + 1, i), v)] if u + v <= 1 else [((j + 1, i + 1), u + v - 1), ((j + 1, i), 1 - u), ((j, i + 1), 1 - v)]
            over = sum(grid[q] * w for q, w in at) - z
            if over > 0:
                for q, w in at:
                    grid[q] -= over * w / sum(w * w for _, w in at)
    return grid


def main():
    os.makedirs(OUT, exist_ok=True)
    core = box(*CORE)
    houses = load_buildings()
    polys = [p for p, _ in houses]
    tree = STRtree(polys)
    roads = load_streets()

    # ------------------------------------------------ measured building volumes, grouped by house
    official = Official(CACHE, PROJ, HALF)
    zero = official.height(0, 0)[0]
    special = {i: k for i, (p, r) in enumerate(houses) for name, k in (('de Sant Pere', 'church'), ('Sant Bernadí', 'convent'))
               if r['names'] and name in r['names']['primary']}
    vols = official.volumes()
    lidar = read_lidar()
    gone = set(lidar['gone'])
    owner = assign(vols, polys)
    cover = {}
    for v, o in zip(vols, owner):
        if o is not None:
            cover[o] = cover.get(o, 0) + v['poly'].intersection(polys[o]).area
    newer = {o for o, a in cover.items() if a < 0.25 * polys[o].area} | set(special)     # rebuilt since 2004, or hand-made
    keep = [i for i, o in enumerate(owner) if o not in newer]
    vols, owner = [vols[i] for i in keep], [owner[i] for i in keep]
    measured = set(o for o in owner if o is not None)
    # Houses that only the newer map knows keep their outline and an estimated height.
    for i, p in enumerate(polys):
        if i not in measured:
            solid = Polygon(p.exterior)
            if i in special or sum(solid.intersection(v['poly']).area for v in vols if v['poly'].intersects(solid)) < 0.4 * solid.area:
                key = houses[i][1]['id'][:13]
                if key in gone and i not in special:
                    continue
                c = p.representative_point()
                v = {'poly': solid if i in special else p, 'top': official.height(c.x, c.y)[0] + (16 if i in special else 6.4), 'flat': False,
                     'outline': True, 'id': i}
                roof = lidar['roofs'].get(key)
                if roof and i not in special and official.roof_top(p, roof)[1] > 1.7:
                    v.update(roof=roof, top=official.roof_top(p, roof)[0], flat=is_flat(roof, False), colour=official.colour(p)[0], floors=0, shed=False)
                vols.append(v)
                owner.append(i)
    # Houses built since the survey: traced from the aerial photo of 2024, or seen by the LiDAR
    with open(os.path.join(HERE, 'added.json')) as f:
        for a in json.load(f):
            p = Polygon(a['at'])
            p = max(polygons(p.difference(unary_union([v['poly'].buffer(0.05) for v in vols if v['poly'].intersects(p)]))), key=lambda q: q.area).simplify(0.1)
            c = p.representative_point()
            roof = lidar['roofs'].get(str(a['id']))
            vols.append({'poly': p, 'top': official.roof_top(p, roof)[0] if roof else official.height(c.x, c.y)[0] + a['tall'], 'flat': is_flat(roof, a['flat']),
                         'colour': official.colour(p)[0], 'floors': round(a['tall'] / 3), 'shed': False, 'id': a['id'], 'roof': roof})
            owner.append(None)
    solid = unary_union([v['poly'].buffer(0.05) for v in vols])
    for n, a in enumerate(lidar['added']):
        for p in polygons(Polygon(a['at']).buffer(0).difference(solid)):
            p = Polygon(p.exterior)
            top, tall = official.roof_top(p, a['roof'])
            if p.area > 10 and tall > 1.9:
                vols.append({'poly': p, 'top': top, 'flat': is_flat(a['roof'], False), 'colour': official.colour(p)[0], 'floors': 0,
                             'shed': p.area < 40 and tall < 4, 'id': 910000 + n, 'roof': a['roof']})
                owner.append(None)
    built = unary_union([v['poly'].buffer(0.02) for v in vols])

    plazas = []
    walls_osm = []
    fields = []
    for row, g in layer('land_use'):
        if row['class'] == 'pedestrian':
            plazas += polygons(g)
        if row['class'] in ('farmland', 'orchard', 'grass'):
            fields += polygons(g.intersection(AREA))

    church_i = next(i for i, k in special.items() if k == 'church')
    church = polys[church_i]
    # The block of streets around the church is its paved churchyard.
    main_roads = unary_union([ln for ln, c, _ in roads if c not in ('footway', 'steps', 'path')] +
                             [ln for ln, c, n in roads if n and "Caparrot" in n])
    yard = next((f for f in polygonize(main_roads) if f.contains(church.centroid)), None)
    churchyard = yard.difference(built) if yard is not None else church.buffer(10).difference(built)
    churchyard = max(polygons(churchyard.intersection(church.buffer(22))), key=lambda p: p.area)

    carriage = unary_union([ln.buffer(ROAD_HALF.get(c, 3.6), cap_style='flat' if c == 'footway' else 'round') for ln, c, _ in roads])
    # Fill the slivers between the road and the house fronts, then cut the houses out.
    # Car parks, street trees and hedges read off the aerial photo by hand
    with open(os.path.join(HERE, 'streets.json')) as f:
        seen = json.load(f)
    blocks = unary_union(official.polygons_of('Illa', 'Voravia')).buffer(0.3).buffer(-0.3).intersection(AREA)
    not_street = [Point(p) for p in seen['not_street']]
    bays = [p for p in official.roadway(blocks, unary_union([carriage] + plazas), built) if not any(p.contains(q) for q in not_street)]
    parks = [Polygon(p) for p in seen['car_parks']]
    public = unary_union([carriage] + plazas + bays + parks)
    near = public.buffer(3)
    closed = unary_union([public, built.intersection(near.buffer(6))]).buffer(1.6, join_style='mitre').buffer(-1.6, join_style='mitre')
    street = unary_union([public, closed.intersection(near)]).difference(built).buffer(-0.05).buffer(0.05)
    street = unary_union([p for p in polygons(street) if p.area > 12])

    # ------------------------------------------------ one record per house, with its volumes
    out = []
    probe = street.buffer(0.3)
    prepare(probe)
    vtree = STRtree([v['poly'] for v in vols])
    plots = list(official.plots())
    ptree = STRtree([p for p, _ in plots])
    with open(os.path.join(HERE, 'plots.json')) as f:
        properties = Properties([p for p, _ in plots] + [Polygon(p).buffer(0) for p in json.load(f).values()], seen['one_house'])
    by_house = {}
    for i, o in enumerate(owner):
        by_house.setdefault(f'v{vols[i]["id"]}' if o is None else o, []).append(i)
    fronts = []
    for o, members in by_house.items():
        shape = unary_union([vols[i]['poly'].buffer(0.05) for i in members]).buffer(-0.05)
        whole = polys[o] if isinstance(o, int) else shape
        row = houses[o][1] if isinstance(o, int) else {'id': o, 'names': None, 'num_floors': None}
        h = {'id': row['id'][:13]}
        if row['names']:
            h['n'] = row['names']['primary']
        if core.contains(whole.centroid):
            h['c'] = 1
        c = whole.representative_point()
        year = next((y for j in ptree.query(c) if plots[j][0].contains(c) for y in [plots[j][1]]), None)
        if year:
            h['y'] = int(year)
        if o in special:
            h['k'] = special[o]
        elif 'Escoles Velles' in h.get('n', ''):
            h['k'] = 'offices'                             # modelled by hand too, see src/offices.js
        elif h['id'] == 'c1199984-4cec':                   # the old town hall; its name stands on the house across the street
            h['k'], h['n'] = 'townhall', 'Casa de la Vila'
        elif h.get('n') == 'Casa de la Vila':
            del h['n']
        elif h.get('n') == 'antiga Estació' or h['id'] == 'v583463':
            h['k'] = 'station'                             # and its little outhouse, see src/landmarks.js
        elif h['id'] in ('e34c5199-62b7', 'v900012'):      # the primary school and the wing that the survey map leaves out
            h['k'], h['n'] = 'school', 'CEIP Juníper Serra'
        elif h['id'] == '7e3827a1-be1d':                   # the infant school across the street, see src/school.js
            h['k'], h['n'] = 'infants', 'CEIP Juníper Serra, infantil'
        elif h['id'] == 'v910146':                         # the shed with the oven behind the birthplace, see src/serra.js
            h['k'] = 'oven'
        elif h['id'] == 'v910143':                         # the porch in the garden of the museum, see src/serra.js
            h['k'], h['n'] = 'museum', 'Museu Juníper Serra'
        elif h['id'] == 'ee462566-dc14':                   # the map has the name on a house round the corner
            h['n'] = 'Casa natal del Fra Juníper Serra'
        elif h['id'] == '6daea93d-a136':
            del h['n']
        h['v'] = []
        for i in members:
            v = vols[i]
            pts, flags = edges(vols, i, vtree, probe, properties)
            if h['id'] == '3fab23c6-a7fe':
                pts, flags = bow(pts, flags)
            q = {'p': cm(pts), 'e': flags}
            if v['poly'].interiors:
                q['h'] = [cm(list(x.coords)[:-1]) for x in v['poly'].interiors]
            if v.get('outline'):
                if row['num_floors']:
                    q['f'] = int(row['num_floors'])
            if 'colour' in v:
                q['t'] = round((v['top'] - zero) * 100)
                q['q'] = '%02x%02x%02x' % tuple(int(x) for x in aerial.clear(v['colour']))
                if v['floors']:
                    q['f'] = v['floors']
                if v['flat']:
                    q['r'] = 1
                if v['shed']:
                    q['s'] = 1
                if v.get('roof') and len(v['roof']) == 6 and not v['poly'].interiors:      # ridge: height, a point, direction in degrees; fall on its two sides
                    z, x, y, a, before, after = v['roof']
                    q['o'] = [round((z - zero) * 100), round(x * 100), round(y * 100), round(a, 1), before, after]
            h['v'].append(q)
            if h.get('c') and o not in special and not v.get('shed'):
                for k, a in enumerate(pts):
                    b = pts[(k + 1) % len(pts)]
                    if flags[k] == 's' and math.dist(a, b) > 2:
                        fronts.append((LineString([a, b]), len(out)))
        out.append(h)

    # ------------------------------------------------ garden walls where a street meets an empty plot
    detail = box(CORE[0] - 60, CORE[1] - 60, CORE[2] + 60, CORE[3] + 60)
    border = unary_union([LineString(r.coords) for p in polygons(street) for r in [p.exterior, *p.interiors]])
    border = border.difference(built.buffer(0.3)).difference(churchyard.buffer(1.5)).intersection(detail)
    border = border.difference(CONVENT_DOOR.buffer(14))        # an open forecourt
    track = json.load(open(os.path.join(HERE, 'railway.json')))['track']
    railway = LineString([p[:2] for p in track])
    railway = unary_union([railway.buffer(3.3), railway.intersection(Point(-110, 410).buffer(105)).buffer(8)])         # its fences are in src/railway.js
    by_hand = unary_union([Point(*p[:2]).buffer(p[2]) for p in seen['no_walls']])        # these walls are in src/serra.js
    by_hand = unary_union([by_hand, *[Polygon(p) for p in seen['school_grounds']]])        # and these in src/schoolyard.js
    border = border.difference(by_hand)
    # real walls and fences first; the rest of the street edge is closed with a plain wall
    real = unary_union(official.walls()).intersection(AREA).difference(unary_union([railway, built.buffer(0.7), street.buffer(-1), churchyard.buffer(2), CONVENT_DOOR.buffer(14), by_hand]))
    border = border.difference(real.buffer(1.4))
    town = built.buffer(14).buffer(-6)
    walls = [cm(ln.simplify(0.2).coords) for ln in lines(linemerge([x for x in lines(real)])) if ln.length > 1.2]
    merged = linemerge(border) if border.geom_type != 'LineString' else border
    for ln in lines(merged.intersection(town)):
        ln = ln.simplify(0.15)
        if ln.length > 1.0:
            # carry each end on to the nearest house so that no gap is left
            pts = list(ln.coords)
            for end in (0, -1):
                q = Point(pts[end])
                near_i = vtree.nearest(q)
                if vols[near_i]['poly'].distance(q) < 0.8:
                    ext = vols[near_i]['poly'].exterior
                    c = ext.interpolate(ext.project(q))
                    pts.insert(0 if end == 0 else len(pts), (c.x, c.y))
            walls.append(cm(pts))
    walls, wall_heights = standing(walls)

    # ------------------------------------------------ street name plates and wall lanterns on the facades
    ftree = STRtree([f for f, _ in fronts])

    def on_facade(x, y, toward, limit=7.5):
        """Point on a facade beside (x, y) that runs along the direction `toward`."""
        best = None
        pt = Point(x, y)
        for j in ftree.query(pt.buffer(limit)):
            f, i = fronts[j]
            (ax, ay), (bx, by) = f.coords
            ux, uy = (bx - ax) / f.length, (by - ay) / f.length
            if abs(ux * toward[0] + uy * toward[1]) < 0.85:
                continue
            d = f.distance(pt)
            if d < limit and (best is None or d < best[0]):
                t = min(max(f.project(pt), 0.8), f.length - 0.8)
                best = (d, ax + ux * t, ay + uy * t, uy, -ux)
        return best and best[1:]

    signs, lamps = [], []
    for ln, c, name in roads:
        if not ln.intersects(core) or ln.length < 6:
            continue
        for back in (False, True):
            for d in ([7] if not back else [ln.length - 7]):
                d = min(max(d, 2), ln.length - 2)
                a, b = ln.interpolate(max(d - 1, 0)), ln.interpolate(min(d + 1, ln.length))
                m = math.dist((a.x, a.y), (b.x, b.y)) or 1
                hit = on_facade((a.x + b.x) / 2, (a.y + b.y) / 2, ((b.x - a.x) / m, (b.y - a.y) / m))
                if hit and name and all(s[4] != name or math.dist(s[:2], hit[:2]) > 45 for s in signs):
                    signs.append([*hit, name])
    # Street lamps where the survey has them: posts, also those close to a wall, and lanterns on the facades. What the
    # photos show differently is in streets.json.
    posts, beside = [], lambda pt, kind: any(math.dist((pt.x, pt.y), p) < 0.5 for p in seen[kind])
    for x, y, _ in official.points('FAROLA'):
        pt = Point(x, y)
        if max(abs(x), abs(y)) > HALF - 5 or beside(pt, 'no_lamps'):
            continue
        f = fronts[ftree.nearest(pt)][0]
        d = f.distance(pt)
        if d >= 0.6 and not built.contains(pt):
            posts.append((x, y))
        elif d < 1.8:
            t = min(max(f.project(pt), 0.5), f.length - 0.5)
            q = f.interpolate(t)
            (ax, ay), (bx, by) = f.coords
            nx, ny = (by - ay) / f.length, -(bx - ax) / f.length
            if beside(pt, 'lamp_posts'):
                posts.append((q.x + nx * 0.6, q.y + ny * 0.6))
            else:
                lamps.append((q.x, q.y, nx, ny))
    poles = [tuple(p) for p in seen['poles']]

    # ------------------------------------------------ trees, pools, benches
    trees = official.trees(built.buffer(-0.5))
    palms = [(x, y) for x, y, _ in official.points('PALMER') if max(abs(x), abs(y)) < HALF - 5 and any(math.dist((x, y), t[:2]) < t[2] + 1 for t in trees)]
    # most palms of the 2004 survey have since given way to round-headed trees
    palms = [p for p in palms if all(math.dist(p, q[:2]) > q[2] for q in seen['not_palms'])] + [tuple(p) for p in seen['palms']]
    lanes = street.buffer(-1.2)
    prepare(lanes)
    # In a street, a small green spot is as likely a car or a shadow
    cars = seen['not_trees']
    trees = [t for t in trees if not lanes.contains(Point(t[:2])) or any(p.contains(Point(t[:2])) for p in plazas)
             or t[2] > 1.6 and all(math.dist(t[:2], c) > 2 for c in cars)]
    lawns = unary_union([Polygon(p) for p in seen['green_floors']])
    trees = [t for t in trees if not lawns.contains(Point(t[:2]))]
    trees = [t for t in trees if all(math.dist(t[:2], a[:2]) > a[2] for a in seen['trees'])] + [tuple(a) for a in seen['trees']]
    trees = [t for t in trees if all(math.dist(t[:2], p) > 2 for p in palms)]
    # height of each tree, in dm, where the LiDAR saw its crown
    with Image.open(os.path.join(HERE, 'lidar-trees.png')) as im:
        green = np.asarray(im)
    crowns = []
    for x, y, r in trees:
        i, j, m = int((HALF - y) / 2), int((x + HALF) / 2), max(1, round(r / 4))
        crowns.append(int(green[max(i - m, 0):i + m + 1, max(j - m, 0):j + m + 1].max(initial=0)))
    pools = [p for p in official.polygons_of('Piscina', 'Safareig') if AREA.contains(p) and p.area > 5 and not p.intersects(street)
             and not Polygon(seen['school_grounds'][0]).contains(p.centroid)]        # filled in: the laser finds firm ground there
    # The survey gives the direction of a bench in whole turns of a circle for every degree, so 3.0 stands for 19 degrees:
    # only then do they follow the walls and kerbs beside them. It does not say which side the back is on.
    benches = []
    for x, y, a in official.points('BANCO'):
        a = ((a + 180) % 360 - 180) * 2 * math.pi
        if any(math.dist((x, y), p) < 0.5 for p in seen['turned_benches']):
            a += 180
        benches.append((x, y, a % 360))

    # ------------------------------------------------ terrain grid
    steps = 2 * HALF // CELL + 1
    axis = np.linspace(-HALF, HALF, steps)
    gx, gy = np.meshgrid(axis, axis)            # rows go south to north
    height = level(official.height(gx, gy), track)

    # ------------------------------------------------ ground.png: distance fields (0.5 = the edge)
    k = 2 * HALF / MASK
    mx, my = np.meshgrid(np.arange(MASK) * k + k / 2 - HALF, HALF - np.arange(MASK) * k - k / 2)

    def field(shape, reach):
        """Distance of every pixel to the outline of `shape`, positive inside, as 0..1."""
        segs = []
        for p in polygons(shape):
            for ring in [p.exterior, *p.interiors]:
                c = np.asarray(ring.coords)[:, :2]
                segs.append(np.stack([c[:-1], c[1:]], 1))
        im = Image.new('L', (MASK, MASK), 0)
        dr = ImageDraw.Draw(im)
        for p in polygons(shape):
            dr.polygon([((x + HALF) / k, (HALF - y) / k) for x, y in p.exterior.coords], fill=255)
            for h in p.interiors:
                dr.polygon([((x + HALF) / k, (HALF - y) / k) for x, y in h.coords], fill=0)
        a = np.asarray(im) > 0
        near = (distance_transform_edt(a) + distance_transform_edt(~a)) * k < reach + 2
        px, py = mx[near], my[near]
        prepare(shape)
        found, dist = STRtree(linestrings(np.concatenate(segs))).query_nearest(points(px, py), all_matches=False, return_distance=True)
        sign = np.where(contains_xy(shape, px, py), 1, -1)
        d = np.where(a, reach, -reach).astype(float)
        exact = np.zeros(len(px))
        exact[found[0]] = dist
        d[near] = exact * sign
        return np.clip(d / (2 * reach) + 0.5, 0, 1)

    paved_lines = unary_union([ln.buffer(4.5) for ln, c, _ in roads if c == 'pedestrian'])
    car_lanes = unary_union([ln.buffer(ROAD_HALF.get(c, 3.6)) for ln, c, _ in roads if c not in ('footway', 'steps', 'path', 'pedestrian')])
    paved = unary_union([*plazas, churchyard.difference(car_lanes), CONVENT_DOOR.buffer(13).difference(car_lanes), paved_lines.intersection(street)]).difference(built)
    rgb = np.stack([field(street, 4), field(paved, 4), field(built, 4)], -1)
    Image.fromarray((rgb * 255).round().astype('uint8')).save(os.path.join(OUT, 'ground.png'))
    # Kerbs: the surveyed edge of each block, pavement included
    Image.fromarray((field(blocks, 4) * 255).round().astype('uint8')).save(os.path.join(OUT, 'kerb.png'))
    # Raised pavements, and the kerb along the roadway with the pavement on its left
    pavement = blocks.intersection(street).difference(unary_union([built, paved.buffer(0.15), *parks])).buffer(-0.12, join_style='mitre').buffer(0.12, join_style='mitre')
    pavement = [p.simplify(0.04) for p in polygons(pavement) if p.area > 0.6]
    inner = unary_union([street.buffer(-0.25)]).difference(unary_union([built.buffer(0.3), paved.buffer(0.3)]))
    kerbs = []
    for p in pavement:
        p = orient(p)
        for ring in [p.exterior, *p.interiors]:
            kerbs += [cm(ln.coords) for ln in lines(LineString(ring.coords).intersection(inner)) if ln.length > 0.3]
    roofs = [v for v in vols if 'colour' in v]
    lit = aerial.paint(official.photo, HALF, roofs, street, built, paved, os.path.join(OUT, 'aerial.jpg'))

    rect = church.minimum_rotated_rectangle
    data = {
        'attribution': '© OpenStreetMap contributors, Overture Maps Foundation; building heights, walls and plots: Govern de les Illes Balears '
                       '(ICGIB, IDEIB); terrain, roofs (LiDAR) and aerial photo: PNOA CC-BY 4.0 scne.es',
        'origin': {'lat': LAT0, 'lon': LON0, 'elevation': round(float(zero), 1)},
        'core': CORE,
        'half': HALF,
        'cell': CELL,
        'height': [round(float(v - zero) * 100) for v in height.ravel()],
        'buildings': out,
        'streets': [{'p': cm(ln.simplify(0.2).coords), **({'n': name} if name else {}), 'k': c} for ln, c, name in roads],
        'pavement': [[cm(r.coords[:-1]) for r in [p.exterior, *p.interiors]] for p in pavement],
        'paving': aerial.paving(lit, HALF, pavement),
        'kerbs': kerbs,
        'railway': [[round(x * 100), round(y * 100), round((z - zero) * 100)] for x, y, z in track],
        'walls': walls,
        'wallHeights': wall_heights,
        'hedges': [cm(h) for h in seen['hedges']],
        'signs': [[*cm([s[:2]]), round(s[2], 3), round(s[3], 3), s[4]] for s in signs],
        'lamps': [[*cm([s[:2]]), round(s[2], 3), round(s[3], 3)] for s in lamps],
        'posts': cm(posts),
        'poles': cm(poles),
        'tall': crowns,
        'trees': [v for x, y, t in trees for v in (round(x * 10), round(y * 10), round(t * 10))],
        'palms': cm(palms),
        'pools': [cm(p.simplify(0.1).exterior.coords[:-1]) for p in pools],
        'benches': [[round(x, 2), round(y, 2), round(a)] for x, y, a in benches],
        'plazas': [cm(p.exterior.coords) for p in plazas],
        'fields': [cm(p.simplify(1).exterior.coords) for p in fields],
        'churchyard': cm(churchyard.exterior.simplify(0.3).coords),
        'churchBox': cm(list(rect.exterior.coords)[:4]),
    }
    with open(os.path.join(OUT, 'petra.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    count = [v for h in out for v in h['v']]
    print(len(count), 'volumes,', sum('t' in v for v in count), 'measured,', sum('r' in v for v in count), 'flat;', len(trees), 'trees;', len(palms), 'palms;',
          len(pools), 'pools;', len(posts), 'lamp posts')
    print(len(out), 'buildings,', sum('c' in h for h in out), 'detailed;', len(walls), 'garden walls;', len(pavement), 'pavements;', len(signs), 'signs;',
          len(lamps), 'lanterns; terrain', round(height.min()), '-', round(height.max()), 'm')


if __name__ == '__main__':
    main()
