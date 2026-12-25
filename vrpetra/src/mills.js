// The towers of the old windmills. Twelve of the nineteen in Petra still stand, without their sails: round, a little
// narrower at the top, of rubble with small square windows under a flat rim. Photographs show two of them.
import { rgb } from './build.js';
import { AVERAGE } from './textures.js';
import { rng } from './world.js';

const SEEN = {
    '5a74fae9-dd08': { col: '#c9ab8c', windows: [[0.55, 0.8], [1.25, 0.79], [2.9, 0.8]] },
    '7f29fbd1-9e74': { col: '#f0dcb8', rim: 0.24, tall: 1.05, windows: [[0.5, 0.52], [2.2, 0.75], [1.35, 0.2]] },
};
const SIDES = 28, even = hex => rgb(hex, 1 / AVERAGE);

export function mill(world, b, v, out) {
    const { x, z, r } = v.round, seen = SEEN[b.id] || {}, random = rng(b.id + 'mill'), R = out.rubble, S = out.stone;
    const low = Math.min(...v.pts.map(p => world.height(...p))) - 0.6, top = v.t / 100, thick = seen.rim || 0.16, foot = r * 1.03, head = r * 0.95;
    const col = even(seen.col || ['#c9ab8c', '#d8bd98', '#cfb594'][Math.floor(random() * 3)]), stone = even('#e0cba8');
    R.worn = 0.7; S.worn = 0.5;
    R.prism(x, low, z, foot, head, top - thick - low, SIDES, 3.4, col, 0, false);
    // the rim, seen from below and from above
    S.prism(x, top - thick, z, head + 0.03, head + 0.09, thick * 0.6, SIDES, 4, stone, 0, false);
    S.prism(x, top - thick * 0.4, z, head + 0.09, head + 0.09, thick * 0.4, SIDES, 4, stone);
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
