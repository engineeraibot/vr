"""Streets paved with setts from wall to wall: which ones comes from the road surface of the map (OpenStreetMap through
Overture Maps, `paving_stones`), their width from the houses and walls beside them. The squares keep their own paving.
Writes the pieces into data/petra.json as `setts`: [direction in thousandths of a radian, x, north, x, north...] in centimetres,
and the stones that run along the street as `settLines`: [0 for the three rows in the middle or 1 for the pale line beside each
wall, direction, corner where the stones begin, outline].
Needs cache/routes/segment.parquet, which routes.py downloads. Run it after build_data.py."""
import json, math, os, sys
import pyarrow.parquet as pq
import shapely, shapely.wkb
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', 'data', 'petra.json')
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'cache', 'routes', 'segment.parquet')
LAT, LON = 39.6143884, 3.1121998
KX, KY = 111320 * math.cos(math.radians(LAT)) * 1.0025, 111030
GUTTER, EDGE, LINE, NARROW = 0.2, 0.75, 0.13, 3.4    # half the rows in the middle, wall to pale line, its width, street without them
WIDEST, USUAL, STEP, ROAD = 5.5, 3.8, 5.0, 3.6      # metres: to each side, where nothing stands beside it, of a piece, half an asphalt road
MINOR = {'unknown', 'footway', 'path', 'service', 'pedestrian', 'steps', 'track'}

with open(DATA) as f:
    data = json.load(f)
pairs = lambda p: [(p[i] / 100, p[i + 1] / 100) for i in range(0, len(p) - 1, 2)]

paved, roads = [], []
for r in pq.read_table(CACHE, columns=['names', 'class', 'subtype', 'road_surface', 'geometry']).to_pylist():
    if r['subtype'] != 'road':
        continue
    line = LineString([((x - LON) * KX, (y - LAT) * KY) for x, y, *_ in shapely.wkb.loads(bytes(r['geometry'])).coords])
    if not line.intersects(box(*data['limits'])):
        continue
    name = (r['names'] or {}).get('primary') or ''
    if name and r['class'] not in MINOR | {'pedestrian'} and any(s['value'] == 'paving_stones' for s in r['road_surface'] or []):
        paved.append((name, line))
    elif name and r['class'] == 'pedestrian' and name.startswith('Carrer') and any(s['value'] == 'paving_stones' for s in r['road_surface'] or []):
        paved.append((name, line))
    elif r['class'] not in MINOR:
        roads.append(line)

solid = [LineString(p + p[:1]) for b in data['buildings'] for v in b['v'] for p in [pairs(v['p'])]]
solid += [LineString(pairs(w)) for k in ('walls', 'fences', 'gates') for w in data[k] if len(w) > 3]
tree = shapely.STRtree(solid)


def reach(p, d):
    """Metres from a point of the middle line to the first house or wall in a direction."""
    ray = LineString([p, (p[0] + d[0] * WIDEST, p[1] + d[1] * WIDEST)])
    hits = [ray.intersection(solid[i]) for i in tree.query(ray, 'intersects')]
    return min((Point(p).distance(h) for h in hits), default=None)


asphalt = unary_union([l.buffer(ROAD, cap_style='flat') for l in roads])
squares = unary_union([Polygon(pairs(p)).buffer(0) for p in data['plazas'] + [data['churchyard']]])
taken, pieces, length, lines = unary_union([asphalt, squares]), [], {}, []


def smooth(v):
    """Doors, corners and gaps in the walls must not bend the rows of stones."""
    m = [sorted(v[max(0, i - 3):i + 4])[len(v[max(0, i - 3):i + 4]) // 2] for i in range(len(v))]
    return [sum(m[max(0, i - 1):i + 2]) / len(m[max(0, i - 1):i + 2]) for i in range(len(m))]


def polygons(g):
    return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > 0.02]


for name, line in sorted(paved, key=lambda q: -q[1].length):
    n = max(1, round(line.length / STEP))
    stops = sorted({line.length * i / n for i in range(n + 1)} | {line.project(Point(c)) for c in line.coords})
    ends, walls, frame = [], [], []
    for s in stops:
        a, b = line.interpolate(max(0, s - 0.5)), line.interpolate(min(line.length, s + 0.5))
        l = a.distance(b); u = ((b.x - a.x) / l, (b.y - a.y) / l); p = line.interpolate(s)
        side = []
        for w in ((-u[1], u[0]), (u[1], -u[0])):
            near = sorted(r for q in (-1.5, 0, 1.5) for r in [reach((p.x + u[0] * q, p.y + u[1] * q), w)] if r)
            r = near[len(near) // 2] + 0.25 if near else USUAL
            side.append((p.x + w[0] * r, p.y + w[1] * r))
            walls.append(r - 0.25 if near else USUAL)
        ends.append(side)
        frame.append((p, u))
    left_, right_ = smooth(walls[::2]), smooth(walls[1::2])
    across = lambda i, w: (frame[i][0].x - frame[i][1][1] * w, frame[i][0].y + frame[i][1][0] * w)
    for i, ((a, b), (c, d), s0, s1) in enumerate(zip(ends, ends[1:], stops, stops[1:])):
        if s1 - s0 < 0.05:
            continue
        q = Polygon([a, b, d, c]).buffer(0)
        left = q.difference(taken).buffer(-0.15).buffer(0.15, join_style='mitre')
        p0, p1 = line.interpolate(s0), line.interpolate(s1)
        turn = math.atan2(p1.y - p0.y, p1.x - p0.x)
        mid = [(left_[k] - right_[k]) / 2 for k in (i, i + 1)]
        rows = [(0, [m - GUTTER for m in mid], [m + GUTTER for m in mid])]
        rows += [(1, [left_[k] - EDGE - LINE for k in (i, i + 1)], [left_[k] - EDGE for k in (i, i + 1)]), (1, [EDGE - right_[k] for k in (i, i + 1)], [EDGE + LINE - right_[k] for k in (i, i + 1)])]
        for kind, low, high in rows if min(left_[k] + right_[k] for k in (i, i + 1)) > NARROW else rows[:1]:
            strip = Polygon([across(i, low[0]), across(i + 1, low[1]), across(i + 1, high[1]), across(i, high[0])])
            for g in polygons(strip.difference(taken)) if strip.is_valid else []:
                g = shapely.geometry.polygon.orient(g)
                a0 = math.atan2(across(i + 1, low[1])[1] - across(i, low[0])[1], across(i + 1, low[1])[0] - across(i, low[0])[0])
                lines.append([kind, round(a0 * 1000), *(round(v * 100) for v in across(i, low[0]))] + [round(v * 100) for xy in g.exterior.coords[:-1] for v in xy])
        taken = taken.union(q)
        for g in getattr(left, 'geoms', [left]):
            if g.geom_type != 'Polygon' or g.area < 0.3:
                continue
            g = shapely.geometry.polygon.orient(Polygon(g.exterior).simplify(0.03))
            pieces.append([round(turn * 1000)] + [round(v * 100) for xy in g.exterior.coords[:-1] for v in xy])
            length[name] = length.get(name, 0) + g.area
data['setts'], data['settLines'] = pieces, lines
with open(DATA, 'w') as f:
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
print(len(pieces), 'pieces,', len(lines), 'lines;', ', '.join(f'{k} {v:.0f} m2' for k, v in sorted(length.items())))
