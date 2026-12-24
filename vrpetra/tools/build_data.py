"""Turn the downloaded map data into data/petra.json and data/ground.png.

    pip install pyarrow shapely pyproj numpy pillow scipy
    python fetch_data.py && python build_data.py

Coordinates in the output are centimetres east / north of the Junipero Serra monument.
To detail a bigger part of the village, enlarge CORE (west, south, east, north, in metres).
"""
import json
import math
import os

import numpy as np
import pyarrow.parquet as pq
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from shapely import STRtree, contains_xy, linestrings, points, prepare, wkb
from shapely import transform as shp_transform
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge, polygonize, unary_union

LAT0, LON0 = 39.6143884, 3.1121998
CORE = (-330, -620, 320, 400)     # houses here get windows, doors, eaves...
HALF = 640                        # the whole model is 2 * HALF metres wide
CELL = 10                         # terrain grid step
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


def main():
    os.makedirs(OUT, exist_ok=True)
    core = box(*CORE)
    houses = load_buildings()
    polys = [p for p, _ in houses]
    tree = STRtree(polys)
    built = unary_union([p.buffer(0.02) for p in polys])
    roads = load_streets()

    plazas = []
    walls_osm = []
    fields = []
    for row, g in layer('land_use'):
        if row['class'] == 'pedestrian':
            plazas += polygons(g)
        if row['class'] in ('farmland', 'orchard', 'grass'):
            fields += polygons(g.intersection(AREA))

    church_i = next(i for i, (p, r) in enumerate(houses) if r['names'] and 'Sant Pere' in r['names']['primary'])
    church = polys[church_i]
    # The block of streets around the church is its paved churchyard.
    main_roads = unary_union([ln for ln, c, _ in roads if c not in ('footway', 'steps', 'path')] +
                             [ln for ln, c, n in roads if n and "Caparrot" in n])
    yard = next((f for f in polygonize(main_roads) if f.contains(church.centroid)), None)
    churchyard = yard.difference(built) if yard is not None else church.buffer(10).difference(built)
    churchyard = max(polygons(churchyard.intersection(church.buffer(22))), key=lambda p: p.area)

    carriage = unary_union([ln.buffer(ROAD_HALF.get(c, 3.6), cap_style='flat' if c == 'footway' else 'round') for ln, c, _ in roads])
    # Fill the slivers between the road and the house fronts, then cut the houses out.
    public = unary_union([carriage] + plazas)
    near = public.buffer(3)
    closed = unary_union([public, built.intersection(near.buffer(6))]).buffer(1.6, join_style='mitre').buffer(-1.6, join_style='mitre')
    street = unary_union([public, closed.intersection(near)]).difference(built).buffer(-0.05).buffer(0.05)
    street = unary_union([p for p in polygons(street) if p.area > 12])

    # ------------------------------------------------ classify the edges of each house
    out = []
    probe = street.buffer(0.4)
    prepare(probe)
    for i, (p, row) in enumerate(houses):
        p = Polygon(p.exterior.coords, p.interiors)
        ring = list(p.exterior.coords)[:-1]
        if not p.exterior.is_ccw:
            ring.reverse()
        flags = ''
        n = len(ring)
        for k in range(n):
            (x0, y0), (x1, y1) = ring[k], ring[(k + 1) % n]
            length = math.hypot(x1 - x0, y1 - y0) or 1e-6
            nx, ny = (y1 - y0) / length, -(x1 - x0) / length
            party = open_street = 0
            for t in (0.2, 0.5, 0.8):
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                a = Point(x + nx * 0.4, y + ny * 0.4)
                if any(j != i and polys[j].contains(a) for j in tree.query(a)):
                    party += 1
                elif probe.contains(Point(x + nx * 0.8, y + ny * 0.8)):
                    open_street += 1
            flags += 'p' if party >= 2 else 's' if open_street >= 2 else 'b'
        h = {'id': row['id'][:13], 'p': cm(ring), 'e': flags}
        if p.interiors:
            h['h'] = [cm(list(x.coords)[:-1]) for x in p.interiors]
        if row['num_floors']:
            h['f'] = int(row['num_floors'])
        if row['names']:
            h['n'] = row['names']['primary']
        if core.contains(p.centroid):
            h['c'] = 1
        if i == church_i:
            h['k'] = 'church'
        if row['names'] and row['names']['primary'] == 'Sant Bernadí':
            h['k'] = 'convent'
        out.append(h)

    # ------------------------------------------------ garden walls where a street meets an empty plot
    detail = box(CORE[0] - 60, CORE[1] - 60, CORE[2] + 60, CORE[3] + 60)
    border = unary_union([LineString(r.coords) for p in polygons(street) for r in [p.exterior, *p.interiors]])
    border = border.difference(built.buffer(0.3)).difference(churchyard.buffer(1.5)).intersection(detail)
    border = border.difference(CONVENT_DOOR.buffer(14))        # an open forecourt
    town = built.buffer(14).buffer(-6)
    walls = []
    merged = linemerge(border) if border.geom_type != 'LineString' else border
    for ln in lines(merged.intersection(town)):
        ln = ln.simplify(0.15)
        if ln.length > 1.0:
            # carry each end on to the nearest house so that no gap is left
            pts = list(ln.coords)
            for end in (0, -1):
                q = Point(pts[end])
                near_i = tree.nearest(q)
                if polys[near_i].distance(q) < 0.8:
                    ext = polys[near_i].exterior
                    c = ext.interpolate(ext.project(q))
                    pts.insert(0 if end == 0 else len(pts), (c.x, c.y))
            walls.append(cm(pts))

    # ------------------------------------------------ street name plates and wall lanterns on the facades
    fronts = []
    for i, h in enumerate(out):
        if not h.get('c') or h.get('k'):
            continue
        q = h['p']
        n = len(q) // 2
        for k in range(n):
            if h['e'][k] == 's':
                a = (q[2 * k] / 100, q[2 * k + 1] / 100)
                b = (q[2 * ((k + 1) % n)] / 100, q[2 * ((k + 1) % n) + 1] / 100)
                if math.dist(a, b) > 2:
                    fronts.append((LineString([a, b]), i))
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
        d = 14
        while d < ln.length - 4:
            a, b = ln.interpolate(d - 1), ln.interpolate(d + 1)
            m = math.dist((a.x, a.y), (b.x, b.y)) or 1
            hit = on_facade((a.x + b.x) / 2, (a.y + b.y) / 2, ((b.x - a.x) / m, (b.y - a.y) / m))
            if hit and all(math.dist(s[:2], hit[:2]) > 22 for s in lamps) and all(math.dist(s[:2], hit[:2]) > 1.5 for s in signs):
                lamps.append(hit)
            d += 24

    # ------------------------------------------------ terrain grid
    dem = np.load(os.path.join(CACHE, 'dem.npy'))
    with open(os.path.join(CACHE, 'dem.json')) as f:
        info = json.load(f)
    steps = 2 * HALF // CELL + 1
    axis = np.linspace(-HALF, HALF, steps)
    gx, gy = np.meshgrid(axis, axis)            # rows go south to north
    lon, lat = to_ll.transform(gx, gy)
    size = 2 ** info['z'] * 256
    px = (lon + 180) / 360 * size - info['x0']
    py = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * size - info['y0']
    height = map_coordinates(gaussian_filter(dem, 3), [py - 0.5, px - 0.5], order=1, mode='nearest')
    zero = height[steps // 2, steps // 2]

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

    rect = church.minimum_rotated_rectangle
    data = {
        'attribution': '© OpenStreetMap contributors, Overture Maps Foundation, © Instituto Geográfico Nacional; '
                       'EU-DEM: produced using Copernicus data and information funded by the European Union',
        'origin': {'lat': LAT0, 'lon': LON0, 'elevation': round(float(zero), 1)},
        'core': CORE,
        'half': HALF,
        'cell': CELL,
        'height': [round(float(v - zero) * 100) for v in height.ravel()],
        'buildings': out,
        'streets': [{'p': cm(ln.simplify(0.2).coords), **({'n': name} if name else {}), 'k': c} for ln, c, name in roads],
        'walls': walls,
        'signs': [[*cm([s[:2]]), round(s[2], 3), round(s[3], 3), s[4]] for s in signs],
        'lamps': [[*cm([s[:2]]), round(s[2], 3), round(s[3], 3)] for s in lamps],
        'plazas': [cm(p.exterior.coords) for p in plazas],
        'fields': [cm(p.simplify(1).exterior.coords) for p in fields],
        'churchyard': cm(churchyard.exterior.simplify(0.3).coords),
        'churchBox': cm(list(rect.exterior.coords)[:4]),
    }
    with open(os.path.join(OUT, 'petra.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'buildings,', sum('c' in h for h in out), 'detailed;', len(walls), 'garden walls;', len(signs), 'signs;',
          len(lamps), 'lanterns; terrain', round(height.min()), '-', round(height.max()), 'm')


if __name__ == '__main__':
    main()
