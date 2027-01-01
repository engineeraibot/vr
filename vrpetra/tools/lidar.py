"""Heights measured from the air in 2024: PNOA-LiDAR, third coverage (CC BY 4.0 scne.es).

Put the squares 509-4385, 509-4386, 510-4385 and 510-4386 (PNOA_2024_BAL_..._H31_NPC03.laz), downloaded from
https://centrodedescargas.cnig.es, in tools/cache/ and run this after fetch_official.py. It writes
  lidar.json   the roof of every surveyed building part, parts built since, parts that are gone
  lidar.png    terrain heights every 5 m, in cm above 80 m
  lidar-trees.png   height of the plants above the ground, in dm, in squares of 2 m
  lidar-low.png     the highest thing below 4 m, in steps of 2 cm above the ground, in squares of half a metre; 0 where no
                    point was measured. It tells which garden walls stand and how high (python3 tools/lidar.py low: only this)
so the point cloud itself is not needed again. Needs laspy[lazrs]. Then run build_data.py and facades.py.
"""
import glob
import json
import math
import os
import sys

import laspy
import numpy as np
from PIL import Image
from scipy import sparse
from scipy.ndimage import binary_closing, binary_opening, label
from scipy.sparse.linalg import cg
from shapely import STRtree, box, contains_xy, points, prepare, unary_union
from shapely.affinity import rotate
from shapely.geometry import MultiPoint, Point, Polygon

from build_data import AREA, CACHE, HALF, HERE, PROJ, load_buildings, load_streets, polygons, ROAD_HALF
from official import LIDAR_BASE, LIDAR_CELL, LIDAR_OFFSET, Official

GROUND, ROOF = 2, 6
SQUARE = np.ones((3, 3))
RNG = np.random.default_rng(1)


def read(official):
    out = []
    e0, n0 = 509631, 4384965
    for f in sorted(glob.glob(os.path.join(CACHE, '*.laz'))):
        with laspy.open(f) as r:
            for c in r.chunk_iterator(3_000_000):
                e, n = np.asarray(c.x), np.asarray(c.y)
                m = (abs(e - e0) < HALF + 30) & (abs(n - n0) < HALF + 30)
                x, y = official.to_xy(e[m], n[m])
                k = (abs(x) < HALF) & (abs(y) < HALF)
                out.append(np.stack([x[k], y[k], np.asarray(c.z)[m][k], np.asarray(c.classification)[m][k]], 1))
    return np.concatenate(out)


# ---------------------------------------------------------------- terrain
def terrain(p, official, street):
    """A grid that follows the measured ground, above all in the streets; elsewhere the older model, bent to meet it."""
    n, size = 2 * HALF, 2 * HALF // LIDAR_CELL + 1
    g = p[p[:, 3] == GROUND]
    i, j = (HALF - g[:, 1]).astype(int).clip(0, n - 1), (g[:, 0] + HALF).astype(int).clip(0, n - 1)
    total, count = np.zeros((n, n)), np.zeros((n, n))
    np.add.at(total, (i, j), g[:, 2])
    np.add.at(count, (i, j), 1)
    ok = count > 0
    gx, gy = np.meshgrid(np.arange(n) + 0.5 - HALF, HALF - 0.5 - np.arange(n))
    x, y, z = gx[ok], gy[ok], total[ok] / count[ok]
    weight = np.where(contains_xy(street, x, y), 30., 1.)
    u, v = (x + HALF) / LIDAR_CELL, (y + HALF) / LIDAR_CELL
    j, i = np.floor(u).astype(int), np.floor(v).astype(int)
    fu, fv, k = u - j, v - i, np.arange(len(x))
    A = sparse.csr_matrix((np.concatenate([(1 - fu) * (1 - fv), fu * (1 - fv), (1 - fu) * fv, fu * fv]),
                           (np.tile(k, 4), np.concatenate([i * size + j, i * size + j + 1, (i + 1) * size + j, (i + 1) * size + j + 1]))), (len(x), size * size))
    bend = sparse.diags([1., -2., 1.], [0, 1, 2], (size - 2, size))
    one = sparse.identity(size)
    smooth = sparse.vstack([sparse.kron(one, bend), sparse.kron(bend, one)])
    axis = np.linspace(-HALF, HALF, size)
    base = official.old_height(*np.meshgrid(axis, axis)) + LIDAR_OFFSET
    rest, w = z - A @ base.ravel(), weight
    for _ in range(3):                          # robust: leaves cellars and terraces out
        W = sparse.diags(w)
        fix, _ = cg(A.T @ W @ A + 1.5 * smooth.T @ smooth + 0.01 * sparse.identity(size * size), A.T @ (W @ rest), rtol=1e-6, maxiter=600)
        err = abs(rest - A @ fix)
        w = weight / np.maximum(err / 0.1, 1)
    grid = base + fix.reshape(size, size)
    s = weight > 1
    print('street heights: mean error %.2f m, was %.2f m' % (err[s].mean(), abs(rest[s]).mean()))
    return grid


# ---------------------------------------------------------------- roofs
def heading(p):
    """Main direction of the walls, between -45 and 45 degrees."""
    d = np.diff(np.asarray(p.exterior.coords)[:, :2], axis=0)
    return np.angle((np.hypot(*d.T) * np.exp(4j * np.arctan2(d[:, 1], d[:, 0]))).sum()) / 4


def solve(columns, z):
    A, w = np.column_stack(columns), np.ones(len(z))
    for _ in range(6):
        c, *_ = np.linalg.lstsq(A * w[:, None], z * w, rcond=None)
        r = abs(z - A @ c)
        w = 1 / np.sqrt(np.maximum(r, 0.04))
    return c, np.minimum(r, 0.6).mean()


def fit(poly, q):
    """The simplest of a flat, a single-pitch and a gabled roof that explains the points: dict with the
    direction of the ridge, a point on it, its height and the fall on both sides."""
    if len(q) > 600:
        q = q[RNG.choice(len(q), 600, False)]
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    c, level = poly.centroid, float(np.median(z))
    err = np.minimum(abs(z - level), 0.6).mean()
    flat = {'kind': 'flat', 'err': err, 'z': level}
    if len(q) < 12:
        return flat
    best = (err - 0.02, flat)
    corners = np.asarray(poly.exterior.coords)[:, :2]
    one = np.ones(len(z))
    for a in (heading(poly), heading(poly) + math.pi / 2):
        nx, ny = -math.sin(a), math.cos(a)
        t, edge = (x - c.x) * nx + (y - c.y) * ny, (corners[:, 0] - c.x) * nx + (corners[:, 1] - c.y) * ny
        lo, hi = np.percentile(t, [1, 99])
        if hi - lo < 1.5:
            continue
        k, e = solve([one, t], z)
        if 0.05 < abs(k[1]) < 0.9 and e + 0.012 < best[0]:
            m = edge.max() if k[1] > 0 else edge.min()
            best = (e + 0.012, {'kind': 'mono', 'err': e, 'z': k[0] + k[1] * m, 'a': a, 'm': m, 's': (k[1], 0) if k[1] > 0 else (0, -k[1])})
        if hi - lo > 3.5:
            for m in np.linspace(lo * 0.8 + hi * 0.2, lo * 0.2 + hi * 0.8, 13):
                k, e = solve([one, np.minimum(t - m, 0), -np.maximum(t - m, 0)], z)
                if min(k[1:]) > 0.05 and max(k[1:]) < 0.9 and e + 0.02 < best[0]:
                    best = (e + 0.02, {'kind': 'gable', 'err': e, 'z': k[0], 'a': a, 'm': m, 's': (k[1], k[2])})
    r = best[1]
    if 'a' in r:
        r['at'] = (c.x - math.sin(r['a']) * r['m'], c.y + math.cos(r['a']) * r['m'])
    return r


def record(r):
    """[height] of a flat roof; [height, x, y, direction, fall, fall] of a pitched one. Metres and degrees."""
    if r['kind'] == 'flat':
        return [round(r['z'], 2)]
    return [round(float(v), 2) for v in (r['z'], *r['at'], math.degrees(r['a']))] + [round(float(s), 3) for s in r['s']]


def inside(polys, q):
    """The points in each polygon."""
    found = STRtree(polys).query(points(q[:, 0], q[:, 1]), predicate='within')
    order = np.argsort(found[1], kind='stable')
    return np.split(q[found[0][order]], np.searchsorted(found[1][order], np.arange(1, len(polys))))


def new_parts(p, official, built, street, avoid):
    """Outlines of roofs that stand outside every known building."""
    roof = p[(p[:, 3] == ROOF)]
    roof = roof[~contains_xy(built.buffer(0.45), roof[:, 0], roof[:, 1])]
    n = 2 * HALF
    count = np.zeros((n, n))
    np.add.at(count, ((HALF - roof[:, 1]).astype(int).clip(0, n - 1), (roof[:, 0] + HALF).astype(int).clip(0, n - 1)), 1)
    groups, number = label(binary_opening(count >= 2, iterations=1))
    out, houses = [], list(polygons(built))
    tree = STRtree(houses)
    where = groups[(HALF - roof[:, 1]).astype(int).clip(0, n - 1), (roof[:, 0] + HALF).astype(int).clip(0, n - 1)]
    order = np.argsort(where, kind='stable')
    parts = np.split(roof[order], np.searchsorted(where[order], np.arange(1, number + 1)))
    for q in parts[1:]:
        if len(q) < 30:
            continue
        c = q[:, :2].mean(0)
        tall = q[:, 2] - official.height(q[:, 0], q[:, 1])
        if np.median(tall) < 2.1 or np.ptp(np.percentile(q[:, 2], [10, 90])) > 5:
            continue
        # squares of half a metre, in line with the neighbouring walls or with the roof itself
        near = houses[tree.nearest(Point(c))]
        hull = MultiPoint(q[:, :2]).convex_hull
        a, fill = 0, 0
        for b in (heading(near), heading(hull.minimum_rotated_rectangle)):
            f = hull.area / rotate(hull, -b, use_radians=True).envelope.area
            if f > fill + 0.05:
                a, fill = b, f
        u = (q[:, 0] - c[0]) * math.cos(a) + (q[:, 1] - c[1]) * math.sin(a)
        v = -(q[:, 0] - c[0]) * math.sin(a) + (q[:, 1] - c[1]) * math.cos(a)
        lo = np.array([u.min(), v.min()]) - 3
        grid = np.zeros(((np.array([u.max(), v.max()]) + 3 - lo) * 2).astype(int) + 1, bool)
        grid[((u - lo[0]) * 2).astype(int), ((v - lo[1]) * 2).astype(int)] = True
        grid = binary_opening(binary_closing(grid, SQUARE, iterations=2), SQUARE, iterations=2)
        ii, jj = np.nonzero(grid)
        if len(ii) < 48:
            continue
        shape = unary_union(box(ii / 2 + lo[0], jj / 2 + lo[1], ii / 2 + 0.5 + lo[0], jj / 2 + 0.5 + lo[1]))
        for s in polygons(shape):
            frame = box(*s.bounds)
            s = frame if s.area > 0.78 * frame.area else Polygon(s.exterior).simplify(0.8)
            s = rotate(s, a, origin=(0, 0), use_radians=True)
            s = Polygon([(x + c[0], y + c[1]) for x, y in s.exterior.coords]).buffer(0)
            for s in polygons(s.intersection(AREA.buffer(-3)).difference(built.buffer(0.05)).buffer(-0.6, join_style='mitre').buffer(0.6, join_style='mitre')):
                if s.area > 12 and s.difference(street).area > 0.75 * s.area and s.distance(avoid) > 6:
                    out.append(Polygon(s.exterior).simplify(0.2))
    return out


def low_things(p, official):
    """How high garden walls, hedges and other low things are."""
    n = 4 * HALF
    h = p[:, 2] - official.height(p[:, 0], p[:, 1])
    k = (h < 4) & (h > -1) & (p[:, 3] != 7)
    out = np.zeros((n, n))
    np.maximum.at(out, (((HALF - p[k, 1]) * 2).astype(int).clip(0, n - 1), ((p[k, 0] + HALF) * 2).astype(int).clip(0, n - 1)), 1 + h[k].clip(0, 4) * 50)
    Image.fromarray(out.round().astype(np.uint8)).save(os.path.join(HERE, 'lidar-low.png'), optimize=True)


def main():
    official = Official(CACHE, PROJ, HALF)
    p = read(official)
    print(len(p), 'points')
    if sys.argv[1:] == ['low']:
        official.use_lidar_ground()
        return low_things(p, official)
    roads = unary_union([ln.buffer(ROAD_HALF.get(c, 3.6) - 0.6) for ln, c, _ in load_streets()])
    vols = official.volumes(lidar=False)
    houses = load_buildings()
    special = unary_union([q for q, r in houses if r['names'] and any(k in r['names']['primary'] for k in ('de Sant Pere', 'Sant Bernadí'))])
    special = unary_union([special] + [Polygon(q.exterior).convex_hull for q, r in houses if r['names'] and 'Escoles Velles' in r['names']['primary']])      # with its open porches
    with open(os.path.join(HERE, 'added.json')) as f:
        traced = [(str(a['id']), Polygon(a['at'])) for a in json.load(f)]
    newer = [(r['id'][:13], Polygon(q.exterior)) for q, r in houses] + traced      # outlines from newer maps
    built = unary_union([v['poly'].buffer(0.02) for v in vols] + [q for _, q in newer])
    street = roads.difference(built)
    prepare(street)
    grid = terrain(p, official, street)
    Image.fromarray(np.clip((grid - LIDAR_BASE) * 100, 0, 65535).round().astype(np.uint16)).save(os.path.join(HERE, 'lidar.png'))
    official.use_lidar_ground()

    plants = p[(p[:, 3] >= 4) & (p[:, 3] <= 5)]
    tall = np.zeros((HALF, HALF))
    np.maximum.at(tall, (((HALF - plants[:, 1]) / 2).astype(int).clip(0, HALF - 1), ((plants[:, 0] + HALF) / 2).astype(int).clip(0, HALF - 1)),
                  (plants[:, 2] - official.height(plants[:, 0], plants[:, 1])).clip(0, 25) * 10)
    Image.fromarray(tall.round().astype(np.uint8)).save(os.path.join(HERE, 'lidar-trees.png'))
    low_things(p, official)

    roof, ground = p[p[:, 3] == ROOF], p[p[:, 3] == GROUND]
    known = [(v['id'], v['poly']) for v in vols] + newer
    shapes = [q.buffer(-0.35) for _, q in known]
    roofs, gone = {}, []
    for (key, poly), s, q, g in zip(known, shapes, inside(shapes, roof), inside(shapes, ground)):
        if len(q) >= 4 and len(q) > 0.5 * s.area:
            r = fit(poly, q)
            roofs[key] = record(r) + ([1] if r['err'] > 0.35 and r['kind'] == 'flat' else [])      # 1: uneven, not one roof
        elif len(g) >= 6 and len(g) > 1.5 * s.area and len(q) < 0.1 * len(g):
            gone.append(key)
    left = unary_union([v['poly'].buffer(0.02) for v in vols if v['id'] not in gone] + [q for k, q in newer if k not in gone])
    new = new_parts(p, official, left, street, special)
    added = []
    for s, q in zip(new, inside([s.buffer(-0.35) for s in new], roof)):
        if len(q) > 2 * s.area:
            added.append({'at': [[round(x, 2), round(y, 2)] for x, y in s.exterior.coords[:-1]], 'roof': record(fit(s, q))})
    # What an earlier run found stays as it is: other files name these parts by their number.
    path = os.path.join(HERE, 'lidar.json')
    if os.path.exists(path):
        with open(path) as f:
            old = json.load(f)
        roofs = {**roofs, **old['roofs']}
        known = set(old['roofs']) | set(old['gone'])
        gone = old['gone'] + [k for k in gone if k not in known]
        kept = unary_union([Polygon(a['at']).buffer(0.5) for a in old['added']])
        free = max(a['id'] for a in old['added']) + 1
        inner = box(*old['seen']) if 'seen' in old else None
        new = [a for a in added if not Polygon(a['at']).intersects(kept) and not (inner and inner.contains(Polygon(a['at'])))]
        added = old['added'] + [{'id': free + n, **a} for n, a in enumerate(new)]
    else:
        added = [{'id': 910000 + n, **a} for n, a in enumerate(added)]
    print(len(roofs), 'roofs measured,', len(gone), 'parts gone,', len(added), 'parts added')
    with open(os.path.join(HERE, 'lidar.json'), 'w') as f:
        rows = ',\n'.join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in roofs.items())
        parts = ',\n'.join(json.dumps(a, separators=(',', ':')) for a in added)
        f.write(f'{{"seen":{json.dumps([-HALF, -HALF, HALF, HALF])},\n"gone":{json.dumps(gone)},\n"added":[\n{parts}\n],\n"roofs":{{\n{rows}\n}}}}\n')


if __name__ == '__main__':
    main()
