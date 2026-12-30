"""Draws data/plan.svg, the street plan that draws itself on the first screen while the village loads.
Run it after tools/build_data.py:  python tools/plan.py"""
import json
import math
import os

DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
REACH = 560                     # metres from the middle to the edge


def simple(p, tol):
    """Leaves out the points that hardly bend the line (Douglas and Peucker)."""
    if len(p) < 3:
        return p
    (x0, y0), (x1, y1) = p[0], p[-1]
    l = math.hypot(x1 - x0, y1 - y0) or 1
    d = [abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / l if (x0, y0) != (x1, y1) else math.hypot(x - x0, y - y0) for x, y in p]
    i = max(range(len(p)), key=d.__getitem__)
    return [p[0], p[-1]] if d[i] < tol else simple(p[:i + 1], tol)[:-1] + simple(p[i:], tol)


streets = json.load(open(os.path.join(DATA, 'petra.json'), encoding='utf-8'))['streets']
lines = []
for s in streets:
    f = s['p']
    p = [(f[i] / 100, -f[i + 1] / 100) for i in range(0, len(f), 2)]
    near = min(math.hypot(x, z) for x, z in p)
    length = sum(math.dist(a, b) for a, b in zip(p, p[1:]))
    if near < REACH and length > 25 and s.get('k') not in ('footway', 'steps', 'path', 'track'):
        lines.append((near, simple(p, 3)))
lines.sort(key=lambda l: l[0])
rows = ''.join(f'<path pathLength="1" style="--n:{near / REACH:.2f}" d="M{" ".join(f"{x:.0f},{y:.0f}" for x, y in p)}"/>' for near, p in lines)
style = 'path{fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;stroke-dashoffset:1;animation:d 1.1s calc(var(--n)*1.8s) cubic-bezier(.3,.7,.2,1) forwards}@keyframes d{to{stroke-dashoffset:0}}@media(prefers-reduced-motion:reduce){path{animation:none;stroke-dashoffset:0}}'
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-REACH - 60} {-REACH - 60} {2 * REACH + 120} {2 * REACH + 120}"><style>{style}</style>{rows}</svg>\n'
open(os.path.join(DATA, 'plan.svg'), 'w', encoding='utf-8').write(svg)
print(len(lines), 'streets,', len(svg), 'bytes')
