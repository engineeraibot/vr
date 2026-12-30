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
# Crossings where both streets go on. The aerial photo of 2024 shows the setts running through at these; at the others the asphalt does
SETTS_THROUGH = [(-27, -233), (14, -116), (78, -97), (-78, -311), (-52, -473)]
# Streets that the map leaves without a surface and that photos of December 2026 show paved with setts: a point of their middle line
SETTS_SEEN = [(178.4, -123.6), (226, -189)]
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
    elif name and any(line.distance(Point(q)) < 1.5 for q in SETTS_SEEN):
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


def arms(lines, c):
    """How many ways lead away from a point along these lines."""
    out = []
    for l in lines:
        if l.distance(c) < 1.5:
            s = l.project(c)
            for d in (-8, 8):
                if (s if d < 0 else l.length - s) > 3:
                    q = l.interpolate(min(l.length, max(0, s + d)))
                    a = math.atan2(q.y - c.y, q.x - c.x)
                    if all(abs(math.remainder(a - b, 2 * math.pi)) > 0.5 for b in out):
                        out.append(a)
    return len(out)


def runs_on(c):
    """The setts go on through a junction where the asphalt only comes in from the side."""
    return arms([l for _, l in paved], c) > 1 and arms(roads, c) < 2 or any(math.dist((c.x, c.y), p) < 4 for p in SETTS_THROUGH)


meet = [g.centroid for l in roads for _, p in paved for g in [l.intersection(p.buffer(0.05))] if not g.is_empty]
through = [c for c in meet if runs_on(c)]
asphalt = unary_union([l.buffer(ROAD, cap_style='flat') for l in roads]).difference(unary_union([c.buffer(8) for c in through]))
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
            side.append((w, near[len(near) // 2] + 0.25 if near else None))
            walls.append(near[len(near) // 2] if near else USUAL)
        ends.append(side)
        frame.append((p, u))
    left_, right_ = smooth(walls[::2]), smooth(walls[1::2])
    # in the mouth of a side street the setts keep the width that the street has beside it
    ends = [[(frame[i][0].x + w[0] * (r or k[i] + 0.25), frame[i][0].y + w[1] * (r or k[i] + 0.25)) for (w, r), k in zip(side, (left_, right_))] for i, side in enumerate(ends)]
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
# Where one stretch hands over to the next at a junction their ends leave a crack or a wedge: fill it
laid = unary_union([Polygon(pairs(p[1:])).buffer(0.02) for p in pieces])
for c in unary_union([c.buffer(2) for c in through]).geoms:
    c = c.centroid
    here = laid.intersection(c.buffer(14))
    fill = here.buffer(1.5, join_style='mitre').buffer(-1.5, join_style='mitre').intersection(c.buffer(9)).difference(unary_union([here, taken.difference(laid.buffer(0.3)).intersection(squares)]))
    turn = min(pieces, key=lambda p: Polygon(pairs(p[1:])).distance(c))[0]
    for g in polygons(fill.buffer(0.03, join_style='mitre')):
        if g.area > 0.1:
            pieces.append([turn] + [round(v * 100) for xy in shapely.geometry.polygon.orient(Polygon(g.exterior).simplify(0.03)).exterior.coords[:-1] for v in xy])
data['setts'], data['settLines'] = pieces, lines
with open(DATA, 'w') as f:
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
print(len(through), 'junctions with the setts running through;', len(pieces), 'pieces,', len(lines), 'lines;', ', '.join(f'{k} {v:.0f} m2' for k, v in sorted(length.items())))
