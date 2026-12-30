// The sports ground Na Capitana: football pitch with its stand, a small pitch, the swimming pool, the tennis court, two padel
// courts outdoors and two in the hall beside them, the playground and the bar. Plan, heights, lines and masts are from the laser survey of
// 2024 and the aerial photos of 2023 and 2024 (PNOA, IDEIB). The playground and the front of the bar follow photos taken
// at night in December 2026; the other doors and windows, the
// east and south side of the hall and the seats under the roof of the stand are a guess.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { cafeTable } from './props.js';
import { wires } from './schoolyard.js';
import { roof } from './shapes.js';
import { lay } from './station_square.js';
import { evenly } from './textures.js';

// Places are metres [s, t] along and across the pitches: s to the east-north-east, t to the north-north-west
const O = [585, -95], C = 0.9602, N = 0.2793, TURN = Math.atan2(N, C);
const at = (s, t) => [O[0] + C * s - N * t, O[1] - N * s - C * t];
const back = (x, z) => [C * (x - O[0]) - N * (z - O[1]), -N * (x - O[0]) - C * (z - O[1])];

const PITCH = [-87.6, -20.3, -45.6, 60.7], SMALL = [-16.2, -0.8, -42.4, -14.7], TENNIS = [30.8, 47.2, -40, 0.3], HALL = [5, 30.5, -44, 2.7];
const DECK = [27.4, 48.2, 7.4, 50.3], POOL = [32.7, 44.9, 19.7, 44.5], KIDS = [32.7, 44.9, 12.4, 18.4], BAR = [12.6, 20.3, 27.6, 50.5], PADEL = [[5.2, 15.2], [16.9, 26.9]];
const FLOOR = 3.42, SIDE = 2.82, BREAK = -19.7;               // heights of the floor of the hall and of the paving round the pool
const within = ([a, b, c, d], s, t, e = 0) => s > a - e && s < b + e && t > c - e && t < d + e;
// Where no tree of the survey can stand
export const onCourt = (x, z) => { if (x < 480 || z > 0 || z < -190) return false; const [s, t] = back(x, z); return [PITCH, SMALL, TENNIS, [2.4, 33, -47, 5.4], [-12, 5, 27, 58], [5, 12.6, 43, 52], [55, 97, 31, 45], DECK, BAR, [5, 27.4, -66, -44], [5.5, 25, 28, 45], [47.5, 54.5, -4, 47]].some(r => within(r, s, t)); };

// The high wall round the yard and the back of the pavilion to the car park, on both
// sides of the mini field and round the big pitch: [east, north, height of its top] at its corners, from the laser survey
export const TALL = [
    [[656.5, 76.6, 5.73], [650.8, 91.2, 5.6], [690.2, 107, 5], [667.3, 167.1, 3.95]],
    [[640, 142.4, 3.5], [667.2, 152.8, 3.4], [667.6, 151.5, 3.4]],
    [[624.95, 157.44, 2.65], [667.3, 167.1, 2.3]],
    [[667.3, 167.1, 1.9], [661.3, 182.4, 1.3], [668.2, 183.7, 1]],
    // round the big pitch without a gap: from the car park along the road, down the lane on its west side and back along the south
    [[553.1, 142.6, 4.6], [552.1, 147.2, 4.5], [547.4, 148, 4.4], [537.6, 146, 4.5], [535.3, 154.8, 4.45], [533.1, 156.6, 4.4], [510, 152, 4.4], [487.8, 147.6, 4.5], [476, 145.1, 4.45], [469.4, 143.7, 4.2],
        [470.4, 137, 4.3], [471.7, 131, 4.4], [473.6, 122, 4.5], [475.9, 116, 4.45], [476.5, 109.5, 4.55], [477.9, 103.3, 4.55], [480.8, 93.2, 4.7], [483.4, 88.5, 4.8], [492.1, 72, 5], [499.5, 56.6, 5.35], [501.6, 50.2, 5.6],
        [502.6, 46, 5.6], [505.3, 37.5, 5.65], [509.1, 22.8, 5.6], [513.3, 7.5, 5.45], [545, 15.9, 5.75], [587.1, 27, 6.1], [620, 35.8, 6.2], [640, 41.2, 6.1], [667.4, 48.4, 6.1], [662.6, 58, 5.9], [656.5, 76.6, 5.73]],
];

// The tall trees in a row between the small pitch and the hall: [x, z, radius, height]
export const COURT_TREES = [[1, -3, 10.4], [0.9, -8.5, 8.7], [1, -13.4, 8.6], [1.3, -19, 8.1], [1.2, -25.4, 9.3], [0.8, -32, 9.3], [1, -37.6, 10], [0.9, -43, 9.6],
    // and those round the playground
    [1, 48, 7.8], [0.9, 42.4, 7.8], [0.9, 36, 6.8], [0.6, 29.8, 8], [-8.8, 44.5, 6.4], [-8.9, 35.2, 6.4], [-9.8, 54.8, 8.4], [-5, 55.2, 7], [2.2, 24, 7],
    // and the row along the wall of the pool, clear of the paved way to the changing rooms
    [49.15, 43.5, 7], [49.15, 31.5, 7.9], [49.15, 26, 7.2], [49.15, 20, 7.4], [49.15, 13.8, 8.7], [49.15, 7, 8.4], [49.15, 0, 9],
    // the row between the tennis court and the yard
    [54.2, -12, 7], [54.3, -23.7, 7], [53.9, -29.4, 6.6], [54, -35.5, 6.8], [55, -41.4, 6.8], [44.4, -44.2, 4.2], [38.7, -42.8, 4.6]].map(([s, t, h]) => [...at(s, t), 3.1, h]);

const WHITE = rgb('#f3f1ea'), LINE = rgb('#eef2ee'), CREAM = rgb('#e9dfcb'), STEEL = rgb('#aab0b2'), DARK = [0.05, 0.06, 0.07], CONCRETE = rgb('#cfc9bd'), TEAL = rgb('#3a8a92'), GREEN = rgb('#6d9a80'), TURF = rgb('#4a6350');

// Before the ground is made, which stays out of the hall
export function openSports(world) {
    const [a, b, c, d] = HALL;
    if (world.data.buildings.some(b => b.k === 'club')) world.cuts.push([at(a + 0.1, c + 0.1), at(b - 0.1, c + 0.1), at(b - 0.1, d - 0.1), at(a + 0.1, d - 0.1)]);
}

export function* buildSports(world, materials, tex, shade) {
    const group = new THREE.Group();
    group.name = 'sports';
    if (!world.data.buildings.some(b => b.k === 'club')) return group;
    const W = new Mesher(), M = new Mesher(), T = new Mesher(), F = new Mesher(), L = new Mesher(), NET = new Mesher(), G = new Mesher(), D = new Mesher(), P = new Mesher();
    const ground = (s, t) => world.height(...at(s, t));
    // Box with its middle at s, t, from height y; w along s, d along t
    const box = (m, s, t, y, w, h, d, col, turn = 0) => { const [x, z] = at(s, t); m.box(x, y, z, w, h, d, 4, col, TURN + turn); };
    const pole = (s, t, r, h, col = STEEL, y = ground(s, t)) => { const [x, z] = at(s, t); M.prism(x, y - 0.2, z, r, r, h + 0.2, 8, 1, col); };
    const line = (a, b, c, d) => world.addLine(...at(a, b), ...at(c, d));
    const ring = ([a, b, c, d]) => { line(a, c, b, c); line(b, c, b, d); line(b, d, a, d); line(a, d, a, c); };
    const floor = (m, [a, b, c, d], col, lift = 0.03) => lay(world, m, [at(a, c), at(b, c), at(b, d), at(a, d)], col, 4, TURN, lift);
    const flat = (m, [a, b, c, d], y, col) => { const p = (s, t) => { const [x, z] = at(s, t); return [x, y, z]; }, u = (s, t) => [s / 4, t / 4]; m.quad(p(a, c), p(b, c), p(b, d), p(a, d), u(a, c), u(b, c), u(b, d), u(a, d), col); };
    const beam = (m, a, b, r, col) => {                       // round bar between two points [s, t, y]
        const [p, q] = [a, b].map(([s, t, y]) => { const [x, z] = at(s, t); return new THREE.Vector3(x, y, z); }), d = q.clone().sub(p), l = d.length();
        m.add(new THREE.CylinderGeometry(r, r, l, 6), new THREE.Matrix4().compose(p.add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col);
    };
    // Mesh or glass between two places, from the heights y0, y1 at its ends up to the heights h0, h1
    const pane = (m, a, b, y0, y1, h0, h1, col, size = 1) => {
        const p = at(...a), q = at(...b), l = Math.hypot(b[0] - a[0], b[1] - a[1]) / size;
        m.quad([p[0], y0, p[1]], [q[0], y1, q[1]], [q[0], h1, q[1]], [p[0], h0, p[1]], [0, 0], [l, 0], [l, (h1 - y1) / size], [0, (h0 - y0) / size], col);
    };
    const mesh = (a, b, h, col = STEEL, step = 3, solid = true) => {      // a fence of wire on posts
        const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), p = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
        for (let k = 0; k <= n; k++) {
            const u = p(k), y = ground(...u);
            pole(...u, 0.03, h, col);
            if (k === n) break;
            const v = p(k + 1), z = ground(...v);
            pane(NET, u, v, y, z, y + h, z + h, col); beam(M, [...u, y + h], [...v, z + h], 0.02, col);
        }
        if (solid) line(...a, ...b);
    };
    const wall = (a, b, h, col = CREAM, thick = 0.22) => {    // a rendered wall, h above the ground
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 5), turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const p = (k, o, y) => { const [x, z] = at(a[0] + (b[0] - a[0]) * k / n - Math.sin(turn) * o, a[1] + (b[1] - a[1]) * k / n + Math.cos(turn) * o); return [x, y, z]; };
        const up = Array.from({ length: n + 1 }, (_, k) => ground(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) + h), e = thick / 2;
        for (let k = 0; k < n; k++) {
            for (const [i, j, o] of [[k, k + 1, -e], [k + 1, k, e]]) W.quad(p(i, o, up[i] - h - 0.6), p(j, o, up[j] - h - 0.6), p(j, o, up[j]), p(i, o, up[i]), [i * l / n / 4, 0], [j * l / n / 4, 0], [j * l / n / 4, h / 4], [i * l / n / 4, h / 4], col);
            W.quad(p(k, -e, up[k]), p(k + 1, -e, up[k + 1]), p(k + 1, e, up[k + 1]), p(k, e, up[k]), [0, 0], [1, 0], [1, 0.05], [0, 0.05], col);
        }
        for (const [k, o] of [[0, 1], [n, -1]]) W.quad(p(k, e * o, up[k] - h - 0.6), p(k, -e * o, up[k] - h - 0.6), p(k, -e * o, up[k]), p(k, e * o, up[k]), [0, 0], [0.05, 0], [0.05, h / 4], [0, h / 4], col);
        line(...a, ...b);
    };
    // A high rendered wall through places [s, t, height of its top], with a coping
    const tall = way => way.slice(1).forEach((b, i) => {
        const a = way[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [-(b[1] - a[1]) / l * 0.13, (b[0] - a[0]) / l * 0.13], cream = rgb('#d3c8b2');
        for (const [p, q, k] of [[a, b, -1], [b, a, 1]]) {
            const [u, v] = [at(p[0] + o[0] * k, p[1] + o[1] * k), at(q[0] + o[0] * k, q[1] + o[1] * k)];
            W.quad([u[0], p[2] - 4.4, u[1]], [v[0], q[2] - 4.4, v[1]], [v[0], q[2], v[1]], [u[0], p[2], u[1]], [0, 0], [l / 4, 0], [l / 4, 1.1], [0, 1.1], cream);
        }
        const c = (p, k) => { const [x, z] = at(p[0] + o[0] * k * 1.25, p[1] + o[1] * k * 1.25); return [x, p[2] + 0.01, z]; };
        W.quad(c(a, -1), c(b, -1), c(b, 1), c(a, 1), [0, 0], [l / 4, 0], [l / 4, 0.08], [0, 0.08], CONCRETE);
        for (const [p, k] of [[a, 1], [b, -1]]) { const [u, v] = [at(p[0] + o[0] * k, p[1] + o[1] * k), at(p[0] - o[0] * k, p[1] - o[1] * k)]; W.quad([u[0], p[2] - 4.4, u[1]], [v[0], p[2] - 4.4, v[1]], [v[0], p[2], v[1]], [u[0], p[2], u[1]], [0, 0], [0.07, 0], [0.07, 1.1], [0, 1.1], cream); }
        line(a[0], a[1], b[0], b[1]);
    });
    for (const way of TALL) tall(way.map(([x, n, h]) => [...back(x, -n), h]));
    // Four walls up to a flat or sloping roof; `top` gives its height at s, t
    const house = ([a, b, c, d], top, col, m = W) => {
        for (const [p, q] of [[[a, c], [b, c]], [[b, c], [b, d]], [[b, d], [a, d]], [[a, d], [a, c]]]) {
            const u = at(...p), v = at(...q);
            m.wall(...u, ...v, Math.min(ground(...p), ground(...q)) - 0.6, top(...p), 4, col, top(...q));
        }
        ring([a, b, c, d]);
    };
    const slab = ([a, b, c, d], y, h, col, m = W) => box(m, (a + b) / 2, (c + d) / 2, y, b - a, h, d - c, col);
    // A door or window on a wall: `side` is e, w, n or s, `u` its place along the wall that lies at `v`
    const opening = (side, u, v, y, w, h, kind = 'window', col = WHITE) => {
        const ns = side === 'n' || side === 's', e = side === 'e' || side === 'n' ? 1 : -1, put = (m, o, q, du, dy, a, b, c) => { const p = v + e * o; ns ? box(m, u + du, p, y + dy, a, b, q, c) : box(m, p, u + du, y + dy, q, b, a, c); };
        put(kind === 'door' ? M : D, 0.02, 0.06, 0, 0, w, h, kind === 'door' ? col : DARK);
        for (const k of [-1, 1]) put(M, 0.05, 0.08, k * (w / 2 - 0.03), 0, 0.07, h, WHITE);
        put(M, 0.05, 0.08, 0, h - 0.07, w, 0.07, WHITE);
        if (kind !== 'door') { put(M, 0.05, 0.08, 0, 0, w, 0.07, WHITE); const n = Math.round(w / 1.1); for (let i = 1; i < n; i++) put(M, 0.05, 0.07, -w / 2 + w * i / n, 0, 0.05, h, WHITE); }
    };
    // ---- painted lines
    const stripe = (a, b, w = 0.1, lift = 0.05) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2];
        lay(world, L, [at(a[0] - n[0], a[1] - n[1]), at(b[0] - n[0], b[1] - n[1]), at(b[0] + n[0], b[1] + n[1]), at(a[0] + n[0], a[1] + n[1])], LINE, 1, 0, lift);
    };
    const frame = (a, b, c, d, w) => { stripe([a - w / 2, c], [b + w / 2, c], w); stripe([a - w / 2, d], [b + w / 2, d], w); stripe([a, c], [a, d], w); stripe([b, c], [b, d], w); };
    const arc = (s, t, r, from, to, w = 0.1) => { const n = Math.ceil((to - from) * r / 1.2), p = k => { const a = from + (to - from) * k / n; return [s + Math.cos(a) * r, t + Math.sin(a) * r]; }; for (let k = 0; k < n; k++) stripe(p(k), p(k + 1), w); };
    // Goal with its line on t (turned: on s); `e` is the side its net is on
    const goal = (s, t, w, h, e, deep = 1.6, turned = false) => {
        const p = (u, v, y) => (turned ? [s + v * e, t + u, y] : [s + u, t + v * e, y]), y = ground(s, t), r = w > 7 ? 0.06 : 0.05;
        for (const k of [-w / 2, w / 2]) {
            beam(M, p(k, 0, y), p(k, 0, y + h), r, WHITE); beam(M, p(k, 0, y + h), p(k, deep * 0.45, y + h), 0.025, WHITE); beam(M, p(k, deep * 0.45, y + h), p(k, deep, y + 0.05), 0.025, WHITE); beam(M, p(k, 0, y + 0.05), p(k, deep, y + 0.05), 0.025, WHITE);
            const [a, b, c, d] = [p(k, 0, y), p(k, deep, y), p(k, deep * 0.45, y + h), p(k, 0, y + h)].map(([u, v, q]) => { const [x, z] = at(u, v); return [x, q, z]; });
            NET.quad(a, b, c, d, [0, 0], [deep / 0.5, 0], [deep * 0.9, h / 0.5], [0, h / 0.5], WHITE);
        }
        beam(M, p(-w / 2, 0, y + h), p(w / 2, 0, y + h), r, WHITE); beam(M, p(-w / 2, deep, y + 0.05), p(w / 2, deep, y + 0.05), 0.025, WHITE);
        for (const [u, v, a, b] of [[deep, deep * 0.45, 0, h], [deep * 0.45, 0, h, h]]) {
            const [A, B, Q, R] = [p(-w / 2, u, y + a), p(w / 2, u, y + a), p(w / 2, v, y + b), p(-w / 2, v, y + b)].map(([i, j, q]) => { const [x, z] = at(i, j); return [x, q, z]; });
            NET.quad(A, B, Q, R, [0, 0], [w / 0.5, 0], [w / 0.5, 4], [0, 4], WHITE);
        }
        const [a, b, c] = [p(-w / 2, 0), p(w / 2, 0), deep]; void c; line(a[0], a[1], b[0], b[1]);
        const [q, f] = [p(-w / 2, deep), p(w / 2, deep)]; line(q[0], q[1], f[0], f[1]); line(a[0], a[1], q[0], q[1]); line(b[0], b[1], f[0], f[1]);
    };

    world.zones.push({ name: 'Na Capitana', inside: (x, z) => { if (x < 470 || z > 5) return false; const [s, t] = back(x, z); return within([-94, 98, -69, 54], s, t); } });
    for (const part of [lane, football, small, tennis, pool, hall, bar, changing, playground, mini]) { part(); yield; }

    // ------------------------------------------------------------ the football pitch, 63 by 100 m
    function football() {
        floor(F, PITCH, TURF);
        for (const r of [[-89.2, -87.6, -45.6, 60.7], [-20.3, -17.4, -45.6, 60.7]]) floor(F, r, rgb('#b98a7c'));
        const [a, b, c, d] = [-85.2, -22, -42.6, 57.4], m = (a + b) / 2, w = 0.12, h = (c + d) / 2;
        frame(a, b, c, d, w); stripe([a, h], [b, h], w); arc(m, h, 9.15, 0, Math.PI * 2, w); arc(m, h, 0.15, 0, Math.PI * 2, 0.2);
        for (const [t, e] of [[c, 1], [d, -1]]) {
            for (const [u, v] of [[20.16, 16.5], [9.16, 5.5]]) { stripe([m - u, t], [m - u, t + v * e], w); stripe([m + u, t], [m + u, t + v * e], w); stripe([m - u, t + v * e], [m + u, t + v * e], w); }
            const q = Math.acos(5.5 / 9.15), p = e > 0 ? Math.PI / 2 : -Math.PI / 2;
            arc(m, t + 11 * e, 9.15, p - q, p + q, w); arc(m, t + 11 * e, 0.12, 0, Math.PI * 2, 0.16);
            goal(m, t, 7.32, 2.44, -e, 2);
        }
        for (const [s, e] of [[a, 1], [b, -1]]) for (const [t, f] of [[c, 1], [d, -1]]) { const p = [[0, 1.571], [-1.571, 0], [1.571, 3.142], [3.142, 4.712]][(e < 0 ? 2 : 0) + (e < 0 ? (f < 0 ? 1 : 0) : f < 0 ? 1 : 0)]; arc(s, t, 1, ...p, w); }
        for (const t of [31.5, -16]) { goal(-86, t, 6, 2, -1, 1.2, true); goal(-21.4, t, 6, 2, 1, 1.2, true); }      // the goals of the small sides, put away
        // six masts with their lamps, and the net behind the south goal
        for (const [s, t, e] of [[-90.4, 36.6, 1], [-90.6, 7.7, 1], [-90.7, -21.1, 1], [-16.8, 36, -1], [-17.2, -22.8, -1], [-7, 5.3, -1]]) {
            const y = ground(s, t), h = 18.6 - y, [x, z] = at(s, t);
            M.prism(x, y - 0.3, z, 0.2, 0.09, h + 0.3, 10, 1, STEEL); world.addCircle(x, z, 0.25);
            for (const q of [0, 0.75]) {
                box(M, s, t, y + h - 0.35 - q, 0.08, 0.08, 2.6, STEEL);
                for (const k of [-1, 0, 1]) box(M, s + 0.2 * e, t + k, y + h - 0.6 - q, 0.22, 0.42, 0.5, DARK);
                for (const k of [-1, 0, 1]) box(M, s + 0.32 * e, t + k, y + h - 0.56 - q, 0.03, 0.34, 0.42, WHITE);
            }
        }
        for (const [t, from] of [[-45.6, -66], [61, -68]]) {
            for (let s = from; s < from + 30; s += 5) {
                const y = ground(s, t), z = ground(s + 5, t);
                pole(s, t, 0.05, 5.1); pane(NET, [s, t], [s + 5, t], y, z, y + 5, z + 5, WHITE, 0.8);
            }
            pole(from + 30, t, 0.05, 5.1);
        }
        wall([-88.9, -45.8], [-18, -45.8], 0.7); wall([-89.3, -45.6], [-89.3, 61], 0.6); mesh([-88.7, 61.1], [-31, 61.1], 2.2); mesh([-31, 61.1], [-18, 59.6], 2.2);
        mesh([-17, 26.4], [-17, 58.4], 1.1); mesh([-17, -45.4], [-17, -12.4], 1.1);
        // seats on the west side, three rows in two blocks
        for (const [from, to] of [[9, 30], [-9.8, 7.6]]) {
            const m = (from + to) / 2, y = ground(-91, m);
            [0.36, 0.72, 1.1].forEach((h, i) => {
                box(W, -90.2 - i * 0.95, m, y - 0.3, 0.95, h + 0.1, to - from, CONCRETE);
                box(M, -90.3 - i * 0.95, m, y + h, 0.36, 0.04, to - from, rgb('#9fc9c8'));
            });
            ring([-92.6, -89.7, from, to]);
        }
        // the covered stand: rows of steps behind a raised walk, a sloping roof on posts along the back
        const y = 2.45, r = [-16.6, -11.2, -7.4, 20.8], mid = 6.7, long = 28.2;
        slab(r, y - 0.6, 2, CONCRETE);
        [[-14.2, 0.42], [-13.3, 0.84], [-12.4, 1.26]].forEach(([s, h]) => { box(W, (s - 11.2) / 2, mid, y + 1.4, -11.2 - s, h, long, CONCRETE); for (let k = 0; k < 40; k++) box(M, s + 0.3, -6.9 + k * 0.7 + (k > 19 ? 0.4 : 0), y + 1.4 + h, 0.4, 0.05, 0.44, TEAL); });
        box(W, -16.5, mid, y + 1.4, 0.16, 0.45, long, WHITE); beam(M, [-16.5, -7.4, 4.95], [-16.5, 20.8, 4.95], 0.03, STEEL);
        for (let k = 0; k <= 12; k++) pole(-16.5, -7.4 + k * long / 12, 0.02, 0.65, STEEL, 4.3);
        for (let k = 0; k <= 6; k++) { const t = -7.2 + k * 27.8 / 6; box(M, -11.35, t, y, 0.18, 6.05, 0.18, STEEL); beam(M, [-11.4, t, 8.42], [-15.7, t, 8.74], 0.07, STEEL); beam(M, [-11.4, t, 7], [-13.4, t, 8.5], 0.05, STEEL); }
        const p = (s, t, h) => { const [x, z] = at(s, t); return [x, h, z]; };
        for (const [q, e] of [[8.88, 1], [8.8, -1]]) { const v = [p(-15.8, -7.5, q), p(-11.1, -7.5, q - 0.37), p(-11.1, 20.9, q - 0.37), p(-15.8, 20.9, q)], u = [[0, 0], [1, 0], [1, 1], [0, 1]]; if (e < 0) { v.reverse(); u.reverse(); } M.quad(...v, ...u, e > 0 ? TEAL : TEAL.map(c => c * 0.8)); }
        for (const [s, h] of [[-15.8, 8.72], [-11.1, 8.35]]) box(M, s, mid, h, 0.05, 0.18, 28.4, TEAL);
        ring(r);
        // the shelters of the teams and the small sheds beside the pitch
        for (const [a, b, c, d, h] of [[-18.4, -16.4, 19.8, 25.8, 1.65], [-18.4, -16.4, -12, -6.5, 1.75], [-19, -17.6, 10, 17.8, 2.1]]) {
            const g = ground((a + b) / 2, (c + d) / 2), m = (c + d) / 2;
            slab([a - 0.15, b + 0.1, c - 0.1, d + 0.1], g + h, 0.1, WHITE); box(W, b - 0.06, m, g - 0.3, 0.12, h + 0.3, d - c, WHITE);
            for (const t of [c + 0.06, d - 0.06]) box(W, (a + b) / 2 + 0.2, t, g - 0.3, b - a - 0.4, h + 0.3, 0.12, WHITE);
            box(M, b - 0.45, m, g + 0.42, 0.45, 0.06, d - c - 0.4, TEAL); ring([a + 0.3, b, c, d]);
        }
    }

    // ------------------------------------------------------------ the pitch for small sides behind the stand
    function small() {
        floor(F, SMALL, TURF);
        const [a, b, c, d] = [-15.6, -1.4, -41.8, -15.3], m = (a + b) / 2, h = (c + d) / 2;
        frame(a, b, c, d, 0.08); stripe([a, h], [b, h], 0.08); arc(m, h, 3, 0, Math.PI * 2, 0.08); arc(m, c, 6, 0, Math.PI, 0.08); arc(m, d, 6, Math.PI, Math.PI * 2, 0.08);
        goal(m, c, 3, 2, -1, 0.9); goal(m, d, 3, 2, 1, 0.9);
        mesh([-16.4, -42.8], [-0.6, -42.8], 3); mesh([-16.4, -42.8], [-16.4, -14.4], 1.1);
    }

    // ------------------------------------------------------------ the tennis court beside the hall
    function tennis() {
        floor(F, TENNIS, GREEN);
        const [m, h] = [39.2, -19.9], [a, b, c, d] = [m - 5.485, m + 5.485, h - 11.885, h + 11.885], w = 0.07, y = ground(m, h);
        frame(a, b, c, d, w);
        for (const s of [m - 4.115, m + 4.115]) stripe([s, c], [s, d], w);
        for (const t of [h - 6.4, h + 6.4]) stripe([m - 4.115, t], [m + 4.115, t], w);
        stripe([m, h - 6.4], [m, h + 6.4], w); for (const [t, e] of [[c, 1], [d, -1]]) stripe([m, t], [m, t + 0.2 * e], w);
        net(m, h, 12.8, 1.0, y);
        mesh([31, 0.6], [47.2, 0.6], 3); mesh([31, -40.4], [43.4, -40.4], 3); mesh([47.2, 0.6], [47.2, -34], 3);       // open at the corner, so that one can walk in
        for (const t of [-8, -20, -32]) { box(M, 30.7, t, 9.4, 0.5, 0.35, 0.5, DARK); box(M, 30.98, t, 9.44, 0.04, 0.27, 0.42, WHITE); }
    }
    function net(m, h, w, high, y, posts = STEEL) {
        for (const k of [-1, 1]) pole(m + k * w / 2, h, 0.04, high + 0.06, posts, y);
        pane(NET, [m - w / 2, h], [m + w / 2, h], y + 0.03, y + 0.03, y + high, y + high, DARK, 0.4);
        for (const e of [-1, 1]) pane(M, [m - w / 2 * e, h - 0.012 * e], [m + w / 2 * e, h - 0.012 * e], y + high - 0.07, y + high - 0.07, y + high, y + high, WHITE);
        line(m - w / 2, h, m + w / 2, h);
    }

    // ------------------------------------------------------------ a padel court of 10 by 20 m: glass at the ends, wire along the sides
    function padel(a, c, y, lamps) {
        const b = a + 10, d = c + 20, m = a + 5, h = c + 10, post = rgb('#27364a'), wire = rgb('#4a5a70');
        flat(F, [a, b, c, d], y + 0.02, rgb('#4270bd'));
        const mark = (p, q, u, v) => flat(L, [p, q, u, v], y + 0.03, LINE);
        for (const t of [h - 6.95, h + 6.95]) mark(a, b, t - 0.025, t + 0.025);
        mark(m - 0.025, m + 0.025, h - 7.15, h + 7.15);
        net(m, h, 10, 0.9, y, post);
        const glass = (p, q, top) => { pane(G, p, q, y, y, y + top, y + top, rgb('#cfe6e6')); pane(NET, p, q, y + top, y + top, y + 4, y + 4, wire, 0.45); };
        for (const t of [c, d]) for (let k = 0; k <= 5; k++) { box(M, a + k * 2, t, y, 0.07, 4, 0.07, post); if (k < 5) glass([a + k * 2, t], [a + k * 2 + 2, t], 3); }
        for (const s of [a, b]) {
            for (const [t, e] of [[c, 1], [d, -1]]) { glass([s, t], [s, t + 2 * e], 3); pane(G, [s, t + 2 * e], [s, t + 4 * e], y, y, y + 2, y + 2, rgb('#cfe6e6')); pane(NET, [s, t + 2 * e], [s, t + 4 * e], y + 2, y + 2, y + 3, y + 3, wire, 0.45); pane(NET, [s, t + 4 * e], [s, h - 1.1 * e], y, y, y + 3, y + 3, wire, 0.45); line(s, t, s, h - 1.1 * e); }
            for (const t of [c + 2, c + 4, c + 6.4, h - 1.1, h + 1.1, d - 6.4, d - 4, d - 2]) box(M, s, t, y, 0.06, t < c + 3 || t > d - 3 ? 4 : 3, 0.06, post);
            for (const e of [-1, 1]) beam(M, [s, h + 1.1 * e, y + 3], [s, h + 10 * e, y + 3], 0.025, post);
        }
        for (const t of [c, d]) { line(a, t, b, t); beam(M, [a, t, y + 4], [b, t, y + 4], 0.025, post); }
        if (lamps) for (const s of [a - 0.1, b + 0.1]) for (const t of [c + 4, d - 4]) { const e = s < m ? 1 : -1; pole(s, t, 0.05, 5.4, post, y); for (const k of [-0.3, 0.3]) box(M, s + 0.3 * e, t + k, y + 5.3, 0.45, 0.1, 0.3, DARK); }
    }

    // ------------------------------------------------------------ the hall: two sloping roofs with solar panels, the padel courts in its south half
    function hall() {
        floor(F, [2.6, 30.6, -65.9, -44.1], CONCRETE, 0.02);
        for (const [a] of PADEL) padel(a, -65.4, Math.max(...[-65.4, -60, -55.4, -50, -45.4].flatMap(t => [a, a + 5, a + 10].map(s => ground(s, t)))) + 0.03, true);
        const [a, b, c, d] = HALL, grey = [rgb('#b3bac1'), rgb('#a5adb5')], pale = [rgb('#e6ecec'), rgb('#dbe3e4')];
        const roofAt = t => (t < BREAK ? 11.62 + (t - c) * 0.172 : 11.95 + (t - BREAK) * 0.178);
        // walls of grey concrete block, above them a narrow band that lets the light in and ribbed metal in upright sheets, seen from both
        // sides, as a news film of IB3 from March 2024 shows the north and the west side (watched, not copied); the other two are taken to match
        const block = [rgb('#aaa8a4'), rgb('#a29f9b'), rgb('#a6a4a0')], STRIP = 9.7, SHEETS = 10.4;
        const clad = (p, q, low, from = 0, to = 1) => {
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l * (to - from) / 0.5), u = k => { const f = from + (to - from) * k / n; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
            const both = (A, B, y, h0, h1, col) => { pane(M, A, B, y, y, h0, h1, col); pane(M, B, A, y, y, h1, h0, col); }, A = u(0), B = u(n);
            for (let y = low, k = Math.round(low); y < STRIP - 0.01; k++) { const e = Math.min(STRIP, y + 0.6); both(A, B, y, e, e, block[(k * 7) % 5 % 3]); y = e; }
            both(A, B, STRIP, SHEETS, SHEETS, pale[0]);
            const top = v => roofAt(Math.max(c, Math.min(d, v[1])));
            for (let k = 0; k < n; k++) both(u(k), u(k + 1), SHEETS, top(u(k)), top(u(k + 1)), grey[k % 2]);
        };
        // one small metal door in the west wall, open, and a wall a metre behind the courts: the other room is not shown
        const base = 1.6, door = [-25.5, -24.5], [f1, f0] = door.map(t => (d - t) / (d - c)), end = -21.4, lintel = FLOOR + 2.1;
        clad([a, c], [b, c], base); clad([b, d], [a, d], base); clad([b, c], [b, d], base);
        clad([a, d], [a, c], base, 0, f0); clad([a, d], [a, c], lintel, f0, f1); clad([a, d], [a, c], base, f1, 1);
        line(a, c, b, c); line(b, c, b, d); line(b, d, a, d); line(a, d, a, door[1]); line(a, door[0], a, c);
        const metal = rgb('#8d979b');
        for (const t of door) box(M, a, t, FLOOR - 0.6, 0.16, 2.75, 0.08, metal);
        box(M, a, -25, lintel, 0.16, 0.08, 1.08, metal); box(W, a - 0.1, -25, FLOOR - 0.9, 0.5, 0.89, 1.08, CONCRETE);
        box(M, a - 0.52, door[0] - 0.02, FLOOR + 0.02, 0.96, 2.06, 0.05, metal); box(M, a - 0.88, door[0] + 0.04, FLOOR + 1, 0.14, 0.03, 0.06, DARK); line(a, door[0], a - 1, door[0]);
        clad([a, end], [b, end], base);
        // dark red steel columns on the outside, three bays across; on the west side two tall doors to the other room, on the north a small window
        const RED = rgb('#5c2a2d');
        for (let k = 0; k < 4; k++) for (const t of [c - 0.12, d + 0.12]) { const s = a + (b - a) * k / 3; box(M, s, t, base, 0.3, roofAt(t < c ? c : d) - base - 0.3, 0.24, RED); }
        for (const s of [a - 0.12, b + 0.12]) for (const t of [c + 0.1, d - 0.1]) box(M, s, t, base, 0.24, roofAt(t) - base - 0.3, 0.3, RED);
        for (const t of [-9.3, -17.5]) { const y = ground(a - 0.3, t); box(M, a - 0.03, t, y - 0.3, 0.1, 3.7, 2.7, metal); box(M, a - 0.06, t, y - 0.3, 0.1, 3.6, 2.5, rgb('#4b5054')); box(M, a - 0.12, t, y, 0.03, 3.3, 0.04, DARK); }
        box(M, 20.5, d + 0.02, 5, 1.2, 1, 0.08, metal); box(M, 20.5, d + 0.05, 5.07, 1.06, 0.86, 0.08, DARK);
        line(a, end, b, end);
        for (let t = c; t < d; t += (d - c) / 8) for (const s of [a + 0.25, b - 0.25]) box(M, s, Math.min(d - 0.2, Math.max(c + 0.2, t)), FLOOR - 0.4, 0.3, roofAt(t) - FLOOR + 0.2, 0.24, STEEL);
        const p = (s, t, y) => { const [x, z] = at(s, t); return [x, y, z]; }, uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (const [t0, t1, y0, y1] of [[c - 0.2, BREAK, 11.6, 15.8], [BREAK, d + 0.2, 11.95, 15.98]]) {
            const v = [p(a - 0.15, t0, y0), p(b + 0.15, t0, y0), p(b + 0.15, t1, y1), p(a - 0.15, t1, y1)];
            M.quad(...v, ...uv, rgb('#e2e6e6')); M.quad(...v.map(([x, y, z]) => [x, y - 0.12, z]).reverse(), ...uv, rgb('#b9bfc0'));
            for (const s of [a - 0.15, b + 0.15]) for (const [i, j] of [[0, 1], [1, 0]]) { const q = [[s, t0, y0], [s, t1, y1]]; pane(M, q[i], q[j], q[i][2] - 0.35, q[j][2] - 0.35, q[i][2] + 0.03, q[j][2] + 0.03, STEEL); }
            for (let k = 0; k < 4; k++) { const f = (k + 0.5) / 4, t = t0 + (t1 - t0) * f, y = y0 + (y1 - y0) * f; box(M, (a + b) / 2, t, y - 0.75, b - a, 0.5, 0.18, STEEL); }
            // the panels
            const south = t0 < -40, [r0, r1, rows] = south ? [-43.4, -22.3, 20] : [-13.2, 2.4, 15], up = (y1 - y0) / (t1 - t0);
            for (const s0 of [5.6, 18.4]) for (let i = 0; i < 8; i++) for (let j = 0; j < rows; j++) {
                const s = s0 + i * 1.46, t = r0 + j * (r1 - r0) / rows, e = t + (r1 - r0) / rows - 0.09, y = v => y0 + (v - t0) * up + 0.09;
                M.quad(p(s, t, y(t)), p(s + 1.38, t, y(t)), p(s + 1.38, e, y(e)), p(s, e, y(e)), ...uv, rgb('#2b3340'));
            }
        }
        for (const [i, j] of [[a, b], [b, a]]) pane(M, [i, BREAK], [j, BREAK], 11.9, 11.9, 15.75, 15.75, pale[0]);
        flat(P, [a, b, c, d], FLOOR, rgb('#a9aeab'));
        for (const s of [6.4, 19.1]) padel(s, -42.4, FLOOR, false);
        for (const s of [11.4, 24.1]) for (const t of [-39, -32.4, -26, -13, -4]) box(L, s, t, roofAt(t) - 0.95, 1.2, 0.08, 0.35, [1.6, 1.6, 1.5]);
        world.decks.push((x, z) => { if (x < 560 || x > 650 || z > -30 || z < -120) return -Infinity; const [s, t] = back(x, z); return within(HALL, s, t, 0.1) ? FLOOR : -Infinity; });
    }

    // ------------------------------------------------------------ the way of asphalt from the car park along the pool
    function lane() {
        const way = [[49.6, 52], [54.8, 52], [54.8, 28.6], [56, 9.5], [56.4, 3], [54.4, -8], [48.6, -8], [48.6, 47.3], [49.6, 47.3]];
        lay(world, F, way.map(p => at(...p)), rgb('#8a8986'), 4.5, 0, 0.05);
    }

    // ------------------------------------------------------------ the pool with five marked lanes and the one for children, in green paving
    function pool() {
        const [a, b, c, d] = DECK, [p, q, k0, k1] = KIDS, [, , m0, m1] = POOL;
        for (const r of [[a, p, c, d], [q, b, c, d], [p, q, c, k0], [p, q, k1, m0], [p, q, m1, d]]) flat(P, r, SIDE, GREEN);
        for (const [u, v] of [[[a, c], [b, c]], [[b, c], [b, d]], [[b, d], [a, d]], [[a, d], [a, c]]]) pane(W, u, v, 0.4, 0.4, SIDE, SIDE, CREAM);
        for (const [r, col] of [[POOL, '#3389c0'], [KIDS, '#5ba6cc']]) {
            const [s0, s1, t0, t1] = r, e = 0.45;
            flat(P, r, SIDE - 0.1, rgb(col));
            for (const u of [[s0 - e, s1 + e, t0 - e, t0], [s0 - e, s1 + e, t1, t1 + e], [s0 - e, s0, t0, t1], [s1, s1 + e, t0, t1]]) slab(u, SIDE - 0.12, 0.16, WHITE);
            ring([s0, s1, t0, t1]);
        }
        for (let i = 0; i < 5; i++) {
            const s = POOL[0] + (POOL[1] - POOL[0]) * (i + 1) / 6, blue = rgb('#22597f');
            flat(L, [s - 0.12, s + 0.12, m0 + 2, m1 - 2], SIDE - 0.09, blue);
            for (const t of [m0 + 2, m1 - 2]) flat(L, [s - 0.5, s + 0.5, t - 0.12, t + 0.12], SIDE - 0.085, blue);
        }
        for (const [s, e] of [[POOL[0], -1], [POOL[1], 1]]) for (const t of [m0 + 1.6, m1 - 1.6]) for (const k of [-0.25, 0.25]) {      // ladders
            beam(M, [s - 0.12 * e, t + k, SIDE - 0.4], [s - 0.12 * e, t + k, SIDE + 0.8], 0.02, STEEL); beam(M, [s - 0.12 * e, t + k, SIDE + 0.8], [s + 0.5 * e, t + k, SIDE + 0.75], 0.02, STEEL); beam(M, [s + 0.5 * e, t + k, SIDE + 0.75], [s + 0.55 * e, t + k, SIDE], 0.02, STEEL);
        }
        slab([45, 49.3, 47.6, 50.4], 1, 2.75, CREAM); slab([44.8, 49.5, 47.4, 50.6], 3.75, 0.16, rgb('#d59a7c')); ring([45, 49.3, 47.6, 50.4]);
        const rail = (u, v) => { mesh(u, v, SIDE - Math.min(ground(...u), ground(...v)) + 1.5, STEEL, 2.6); };
        rail([a, c], [a, 36.4]); rail([a, 38], [a, d]); rail([a, c], [b, c]); rail([b, c], [b, 47]);
        tall([[a, d + 0.2, 4.7], [45.1, d + 0.2, 4.7]]);
        world.decks.push((x, z) => { if (x < 595 || x > 635 || z > -100 || z < -165) return -Infinity; const [s, t] = back(x, z); return within(DECK, s, t) ? SIDE : -Infinity; });
    }

    // ------------------------------------------------------------ the bar: a white house with a flat roof, a tiled roof towards the pool, terraces on both sides
    function bar() {
        const [a, b, c, d] = BAR, y = 2.75, IVORY = rgb('#efe2bd');
        house(BAR, () => 6.42, IVORY); flat(W, [a, b, c, d], 6.3, rgb('#e4e2db'));
        for (const r of [[a, b, c, c + 0.2], [a, b, d - 0.2, d], [a, a + 0.2, c, d], [b - 0.2, b, c, d]]) slab(r, 6.3, 0.18, WHITE);
        house([b, 24.7, 27.8, 40.5], s => (s < 22 ? 6.2 : 5.1), WHITE); house([b, 24.7, 40.5, 44.8], () => 5.6, WHITE); slab([b, 24.8, 40.4, 44.9], 5.5, 0.14, WHITE);
        const p = (s, t, h) => { const [x, z] = at(s, t); return [x, h, z]; };
        roof(T, p(b, 27.6, 6.42), p(25, 27.6, 5.2), p(25, 40.5, 5.2), p(b, 40.5, 6.42)); box(M, 25, 34.05, 5.02, 0.06, 0.16, 12.9, WHITE);
        for (const [t, s0, s1] of [[46, 14.8, 19.4], [41.6, 17, 19.4], [36, 14.6, 19.4], [31.6, 14.4, 19.4]]) for (let s = s0; s < s1 - 0.5; s += 1.05) {
            const v = [p(s, t - 0.75, 6.65), p(s + 1, t - 0.75, 6.65), p(s + 1, t + 0.75, 7.6), p(s, t + 0.75, 7.6)], u = [[0, 0], [1, 0], [1, 1], [0, 1]];
            M.quad(...v, ...u, rgb('#2b3340')); M.quad(...v.slice().reverse(), ...u, STEEL);
        }
        // the terraces towards the playground: raised floors behind canvas with clear windows, a flat roof over the north one,
        // an awning in folds over the south one, and the way up to the door between them
        const up = 2.82, canvas = rgb('#e9dcbd'), clear = rgb('#eef2f0'), both = (m, u, v, ...o) => { pane(m, u, v, ...o); if (m === M || m === W) pane(m, v, u, o[1], o[0], o[3], o[2], ...o.slice(4)); };
        const screen = (u, v, high) => {                       // canvas, a clear window, canvas; a white frame round each
            const l = Math.hypot(v[0] - u[0], v[1] - u[1]), n = Math.max(1, Math.round(l / 3)), q = f => [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f], e = 0.38 / (l / n);
            for (let k = 0; k <= n; k++) box(M, ...q(k / n), up, 0.13, high - up, 0.13, WHITE);
            for (let k = 0; k < n; k++) {
                const A = q(k / n), B = q((k + 1) / n), C = q((k + e) / n), E = q((k + 1 - e) / n);
                both(M, A, B, up + 0.05, up + 0.05, up + 0.95, up + 0.95, canvas); both(M, A, B, 5, 5, high, high, canvas);
                both(M, A, C, up + 0.95, up + 0.95, 5, 5, canvas); both(M, E, B, up + 0.95, up + 0.95, 5, 5, canvas);
                pane(G, C, E, up + 0.95, up + 0.95, 5, 5, clear);
                for (const h of [up + 0.03, up + 0.95, 5]) beam(M, [...A, h], [...B, h], 0.03, WHITE);
            }
            line(...u, ...v);
        };
        const rail = (...way) => {                             // three bars on posts, fixed to the front of the floor
            for (let i = 0; i + 1 < way.length; i++) {
                const [u, v] = [way[i], way[i + 1]], n = Math.max(1, Math.round(Math.hypot(v[0] - u[0], v[1] - u[1]) / 1.6));
                for (const h of [0.12, 0.5, 0.95]) beam(M, [...u, up + h], [...v, up + h], h > 0.9 ? 0.025 : 0.018, STEEL);
                for (let k = 0; k <= n; k++) { const s = u[0] + (v[0] - u[0]) * k / n, t = u[1] + (v[1] - u[1]) * k / n; beam(M, [s, t, up - 0.35], [s, t, up + 0.95], 0.022, STEEL); }
                line(...u, ...v);
            }
        };
        const [north, south] = [[5.6, a, 36.5, 43], [5.6, a, 28.3, 34.1]];
        for (const [r, high] of [[north, 5.55], [south, 5.5]]) {
            const [s0, s1, t0, t1] = r, gap = 10.4;
            slab([s0 - 0.12, s1, t0 - 0.05, t1 + 0.05], 1.6, up - 1.6, rgb('#d8cdb2')); flat(F, [s0, s1, t0, t1], up + 0.02, CONCRETE);
            screen([s0, t1], [s0, t0], high);
            for (const [t, far] of [[t0, r === north], [t1, r === south]]) screen([s0, t], [far ? gap : s1, t], high);
        }
        rail([5.4, 43.1], [5.4, 36.35], [10.4, 36.35]); rail([10.4, 34.25], [5.4, 34.25], [5.4, 28.2]);
        slab([5.2, a, 36.1, 43.4], 5.58, 0.12, WHITE);
        for (let k = 0; k < 8; k++) {                          // the folds: cloth sagging between bars
            const t = 28.3 + k * 0.725, h = i => 5.72 - 0.17 * Math.sin(Math.PI * i / 4);
            beam(M, [5.45, t, 5.72], [a, t, 5.72], 0.03, WHITE);
            for (let i = 0; i < 4; i++) { const [t0, t1] = [t + i * 0.18125, t + (i + 1) * 0.18125], v = [p(5.5, t0, h(i)), p(a, t0, h(i)), p(a, t1, h(i + 1)), p(5.5, t1, h(i + 1))], u = [[0, 0], [1, 0], [1, 0.2], [0, 0.2]]; M.quad(...v, ...u, canvas); M.quad(...v.slice().reverse(), ...u, canvas.map(c => c * 0.92)); }
        }
        beam(M, [5.45, 34.1, 5.72], [a, 34.1, 5.72], 0.03, WHITE); box(M, 5.5, 31.2, 5.42, 0.08, 0.14, 5.9, WHITE);
        const low = ground(5.2, 35.3), way = [p(5.2, 34.2, low + 0.04), p(9.5, 34.2, up + 0.02), p(9.5, 36.4, up + 0.02), p(5.2, 36.4, low + 0.04)];
        F.quad(...way, [0, 0], [1, 0], [1, 0.5], [0, 0.5], rgb('#c99a80')); flat(F, [9.5, a, 34.1, 36.5], up + 0.02, rgb('#c99a80'));
        world.decks.push((x, z) => { if (x < 565 || x > 592 || z > -120 || z < -145) return -Infinity; const [s, t] = back(x, z); return within(north, s, t, 0.1) || within(south, s, t, 0.1) || within([9.5, a, 34.1, 36.5], s, t) ? up : within([5.2, 9.5, 34.1, 36.5], s, t) ? low + (up - low) * (s - 5.2) / 4.3 : -Infinity; });
        slab([11.4, a, 34.4, 36.4], up + 2.5, 0.12, WHITE); for (const t of [34.5, 36.3]) box(M, 11.45, t, up, 0.06, 2.5, 0.06, WHITE);
        slab([14, 14.9, 37.2, 38.1], 6.3, 0.95, WHITE); box(D, 13.98, 37.65, 6.45, 0.04, 0.65, 0.7, DARK);      // the cooling unit and the aerial on the roof
        pole(14.5, 29, 0.02, 2.3, STEEL, 6.4); for (const h of [8.2, 8.45]) beam(M, [14.5, 28.3, h], [14.5, 29.8, h], 0.012, STEEL);
        floor(F, [24.7, DECK[0], 27.8, 45], rgb('#cf9f86'), 0.02); floor(F, [5.4, a, 44, 51], rgb('#7f9a5e'), 0.02);
        for (const [s, t] of [[7.6, 30.4], [10.6, 30.4], [7.6, 32.8], [10.6, 32.8], [7.6, 38.4], [10.6, 38.4], [7.6, 41.2], [10.6, 41.2]]) { const [x, z] = at(s, t); cafeTable(M, x, up + 0.02, z, s + t, null); world.addCircle(x, z, 0.45); }
        for (const t of [31, 34.4, 37, 41.2]) { const [x, z] = at(26.1, t); cafeTable(M, x, ground(26.1, t) + 0.03, z, t, '#8d5f45'); world.addCircle(x, z, 0.45); }
        opening('w', 35.3, a, up, 1.7, 2.2); opening('w', 37.4, a, up + 1, 1.5, 1.2);
        opening('w', 33.2, a, up, 1, 2.2); opening('w', 30.4, a, up + 0.9, 2.2, 1.35); box(D, a - 0.04, 32.1, up + 0.7, 0.05, 1.6, 0.8, DARK);
        for (let k = 0; k < 7; k++) box(M, a - 0.08, 32.1, up + 0.85 + k * 0.17, 0.02, 0.09, 0.62, WHITE);      // the board with the menu
        opening('w', 40.8, a, up + 0.9, 2.2, 1.35); opening('w', 48.3, a, y + 2.05, 1.35, 0.6);
        for (let k = 0; k < 9; k++) box(M, a - 0.1, 47.72 + k * 0.145, y + 2.05, 0.02, 0.6, 0.02, DARK);
        pole(a - 0.05, 46.4, 0.045, 3.75, rgb('#d8d2bd')); box(M, a - 0.02, 45.4, 2.75, 0.05, 0.24, 0.45, rgb('#a5683f'));
        // on the lawn an old cart tipped on its shafts, and a long bench of old boards
        { const g = ground(10.8, 46.4), old = rgb('#6b5c4c'); for (const e of [-0.35, 0.35]) { beam(M, [10.9 + e, 48.2, g + 0.05], [10.9 + e, 45.7, g + 1.05], 0.05, old); beam(M, [10.9 + e, 46.9, g + 0.85], [10.9 + e, 45.7, g + 1.35], 0.035, old); }
            for (let k = 0; k < 6; k++) { const f = k / 5, u = 46.9 - 1.2 * f; beam(M, [10.5, u, g + 0.57 + 0.48 * f], [11.3, u, g + 0.57 + 0.48 * f], 0.035, old); }
            const rim = f => [10.9, 45.95 + Math.cos(f) * 0.33, g + 0.36 + Math.sin(f) * 0.33]; for (let k = 0; k < 10; k++) { beam(M, rim(k * Math.PI / 5), rim((k + 1) * Math.PI / 5), 0.06, rgb('#8d8375')); beam(M, rim(k * Math.PI / 5), [10.9, 45.95, g + 0.36], 0.03, rgb('#8d8375')); }
            ring([10.4, 11.4, 45.6, 48.2]);
            const h = ground(8, 44.4); box(M, 8, 44.4, h + 0.42, 2.6, 0.08, 0.36, old); for (const s of [6.9, 9.1]) box(M, s, 44.4, h - 0.1, 0.12, 0.54, 0.3, old); ring([6.7, 9.3, 44.2, 44.6]); }
        for (const t of [30, 33.2, 36.4]) opening('e', t, 24.7, y + 0.95, 1.5, 1.15);
        opening('e', 38.9, 24.7, y, 1, 2.1, 'door', rgb('#8b9094')); opening('e', 42.7, 24.7, y + 0.95, 2.2, 1.2);
        opening('n', 14.6, d, 3.7, 1.2, 0.9); opening('n', 18, d, 3.7, 1.2, 0.9); opening('s', 16.4, c, y + 0.9, 2.4, 1.2);
        wall([5.4, 51.8], [12.7, 51.8], 0.5, rgb('#c4beb2')); mesh([5.4, 51.8], [12.6, 51.8], 1.75, rgb('#4d6a58'), 2.4); tall([[12.7, 51.8, 4.6], [27.3, 51.3, 4.6], [DECK[0], DECK[3] + 0.2, 4.7]]);
    }

    // ------------------------------------------------------------ changing rooms behind the stand
    function changing() {
        const block = (r, h, col, over = 0.12) => { house(r, () => h, col); slab([r[0] - over, r[1] + over, r[2] - over, r[3] + over], h, 0.12, CONCRETE); };
        block([-11.1, -7.9, -7, 22.5], 5.35, CREAM); block([-3.5, 1.3, 0.6, 5.1], 5, CREAM); block([-7.5, -5.2, -5.2, -1], 4.85, WHITE);
        const r = [-7.9, 1.7, 10.5, 15.5], top = (s, t) => 5.2 + (15.5 - t) * 0.21, p = (s, t) => { const [x, z] = at(s, t); return [x, top(s, t) + 0.05, z]; };
        house(r, top, CREAM); roof(T, p(-7.9, 10.2), p(1.9, 10.2), p(1.9, 15.8), p(-7.9, 15.8));
        const metal = rgb('#5f7f86');
        for (const t of [20.5, 17.6, 8, 4.2, 0.6]) opening('e', t, -7.9, ground(-7.4, t) + 0.02, 0.95, 2.1, 'door', metal);
        for (const t of [19, 6, 2.4]) opening('e', t, -7.9, ground(-7.4, t) + 1.9, 1.1, 0.5);
        for (const s of [-5.6, -0.8]) opening('n', s, 15.5, ground(s, 16) + 0.02, 0.95, 2.1, 'door', metal);
        opening('n', -3.2, 15.5, ground(-3, 16) + 1.3, 1.4, 0.8); opening('n', -1.1, 5.1, ground(-1, 5.6) + 0.02, 0.95, 2.1, 'door', metal);
    }

    // ------------------------------------------------------------ the playground between the pitch and the bar, from a photo of 2026
    function playground() {
        const [a, b, c, d] = [-7.5, 0, 34.6, 53.4], sky = rgb('#4cb0dc'), blue = rgb('#2747bd'), wood = rgb('#7a3b26'), sand = rgb('#e6dcc8'), ochre = rgb('#c99c4a'), leaf = rgb('#4d8a57'), navy = rgb('#3d4f86'), yellow = rgb('#e8bc2c');
        const y = ground(-3.7, 42), blob = (s, t, r, q, col, lift) => lay(world, F, Array.from({ length: 32 }, (_, i) => { const e = i / 16 * Math.PI, k = 1 + 0.08 * Math.sin(3 * e + s); return at(s + Math.cos(e) * r * k, t + Math.sin(e) * q * k); }), col, 4, TURN, lift);
        // soft ground in colours, with a hopscotch, and bark along the fence
        floor(F, [a, b, c, d], rgb('#7a5c45'), 0.02); floor(F, [a + 0.15, b - 0.15, 35.6, 52.5], navy, 0.035);
        blob(-3.6, 38.5, 2.8, 2.7, ochre, 0.05); blob(-1.7, 37, 0.8, 1.3, leaf, 0.065);
        blob(-6, 42.4, 1.25, 1.75, ochre, 0.05); blob(-6, 42.4, 0.85, 1.05, rgb('#6fa269'), 0.065); blob(-6, 42.4, 0.62, 0.8, ochre, 0.08);
        blob(-2.1, 45.1, 1.75, 1.95, ochre, 0.05); blob(-2, 45.1, 1.15, 1.25, leaf, 0.065);
        [2.3, 2.05, 1.8, 1.55, 1.3, 1.05, 0.8, 0.55].forEach((r, i) => blob(-3.9 + i * 0.12, 50.7, r * 0.95, r, i % 2 ? navy : rgb('#7fbe5c'), 0.05 + i * 0.012));
        [[0], [-1, 1], [0], [-1, 1], [0], [-1, 1], [0]].forEach((row, i) => row.forEach(k => { const s = -4.8 + k * 0.25, q = 43.7 + i * 0.5; floor(F, [s - 0.23, s + 0.23, q, q + 0.46], rgb('#8fc06a'), 0.065); }));
        for (const [r, q, col, l] of [[0.62, 0.42, '#d9b545', 0.05], [0.5, 0.33, '#3d4f86', 0.062], [0.38, 0.25, '#d9b545', 0.074], [0.2, 0.13, '#3d4f86', 0.086]]) lay(world, F, [[-r, 0], [0, -q], [r, 0], [0, q]].map(([u, v]) => at(-1.5 + u * 0.8 - v * 0.6, 48.7 + u * 0.6 + v * 0.8)), rgb(col), 4, TURN, l);      // a sign in yellow
        // the fence: boards cut like bones in two blues, between grey posts
        const boards = (u, v) => {
            const l = Math.hypot(v[0] - u[0], v[1] - u[1]), n = Math.round(l / 0.3), turn = Math.atan2(v[1] - u[1], v[0] - u[0]);
            for (let k = 0; k < n; k++) {
                const f = (k + 0.5) / n, s = u[0] + (v[0] - u[0]) * f, t = u[1] + (v[1] - u[1]) * f, g = ground(s, t) + 0.08, col = k % 2 ? sky : blue;
                box(M, s, t, g, l / n - 0.01, 0.17, 0.03, col, turn); box(M, s, t, g + 0.17, 0.18, 0.36, 0.03, col, turn); box(M, s, t, g + 0.53, l / n - 0.01, k % 2 ? 0.2 : 0.17, 0.03, col, turn);
            }
            for (let k = 0, m = Math.max(1, Math.round(l / 2.35)); k <= m; k++) pole(u[0] + (v[0] - u[0]) * k / m, u[1] + (v[1] - u[1]) * k / m, 0.045, 0.84, STEEL);
            for (const h of [0.12, 0.68]) beam(M, [...u, ground(...u) + h], [...v, ground(...v) + h], 0.02, STEEL);
            line(...u, ...v);
        };
        boards([a, c], [-4.1, c]); boards([-3, c], [b, c]); boards([-4.1, c], [-4.1, c + 1.05]); box(M, -4.1, c + 0.98, y + 0.5, 0.09, 0.16, 0.12, DARK);      // the small gate, open
        boards([b, c], [b, d]); boards([b, d], [a, d]); boards([a, d], [a, c]);
        // the tower with its roof, the pole to slide down, the ship and the ramp
        const post = (s, t, h) => box(M, s, t, y - 0.2, 0.1, h + 0.2, 0.1, wood), [s0, s1, t0, t1] = [-4.6, -3.6, 37.1, 38];
        for (const s of [s0, s1]) for (const t of [t0, t1]) post(s, t, 2.35);
        slab([s0, s1, t0, t1], y + 0.95, 0.06, rgb('#4a3a34'), M); beam(M, [s1, t0, y + 1.75], [s1, t1, y + 1.75], 0.02, STEEL); box(M, s0 - 0.07, 37.28, y + 0.75, 0.03, 0.95, 0.44, sand);
        for (const [e, k] of [[0, -1], [0, 1]]) { void e; for (const s of [s0, s1 + 0.06]) { const m = (t0 + t1) / 2; pane(M, k < 0 ? [s, t0 - 0.15] : [s, m], k < 0 ? [s, m] : [s, t1 + 0.15], ...(k < 0 ? [y + 2.2, y + 2.6, y + 2.4, y + 2.8] : [y + 2.6, y + 2.2, y + 2.8, y + 2.4]), sand); pane(M, k < 0 ? [s, m] : [s, t1 + 0.15], k < 0 ? [s, t0 - 0.15] : [s, m], ...(k < 0 ? [y + 2.6, y + 2.2, y + 2.8, y + 2.4] : [y + 2.2, y + 2.6, y + 2.4, y + 2.8]), sand); } }
        const tent = (r, lo, hi, col) => { const [i, j, k, l] = r, m = (k + l) / 2, q = (s, t, h) => { const [x, z] = at(s, t); return [x, h, z]; }, u = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const v of [[q(i, k, lo), q(j, k, lo), q(j, m, hi), q(i, m, hi)], [q(i, m, hi), q(j, m, hi), q(j, l, lo), q(i, l, lo)]]) { M.quad(...v, ...u, col); M.quad(...v.map(([x, h, z]) => [x, h - 0.03, z]).reverse(), ...u, col); } };
        tent([s0, s1 + 0.05, t0 - 0.15, t1 + 0.15], y + 2.32, y + 2.72, rgb('#4b4f55'));
        beam(M, [-4.1, 36.4, y], [-4.1, 36.4, y + 2.2], 0.025, STEEL); beam(M, [-4.1, 36.4, y + 2.2], [-4.1, t0, y + 2.3], 0.025, STEEL);
        const chute = [[s0 + 0.05, 1], [s0 - 0.2, 0.93], [s0 - 1.35, 0.3], [s0 - 1.6, 0.22], [s0 - 1.95, 0.2]];
        for (let i = 0; i < 4; i++) {
            const [[u, h], [v, g]] = [chute[i], chute[i + 1]], q = (s, tt, hh) => { const [x, z] = at(s, tt); return [x, y + hh, z]; };
            M.quad(q(v, 37.53, g), q(u, 37.53, h), q(u, 37.95, h), q(v, 37.95, g), [0, 0], [1, 0], [1, 1], [0, 1], i === 3 ? STEEL : rgb('#5b6066'));
            for (const o of [37.52, 37.96]) for (const [i1, i2, a1, a2] of [[u, v, h, g], [v, u, g, h]]) pane(M, [i1, o], [i2, o], y + a1 - 0.1, y + a2 - 0.1, y + a1 + 0.17, y + a2 + 0.17, blue);
        }
        line(s0, 37.74, s0 - 1.95, 37.74);
        for (const t of [t1 + 0.12, t1 + 0.7]) post(s1 + 0.45, t, 2); box(M, s1 + 0.45, t1 + 0.41, y + 1.95, 0.09, 0.09, 0.7, wood);      // the frame with ropes
        for (const k of [0.25, 0.4, 0.55]) beam(M, [s1 + 0.45, t1 + k, y + 0.4], [s1 + 0.45, t1 + k, y + 1.95], 0.015, DARK);
        for (const h of [0.5, 0.85, 1.2, 1.55]) beam(M, [s1 + 0.45, t1 + 0.15, y + h], [s1 + 0.45, t1 + 0.68, y + h], 0.012, DARK);
        const [e0, e1] = [t1 + 0.1, 40.6], m = (e0 + e1) / 2, long = e1 - e0;
        for (const s of [s0, s1]) { box(M, s, m, y + 0.72, 0.03, 0.4, long, blue); box(M, s, m, y + 1.12, 0.03, 0.42, long, rgb('#c9ad92')); box(M, s, m, y + 1.54, 0.03, 0.4, long, sand); box(M, s, m + 0.25, y + 1.94, 0.03, 0.16, 0.9, sand); for (const k of [0.1, 0.42]) box(M, s, m + k, y + 1.88, 0.05, 0.2, 0.2, rgb('#1f6b4a')); post(s, e1, 1.65); post(s, 41.6, 1.6); }
        box(M, s1 + 0.03, m + 0.4, y + 1.24, 0.02, 0.2, 0.2, yellow);
        slab([s0, s1, e0, 41.6], y + 0.72, 0.05, rgb('#4a3a34'), M); beam(M, [s1, e1, y + 1.55], [s1, 41.6, y + 1.55], 0.02, STEEL); beam(M, [s0, e1, y + 1.55], [s0, 41.6, y + 1.55], 0.02, STEEL);
        for (const e of [1, -1]) { const q = (s, t, h) => { const [x, z] = at(s, t); return [x, h, z]; }, v = [q(s1, e1 + 0.1, y + 0.76), q(s1 + 1.1, e1 + 0.1, y + 0.05), q(s1 + 1.1, 41.5, y + 0.05), q(s1, 41.5, y + 0.76)]; if (e < 0) v.reverse(); M.quad(...v, [0, 0], [1, 0], [1, 1], [0, 1], blue); }
        for (const t of [41.72, 42.82]) post(-4.6, t, 1.2);      // yellow drums to turn, and the table with a game at the side
        for (const t of [41.84, 42.7]) box(M, -4.6, t, y + 0.1, 0.06, 1.1, 0.06, blue); for (const h of [0.1, 1.17]) box(M, -4.6, 42.27, y + h, 0.06, 0.08, 0.9, blue);
        post(s0 - 1.15, 40.45, 1.25); box(M, s0 - 0.6, 40.45, y + 1.2, 1.25, 0.1, 0.1, wood); box(M, s0 - 0.6, 40.45, y + 0.56, 1.1, 0.04, 0.5, sand); box(M, s0 - 0.6, 40.45, y + 0.38, 1.1, 0.16, 0.05, blue); line(s0, 40.45, s0 - 1.2, 40.45);
        for (const [s, q] of [[s0, t0], [s0, t1], [s1, t0], [s1, t1], [s0, e1], [s1, e1], [s0, 41.6], [s1, 41.6], [s0 - 1.15, 40.45]]) box(M, s, q, y - 0.05, 0.115, 0.17, 0.115, STEEL);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(M, -4.6, 42.02 + i * 0.26, y + 0.2 + j * 0.33, 0.2, 0.3, 0.23, yellow);
        ring([s0, s1 + 0.5, t0, 41.6]); line(-4.6, 41.8, -4.6, 42.75);
        // the two bears on a spring
        { const [s, t] = [-6, 42.4]; for (let k = 0; k < 6; k++) box(M, s, t, y + 0.05 + k * 0.07, k % 2 ? 0.2 : 0.14, 0.03, k % 2 ? 0.14 : 0.2, STEEL); box(M, s, t, y + 0.47, 0.22, 0.05, 1.5, wood);
            for (const k of [-0.42, 0.42]) { box(M, s, t + k, y + 0.3, 0.05, 0.55, 0.24, yellow); box(M, s, t + k * 0.85, y + 0.8, 0.05, 0.2, 0.3, yellow); for (const e of [-0.1, 0.1]) box(M, s, t + k * 0.85 + e, y + 0.98, 0.05, 0.08, 0.07, yellow); }
            world.addCircle(...at(s, t), 0.5); }
        // the little house
        { const [i, j, k, l] = [-2.7, -1.5, 44.6, 45.7], q = (s, t, h) => { const [x, z] = at(s, t); return [x, h, z]; };
            for (const s of [i, j]) for (const t of [k, l]) { box(M, s, t, y + 0.12, 0.08, 0.95, 0.08, wood); box(M, s, t, y, 0.09, 0.13, 0.09, STEEL); }
            // a window and a drawn sheep to the south, a shop window to the north, two fish to the west
            box(M, -2.1, k - 0.05, y + 0.13, 1.22, 0.45, 0.03, sand); box(M, -2.45, k - 0.05, y + 0.58, 0.52, 0.46, 0.03, rgb('#1f9a69'));
            for (const u of [-0.1, 0.1]) for (const h of [0.66, 0.85]) box(M, -2.45 + u, k - 0.062, y + h, 0.13, 0.13, 0.02, DARK);
            for (const [u, h, r] of [[-0.25, 0.3, 0.2], [0.08, 0.42, 0.17], [0.4, 0.36, 0.24]]) box(M, -2.1 + u, k - 0.065, y + h, r, r, 0.03, rgb('#6b3527'));
            box(M, -2.1, l + 0.05, y + 0.13, 1.22, 0.14, 0.03, blue); box(M, -2.1, l + 0.05, y + 0.27, 1.22, 0.3, 0.03, sand); box(M, -1.8, l + 0.05, y + 0.57, 0.5, 0.46, 0.03, DARK); box(M, -1.8, l + 0.07, y + 0.88, 0.5, 0.1, 0.02, rgb('#c8362f')); box(M, -1.8, l + 0.07, y + 0.68, 0.3, 0.1, 0.02, WHITE);
            box(M, i - 0.05, 45.15, y + 0.13, 0.03, 0.13, 1.1, blue); box(M, i - 0.05, 45.15, y + 0.26, 0.03, 0.34, 1.1, sand);
            for (const [u, h] of [[-0.22, 0.46], [0.24, 0.36]]) { box(M, i - 0.07, 45.15 + u, y + h, 0.02, 0.07, 0.28, DARK); box(M, i - 0.07, 45.15 + u, y + h - 0.02, 0.018, 0.11, 0.16, DARK); box(M, i - 0.07, 45.15 + u + 0.17, y + h - 0.01, 0.018, 0.09, 0.03, DARK); }
            for (const e of [1, -1]) for (const [u, v, w, x0] of [[k - 0.2, y + 1.02, (k + l) / 2, y + 1.45], [l + 0.2, y + 1.02, (k + l) / 2, y + 1.45]]) { const f = [q(i - 0.15, u, v), q(j + 0.15, u, v), q(j + 0.15, w, x0), q(i - 0.15, w, x0)]; if (e < 0) f.reverse(); M.quad(...f, [0, 0], [1, 0], [1, 1], [0, 1], rgb('#33343d'));
                for (const s of [i - 0.17, j + 0.17]) { const g = [q(s, u, v - 0.08), q(s, w, x0 - 0.08), q(s, w, x0 + 0.05), q(s, u, v + 0.05)]; if (e < 0) g.reverse(); M.quad(...g, [0, 0], [1, 0], [1, 0.1], [0, 0.1], sand); } }
            box(M, i - 0.25, 45.15, y + 0.42, 0.45, 0.03, 0.4, blue); box(M, -2.3, l + 0.27, y + 0.42, 0.4, 0.03, 0.4, blue); for (const [s, q] of [[i - 0.4, 45.15], [j + 0.4, 45.15], [-2.3, l + 0.4]]) pole(s, q, 0.025, 0.42, STEEL, y); box(M, j + 0.25, 45.15, y + 0.42, 0.45, 0.03, 0.4, blue); box(M, -2.1, 45.15, y + 0.35, 1.1, 0.04, 0.3, wood);
            const hoop = f => [i - 0.4 - 0.2 * Math.cos(f), 44.75, y + 0.45 + 0.2 * Math.sin(f)]; for (let n = 0; n < 6; n++) beam(M, hoop(n * Math.PI / 6), hoop((n + 1) * Math.PI / 6), 0.02, STEEL); for (const f of [0, Math.PI]) { const [s, t] = hoop(f); beam(M, [s, t, y], [s, t, y + 0.45], 0.02, STEEL); }
            ring([i - 0.6, j + 0.4, k, l + 0.3]); }
        // the swing
        const [w, f0, f1] = [-3.9, 49.2, 52.2];
        for (const t of [f0, f1]) { for (const e of [-1, 1]) { beam(M, [w + 0.75 * e, t, y], [w, t, y + 2.25], 0.05, wood); beam(M, [w + 0.75 * e, t, y], [w + 0.68 * e, t, y + 0.2], 0.056, STEEL); } for (const e of [-0.06, 0.06]) box(M, w, t + e, y + 1.95, 0.36, 0.42, 0.03, WHITE); line(w - 0.7, t, w + 0.7, t); }
        beam(M, [w, f0, y + 2.2], [w, f1, y + 2.2], 0.045, STEEL);
        for (const t of [50.1, 51.3]) for (const e of [-0.22, 0.22]) beam(M, [w, t + e, y + 2.2], [w, t + e, y + (t < 51 ? 0.45 : 0.75)], 0.01, STEEL);
        box(M, w, 50.1, y + 0.42, 0.2, 0.05, 0.48, DARK); box(M, w, 51.3, y + 0.4, 0.42, 0.12, 0.42, rgb('#3b7fd0')); box(M, w - 0.17, 51.3, y + 0.5, 0.08, 0.5, 0.4, rgb('#3b7fd0')); box(M, w + 0.2, 51.3, y + 0.75, 0.05, 0.07, 0.46, yellow);
        wall([-8.1, 53.9], [1, 53.9], 0.45, rgb('#bfa98a'), 0.25); mesh([-8.1, 53.9], [1.6, 53.9], 1.75, rgb('#4d6a58'), 2.4);
        // the strip with trees, benches and a bin towards the bar, and its kerb
        floor(F, [b + 0.1, 1.75, 28, d], rgb('#a39c90'), 0.05);
        for (let t = 28; t < d; t += 1) box(M, 1.83, t + 0.5, ground(1.83, t + 0.5) - 0.1, 0.16, 0.17, 0.98, rgb('#b3a283'));
        for (const [s, t] of [[1, 48], [0.9, 42.4], [0.9, 36], [0.6, 29.8]]) floor(F, [s - 0.55, s + 0.55, t - 0.6, t + 0.6], rgb('#5d4636'), 0.06);
        const brown = rgb('#5b352b');
        for (const t of [45.2, 38.6, 32.6]) {                        // they face the playground
            const s = 0.95, g = ground(s, t) + 0.05;
            for (const k of [-0.9, 0, 0.9]) { if (k) { box(M, s - 0.25, t + k, g - 0.05, 0.06, 0.65, 0.05, brown); box(M, s, t + k, g + 0.62, 0.5, 0.04, 0.05, brown); } box(M, s + 0.25, t + k, g + (k ? -0.05 : 0.4), 0.06, k ? 0.92 : 0.45, 0.05, brown); box(M, s, t + k, g + 0.38, 0.5, 0.04, 0.05, brown); }
            for (const o of [-0.17, -0.05, 0.07, 0.19]) box(M, s + o, t, g + 0.42, 0.1, 0.03, 1.95, brown);
            for (const h of [0.58, 0.74]) box(M, s + 0.24, t, g + h, 0.03, 0.13, 1.95, brown);
            ring([s - 0.3, s + 0.3, t - 1, t + 1]);
        }
        { const [x, z] = at(0.7, 41.3), g = ground(0.7, 41.3); M.prism(x, g, z, 0.27, 0.3, 0.72, 14, 1, rgb('#33302f')); M.prism(x, g + 0.9, z, 0.31, 0.27, 0.12, 14, 1, rgb('#33302f')); M.prism(x, g + 0.7, z, 0.1, 0.1, 0.22, 8, 1, DARK); for (const e of [-1, 1]) box(M, 0.7 + 0.29 * e, 41.3, g + 0.12, 0.03, 0.48, 0.32, rgb(e > 0 ? '#e6dc1e' : '#c23a30')); world.addCircle(x, z, 0.32); }
        pole(1.55, 43.6, 0.06, 2.5, rgb('#4b2a20')); world.addCircle(...at(1.55, 43.6), 0.1);
        pole(4.7, 52.8, 0.05, 3.1, DARK); { const g = ground(4.7, 52.8) + 3.1; box(M, 4.7, 52.8, g, 0.26, 0.34, 0.26, [1.5, 1.4, 1.1]); box(M, 4.7, 52.8, g + 0.34, 0.34, 0.09, 0.34, DARK); world.addCircle(...at(4.7, 52.8), 0.1); }
        for (const e of [-0.55, 0.55]) pole(-5.2 + e, 33.7, 0.04, 2.1, STEEL); box(M, -5.2, 33.7, ground(-5.2, 33.7) + 0.9, 1.06, 1.15, 0.05, rgb('#dfe2e0')); box(D, -5.2, 33.66, ground(-5.2, 33.7) + 0.95, 1, 1.05, 0.03, DARK); line(-5.75, 33.7, -4.65, 33.7);
        // the low stone wall behind it with a wire fence, covered with reed at its north end
        wall([-8.1, 24.6], [-8.1, 53.6], 0.5, rgb('#bfa98a'), 0.25);
        const green = rgb('#26382f');
        for (let k = 0; k < 12; k++) {
            const t = 24.7 + k * 2.4, v = t + 2.4, g = ground(-8.1, t) + 0.5, h = ground(-8.1, v) + 0.5;
            pole(-8.1, t, 0.025, 1.25, green, g); if (k === 11) pole(-8.1, v, 0.025, 1.25, green, h);
            pane(NET, [-8.1, t], [-8.1, v], g, h, g + 1.2, h + 1.2, green, 0.5);
            if (t > 41) for (const e of [1, -1]) pane(M, e > 0 ? [-8.16, t] : [-8.16, v], e > 0 ? [-8.16, v] : [-8.16, t], e > 0 ? g : h, e > 0 ? h : g, (e > 0 ? g : h) + 1.15, (e > 0 ? h : g) + 1.15, rgb('#d9c69a'));
        }
    }

    // ------------------------------------------------------------ the mini football field east of the pool, with a tennis court drawn on it.
    function mini() {
        const plan = [[54.9, 29.8], [97.8, 33], [97.4, 46.6], [54.9, 47.3]];
        lay(world, F, plan.map(p => at(...p)), GREEN, 4, TURN, 0.06);
        const e = 0.042, q = (u, v) => [75 + u * Math.cos(e) - v * Math.sin(e), 39.2 + u * Math.sin(e) + v * Math.cos(e)], draw = (a, b, c, d) => stripe(q(a, b), q(c, d), 0.07, 0.08);
        for (const v of [-5.485, -4.115, 4.115, 5.485]) draw(-11.885, v, 11.885, v);
        for (const u of [-11.885, 11.885]) draw(u, -5.52, u, 5.52);
        for (const u of [-6.4, 6.4]) draw(u, -4.115, u, 4.115);
        draw(-6.4, 0, 6.4, 0); arc(...q(-11.885, 0), 2, e - Math.PI / 2, e + Math.PI / 2, 0.07);
        for (const [s, k] of [[58.8, -1], [95, 1]]) {          // goals with a bar and a net above them that stop the ball
            goal(s, 38.8, 3.3, 2.05, k, 1.1, true);
            const y = ground(s, 38.8), b = s + 0.5 * k;
            for (const o of [-1.65, 1.65]) beam(M, [b, 38.8 + o, y + 2.05], [b, 38.8 + o, y + 2.8], 0.04, WHITE);
            beam(M, [b, 37.15, y + 2.8], [b, 40.45, y + 2.8], 0.04, WHITE); pane(NET, [b, 37.15], [b, 40.45], y + 2.05, y + 2.05, y + 2.8, y + 2.8, WHITE, 0.5);
        }
        mesh([54.9, 29.8], [54.9, 41.9], 1.1); mesh([54.9, 43.1], [54.9, 47.3], 1.1);
        for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) line(...plan[a], ...plan[b]);
    }

    const layer = (map, k) => shade(new THREE.MeshLambertMaterial({ map, color: map ? evenly('asphalt') : 0xffffff, vertexColors: true, polygonOffset: k < 0, polygonOffsetFactor: k, polygonOffsetUnits: k }));
    const see = o => new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, ...o });
    group.add(F.mesh(layer(tex.asphalt, -2), false), P.mesh(layer(tex.asphalt, 0), false), L.mesh(layer(null, -4), false), W.mesh(materials.plaster), M.mesh(materials.plain), T.mesh(materials.edges), D.mesh(materials.dark, false), NET.mesh(see({ map: wires() }), false), G.mesh(see({ opacity: 0.2 }), false));
    return group;
}
