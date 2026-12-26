// Fences of yards and gardens where the survey has one, and gates where a wall along a street has an opening. Only their
// places are known; a low wall with wire on it and painted sheet metal are what is usual here.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { gardenWall } from './props.js';
import { wires } from './schoolyard.js';
import { box, leaf } from './shapes.js';
import { rng, toPoints } from './world.js';

const FOOT = rgb('#d8c6a6'), STEEL = rgb('#9aa09c'), PAINT = ['#4a5f50', '#5b4636', '#6e7271', '#7a4a38', '#3f5a63'].map(c => rgb(c));

export function buildEnclosures(world, materials) {
    const group = new THREE.Group(), blocks = new Map(), { fences, gates } = world.data;
    // in blocks of 320 m, so that only those in view are drawn
    const at = (x, z) => {
        const key = Math.floor(x / 320) + ',' + Math.floor(z / 320);
        if (!blocks.has(key)) blocks.set(key, { W: new Mesher(), M: new Mesher(), N: new Mesher(), O: new Mesher() });
        return blocks.get(key);
    };
    for (const line of fences) {
        const p = toPoints(line);
        for (let i = 0; i + 1 < p.length; i++) wire(world, at(...p[i]), p[i], p[i + 1]);
    }
    for (const line of gates) gate(world, at(line[0] / 100, -line[1] / 100), ...toPoints(line));
    const net = new THREE.MeshLambertMaterial({ map: wires(), vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    for (const { W, M, N, O } of blocks.values()) for (const [mesher, ...how] of [[W, materials.plaster], [M, materials.plain], [N, net, false], [O, materials.openings]]) if (mesher.pos.length) group.add(mesher.mesh(...how));
    return group;
}

// A low wall with posts and wire on it
function wire(world, { W, M, N }, a, b, h = 0.45, up = 1.15) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.05) return;
    const n = Math.max(1, Math.round(l / 2.5));
    const post = k => { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; return [x, world.height(x, z) + h, z]; };
    gardenWall(world, W, a, b, h, 0.2, FOOT);
    for (let k = 0; k <= n; k++) {
        const [x, y, z] = post(k);
        M.prism(x, y - 0.1, z, 0.024, 0.024, up + 0.12, 6, 1, STEEL);
        if (k === n) break;
        const [u, v, w] = post(k + 1), s = l * k / n, t = l * (k + 1) / n;
        N.quad([x, y, z], [u, v, w], [u, v + up, w], [x, y + up, z], [s, 0], [t, 0], [t, up], [s, up], STEEL);
    }
}

// One or two leaves of sheet metal, closed
function gate(world, { M, O }, a, b) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = rng('gate' + Math.round(a[0]) + Math.round(a[1]));
    const y0 = Math.min(world.height(...a), world.height(...b)), h = Math.max(world.height(...a), world.height(...b)) + 1.95 - y0;
    const m = new THREE.Matrix4().makeRotationY(Math.atan2(a[1] - b[1], b[0] - a[0])).setPosition(a[0], y0, a[1]);
    const back = m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(l, 0, 0));
    const paint = PAINT[Math.floor(r() * PAINT.length)], leaves = l > 2 ? 2 : 1, w = l / leaves, kind = r() < 0.6 ? 'sheet' : 'boards';
    for (let i = 0; i < leaves; i++) for (const side of [m, back]) leaf(O, side, kind, w * (i + 0.5), 0.02, w - 0.04, h - 0.04, 0.025, paint);
    box(M, m, l / 2, -0.1, 0, l, h + 0.1, 0.04, paint.map(v => v * 0.6));
    for (const x of [0.03, l - 0.03]) box(M, m, x, -0.1, 0, 0.09, h + 0.16, 0.09, paint.map(v => v * 0.8));
}
