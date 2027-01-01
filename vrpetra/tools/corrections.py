#!/usr/bin/env python3
"""Corrections to data/petra.json and data/ground.webp after a check of the whole model against the aerial photo (PNOA 2024) and the
laser survey of 2024. Run it last, after build_data.py, enclose.py and setts.py; running it twice changes nothing more.

What it takes away: roads of the map that are a row of trees or a field, pools that are none, trees where the laser finds no plant.
What it moves: lamp posts in the roadway go to its edge. What it adds: palms, a house and trees seen by the laser. And it writes
the names of the streets the way the town council does.
"""
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', 'data')
with open(os.path.join(HERE, 'corrections.json')) as f:
    C = json.load(f)
with open(os.path.join(DATA, 'petra.json')) as f:
    d = json.load(f)
WEST, SOUTH, EAST, NORTH = d['limits']
near = lambda p, points, r: any(math.dist(p[:2], q[:2]) < r for q in points)

# --- the distance to the edge of the street in ground.webp, positive inside, 8 m over the 256 steps
with Image.open(os.path.join(DATA, 'ground.webp')) as im:
    ground = np.array(im)
K = ground.shape[1] / (EAST - WEST)
dot = lambda x, n: ((x - WEST) * K, (NORTH - n) * K)
depth = lambda: ground[:, :, 0] / 255 * 8 - 4
gone = [s for s in d['streets'] if s['k'] == 'unknown' and near((s['p'][0] / 100, s['p'][1] / 100), C['no_roads'], 0.5)]
if gone:
    street = depth()
    size = ground.shape[1], ground.shape[0]
    kept, lost, new = (Image.new('L', size) for _ in range(3))
    for s in d['streets']:
        p = [dot(s['p'][i] / 100, s['p'][i + 1] / 100) for i in range(0, len(s['p']) - 1, 2)]
        wide = 5.5 if s in gone else 9
        ImageDraw.Draw(lost if s in gone else kept).line(p, fill=1, width=round(2 * wide * K), joint='curve')
    for way in C['drives']:
        ImageDraw.Draw(new).line([dot(*p) for p in way['at']], fill=1, width=round(way['wide'] * K), joint='curve')
    lost, kept, new = (np.array(i, bool) for i in (lost, kept, new))
    # where only a wrong road runs, the street ends; the rest keeps its shape
    wrong = lost & ~kept
    inside = (street > 0) & ~wrong | new
    field = np.where(inside, distance_transform_edt(inside), -distance_transform_edt(~inside)) / K
    around = distance_transform_edt(~(wrong | new)) < 4 * K
    street = np.where(around, np.clip(field, -4, 4), street)
    ground[:, :, 0] = np.round((street + 4) / 8 * 255)
    Image.fromarray(ground).save(os.path.join(DATA, 'ground.webp'), lossless=True, quality=100, method=6)
    d['streets'] = [s for s in d['streets'] if s not in gone]
    # the grey of the road on the picture of the ground gives way to the field beside it
    with Image.open(os.path.join(DATA, 'aerial.jpg')) as im:
        photo = im.convert('RGB')
    k = photo.width / (EAST - WEST)
    for s in C['soil']:
        mask = Image.new('L', photo.size)
        ImageDraw.Draw(mask).polygon([((x - WEST) * k, (NORTH - n) * k) for x, n in s['at']], fill=255)
        box = mask.getbbox()
        box = box[0] - 8, box[1] - 8, box[2] + 8, box[3] + 8
        dx, dy = round(s['from'][0] * k), round(-s['from'][1] * k)
        photo.paste(photo.crop((box[0] + dx, box[1] + dy, box[2] + dx, box[3] + dy)), box[:2], mask.crop(box).filter(ImageFilter.GaussianBlur(2.5)))
    photo.save(os.path.join(DATA, 'aerial.jpg'), quality=78)

# --- kerb.webp is the distance to the edge of the blocks, pavement included; outside them is the roadway
with Image.open(os.path.join(DATA, 'kerb.webp')) as im:
    road = 4 - np.array(im)[:, :, 0] / 255 * 8


def aside(x, n, edge, reach=5):
    """The nearest place outside the roadway, `edge` metres from it."""
    u, v = dot(x, n)
    r = int(reach * K)
    i, j = np.mgrid[int(v) - r:int(v) + r + 1, int(u) - r:int(u) + r + 1]
    ok = (road[i, j] < -edge) & (ground[i, j, 2] / 255 * 8 - 4 < -0.2)
    if road[int(v), int(u)] < -edge or not ok.any():
        return x, n
    far = np.hypot(i + 0.5 - v, j + 0.5 - u)
    a = np.where(ok, far, 1e9).argmin()
    return WEST + (j.flat[a] + 0.5) / K, NORTH - (i.flat[a] + 0.5) / K


# --- pools, trees, palms, lamp posts
middle = lambda p: (sum(p[0::2]) / len(p) / 50, sum(p[1::2]) / len(p) / 50)
d['pools'] = [p for p in d['pools'] if not near(middle(p), C['no_pools'], 4)]
trees = [[*d['trees'][3 * i:3 * i + 3], t] for i, t in enumerate(d['tall'])]
trees = [t for t in trees if (t[3] or near((t[0] / 10, t[1] / 10), C['low_trees'], 4)) and not near((t[0] / 10, t[1] / 10), C['no_trees'], 0.8)]
for x, n, r, t in C['trees']:
    if not near((x * 10, n * 10), trees, 25):
        trees.append([round(x * 10), round(n * 10), round(r * 10), round(t * 10)])
d['trees'], d['tall'] = [v for t in trees for v in t[:3]], [t[3] for t in trees]
d['cypresses'] = C['cypresses']      # rows of tall cypresses: x, north, radius, height
palms = [(d['palms'][i] / 100, d['palms'][i + 1] / 100) for i in range(0, len(d['palms']), 2)]
palms = [p for p in palms if not near(p, C['no_palms'], 0.8)]
for p in C['palms']:
    p = tuple(p) if len(p) > 2 else aside(*p, 0.35, 3)      # a third value: it stands on an island in the road
    if not near(p, palms, 1.5):
        palms.append(p[:2])
d['palms'] = [round(v * 100) for p in palms for v in p]
posts = [(d['posts'][i] / 100, d['posts'][i + 1] / 100) for i in range(0, len(d['posts']), 2)]
posts = [aside(*p, 0.3) if near(p, C['posts_in_road'], 0.5) else p for p in posts]
for x, n, *to in C['posts_moved']:
    posts = [to if near(p, [(x, n)], 0.5) else p for p in posts]
d['posts'] = [round(v * 100) for p in posts for v in p]
d['gates'] = [g for g in d['gates'] if not near(((g[0] + g[2]) / 200, (g[1] + g[3]) / 200), C['no_gates'], 0.5)]
d['benches'] = [b for b in d['benches'] if not near(b[:2], C['no_benches'], 0.5)]

# --- outlines of the map that belong to another house, and houses that the maps do not have yet
d['buildings'] = [h for h in d['buildings'] if h['id'] not in C['no_houses']]
for b in C['houses']:
    d['buildings'] = [h for h in d['buildings'] if h['id'] != b['id']] + [b]

# --- parts of houses whose height or shape a photo from the street and the laser scan correct
for c in C['parts']:
    h = next(h for h in d['buildings'] if h['id'] == c['id'])
    h['v'] = h['v'][:len(h['v']) - sum(v in c.get('add', []) for v in h['v'])]
    for i, v in c['set'].items():
        h['v'][int(i)].update(v)
        h['v'][int(i)] = {k: w for k, w in h['v'][int(i)].items() if w is not None}
    h['v'] += c.get('add', [])

# --- names
name = lambda n: C['names'].get(n, n[:1].upper() + n[1:])
for s in d['streets']:
    if 'n' in s:
        s['n'] = name(s['n'])
        if not s['n']:
            del s['n']
d['signs'] = [[*s[:4], name(s[4])] for s in d['signs'] if name(s[4])]

with open(os.path.join(DATA, 'petra.json'), 'w') as f:
    json.dump(d, f, separators=(',', ':'), ensure_ascii=False)
print(len(gone), 'roads,', len(d['pools']), 'pools,', len(trees), 'trees,', len(palms), 'palms,', len(d['streets']), 'streets')
