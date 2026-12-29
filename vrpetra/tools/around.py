"""The land around the village: what one sees at the end of the streets and over the roofs.

Writes data/around.json (terrain in rings up to 50 km and more, each a larger copy of the edge of the village, trees, dry-stone walls and houses up to 1.8 km) and the aerial
photos data/around.jpg (1.8 km to each side) and data/hills.jpg (5 km on the left, 50 km on the right). Run build_data.py first,
because the first ring joins its terrain. Downloads about 25 MB to tools/cache/ the first time.
Sources: terrain model of the IGN with cells of 5, 25 and 200 m, aerial photo PNOA 2024, base map 1:5000 of the IDEIB (2018).
"""
import io
import json
import os
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
import requests
from PIL import Image
from pyproj import Transformer
from scipy import ndimage
from shapely.geometry import LineString, Polygon, box

from aerial import clear
from build_data import CEMETERY, LIMITS
from fetch_official import CACHE, PROJ, REST, extent, to_utm, to_utm30

WEST, SOUTH, EAST, NORTH = LIMITS
VILLAGE = box(*LIMITS)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
NEAR, MID, FAR = 1800, 5000, 50000
STEP = 10                                       # metres between the points of the first ring
WALLS = 1500                                    # walls further away than this cannot be seen
from_utm = Transformer.from_crs(25831, PROJ, always_xy=True).transform
SEA = np.array([92, 120, 138])


# ---------------------------------------------------------------- downloads
def saved(name, make):
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        make(path)
        print('downloaded', name)
    return path


def terrain(cell, reach):
    def make(path):
        x0, y0, x1, y1 = extent(reach, to_utm30)
        r = requests.get('https://servicios.idee.es/wcs-inspire/mdt', params=[
            ('service', 'WCS'), ('version', '2.0.1'), ('request', 'GetCoverage'), ('CoverageId', f'Elevacion25830_{cell}'),
            ('format', 'image/tiff'), ('subset', f'x({x0},{x1})'), ('subset', f'y({y0},{y1})')], timeout=200)
        r.raise_for_status()
        with open(path, 'wb') as f:
            f.write(r.content)
    im = Image.open(saved(f'around_{cell}.tif', make))
    z = np.nan_to_num(np.asarray(im).astype(float), nan=0)
    size, corner = im.tag_v2[33550][0], im.tag_v2[33922][3:5]

    def at(x, y):
        e, n = to_utm30(x, y)
        return ndimage.map_coordinates(np.maximum(z, 0), [(corner[1] - n) / size - 0.5, (e - corner[0]) / size - 0.5], order=1, mode='nearest')
    return at


def photo(name, reach, n, size):
    """An aerial photo turned to the axes of the model."""
    def make(path):
        whole = Image.new('RGB', (n * size, n * size))
        x0, y0, x1, y1 = extent(reach * 1.01)
        w, h = (x1 - x0) / n, (y1 - y0) / n

        def tile(t):
            i, j = t
            r = requests.get(REST + 'imatges/PNOA_2024_BAL_22_25cm/ImageServer/exportImage', params={
                'bbox': f'{x0 + i * w},{y1 - (j + 1) * h},{x0 + (i + 1) * w},{y1 - j * h}', 'bboxSR': 25831, 'imageSR': 25831,
                'size': f'{size},{size}', 'format': 'jpg', 'f': 'image'}, timeout=120)
            whole.paste(Image.open(io.BytesIO(r.content)).convert('RGB'), (i * size, j * size))
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(tile, [(i, j) for i in range(n) for j in range(n)]))
        quad = []
        for x, y in ((-reach, reach), (-reach, -reach), (reach, -reach), (reach, reach)):
            e, m = to_utm(x, y)
            quad += [(e - x0) / (x1 - x0) * n * size, (y1 - m) / (y1 - y0) * n * size]
        whole.transform((n * size, n * size), Image.QUAD, quad, Image.BILINEAR).save(path, quality=92)
    return np.asarray(Image.open(saved(name, make)))


def layer(name, number):
    def make(path):
        url = f'{REST}public/2021BTIB5000/MapServer/{number}/query'
        ids = requests.get(url, params={'f': 'json', 'geometry': ','.join(map(str, extent(NEAR + 100))), 'inSR': 25831,
                                        'geometryType': 'esriGeometryEnvelope', 'returnIdsOnly': 'true'}, timeout=90).json()['objectIds']
        out = []
        for k in range(0, len(ids), 200):
            r = requests.post(url, data={'f': 'json', 'objectIds': ','.join(map(str, ids[k:k + 200])), 'outSR': 25831, 'returnZ': 'true'}, timeout=90)
            out += r.json()['features']
        with open(path, 'w') as f:
            json.dump(out, f)
    with open(saved(name, make)) as f:
        return json.load(f)


# ---------------------------------------------------------------- terrain
def rings(core):
    """Rings around the detailed part: (scales, points of the first ring, heights)."""
    n, m = (EAST - WEST) // STEP, (NORTH - SOUTH) // STEP
    along, up = STEP * np.arange(n), STEP * np.arange(m)
    bx = np.concatenate([WEST + along, np.full(m, EAST), EAST - along, np.full(m, WEST)]).astype(float)
    by = np.concatenate([np.full(n, SOUTH), SOUTH + up, np.full(n, NORTH), NORTH - up]).astype(float)
    reaches = max(-WEST, -SOUTH, EAST, NORTH)
    middle = (-WEST - SOUTH + EAST + NORTH) / 4
    scales = [1.0]
    while scales[-1] * middle < FAR * 0.98:       # the rings lie closer together near the village
        scales.append(min(FAR * 0.99 / middle, scales[-1] * (1.03 if scales[-1] < 1.5 else 1.05 if scales[-1] < 16 else 1.035)))
    fine, wide, rough = terrain(5, 3600), terrain(25, 11000), terrain(200, 60000)
    cell = core['cell']
    grid = np.array(core['height']).reshape((NORTH - SOUTH) // cell + 1, (EAST - WEST) // cell + 1) / 100
    border = grid[((by - SOUTH) / cell).astype(int), ((bx - WEST) / cell).astype(int)]
    gap = border - fine(bx, by)
    base = np.median(gap)
    print('terrain differs at the first ring by', np.percentile(gap - base, [2, 50, 98]).round(2))
    out = []
    for k, s in enumerate(scales):
        reach = s * reaches
        at = fine if reach < 2500 else wide if reach < 7500 else rough
        if reach < 2500:
            h = at(bx * s, by * s)
        else:                                   # a crest between two points of the net should not get lost
            grow = (scales[min(k + 1, len(scales) - 1)] / s - 1) or 0.035
            part = np.array([at(bx * s * (1 + a * grow) - by * s * b * STEP / middle, by * s * (1 + a * grow) + bx * s * b * STEP / middle)
                             for a in (-0.4, -0.2, 0, 0.2, 0.4) for b in (-0.4, 0, 0.4)])
            h = part.mean(0) * 0.45 + part.max(0) * 0.55
        away = np.hypot(bx, by) * s
        h = h + base + (gap - base) * max(0, 1 - (s - 1) / 0.25) - away ** 2 / (2 * 6371000) * 0.87     # the earth is round
        out.append(h)
    return scales, np.array(out), lambda x, y: fine(x, y) + base


# ---------------------------------------------------------------- trees, walls and houses
def trees(image):
    """Crowns in the photo: dark and greener than the earth around them. Checked with the trees that the LiDAR measured."""
    k = len(image) / (2 * NEAR)
    r, g, b = [cv2.GaussianBlur(image, (0, 0), 0.4 * k)[..., i].astype(np.float32) for i in range(3)]
    dark = ((r + g + b) / 3 < 110) & (g - r > 0) & (g > b + 3)
    dark = ndimage.binary_opening(dark, iterations=1)
    deep = cv2.GaussianBlur(cv2.distanceTransform(dark.astype(np.uint8), cv2.DIST_L2, 5), (0, 0), 0.6 * k)
    top = (deep == cv2.dilate(deep, np.ones((int(3.2 * k) | 1,) * 2))) & (deep > 0.75 * k)
    out = []
    for j, i in np.argwhere(top):
        x, y = i / k - NEAR, NEAR - j / k
        if not (WEST - 4 < x < EAST + 4 and SOUTH - 4 < y < NORTH + 4):
            out.append((x, y, min(4.5, deep[j, i] / k * 1.25 + 0.3)))
    return out


def outside(shape):
    return shape.difference(VILLAGE)


def parts(g, kind):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == kind and not p.is_empty]


def walls():
    out = []
    for f in layer('around_walls.json', 15):
        for path in f['geometry'].get('paths', []):
            line = LineString([from_utm(p[0], p[1]) for p in path]).intersection(box(-WALLS, -WALLS, WALLS, WALLS))
            for p in parts(outside(line), 'LineString'):
                if p.length > 4:
                    out.append([round(v * 10) for q in p.simplify(1).coords for v in q[:2]])
    return out


def houses(ground):
    """[height in dm, light building or not, x, y, x, y ...] in dm. The base map has the height of each roof over the sea."""
    out = []
    with_base = float(np.median(ground(np.zeros(1), np.zeros(1)) - terrain(5, 3600)(np.zeros(1), np.zeros(1))))
    for f in layer('around_houses.json', 19):
        for ring in f['geometry'].get('rings', []):
            p = Polygon([from_utm(q[0], q[1]) for q in ring]).buffer(0)
            if p.is_empty or p.area < 12 or VILLAGE.contains(p.centroid) and not CEMETERY.contains(p.centroid) or max(map(abs, p.centroid.coords[0])) > NEAR - 20:
                continue
            for q in parts(p.simplify(0.4) if CEMETERY.contains(p.centroid) else outside(p.simplify(0.4)), 'Polygon'):
                x, y = np.array(q.exterior.coords)[:-1].T
                h = ring[0][2] + with_base - ground(x, y).min() if len(ring[0]) > 2 and ring[0][2] else 0
                light = 'ligera' in (f['attributes'].get('NOMBRE_OG') or '')
                out.append([round(10 * min(12, h if h > 2 else 3)), int(light)] + [round(v * 10) for c in zip(x, y) for v in c])
    return out


# ---------------------------------------------------------------- photos
def colours(near, core):
    """The photos in the colours of data/aerial.jpg, which has no haze."""
    small = clear(cv2.resize(near, (2048, 2048), interpolation=cv2.INTER_AREA))
    k = 2048 / (2 * NEAR)
    a, b, c, d = [int(v * k) for v in (NEAR + WEST, NEAR + EAST, NEAR - NORTH, NEAR - SOUTH)]
    ours = cv2.resize(core, (b - a, d - c), interpolation=cv2.INTER_AREA).astype(np.float32)
    rim = np.ones((d - c, b - a), bool)
    rim[30:-30, 30:-30] = False
    gain = np.median(ours[rim], 0) / np.median(small[c:d, a:b][rim], 0)
    print('gain of the photo', gain.round(2))
    Image.fromarray(np.clip(small * gain, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'around.jpg'), quality=76)
    both = []
    for im in (photo('around_mid.jpg', MID, 3, 1000), photo('around_far.jpg', FAR, 2, 1000)):
        im = cv2.resize(im, (1024, 1024), interpolation=cv2.INTER_AREA)
        sea = ndimage.binary_dilation(im.max(2) < 8, iterations=2)
        im = np.clip(clear(im) * gain, 0, 255)
        im[sea] = SEA
        both.append(im)
    Image.fromarray(np.hstack(both).astype(np.uint8)).save(os.path.join(OUT, 'hills.jpg'), quality=80)


if __name__ == '__main__':
    with open(os.path.join(OUT, 'petra.json')) as f:
        core = json.load(f)
    scales, height, ground = rings(core)
    near = photo('around_near.jpg', NEAR, 4, 1800)
    colours(near, np.asarray(Image.open(os.path.join(OUT, 'aerial.jpg')).convert('RGB')))
    seen, stone, built = trees(near), walls(), houses(ground)
    shapes = [Polygon(np.array(b[2:]).reshape(-1, 2) / 10).buffer(0.5) for b in built]
    from shapely import STRtree, points
    tree = STRtree(shapes)
    hit = set(tree.query(points([t[:2] for t in seen]), predicate='within')[0])
    seen = [t for i, t in enumerate(seen) if i not in hit]
    data = {
        'step': STEP, 'near': NEAR, 'mid': MID, 'far': FAR, 'scales': [round(s, 4) for s in scales],
        'height': [int(v) for v in np.round(height * 10).ravel()],
        'trees': [round(v * 10) for t in seen for v in t], 'walls': stone, 'houses': built,
    }
    with open(os.path.join(OUT, 'around.json'), 'w') as f:
        json.dump(data, f, separators=(',', ':'))
    print(len(scales), 'rings,', len(seen), 'trees,', len(stone), 'walls,', len(built), 'buildings; heights', height.min().round(), height.max().round(),
          '; roofs', np.percentile([b[0] / 10 for b in built], [10, 50, 90]))
