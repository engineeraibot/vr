// The things in the rooms, each standing at the origin and facing z, after the films. Place them with Rooms.put().
import * as THREE from 'three';
import { rgb } from '../../vrpetra/src/build.js';
import { BLACK, GREEN, IRON, OAK, RED, SAGE, STEEL, WALNUT, WHITE } from './finishes.js';

const LEATHER = rgb('#4a2f27'), MARBLE = rgb('#dcd5c8'), CLAY = rgb('#8c6f57'), PURPLE = rgb('#7a2f56'), PINE = rgb('#d9a866');
const each = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * Math.PI * 2); };
const rounded = (R, m, x, y, z, w, h, d, col, r = 0.05, k = 1) => {           // a cushion
    const g = new THREE.BoxGeometry(w, h, d, 3, 2, 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) / (w / 2), b = p.getZ(i) / (d / 2), e = p.getY(i) / (h / 2), out = Math.max(Math.abs(a), Math.abs(b)); p.setXYZ(i, p.getX(i) * (1 - (Math.abs(e) > 0.9 ? r / w : 0)), p.getY(i) * (out > 0.9 ? 1 - r / h : 1.04), p.getZ(i) * (1 - (Math.abs(e) > 0.9 ? r / d : 0))); }
    g.computeVertexNormals();
    R.add(m, g.translate(x, y + h / 2, z), col, k);
};
export const cushion = (R, x, y, z, s, col, tilt = -0.35, turn = 0, m = 'cloth') => { const g = new THREE.SphereGeometry(0.5, 10, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = v => Math.sign(v) * Math.min(0.5, Math.abs(v) * 1.35); p.setXY(i, f(p.getX(i)), f(p.getY(i))); } R.add(m, g.scale(s, s, s * 0.3).rotateX(tilt).rotateY(turn).translate(x, y + s * 0.46, z), col, 0.6); };

// A leaf that hangs over: from the foot in the direction a, rising and falling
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

export function demijohn(R, r = 0.22, plume = true) {
    const g = rgb('#5f9a70');
    R.lathe('plain', 0, 0, 0, [[0, 0], [r * 0.7, 0.01], [r, r * 0.8], [r * 0.95, r * 1.25], [r * 0.45, r * 2], [r * 0.17, r * 2.3], [r * 0.17, r * 2.9], [r * 0.22, r * 2.95]], g, 18);
    if (!plume) return;
    branches(R, r * 2.8, 0.42, rgb('#7a5230'), 7, [rgb('#a5562c'), rgb('#c98a4a'), rgb('#8a3f2a')], 0.24);
    for (let i = 0; i < 9; i++) blade(R, 0, r * 2.8, 0, i * 0.7, 0.62, 0.11, 1.35, 0.15, rgb('#cf9f66'));
}

export function chesterfield(R, w, seats) {
    const d = 0.92, t = 0.2, S = 0.42;
    R.box('plain', 0, 0.1, 0, w, 0.24, d, LEATHER);
    for (const e of [-1, 1]) {                                       // rolled arms and back, all at one height
        R.box('plain', e * (w / 2 - t / 2), 0.1, 0, t, 0.52, d, LEATHER);
        R.add('plain', new THREE.CylinderGeometry(0.13, 0.13, d + 0.02, 12).rotateX(Math.PI / 2).translate(e * (w / 2 - 0.08), 0.63, 0), LEATHER.map(v => v * 1.15));
        for (const z of [-0.38, 0.38]) R.rod('plain', e * (w / 2 - 0.1), 0, z, 0.03, 0.045, 0.1, BLACK, 8);
    }
    R.box('plain', 0, 0.1, -d / 2 + t / 2, w - 0.1, 0.52, t, LEATHER);
    R.add('plain', new THREE.CylinderGeometry(0.13, 0.13, w - 0.1, 12).rotateZ(Math.PI / 2).translate(0, 0.63, -d / 2 + 0.08), LEATHER.map(v => v * 1.15));
    const inner = w - 2 * t;
    for (let i = 0; i < seats; i++) rounded(R, 'plain', -inner / 2 + inner * (i + 0.5) / seats, 0.32, 0.09, inner / seats - 0.01, S - 0.3, d - 0.24, LEATHER.map(v => v * 1.1), 0.03);
    for (let j = 0; j < 2; j++) for (let i = 0; i < seats * 5; i++) R.ball(-inner / 2 + inner * (i + 0.5 + (j % 2) / 2 - 0.25) / (seats * 5), 0.46 + j * 0.1, -d / 2 + t + 0.004, 0.013, LEATHER.map(v => v * 0.5));
}

export function woodTable(R, w, d, h, legs = BLACK, top = rgb('#8a5a3a'), thick = 0.05) {
    R.box('wood', 0, h - thick, 0, w, thick, d, top, 0, 1);
    for (const e of [-1, 1]) { for (const f of [-1, 1]) R.box('plain', e * (w / 2 - 0.12), 0, f * (d / 2 - 0.05), 0.05, h - thick, 0.05, legs); for (const y of [0, h - thick - 0.05]) R.box('plain', e * (w / 2 - 0.12), y, 0, 0.05, 0.05, d - 0.1, legs); }
}

export function candles(R) { R.box('wood', 0, 0, 0, 0.5, 0.03, 0.22, WALNUT, 0, 1); for (const [x, h] of [[-0.16, 0.1], [-0.05, 0.16], [0.08, 0.12]]) { R.rod('plain', x, 0.03, 0, 0.035, 0.035, h, rgb('#e6dac2'), 10); } R.put(0.18, 0.03, 0, 0, () => bush(R, 0, 0.08, 0, 0.09, rgb('#7d6a4a'), 26, 0.05)); }

// The old wood of the doors to the rooms: three panels, frame, handle with a card reader
export function door(R, x, y, w, h, { kind = 'red', number, frame = true, z = 0.02, hand = 1, side = 1, lock = true } = {}) {
    const red = kind === 'red', m = red ? 'wood' : kind === 'pine' ? 'pine' : 'plain', c = red ? rgb('#5e3024') : kind === 'pine' ? [1, 1, 1] : SAGE, dark = c.map(v => v * 0.62), f = red ? rgb('#6e3d2a') : c;
    R.box(m, x, y, z - 0.02, w, h, 0.04, c, 0, 1.6);
    if (red) for (const [a, b] of [[0.04, 0.36], [0.41, 0.09], [0.55, 0.4]]) { R.box('plain', x, y + a * h, z + 0.001, w * 0.74, b * h, 0.012, dark); R.box(m, x, y + a * h + 0.025, z + 0.006, w * 0.74 - 0.05, b * h - 0.05, 0.018, c.map(v => v * 1.08), 0, 1.6); }
    if (frame) { const b = 0.09, t = 0.06; for (const e of [-1, 1]) R.box(m, x + e * (w / 2 + b / 2), y, 0.02, b, h + b, t, f, 0, 1.6); R.box(m, x, y + h, 0.02, w, b, t, f, 0, 1.6); }
    const hx = x + hand * (w / 2 - 0.09);
    if (kind !== 'plain') { R.box('plain', hx, y + 0.92, z + 0.012, 0.05, 0.27, 0.02, STEEL); if (lock) R.box('plain', hx, y + 1.1, z + 0.024, 0.04, 0.09, 0.012, BLACK); }
    R.box('plain', hx - hand * 0.05, y + 1, z + 0.05, 0.13, 0.02, 0.02, STEEL);
    if (number) R.number(number, x + side * (w / 2 + 0.15), y + 1.56);
}

export function extinguisher(R, x, y, z = 0.09, sign = 0.75) {
    R.rod('plain', x, y, z, 0.075, 0.075, 0.42, RED, 14); R.add('plain', new THREE.SphereGeometry(0.075, 12, 6, 0, 6.3, 0, 1.57).scale(1, 0.8, 1).translate(x, y + 0.42, z), RED);
    R.rod('plain', x, y - 0.01, z, 0.077, 0.077, 0.035, BLACK, 14); R.rod('plain', x, y + 0.46, z, 0.02, 0.02, 0.05, BLACK, 8); R.box('plain', x + 0.03, y + 0.51, z, 0.12, 0.018, 0.02, BLACK);
    R.bar([x - 0.02, y + 0.49, z], [x - 0.1, y + 0.4, z], 0.01, BLACK); R.bar([x - 0.1, y + 0.4, z], [x - 0.1, y + 0.12, z], 0.012, BLACK);
    R.box('plain', x, y + 0.13, z + 0.074, 0.08, 0.17, 0.006, WHITE);
    if (sign) R.sign('exit', x, y + sign, 0.012, 0.2, 0.2);
}

// Carved chair of pale wood with a leather seat
export function spanish(R) {
    const w = rgb('#b98548');
    for (const e of [-0.2, 0.2]) { R.box('wood', e, 0, 0.2, 0.05, 0.45, 0.05, w); R.box('wood', e, 0, -0.2, 0.05, 0.98, 0.05, w); R.ball(e, 1, -0.2, 0.035, w); for (const y of [0.12, 0.3]) R.box('wood', e, y, 0, 0.03, 0.035, 0.36, w); }
    R.box('plain', 0, 0.42, 0, 0.45, 0.05, 0.45, rgb('#6b4a35'));
    R.box('wood', 0, 0.13, 0.2, 0.36, 0.05, 0.03, w); R.box('wood', 0, 0.84, -0.2, 0.36, 0.1, 0.035, w); R.box('wood', 0, 0.55, -0.2, 0.36, 0.05, 0.035, w);
    for (const x of [-0.11, 0, 0.11]) R.lathe('plain', x, 0.6, -0.2, [[0.012, 0], [0.022, 0.05], [0.012, 0.1], [0.022, 0.15], [0.012, 0.24]], w, 7);
}

// Low armchair of the lounge: pale cords on light wood
export function cordChair(R, pillow = rgb('#26302f')) {
    const w = rgb('#d9b27c');
    for (const e of [-1, 1]) {
        R.bar([e * 0.33, 0, 0.36], [e * 0.33, 0.52, 0.27], 0.024, w); R.bar([e * 0.33, 0, -0.4], [e * 0.33, 0.55, -0.22], 0.024, w);
        R.box('plain', e * 0.35, 0.52, 0.03, 0.09, 0.03, 0.66, w); R.bar([e * 0.29, 0.37, 0.34], [e * 0.29, 0.27, -0.3], 0.022, w);
    }
    R.bar([-0.3, 0.37, 0.34], [0.3, 0.37, 0.34], 0.022, w); R.bar([-0.3, 0.84, -0.5], [0.3, 0.84, -0.5], 0.022, w);
    R.add('weave', new THREE.BoxGeometry(0.56, 0.03, 0.68).rotateX(-0.15).translate(0, 0.34, 0.02), [1, 1, 1], 1.4);
    R.add('weave', new THREE.BoxGeometry(0.56, 0.6, 0.03).rotateX(-0.36).translate(0, 0.57, -0.4), [1, 1, 1], 1.4);
    if (pillow) cushion(R, 0, 0.36, -0.2, 0.4, pillow, -0.4, 0.15);
}

// Upholstered armchair of the gallery
export function greyChair(R) {
    const c = rgb('#c3bfb8');
    for (const [x, z] of [[-0.25, -0.24], [0.25, -0.24], [-0.25, 0.24], [0.25, 0.24]]) R.bar([x * 1.15, 0, z * 1.15], [x, 0.24, z], 0.018, OAK);
    rounded(R, 'cloth', 0, 0.22, 0.03, 0.62, 0.22, 0.62, c, 0.06);
    const back = new THREE.CylinderGeometry(0.42, 0.34, 0.56, 18, 3, true, Math.PI * 0.42, Math.PI * 1.16), inner = back.clone().scale(0.86, 1, 0.86), p = [back, inner];
    for (const g of p) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) > 0.2) q.setY(i, 0.28 - 0.3 * Math.max(0, (q.getZ(i) + 0.42) / 0.62)); g.rotateY(0).translate(0, 0.52, 0); }
    inner.index.array.reverse(); for (const g of p) { g.computeVertexNormals(); R.add('cloth', g, c, 0.5); }
    cushion(R, 0, 0.42, -0.12, 0.44, WHITE, -0.3);
}

export function roundTable(R, r, h, legs = BLACK, top = rgb('#9a6a42')) { R.rod('wood', 0, h - 0.04, 0, r, r, 0.04, top, 24); R.rod('plain', 0, h - 0.055, 0, r + 0.006, r + 0.006, 0.03, legs, 24); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; R.bar([Math.cos(a) * r * 0.92, 0, Math.sin(a) * r * 0.92], [Math.cos(a) * r * 0.92, h - 0.05, Math.sin(a) * r * 0.92], 0.012, legs); } R.add('plain', new THREE.TorusGeometry(r * 0.92, 0.012, 5, 24).rotateX(Math.PI / 2).translate(0, 0.012, 0), legs); }

export function flowers(R, h, col) { R.lathe('plain', 0, 0, 0, [[0, 0], [0.05, 0], [0.045, h * 0.5], [0.06, h]], rgb('#9fb2ae'), 12); branches(R, h, 0.22, GREEN, 9, [col, rgb('#6d8a4c'), col.map(v => v * 0.8)], 0.16); R.put(0, h + 0.06, 0, 0, () => bush(R, 0, 0, 0, 0.12, rgb('#5f7d48'), 30, 0.06)); }

export function stool(R) {
    const c = rgb('#33383d');
    for (const a of [-1, 1]) for (const b of [-1, 1]) R.bar([a * 0.21, 0, b * 0.21], [a * 0.14, 0.72, b * 0.14], 0.02, c, 'plain', 5);
    for (const y of [0.22, 0.42]) { const s = 0.21 - y * 0.097; for (const e of [-1, 1]) { R.bar([-s, y, e * s], [s, y, e * s], 0.012, c); R.bar([e * s, y, -s], [e * s, y, s], 0.012, c); } }
    R.box('wood', 0, 0.72, 0, 0.32, 0.035, 0.32, rgb('#7a5238'));
    for (const e of [-0.14, 0.14]) R.bar([e, 0.74, -0.14], [e * 1.05, 0.98, -0.17], 0.012, c);
    R.bar([-0.147, 0.98, -0.17], [0.147, 0.98, -0.17], 0.012, c); R.box('plain', 0, 0.74, -0.155, 0.1, 0.24, 0.008, c);
}

// Glazed cupboard for the glasses, and a low one of the same wood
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

export function sideboard(R, w, h, d) {
    const c = rgb('#7a4d2f');
    R.box('wood', 0, 0.04, 0, w, h - 0.04, d, c); R.box('wood', 0, h, 0, w + 0.06, 0.035, d + 0.04, c.map(v => v * 1.15));
    R.box('wood', 0, h - 0.17, d / 2 + 0.006, w - 0.08, 0.13, 0.015, c.map(v => v * 1.2)); for (const e of [-1, 1]) R.box('wood', e * w / 4, 0.1, d / 2 + 0.006, w / 2 - 0.07, h - 0.32, 0.015, c.map(v => v * 1.2));
    for (const e of [-0.025, 0.025]) R.box('plain', e, h * 0.45, d / 2 + 0.03, 0.012, 0.14, 0.015, BLACK); R.box('plain', 0, h - 0.11, d / 2 + 0.03, 0.14, 0.012, 0.015, BLACK);
    R.box('plain', w * 0.18, h + 0.035, 0, 0.12, 0.2, 0.28, BLACK); R.box('plain', w * 0.18, h + 0.18, 0.1, 0.1, 0.07, 0.16, rgb('#e8e2d6')); R.box('wood', w * 0.18 + 0.2, h + 0.035, 0.02, 0.24, 0.05, 0.2, WALNUT);
    R.rod('plain', -w * 0.25, h + 0.035, 0, 0.13, 0.16, 0.025, rgb('#a9845c'), 16);
}

// Black lamp that lights the wall above and below it
export function upDown(R, x, y) { R.box('plain', x, y, 0.06, 0.1, 0.11, 0.1, BLACK); R.box('glowplain', x, y + 0.111, 0.06, 0.07, 0.002, 0.07, [1, 0.85, 0.55]); R.box('glowplain', x, y - 0.002, 0.06, 0.07, 0.002, 0.07, [1, 0.85, 0.55]); for (const e of [-1, 1]) R.plate('glowbeam', [[x - 0.03, y + 0.055 + e * 0.06], [x + 0.03, y + 0.055 + e * 0.06], [x + 0.42, y + 0.055 + e * 0.7], [x - 0.42, y + 0.055 + e * 0.7]].slice()[e > 0 ? 'slice' : 'reverse'](), 0.006, [1, 0.82, 0.5]); }

// Curtain of folds between two points at the top, reaching down to the floor
export function curtain(R, x0, x1, y0, y1, z, col = [1, 1, 1], folds = 0) { const n = folds || Math.max(3, Math.round((x1 - x0) / 0.09)); R.patch('cloth', (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z + Math.sin(u * n * Math.PI * 2) * 0.035 * (1.15 - 0.4 * v)], n * 6, 4, col, [(x0 + x1) / 2, (y0 + y1) / 2, z + 9], 0.8); }

export function suitcase(R) { const c = rgb('#8a4526'); R.box('plain', 0, 0, 0, 0.68, 0.2, 0.42, c); for (const x of [-0.2, 0.2]) R.box('plain', x, 0, 0.003, 0.05, 0.203, 0.425, c.map(v => v * 0.6)); for (const x of [-0.32, 0.32]) for (const z of [-0.19, 0.19]) R.box('plain', x, 0, z, 0.06, 0.206, 0.06, c.map(v => v * 0.75)); R.box('plain', 0, 0.09, 0.22, 0.14, 0.03, 0.03, WALNUT); }

export { MARBLE, CLAY, PURPLE, PINE, blade, rounded };
