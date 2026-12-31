"""Cuts the piece around the hotel out of the data of ../vrpetra: the hotel, the bank beside it and all houses round them, and the rest of
the village near by as plain blocks on coarse terrain.
Nothing is measured again here, so run it after the data of vrpetra changed:
python tools/crop.py"""
import json
import math
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
FROM, TO = os.path.join(HERE, '..', '..', 'vrpetra', 'data'), os.path.join(HERE, '..', 'data')
WEST, SOUTH, EAST, NORTH = LIMITS = [-150, -190, 50, 20]        # metres from the monument to Juniper Serra
OVER = 70                                                      # metres that a house may reach over the edge
STEP = 10                                                      # the squares of the terrain under the rest of the village


def read(name):
    with open(os.path.join(FROM, name), encoding='utf-8') as f:
        return json.load(f)


def write(name, data):
    with open(os.path.join(TO, name), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(name, os.path.getsize(os.path.join(TO, name)) // 1024, 'KB')


def pairs(flat, k=100):
    return [(flat[i] / k, flat[i + 1] / k) for i in range(0, len(flat) - 1, 2)]


def within(x, n, edge=0):
    return WEST - edge <= x <= EAST + edge and SOUTH - edge <= n <= NORTH + edge


def to_line(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t)


D = read('petra.json')
outline = lambda b: [p for v in b['v'] for p in pairs(v['p'])]
kept = [b for b in D['buildings'] if any(within(*p) for p in outline(b)) and all(within(*p, OVER) for p in outline(b))]
ids = {b['id'] for b in kept}
# the five houses that are the hotel now: src/hotel.js builds them, and the map still shows them
HOTEL = ('ace80d9e-2f21', '4173c0b4-13e3', '657d6f12-ee86', 'v588070', 'v588792')
for b in kept:
    if b['id'].startswith(HOTEL):
        b['k'] = 'hotel'
gone = [pairs(v['p']) for b in D['buildings'] if b['id'] not in ids for v in b['v'] if any(within(*p, 5) for p in pairs(v['p']))]

n, cell = round((D['limits'][2] - D['limits'][0]) / D['cell']) + 1, D['cell']
i0, j0 = (WEST - D['limits'][0]) // cell, (SOUTH - D['limits'][1]) // cell
wide, deep = (EAST - WEST) // cell + 1, (NORTH - SOUTH) // cell + 1


def inside(p, o):
    odd = False
    for (a, b), (c, d) in zip(o, o[1:] + o[:1]):
        if (b > p[1]) != (d > p[1]) and p[0] < (c - a) * (p[1] - b) / (d - b) + a:
            odd = not odd
    return odd


# a wall, fence or lamp stays if it is inside and does not belong to a house that was left out
free = lambda p: within(*p, -1) and not any(inside(p, o) for o in gone)
lines = lambda key: [w for w in D[key] if all(free(p) for p in pairs(w))]
walls = [i for i, w in enumerate(D['walls']) if all(free(p) for p in pairs(w))]
pave = [i for i, rings in enumerate(D['pavement']) if any(within(*p) for r in rings for p in pairs(r)) and all(within(*p) for p in pairs(rings[0]))]
trees = [i for i in range(0, len(D['trees']), 3) if within(D['trees'][i] / 10, D['trees'][i + 1] / 10, -3)]
flat = lambda key, k: [v for p in pairs(D[key], k) if within(*p, -1) for v in (round(p[0] * k), round(p[1] * k))]
by_wall = lambda key: [s for s in D[key] if within(s[0] / 100, s[1] / 100) and any(to_line((s[0] / 100, s[1] / 100), a, b) < 0.8 for h in kept for v in h['v'] for a, b in zip(pairs(v['p']), pairs(v['p'])[1:] + pairs(v['p'])[:1]))]

out = {
    'attribution': D['attribution'], 'origin': D['origin'], 'limits': LIMITS, 'core': LIMITS, 'cell': cell,
    'height': [D['height'][(j0 + j) * n + i0 + i] for j in range(deep) for i in range(wide)],
    'buildings': kept,
    'streets': [s for s in D['streets'] if any(within(*p, 5) for p in pairs(s['p']))],
    'pavement': [D['pavement'][i] for i in pave], 'paving': [D['paving'][i] for i in pave],
    'kerbs': [w for w in D['kerbs'] if all(within(*p) for p in pairs(w))],
    'walls': [D['walls'][i] for i in walls], 'wallHeights': [D['wallHeights'][i] for i in walls],
    'fences': lines('fences'), 'gates': lines('gates'), 'hedges': [],
    'signs': by_wall('signs'), 'lamps': by_wall('lamps'), 'posts': flat('posts', 100), 'poles': flat('poles', 100),
    'trees': [v for i in trees for v in D['trees'][i:i + 3]], 'tall': [D['tall'][i // 3] for i in trees], 'palms': flat('palms', 100),
    'pools': [p for p in D['pools'] if all(within(*q) for q in pairs(p))], 'benches': [b for b in D['benches'] if within(b[0], b[1])],
    'plazas': [p for p in D['plazas'] if any(within(*q) for q in pairs(p))], 'fields': [], 'churchyard': D['churchyard'], 'churchBox': D['churchBox'],
    'setts': [s for s in D['setts'] if all(within(*p) for p in pairs(s[1:]))], 'settLines': [s for s in D['settLines'] if within(s[2] / 100, s[3] / 100)], 'cypresses': [c for c in D['cypresses'] if within(c[0], c[1])],
}
write('canrey.json', out)
print('made by hand:', [(b['k'], b['id']) for b in kept if b.get('k')])
print(len(kept), 'houses,', len(gone), 'parts left out;', {k: len(v) for k, v in out.items() if isinstance(v, list)})

F = read('facades.json')
own = {b['id'] for b in kept if b.get('k') == 'hotel'}
ids -= own
write('facades.json', {
    'houses': {k: v for k, v in F['houses'].items() if k in ids}, 'tones': {k: v for k, v in F['tones'].items() if k in ids}, 'doubtful': [],
    'fronts': [{**f, 'e': [e for e in f['e'] if e[0] in ids]} for f in F['fronts'] if any(e[0] in ids for e in f['e'])],
})
write('overrides.json', {k: v for k, v in read('overrides.json').items() if k in ids})
write('fronts.json', [f for f in read('fronts.json') if f.get('house') in ids])

# --- the pictures of the ground
for name in ['ground.webp', 'kerb.webp', 'aerial.jpg']:
    im = Image.open(os.path.join(FROM, name)).convert('RGB')
    kx, ky = im.width / (D['limits'][2] - D['limits'][0]), im.height / (D['limits'][3] - D['limits'][1])
    box = [(WEST - D['limits'][0]) * kx, (D['limits'][3] - NORTH) * ky, (EAST - D['limits'][0]) * kx, (D['limits'][3] - SOUTH) * ky]
    size = (round(box[2] - box[0]), round(box[3] - box[1]))
    im = im.resize(size, Image.LANCZOS, box=box) if name == 'aerial.jpg' else im.crop([round(v) for v in box])
    if name == 'aerial.jpg':
        im.save(os.path.join(TO, name), quality=88)
    else:
        im.save(os.path.join(TO, name), lossless=True, quality=100, method=6)
    print(name, im.size, os.path.getsize(os.path.join(TO, name)) // 1024, 'KB')

# --- the village around: outline, foot, top and colour of the roof of every other house, heights every STEP metres, the aerial photo
W, S, E, N = FAR = D['limits']
away = lambda x, y: math.hypot(max(WEST - x, 0, x - EAST), max(SOUTH - y, 0, y - NORTH))
area = lambda p: abs(sum(a * d - b * c for (a, b), (c, d) in zip(p, p[1:] + p[:1]))) / 2
top = lambda x, y: D['height'][(y - D['limits'][1]) // cell * n + (x - D['limits'][0]) // cell]
foot = lambda p: min(top(max(W, min(E, round(x))), max(S, min(N, round(y)))) for x, y in p)
blocks = []
ids |= own
for b in D['buildings']:
    if b['id'] in ids:
        continue
    for v in b['v']:
        p = pairs(v['p'])
        if area(p) < (4 if away(*p[0]) < 150 else 20):         # sheds that nobody can see from here
            continue
        blocks.append([[round(q * 10) for xy in p for q in xy], foot(p), v.get('t', foot(p) + 600), v.get('q', 'b0a294')])
write('village.json', {'limits': FAR, 'step': STEP, 'height': [top(x, y) for y in range(S, N + 1, STEP) for x in range(W, E + 1, STEP)], 'blocks': blocks,
    'trees': [[*D['trees'][i:i + 3], D['tall'][i // 3]] for i in range(0, len(D['trees']), 3) if 3 < away(D['trees'][i] / 10, D['trees'][i + 1] / 10) < 260]})
im = Image.open(os.path.join(FROM, 'aerial.jpg')).convert('RGB')
im = im.resize((1232, 1694), Image.LANCZOS)
im.save(os.path.join(TO, 'village.jpg'), quality=80)
print(len(blocks), 'blocks; village.jpg', os.path.getsize(os.path.join(TO, 'village.jpg')) // 1024, 'KB')
