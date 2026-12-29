"""The bed of the old railway between the Centre d'Art and Camí de Son Fogó, with the ramps that lead up to the streets beside
it, from the PNOA-LiDAR points of 2024 (CC BY 4.0 scne.es). The terrain has a point every 5 metres, too few for its retaining
walls, so this piece gets rows of its own. Writes them into data/petra.json as `bed`: [metres along the bed, places across it
from south to north, heights there], all in centimetres. Needs the same files in cache/ as lidar.py. Run it after build_data.py."""
import glob, json, math, os
import laspy
import numpy as np
from build_data import CACHE, HALF, HERE, PROJ
from official import Official

DATA = os.path.join(HERE, '..', 'data', 'petra.json')
P0, U = (325.27, 137.43), (0.56835, -0.82278)       # a point in the middle of the bed and its direction; src/world.js has them too
MAP = 0.6                                           # metres between the survey and the houses of the map, across the bed
ZERO, BED = 97.31, 97.28                            # heights above the sea of the model's zero and of the bed
FROM, TO = 150, 350
with open(DATA) as f:
    data = json.load(f)
(WEST, SOUTH, EAST, _), H = data['limits'], data['height']
N = round((EAST - WEST) / data['cell']) + 1


def coarse(s, d):
    x, y = P0[0] + U[0] * s - U[1] * d, P0[1] + U[1] * s + U[0] * d
    fx, fy = (x - WEST) / data['cell'], (y - SOUTH) / data['cell']
    i, j = int(fx), int(fy); u, v = fx - i, fy - j
    a, b, c, e = H[j * N + i], H[j * N + i + 1], H[(j + 1) * N + i], H[(j + 1) * N + i + 1]
    return (a + (b - a) * u + (c - a) * v if u + v <= 1 else e + (c - e) * (1 - u) + (b - e) * (1 - v)) / 100


official, points = Official(CACHE, PROJ, HALF), []
for f in glob.glob(os.path.join(CACHE, '*510-438*.laz')):
    with laspy.open(f) as r:
        for c in r.chunk_iterator(3_000_000):
            e, n = np.asarray(c.x), np.asarray(c.y)
            m = (e - 509631 > 300) & (e - 509631 < 600) & (abs(n - 4384965) < 260) & (np.asarray(c.classification) == 2)
            x, y = official.to_xy(e[m], n[m])
            x, y = x - P0[0] - MAP * U[1], y - P0[1] + MAP * U[0]
            points.append(np.stack([x * U[0] + y * U[1], -x * U[1] + y * U[0], np.asarray(c.z)[m]], 1))
points = np.concatenate(points)

line = lambda *knots: lambda s: float(np.interp(s, [k[0] for k in knots], [k[1] for k in knots]))
# the wall towards the street, and the inner side of the ramps
outer = line((150, -5.2), (224.3, -5.15), (224.5, -4.95), (240, -4.6), (252, -4.35), (262, -4.2), (276, -4.0), (290, -3.85), (300, -3.7), (310, -3.55), (320, -3.4), (330, -3.2), (350, -3.1))
inner = line((150, -4.5), (170, -4.5), (200, -3.5), (224.5, -3.5), (256, -1.75), (277, -1.75), (290, -2.4), (350, -2.4))
# metres above the bed: the ramps at Carrer de la Pagesia, at Carrer dels Fideus and further on, and the end of the bed itself
ramp = line((154, 0), (156, .07), (158, .15), (160, .31), (162, .5), (164, .65), (165, .65), (165.2, 0), (200.5, 0), (202, .07), (204, .26), (206, .45), (208, .59), (210, .77), (212, .87), (214, .99),
            (216, 1.14), (218, 1.33), (220, 1.47), (222, 1.61), (224.3, 1.61), (224.5, 0), (255, .03), (260, .13), (261, .24), (264, .72), (268, 1.34), (270, 1.63), (271, 1.68), (276.1, 1.65), (276.3, 0))
end = line((326, 0), (338, .75), (350, .79))


def ground(s, d, wide=1.5):
    m = (abs(points[:, 0] - s) < wide) & (abs(points[:, 1] - d) < 0.3)
    return float(np.median(points[m, 2])) - ZERO if m.sum() > 3 else np.nan


def column(place, low=-math.inf):
    """Heights along the bed at a distance from it, with the gaps under cars and trees filled in."""
    v = np.array([ground(s, place(s)) if s > low else np.nan for s in ROWS]); ok = ~np.isnan(v)
    v = np.interp(ROWS, np.array(ROWS)[ok], v[ok])
    return [float(np.median(v[max(0, i - 2):i + 3])) for i in range(len(v))]


ROWS = sorted({*map(float, range(FROM, TO + 1)), 165.2, 224.3, 224.5, 276.1, 276.3})
street = [column(p, 214) for p in (lambda s: -8.5, lambda s: -7, lambda s: outer(s) - 0.35)]
bank = [column(lambda s, d=d: d) for d in (3, 4.2, 5.2, 5.6, 7.4)]
rows = []
for i, s in enumerate(ROWS):
    up, side = BED - ZERO + end(s), s > 213
    d = [-9.6, -8.5, -7, outer(s) - 0.1] if side else [-5.4, -5.38, -5.35, -5.3]
    z = [coarse(s, d[0])] + [street[k][i] if side else coarse(s, d[k + 1]) for k in range(3)]
    slope = max(up, up + ramp(s))
    d += [outer(s) + 0.1, inner(s) - 0.1, inner(s) + 0.1, -1.2, 2.0, 3, 4.2, 5.2, 5.6, 7.4, 9.2]
    z += [slope, slope, up, up, up] + [max(up, b[i]) if s < 330 else b[i] for b in bank] + [coarse(s, 9.2)]
    if s > 326 and s < 338: z[-6] = max(up, z[-6])
    k = min(1, (s - FROM) / 2, (TO - s) / 4)           # at both ends the rows meet the terrain
    z = [coarse(s, a) * (1 - k) + b * k for a, b in zip(d, z)]
    rows.append([round(s * 100)] + [round(a * 100) for a in d] + [round(a * 100) for a in z])
data['bed'] = rows
with open(DATA, 'w') as f:
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
for r in rows[::12]: print(r)
