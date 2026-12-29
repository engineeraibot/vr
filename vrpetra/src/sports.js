// The sports ground Na Capitana: football pitch with its stand, a small pitch, the swimming pool, the tennis court, two padel
// courts outdoors and two in the hall beside them, and the bar. Plan, heights, lines and masts are from the laser survey of
// 2024 and the aerial photos of 2023 and 2024 (PNOA, IDEIB). There is no photo from the ground: the doors and windows, the
// cladding of the hall and the seats under the roof of the stand are a guess.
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
export const onCourt = (x, z) => { if (x < 480 || z > 0 || z < -190) return false; const [s, t] = back(x, z); return [PITCH, SMALL, TENNIS, [2.4, 33, -47, 5.4], DECK, BAR, [5, 27.4, -66, -44], [5.5, 25, 28, 45]].some(r => within(r, s, t)); };

// The tall trees in a row between the small pitch and the hall: [x, z, radius, height]
export const COURT_TREES = [[1, -3, 10.4], [0.9, -8.5, 8.7], [1, -13.4, 8.6], [1.3, -19, 8.1], [1.2, -25.4, 9.3], [0.8, -32, 9.3], [1, -37.6, 10], [0.9, -43, 9.6]].map(([s, t, h]) => [...at(s, t), 3.1, h]);

const WHITE = rgb('#f3f1ea'), LINE = rgb('#eef2ee'), CREAM = rgb('#e9dfcb'), STEEL = rgb('#aab0b2'), DARK = [0.05, 0.06, 0.07], CONCRETE = rgb('#cfc9bd'), TEAL = rgb('#3a8a92'), GREEN = rgb('#6d9a80'), TURF = rgb('#4a6350');

export function buildSports(world, materials, tex, shade) {
    const group = new THREE.Group();
    group.name = 'sports';
    if (!world.data.buildings.some(b => b.k === 'club')) return group;
    const W = new Mesher(), M = new Mesher(), T = new Mesher(), F = new Mesher(), L = new Mesher(), NET = new Mesher(), G = new Mesher(), D = new Mesher();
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

    football(); small(); tennis(); pool(); hall(); bar(); changing();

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
        for (let s = -66; s < -36; s += 5) {
            const y = ground(s, -45.6), z = ground(s + 5, -45.6);
            pole(s, -45.6, 0.05, 5.1); pane(NET, [s, -45.6], [s + 5, -45.6], y, z, y + 5, z + 5, WHITE, 0.8);
        }
        pole(-36, -45.6, 0.05, 5.1);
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
        const [a, b, c, d] = HALL, grey = [rgb('#c9cecf'), rgb('#bcc2c4')], pale = [rgb('#e6ecec'), rgb('#dbe3e4')];
        const roofAt = t => (t < BREAK ? 11.62 + (t - c) * 0.172 : 11.95 + (t - BREAK) * 0.178);
        // cladding in upright sheets of half a metre, seen from both sides; a band of pale sheets lets the light in
        const clad = (p, q, low, high, from = 0, to = 1) => {
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l * (to - from) / 0.5), u = k => { const f = from + (to - from) * k / n; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
            for (let k = 0; k < n; k++) {
                const A = u(k), B = u(k + 1), top = v => (high === undefined ? roofAt(Math.max(c, Math.min(d, v[1]))) : high);
                for (const [y, h0, h1, tone] of high === undefined ? [[low, 7.6, 7.6, grey], [7.6, 9, 9, pale], [9, top(A), top(B), grey]] : [[low, high, high, grey]])
                    for (const [i, j, g, h] of [[A, B, h0, h1], [B, A, h1, h0]]) pane(M, i, j, y, y, g, h, tone[k % 2]);
            }
        };
        const base = 1.6, door = [-43.4, -38.4], at0 = (door[0] - c) / (d - c), at1 = (door[1] - c) / (d - c);
        clad([a, c], [b, c], base); clad([b, d], [a, d], base); clad([a, d], [a, c], base);
        clad([b, c], [b, d], base, undefined, 0, at0); clad([b, c], [b, d], base, undefined, at1, 1);
        for (const [i, j] of [[0, 1], [1, 0]]) { const v = [[b, door[0]], [b, door[1]]]; pane(M, v[i], v[j], FLOOR + 4.18, FLOOR + 4.18, roofAt(v[i][1]), roofAt(v[j][1]), grey[0]); }
        line(a, c, b, c); line(b, d, a, d); line(a, d, a, c); line(b, c, b, door[0]); line(b, door[1], b, d);
        for (const t of door) box(M, b, t, FLOOR - 0.6, 0.25, 4.8, 0.2, STEEL);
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
        flat(F, [a, b, c, d], FLOOR, rgb('#a9aeab'));
        for (const [q, r] of [[[b, door[0]], [b, door[1]]]]) pane(W, q, r, FLOOR - 0.8, FLOOR - 0.8, FLOOR, FLOOR, CONCRETE);
        for (const s of [6.4, 19.1]) padel(s, -42.4, FLOOR, false);
        for (const s of [11.4, 24.1]) for (const t of [-39, -32.4, -26, -13, -4]) box(L, s, t, roofAt(t) - 0.95, 1.2, 0.08, 0.35, [1.6, 1.6, 1.5]);
        world.cuts.push([at(a + 0.1, c + 0.1), at(b - 0.1, c + 0.1), at(b - 0.1, d - 0.1), at(a + 0.1, d - 0.1)]);
        world.decks.push((x, z) => { if (x < 560 || x > 650 || z > -30 || z < -120) return -Infinity; const [s, t] = back(x, z); return within(HALL, s, t, 0.1) ? FLOOR : -Infinity; });
    }

    // ------------------------------------------------------------ the pool with five marked lanes and the one for children, in green paving
    function pool() {
        const [a, b, c, d] = DECK, [p, q, k0, k1] = KIDS, [, , m0, m1] = POOL;
        for (const r of [[a, p, c, d], [q, b, c, d], [p, q, c, k0], [p, q, k1, m0], [p, q, m1, d]]) flat(F, r, SIDE, GREEN);
        for (const [u, v] of [[[a, c], [b, c]], [[b, c], [b, d]], [[b, d], [a, d]], [[a, d], [a, c]]]) pane(W, u, v, 0.4, 0.4, SIDE, SIDE, CREAM);
        for (const [r, col] of [[POOL, '#3389c0'], [KIDS, '#5ba6cc']]) {
            const [s0, s1, t0, t1] = r, e = 0.45;
            flat(L, r, SIDE - 0.1, rgb(col));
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
        wall([a, d], [45, d], 1.9 + SIDE - ground(36, 52), CREAM);
        world.decks.push((x, z) => { if (x < 595 || x > 635 || z > -100 || z < -165) return -Infinity; const [s, t] = back(x, z); return within(DECK, s, t) ? SIDE : -Infinity; });
    }

    // ------------------------------------------------------------ the bar: a white house with a flat roof, a tiled roof towards the pool, terraces on both sides
    function bar() {
        const [a, b, c, d] = BAR, y = 2.75;
        house(BAR, () => 6.42, WHITE); flat(W, [a, b, c, d], 6.3, rgb('#e4e2db'));
        for (const r of [[a, b, c, c + 0.2], [a, b, d - 0.2, d], [a, a + 0.2, c, d], [b - 0.2, b, c, d]]) slab(r, 6.3, 0.18, WHITE);
        house([b, 24.7, 27.8, 40.5], s => (s < 22 ? 6.2 : 5.1), WHITE); house([b, 24.7, 40.5, 44.8], () => 5.6, WHITE); slab([b, 24.8, 40.4, 44.9], 5.5, 0.14, WHITE);
        const p = (s, t, h) => { const [x, z] = at(s, t); return [x, h, z]; };
        roof(T, p(b, 27.6, 6.42), p(25, 27.6, 5.2), p(25, 40.5, 5.2), p(b, 40.5, 6.42)); box(M, 25, 34.05, 5.02, 0.06, 0.16, 12.9, WHITE);
        for (const [t, s0, s1] of [[46, 14.8, 19.4], [41.6, 17, 19.4], [36, 14.6, 19.4], [31.6, 14.4, 19.4]]) for (let s = s0; s < s1 - 0.5; s += 1.05) {
            const v = [p(s, t - 0.75, 6.65), p(s + 1, t - 0.75, 6.65), p(s + 1, t + 0.75, 7.6), p(s, t + 0.75, 7.6)], u = [[0, 0], [1, 0], [1, 1], [0, 1]];
            M.quad(...v, ...u, rgb('#2b3340')); M.quad(...v.slice().reverse(), ...u, STEEL);
        }
        // the covered terraces on the west side: a fixed white roof, and an awning
        slab([5.7, a, 36.6, 42.9], 5.6, 0.16, WHITE); for (const t of [36.8, 39.7, 42.7]) { pole(5.9, t, 0.05, 5.6 - ground(5.9, t)); world.addCircle(...at(5.9, t), 0.1); }
        const cloth = [p(5.6, 28.6, 5), p(a, 28.6, 5.75), p(a, 34, 5.75), p(5.6, 34, 5)], u4 = [[0, 0], [1, 0], [1, 1], [0, 1]];
        M.quad(...cloth, ...u4, WHITE); M.quad(...cloth.slice().reverse(), ...u4, WHITE.map(v => v * 0.85)); pane(M, [5.6, 34], [5.6, 28.6], 4.78, 4.78, 5, 5, WHITE); pane(M, [5.6, 28.6], [5.6, 34], 4.78, 4.78, 5, 5, WHITE);
        for (const t of [28.8, 33.8]) { pole(5.7, t, 0.04, 5 - ground(5.7, t)); world.addCircle(...at(5.7, t), 0.1); }
        floor(F, [5.4, a, 27.8, 43.2], CONCRETE, 0.02); floor(F, [24.7, DECK[0], 27.8, 45], rgb('#cf9f86'), 0.02); floor(F, [5.4, a, 44, 51], rgb('#7f9a5e'), 0.02);
        for (const [s, t] of [[7.6, 30.4], [10.6, 30.4], [7.6, 32.8], [10.6, 32.8], [7.6, 38.4], [10.6, 38.4], [7.6, 41.2], [10.6, 41.2]]) { const [x, z] = at(s, t); cafeTable(M, x, ground(s, t) + 0.03, z, s + t, null); world.addCircle(x, z, 0.45); }
        for (const t of [31, 34.4, 37, 41.2]) { const [x, z] = at(26.1, t); cafeTable(M, x, ground(26.1, t) + 0.03, z, t, '#8d5f45'); world.addCircle(x, z, 0.45); }
        for (const [u, w, k] of [[31.4, 3.6, 'glass'], [39.6, 4, 'glass']]) opening('w', u, a, ground(a, u) + 0.05, w, 2.4, k);
        opening('w', 47.4, a, y + 1, 1.4, 1.1); opening('w', 35.2, a, ground(a, 35.2) + 0.02, 0.95, 2.1, 'door', rgb('#8b9094'));
        for (const t of [30, 33.2, 36.4]) opening('e', t, 24.7, y + 0.95, 1.5, 1.15);
        opening('e', 38.9, 24.7, y, 1, 2.1, 'door', rgb('#8b9094')); opening('e', 42.7, 24.7, y + 0.95, 2.2, 1.2);
        opening('n', 14.6, d, 3.7, 1.2, 0.9); opening('n', 18, d, 3.7, 1.2, 0.9); opening('s', 16.4, c, y + 0.9, 2.4, 1.2);
        wall([5.4, 51.8], [26.9, 51.8], 1.2);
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

    const layer = (map, k) => shade(new THREE.MeshLambertMaterial({ map, color: map ? evenly('asphalt') : 0xffffff, vertexColors: true, polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k }));
    const see = o => new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, ...o });
    group.add(F.mesh(layer(tex.asphalt, -2), false), L.mesh(layer(null, -4), false), W.mesh(materials.plaster), M.mesh(materials.plain), T.mesh(materials.edges), D.mesh(materials.dark, false), NET.mesh(see({ map: wires() }), false), G.mesh(see({ opacity: 0.2 }), false));
    return group;
}
