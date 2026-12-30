// The playground behind the municipal offices (Ses Escoles Velles), after photographs of 2024 and 2025 that were only looked at. The laser survey
// of 2024 gives the place of the towers, the swings, the see-saw, the duck, the little tower and the bars; the
// aerial photo the edge of the green, which is artificial, with blue soft ground around everything to play on.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { evenly } from './textures.js';
import { lay } from './station_square.js';
import { rng } from './world.js';
import { gardenWall } from './props.js';

// Trees and palms from the photos and the survey, in place of what the aerial photo suggested: [x, z, radius, height], [x, z, height of the trunk]
export const YARD_PINES = [[74.7, -269.6, 5.4, 18], [67.9, -270.5, 5, 16.6]];
export const YARD_TREES = [[60.4, -262.6, 3.6, 12.6], [62.3, -258.2, 3.1, 11.2]];
export const YARD_PALMS = [[73.3, -262.7, 15.4], [98, -266, 9]];
export const inYard = (x, z) => x > 54 && x < 100 && z < -249 && z > -278.6;
export const POLE = [91.4, -268.4];                  // a wooden pole that the survey map has as a street lamp

const WEST = [[63.23, 247.15], [54.48, 280.5]], EAST = [[100.95, 258.7], [96.4, 276.35]];

// Flat stones of all shapes with dark joints, a picture that repeats
function flags() {
    const N = 9, S = 384, c = document.createElement('canvas'), r = rng('flags'), g = c.getContext('2d');
    c.width = c.height = S;
    const at = Array.from({ length: N * N }, (_, i) => [(i % N) + 0.5 + (r() - 0.5) * 0.9, Math.floor(i / N) + 0.5 + (r() - 0.5) * 0.9, 0.82 + r() * 0.18, r()]), d = g.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
        const u = i / S * N, v = j / S * N, near = [];
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
            const p = Math.floor(u) + a, q = Math.floor(v) + b, s = at[((q + N) % N) * N + (p + N) % N], x = s[0] + Math.floor(p / N) * N - u, y = s[1] + Math.floor(q / N) * N - v;
            near.push([x * x + y * y, x, y, s]);
        }
        near.sort((a, b) => a[0] - b[0]);
        const [a, b] = near, edge = (b[0] - a[0]) / (2 * Math.hypot(b[1] - a[1], b[2] - a[2])), t = Math.min(1, Math.max(0, (edge - 0.015) / 0.035)), k = a[3][2] * (0.95 + r() * 0.07), w = a[3][3] * 14;
        [[205 + w, 118], [198 + w * 0.5, 108], [186, 96]].forEach(([stone, joint], n) => { d.data[(j * S + i) * 4 + n] = joint + (stone * k - joint) * t; });
        d.data[(j * S + i) * 4 + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
}

export function buildKids(world, materials, tex, shade) {
    const group = new THREE.Group();
    if (!world.data.buildings.some(b => b.k === 'offices')) return group;
    const F = new Mesher(), K = new Mesher(), M = new Mesher(), W = new Mesher();
    const wood = rgb('#5e3526'), dark = rgb('#191b20'), red = rgb('#8a2230'), panel = rgb('#8f979d'), steel = rgb('#b4babd'), blue = rgb('#1866c2'), green = rgb('#5b6d2b'), slat = rgb('#c79a6b'), teal = rgb('#6fb0cf');
    const g = (x, n) => world.height(x, -n), y = g(88, 270);
    const box = (x, n, h, w, t, d, col, turn = 0) => M.box(x, h, -n, w, t, d, 1, col, turn);
    const line = (a, b, c, d) => world.addLine(a, -b, c, -d);
    const beam = (a, b, r, col) => {                 // round bar between two points [x, north, height]
        const p = new THREE.Vector3(a[0], a[2], -a[1]), d = new THREE.Vector3(b[0], b[2], -b[1]).sub(p), l = d.length();
        M.add(new THREE.CylinderGeometry(r, r, l, 7), new THREE.Matrix4().compose(p.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col);
    };
    const both = (v, col) => { const u = [[0, 0], [1, 0], [1, 1], [0, 1]]; M.quad(...v.map(([x, n, h]) => [x, h, -n]), ...u, col); M.quad(...v.slice().reverse().map(([x, n, h]) => [x, h, -n]), ...u, col); };
    const floor = (points, col, lift) => lay(world, F, points.map(([x, n]) => [x, -n]), col, 3, 0.4, lift);

    // --- the ground
    const south = [[96.6, 266.1], [92.5, 265.3], [88, 264.8], [83.9, 264.1], [80, 262.9], [76, 261.6], [71.4, 260.2], [67, 259.1], [61.6, 258.2]];
    const lawn = [[54.75, 280.2], [68, 278.35], [80, 277.6], [96.2, 276.05], ...south];
    floor(lawn, green, 0.035);
    floor([[82.4, 270.6], [84.2, 266.6], [90, 266.5], [94.9, 267.1], [96.6, 268.5], [95.4, 272.7], [92, 274.3], [86.8, 273.3], [83.4, 273]], blue, 0.05);
    floor([[75.2, 261.7], [79.8, 263.3], [80.9, 267], [80.6, 271.9], [77, 272.7], [70, 273], [72, 266]], blue, 0.05);
    floor([[63, 259.2], [70.6, 260.5], [71.6, 263.6], [70.6, 266], [68.6, 273], [60.6, 273.4], [60.2, 268]], blue, 0.05);
    // flat stones of all shapes from the building to the green, with a kerb between
    lay(world, K, [...south.map(([x, n]) => [x, -n]), [63.1, -251.4], [67.7, -251.9], [95.1, -259.1], [100.6, -257.7], [98.9, -265.8]], rgb('#ffffff'), 5, 0.3, 0.04);
    lay(world, K, [[95.1, -259.1], [101.1, -236.9], [105.8, -238.2], [100.6, -257.7]], rgb('#ffffff'), 5, 0.3, 0.04);
    south.slice(1).forEach((q, i) => {
        const p = south[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
        for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, x = p[0] + (q[0] - p[0]) * f, m = p[1] + (q[1] - p[1]) * f; box(x, m, g(x, m) - 0.1, l / n - 0.01, 0.19, 0.1, rgb(k % 3 ? '#a9a59c' : '#9c988f'), a); }
    });

    // --- the low walls to the streets, and the fence of plain wooden slats along the promenade
    for (const [a, b] of [WEST, EAST]) { gardenWall(world, W, [a[0], -a[1]], [b[0], -b[1]], 0.62, 0.28, rgb('#b3a58d')); line(...a, ...b); }
    // with a small gate of the same slats in the middle, standing ajar
    const hinge = [75.95, 278.153], latch = [74.85, 278.222], ajar = [75.31, 277.21];
    const fence = [[[96.3, 276.3], [80, 277.9]], [[80, 277.9], hinge], [latch, [68, 278.65]], [[68, 278.65], [54.6, 280.45]], [hinge, ajar]];
    fence.forEach(([p, q]) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 0.155), a = Math.atan2(q[1] - p[1], q[0] - p[0]), to = f => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
        for (let k = 0; k < n; k++) {
            const [x, m] = to((k + 0.5) / n), h = g(x, m), col = slat.map(v => v * (0.9 + 0.14 * ((k * 7) % 5) / 4));
            box(x, m, h + 0.06, 0.095, 0.78, 0.022, col, a); box(x, m, h + 0.84, 0.055, 0.045, 0.022, col, a);
        }
        const parts = Math.max(1, Math.round(l / 2));
        for (let k = 0; k < parts; k++) {
            const u = to(k / parts), v = to((k + 1) / parts), [x, m] = to((k + 0.5) / parts), h = Math.min(g(...u), g(...v));
            box(u[0], u[1], g(...u) - 0.1, 0.09, 0.98, 0.09, slat.map(v => v * 0.8), a);
            for (const t of [0.25, 0.65]) box(x, m - 0.035, h + t, l / parts, 0.07, 0.03, slat.map(v => v * 0.85), a);
        }
        line(...p, ...q);
    });
    box(...latch, g(...latch) - 0.1, 0.09, 0.98, 0.09, slat.map(v => v * 0.8), 0.06);

    // --- the big set in a row: a tower with a roof, a net, two platforms, bars to hang from, a tower with a steel slide
    const UP = 1.3, post = (x, n, h, r = 0.055) => { box(x, n, y - 0.2, r * 2, h + 0.2, r * 2, wood); box(x, n, y + h, r * 2.1, 0.05, r * 2.1, dark); };
    const deck = (a, b, c, d) => { box((a + b) / 2, (c + d) / 2, y + UP - 0.05, b - a, 0.05, d - c, rgb('#8d7a68')); for (const n of [c, d]) box((a + b) / 2, n, y + UP - 0.16, b - a, 0.13, 0.04, wood); for (const x of [a, b]) box(x, (c + d) / 2, y + UP - 0.16, 0.04, 0.13, d - c, wood); };
    // boards on a side: from a to b [x, n], heights over the ground
    const board = (a, b, lo, hi, col, thick = 0.03) => box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y + lo, Math.hypot(b[0] - a[0], b[1] - a[1]), hi - lo, thick, col, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const boards = (a, b, lo, hi) => { const n = Math.round((hi - lo) / 0.125); for (let k = 0; k < n; k++) board(a, b, lo + (hi - lo) * k / n, lo + (hi - lo) * (k + 1) / n - 0.012, red); };
    const climb = (a, b, seed) => {                  // a dark wall with holds
        board(a, b, 0.05, UP - 0.03, dark, 0.05);
        for (let k = 0; k < 8; k++) { const f = 0.18 + 0.64 * ((k * seed) % 5) / 4, x = a[0] + (b[0] - a[0]) * f, n = a[1] + (b[1] - a[1]) * f; box(x, n, y + 0.12 + k * 0.145, 0.11, 0.07, 0.11, panel, k); }
    };
    const slide = (x, n, dir, wide, metal) => {      // down to the north (1) or south (-1) from the edge of a platform
        const way = [[-0.1, UP + 0.02], [0.2, UP], [0.55, UP - 0.22], [1.25, 0.6], [1.6, 0.36], [1.95, 0.25], [2.45, 0.22]];
        for (let i = 0; i + 1 < way.length; i++) {
            const [[u, h], [v, k]] = [way[i], way[i + 1]];
            both([[x - wide / 2, n + dir * u, y + h], [x + wide / 2, n + dir * u, y + h], [x + wide / 2, n + dir * v, y + k], [x - wide / 2, n + dir * v, y + k]], metal);
            for (const e of [-wide / 2, wide / 2]) both([[x + e, n + dir * u, y + h - 0.09], [x + e, n + dir * v, y + k - 0.09], [x + e, n + dir * v, y + k + 0.13], [x + e, n + dir * u, y + h + 0.13]], rgb('#4b5057'));
        }
        for (const e of [-0.2, 0.2]) beam([x + e, n + dir * 2.3, y], [x + e, n + dir * 2.3, y + 0.22], 0.02, steel);
        line(x - wide / 2, n, x - wide / 2, n + dir * 2.45); line(x + wide / 2, n, x + wide / 2, n + dir * 2.45); line(x - wide / 2, n + dir * 2.45, x + wide / 2, n + dir * 2.45);
    };
    const shield = (a, b) => board(a, b, UP + 0.05, UP + 0.86, panel, 0.02);
    const hoop = (x, n, e, w) => { const p = f => [x + Math.cos(f) * w, n + e, y + UP + 0.5 + Math.sin(f) * 0.24]; for (let k = 0; k < 10; k++) beam(p(k * Math.PI / 5), p((k + 1) * Math.PI / 5), 0.014, steel); };
    {   // west: two high posts carry a curved roof
        const [a, b, c, d] = [84.7, 85.85, 269.8, 270.95];
        deck(a, b, c, d); post(a, c, 2.25); post(a, d, 2.95); post(b, d, 2.25); post(b, c, 3.15);
        const n = 8, roof = (s, t) => { const u = a - 0.3 + s * 1.75, v = c - 0.25 + t * 1.65; return [u, v, y + 2.88 + 0.32 * Math.sin(s * Math.PI * 0.62) - 0.2 * (t - 0.5) ** 2 * 4 - 0.18 * t]; };
        for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) both([roof(i / n, j / 4), roof((i + 1) / n, j / 4), roof((i + 1) / n, (j + 1) / 4), roof(i / n, (j + 1) / 4)], rgb('#7f878e'));
        slide(a + 0.36, c, -1, 0.5, rgb('#9ba1a6')); shield([a + 0.62, c], [a + 0.85, c]);
        boards([a + 0.85, c - 0.02], [b, c - 0.02], UP + 0.06, UP + 0.8); boards([a + 0.62, c - 0.02], [b, c - 0.02], 0.55, UP - 0.18);
        shield([a, d], [a + 0.7, d]); boards([a, d + 0.02], [b, d + 0.02], 0.75, UP - 0.16);
        for (const h of [0.3, 0.6]) beam([a, d, y + h], [b, d, y + h], 0.018, steel);
        both([[a, c + 0.1, y + UP], [a, d - 0.1, y + UP], [a - 0.75, d - 0.1, y + 0.02], [a - 0.75, c + 0.1, y + 0.02]], dark);   // a sloping wall to climb
        for (let k = 0; k < 7; k++) { const f = (k + 0.6) / 7.4; box(a - 0.75 * f - 0.03, c + 0.25 + 0.6 * ((k * 3) % 4) / 3, y + UP * (1 - f), 0.1, 0.07, 0.1, panel, k); }
        world.addCircle((a + b) / 2, -(c + d) / 2, 0.85); line(a - 0.75, c, a - 0.75, d);
    }
    {   // the net between them
        const [a, b, n] = [85.85, 88.1, 270.35];
        for (const h of [0.72, 2.1]) beam([a, n, y + h], [b, n, y + h], 0.025, steel);
        for (let k = 1; k < 8; k++) beam([a + (b - a) * k / 8, n, y + 0.72], [a + (b - a) * k / 8, n, y + 2.1], 0.009, dark);
        for (let k = 1; k < 5; k++) beam([a, n, y + 0.72 + 0.276 * k], [b, n, y + 0.72 + 0.276 * k], 0.009, dark);
        line(a, n, b, n);
    }
    {   // the middle: two platforms side by side
        const [a, m, b, c, d] = [88.1, 89.2, 90.3, 269.9, 271];
        deck(a, m, c, d); deck(m, b, c, d);
        post(a, c, 2.6); post(a, d, 2.25); post(m, c, 2.6); post(m, d, 2.25); post(b, c, 2.25); post(b, d, 2.25);
        for (const t of [0, 1]) beam([a + 0.55 * t, c, y + 2.55 - 0.1 * (1 - t)], [a + 0.55 + 0.55 * t, c, y + 2.45 + 0.1 * (1 - t)], 0.018, steel);
        beam([a + 0.5, c - 0.55, y], [a + 0.5, c - 0.55, y + 2.5], 0.022, steel); beam([a + 0.5, c - 0.55, y + 2.5], [a + 0.5, c, y + 2.5], 0.022, steel);      // a pole to slide down, with black discs
        for (const h of [0.5, 0.95, 1.4]) M.prism(a + 0.5, y + h, -(c - 0.55), 0.1, 0.1, 0.07, 10, 1, dark);
        climb([m + 0.06, c], [b - 0.06, c], 3); board([m + 0.06, d], [b - 0.06, d], 0.05, UP - 0.1, dark, 0.05);
        boards([a, d], [m, d], UP + 0.08, UP + 0.86); boards([a, d - 0.35], [a + 0.75, d - 0.35], UP + 0.05, UP + 0.32); boards([a, c + 0.02], [a + 0.12, c + 0.02], UP + 0.06, UP + 0.8);
        for (const n of [c, d]) { hoop(m + 0.25, n, 0, 0.13); hoop(b - 0.25, n, 0, 0.13); shield([m + 0.38, n], [b - 0.38, n]); }
        for (const h of [0.4, 0.8]) beam([a, d, y + h], [m, d, y + h], 0.018, steel);
        const foot = [[a + 0.2, d + 0.95], [a + 0.75, d + 1.1], [m + 0.2, d + 0.95]], top = [[a + 0.1, d], [a + 0.55, d], [m - 0.1, d]];      // ropes down to the ground on the north side
        foot.forEach(([x, n], i) => beam([x, n, y], [top[i][0], top[i][1], y + 1.05], 0.012, dark));
        for (const f of [0.3, 0.6]) for (let i = 0; i < 2; i++) { const p = k => [foot[k][0] + (top[k][0] - foot[k][0]) * f, foot[k][1] + (top[k][1] - foot[k][1]) * f, y + 1.05 * f]; beam(p(i), p(i + 1), 0.012, dark); }
        for (const x of [a + 0.55, b - 0.55]) world.addCircle(x, -(c + d) / 2, 0.8); line(a, d + 0.9, m, d + 0.9);
    }
    {   // the bars to hang from, and the east tower
        const [a, b, c, d] = [92, 93.1, 269.5, 270.6];
        for (const n of [270.1, 270.5]) beam([90.3, n, y + 2.02], [a, n, y + 2.02], 0.024, steel);
        for (let k = 0; k < 5; k++) { const x = 90.55 + k * 0.31, n = k % 2 ? 270.1 : 270.5; beam([x - 0.08, n, y + 2.02], [x, n, y + 1.86], 0.012, steel); beam([x + 0.08, n, y + 2.02], [x, n, y + 1.86], 0.012, steel); }
        deck(a, b, c, d); post(a, c, 2.7); post(b, c, 2.7); post(a, d, 2.25); post(b, d, 2.25);
        beam([a, c, y + 2.6], [(a + b) / 2, c, y + 2.78], 0.018, steel); beam([(a + b) / 2, c, y + 2.78], [b, c, y + 2.6], 0.018, steel);
        beam([a + 0.55, c - 0.6, y], [a + 0.55, c - 0.6, y + 2.75], 0.026, rgb('#d9dcdc')); beam([a + 0.55, c - 0.6, y + 2.75], [a + 0.55, c, y + 2.78], 0.02, steel);
        climb([b, c + 0.05], [b, d - 0.05], 2); for (const h of [1.95, 2.1]) beam([b, c, y + h], [b, d, y + h], 0.018, steel);
        slide((a + b) / 2, d, 1, 0.56, rgb('#d6dadc')); shield([a, d], [a + 0.24, d]); shield([b - 0.24, d], [b, d]); shield([a, c], [a + 0.3, c]); shield([b - 0.3, c], [b, c]);
        world.addCircle((a + b) / 2, -(c + d) / 2, 0.8);
    }

    // --- the swings: two places in each half, one of them a blue chair with a high back
    {
        const x = 77.6, H = 2.35, ends = [262.4, 265.25, 268.1], h = g(x, 265);
        for (const n of ends) { for (const e of [-1, 1]) beam([x + 0.8 * e, n, h - 0.1], [x + 0.06 * e, n, h + H], 0.055, wood); line(x - 0.8, n, x + 0.8, n); }
        beam([x, ends[0], h + H - 0.05], [x, ends[2], h + H - 0.05], 0.04, steel);
        for (const [n, kind] of [[263.2, 1], [264.45, 0], [266.05, 0], [267.3, 0]]) {
            for (const e of [-0.24, 0.24]) beam([x, n + e, h + H - 0.08], [x, n + e, h + (kind ? 0.95 : 0.45)], 0.009, steel);
            if (kind) { const c = rgb('#2038c4'); box(x, n, h + 0.42, 0.46, 0.09, 0.46, c); box(x - 0.24, n, h + 0.46, 0.09, 0.62, 0.46, c); for (const e of [-0.24, 0.24]) box(x, n + e, h + 0.46, 0.46, 0.22, 0.06, c); box(x + 0.26, n, h + 0.24, 0.07, 0.25, 0.36, c); }
            else box(x, n, h + 0.42, 0.18, 0.05, 0.5, dark);
        }
    }
    {   // the see-saw on its light blue feet, with a dark green animal at each end
        const [x, n, h] = [78.2, 270.6, g(78.2, 270.6)], a = 0.12, p = d => [x + Math.cos(a) * d, n + Math.sin(a) * d], leaf = rgb('#1c4a3c');
        for (const d of [-0.32, 0.32]) { box(...p(d), h, 0.1, 0.5, 0.42, teal, a); box(...p(d), h, 0.16, 0.05, 0.55, teal, a); }
        box(x, n, h + 0.4, 0.95, 0.07, 0.34, teal, a); box(x, n, h + 0.5, 2.9, 0.05, 0.2, rgb('#7d7467'), a);
        for (const d of [-1.05, 1.05]) { box(...p(d), h + 0.42, 0.34, 0.34, 0.05, leaf, a); box(...p(d * 0.9), h + 0.7, 0.2, 0.26, 0.05, leaf, a); box(...p(d * 0.9), h + 0.76, 0.05, 0.05, 0.36, leaf, a); box(...p(d), h + 0.52, 0.12, 0.12, 0.07, rgb('#e9ece8'), a); }
        line(...p(-1.45), ...p(1.45));
    }
    const spring = (x, n, h) => { for (let k = 0; k < 7; k++) M.prism(x, h + 0.03 + k * 0.055, -n, 0.1, 0.1, 0.025, 10, 1, k % 2 ? steel : dark); world.addCircle(x, -n, 0.4); };
    {   // a white duck on a spring
        const [x, n, h] = [62.1, 271.5, g(62.1, 271.5)], white = rgb('#e9e8e2'), a = 0.5, p = d => [x + Math.cos(a) * d, n + Math.sin(a) * d];
        spring(x, n, h); for (const e of [-0.13, 0.13]) { const o = [Math.sin(a) * e, -Math.cos(a) * e]; const q = d => { const [u, v] = p(d); return [u + o[0], v + o[1]]; }; box(...q(0), h + 0.38, 0.72, 0.26, 0.03, white, a); box(...q(0.03), h + 0.64, 0.5, 0.1, 0.03, white, a); box(...q(-0.34), h + 0.55, 0.16, 0.2, 0.03, white, a); box(...q(0.28), h + 0.64, 0.2, 0.32, 0.03, white, a); box(...q(0.42), h + 0.78, 0.12, 0.07, 0.03, rgb('#e2b52c'), a); }
        box(x, n, h + 0.5, 0.3, 0.05, 0.3, dark, a); box(...p(0.2), h + 0.78, 0.03, 0.03, 0.5, dark, a);
    }
    {   // one in black and white with a red ball
        const [x, n, h] = [63.8, 268.9, g(63.8, 268.9)];
        spring(x, n, h); box(x, n, h + 0.42, 0.75, 0.05, 0.24, rgb('#e9e8e2'), -0.4); box(x, n, h + 0.47, 0.4, 0.2, 0.05, dark, -0.4); beam([x + 0.15, n, h + 0.45], [x + 0.38, n - 0.1, h + 1], 0.03, dark); M.prism(x + 0.38, h + 0.98, -(n - 0.1), 0.07, 0.07, 0.12, 10, 1, rgb('#c5283a'));
    }
    {   // a tower for the little ones: a bridge between grey boards and a gable of dark boards
        const [a, b, c, d] = [65.7, 66.55, 270.4, 271.25], h = g(66, 270.8), box4 = (x, n, t) => box(x, n, h - 0.1, 0.09, t + 0.1, 0.09, wood);
        for (const x of [a, b]) for (const n of [c, d]) box4(x, n, 1.75);
        box((a + b) / 2, (c + d) / 2, h + 0.5, b - a, 0.06, d - c, rgb('#8d7a68')); for (const x of [a, b]) box(x, (c + d) / 2, h + 0.56, 0.03, 0.75, d - c, panel);
        for (const e of [-1, 1]) both([[a - 0.1, (c + d) / 2 + e * 0.6, h + 1.6], [b + 0.1, (c + d) / 2 + e * 0.6, h + 1.6], [b + 0.1, (c + d) / 2, h + 2.1], [a - 0.1, (c + d) / 2, h + 2.1]], rgb('#33343d'));
        const s = c - 1.5; for (const x of [a, b]) { box4(x, s, 1.05); box(x, (s + c) / 2, h + 0.35, 0.03, 0.6, 1.4, panel); beam([x, s, h + 0.98], [x, c, h + 1.2], 0.02, steel); }
        both([[a, s, h + 0.2], [b, s, h + 0.2], [b, c, h + 0.52], [a, c, h + 0.52]], rgb('#8d7a68'));
        line(a, s, b, s); line(b, s, b, d); line(b, d, a, d); line(a, d, a, s);
    }
    {   // bars to train on, galvanised, with lower ones in light green
        const [a, b, c, d] = [67.1, 68.7, 260.3, 261.8], h = g(68, 261), lime = rgb('#9db83c');
        for (const x of [a, b]) for (const n of [c, d]) beam([x, n, h - 0.1], [x, n, h + 2.05], 0.045, steel);
        for (const [p, q] of [[[a, c], [b, c]], [[a, d], [b, d]], [[a, c], [a, d]]]) beam([...p, h + 1.98], [...q, h + 1.98], 0.025, steel);
        for (let k = 1; k < 6; k++) beam([b, c, h + k * 0.33], [b, d, h + k * 0.33], 0.02, lime);
        for (const n of [c + 0.45, c + 1]) { for (const x of [a - 1.3, a - 0.3]) beam([x, n, h - 0.1], [x, n, h + 1.15], 0.03, lime); beam([a - 1.3, n, h + 1.15], [a - 0.3, n, h + 1.15], 0.03, lime); }
        line(a, c, b, c); line(b, c, b, d); line(b, d, a, d); line(a, d, a, c); line(a - 1.3, c + 0.45, a - 0.3, c + 0.45); line(a - 1.3, c + 1, a - 0.3, c + 1);
    }
    {   // the wooden pole of the electricity line, on the blue
        const [x, z] = POLE, h = world.height(x, z); M.prism(x, h - 0.3, z, 0.13, 0.09, 8.3, 9, 1, rgb('#7b7364')); world.addCircle(x, z, 0.16);
    }

    const layer = (map, k) => shade(new THREE.MeshLambertMaterial({ map, color: evenly('asphalt'), vertexColors: true, polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k }));
    group.add(F.mesh(layer(tex.asphalt, -3), false), K.mesh(shade(new THREE.MeshLambertMaterial({ map: flags(), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), false), W.mesh(materials.plaster), M.mesh(materials.plain));
    return group;
}
