// Walls with openings and other flat pieces, for the buildings that are modelled by hand.
import * as THREE from 'three';
import { tileUV } from './textures.js';

export const V = (x, y) => new THREE.Vector2(x, y);
export const rect = (x, y, w, h) => new THREE.Path([V(x - w / 2, y), V(x - w / 2, y + h), V(x + w / 2, y + h), V(x + w / 2, y)]);
export const side = (x, z, turn) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z);

// Opening with a round head: middle, half width, foot, height where the arch begins
export function arch(x, r, y, spring) {
    const p = new THREE.Path();
    p.moveTo(x - r, y); p.lineTo(x - r, spring); p.absarc(x, spring, r, Math.PI, 0, true); p.lineTo(x + r, y); p.closePath();
    return p;
}

export function sheet(x0, x1, y0, y1, holes = []) {
    const w = new THREE.Shape([V(x0, y0), V(x1, y0), V(x1, y1), V(x0, y1)]);
    w.holes.push(...holes);
    return w;
}

// M: the mesher it goes to, m: the matrix of the wall, z: distance from the wall
export function plate(M, m, shape, z, d, col, scale = 4) {
    M.add(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, z), m, col, scale);
}

export function box(M, m, x, y, z, w, h, d, col, scale = 4) {
    M.add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), m, col, scale);
}

// Door or shutters from the picture sheet of the openings
export function leaf(M, m, name, x, y, w, h, z, col) {
    const [u0, u1, v0, v1] = tileUV(name), q = new THREE.PlaneGeometry(w, h), t = q.attributes.uv;
    for (let i = 0; i < 4; i++) t.setXY(i, t.getX(i) ? u1 : u0, t.getY(i) ? v1 : v0);
    M.add(q.translate(x, y + h / 2, z), m, col);
}

// A piece of tiled roof through points in any order round it, seen from above; the rows of tiles run up the slope
export function roof(M, ...p) {
    const a = new THREE.Vector3(...p[0]), n = new THREE.Vector3(...p[1]).sub(a).cross(new THREE.Vector3(...p[2]).sub(a));
    if (n.y < 0) p.reverse();
    const up = Math.abs(n.x) > Math.abs(n.z), t = p.map(q => (up ? [q[2] / 1.8, q[0] / 1.8] : [q[0] / 1.8, q[2] / 1.8]));
    for (let i = 1; i + 1 < p.length; i++) M.tri(p[0], p[i], p[i + 1], t[0], t[i], t[i + 1], [1, 0.96, 0.93]);
}

// The wall from p to q, [x, z] from its left to its right end as seen from outside, with its foot at height y
export const between = (p, q, y) => ({ m: side(p[0], p[1], Math.atan2(p[1] - q[1], q[0] - p[0])).setPosition(p[0], y, p[1]), l: Math.hypot(q[0] - p[0], q[1] - p[1]) });
