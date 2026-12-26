"""What closes the yards and gardens: the walls and fences of the survey, joined to the houses, and gates where a wall along
a street has an opening. Used by build_data.py."""
import os

import numpy as np
from PIL import Image
from shapely import STRtree, prepare
from shapely.geometry import LineString, Point
from shapely.ops import linemerge, substring, unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
HALF = 640


def lines(g):
    if g.geom_type in ('LineString', 'LinearRing'):
        return [LineString(g.coords)] if g.length else []
    return [x for p in getattr(g, 'geoms', []) for x in lines(p)]


def polygons(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]


def merged(g):
    return lines(linemerge(g)) if g.geom_type == 'MultiLineString' else lines(g)


def public_ground(street, plots, pavements, built, roads, widths, open_ground):
    """The streets up to the real edge of the yards. The map only knows the middle line of a street; the survey has the
    outline of every block. Streets built since then, and squares, stay."""
    deep = plots.buffer(-1.0)
    newer = [p.buffer(widths.get(c, 3.6) + 1.6) for ln, c, _ in roads for p in lines(ln.intersection(deep)) if p.length > 6]
    yards = plots.difference(unary_union([open_ground, *newer]))
    ground = unary_union([street.difference(yards), pavements.intersection(street.buffer(4))]).difference(built)
    ground = ground.buffer(-0.15, join_style='mitre').buffer(0.15, join_style='mitre')
    return unary_union([p for p in polygons(ground) if p.area > 12])


def enclosures(drawn, wires, street, plots, built, skip):
    """drawn, wires: the walls and the fences of the survey. Returns walls [(line, height in dm, 0 when not known)], fences
    [line] and gates [line]."""
    houses = polygons(built)
    tree = STRtree(houses)
    away = unary_union([skip, built.buffer(0.15), street.buffer(-0.6)])

    def clean(ls):
        return [ln for ln in merged(unary_union(ls).difference(away)) if ln.length > 0.5]

    walls, fences = clean(drawn), clean(wires)
    surveyed = len(walls)
    # Where the edge of a yard has no wall in the survey, the laser has to find one.
    town = built.buffer(14).buffer(-6)
    edge = unary_union([LineString(r.coords) for p in polygons(street) for r in [p.exterior, *p.interiors]])
    edge = edge.intersection(plots.boundary.buffer(0.5)).difference(unary_union([skip, built.buffer(0.3), unary_union(walls + fences).buffer(1.0)]))
    walls += [ln for ln in merged(edge.intersection(town)) if ln.length > 0.6]

    every = [ln.simplify(0.1) for ln in walls + fences]
    near = STRtree(every)

    def joined(ln):
        """Each end carried on to the house or wall beside it, so that no gap is left."""
        pts = list(ln.coords)
        for end in (0, -1):
            q, c = Point(pts[end]), None
            b = houses[tree.nearest(q)]
            if b.distance(q) < 1.0:
                c = b.exterior.interpolate(b.exterior.project(q))
            else:
                others = [every[i] for i in near.query(q.buffer(1.3)) if every[i] is not ln and 0.02 < every[i].distance(q) < 1.3]
                if others:
                    o = min(others, key=q.distance)
                    c = o.interpolate(o.project(q))
            if c is not None and c.distance(q) > 0.02:
                pts.insert(0 if end == 0 else len(pts), (c.x, c.y))
        return LineString(pts)

    every = [joined(ln) for ln in every]
    walls, fences = every[:len(walls)], every[len(walls):]
    beside, village = street.boundary.buffer(1.0), town.buffer(4)
    prepare(beside)
    prepare(village)
    with Image.open(os.path.join(HERE, 'lidar-low.png')) as im:
        low = np.asarray(im) / 50.0 - 0.02
    stand, gates, stumps = [], [], []
    for n, ln in enumerate(walls):
        for a, b, up, height in runs(ln, low):
            part = substring(ln, a, b)
            if up:
                stand.append((part, height))
                if n >= surveyed and part.length < 3:
                    stumps.append(len(stand) - 1)
                continue
            middle = part.interpolate(0.5, normalized=True)
            if not beside.contains(middle) or not village.contains(middle):
                continue
            straight = Point(part.coords[0]).distance(Point(part.coords[-1])) > 0.97 * part.length
            if part.length < 6.5 and straight:
                gates.append((part, n < surveyed))
            elif n < surveyed:
                fences.append(part)
    # a short piece that nobody surveyed and that hangs on nothing at one end is no wall
    loose = STRtree([w for w, _ in stand])
    stumps = {i for i in stumps for k in (0, -1) if houses[tree.nearest(Point(stand[i][0].coords[k]))].distance(Point(stand[i][0].coords[k])) > 0.4
              and len(loose.query(Point(stand[i][0].coords[k]).buffer(0.4), predicate='intersects')) < 2}
    stand = [w for i, w in enumerate(stand) if i not in stumps]
    openings = [LineString([p.coords[0], p.coords[-1]]) for p, sure in gates if sure]

    # What is still open along the edge of a yard between two walls or houses: a chink is walled up, a wider place gets a
    # gate and a whole short side a fence. Longer stretches without a wall in the survey stay open ground.
    closed = [w for w, _ in stand] + fences + openings
    solid = STRtree(closed + houses)
    things = closed + houses
    edge = plots.boundary.intersection(street.buffer(1.5)).difference(unary_union([skip, built.buffer(0.1), unary_union(closed).buffer(0.35)]))
    for part in merged(edge.intersection(village)):
        p, q = Point(part.coords[0]), Point(part.coords[-1])
        size = p.distance(q)
        if part.length > 14 or size < 0.97 * part.length or size < 0.1:
            continue
        m, u, v = part.interpolate(0.5, normalized=True), (q.x - p.x) / size, (q.y - p.y) / size
        if solid.query(LineString([(m.x - v * 1.6, m.y + u * 1.6), (m.x + v * 1.6, m.y - u * 1.6)]), predicate='intersects').size:
            continue                                       # there is one a little behind it
        ends = []
        for k in (p, q):
            o = things[solid.nearest(k)]
            o = o.exterior if o.geom_type == 'Polygon' else o
            c = o.interpolate(o.project(k))
            if c.distance(k) < 0.7:
                ends.append(c)
        if len(ends) < 2:
            continue
        part = LineString(ends)
        if part.length < 0.9:
            stand.append((part, 0))
        elif part.length < 6.5:
            openings.append(part)
        else:
            fences.append(part)
    return stand, fences, openings


def runs(ln, low):
    """The parts of a wall that the laser survey met and those it did not: (from, to, whether it stands, height in dm). The
    survey map also draws kerbs, steps and plot borders as walls; where nothing stands there, there is no wall."""
    n, k = len(low), max(2, round(ln.length / 0.5))
    xy = np.array([ln.interpolate((i + 0.5) / k * ln.length).coords[0] for i in range(k)])
    i, j = ((HALF - xy[:, 1]) * 2).astype(int).clip(1, n - 2), ((xy[:, 0] + HALF) * 2).astype(int).clip(1, n - 2)
    h = np.max([low[i, j], low[i - 1, j], low[i + 1, j], low[i, j - 1], low[i, j + 1]], 0)
    h[(h < 0) | (h > 2.6)] = np.nan                        # not measured, or under a tree or an eave
    up = np.where(np.isnan(h), np.nan, h > 0.35)
    share = np.full(k, np.nan)
    for m in range(k):                                     # judged over four and a half metres
        u = up[max(0, m - 4):m + 5]
        if (~np.isnan(u)).sum() > 1:
            share[m] = np.nanmean(u)
    judged = np.flatnonzero(~np.isnan(share))
    # where trees hide the wall it goes on as it does beside them; without any measurement it stays as drawn
    keep = [bool(not len(judged) or share[judged[abs(judged - m).argmin()]] > 0.35) for m in range(k)]
    for a, b, stands in split(keep):
        if stands and b - a < min(k, 7):                   # a short stump is a car or a bin beside the line
            keep[a:b] = [False] * (b - a)
    for a, b, stands in split(keep):
        if not stands and b - a < 3 and b - a < k:         # too narrow for a gate
            keep[a:b] = [True] * (b - a)
    out = []
    for a, b, stands in split(keep):
        q = h[a:b][up[a:b] == 1]
        if (b - a) * ln.length / k > 0.3:
            out.append((a / k * ln.length, b / k * ln.length, stands, round(10 * float(np.median(q))) if len(q) > 2 else 0))
    return out


def split(keep):
    out, a = [], 0
    for m in range(1, len(keep) + 1):
        if m == len(keep) or keep[m] != keep[a]:
            out.append((a, m, keep[a]))
            a = m
    return out
