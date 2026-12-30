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
import re

from pyproj import Transformer
from shapely.geometry import Point, Polygon
from shapely.strtree import STRtree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TO_VILLAGE = Transformer.from_crs(25831, '+proj=tmerc +lat_0=39.6143884 +lon_0=3.1121998 +ellps=GRS80', always_xy=True).transform
EAVES = 5.35, 7.9, 10.7                # walls higher than this usually have 2, 3 and 4 floors (from the photos)
DOORS = 'DRPAaGMS'
WINDOWS = 'Wwn'
FACES = dict(n=180, nw=225, w=270, sw=315, s=0, se=45, e=90, ne=135)      # direction of a wall whose front faces that way
WIDTH = dict(zip('GMASOPaDRBLWwn', (2.2, 2.2, 2.0, 1.6, 1.5, 1.2, 1.2, 1.0, 1.0, 1.1, 1.0, 0.8, 0.7, 0.4)))   # narrowest, in metres

MARK = re.compile(r'([LO]+|[A-Za-z])([\d.]+)(?:-([\d.]+))?(?::([\d.]+)x([\d.]+)(?:@([\d.]+))?)?(?:=(\S+))?')   # a word of neighbours.txt
PANE = r'\d[a-z]?[A-Z]?'            # a word of windows.txt: size, state and colour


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
            out[ref] = {'pots': 'pots' in line[5:], 'style': wall + shutters + base, 'levels': len(rows), 'fronts': [tidy(f) for f in fronts]}
    return out


def doors():
    """{plot: [style, colour and size of each door, from left to right]}, see doors.txt."""
    with open(os.path.join(HERE, 'doors.txt')) as f:
        lines = [line.split('#')[0].split() for line in f]
    return {line[0]: line[1:] for line in lines if line}


def doors_of(rows, found):
    """Takes the doors on the ground floor of a front from the list of its house."""
    n = sum(c in DOORS for c in rows[0]) if rows else 0
    mine = [found.pop(0) if found else '~' for _ in range(n)]
    return ' '.join(mine) if set(mine) - {'~'} else None


def balconies():
    """{plot: [railing and form of each balcony, terrace and porch, from left to right]}, see balconies.txt."""
    with open(os.path.join(HERE, 'balconies.txt')) as f:
        lines = [line.split('#')[0].split() for line in f]
    return {line[0]: line[1:] for line in lines if line}


def balconies_of(rows, found):
    """Takes the balconies of a front from the list of its house."""
    n = sum(len(re.findall('B|L+|O+', r)) for r in rows or [])
    mine = [found.pop(0) for _ in range(min(n, len(found)))]
    return ' '.join(mine) if n and len(mine) == n else None


def windows():
    """{plot: [(rows of marks, framed or not) for each front that was read]}, see windows.txt."""
    out = {}
    with open(os.path.join(HERE, 'windows.txt')) as f:
        for line in f:
            line = line.split('#')[0].split()
            if line:
                ref, fronts, frame = line
                out[ref] = [(['' if r == '-' else r for r in k.split('/')], frame == 'f') for k in fronts.split('|')]
    return out


def windows_of(rows, noted):
    """The marks of a front, floor by floor, if they still go with its letters in readings.txt."""
    if not noted:
        return None
    marks = noted[0] + [''] * (len(rows) - len(noted[0]))
    if any(len(re.findall(PANE, m)) != sum(c in WINDOWS for c in r) for m, r in zip(marks, rows)):
        return None
    return '/'.join(marks), int(noted[1])


def places():
    """{plot: [(ends of the front, slant, edge, band, rows of places) for each front that was read]}, see places.txt."""
    out = {}
    with open(os.path.join(HERE, 'places.txt')) as f:
        for line in f:
            line = line.split('#')[0].strip()
            if line:
                ref, fronts = line.split(' ', 1)
                out[ref] = []
                for k in fronts.split('|'):
                    left, right, slant, edge, band, *rows = k.split(maxsplit=5)
                    out[ref].append((float(left), float(right), float(slant) / 100, edge, int(band), [r.split() for r in rows[0].split('/')] if rows else []))
    return out


def places_of(rows, noted):
    """The place of each opening of a front as a share of its length: one number for each letter, and two for a row of L or O."""
    if not noted:
        return None
    left, right, slant, _, _, seen = noted
    out = []
    for n, row in enumerate(rows):
        units = [(m.group(), m.start(), m.end()) for m in re.finditer(r'L+|O+|[^.LO]', row)]
        marks = [k for k in seen[n] if k != '-'] if n < len(seen) else ['?'] * len(units)
        if len(marks) != len(units):
            return None
        share = [1.5 if c in 'GMASO' else 0.8 if c == '.' else 1 for c in row]
        even = lambda i: sum(share[:i]) / sum(share)           # where it would be if all took the same room
        known, found = [(0, 0)], []
        for (_, a, b), mark in zip(units, marks):
            ends = []
            for k in mark.split('-') if mark != '?' else []:
                u = min(1, max(0, (float(k) - left) / (right - left)))
                ends.append(u / (u + (1 - u) * slant) if u else 0)      # what is nearer looks wider in the photo
            found.append(ends)
            for at, k in zip([even(a), even(b)] if len(ends) > 1 else [(even(a) + even(b)) / 2], ends):
                known.append((at, max(k, known[-1][1])))
        known.append((1, 1))

        def between(x):
            """A hidden one goes between its neighbours."""
            (a, u), (b, v) = next((p, q) for p, q in zip(known, known[1:]) if q[0] >= x)
            return u + (v - u) * (x - a) / (b - a) if b > a else u
        for (c, a, b), ends in zip(units, found):
            if c[0] in 'LO':
                ends[:] = ends if len(ends) > 1 else [between(even(a)), between(even(b))]
            elif not ends:
                ends.append(between((even(a) + even(b)) / 2))
        out.append(found)
    return out


def sizes():
    """{plot: {front that was read: [[place, width, height, foot] or None of each opening]}}, see measure.py."""
    return load('tools', 'sizes.json')


def in_line(rows, front, length, real):
    """Windows nearly above each other are above each other: places noted by eye are only good to a hand or two."""
    single = sorted((k[0], n, i) for n, row in enumerate(rows) for i, k in enumerate(row) if len(k) == 1)
    group = []
    for x, n, i in single + [(9, 9, 0)]:
        if group and (x - group[0][0]) * length > (0.12 if n < 9 and real[n][i] and real[group[0][1]][group[0][2]] else 0.55) or any(n == g[1] for g in group):
            for _, m, j in group:
                rows[m][j] = [sum(g[0] for g in group) / len(group)]
            group = []
        group.append((x, n, i))
    for row, letters, known in zip(rows, front, real):
        size = [(z[1] if z else WIDTH[m.group()[0]]) / length for z, m in zip(known, re.finditer(r'L+|O+|[^.LO]', letters))]
        for _ in range(12):                                    # those that touch are moved apart, half the way each
            for i, k in enumerate(row):
                if len(k) == 1 and size[i] < 1:
                    k[0] = min(1 - size[i] / 2 - 0.15 / length, max(size[i] / 2 + 0.15 / length, k[0]))
            for i in range(len(row) - 1):
                a, b = row[i], row[i + 1]
                lack = (0.25 / length + (size[i] / 2 if len(a) == 1 else 0) + (size[i + 1] / 2 if len(b) == 1 else 0)) - (b[0] - a[-1])
                if lack > 1e-4:
                    if len(a) == 1:
                        a[0] -= lack if len(b) > 1 else lack / 2
                    if len(b) == 1:
                        b[0] += lack if len(a) > 1 else lack / 2
    return '/'.join(' '.join('-'.join(str(round(min(1, max(0, v)) * 1000)) for v in k) for k in row) for row in rows)


def as_text(real):
    """Width, height and foot of each opening in centimetres, floor by floor."""
    return '/'.join(' '.join(','.join(str(round(v * 100)) for v in z[1:] if v is not None) if z else '-' for z in r) for r in real)


def watched():
    """What the videos of TVPetra and the photos of the houses on the edge of the town show: {plot: [(direction the front
    faces, style, rows, doors, balconies)]}, and the plots whose photo a video confirms."""
    out, sure = collections.defaultdict(list), set()
    for name in ('videos.txt', 'edges.txt'):
        with open(os.path.join(HERE, name)) as f:
            for line in f:
                line = line.split('#')[0].split()
                if len(line) == 2:
                    sure.add(line[0])
                elif line:
                    ref, faces, wall, shutters, base, rows, *more = line
                    more = {w[0]: w[2:].replace(',', ' ') for w in more}
                    out[ref].append((FACES[faces], wall + shutters + base, tidy(rows.split('/')) or ['.'], more.get('d'), more.get('b')))
    return out, sure


def nearby():
    """What the photos of other houses show at their edges: {plot: [(angle, length, style, rows, places, sizes, doors, balconies,
    windows, colours)]}, see neighbours.txt."""
    out = collections.defaultdict(list)
    with open(os.path.join(HERE, 'neighbours.txt')) as f:
        for line in f:
            line = line.split('#')[0].strip()
            if not line:
                continue
            ref, angle, length, style, floors = line.split(' ', 4)
            framed, floors = floors.endswith(' f'), floors.removesuffix(' f')
            length, rows, where, real, leaves, rails, panes = float(length), [], [], [], [], [], []
            style, _, tone = style.partition(':')
            wall, _, shutters = tone.partition('-')
            for floor in floors.split('/'):
                row, spots, known, marks = '', [], [], ''
                for word in floor.split():
                    if word == '.':
                        continue
                    kind, a, b, w, h, foot, code = MARK.fullmatch(word).groups()
                    row += '.' * (kind[0] in 'LO' and row[-1:] == kind[0]) + kind       # two rows side by side stay apart
                    spots.append([float(k) / length for k in (a, b) if k])
                    known.append((spots[-1][0], float(w), float(h), float(foot) if foot else None) if w else None)
                    if kind[0] in 'BLO':
                        rails.append(code)
                    elif kind in WINDOWS:
                        marks += code or '?'
                    elif not rows:
                        leaves.append(code or '~')
                rows.append(row or '.')
                where.append(spots)
                real.append(known)
                panes.append(marks)
            panes = '/'.join(panes)
            out[ref].append((float(angle), length, style, rows, where, real, ' '.join(leaves), None if None in rails else ' '.join(rails),
                             None if '?' in panes else (panes, int(framed)), [wall, shutters] if wall else None))
    return out


def checked():
    """The fronts that were compared with their photo opening by opening: {plot: {front that was read: (rows, places, sizes,
    doors, balconies, windows)}}, see checked.txt."""
    out = collections.defaultdict(dict)
    with open(os.path.join(HERE, 'checked.txt')) as f:
        for line in f:
            line = line.split('#')[0].strip()
            if not line:
                continue
            ref, k, floors = line.split(' ', 2)
            if floors == '?':                            # the photo does not show this front well enough
                out[ref][int(k)] = None
                continue
            wall = None
            if floors[0] == '@':                         # the photo shows the wall in this direction, not the longest one
                wall, floors = floors.split(' ', 1)
                wall = int(wall[1:])
            rows, where, real, codes = [], [], [], {'doors': [], 'rails': [], 'panes': []}
            for floor in floors.split('/'):
                row, spots, known, marks = '', [], [], ''
                for word in floor.split():
                    if word == '.':
                        continue
                    kind, a, b, w, h, foot, code = MARK.fullmatch(word).groups()
                    row += '.' * (kind[0] in 'LO' and row[-1:] == kind[0]) + kind
                    spots.append([float(v) for v in (a, b) if v])
                    known.append((spots[-1][0], float(w), float(h), float(foot) if foot else None) if w else None)
                    if kind[0] in 'BLO':
                        codes['rails'].append(code)
                    elif kind in WINDOWS:
                        marks += code
                    elif not rows:
                        codes['doors'].append(code or '~')
                rows.append(row or '.')
                where.append(spots)
                real.append(known)
                codes['panes'].append(marks)
            out[ref][int(k)] = rows, where, real, ' '.join(codes['doors']), ' '.join(codes['rails']), '/'.join(codes['panes']), wall
    return out


def frames():
    """{reference: colour of the dark stones around the openings}, see frames.txt."""
    with open(os.path.join(HERE, 'frames.txt')) as f:
        return dict(line.split() for line in f if line.strip() and line[0] != '#')


def cables():
    """{reference: {number of the front: (cables, rain pipes)}}, see cables.txt."""
    out = {}
    with open(os.path.join(HERE, 'cables.txt')) as f:
        for line in f:
            if line.strip() and line[0] != '#':
                key, k, *found = line.split()
                out.setdefault(key, {})[int(k)] = ([[float(v) for v in c[1:].split(',')] for c in found if c[0] == '~'],
                                                   [(float(c[1:].split(':')[0]), c.split(':')[1]) for c in found if c[0] == '|'])
    return out


def painted():
    """{plot or building: [(direction, length, letter, colour)]} of walls seen in the photo of another house, see walls.txt."""
    out = {}
    with open(os.path.join(HERE, 'walls.txt')) as f:
        for line in f:
            if line.split('#')[0].strip():
                key, angle, length, letter, colour = line.split('#')[0].split()
                out.setdefault(key, []).append((float(angle), float(length), letter, colour))
    return out


def tidy(rows):
    """Rows from the ground up, without empty floors on top. None when that front is not in the photo."""
    while rows and not rows[-1].strip('.'):
        rows = rows[:-1]
    return rows or None


class Village:
    def __init__(self):
        data = load('data', 'petra.json')
        self.limits, self.cell, self.height = data['limits'], data['cell'], data['height']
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
        # buildings found after 2004 beside a house that is older on the same plot: their walls do not belong to its front
        for key, walls in list(out.items()):
            new = {w[0] for w in walls if w[0].startswith('v911')}
            if new and any(w[0] not in new for w in walls):
                out[key] = [w for w in walls if w[0] not in new]
                for w in walls:
                    if w[0] in new:
                        out[w[0]].append(w)
        return out

    def floors(self, walls):
        return max(self.floors_of(self.buildings[w[0]]['v'][w[1]], w[3]) for w in walls)

    def floors_of(self, v, at):
        """Floors counted by the survey of 2004, unless the wall measured in 2024 is too low or too high for that."""
        f, eave = v.get('f'), self.eave(v, at)
        if eave is None or f and f * 2.15 < eave < f * 3.4 + 2.2:
            return f or 2
        return 1 + sum(eave > e for e in EAVES)

    def eave(self, v, at):
        """Measured height of the wall at a point, from the street to the edge of the roof, or None."""
        if 't' not in v:
            return None
        west, south, east, north = self.limits
        n, m = round((east - west) / self.cell) + 1, round((north - south) / self.cell) + 1
        i, j = round((at[0] - west) / self.cell), round((at[1] - south) / self.cell)
        top = v['t'] / 100 - self.height[min(max(j, 0), m - 1) * n + min(max(i, 0), n - 1)] / 100
        if 'o' in v:
            _, x, y, turn, before, after = v['o']
            t = (at[1] - y / 100) * math.cos(math.radians(turn)) - (at[0] - x / 100) * math.sin(math.radians(turn))
            return top - (-t * before if t < 0 else t * after)
        shape = Polygon(points(v))
        return top - (0.45 if v.get('r') else min(1.9, 0.54 * shape.area / shape.length))      # flat: the parapet

    def wall_height(self, walls):
        """Height of a front in metres: its highest wall, short pieces left out."""
        found = []
        for b, part, _, p, q in walls:
            v = self.buildings[b]['v'][part]
            if 't' in v:
                found.append((math.dist(p, q), (self.eave(v, p) + self.eave(v, q)) / 2))
        return max((h for l, h in found if l > 0.35 * max(found)[0]), default=None)

    def stretch(self, g, rows, where):
        """The part of a front that is in its photo, from and to, in metres. The front of a plot often goes on along a lower
        wall, of a yard or a shed: when upper windows would land on it, the photo shows the high part only."""
        pieces = []
        for w, at in zip(g['walls'], g['at']):
            v = self.buildings[w[0]]['v'][w[1]]
            if 't' in v:
                pieces.append((at, at + math.dist(w[3], w[4]), (self.eave(v, w[3]) + self.eave(v, w[4])) / 2))
        if len(pieces) < 2 or len(rows) < 2 or not where:
            return 0, g['span']
        floor = min(3.4, max(2.5, (g['tall'] - 0.25) / storeys(rows)))
        upper = [(sum(k) / len(k), n * floor + (1.0 if n == len(rows) - 1 and storeys(rows) < len(rows) else 1.9)) for n, r in enumerate(where) if n for k in r]
        need = max(sum(WIDTH.get(c, 0) + 0.3 for c in r if c != '.') for r in rows) + 0.3

        def lost(a, b):
            """Upper windows without enough wall behind them."""
            n = 0
            for u, high in upper:
                s = a + u * (b - a)
                n += not any(p <= s <= q and h >= high for p, q, h in pieces)
            return n
        whole = lost(0, g['span'])
        if not whole:
            return 0, g['span']
        ends = [(a[0], b[1]) for i, a in enumerate(pieces) for b in pieces[i:] if b[1] - a[0] >= need]
        best = min(ends, key=lambda e: (lost(*e), e[0] - e[1]), default=None)
        return best if best and lost(*best) < whole else (0, g['span'])

    def doubt(self, g, rows, levels):
        """Some photos of the Catastro show another house. Why this one does not fit the measured front."""
        tall, floors = g['tall'] or 0, max(storeys(rows), levels - 0.35)      # with the plain floors on top
        if tall and tall < floors * 2.1 and max(self.buildings[w[0]]['v'][w[1]].get('f') or 0 for w in g['walls']) < len(rows):
            return f'the photo shows {len(rows)} floors, the measured height is {tall:.1f} m'
        if tall > floors * 3.6 + 4:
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


def storeys(rows):
    """Floors of a front; a low one under the roof, with small windows only, counts for less."""
    return len(rows) - (0.35 if len(rows) > 1 and not set(rows[-1]) - set('wnO.') else 0)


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
    # two parallel walls with a street or a courtyard between them are not one front
    apart = []
    for g in groups:
        w = max(g['walls'], key=lambda w: math.dist(w[3], w[4]))
        a = math.atan2(w[4][1] - w[3][1], w[4][0] - w[3][0])
        deep = lambda w: (w[3][1] + w[4][1]) / 2 * math.cos(a) - (w[3][0] + w[4][0]) / 2 * math.sin(a)
        rows = sorted(g['walls'], key=deep)
        part = [rows[0]]
        for one, two in zip(rows, rows[1:]):
            if deep(two) - deep(one) > 9:
                apart.append({'angle': g['angle'], 'walls': part})
                part = []
            part.append(two)
        apart.append({'angle': g['angle'], 'walls': part})
    groups = apart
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


def split(groups, notes):
    """Parts of a house that stand in one line but do not look alike: a line of neighbours.txt with the length of one of
    them takes that wall out of the front."""
    taken = []                                                # several lines can each name a wall of the same front
    for angle, length, *_ in notes:
        near = [g for g in groups if abs((g['angle'] - angle + 180) % 360 - 180) < 20 and not any(g is t for t in taken)]
        fits = min(near, key=lambda g: abs(g['span'] - length), default=None)
        if not fits or abs(fits['span'] - length) < 0.5:
            taken += [fits] if fits else []
            continue
        for g in near:
            one = min(g['walls'], key=lambda w: abs(math.dist(w[3], w[4]) - length))
            if abs(math.dist(one[3], one[4]) - length) < 0.1:
                alone = fronts([one])
                groups, taken = [h for h in groups if h is not g] + alone + fronts([w for w in g['walls'] if w is not one]), taken + alone
                break
    return groups


def match(groups, seen, levels, floors):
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
    return [(min(long, key=lambda g: abs(floors(g['walls']) - levels)), rows)]


def unlike(d, t, stretch):
    """How badly the front d, seen in a photo, fits the front t, which was not. The weights were chosen by
    hiding each photo in turn and guessing its front from the others."""
    age = min(60, abs(d['year'] - t['year'])) if d['year'] and t['year'] else 15
    out = math.dist(d['mid'], t['mid']) + age + 60 * abs(d['floors'] - t['floors']) + 80 * abs(stretch - 1)
    if d['tall'] and t['tall']:
        out += 40 * abs(d['tall'] - t['tall'])
        floor = t['tall'] / storeys(d['rows'])
        out += 120 * max(0, 2.3 - floor, floor - 4.2)           # would leave bare wall on top, or not fit under the roof
    out += 40 * (d['side'] != t['side'])                        # the side of a corner house has fewer doors than its front
    return out


def main():
    village, notes, seen, panes, rails, spots, exact, (videos, sure) = Village(), readings(), doors(), windows(), balconies(), places(), sizes(), watched()
    edges, looked_at, wires, dark = nearby(), checked(), cables(), frames()
    paint = painted()
    sheds = set(load('tools', 'sheds.json'))              # one floor, industrial or farming in the Catastro
    done, todo, styles, tones = [], [], {}, {}
    colours = load('tools', 'colours.json')              # measured in the photos, see colours.py
    count, doubtful = collections.Counter(), []
    for key, walls in village.street_walls().items():
        groups, note = split(fronts(walls), edges.get(key, [])), notes.get(key)
        for g in groups:
            g['tall'], g['side'] = village.wall_height(g['walls']), g is not groups[0]
            for angle, length, letter, colour in paint.get(key, []):
                if abs((g['angle'] - angle + 180) % 360 - 180) < 20 and abs(g['span'] - length) < 0.5:
                    g['wall'] = letter, colour
        found = list(seen.get(key, []))
        leaves = {id(rows): doors_of(rows, found) for rows in note['fronts']} if note else {}
        out_there = list(rails.get(key, []))
        rail = {id(rows): balconies_of(rows, out_there) for rows in note['fronts']} if note else {}
        glass = {id(rows): windows_of(rows, w) for rows, w in zip([f for f in note['fronts'] if f], panes.get(key, []))} if note else {}
        spot = {id(rows): p for rows, p in zip([f for f in note['fronts'] if f], spots.get(key, []))} if note else {}
        real = {id(rows): exact.get(key, {}).get(str(k)) for k, rows in enumerate(f for f in note['fronts'] if f)} if note else {}
        year = village.buildings[walls[0][0]].get('y') or village.years.get(key)
        pairs = match(groups, note['fronts'], note['levels'], village.floors) if note else []
        doubts = [(g, key not in sure and (village.doubt(g, rows, note['levels']) or village.clash(walls, note['style']))) for g, rows in pairs]
        if any(why for _, why in doubts):
            g, why = next(d for d in doubts if d[1])
            doubtful.append({'ref': key, 'house': g['walls'][0][0], 'view': village.view(g), 'why': why})
            pairs, note = [], None
            count['photo that does not fit'] += 1
        order = {id(rows): k for k, rows in enumerate(f for f in note['fronts'] if f)} if note and 'fronts' in note else {}
        moved, kept = [], []
        for g, rows in pairs:
            look = looked_at.get(key, {}).get(order[id(rows)], ())
            if look is None:
                count['front its photo does not show well enough'] += 1
                continue
            if look and look[6] is not None:
                g = min(groups, key=lambda g: (abs((g['angle'] - look[6] + 180) % 360 - 180) > 12, -g['len']))
                moved.append(g)
            kept.append((g, rows))
        pairs = kept
        filmed = []
        for faces, style, rows, leaf, bars in videos.get(key, []):
            g = min(groups, key=lambda g: (abs((g['angle'] - faces + 180) % 360 - 180) > 50, -g['len']))
            pairs = [p for p in pairs if p[0] is not g]
            filmed.append((g, rows))
            count['front seen in a video'] += 1
            tone = colours.get(key) if note and note['style'][0] == style[0] else None
            done.append({**g, 'doors': leaf, 'rails': bars, 'tone': tone, 'year': year, 'pots': False, 'style': style, 'rows': rows, 'floors': village.floors(g['walls'])})
            if not note:
                note = {'style': style}
        for angle, length, style, rows, where, known, leaf, bars, marks, tone in edges.pop(key, []):
            g = min(groups, key=lambda g: (abs((g['angle'] - angle + 180) % 360 - 180) > 20, abs(g['span'] - length)))
            if any(g is h for h in moved):               # its own photo turned out to show this wall
                continue
            if abs(g['span'] - length) > 0.5 or any(g is h for h, _ in pairs + filmed):
                print('neighbours.txt does not fit any more:', key, angle)
                continue
            filmed.append((g, rows))
            count['front seen at the edge of a photo or from the air'] += 1
            done.append({**g, 'doors': leaf, 'rails': bars, 'panes': marks, 'metres': (where, known), 'tone': tone, 'painted': tone and tone[0], 'year': year, 'pots': False, 'style': style, 'rows': rows, 'floors': village.floors(g['walls'])})
            if not note:
                note = {'style': style, 'tone': tone}
        for g, rows in pairs:
            look = looked_at.get(key, {}).get(order[id(rows)])
            wire = wires.get(key, {}).get(order[id(rows)])
            g['frame'] = dark.get(key)
            if look:
                count['front compared with its photo'] += 1
                share = [[[v / g['span'] for v in k] for k in row] for row in look[1]]
                framed = int((glass.get(id(rows)) or ('', 1))[1])
                done.append({**g, 'wire': wire, 'doors': look[3], 'rails': look[4], 'panes': (look[5], framed), 'metres': (share, look[2]), 'spot': spot.get(id(rows)), 'tone': colours.get(key), 'year': year, 'pots': note['pots'], 'style': note['style'], 'rows': look[0], 'floors': village.floors(g['walls'])})
                continue
            done.append({**g, 'wire': wire, 'doors': leaves.get(id(rows)), 'panes': glass.get(id(rows)), 'rails': rail.get(id(rows)), 'spot': spot.get(id(rows)), 'real': real.get(id(rows)), 'tone': colours.get(key), 'year': year, 'pots': note['pots'], 'style': note['style'], 'rows': rows, 'floors': village.floors(g['walls'])})
        pairs = pairs + filmed
        count['photo' if pairs else 'plot without photo' if len(key) == 14 and '-' not in key else 'no plot'] += 1
        for g in groups:
            if not any(g is h for h, _ in pairs):
                todo.append({**g, 'year': year, 'style': note and note['style'], 'floors': village.floors(g['walls'])})
        if note:
            for w in walls:
                styles.setdefault(w[0], note['style'])
                tones.setdefault(w[0], colours.get(key) or note.get('tone'))

    # the rest: a similar front nearby, of about the same age, not the same one twice in a row
    sure_of = set(styles)
    rnd, used = random.Random(1), []
    for t in todo:
        t['style'] = t['style'] or styles.get(t['walls'][0][0])       # both sides of a corner house look alike
        if t['side'] and t['span'] < 3:      # a corner cut or a step in the wall has no door, at most a window upstairs
            n = max(1, t['floors'])
            t.update(rows=['.'] * (n - 1) + ['n' if n > 1 and t['span'] > 2 else '.'], style=t['style'] or 'ce-', guess=True)
            continue
        near = []
        for d in done:
            stretch = d['span'] / max(t['span'], 1)
            if not 0.7 < stretch < 1.4 and (t['span'] > 3.5 or d['span'] > 4.5):
                continue
            again = sum(1 for o, m in used if o is d and math.dist(m, t['mid']) < 90)
            near.append((unlike(d, t, stretch) + 150 * again + 25 * rnd.random(), id(d), d))
        d = min(near)[2] if near else None
        if not d:
            count['walls left to the rules'] += 1
            continue
        used.append((d, t['mid']))
        if t['walls'][0][0] in sheds and (len(d['rows']) > 1 or set(d['rows'][0]) & set('WRwBL')):       # no front of a house on a workshop or barn
            t.update(rows=['.G.' if t['span'] > 3.5 else '.'], style=t['style'] or d['style'], guess=True)
            continue
        t.update(rows=d['rows'], style=t['style'] or d['style'], doors=d.get('doors'), panes=d.get('panes'), rails=d.get('rails'), spot=d.get('spot'), real=d.get('real'), metres=d.get('metres'), guess=True)
        if t['doors'] and t['style'][1] != d['style'][1]:             # shutters in the colour of this house
            t['doors'] = ' '.join(k[0] + '.' + k[2:] if k[0] in 'hl' else k for k in t['doors'].split())
        for w in t['walls']:
            if w[0] not in styles:
                styles[w[0]], tones[w[0]] = t['style'], d['tone']

    out, count['front longer than its photo'] = [], 0
    # a wall that is still guessed keeps the guess it had, so that the village does not change where nothing was learned
    old = load('data', 'facades.json')
    before = {json.dumps(f['e']): f for f in old['fronts'] if f.get('g')}
    for k in [*styles, *old['houses']]:
        if k not in sure_of and k in old['houses'] and k in village.buildings:
            styles[k], tones[k] = old['houses'][k], old['tones'].get(k)
    for g in done + [t for t in todo if t.get('rows')]:
        f = {'w': g['style'], 'r': g['rows'], 'l': round(g['span'], 2),
             'e': [[w[0], w[1], w[2], round(at, 2)] for w, at in zip(g['walls'], g['at'])]}
        if g['tall']:
            f['h'] = round(g['tall'], 1)
        if g.get('doors'):
            f['d'] = g['doors']
        if g.get('rails'):
            f['b'] = g['rails']
        if g.get('panes'):
            f['x'], f['m'] = g['panes']
        if g.get('metres'):
            where, real = g['metres']
            if any(where):
                f['c'] = in_line([[list(k) for k in row] for row in where], g['rows'], g['span'], real)
                f['z'] = as_text(real)
        if g.get('spot'):
            where = None if g.get('metres') else places_of(g['rows'], g['spot'])
            if where:
                a, b = village.stretch(g, g['rows'], where)
                count['front longer than its photo'] += b - a < g['span'] - 0.01
                where = [[[(a + v * (b - a)) / g['span'] for v in k] for k in row] for row in where]
                real = [z and tuple(z) for z in g.get('real') or []]
                real = real if len(real) == sum(len(r) for r in where) else [None] * sum(len(r) for r in where)
                real = [[real.pop(0) for _ in r] for r in where]
                for row, known in zip(where, real):
                    for k, z in zip(row, known):
                        if z:
                            k[:] = [(a + z[0] * (b - a)) / g['span']]
                f['c'] = in_line(where, g['rows'], g['span'], real)
                if any(z for r in real for z in r):
                    f['z'] = as_text(real)
            if g['spot'][4]:
                f['s'] = g['spot'][4]
            if not g.get('guess'):
                f['t'] = g['spot'][3]
        if g.get('painted'):
            f['k'] = g['painted']
        # houses that share a building have each their own paint
        tone = not g.get('guess') and g.get('tone')
        if tone and any(tone != tones.get(w[0]) for w in g['walls']):
            f.update({k: v for k, v in zip('kj', tone) if v})
        if g.get('frame'):
            f['q'] = g['frame']
        if g.get('wire'):
            lines, pipes = g['wire']
            f['u'] = '/'.join(' '.join(str(round(v * 100)) for v in c) for c in lines)
            if pipes:
                f['o'] = ' '.join(f'{min(round(x * 100), round(g["span"] * 100))}:{c}' for x, c in pipes)
        if g.get('wall'):
            letter, colour = g['wall']
            f['w'], f['k'] = letter + f['w'][1:], colour
            count['wall seen in the photo of another house'] += 1
        if g.get('guess'):
            f['g'] = 1
        if g.get('pots'):
            f['p'] = 1
        out.append(before.get(json.dumps(f['e'])) or f if g.get('guess') else f)
    with open(os.path.join(ROOT, 'data', 'facades.json'), 'w') as f:
        f.write('{"houses":' + json.dumps(styles, separators=(',', ':')) + ',\n"tones":' + json.dumps({k: v for k, v in tones.items() if v}, separators=(',', ':')) + ',\n"doubtful":' + json.dumps([[d['house'], *d['view'], d['why']] for d in doubtful]) + ',\n"fronts":[\n')
        f.write(',\n'.join(json.dumps(k, separators=(',', ':')) for k in out) + '\n]}\n')
    with open(os.path.join(HERE, 'doubtful.json'), 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(d) for d in doubtful) + '\n]\n')
    metres = collections.Counter()
    for f, g in zip(out, done + [t for t in todo if t.get('rows')]):
        metres['guess' if 'g' in f else 'photo'] += g['len']
    print(dict(count), {k: round(v) for k, v in metres.items()}, 'metres;', len(out), 'fronts')


if __name__ == '__main__':
    main()
