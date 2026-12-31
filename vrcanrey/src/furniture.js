// The things in the rooms and in the courtyard, each standing at the origin and facing z, after the photos of the hotel's website.
// Place them with Rooms.put().
import * as THREE from 'three';
import { rgb } from '../../vrpetra/src/build.js';
import { BLACK, GREEN, IRON, OAK, WALNUT, WHITE } from './finishes.js';

export const LINEN = rgb('#efe8da'), TERRA = rgb('#c4794a'), RATTAN = rgb('#cfa873'), ROPE = rgb('#a39a8a'), MARBLE = rgb('#e6e0d4'), REDIRON = rgb('#7d1f27');
const PALM = rgb('#5a8a35');
const each = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * Math.PI * 2); };
const rounded = (R, m, x, y, z, w, h, d, col, r = 0.05, k = 1) => {           // a cushion: a box with round edges, a little swollen
    const g = new THREE.BoxGeometry(w, h, d, 8, 6, 8), p = g.attributes.position, q = Math.min(r * 1.5, h * 0.48, w * 0.48, d * 0.48), half = [w / 2 - q, h / 2 - q, d / 2 - q], v = new THREE.Vector3(), o = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.set(...half.map((e, a) => Math.max(-e, Math.min(e, v.getComponent(a))))); v.sub(o); if (v.lengthSq() > 1e-9) v.setLength(q); v.add(o); v.y += 0.12 * q * (1 - (2 * v.x / w) ** 2) * (1 - (2 * v.z / d) ** 2) * Math.sign(v.y); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    R.add(m, g.translate(x, y + h / 2, z), col, k);
};
export const cushion = (R, x, y, z, s, col, tilt = -0.35, turn = 0, m = 'cloth') => { const g = new THREE.SphereGeometry(0.5, 10, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = v => Math.sign(v) * Math.min(0.5, Math.abs(v) * 1.35); p.setXY(i, f(p.getX(i)), f(p.getY(i))); } R.add(m, g.scale(s, s, s * 0.3).rotateX(tilt).rotateY(turn).translate(x, y + s * 0.46, z), col, 0.6); };
// Leaves and twigs of a plant end before the walls and furniture beside it: room = [x from, x to, z from, z to], seen from its pot
export function tucked(R, room, draw) { const was = R.room; R.room = room; draw(); R.room = was; }
function reach({ room }, x, z, a, long) {
    if (!room) return long;
    const c = Math.cos(a), s = Math.sin(a), to = (d, lo, hi, p) => (Math.abs(d) < 1e-3 ? Infinity : Math.max(0, ((d > 0 ? hi : lo) - p) / d));
    return Math.min(long, to(c, room[0], room[1], x), to(s, room[2], room[3], z));
}
function blade(R, x, y, z, a, long, wide, up, droop, col, n = 4) {
    long = Math.max(0.03, reach(R, x, z, a, long * Math.cos(up)) / Math.cos(up));
    const c = Math.cos(a), s = Math.sin(a), M = R.M.leaf, v = new THREE.Vector3(), at = (t, e) => v.set(x + c * long * t * Math.cos(up) - s * e, y + long * t * Math.sin(up) - droop * long * t * t, z + s * long * t * Math.cos(up) + c * e).applyMatrix4(R.at).toArray(), w = t => wide * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) * 0.5, o = [0, 0];
    for (let i = 0; i < n; i++) { const t = i / n, q = (i + 1) / n, f = col.map(k => k * (0.75 + 0.4 * q)); M.quad(at(t, -w(t)), at(t, w(t)), at(q, w(q)), at(q, -w(q)), o, o, o, o, f); }
}
// A palm of thin stems with feathered leaves
export function palm(R, y, h, spread, n = 12, col = rgb('#4f8a35')) {
    each(n, (i, a0) => {
        const a = a0 * 2.4 + i, rise = h * (0.45 + 0.55 * ((i * 7) % n) / n), out = reach(R, 0, 0, a, spread * (0.45 + 0.5 * ((i * 5) % n) / n)), c = Math.cos(a), s = Math.sin(a), f = col.map(k => k * (0.7 + 0.5 * ((i * 3) % 7) / 7));
        const p = t => [c * out * t * t, y + rise * (1.35 * t - 0.35 * t * t), s * out * t * t];
        for (let k = 0; k < 4; k++) R.bar(p(k / 4), p((k + 1) / 4), 0.008, f, 'plain', 4);
        for (let k = 0; k < 13; k++) for (const e of [-1, 1]) { const t = 0.42 + 0.58 * k / 12, q = p(t); blade(R, ...q, a + e * (1.05 - 0.7 * (k / 12)), spread * (0.42 - 0.2 * (k / 12)), 0.035, 0.35, 0.75, f, 2); }
    });
}
export function bush(R, x, y, z, r, col, n = 60, leaf = 0.09, squash = 0.9) {
    each(n, i => { const u = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, q = Math.sqrt(1 - u * u), d = r * (0.75 + 0.25 * ((i * 7) % 5) / 4); blade(R, x + Math.cos(a) * q * d, y + u * d * squash, z + Math.sin(a) * q * d, a, leaf * 1.7, leaf, 0.5 * u + 0.2, 0.4, col.map(k => k * (0.6 + 0.35 * (u + 1) / 2 + 0.25 * ((i * 3) % 4) / 4)), 2); });
}
export function pot(R, r, h, col, m = 'plain', soil = rgb('#3b2a1f')) { R.lathe(m, 0, 0, 0, [[0, 0], [r * 0.72, 0], [r * 0.95, h * 0.45], [r, h * 0.92], [r, h], [r * 0.86, h], [r * 0.86, h * 0.9], [0, h * 0.9]], col, 20); R.rod('plain', 0, h * 0.88, 0, r * 0.85, r * 0.85, 0.02, soil, 14); }
export function branches(R, y, h, col, n = 9, tips = null, spread = 0.35) {
    each(n, (i, a) => {
        let p = [0, y, 0];
        const lean = Math.min(...[0.5, 1, 1.5, 2].map(k => reach(R, 0, 0, a + k, spread * (0.5 + 0.5 * ((i * 5) % n) / n))));
        for (let k = 1; k <= 4; k++) { const t = k / 4, q = [Math.cos(a + k * 0.5) * lean * t, y + h * t * (0.7 + 0.3 * ((i * 3) % n) / n), Math.sin(a + k * 0.5) * lean * t]; R.bar(p, q, 0.006, col, 'plain', 4); if (tips && k > 1) R.ball(...q, 0.022 + 0.02 * ((i + k) % 3), tips[(i + k) % tips.length]); p = q; }
    });
}
// Glazed cupboard for the glasses
export function cupboard(R, w, h, d) {
    const c = rgb('#96653f'), low = h * 0.4;
    R.box('wood', 0, 0.06, 0, w, low, d, c); R.box('wood', 0, h - 0.06, 0.01, w + 0.08, 0.06, d + 0.06, c); R.box('plain', 0, low, -d * 0.2, w - 0.02, h - low, d * 0.5, rgb('#3a2a20'));
    for (const e of [-1, 1]) {
        R.box('wood', e * (w / 2 - 0.02), low, 0, 0.04, h - low, d, c); R.box('wood', e * w / 4, 0.1, d / 2 + 0.005, w / 2 - 0.06, low - 0.12, 0.02, c.map(v => v * 1.12));
        for (const x of [0.02, w / 2 - 0.05]) R.box('wood', e * x, low + 0.03, d / 2, 0.045, h - low - 0.1, 0.03, c);
        for (let k = 0; k <= 4; k++) R.box('wood', e * w / 4, low + 0.03 + k * (h - low - 0.14) / 4, d / 2, w / 2 - 0.04, k % 4 ? 0.018 : 0.045, 0.025, c);
        R.box('wood', e * w / 4, low + 0.03, d / 2, 0.018, h - low - 0.1, 0.025, c);
        R.ball(e * 0.045, low * 0.6, d / 2 + 0.02, 0.014, BLACK);
    }
    for (let k = 1; k < 4; k++) { R.box('plain', 0, low + k * (h - low) / 4, 0.03, w - 0.06, 0.015, d * 0.5, c); for (let i = 0; i < 7; i++) R.rod('plain', -w / 2 + 0.12 + i * (w - 0.24) / 6, low + k * (h - low) / 4 + 0.015, 0.1, 0.02, 0.028, 0.09, rgb('#9db3b0'), 6); }
}
// Curtain of folds between two points at the top, reaching down to the floor
export function curtain(R, x0, x1, y0, y1, z, col = [1, 1, 1], folds = 0) { const n = folds || Math.max(3, Math.round((x1 - x0) / 0.09)); R.patch('cloth', (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z + Math.sin(u * n * Math.PI * 2) * 0.035 * (1.15 - 0.4 * v)], n * 6, 4, col, [(x0 + x1) / 2, (y0 + y1) / 2, z + 9], 0.8); }

// A plant with long hanging leaves, and one with leaves like oars
export function spider(R, y, r = 0.42, n = 44) { each(n, i => { const a = i * 2.39996, k = 0.6 + 0.4 * ((i * 7) % 9) / 9, f = i % 3 ? rgb('#7f9f55') : rgb('#c3cf9a'); blade(R, 0, y, 0, a, r * k * 1.25, 0.028, 1.15 - 0.9 * ((i * 5) % n) / n, 0.95 * k, f, 5); }); }
export function banana(R, y, h, n = 7) {
    each(n, i => { const a = i * 2.39996, k = 0.62 + 0.38 * ((i * 4) % n) / n, l = 0.05 + 0.12 * k, tip = [Math.cos(a) * l, y + h * k * 0.62, Math.sin(a) * l], f = rgb(i % 2 ? '#4e7f3a' : '#6a9a45'); R.bar([Math.cos(a) * 0.03, y - 0.05, Math.sin(a) * 0.03], tip, 0.014, f.map(v => v * 0.9)); blade(R, ...tip, a, h * 0.46 * k + 0.12, 0.2 * k + 0.06, 1.05 - 0.35 * (1 - k), 0.32, f, 6); });
}
export const potted = (R, r, h, draw) => { pot(R, r, h, TERRA); R.rod('plain', 0, 0, 0, r * 0.95, r * 1.12, 0.03, TERRA, 20); draw(h * 0.9); };
export const bigPalm = (R, h = 1.7, spread = 0.9, r = 0.24) => potted(R, r, r * 1.45, y => palm(R, y, h, spread, 14, PALM));

// Chair with a round seat and a round back of rattan on thin black legs; with arms in the dining room
export function rattanChair(R, arms = false) {
    const S = 0.46;
    for (const [m, g] of [['weave', new THREE.CylinderGeometry(0.235, 0.235, 0.035, 22).translate(0, S, 0.02)], ['weave', new THREE.CylinderGeometry(0.24, 0.24, 0.03, 22).rotateX(Math.PI / 2 - 0.2).translate(0, S + 0.33, -0.25)]]) R.add(m, g, RATTAN, 0.8);
    R.add('plain', new THREE.TorusGeometry(0.24, 0.018, 6, 24).rotateX(-0.2).translate(0, S + 0.33, -0.25), RATTAN.map(v => v * 0.8));
    for (const e of [-1, 1]) {
        R.bar([e * 0.17, S, 0.16], [e * 0.24, 0, 0.27], 0.011, BLACK); R.bar([e * 0.17, S, -0.12], [e * 0.23, 0, -0.27], 0.011, BLACK); R.bar([e * 0.17, S, -0.12], [e * 0.15, S + 0.2, -0.24], 0.011, BLACK);
        if (!arms) continue;
        const p = t => { const a = -0.35 + t * 1.9; return [e * (0.29 * Math.cos(a) * 0.55 + 0.14 + 0.05 * t), S + 0.2 + 0.02 * t, 0.2 - 0.46 * t]; };
        R.bar([e * 0.19, S - 0.02, 0.19], p(0), 0.011, BLACK); for (let i = 0; i < 5; i++) R.bar(p(i / 5), p((i + 1) / 5), i < 3 ? 0.019 : 0.012, i < 3 ? RATTAN : BLACK);
    }
}

// Round table under a white cloth in soft folds, laid for a meal
export function clothTable(R, r = 0.6, laid = 4) {
    const T = 0.74, fold = (a, v) => r + 0.02 + v * (0.05 + 0.045 * Math.sin(a * 9) + 0.02 * Math.sin(a * 14 + 1));
    R.add('cloth', new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.015, 36).translate(0, T, 0), WHITE, 0.6);
    R.patch('cloth', (u, v) => { const a = u * Math.PI * 2, k = fold(a, v); return [Math.cos(a) * k, T - v * (0.42 + 0.03 * Math.sin(a * 4)), Math.sin(a) * k]; }, 72, 3, WHITE, [0, 4, 9], 0.6);
    R.rod('plain', 0, 0, 0, 0.04, 0.04, 0.6, WHITE, 8); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; R.bar([0, 0.2, 0], [Math.cos(a) * 0.36, 0.02, Math.sin(a) * 0.36], 0.02, WHITE); }
    for (let i = 0; i < laid; i++) { const a = i * Math.PI * 2 / laid, c = Math.sin(a), s = Math.cos(a), g = rgb('#5fbfa8');
        R.rod('plain', c * r * 0.62, T + 0.008, s * r * 0.62, 0.1, 0.135, 0.016, rgb('#f7f4ec'), 20); R.rod('plain', c * r * 0.62, T + 0.024, s * r * 0.62, 0.07, 0.09, 0.006, rgb('#d8ddd2'), 16);
        const [x, z] = [c * r * 0.3 + s * 0.12, s * r * 0.3 - c * 0.12]; R.rod('plain', x, T + 0.008, z, 0.026, 0.034, 0.085, g, 10); R.rod('plain', x * 0.6, T + 0.008, z * 0.6, 0.03, 0.03, 0.004, rgb('#cfd8d4'), 10); R.rod('plain', x * 0.6, T + 0.01, z * 0.6, 0.004, 0.004, 0.09, rgb('#cfd8d4'), 5); R.lathe('glowglass', x * 0.6, T + 0.1, z * 0.6, [[0.006, 0], [0.036, 0.03], [0.04, 0.07], [0.03, 0.12]], [1, 1, 1], 12); }
}

// Wide armchair of grey cords on a grey frame, with pale cushions; two: a sofa for two
export function gardenChair(R, two = false) {
    const w = two ? 1.45 : 0.82, d = 0.8, c = ROPE, f = rgb('#8f877a');
    for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) for (const z of [-d / 2 + 0.08, d / 2 - 0.06]) R.box('plain', x, 0, z, 0.05, 0.6, 0.05, f);
    R.box('plain', 0, 0.2, 0, w - 0.04, 0.05, d - 0.08, f);
    const path = [[-w / 2, d / 2 - 0.05], [-w / 2, -d / 2 + 0.18], [-w / 2 + 0.12, -d / 2 + 0.03], [w / 2 - 0.12, -d / 2 + 0.03], [w / 2, -d / 2 + 0.18], [w / 2, d / 2 - 0.05]], len = [0];
    for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const at = (t, y, o = 0) => { const s = t * len.at(-1), i = Math.min(path.length - 2, len.findLastIndex(v => v <= s)), k = (s - len[i]) / (len[i + 1] - len[i]), x = path[i][0] + (path[i + 1][0] - path[i][0]) * k, z = path[i][1] + (path[i + 1][1] - path[i][1]) * k; return [x * (1 + o), y, z * (1 + o)]; }, high = t => 0.6 + 0.15 * Math.sin(Math.PI * t), n = two ? 58 : 42;
    for (let i = 0; i <= n; i++) R.bar(at(i / n, 0.23, -0.06), at(i / n, high(i / n)), 0.008, c.map(v => v * (0.85 + 0.2 * (i % 3) / 2)), 'plain', 4);
    for (let i = 0; i < 12; i++) R.bar(at(i / 12, high(i / 12)), at((i + 1) / 12, high((i + 1) / 12)), 0.02, f, 'plain', 5);
    const seats = two ? 2 : 1; for (let i = 0; i < seats; i++) { const x = (i - (seats - 1) / 2) * (w - 0.14) / seats; rounded(R, 'cloth', x, 0.25, 0.04, (w - 0.14) / seats, 0.17, d - 0.14, LINEN, 0.05); rounded(R, 'cloth', x, 0.42, -d / 2 + 0.17, (w - 0.18) / seats, 0.36, 0.16, LINEN, 0.05); cushion(R, x + 0.06, 0.43, -0.12, 0.42, rgb('#f7f2e6'), -0.4, 0.2 - i * 0.4); }
}

// Square umbrella of cream cloth, eight ribs, on a white foot
export function umbrella(R, w = 3, top = 2.75) {
    const n = 8, col = rgb('#f0e6c8'), rim = i => { const a = i * Math.PI / 4 + Math.PI / 4, k = i % 2 ? 1 : Math.SQRT2; return [Math.cos(a) * w / 2 * k, top - 0.55 - (i % 2 ? 0 : 0.05), Math.sin(a) * w / 2 * k]; };
    R.box('plain', 0, 0, 0, 0.62, 0.09, 0.62, WHITE); R.rod('plain', 0, 0.05, 0, 0.03, 0.03, top - 0.08, rgb('#9a968c'), 10); R.rod('plain', 0, 0.08, 0, 0.045, 0.045, 0.4, WHITE, 10);
    for (let i = 0; i < n; i++) {
        const a = rim(i), b = rim(i + 1), q = (u, v) => [(a[0] * (1 - v) + b[0] * v) * u, top + ((a[1] * (1 - v) + b[1] * v) - top) * u - 0.05 * Math.sin(Math.PI * v) * u, (a[2] * (1 - v) + b[2] * v) * u];
        R.patch('cloth', (u, v) => q(0.12 + 0.88 * u, v), 3, 3, i % 2 ? col : col.map(v => v * 0.96), [0, 50, 0], 0.8);
        R.bar([0, top - 0.06, 0], a.map((v, k) => k === 1 ? v - 0.02 : v * 0.99), 0.012, rgb('#8c8574'), 'plain', 4); R.bar([0, top - 0.75, 0], [a[0] * 0.5, (top + a[1]) / 2 - 0.05, a[2] * 0.5], 0.009, rgb('#8c8574'), 'plain', 4);
    }
    R.patch('cloth', (u, v) => { const t = v * Math.PI * 2, k = 0.34 * u; return [Math.cos(t) * k, top + 0.06 - 0.1 * u, Math.sin(t) * k]; }, 2, 12, col, [0, 50, 0], 0.8);
}

// Small table on one foot: marble or old boards on red or black iron
export function bistro(R, r = 0.34, { top = MARBLE, iron = BLACK, square = 0, h = 0.72 } = {}) {
    if (square) R.box('wood', 0, h, 0, square, 0.045, 0.68, top, 0, 1); else R.rod('plain', 0, h, 0, r, r, 0.03, top, 26);
    R.lathe('plain', 0, 0, 0, [[0.09, 0.06], [0.05, 0.1], [0.035, 0.2], [0.05, 0.3], [0.03, 0.42], [0.045, 0.6], [0.09, h]], iron, 10);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78, c = Math.cos(a), s = Math.sin(a), p = [[0.03, 0.3], [0.12, 0.24], [0.13, 0.12], [0.22, 0.05], [0.28, 0]]; for (let k = 0; k < 4; k++) R.bar([c * p[k][0], p[k][1], s * p[k][0]], [c * p[k + 1][0], p[k + 1][1], s * p[k + 1][0]], 0.014, iron, 'plain', 5); }
}
// Small lamp with a pleated shade
export function tableLamp(R, y = 0, h = 0.34, k = 1) { R.rod('plain', 0, y, 0, 0.05 * k, 0.04 * k, 0.015, BLACK, 12); R.rod('plain', 0, y, 0, 0.011 * k, 0.011 * k, h * 0.62, OAK, 8); R.rod('glowplain', 0, y + h * 0.58, 0, 0.105 * k, 0.065 * k, h * 0.42, [1, 0.8, 0.46], 20); }

// Chair of bent wood with woven cords under the arches
export function cafeChair(R) {
    const w = rgb('#8b5d36'), g = rgb('#7f8b5a');
    for (const e of [-1, 1]) { R.bar([e * 0.21, 0, 0.21], [e * 0.2, 0.62, 0.2], 0.016, w); R.bar([e * 0.21, 0, -0.24], [e * 0.2, 0.84, -0.23], 0.016, w); R.bar([e * 0.2, 0.64, 0.2], [e * 0.2, 0.66, -0.22], 0.018, w); }
    R.box('weave', 0, 0.44, 0, 0.44, 0.035, 0.44, g, 0, 1); for (let i = 0; i < 9; i++) R.bar([-0.18 + i * 0.045, 0.48, -0.22], [-0.18 + i * 0.045, 0.82, -0.23], 0.007, g, 'plain', 4); R.bar([-0.2, 0.84, -0.23], [0.2, 0.84, -0.23], 0.018, w); R.bar([-0.2, 0.2, 0.2], [0.2, 0.2, 0.2], 0.01, w);
}

// Lamp of woven sticks that stands on the floor
export function basket(R, r = 0.16, h = 0.5) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, p = t => { const k = r * (0.75 + 0.45 * Math.sin(Math.PI * (0.15 + 0.72 * t))) * (t > 0.8 ? 1 - (t - 0.8) * 1.6 : 1); return [Math.cos(a) * k, t * h, Math.sin(a) * k]; }; for (let k = 0; k < 5; k++) R.bar(p(k / 5), p((k + 1) / 5), 0.006, rgb('#a86f35'), 'plain', 4); } for (const [y, k] of [[0.01, 0.95], [0.36, 1.18], [0.7, 1.05]]) R.add('plain', new THREE.TorusGeometry(r * k, 0.007, 4, 20).rotateX(Math.PI / 2).translate(0, y * h, 0), rgb('#a86f35')); R.add('glowplain', new THREE.SphereGeometry(r * 0.42, 12, 10).translate(0, h * 0.36, 0), [1, 0.72, 0.32]); }

// White sofa with loose cushions
export function sofa(R, w = 2.5) {
    const c = rgb('#f1ebdf'), d = 1.0;
    rounded(R, 'cloth', 0, 0.06, 0, w, 0.34, d, c, 0.06); rounded(R, 'cloth', 0, 0.3, -d / 2 + 0.13, w, 0.46, 0.26, c, 0.08);
    for (const e of [-1, 1]) { rounded(R, 'cloth', e * (w / 2 - 0.11), 0.2, 0.02, 0.23, 0.44, d - 0.02, c, 0.08); rounded(R, 'cloth', e * (w / 4 - 0.05), 0.36, 0.08, w / 2 - 0.14, 0.16, d - 0.26, c.map(v => v * 1.03), 0.05); cushion(R, e * (w / 2 - 0.42), 0.5, -0.12, 0.55, c, -0.3, -e * 0.3); cushion(R, e * 0.36, 0.5, -0.18, 0.42, c.map(v => v * 0.97), -0.4, 0); }
}
// The bench with a loose cover beside the desk
export function bench(R, w = 1.9) { rounded(R, 'cloth', 0, 0, 0, w, 0.44, 0.72, rgb('#b5ab98'), 0.03); cushion(R, -w / 2 + 0.3, 0.44, -0.1, 0.44, rgb('#d8cfbf'), -0.35, 0.2); cushion(R, w / 2 - 0.4, 0.44, -0.12, 0.42, rgb('#e2dacb'), -0.35, -0.15); cushion(R, w / 2 - 0.75, 0.44, -0.1, 0.42, rgb('#5a4b3d'), -0.35, 0.1); }

// Desk of thick boards on crossed legs, with its lamp and screen
export function desk(R) {
    const c = rgb('#b98552'); R.box('wood', 0, 0.71, 0, 1.75, 0.06, 0.78, c, 0, 1);
    for (const e of [-0.62, 0.62]) { for (const f of [-1, 1]) R.bar([e, 0, f * 0.34], [e, 0.71, f * 0.08], 0.05, c, 'wood', 4); R.box('wood', e, 0.3, 0, 0.07, 0.07, 0.42, c); }
    R.bar([-0.62, 0.33, 0], [0.62, 0.33, 0], 0.035, c, 'wood', 4);
    R.put(0.55, 0.77, 0.12, 0.2, () => { R.box('plain', 0, 0.16, 0, 0.56, 0.34, 0.03, BLACK); R.box('plain', 0, 0, 0, 0.05, 0.2, 0.03, BLACK); R.box('plain', 0, 0, 0, 0.22, 0.012, 0.18, BLACK); });
    R.put(-0.2, 0.77, 0.05, 0, () => { R.rod('wood', 0, 0, 0, 0.09, 0.08, 0.03, OAK, 14); R.rod('wood', 0, 0, 0, 0.025, 0.025, 0.34, OAK, 10); R.rod('glowplain', 0, 0.34, 0, 0.18, 0.12, 0.22, [1, 0.76, 0.4], 22); });
    R.put(-0.72, 0.77, -0.1, 0, () => { R.rod('plain', 0, 0, 0, 0.05, 0.06, 0.12, rgb('#d9d2c2'), 12); bush(R, 0, 0.22, 0, 0.14, rgb('#4e7d3c'), 34, 0.06); });
}

// Table of an old sewing machine: iron with a wheel, a wooden box on it
export function sewing(R) {
    const i = BLACK; R.box('wood', 0, 0.72, 0, 0.88, 0.04, 0.42, rgb('#7a4a2c'), 0, 1); R.box('wood', 0, 0.76, 0, 0.5, 0.2, 0.24, rgb('#7d4527'), 0, 1); R.add('wood', new THREE.CylinderGeometry(0.12, 0.12, 0.5, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0.95, 0), rgb('#7d4527'));
    for (const e of [-0.32, 0.32]) { for (const f of [-1, 1]) { R.bar([e, 0, f * 0.2], [e, 0.36, f * 0.07], 0.012, i); R.bar([e, 0.36, f * 0.07], [e, 0.72, f * 0.18], 0.012, i); } R.add('plain', new THREE.TorusGeometry(0.075, 0.01, 5, 16).rotateY(Math.PI / 2).translate(e, 0.36, 0), i); R.bar([e, 0.06, -0.19], [e, 0.06, 0.19], 0.012, i); }
    for (const f of [-0.1, 0.1]) R.bar([-0.32, 0.36, f * 0.5], [0.32, 0.5, f * 0.5], 0.01, i); R.box('plain', -0.03, 0.09, 0, 0.36, 0.015, 0.24, i);
    R.add('plain', new THREE.TorusGeometry(0.17, 0.014, 6, 24).rotateY(Math.PI / 2).translate(0.26, 0.38, 0.02), i); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; R.bar([0.26, 0.38, 0.02], [0.26, 0.38 + Math.sin(a) * 0.17, 0.02 + Math.cos(a) * 0.17], 0.007, i); }
}

// Ring of pale green strips of thick glass, hung from the beams
export function chandelier(R, top) {
    R.rod('plain', 0, 0.3, 0, 0.012, 0.012, top - 0.3, rgb('#b39a5e'), 6); for (const [r, y, n, h] of [[0.4, 0, 34, 0.28], [0.31, -0.09, 28, 0.26]]) { R.add('plain', new THREE.TorusGeometry(r, 0.009, 5, 30).rotateX(Math.PI / 2).translate(0, y + h, 0), rgb('#b39a5e')); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), col = i % 2 ? [0.42, 0.78, 0.62] : [0.62, 0.92, 0.78]; R.put(c * r, y, s * r, -a, () => { R.box('glowplain', 0.02, 0, 0, 0.022, h, 0.045, col.map(v => v * 0.75)); R.box('plain', 0.045, 0.02, 0, 0.012, h * 0.9, 0.036, [0.7, 1, 0.86]); }); } }
    for (const [x, z] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) R.add('glowplain', new THREE.SphereGeometry(0.035, 10, 8).translate(x, 0.2, z), [1, 0.94, 0.8]);
}

// Half round plaster lamp that lights the wall above and below; x, y in the plane of the wall
export function wallLamp(R, x, y, k = 1) { R.add('wall', new THREE.CylinderGeometry(0.09, 0.09, 0.19, 14, 1, true, -Math.PI / 2, Math.PI).translate(x, y, 0.005), WHITE); for (const e of [-1, 1]) { R.add('glowplain', new THREE.CircleGeometry(0.085, 14, 0, Math.PI).rotateX(e * Math.PI / 2).translate(x, y + e * 0.09, 0.006), [1, 0.86, 0.6]); R.shine(x, y + e * 0.27, 0.1, 0.3 * k, 0.42 * k, [2.6, 2.0, 1.15]); } }

// Black stove on short legs with its pipe up to `top`
export function stove(R, top, w = 0.62, h = 0.78) { R.box('plain', 0, 0.12, 0, w, h - 0.12, 0.42, BLACK); R.box('plain', 0, h, 0, w + 0.06, 0.03, 0.48, BLACK.map(v => v * 1.6)); R.box('glowplain', 0, 0.3, 0.212, w - 0.18, 0.3, 0.005, [0.03, 0.02, 0.015]); for (const e of [-1, 1]) { R.box('plain', e * (w / 2 - 0.05), 0, 0.15, 0.05, 0.14, 0.05, BLACK); R.box('plain', e * (w / 2 - 0.07), 0.28, 0.213, 0.03, 0.34, 0.012, IRON); } R.rod('plain', 0, h, -0.02, 0.075, 0.075, top - h, BLACK, 14); }

// Tall lamp of cloth in two rings that hangs from the ceiling
export function drum(R, r, h, top) { R.rod('plain', 0, h, 0, 0.012, 0.012, top - h, rgb('#c9a24a'), 6); R.rod('plain', 0, top - 0.05, 0, 0.05, 0.07, 0.05, rgb('#c9a24a'), 14); for (const [q, y, k, c] of [[r, 0.16, h - 0.16, [0.98, 0.93, 0.82]], [r * 0.82, 0, 0.2, [1, 0.9, 0.7]]]) { R.add('cloth', new THREE.CylinderGeometry(q, q, k, 30, 2, true).translate(0, y + k / 2, 0), c, 0.6); for (const e of [0, k]) R.add('plain', new THREE.TorusGeometry(q, 0.008, 4, 30).rotateX(Math.PI / 2).translate(0, y + e, 0), rgb('#8f8266')); } R.add('glowplain', new THREE.CircleGeometry(r * 0.8, 24).rotateX(Math.PI / 2).translate(0, 0.05, 0), [1, 0.92, 0.72]); }

// Lion of stone that sits, or lies with its head up
export function lion(R, lying = false, col = rgb('#c9b48e')) {
    const m = 'plain', ball = (x, y, z, r, a = 1, b = 1, c = 1) => R.add(m, new THREE.SphereGeometry(r, 12, 9).scale(a, b, c).translate(x, y, z), col, 1);
    R.box(m, 0, 0, 0, 0.32, 0.05, 0.62, col);
    if (lying) { ball(0, 0.2, -0.05, 0.15, 0.95, 0.95, 1.7); ball(0, 0.33, 0.19, 0.145, 1, 1.05, 0.9); } else { ball(0, 0.18, -0.13, 0.15, 1.05, 0.95, 1.1); ball(0, 0.28, 0.0, 0.14, 0.95, 1.5, 0.95); ball(0, 0.47, 0.1, 0.15, 1, 1.05, 0.9); }
    const [y, z] = lying ? [0.35, 0.3] : [0.5, 0.21]; ball(0, y, z, 0.085, 1, 1, 0.95); ball(0, y - 0.035, z + 0.075, 0.048, 1.1, 0.8, 1);
    for (let i = 0; i < 16; i++) { const a = i * 0.39, q = 0.125; ball(Math.cos(a) * q, y + Math.sin(a) * q, z - 0.05, 0.04); }
    for (const e of [-1, 1]) { R.rod(m, e * 0.09, 0.04, lying ? 0.26 : 0.15, 0.05, 0.045, lying ? 0.1 : 0.3, col, 8); ball(e * 0.09, 0.07, lying ? 0.3 : 0.21, 0.05, 1, 0.7, 1.5); ball(e * 0.05, y + 0.08, z, 0.025); }
}

// Old wooden cabinet with drawers and a glass front above them
export function cabinet(R) { const c = rgb('#7d3f22'), w = 1.45, k = c.map(v => v * 1.15); for (const e of [-1, 1]) R.box('wood', e * (w / 2 - 0.06), 0, 0, 0.09, 0.16, 0.5, c); R.box('wood', 0, 0.14, 0, w, 0.46, 0.56, c, 0, 1); R.box('wood', 0, 0.6, -0.04, w - 0.06, 0.98, 0.46, c, 0, 1); R.box('wood', 0, 1.58, -0.04, w, 0.05, 0.52, k); for (let i = 0; i < 3; i++) R.box('wood', (i - 1) * 0.45, 0.2, 0.285, 0.41, 0.34, 0.02, k, 0, 1); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { R.box('wood', (i - 1.5) * 0.33, 0.68 + j * 0.25, 0.195, 0.3, 0.21, 0.02, k, 0, 1); R.box('plain', (i - 1.5) * 0.33, 0.77 + j * 0.25, 0.21, 0.07, 0.02, 0.02, rgb('#cfb98a')); } R.box('glowplain', 0, 1.22, 0.192, w - 0.2, 0.28, 0.01, [0.1, 0.13, 0.15]); for (let i = 0; i < 6; i++) R.box('plain', -0.5 + i * 0.2, 1.24, 0.199, 0.09, 0.2, 0.004, [rgb('#5c96a8'), rgb('#cfd6cc'), rgb('#3f6f86')][i % 3]); }

// Oval table of old wood on turned legs, with a runner, a tray and a teapot
export function teaTable(R) { const c = rgb('#a96a3a'); R.add('wood', new THREE.CylinderGeometry(0.5, 0.5, 0.035, 34).scale(1.75, 1, 1).translate(0, 0.74, 0), c, 0.6); R.box('wood', 0, 0.62, 0, 1.0, 0.11, 0.62, c.map(v => v * 0.9), 0, 1); for (const x of [-0.48, 0.48]) for (const z of [-0.28, 0.28]) R.lathe('wood', x, 0, z, [[0.02, 0], [0.035, 0.05], [0.024, 0.1], [0.036, 0.3], [0.045, 0.44], [0.028, 0.48], [0.045, 0.52], [0.045, 0.72]], c, 10); R.box('cloth', 0.34, 0.76, 0, 0.42, 0.006, 1.06, WHITE); for (const e of [-1, 1]) R.box('cloth', 0.34, 0.6, e * 0.53, 0.42, 0.16, 0.006, WHITE); R.box('wood', -0.2, 0.76, 0, 0.56, 0.05, 0.34, rgb('#c89d62'), 0.1, 1); R.put(-0.12, 0.81, 0, 0, () => { R.ball(0, 0.07, 0, 0.075, rgb('#2f4a5a'), 1, 0.85, 1); R.add('plain', new THREE.TorusGeometry(0.075, 0.008, 5, 14, Math.PI).translate(0, 0.1, 0), BLACK); }); for (const x of [-0.38, -0.29]) R.rod('plain', x, 0.81, 0.05, 0.025, 0.035, 0.05, WHITE, 12); }

// Mat, round cushion and rolled towel for yoga
export function yogaMat(R, i = 0) { R.box('weave', 0, 0, 0, 0.62, 0.012, 1.8, rgb('#b88a5c'), 0, 1); rounded(R, 'cloth', 0, 0.012, -0.55, 0.42, 0.14, 0.4, [rgb('#46606c'), LINEN, rgb('#6d655c')][i % 3], 0.07); R.add('cloth', new THREE.CylinderGeometry(0.075, 0.075, 0.44, 12).rotateZ(Math.PI / 2).rotateY(0.2).translate(0.05, 0.09, -0.16), [rgb('#d9b2a4'), WHITE][i % 2], 0.5); if (i % 2 === 0) { R.rod('plain', 0.45, 0, -0.6, 0.05, 0.05, 0.16, rgb('#efe6cf'), 12); R.rod('glowglass', 0.45, 0, -0.6, 0.075, 0.075, 0.24, [1, 1, 1], 12); } }

export { blade, rounded };
