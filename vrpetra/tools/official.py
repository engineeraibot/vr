"""Helpers for the official maps downloaded by fetch_official.py: building volumes, terrain, photo, trees."""
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy.ndimage import binary_opening, distance_transform_edt, gaussian_filter, map_coordinates, maximum_filter
from shapely import STRtree, contains_xy, prepare, unary_union
from shapely.geometry import LineString, Point, Polygon

Image.MAX_IMAGE_PIXELS = None
SHED = ('Porxo', 'Hivernacle')
HOUSE = ('Edifici (CS)', 'Edifici en')
FLOORS = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5}


LIDAR_CELL, LIDAR_BASE = 5, 80      # terrain grid of lidar.py: metres between points, height of zero
LIDAR_OFFSET = 0.37                 # the 2004 survey lies this much lower


SHADE = 2.35                        # sunlit ground is this much brighter than shade, see aerial.py
PARAPET = 0.45                      # as in src/houses.js


def read_lidar():
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lidar.json')) as f:
        return json.load(f)


def is_flat(roof, otherwise):
    """Flat according to the LiDAR; where that saw no single roof, what the aerial photo suggests."""
    return otherwise if not roof or len(roof) == 2 else len(roof) == 1


def surface(v, x, y):
    """Height of the roof of volume v at a point."""
    roof = v.get('roof')
    if roof and len(roof) == 6:
        z, x0, y0, a, before, after = roof
        t = (y - y0) * math.cos(math.radians(a)) - (x - x0) * math.sin(math.radians(a))
        return z + (t * before if t < 0 else -t * after)
    depth = 2 * v['poly'].area / v['poly'].length
    return v['top'] - (0 if v['flat'] else min(1.9, depth * 0.27) + 0.35)


class Official:
    def __init__(self, cache, proj, half):
        self.cache = cache
        self.half = half
        self.to_xy = Transformer.from_crs(25831, proj, always_xy=True).transform
        self.to_30 = Transformer.from_crs(proj, 25830, always_xy=True).transform
        self.photo = np.asarray(Image.open(os.path.join(cache, 'photo.jpg')))
        self.scale = len(self.photo) / (2 * half)
        im = Image.open(os.path.join(cache, 'terrain.tif'))
        self.dtm = np.asarray(im).astype(float)
        self.cell = im.tag_v2[33550][0]
        self.corner = im.tag_v2[33922][3:5]
        self.fit_terrain()
        self.grid = None
        self.use_lidar_ground()

    def use_lidar_ground(self):
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lidar.png')
        if os.path.exists(path):
            self.grid = np.asarray(Image.open(path)) / 100 + LIDAR_BASE

    def load(self, name):
        with open(os.path.join(self.cache, name + '.json')) as f:
            return json.load(f)

    def xy(self, coords):
        a = np.asarray([c[:2] for c in coords])
        return np.column_stack(self.to_xy(a[:, 0], a[:, 1]))

    # ------------------------------------------------ terrain
    def raw(self, x, y):
        e, n = self.to_30(x, y)
        rows = (self.corner[1] - np.asarray(n)) / self.cell - 0.5
        cols = (np.asarray(e) - self.corner[0]) / self.cell - 0.5
        return map_coordinates(self.dtm, [rows, cols], order=1, mode='nearest')

    def fit_terrain(self):
        """Bend the 5 m terrain model to the surveyed heights along the streets."""
        pts = []
        for f in self.load('streets'):
            for path in f['geometry'].get('paths', []):
                xy = self.xy(path)
                pts += [(x, y, p[2]) for (x, y), p in zip(xy, path) if len(p) > 2 and p[2] > 1]
        pts = np.array(pts)
        off = pts[:, 2] - self.raw(pts[:, 0], pts[:, 1])
        ok = abs(off - np.median(off)) < 1.5
        n, step = 2 * self.half // 10 + 1, 10
        w, s = np.zeros((n, n)), np.zeros((n, n))
        i = np.clip(((pts[ok, 1] + self.half) / step).round().astype(int), 0, n - 1)
        j = np.clip(((pts[ok, 0] + self.half) / step).round().astype(int), 0, n - 1)
        np.add.at(w, (i, j), 1)
        np.add.at(s, (i, j), off[ok])
        w, s = gaussian_filter(w, 2.2), gaussian_filter(s, 2.2)
        self.fix = (s + 0.002 * np.median(off)) / (w + 0.002)

    def height(self, x, y):
        if self.grid is None:
            return self.old_height(x, y) + LIDAR_OFFSET
        x, y = np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(y, float))
        return map_coordinates(self.grid, [(y + self.half) / LIDAR_CELL, (x + self.half) / LIDAR_CELL], order=1, mode='nearest')

    def old_height(self, x, y):
        x, y = np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(y, float))
        fix = map_coordinates(self.fix, [(y + self.half) / 10, (x + self.half) / 10], order=1, mode='nearest')
        return self.raw(x.ravel(), y.ravel()).reshape(x.shape) + fix.reshape(x.shape)

    # ------------------------------------------------ aerial photo
    def colour(self, p):
        """Typical roof colour of a polygon, and how much it varies."""
        q = p.buffer(-0.7)
        if q.is_empty or q.area < 2:
            q = p.buffer(-0.2)
        if q.is_empty:
            q = p
        k = self.scale
        x0, y0, x1, y1 = q.bounds
        c0, c1 = int((x0 + self.half) * k), int((x1 + self.half) * k) + 1
        r0, r1 = int((self.half - y1) * k), int((self.half - y0) * k) + 1
        yy, xx = np.mgrid[r0:r1, c0:c1]
        prepare(q)
        inside = contains_xy(q, (xx.ravel() + 0.5) / k - self.half, self.half - (yy.ravel() + 0.5) / k)
        px = self.photo[max(r0, 0):r1, max(c0, 0):c1].reshape(-1, 3)
        if len(px) != len(inside) or not inside.any():
            return np.array([170, 150, 130]), 0
        px = px[inside].astype(float)
        dark = (px.mean(1) < 92) & (2 * px[:, 1] - px[:, 0] - px[:, 2] < 9)
        if dark.mean() > 0.6:
            px = px[dark] * SHADE                            # the whole roof lies in the shadow of a neighbour
        lum = px.mean(1)
        bright = px[lum >= np.percentile(lum, 35)]           # leave the shaded part out
        return np.median(bright, 0), lum.std()

    # ------------------------------------------------ building volumes
    def volumes(self, lidar=True):
        out = []
        measured = read_lidar() if lidar else {'roofs': {}, 'gone': []}
        gone = set(measured['gone'])
        for f in self.load('volumes'):
            a = f['attributes']
            shed = a['FNAME'].startswith(SHED)
            if not (shed or a['FNAME'].startswith(HOUSE)):
                continue
            for ring in f['geometry']['rings']:
                if len(ring) < 4:
                    continue
                p = Polygon(self.xy(ring)).buffer(0).simplify(0.08)
                if p.geom_type != 'Polygon' or p.area < 3 or max(map(abs, p.bounds)) > self.half - 2:
                    continue
                c = p.representative_point()
                top, tall = a['Z'] + LIDAR_OFFSET, a['Z'] - self.old_height(c.x, c.y)[0]
                roof = measured['roofs'].get(str(a['OBJECTID']))
                if roof:
                    was, (top, tall) = tall, self.roof_top(p, roof)
                if not 1.7 < tall < 16 or a['OBJECTID'] in gone:
                    continue
                name = (a['N_PLANTES'] or '').replace('SS+', '').replace('S+', '').split('+')[0]
                colour, _ = self.colour(p)
                r, g, b = colour
                lum = colour.mean()
                floors = FLOORS.get(name, 0) if not roof or abs(tall - was) < 1.8 else 0       # raised or lowered since
                looks_flat = bool(lum > 205 or (r - b > 62 and lum > 165) or (b > r + 4 and lum > 120))
                out.append({'poly': p, 'top': top, 'tall': tall, 'floors': floors, 'shed': shed, 'id': a['OBJECTID'], 'colour': colour,
                            'flat': is_flat(roof, looks_flat), 'roof': roof})
        return out

    def roof_top(self, p, roof):
        """Height of the highest point of a roof measured by lidar.py, and how far that is above the ground."""
        c = p.representative_point()
        top = roof[0] + (PARAPET if len(roof) < 6 else 0)
        return top, top - self.height(c.x, c.y)[0]

    def polygons_of(self, *kinds):
        out = []
        for f in self.load('volumes'):
            if f['attributes']['FNAME'].startswith(kinds):
                for ring in f['geometry']['rings']:
                    if len(ring) > 3:
                        p = Polygon(self.xy(ring)).buffer(0)
                        if p.area > 1 and p.geom_type == 'Polygon':
                            out.append(p)
        return out

    def points(self, kind):
        return [(*self.xy([(f['geometry']['x'], f['geometry']['y'])])[0], f['attributes'].get('ANGLE') or 0)
                for f in self.load('points') if f['attributes']['CELA'] == kind]

    def walls(self, kind):
        """kind: muro for walls, cercado for fences"""
        out = []
        for f in self.load('walls'):
            if kind not in f['attributes']['NOMBRE_OG']:
                continue
            for path in f['geometry']['paths']:
                ln = LineString(self.xy(path)) if len(path) > 1 else None
                if ln and ln.length > 1:
                    out.append(ln)
        return out

    def plots(self):
        for f in self.load('plots'):
            for ring in f['geometry']['rings']:
                yield Polygon(self.xy(ring)).buffer(0), f['attributes']['antigu']

    # ------------------------------------------------ trees seen in the photo: (x, y, radius)
    def roadway(self, blocks, street, built):
        """Open ground beside the streets that the survey leaves outside every block: parking bays,
        widenings and lanes. The photo has to show it as grey as a street, not as earth or plants."""
        out = []
        rest = blocks.buffer(14).buffer(-14).difference(unary_union([blocks, street, built])).buffer(-0.3).buffer(0.3)
        for p in getattr(rest, 'geoms', [rest]):
            if p.area < 6 or p.distance(street) > 0.7:
                continue
            x0, y0, x1, y1 = p.bounds
            k, i, j = self.scale, int((self.half - y1) * self.scale), int((x0 + self.half) * self.scale)
            mask = Image.new('1', (int((x1 - x0) * k) + 2, int((y1 - y0) * k) + 2))
            ImageDraw.Draw(mask).polygon([((x - x0) * k, (y1 - y) * k) for x, y in p.exterior.coords], fill=1)
            im = self.photo[i:i + mask.height, j:j + mask.width].astype(int)
            r, g, b = im[np.asarray(mask)[:im.shape[0], :im.shape[1]]].T
            if len(r) and ((r - b < 24) & (2 * g - r - b < 9)).mean() > 0.6:
                out.append(p.buffer(0.4))
        return out

    def trees(self, built):
        k = self.scale / 2
        im = self.photo.reshape(len(self.photo) // 2, 2, len(self.photo) // 2, 2, 3).mean((1, 3))
        r, g, b = im[..., 0], im[..., 1], im[..., 2]
        lum = im.mean(-1)
        green = binary_opening((2 * g - r - b > 9) & (g > r + 1) & (lum < 128) & (lum > 28), iterations=1)
        d = distance_transform_edt(green)
        d = np.where(d > 7.5 * k, 0, d)                       # lawns and the football pitch
        smooth = gaussian_filter(d, 1)
        peaks = np.argwhere((smooth == maximum_filter(smooth, 5)) & (d > 1.0 * k))
        order = np.argsort([-d[i, j] for i, j in peaks])
        prepare(built)
        taken = np.zeros(green.shape, bool)
        out = []
        for n in order:
            i, j = peaks[n]
            if taken[i, j]:
                continue
            rad = d[i, j] / k * 1.18
            x, y = (j + 0.5) / k - self.half, self.half - (i + 0.5) / k
            if built.contains(Point(x, y)):
                continue
            m = int(rad * k * 0.95) + 1
            taken[max(i - m, 0):i + m + 1, max(j - m, 0):j + m + 1] = True
            out.append((x, y, rad))
        return out


def edges(vols, i, tree, street, properties):
    """Walls of volume i: 's' on a street, 'b' at the back, 'p' above a lower neighbour,
    'x' hidden behind a higher one. Long walls are cut where that changes, and where one house ends and the next begins."""
    v = vols[i]
    ring = list(v['poly'].exterior.coords)[:-1]
    if not v['poly'].exterior.is_ccw:
        ring.reverse()
    near = [j for j in tree.query(v['poly'].buffer(0.4)) if j != i]
    corners = [c for j in near for c in vols[j]['poly'].exterior.coords]
    pts, flags = [], ''
    for a, b in zip(ring, ring[1:] + ring[:1]):
        l = math.dist(a, b)
        if l < 0.02:
            continue
        ux, uy = (b[0] - a[0]) / l, (b[1] - a[1]) / l
        cuts = {0.0, l}
        for cx, cy in corners:
            t, d = (cx - a[0]) * ux + (cy - a[1]) * uy, abs((cx - a[0]) * uy - (cy - a[1]) * ux)
            if d < 0.25 and 0.35 < t < l - 0.35 and all(abs(t - c) > 0.35 for c in cuts):
                cuts.add(t)
        cuts = sorted(cuts)
        parts = []
        for t0, t1 in zip(cuts, cuts[1:]):
            t = (t0 + t1) / 2
            q = Point(a[0] + ux * t + uy * 0.3, a[1] + uy * t - ux * 0.3)
            hit = [j for j in near if vols[j]['poly'].contains(q)]
            if hit:
                j = max(hit, key=lambda n: vols[n]['top'])
                ends = [(a[0] + ux * s, a[1] + uy * s) for s in (t0, t, t1)]
                kind = 'x' if all(surface(vols[j], *e) >= surface(v, *e) + 0.03 for e in ends) else 'p'
            else:
                far = Point(a[0] + ux * t + uy * 1.0, a[1] + uy * t - ux * 1.0)
                kind = 's' if street.contains(far) else 'b'
            if parts and parts[-1][1] == kind:
                parts[-1][2] = t1
            else:
                parts.append([t0, kind, t1])
        for t0, kind, t1 in parts:
            for t in [t0] + (properties.ends(a, (ux, uy), t0, t1) if kind == 's' else []):
                pts.append((a[0] + ux * t, a[1] + uy * t))
                flags += kind
    return pts, flags


class Properties:
    """The survey draws houses of the same height side by side as one building. The plots of the cadastre tell them apart."""
    NARROWEST = 2.2         # metres of street front; less than this is a plot drawn a little beside its house

    def __init__(self, plots, together):
        self.plots, self.tree = plots, STRtree(plots)
        self.together = [Point(p) for p in together]        # fronts of a single house that stands on two plots

    def at(self, x, y):
        p = Point(x, y)
        return next((j for j in self.tree.query(p) if self.plots[j].contains(p)), None)

    def ends(self, a, u, t0, t1, step=0.1):
        """Where the front from t0 to t1, along u from the corner a, passes from one property to the next."""
        wall = LineString([(a[0] + u[0] * t, a[1] + u[1] * t) for t in (t0, t1)])
        if t1 - t0 < 2 * self.NARROWEST or any(wall.distance(p) < 0.5 for p in self.together):
            return []
        runs = []
        for k in range(round((t1 - t0) / step)):
            t = t0 + (k + 0.5) * step
            j = self.at(a[0] + u[0] * t - u[1] * 1.2, a[1] + u[1] * t + u[0] * 1.2)         # 1.2 m inside the wall
            if j is not None and runs and runs[-1][0] == j:
                runs[-1][2] = t + step / 2
            elif j is not None:
                runs.append([j, t - step / 2, t + step / 2])
        runs = [r for r in runs if r[2] - r[1] > self.NARROWEST]
        return [(p[2] + q[1]) / 2 for p, q in zip(runs, runs[1:]) if p[0] != q[0]]


def assign(vols, polys):
    """Volume -> index of the house plot that holds most of it, or None."""
    tree = STRtree(polys)
    out = []
    for v in vols:
        best, share = None, 0.3 * v['poly'].area
        for j in tree.query(v['poly']):
            s = polys[j].intersection(v['poly']).area
            if s > share:
                best, share = int(j), s
        out.append(best)
    return out
