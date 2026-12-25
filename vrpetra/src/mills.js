// The towers of the old windmills. Twelve of the nineteen in Petra still stand, without their sails: round, a little
// narrower at the top, of rubble with small square windows under a flat rim. Photographs show two of them.
import { rgb } from './build.js';
import { roof } from './shapes.js';
import { AVERAGE } from './textures.js';
import { rng } from './world.js';

const SEEN = {
    '5a74fae9-dd08': { col: '#c9ab8c', windows: [[0.55, 0.8], [1.25, 0.79], [2.9, 0.8]] },
    '7f29fbd1-9e74': { col: '#f0dcb8', rim: 0.24, tall: 1.05, windows: [[0.5, 0.52], [2.2, 0.75], [1.35, 0.2]] },
    '8a6ed284-4d96': { slant: true, windows: [[1.9, 0.45]] },          // cut down, under a sloping roof
};
const SIDES = 28, even = hex => rgb(hex, 1 / AVERAGE);

export function mill(world, b, v, out) {
    const { x, z, r } = v.round, seen = SEEN[b.id] || {}, random = rng(b.id + 'mill'), R = out.rubble, S = out.stone;
    const low = Math.min(...v.pts.map(p => world.height(...p))) - 0.6, top = v.t / 100, thick = seen.rim || 0.16, foot = r * 1.03, head = r * 0.95;
    const col = even(seen.col || ['#c9ab8c', '#d8bd98', '#cfb594'][Math.floor(random() * 3)]), stone = even('#e0cba8');
    R.worn = 0.7; S.worn = 0.5;
    if (seen.slant) {
        const [, east, north, turn, , fall] = v.o, t = turn * Math.PI / 180;            // the measured roof, as in Houses.volume
        const height = (px, pz) => top - Math.max(0, -(px - east / 100) * Math.sin(t) - (pz + north / 100) * Math.cos(t)) * fall;
        const ring = (r, up) => Array.from({ length: SIDES }, (_, i) => {
            const a = i / SIDES * 2 * Math.PI, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
            return [px, up ? height(px, pz) + up - 0.1 : low, pz];
        });
        const below = ring(foot, 0), above = ring(head, 0.04), w = 2 * Math.PI * foot / SIDES / 3.4;
        below.forEach((p, i) => {
            const j = (i + 1) % SIDES, q = above[i], n = above[j];
            R.quad(below[j], p, q, n, [i * w, low / 3.4], [(i + 1) * w, low / 3.4], [(i + 1) * w, q[1] / 3.4], [i * w, n[1] / 3.4], col);
        });
        roof(out.roofs, ...ring(head + 0.12, 0.1));
    } else {
        R.prism(x, low, z, foot, head, top - thick - low, SIDES, 3.4, col, 0, false);
        // the rim, seen from below and from above
        S.prism(x, top - thick, z, head + 0.03, head + 0.09, thick * 0.6, SIDES, 4, stone, 0, false);
        S.prism(x, top - thick * 0.4, z, head + 0.09, head + 0.09, thick * 0.4, SIDES, 4, stone);
    }
    const windows = seen.windows || [[random() * 6.3, 0.8], [random() * 6.3, 0.55]];
    for (const [a, h] of windows) {
        const y = low + 0.6 + (top - low - 0.6) * h, q = foot + (head - foot) * (y - low) / (top - low), w = seen.rim ? 0.55 : 0.42, tall = seen.tall || 0.5;
        const c = Math.cos(a), s = Math.sin(a), turn = Math.PI / 2 - a, at = d => [x + c * d, z + s * d];
        const [fx, fz] = at(q - 0.06), [ox, oz] = at(q - 0.03);
        for (const [side, up, wide, high] of [[0, -0.12, w + 0.36, 0.12], [0, tall, w + 0.36, 0.2], [-(w + 0.16) / 2, 0, 0.16, tall], [(w + 0.16) / 2, 0, 0.16, tall]])
            S.box(fx - s * side, y + up, fz + c * side, wide, high, 0.16, 4, stone, turn);
        out.sills.box(ox, y, oz, w, tall, 0.08, 1, [0.018, 0.015, 0.013], turn);
    }
    b.top ??= top;
    b.front ??= { a: v.pts[0], b: v.pts[1], ground: low + 0.6 };
}
