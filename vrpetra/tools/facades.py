#!/usr/bin/env python3
"""Turns the notes in readings.txt into data/facades.json: which doors and windows go in which wall.

readings.txt has one line per property: its cadastral reference and what its street front looks like in
the photo that the Catastro publishes of it (see readme.md for the letters). Walls without a note get
the front of a similar house nearby, marked "g" for guessed.

Run it after build_data.py:  python3 tools/facades.py
"""
import collections
import json
import math
import os
import random

from pyproj import Transformer
from shapely.geometry import Point, Polygon
from shapely.strtree import STRtree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TO_VILLAGE = Transformer.from_crs(25831, '+proj=tmerc +lat_0=39.6143884 +lon_0=3.1121998 +ellps=GRS80', always_xy=True).transform
CENTRE, SQUARE = (33, -20), 46         # the square, where the houses were modelled one by one
WIDTH = dict(zip('GMASOPaDRBLWwn', (2.2, 2.2, 2.0, 1.6, 1.5, 1.2, 1.2, 1.0, 1.0, 1.1, 1.0, 0.8, 0.7, 0.4)))   # narrowest, in metres


def load(*path):
    with open(os.path.join(ROOT, *path)) as f:
        return json.load(f)


def readings():
    out = {}
    with open(os.path.join(HERE, 'readings.txt')) as f:
        for line in f:
            line = line.split('#')[0].split()
            if not line:
                continue
            ref, wall, shutters, base, rows = line[:5]
            rows = [r.split('|') for r in rows.split('/')]
            parts = max(len(r) for r in rows)
            fronts = [[r[k] if k < len(r) else '' for r in rows] for k in range(parts)]
            out[ref] = {'pots': 'pots' in line[5:], 'style': wall + shutters + base, 'fronts': [tidy(f) for f in fronts]}
    return out


def tidy(rows):
    """Rows from the ground up, without empty floors on top. None when that front is not in the photo."""
    while rows and not rows[-1].strip('.'):
        rows = rows[:-1]
    return rows or None


class Village:
    def __init__(self):
        data = load('data', 'petra.json')
        self.half, self.cell, self.height = data['half'], data['cell'], data['height']
        self.buildings = {b['id']: b for b in data['buildings'] if not b.get('k')}
        self.seen = load('data', 'overrides.json')
        self.found = load('tools', 'numbers.json')         # houses that are missing from the plots of the map
        self.plots, self.years = [], {}
        for f in load('tools', 'cache', 'plots.json'):
            self.years[f['attributes']['ref_catast']] = f['attributes']['antigu']
            ring = [TO_VILLAGE(*c[:2]) for c in f['geometry']['rings'][0]]
            self.plots.append((f['attributes']['ref_catast'], Polygon(ring).buffer(0)))
        for ref, ring in load('tools', 'plots.json').items():         # traced from the town plan of 2024
            self.plots.append((ref, Polygon(ring).buffer(0)))
        self.tree = STRtree([p for _, p in self.plots])
        self.built = STRtree([Polygon(points(v)).buffer(0) for b in self.buildings.values() for v in b['v']])

    def plot_at(self, x, y):
        k = Point(x, y)
        for j in self.tree.query(k):
            if self.plots[j][1].contains(k):
                return self.plots[j][0]
        return None

    def street_walls(self):
        """{plot, or building when the plot is unknown: [(building, part, wall, from, to)]}"""
        out = collections.defaultdict(list)
        for b in self.buildings.values():
            for vi, v in enumerate(b['v']):
                p = points(v)
                if v.get('s'):
                    continue
                for i, a in enumerate(p):
                    q = p[(i + 1) % len(p)]
                    length = math.dist(a, q)
                    if v['e'][i] != 's' or length < 1:
                        continue
                    # a point 1.2 m inside the wall
                    x = (a[0] + q[0]) / 2 - (q[1] - a[1]) / length * 1.2
                    y = (a[1] + q[1]) / 2 + (q[0] - a[0]) / length * 1.2
                    out[self.plot_at(x, y) or self.found.get(b['id'], b['id'])].append((b['id'], vi, i, a, q))
        return out

    def floors(self, walls):
        return max(self.floors_of(self.buildings[w[0]]['v'][w[1]], w[3]) for w in walls)

    def floors_of(self, v, at):
        tall = self.tall(v, at)
        return v.get('f') or (min(4, max(1, round((tall - 0.6) / 3))) if tall else 2)

    def tall(self, v, at):
        """Measured height above the street in metres, or None."""
        if 't' not in v:
            return None
        n = round(2 * self.half / self.cell) + 1
        i, j = round((at[0] + self.half) / self.cell), round((at[1] + self.half) / self.cell)
        ground = self.height[min(max(j, 0), n - 1) * n + min(max(i, 0), n - 1)] / 100
        return v['t'] / 100 - ground

    def doubt(self, g, rows):
        """Some photos of the Catastro show another house. Why this one does not fit the measured front."""
        parts = [(self.buildings[w[0]]['v'][w[1]], w[3]) for w in g['walls']]
        tall = max((self.tall(v, at) or 0 for v, at in parts), default=0)
        low = len(rows) > 1 and not set(rows[-1]) - set('wnO.')
        floors = len(rows) - (0.35 if low else 0)
        if tall and tall < floors * 2.2 and max(v.get('f') or 0 for v, _ in parts) < len(rows):
            return f'the photo shows {len(rows)} floors, the measured height is {tall:.1f} m'
        if tall > floors * 3.4 + 4:
            return f'the photo shows {len(rows)} floor{"s" if len(rows) > 1 else ""}, the measured height is {tall:.1f} m'
        need = max(sum(WIDTH.get(c, 0) for c in r) for r in rows)
        if need > g['span'] * 1.15:
            return f'the doors and windows in the photo need {need:.0f} m, the wall is {g["span"]:.1f} m long'
        return None

    def view(self, g):
        """A place on the street to look at a front from: metres east and north, and the direction."""
        w = max(g['walls'], key=lambda w: math.dist(w[3], w[4]))
        a = math.atan2(w[4][1] - w[3][1], w[4][0] - w[3][0])
        x, y = [(w[3][k] + w[4][k]) / 2 for k in (0, 1)]
        out = [(x + math.sin(a) * d, y - math.cos(a) * d) for d in (2, 2.5, 3, 3.5, 4, 5, 6, 7)]
        free = 0
        while free < len(out) - 1 and not self.built.query(Point(out[free + 1]).buffer(0.6), 'intersects').size:
            free += 1
        return [round(k, 1) for k in out[free]] + [round(-math.degrees(a)) % 360]

    def clash(self, walls, style):
        """The same house was also seen in a street photo of Mapillary, with shutters of another colour."""
        for w in walls:
            seen = self.seen.get(w[0], {}).get('shutters')
            if seen in ('green', 'brown') and (seen == 'green') != (style[1] in 'gl'):
                return f'the shutters in the photo have another colour than on Mapillary ({seen})'
        return None


def points(v):
    return [(v['p'][i] / 100, v['p'][i + 1] / 100) for i in range(0, len(v['p']), 2)]


def fronts(walls):
    """Joins walls that look the same way into fronts, the longest first."""
    groups = []
    for w in walls:
        a = math.degrees(math.atan2(w[4][1] - w[3][1], w[4][0] - w[3][0]))
        for g in groups:
            if abs((a - g['angle'] + 180) % 360 - 180) < 30:
                g['walls'].append(w)
                break
        else:
            groups.append({'angle': a, 'walls': [w]})
    for g in groups:
        w = max(g['walls'], key=lambda w: math.dist(w[3], w[4]))
        a = math.atan2(w[4][1] - w[3][1], w[4][0] - w[3][0])
        along = lambda p: p[0] * math.cos(a) + p[1] * math.sin(a)
        g['walls'].sort(key=lambda w: along(w[3]))
        low = min(along(w[3]) for w in g['walls'])
        g['span'] = max(along(w[4]) for w in g['walls']) - low
        g['len'] = sum(math.dist(w[3], w[4]) for w in g['walls'])
        g['at'] = [along(w[3]) - low for w in g['walls']]
        g['mid'] = [sum(w[3][k] + w[4][k] for w in g['walls']) / 2 / len(g['walls']) for k in (0, 1)]
    return sorted(groups, key=lambda g: -g['len'])


def match(groups, seen, floors):
    """Pairs the fronts in a photo, from left to right, with those of the plot."""
    known = [k for k, f in enumerate(seen) if f]
    if len(seen) > 1 and len(groups) > 1:
        best = None
        for g in groups:
            for h in groups:
                turn = (h['angle'] - g['angle']) % 360          # the next wall round a corner
                if g is not h and 25 < turn < 155 and (best is None or g['len'] + h['len'] > best[0]):
                    best = g['len'] + h['len'], g, h
        if best and len(known) > 1:
            return [(best[1], seen[known[0]]), (best[2], seen[known[1]])]
    if not known:
        return []
    # a plot between two streets has two long fronts: the photo shows the one with as many floors
    rows = seen[known[0]]
    long = [g for g in groups if g['len'] > 0.6 * groups[0]['len']]
    return [(min(long, key=lambda g: abs(floors(g['walls']) - len(rows))), rows)]


def main():
    village, notes = Village(), readings()
    done, todo, styles, tones = [], [], {}, {}
    colours = load('tools', 'colours.json')              # measured in the photos, see colours.py
    count, doubtful = collections.Counter(), []
    kept = keep_square(village)
    for key, walls in village.street_walls().items():
        walls = [w for w in walls if w[0] not in kept]
        if not walls:
            continue
        groups, note = fronts(walls), notes.get(key)
        year = village.buildings[walls[0][0]].get('y') or village.years.get(key)
        pairs = match(groups, note['fronts'], village.floors) if note else []
        doubts = [(g, village.doubt(g, rows) or village.clash(walls, note['style'])) for g, rows in pairs]
        if any(why for _, why in doubts):
            g, why = next(d for d in doubts if d[1])
            doubtful.append({'ref': key, 'house': g['walls'][0][0], 'view': village.view(g), 'why': why})
            pairs, note = [], None
            count['photo that does not fit'] += 1
        for g, rows in pairs:
            done.append({**g, 'tone': colours.get(key), 'year': year, 'pots': note['pots'], 'style': note['style'], 'rows': rows, 'floors': village.floors(g['walls'])})
        count['photo' if pairs else 'plot without photo' if len(key) == 14 and '-' not in key else 'no plot'] += 1
        for g in groups:
            if not any(g is h for h, _ in pairs):
                todo.append({**g, 'year': year, 'style': note and note['style'], 'floors': village.floors(g['walls'])})
        if note:
            for w in walls:
                styles.setdefault(w[0], note['style'])
                tones.setdefault(w[0], colours.get(key))

    # the rest: a similar front nearby, of about the same age, not the same one twice in a row
    rnd, used = random.Random(1), []
    for t in todo:
        near = []
        for d in done:
            stretch = d['span'] / max(t['span'], 1)
            if not 0.7 < stretch < 1.4 and t['span'] > 3.5:
                continue
            far = math.dist(d['mid'], t['mid'])
            again = sum(1 for o, m in used if o is d and math.dist(m, t['mid']) < 90)
            age = min(60, abs(d['year'] - t['year'])) if d['year'] and t['year'] else 0
            near.append((far + age + 60 * abs(d['floors'] - t['floors']) + 80 * abs(stretch - 1) + 150 * again + 25 * rnd.random(), id(d), d))
        d = min(near)[2] if near else None
        if not d:
            count['walls left to the rules'] += 1
            continue
        used.append((d, t['mid']))
        done_rows = d['rows'][:max(1, t['floors'])]
        t.update(rows=done_rows, style=t['style'] or d['style'], guess=True)
        for w in t['walls']:
            if w[0] not in styles:
                styles[w[0]], tones[w[0]] = t['style'], d['tone']

    out = []
    for g in done + [t for t in todo if t.get('rows')]:
        f = {'w': g['style'], 'r': g['rows'], 'l': round(g['span'], 2),
             'e': [[w[0], w[1], w[2], round(at, 2)] for w, at in zip(g['walls'], g['at'])]}
        if g.get('guess'):
            f['g'] = 1
        if g.get('pots'):
            f['p'] = 1
        out.append(f)
    with open(os.path.join(ROOT, 'data', 'facades.json'), 'w') as f:
        f.write('{"houses":' + json.dumps(styles, separators=(',', ':')) + ',\n"tones":' + json.dumps({k: v for k, v in tones.items() if v}, separators=(',', ':')) + ',\n"doubtful":' + json.dumps([[d['house'], *d['view'], d['why']] for d in doubtful]) + ',\n"fronts":[\n')
        f.write(',\n'.join(json.dumps(k, separators=(',', ':')) for k in out) + '\n]}\n')
    with open(os.path.join(HERE, 'doubtful.json'), 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(d) for d in doubtful) + '\n]\n')
    metres = collections.Counter()
    for f, g in zip(out, done + [t for t in todo if t.get('rows')]):
        metres['guess' if 'g' in f else 'photo'] += g['len']
    print(dict(count), {k: round(v) for k, v in metres.items()}, 'metres;', len(out), 'fronts')


def keep_square(village):
    """Houses around the square and those with a sign, already modelled one by one in overrides.json."""
    out = {f['house'] for f in load('data', 'fronts.json')}
    for i, o in load('data', 'overrides.json').items():
        b = village.buildings.get(i)
        if b and 'face' in o:
            p = points(b['v'][0])
            if math.hypot(p[0][0] - CENTRE[0], p[0][1] - CENTRE[1]) < SQUARE:
                out.add(i)
    return out


if __name__ == '__main__':
    main()
