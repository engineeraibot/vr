"""The hill of Bonany, 3 km from the village: a place of its own that one jumps to.

Writes data/bonany.json (terrain in two steps, trees, the edge of what one can walk on) and the photos data/bonany.jpg (150 m to
each side, with the paved places filled in evenly), data/bonany_paving.webp (what is paved, as distances) and
data/bonany_wide.jpg (900 m to each side). Run around.py first.
Sources: terrain model of the IGN with cells of 5 m, heights and outlines of the base map 1:5000 of the IDEIB, aerial photo PNOA 2024.
"""
import io
import json
import os

import cv2
import numpy as np
import requests
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy import ndimage
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree
from shapely import contains_xy
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

from aerial import clear
from around import from_utm, rings, terrain, trees as crowns
from fetch_official import CACHE, REST, to_utm

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
MID = (-2130, -2190)                            # middle of the place, metres east and north of the monument
NEAR, CELL, WIDE, STEP = 150, 2, 900, 25
FRONT = np.array([-2131.77, -2197.09])          # the front door of the church; x to the right along the front, z out of it
RIGHT, AWAY = np.array([-0.63657, 0.77122]), np.array([0.77122, 0.63657])
AT = lambda x, z: tuple(FRONT + RIGHT * x + AWAY * z)
# middle of the road round the hill and of the paths, read from the aerial photo
ROAD = [(-2173.5, -2196), (-2166.5, -2180), (-2161, -2169), (-2160.5, -2160), (-2157, -2150), (-2150, -2139), (-2141, -2129), (-2130, -2123.8),
        (-2117, -2122.2), (-2104, -2125.5), (-2092, -2131), (-2082, -2139), (-2074, -2149), (-2069, -2157), (-2065.8, -2167)]
CROSS = (-2083.0, -2128.5)
PATH = [(-2087.5, -2135.5), (-2084.5, -2132), CROSS]


def btib():
    """Points with their height and the outlines of the base map around the church."""
    path = os.path.join(CACHE, 'bonany.json')
    if not os.path.exists(path):
        e, n = to_utm(*MID)
        out = {}
        for layer in (19, 20, 24):
            r = requests.get(f'{REST}public/2021BTIB5000/MapServer/{layer}/query', params={
                'f': 'json', 'geometry': f'{e - 170},{n - 170},{e + 170},{n + 170}', 'inSR': 25831, 'geometryType': 'esriGeometryEnvelope',
                'outFields': 'NOMBRE_OG', 'outSR': 25831, 'returnZ': 'true'}, timeout=90)
            r.raise_for_status()
            out[layer] = r.json()['features']
        with open(path, 'w') as f:
            json.dump(out, f)
    with open(path) as f:
        data = json.load(f)
    return {int(k): [[(*from_utm(p[0], p[1]), p[2]) for p in ring] for f in v for ring in f['geometry']['rings']] for k, v in data.items()}


def photo(name, reach, n):
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        r0 = reach * 1.05
        e, m = to_utm(*MID)
        size = min(4000, int(n * 1.05))
        r = requests.get(REST + 'imatges/PNOA_2024_BAL_22_25cm/ImageServer/exportImage', params={
            'bbox': f'{e - r0},{m - r0},{e + r0},{m + r0}', 'bboxSR': 25831, 'imageSR': 25831, 'size': f'{size},{size}', 'format': 'jpg', 'f': 'image'}, timeout=120)
        r.raise_for_status()
        im = Image.open(io.BytesIO(r.content)).convert('RGB')
        quad = []
        for x, y in ((-reach, reach), (-reach, -reach), (reach, -reach), (reach, reach)):
            a, b = to_utm(MID[0] + x, MID[1] + y)
            quad += [(a - e + r0) / (2 * r0) * size, (m + r0 - b) / (2 * r0) * size]
        im.transform((n, n), Image.QUAD, quad, Image.BICUBIC).save(path, quality=93)
        print('downloaded', name)
    return np.asarray(Image.open(path).convert('RGB'))


def ground(base, maps, church):
    """Heights of the near grid: the surveyed points of the squares and roads, and further away the terrain model."""
    fine = terrain(5, 3600)
    level = lambda x, y: fine(np.atleast_1d(x).astype(float), np.atleast_1d(y).astype(float))
    pts = {}
    for layer in (20, 24):
        for ring in maps[layer]:
            for a, b in zip(ring, ring[1:]):
                n = max(1, int(np.hypot(b[0] - a[0], b[1] - a[1]) / 3))
                for t in np.arange(n) / n:
                    x, y, z = [p + (q - p) * t for p, q in zip(a, b)]
                    if max(abs(x - MID[0]), abs(y - MID[1])) < NEAR + 20 and abs(z - level(x, y)[0]) < 5:
                        pts[round(x), round(y)] = (x, y, z)
    # the forecourt, level across and rising a little to the right; the avenue climbs to it from the gate
    for z in np.arange(1, 15.1, 2):
        for x in np.arange(-16, 17, 2):
            pts[(x, z, 'f')] = (*AT(x, z), 296.75 + 0.03 * x - 0.035 * z)
    for z in np.arange(16, 48, 2):
        for x in (-2.4, 0, 2.4):
            pts[(x, z, 'a')] = (*AT(x, z), 296.2 - (z - 15) * 0.085 - max(0, z - 30) * 0.03)
    court = Polygon([AT(-17, 0), AT(-17, 48), AT(18, 48), AT(18, 0)])
    flat = [p for k, p in pts.items() if len(k) == 3 or not contains_xy(court, p[0], p[1])]
    known = np.array([p[:2] for p in flat])
    near = cKDTree(known)
    house = church.buffer(3)
    for x in np.arange(-NEAR - 30, NEAR + 31, 5.0):
        for y in np.arange(-NEAR - 30, NEAR + 31, 5.0):
            X, Y = MID[0] + x, MID[1] + y
            if near.query((X, Y))[0] > 6 and not contains_xy(house, X, Y):
                flat.append((X, Y, level(X, Y)[0]))
    f = LinearNDInterpolator([p[:2] for p in flat], [p[2] for p in flat])
    side = np.arange(-NEAR, NEAR + 1, CELL)
    X, Y = np.meshgrid(MID[0] + side, MID[1] + side)
    z = f(X, Y)
    z[contains_xy(church.buffer(-2.2), X, Y)] = 295.6          # the floors of the building lie over it
    away = 2 * 6371000 / 0.87
    z = z + base - (X ** 2 + Y ** 2) / away
    grid = np.arange(-WIDE, WIDE + 1, STEP)
    GX, GY = np.meshgrid(MID[0] + grid, MID[1] + grid)
    wide = level(GX.ravel(), GY.ravel()).reshape(GX.shape) + base - (GX ** 2 + GY ** 2) / away
    # towards its edge the near part becomes the wide one
    def coarse(x, y):
        u, v = (x - MID[0] + WIDE) / STEP, (y - MID[1] + WIDE) / STEP
        i, j = np.minimum(u.astype(int), len(grid) - 2), np.minimum(v.astype(int), len(grid) - 2)
        a, b = u - i, v - j
        p, q, r, s = wide[j, i], wide[j, i + 1], wide[j + 1, i], wide[j + 1, i + 1]
        return np.where(a + b <= 1, p + (q - p) * a + (r - p) * b, s + (r - s) * (1 - a) + (q - s) * (1 - b))
    edge = np.clip((np.maximum(abs(X - MID[0]), abs(Y - MID[1])) - 125) / 25, 0, 1)
    edge = edge * edge * (3 - 2 * edge)
    return z * (1 - edge) + coarse(X, Y) * edge, wide


def distance(shape, n):
    k = n / (2 * NEAR)
    im = Image.new('L', (n, n), 0)
    d = ImageDraw.Draw(im)
    for p in getattr(shape, 'geoms', [shape]):
        px = lambda ring: [((x - MID[0] + NEAR) * k, (NEAR - (y - MID[1])) * k) for x, y in ring.coords]
        d.polygon(px(p.exterior), fill=1)
        for h in p.interiors:
            d.polygon(px(h), fill=0)
    a = np.asarray(im) > 0
    return (ndimage.distance_transform_edt(a) - ndimage.distance_transform_edt(~a)) / k


if __name__ == '__main__':
    with open(os.path.join(OUT, 'petra.json')) as f:
        core = json.load(f)
    _, _, surface = rings(core)
    fine = terrain(5, 3600)
    base = float((surface(np.zeros(1), np.zeros(1)) - fine(np.zeros(1), np.zeros(1)))[0])
    maps = btib()
    church = max((Polygon([p[:2] for p in r]).buffer(0) for r in maps[19]), key=lambda p: p.area)
    near, wide = ground(base, maps, church)
    print('base', round(base, 2), 'heights', near.min().round(1), near.max().round(1))

    # what one can walk on
    # the forecourt, the terrace on the left, the side towards the road, and the car park, after the photo
    front = Polygon([AT(-15.6, -0.3), AT(-15.6, 15.2), AT(13.0, 15.2), AT(17.5, 15), AT(22, 24), AT(27, 34), AT(29.5, 25), AT(27.5, 12), AT(29, 4),
                     AT(23, -8), AT(22.5, -20), AT(18.5, -30), AT(12, -33), AT(6.4, -29), AT(6.4, -20), AT(12.3, -20), AT(12.3, -0.3)])
    terrace = Polygon([AT(-15.7, 4.6), AT(-15.1, 13.3), AT(-20.2, 13.8), AT(-23.2, 0.5), AT(-17, 0.5), AT(-17, 4.6)])
    avenue = Polygon([AT(-2.6, 15), AT(-2.6, 44), AT(-1.45, 47.6), AT(-1.45, 49.3), AT(-4.6, 51), AT(4.6, 51), AT(1.45, 49.3), AT(1.45, 47.6), AT(2.6, 44), AT(2.6, 15)])
    park = Polygon([(-2085.4, -2158.7), (-2085.9, -2164.7), (-2089.5, -2168.5), (-2096, -2174), AT(-4.6, 50.4), AT(4.6, 50.4), (-2101.7, -2160.4), (-2104.6, -2162.4), (-2110, -2162),
                    (-2118, -2155.5), (-2125, -2152.5), (-2131, -2150.5), (-2130, -2145), (-2122.2, -2142.5), (-2113.4, -2144.6), (-2105.6, -2142.3), (-2101, -2139.5), (-2096, -2142.5), (-2089, -2150)])
    asphalt = unary_union([LineString(ROAD).buffer(2.6, cap_style=2), Polygon([AT(-1.9, 15), AT(1.9, 15), AT(1.9, 47.5), AT(-1.9, 47.5)])])
    gravel = unary_union([park, avenue, LineString([(-2164, -2176), (-2150, -2184), (-2146, -2187)]).buffer(4)])
    path = LineString(PATH).buffer(1.3)
    walk = unary_union([front, terrace, avenue, park, asphalt, gravel, path]).buffer(0.05)
    walk = max(getattr(walk, 'geoms', [walk]), key=lambda p: p.area)
    walk = Polygon(walk.exterior, [h for h in walk.interiors if Polygon(h).area > 1.5]).difference(church).simplify(0.15)
    walk = max(getattr(walk, 'geoms', [walk]), key=lambda p: p.area)

    n = 2048
    im = clear(photo('bonany_near.jpg', NEAR, n))
    around = np.asarray(Image.open(os.path.join(OUT, 'around.jpg')).convert('RGB')).astype(np.float32)
    big = clear(photo('bonany_wide.jpg', WIDE, 1536))
    # colours as in around.jpg, where the two overlap: from -1790 to -1310 in both directions
    k, q = len(around) / 3600, len(big) / (2 * WIDE)
    a = around[int(3110 * k):int(3590 * k), int(10 * k):int(490 * k)]
    b = big[int((WIDE + MID[1] + 1310) * q):int((WIDE + MID[1] + 1790) * q), int((WIDE - MID[0] - 1790) * q):int((WIDE - MID[0] - 1310) * q)]
    gain = np.median(a.reshape(-1, 3), 0) / np.median(b.reshape(-1, 3), 0)
    print('gain of the photo', gain.round(2))
    big, im = np.clip(big * gain, 0, 255), np.clip(im * gain, 0, 255)
    stone, tar, dust = [distance(s, n) for s in (unary_union([front, terrace]).difference(church), asphalt, gravel)]
    for d, colour in ((dust, (178, 168, 150)), (stone, (184, 168, 142)), (tar, (150, 146, 138))):
        t = np.clip(d * 1.5 + 0.5, 0, 1)[..., None]
        soft = cv2.GaussianBlur(im, (0, 0), 14)
        tone = np.array(colour, np.float32) * (0.92 + 0.08 * np.clip(soft.mean(2, keepdims=True) / 150, 0.5, 1.5))
        im = im * (1 - t) + tone * t
    Image.fromarray(im.astype(np.uint8)).save(os.path.join(OUT, 'bonany.jpg'), quality=80)
    Image.fromarray(big.astype(np.uint8)).save(os.path.join(OUT, 'bonany_wide.jpg'), quality=74)
    small = np.stack([cv2.resize(np.clip((d + 4) / 8 * 255, 0, 255).astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA) for d in (stone, tar, dust)], 2)
    Image.fromarray(small.astype(np.uint8)).save(os.path.join(OUT, 'bonany_paving.webp'), lossless=True, quality=100, method=6)

    # trees, seen as dark crowns in the photo
    import around as lib
    lib.NEAR, lib.HALF = WIDE, -10
    raw = photo('bonany_trees.jpg', WIDE, 3600)
    seen = [(x + MID[0], y + MID[1], r) for x, y, r in crowns(raw)]
    free = walk.buffer(1.2)
    # the wood is closed: between the crowns that stand out there are lower holm oaks
    soft, r = cv2.GaussianBlur(raw, (0, 0), 4).astype(np.float32), np.random.default_rng(7)
    tree = cKDTree([t[:2] for t in seen])
    more = []
    for x in np.arange(-420, 420, 3.6):
        for y in np.arange(-420, 420, 3.6):
            a, b = x + r.uniform(-1.4, 1.4), y + r.uniform(-1.4, 1.4)
            c = soft[int((WIDE - b) * 2), int((WIDE + a) * 2)]
            if c.mean() < 112 and c[1] > c[0] - 1 and tree.query((a + MID[0], b + MID[1]))[0] > 2.6:
                more.append((a + MID[0], b + MID[1], r.uniform(1.5, 2.3)))
    print(len(more), 'more trees')
    seen += more
    seen = [t for t in seen if not contains_xy(free, t[0], t[1]) and not contains_xy(church.buffer(3), t[0], t[1])]
    ring = lambda r: [round(v * 100) for p in r.coords[:-1] for v in (p[0] - MID[0], p[1] - MID[1])]
    data = {
        'mid': MID, 'near': NEAR, 'cell': CELL, 'wide': WIDE, 'step': STEP, 'height': [int(v) for v in np.round(near * 100).ravel()], 'far': [int(v) for v in np.round(wide * 10).ravel()],
        'walk': [ring(walk.exterior)] + [ring(h) for h in walk.interiors],
        'trees': [round(v * 10) for x, y, r in seen for v in (x - MID[0], y - MID[1], r)],
    }
    with open(os.path.join(OUT, 'bonany.json'), 'w') as f:
        json.dump(data, f, separators=(',', ':'))
    print(len(seen), 'trees;', len(data['walk']), 'rings;', round(walk.area), 'm2 to walk on;', os.path.getsize(os.path.join(OUT, 'bonany.json')) // 1024, 'KB')
    for x, z in ((0, 1), (0, 15), (0, 30), (0, 47), (12, 5), (-15, 5), (18, -10)):
        X, Y = AT(x, z)
        print((x, z), near[int((Y - MID[1] + NEAR) / CELL), int((X - MID[0] + NEAR) / CELL)].round(2))
