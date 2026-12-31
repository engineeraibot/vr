// Flights of steps, their railings and the arches of the hall
import * as THREE from 'three';
import { rgb } from '../../vrpetra/src/build.js';
import { IRON, WHITE } from './finishes.js';

const RAIL = rgb('#7b3524');

// n risers of height r and treads of depth t, w wide, going up towards -z from the middle of the first riser at the origin.
// sides: where a white string closes it (-1 left, 1 right)
export function flight(R, w, n, r, t, m, { sides = [], under = true, last = m, thick = 0.2, k = 1.6 } = {}) {
    for (let i = 0; i < n; i++) {
        const q = i === n - 1 ? last : m;
        R.box(q, 0, i * r, -i * t - 0.006, w, r - 0.03, 0.024, [0.96, 0.96, 0.96], 0, k);
        if (i < n - 1) R.box(m, 0, (i + 1) * r - 0.034, -(i + 0.5) * t + 0.014, w, 0.034, t + 0.03, [1.06, 1.06, 1.06], 0, k);
    }
    const L = (n - 1) * t, low = z => z * r / t - thick;
    for (const e of sides) R.put(e * w / 2, 0, 0, e * Math.PI / 2, () => {
        const p = [[0, 0]];
        for (let i = 0; i < n - 1; i++) p.push([i * t, (i + 1) * r - 0.034], [(i + 1) * t, (i + 1) * r - 0.034]);
        p.push([L, low(L)], [0, Math.max(low(0), 0)], [0, 0]);
        const s = new THREE.Shape(p.map(([a, b]) => new THREE.Vector2(e * a, b)));
        R.add('wall', new THREE.ShapeGeometry(s).translate(0, 0, 0.004), WHITE);
    });
    if (under) R.patch('wall', (u, v) => [(u - 0.5) * w, low(L * v), -L * v], 1, 6, WHITE, [0, -20, -L / 2]);
}

// Wrought iron between two points of the floor or the slope, under a wooden handrail
export function railing(R, p, q, h = 0.92) {
    const at = (t, y) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + y, p[2] + (q[2] - p[2]) * t], l = Math.hypot(...p.map((v, i) => q[i] - v)), n = Math.max(2, Math.round(l / 0.13));
    R.bar(at(0, h), at(1, h), 0.033, RAIL, 'plain', 8);
    for (const y of [h - 0.045, h - 0.17, 0.12]) R.bar(at(0, y), at(1, y), 0.011, IRON, 'plain', 4);
    for (let i = 0; i <= n; i++) {
        const t = i / n, top = i % 2 ? h - 0.05 : h - 0.17;
        R.bar(at(t, i % 2 ? 0 : 0.12), at(t, top), 0.009, IRON, 'plain', 4);
        if (i % 2) for (let k = 1; k < 6; k++) { const [x, y, z] = at(t, 0.12 + k * (h - 0.3) / 6); R.ball(x, y, z, 0.016, IRON, 1, 1.9, 1); }
    }
    for (let i = 0; i + 4 <= n; i += 4) for (let k = 0; k < 6; k++) { const f = s => at((i + 0.4 + 3.2 * s) / n, h - 0.17 - 0.2 * Math.sin(Math.PI * s)); R.bar(f(k / 6), f((k + 1) / 6), 0.011, IRON, 'plain', 4); }
}

export function newel(R, x, y, z, h, ball = rgb('#8c8064')) { R.rod('plain', x, y, z, 0.034, 0.03, h, IRON, 8); R.rod('plain', x, y, z, 0.06, 0.05, 0.1, IRON, 10); R.rod('plain', x, y + h, z, 0.03, 0.045, 0.04, IRON, 10); R.ball(x, y + h + 0.1, z, 0.07, ball); }

// Outline of a flattened arch from foot to foot
export const archway = (x0, x1, foot, spring, rise, n = 22, p = 2.3) => [[x0, foot], ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n), c = Math.cos(a), s = Math.sin(a); return [(x0 + x1) / 2 + Math.sign(c) * Math.abs(c) ** (2 / p) * (x1 - x0) / 2, spring + s ** (2 / p) * rise]; }), [x1, foot]];

// The moulding round it
export const moulding = (R, pts, col, w = 0.2) => R.sweep('wall', pts.map(([x, y]) => [x, y, 0]), [[-w, 0], [-w, 0.03], [-w * 0.7, 0.045], [-w * 0.62, 0.025], [-w * 0.4, 0.03], [-w * 0.3, 0.07], [-w * 0.08, 0.075], [0, 0.04], [0, -0.02]], [(pts[0][0] + pts.at(-1)[0]) / 2, 1.5, 60], col);
