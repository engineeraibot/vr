#!/usr/bin/env python3
"""Measures the doors and windows of each house in the photo of the Catastro: writes sizes.json.

The length of a front is known from the map and places.txt says where its ends are in the photo, so the photo can be
turned into a straight view of the wall, in metres. The foot of the wall is where most openings fall into place. Then the
edges of each opening are looked for around the place and size that were noted by eye. Openings without clear edges are
left out. The photos are not part of the project; they are read from the folder in the first argument:

    python3 tools/measure.py folder [plot ...]
"""
import json
import math
import multiprocessing
import os
import re
import sys

import cv2
import numpy as np
from PIL import Image, ImageFile

import facades as F

ImageFile.LOAD_TRUNCATED_IMAGES = True       # some of the photos miss their last bytes

PX = 40                        # pixels per metre of the straight view
LENS = 0.86                    # focal length of the cameras, as a share of the long side of the photo
EYE = 1.6
UP, DOWN = 11, 0.8             # metres of the wall above and below the street
SIDE = 1.0                     # metres beside the ends
# usual width, height and height over the floor of each letter, as in src/openings.js
DOOR = dict(D=(1.15, 2.25), R=(1.25, 2.3), P=(1.45, 2.55), A=(2.3, 2.75), a=(1.35, 2.35), G=(2.45, 2.5), M=(2.6, 2.6), S=(2.2, 2.45))
PANE = {'0': (.62, .62, 1.25), '1': (.72, 1.3, .92), '2': (.98, 1.42, .82), '3': (1.05, 2.05, .2), '4': (1.2, 1.15, 1.02), '5': (1.75, 1.1, 1.05), '6': (.52, .85, 1.2), '7': (.5, .48, 1.3), '9': (2.6, 1.55, .7)}


def openings(rows, spot, doors, panes, tall):
    """[floor, letter, share of the length, width, height, foot, kind] of each single opening, and the height of a floor."""
    low = F.storeys(rows) < len(rows)
    step = min(3.4, max(2.5, (tall - 0.25) / F.storeys(rows)))
    where, doors, marks = F.places_of(rows, spot), (doors or '').split(), [re.findall(r'\d[a-z]?', r) for r in panes[0].split('/')] if panes else None
    out = []
    for n, row in enumerate(rows):
        for (c, k) in zip(re.findall(r'L+|O+|[^.LO]', row), where[n]):
            code = doors.pop(0) if n == 0 and c in F.DOORS and doors else '~'
            mark = marks[n].pop(0) if marks and c in F.WINDOWS else None
            if c[0] in 'LO':
                out.append(None)
                continue
            foot = n * step + (0.1 if n else 0)
            if mark:
                w, h, sill = PANE[mark[0]]
                foot += 0.6 if low and n == len(rows) - 1 else sill
                if low and n == len(rows) - 1:
                    h = min(h, 0.85)
            elif c in DOOR and n == 0:
                w, h = DOOR[c]
                big = c in 'AGMS'
                if code[2:] == '+':
                    w *= 1.3
                if code[2:] == '-':
                    w *= 0.76
            else:
                w, h, sill = (1.1, 2.1, 0.05) if c in 'BR' else (1, 1.4, 0.8) if c != 'n' else (0.5, 0.5, 1.2)
                foot += sill
            out.append((n, c, k[0], w, h, foot, c + (mark or '')[:1]))
    return out, step


class Photo:
    def __init__(self, path, noted, length, lean=1):
        img = cv2.cvtColor(np.asarray(Image.open(path).convert('RGB')), cv2.COLOR_RGB2BGR)
        k = 900 / max(img.shape[:2])
        img = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_LINEAR)
        self.img, (self.h, self.w) = img, img.shape[:2]
        self.f = LENS * max(self.w, self.h)
        self.solve(noted, length, lean)

    def solve(self, noted, length, lean=1):
        """Where the wall stands in front of the camera."""
        u0, u1 = [(e / 100 - 0.5) * self.w / self.f for e in noted[:2]]
        q = noted[2] * lean                                         # the left end is q times as tall, so q times as near
        z1 = 1.0
        z0 = z1 / q
        dx, dz = u1 * z1 - u0 * z0, z1 - z0
        k = length / math.hypot(dx, dz)
        self.x0, self.z0, self.dx, self.dz, self.length = u0 * z0 * k, z0 * k, dx * k / length, dz * k / length, length

    def straight(self, horizon, px=PX):
        """The wall seen from straight ahead: one row per 1 / px metres from the top down."""
        s = np.arange(int((self.length + 2 * SIDE) * px)) / px - SIDE
        z = np.maximum(self.z0 + s * self.dz, 0.5)
        u = self.f * (self.x0 + s * self.dx) / z + self.w / 2
        up = UP - np.arange(int((UP + DOWN) * px)) / px
        v = horizon * self.h + (EYE - up)[:, None] * self.f / z[None]
        return cv2.remap(self.img, np.broadcast_to(u, v.shape).astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderValue=(0, 0, 0))


def edges(view):
    """How much the colour changes from left to right and from top to bottom, running sums along the edge."""
    lab = cv2.cvtColor(cv2.GaussianBlur(view, (3, 3), 0), cv2.COLOR_BGR2LAB).astype(np.float32)
    lab[..., 0] *= 0.8
    out = []
    for axis in (1, 0):
        a, b = np.roll(lab, 2, axis), np.roll(lab, -2, axis)
        g = np.minimum(np.sqrt(((b - a) ** 2).sum(2)), 45)
        out.append(np.cumsum(np.pad(g, ((1, 0), (0, 0)) if axis else ((0, 0), (1, 0))), axis=1 - axis))
    return out


def score(E, x0, x1, y0, y1, arch=False):
    """Mean change of colour along the four sides of a box, in pixels; arrays are allowed. An arch has sides below only."""
    V, H = E
    top = y0 + (y1 - y0) * 3 // 10 if arch else y0
    l, r = [(V[y1, x] - V[top, x]) / (y1 - top) for x in (x0, x1)]
    if arch:
        x0, x1 = x0 + (x1 - x0) // 3, x1 - (x1 - x0) // 3
    t, b = [(H[y, x1] - H[y, x0]) / (x1 - x0) for y in (y0, y1)]
    return 0.8 * np.minimum(l, r) + 0.25 * (l + r) + 0.5 * t + 0.2 * b


def box(o, length, px, shape):
    _, _, u, w, h, foot, _ = o
    x = (SIDE + u * length) * px
    y = (UP - foot) * px
    q = [x - w / 2 * px, x + w / 2 * px, y - h * px, y]
    return [int(min(max(v, 3), (shape[1] if i < 2 else shape[0]) - 4)) for i, v in enumerate(q)]


CLEAR = 45                     # least change of colour around an opening that counts


def keep(found):
    """The openings with clear edges, as [place, width, height, foot]. A front where most are not clear is not trusted."""
    single = [m for m in found if m]
    clear = [m for m in single if m[0] >= CLEAR]
    if not clear or len(clear) < 0.4 * len(single):
        return None
    for m in clear:                                            # two windows of a kind on a floor: an awning may hide half of one
        twin = max((k for k in clear if k[5:] == m[5:]), key=lambda k: k[0])
        if max(m[4] / twin[4], twin[4] / m[4]) > 1.3 and m[0] < twin[0]:
            m[3:5] = twin[3:5]
    out = [m and m[0] >= CLEAR and [m[1], m[2], m[4], m[3]] or None for m in found]
    for v in 2, 3:                                             # what is nearly in line on a floor is in line
        for m in out:
            if m:
                near = [n[v] for n in out if n and abs(n[v] - m[v]) < 0.13 and abs(n[3] - m[3]) < 0.3]
                m[v] = round(sorted(near)[len(near) // 2], 2)
    return out


SHIFT = np.meshgrid([-5, -3, -1, 1, 3, 5], [-4, -2, 0, 2, 4], [-3, 0, 3], indexing='ij')


def measure(job):
    path, ref, k, noted, length, found, tall = job
    todo = [o for o in found if o]
    if not todo:
        return ref, k, None, None, 1
    # the horizon, and the slant of the wall, that bring most openings, the foot of the wall and its top into place
    best = None
    for lean in (0.88, 0.94, 1, 1.06, 1.13):
        P = Photo(path, noted, length, lean)
        for horizon in np.arange(0.3, 0.92, 0.0125):
            view = P.straight(horizon, 20)
            E = edges(view)
            a, b = int(SIDE * 20), int((SIDE + length) * 20)
            line = (E[1][:, b] - E[1][:, a]) / (b - a)
            foot, top = UP * 20, int((UP - tall) * 20)
            n = 1.5 * line[foot - 3:foot + 4].max() + 1.5 * line[max(3, top - 8):max(3, top) + 9].max()
            for o in todo:
                x0, x1, y0, y1 = box(o, length, 20, view.shape)
                c = lambda v, m: np.clip(v, 0, m)
                a, b = c(x0 + SHIFT[0] - SHIFT[2], view.shape[1] - 4), c(x1 + SHIFT[0] + SHIFT[2], view.shape[1] - 3)
                t = c(y0 + SHIFT[1], view.shape[0] - 12)
                n += (score(E, a, np.maximum(a + 2, b), t, np.maximum(t + 4, c(y1 + SHIFT[1], view.shape[0] - 3))) - 0.6 * abs(SHIFT[1]) - 0.5 * abs(SHIFT[0])).max()
            n -= 25 * abs(horizon - 0.6) * len(todo) ** 0.5 + 40 * abs(math.log(lean))
            if best is None or n > best[0]:
                best = n, horizon, lean
    P = Photo(path, noted, length, best[2])
    horizon = best[1]
    view = P.straight(horizon)
    E, H, W = edges(view), view.shape[0], view.shape[1]
    out = []
    for o in found:
        if not o:
            out.append(None)
            continue
        n, c, u, w, h, foot, kind = o
        cx, w0, h0, top, bottom = (SIDE + u * length) * PX, w * PX, h * PX, (UP - foot - h) * PX, (UP - foot) * PX
        slack = max(0.45, 0.02 * (noted[1] - noted[0]) and 0.02 * length / (noted[1] - noted[0]) * 100) * PX
        X0 = np.arange(cx - w0 * 0.95 - slack, cx - w0 * 0.17 + slack, 1.5).astype(int)
        X1 = np.arange(cx + w0 * 0.17 - slack, cx + w0 * 0.95 + slack, 1.5).astype(int)
        Y0, Y1 = [np.arange(v - d * PX, v + d * PX, 2).astype(int) for v, d in ((top, 0.8), (bottom, 0.55))]
        a, b = np.meshgrid(X0, X1, indexing='ij')
        ok = (a > 2) & (b < W - 3) & (b - a > (0.35 if c == 'A' else 0.5) * w0) & (b - a < 1.75 * w0) & (abs((a + b) / 2 - cx) < slack)
        a, b = a[ok], b[ok]
        Y0, Y1 = Y0[(Y0 > 2) & (Y0 < H - 3)], Y1[(Y1 > 2) & (Y1 < H - 3)]
        if not len(a) or not len(Y0) or not len(Y1):
            out.append(None)
            continue
        base = (-5 if c == 'A' else -9) * np.abs(np.log((b - a) / w0)) - 5 * np.abs((a + b) / 2 - cx) / slack
        top1 = None
        for y0 in Y0:
            for y1 in Y1:
                r = (y1 - y0) / h0
                if 0.55 < r < 1.6:
                    s = score(E, a, b, y0, y1, c in 'PAa' and n == 0) + base - 9 * abs(math.log(r)) - 5 * abs(y1 - bottom) / PX
                    i = int(s.argmax())
                    if top1 is None or s[i] > top1[0]:
                        top1 = float(s[i]), int(a[i]), int(b[i]), int(y0), int(y1)
        s, x0, x1, y0, y1 = top1
        dark = (view[y0:y1, x0:x1].max(2) == 0).mean()
        out.append([round(s, 1) if dark < 0.02 else 0, round(((x0 + x1) / 2 / PX - SIDE) / length, 4), round((x1 - x0) / PX, 2), round(UP - y1 / PX, 2), round((y1 - y0) / PX, 2), n, kind])
    return ref, k, horizon, out, best[2]


def jobs(folder, only):
    V, notes, seen, panes, spots = F.Village(), F.readings(), F.doors(), F.windows(), F.places()
    for ref, walls in V.street_walls().items():
        note, path = notes.get(ref), os.path.join(folder, ref + '.jpg')
        if not note or not os.path.exists(path) or only and ref not in only:
            continue
        groups, found = F.fronts(walls), list(seen.get(ref, []))
        for g in groups:
            g['tall'] = V.wall_height(g['walls'])
        read = [f for f in note['fronts'] if f]
        leaves = {id(r): F.doors_of(r, found) for r in read}
        for g, rows in F.match(groups, note['fronts'], note['levels'], V.floors):
            k = next(i for i, r in enumerate(read) if r is rows)
            noted = spots.get(ref, [])[k:k + 1]
            where = noted and F.places_of(rows, noted[0])
            if not where or not g['tall'] or V.doubt(g, rows, note['levels']):
                continue
            a, b = V.stretch(g, rows, where)
            p = panes.get(ref, [])[k:k + 1]
            yield path, ref, k, noted[0], b - a, openings(rows, noted[0], leaves[id(rows)], F.windows_of(rows, p[0]) if p else None, g['tall'])[0], g['tall']


def save(done):
    kept = {}
    for ref, k, _, found, _ in done:
        if found and (boxes := keep(found)):
            kept.setdefault(ref, {})[k] = boxes
    with open(os.path.join(F.HERE, 'sizes.json'), 'w') as f:
        f.write('{\n' + ',\n'.join(f'{json.dumps(r)}: {json.dumps(kept[r], separators=(",", ":"))}' for r in sorted(kept)) + '\n}\n')
    print(len(done), 'fronts,', len(kept), 'plots measured,', sum(b is not None for p in kept.values() for v in p.values() for b in v), 'openings')


if __name__ == '__main__':
    with multiprocessing.Pool() as pool:
        done = pool.map(measure, list(jobs(sys.argv[1], set(sys.argv[2:]))), chunksize=4)
    save(done)
    if os.environ.get('RAW'):                                  # to look at the boxes
        json.dump([[*d[:2], d[2] and float(d[2]), *d[3:]] for d in done], open(os.environ['RAW'], 'w'))
