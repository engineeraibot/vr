// Low-poly models built from primitives, baked into vertex-coloured geometries so that
// everything costs few draw calls (important for phone VR).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from './maze.js';

export const S = new THREE.SphereGeometry(1, 14, 10);
const S_LOW = new THREE.SphereGeometry(1, 8, 6);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 7);
const TAPER = new THREE.CylinderGeometry(0.55, 1, 1, 5, 1, true);
const THIN = new THREE.CylinderGeometry(1, 1, 1, 4, 1, true);
const BUD = new THREE.IcosahedronGeometry(1, 0);
const CONE = new THREE.ConeGeometry(1, 1, 7);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const HEMI = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);

export class Baker {
    constructor() { this.parts = []; }

    addMatrix(geo, color, matrix) {
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
        g.clearGroups();
        g.applyMatrix4(matrix);
        const n = g.attributes.position.count;
        const col = new Float32Array(n * 3);
        _c.set(color);
        for (let i = 0; i < n; i++) col.set([_c.r, _c.g, _c.b], i * 3);
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        this.parts.push(g);
        return this;
    }

    add(geo, color, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
        if (typeof scale === 'number') scale = [scale, scale, scale];
        return this.addMatrix(geo, color, _m.compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), _s.set(...scale)));
    }

    // Tapered limb between two points.
    limb(a, b, r, color, geo = TAPER) {
        _s.subVectors(b, a);
        const len = _s.length();
        _q.setFromUnitVectors(_up, _s.normalize());
        _p.addVectors(a, b).multiplyScalar(0.5);
        return this.addMatrix(geo, color, _m.compose(_p, _q, _s.set(r, len, r)));
    }

    build() {
        const g = mergeGeometries(this.parts, false);
        this.parts.forEach(p => p.dispose());
        this.parts = [];
        g.computeBoundingSphere();
        return g;
    }
}

// ------------------------------------------------------------------ reef plants (white: tinted per instance)

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function branchCoral() {
    const b = new Baker(), rng = makeRng(3);
    const grow = (p, dir, len, r, depth) => {
        const end = p.clone().addScaledVector(dir, len);
        b.limb(p, end, r, depth ? '#ffffff' : '#c8c8c8');
        if (depth === 2) { b.add(BUD, '#ffffff', end.toArray(), r * 0.85); return; }
        for (let i = 0; i < 3; i++) {
            const a = i * 2.1 + rng() * 1.2;
            const d = dir.clone().add(v3(Math.cos(a) * 0.75, 0.25, Math.sin(a) * 0.75)).normalize();
            grow(end, d, len * (0.65 + rng() * 0.2), r * 0.62, depth + 1);
        }
    };
    grow(v3(0, -0.05, 0), v3(0, 1, 0), 0.32, 0.09, 0);
    return b.build();
}

function tubeCoral() {
    const b = new Baker(), rng = makeRng(9);
    for (let i = 0; i < 6; i++) {
        const a = i * 1.05, r = i ? 0.17 : 0, h = 0.4 + rng() * 0.55;
        b.add(CYL, '#ffffff', [Math.cos(a) * r, h / 2, Math.sin(a) * r], [0.075, h, 0.075], [Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18]);
        b.add(CYL, '#3a2a3a', [Math.cos(a) * (r + h * 0.09), h + 0.004, Math.sin(a) * (r + h * 0.09)], [0.05, 0.01, 0.05]);
    }
    return b.build();
}

function fanCoral() {
    const b = new Baker();
    for (let i = -4; i <= 4; i++) {
        const a = i * 0.24, len = 0.85 - Math.abs(i) * 0.06;
        b.limb(v3(0, 0, 0), v3(Math.sin(a) * len, Math.cos(a) * len, 0), 0.022, '#ffffff', THIN);
    }
    for (let r = 0.35; r < 0.85; r += 0.2) {
        for (let i = -4; i < 4; i++) {
            const a0 = i * 0.24, a1 = a0 + 0.24, k = r * (1 - Math.abs(i + 0.5) * 0.05);
            b.limb(v3(Math.sin(a0) * k, Math.cos(a0) * k, 0), v3(Math.sin(a1) * k, Math.cos(a1) * k, 0), 0.014, '#e6e6e6', THIN);
        }
    }
    return b.build();
}

function brainCoral() {
    const g = new THREE.IcosahedronGeometry(0.34, 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
        _p.fromBufferAttribute(p, i);
        const w = Math.sin(_p.x * 30 + Math.sin(_p.z * 16) * 2) * 0.5 + 0.5;
        _p.multiplyScalar(0.93 + w * 0.09);
        p.setXYZ(i, _p.x, _p.y * 0.75 + 0.08, _p.z);
        col.fill(0.55 + w * 0.45, i * 3, i * 3 + 3);
    }
    g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
}

function kelp() {
    const b = new Baker();
    const leaf = new THREE.PlaneGeometry(1, 1, 1, 1);
    const n = 9;
    for (let s = 0; s < 3; s++) {
        const x = [0, 0.16, -0.1][s], z = [0, 0.1, 0.17][s], h = [3.6, 2.8, 2.2][s];
        for (let i = 0; i < n; i++) {
            const y = (i + 0.5) / n * h, a = i * 2.4 + s;
            const shade = ['#7a7a7a', '#a8a8a8', '#d0d0d0', '#ffffff'][Math.min(3, Math.floor(i / n * 4))];
            b.add(THIN, '#909090', [x, y, z], [0.018, h / n, 0.018]);
            b.add(leaf, shade, [x + Math.cos(a) * 0.15, y + 0.1, z - Math.sin(a) * 0.15], [0.42, 0.2, 1], [0, a, 0.6]);
        }
    }
    return b.build();
}

function column() {
    const b = new Baker();
    b.add(BOX, '#f0f0f0', [0, 0.06, 0], [0.5, 0.12, 0.5]);
    b.add(new THREE.CylinderGeometry(0.17, 0.2, 1, 9), '#ffffff', [0, 0.75, 0], [1, 1.3, 1]);
    b.add(CYL, '#dcdcdc', [0, 1.43, 0], [0.25, 0.08, 0.25]);
    b.add(BOX, '#f0f0f0', [0, 1.52, 0], [0.52, 0.1, 0.52]);
    return b.build();
}

function crystal() {
    const b = new Baker(), rng = makeRng(17);
    for (let i = 0; i < 6; i++) {
        const a = i * 1.1, tilt = i ? 0.45 : 0, h = i ? 0.35 + rng() * 0.4 : 0.95;
        const d = v3(Math.cos(a) * tilt, 1, Math.sin(a) * tilt).normalize();
        const p0 = v3(Math.cos(a) * 0.08, -0.04, Math.sin(a) * 0.08), p1 = p0.clone().addScaledVector(d, h);
        b.limb(p0, p1, 0.085, i % 2 ? '#ffffff' : '#dfe8ff', new THREE.CylinderGeometry(1, 0.8, 1, 5));
        b.limb(p1, p1.clone().addScaledVector(d, 0.16), 0.085, '#ffffff', new THREE.ConeGeometry(1, 1, 5));
    }
    return b.build();
}

export function plantGeometries() {
    return { branch: branchCoral(), tube: tubeCoral(), fan: fanCoral(), brain: brainCoral(), kelp: kelp(), column: column(), crystal: crystal() };
}

// ------------------------------------------------------------------ props

// Ribbed fan-shaped half shell, hinge at the origin, opening towards +z.
function shell(color, dark, r) {
    const b = new Baker();
    for (let i = -3; i <= 3; i++) {
        const a = i * 0.36, len = r * (1 - Math.abs(i) * 0.05);
        b.add(S_LOW, i % 2 ? color : dark, [Math.sin(a) * len * 0.5, 0, Math.cos(a) * len * 0.5], [r * 0.16, r * 0.11, len * 0.55], [0, a, 0]);
    }
    return b.build();
}
export const scallop = () => shell('#ffd9c9', '#f0a894', 0.2);
export const clamHalf = () => shell('#8d6cc9', '#6a4aa8', 0.8);

export function fish() {
    const b = new Baker();
    b.add(S_LOW, '#ffffff', [0, 0, 0], [0.05, 0.09, 0.17]);
    b.add(CONE, '#e0e0e0', [0, 0, -0.2], [0.02, 0.14, 0.1], [Math.PI / 2, 0, 0]);
    return b.build();
}

export function divingBell() {
    const b = new Baker();
    const brass = '#d99a3c', dark = '#8a5a20';
    b.add(HEMI, brass, [0, 0.9, 0], [1.15, 1.05, 1.15]);
    b.add(new THREE.CylinderGeometry(1.15, 1.3, 0.9, 18, 1, true), brass, [0, 0.45, 0]);
    b.add(new THREE.TorusGeometry(1.3, 0.09, 6, 22), dark, [0, 0, 0], 1, [Math.PI / 2, 0, 0]);
    b.add(new THREE.TorusGeometry(1.16, 0.06, 6, 22), dark, [0, 0.9, 0], 1, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        const x = Math.cos(a), z = Math.sin(a);
        b.add(new THREE.TorusGeometry(0.27, 0.06, 6, 14), dark, [x * 1.12, 1.15, z * 1.12], 1, [0, Math.PI / 2 - a, 0]);
        b.add(S, '#bff4ff', [x * 1.04, 1.15, z * 1.04], [0.24, 0.24, 0.1], [0, Math.PI / 2 - a, 0]);
    }
    b.add(new THREE.TorusGeometry(0.2, 0.05, 6, 12), dark, [0, 2.05, 0]);
    b.add(CYL, '#4a4238', [0, 9, 0], [0.03, 14, 0.03]);
    return b.build();
}

export function chest() {
    const b = new Baker();
    b.add(BOX, '#8a4f26', [0, 0.22, 0], [0.8, 0.44, 0.5]);
    b.add(new THREE.CylinderGeometry(0.25, 0.25, 0.8, 10, 1, false, 0, Math.PI), '#a5622f', [0, 0.5, -0.1], 1, [-0.5, 0, Math.PI / 2]);
    for (const x of [-0.3, 0.3]) b.add(BOX, '#ffc93c', [x, 0.22, 0], [0.08, 0.46, 0.53]);
    for (let i = 0; i < 9; i++) b.add(S_LOW, i % 3 ? '#ffd94a' : '#ff5a7a', [-0.28 + (i % 5) * 0.14, 0.47 + (i % 2) * 0.05, 0.08 + (i % 3) * 0.06], 0.075);
    return b.build();
}

export function gateBars() {
    const b = new Baker();
    for (let i = -3; i <= 3; i++) {
        const h = 2.3 - Math.abs(i) * 0.12 + (i % 2 ? 0.2 : 0);
        b.add(new THREE.CylinderGeometry(0.1, 0.16, 1, 5), i % 2 ? '#e8fbff' : '#b9e9ff', [i * 0.36, h / 2, 0], [1, h, 1], [0, i, 0]);
        b.add(new THREE.ConeGeometry(0.1, 0.3, 5), '#ffffff', [i * 0.36, h + 0.15, 0], 1, [0, i, 0]);
    }
    return b.build();
}

export function ventCone() {
    const b = new Baker();
    b.add(new THREE.CylinderGeometry(0.32, 0.85, 0.32, 9, 1, true), '#5a4038', [0, 0.14, 0]);
    b.add(new THREE.CylinderGeometry(0.33, 0.2, 0.3, 9, 1, true), '#2a1a18', [0, 0.16, 0]);
    b.add(CYL, '#ff7a2a', [0, 0.12, 0], [0.26, 0.02, 0.26]);
    return b.build();
}

// Tall shapes that rise above the walls so you can find your way. One per corner.
export function landmarks() {
    const mast = new Baker();
    mast.add(CYL, '#6b4a30', [0, 3.2, 0], [0.13, 6.4, 0.13], [0, 0, 0.12]);
    mast.add(CYL, '#6b4a30', [-0.35, 4.6, 0], [0.07, 2.8, 0.07], [0, 0, Math.PI / 2 + 0.12]);
    mast.add(BOX, '#ff7a7a', [-0.32, 3.8, 0.03], [2.1, 1.3, 0.03], [0, 0, 0.12]);
    const trident = new Baker();
    trident.add(CYL, '#ffd257', [0, 3, 0], [0.11, 6, 0.11]);
    trident.add(BOX, '#ffd257', [0, 4.7, 0], [1.5, 0.16, 0.16]);
    for (const x of [-0.7, 0, 0.7]) {
        trident.add(CYL, '#ffd257', [x, 5.2, 0], [0.08, 1.1, 0.08]);
        trident.add(CONE, '#fff0a8', [x, 5.95, 0], [0.18, 0.5, 0.18]);
    }
    const shroom = new Baker();
    for (const [x, z, h, r] of [[0, 0, 5.4, 1.1], [0.7, 0.3, 4.1, 0.7], [-0.6, 0.4, 3.6, 0.6]]) {
        shroom.add(TAPER, '#e8ddff', [x, h / 2, z], [0.2, h, 0.2]);
        shroom.add(HEMI, '#b06bff', [x, h - 0.15, z], [r, r * 0.6, r]);
        for (let i = 0; i < 5; i++) shroom.add(S_LOW, '#f4e6ff', [x + Math.cos(i * 1.26) * r * 0.62, h + r * 0.22, z + Math.sin(i * 1.26) * r * 0.62], r * 0.12);
    }
    const spiral = new Baker();
    for (let i = 0; i < 9; i++) {
        const r = 0.85 - i * 0.085;
        spiral.add(new THREE.TorusGeometry(r, 0.3 - i * 0.02, 7, 14), i % 2 ? '#5ff0c8' : '#e8fff6', [0, 2.3 + i * 0.42, 0], 1, [Math.PI / 2, 0.12, 0]);
    }
    spiral.add(CONE, '#e8fff6', [0, 6.2, 0], [0.18, 0.7, 0.18]);
    return [
        { geo: mast.build(), color: '#ff7a7a' },
        { geo: trident.build(), color: '#ffd257' },
        { geo: shroom.build(), color: '#b06bff' },
        { geo: spiral.build(), color: '#5ff0c8' },
    ];
}

// ------------------------------------------------------------------ creatures (all face +z)

function eyes(b, x, y, z, r, look = 0.55) {
    for (const s of [-1, 1]) {
        b.add(S, '#ffffff', [s * x, y, z], r);
        b.add(S_LOW, '#10131f', [s * x, y, z + r * look], r * 0.6);
        b.add(S_LOW, '#ffffff', [s * x + r * 0.2, y + r * 0.25, z + r * (look + 0.5)], r * 0.16);
    }
}

export function anglerParts() {
    const col = '#3d56c9', belly = '#8fa4ff';
    const body = new Baker();
    body.add(S, col, [0, 0, -0.05], [0.5, 0.52, 0.62]);
    body.add(S, '#2b0f2e', [0, -0.06, 0.3], [0.38, 0.26, 0.3]);
    for (let i = -3; i <= 3; i++) body.add(CONE, '#fffbe0', [i * 0.1, 0.13, 0.55 - Math.abs(i) * 0.03], [0.04, 0.17, 0.04], [Math.PI, 0, 0]);
    eyes(body, 0.27, 0.32, 0.36, 0.13);
    for (const s of [-1, 1]) body.add(S_LOW, '#5f7bff', [s * 0.55, -0.02, -0.1], [0.2, 0.03, 0.14], [0, 0, s * 0.5]);
    body.add(CONE, '#5f7bff', [0, 0.58, -0.15], [0.04, 0.35, 0.25], [-0.5, 0, 0]);
    body.limb(v3(0, 0.48, 0.1), v3(0, 0.95, 0.3), 0.03, '#5f7bff', CYL);
    body.limb(v3(0, 0.95, 0.3), v3(0, 0.88, 0.68), 0.022, '#5f7bff', CYL);
    const jaw = new Baker();
    jaw.add(S, belly, [0, -0.06, 0.3], [0.42, 0.16, 0.36]);
    for (let i = -3; i <= 3; i++) jaw.add(CONE, '#fffbe0', [i * 0.11, 0.1, 0.56 - Math.abs(i) * 0.04], [0.045, 0.2, 0.045]);
    const tail = new Baker();
    tail.add(S, col, [0, 0, -0.12], [0.16, 0.18, 0.25]);
    tail.add(CONE, '#5f7bff', [0, 0, -0.42], [0.05, 0.4, 0.4], [Math.PI / 2, 0, 0]);
    return { body: body.build(), jaw: jaw.build(), tail: tail.build() };
}

export function pufferParts() {
    const body = new Baker(), rng = makeRng(4);
    body.add(S, '#ffb52e', [0, 0, 0], [0.42, 0.4, 0.45]);
    body.add(S, '#fff0c4', [0, -0.07, 0.03], [0.39, 0.35, 0.42]);
    eyes(body, 0.22, 0.17, 0.33, 0.12);
    body.add(new THREE.TorusGeometry(0.08, 0.035, 6, 12), '#ff7d5a', [0, -0.05, 0.45]);
    for (const s of [-1, 1]) body.add(S_LOW, '#ff8a3a', [s * 0.46, 0, -0.05], [0.13, 0.1, 0.04], [0, s * 0.5, 0]);
    body.add(CONE, '#ff8a3a', [0, 0, -0.52], [0.04, 0.22, 0.18], [Math.PI / 2, 0, 0]);
    const spikes = new Baker();
    for (let i = 0; i < 46; i++) {
        const y = 1 - (i + 0.5) / 46 * 2, r = Math.sqrt(1 - y * y), a = i * 2.4 + rng() * 0.2;
        const d = v3(Math.cos(a) * r, y, Math.sin(a) * r);
        if (d.z > 0.72) continue;
        spikes.limb(d.clone().multiplyScalar(0.36), d.clone().multiplyScalar(0.62), 0.035, '#d86a1a', CONE);
    }
    return { body: body.build(), spikes: spikes.build() };
}

export function crabParts() {
    const col = '#e8434f', dark = '#a82638';
    const body = new Baker();
    body.add(S, col, [0, 0.42, 0], [0.55, 0.28, 0.4]);
    body.add(S, '#ffd2b8', [0, 0.36, 0.05], [0.48, 0.22, 0.36]);
    for (const s of [-1, 1]) body.limb(v3(s * 0.16, 0.6, 0.2), v3(s * 0.19, 0.88, 0.24), 0.035, dark, CYL);
    eyes(body, 0.19, 0.95, 0.24, 0.12);
    for (let i = 0; i < 5; i++) body.add(S_LOW, dark, [-0.25 + i * 0.125, 0.69 - Math.abs(i - 2) * 0.03, -0.05], 0.05);
    const claw = new Baker();
    claw.limb(v3(0, 0, 0), v3(0, 0.1, 0.35), 0.09, dark, CYL);
    claw.add(S, col, [0, 0.16, 0.5], [0.2, 0.2, 0.26]);
    claw.add(CONE, col, [0, 0.28, 0.8], [0.12, 0.42, 0.1], [Math.PI / 2 - 0.2, 0, 0]);
    claw.add(CONE, dark, [0, 0.08, 0.77], [0.09, 0.36, 0.08], [Math.PI / 2 + 0.25, 0, 0]);
    const legs = new Baker();
    for (let i = 0; i < 3; i++) {
        const z = 0.2 - i * 0.2;
        legs.limb(v3(0, 0, z), v3(0.32, 0.16, z * 1.3), 0.05, col, CYL);
        legs.limb(v3(0.32, 0.16, z * 1.3), v3(0.52, -0.38, z * 1.6), 0.05, dark, CONE);
    }
    return { body: body.build(), claw: claw.build(), legs: legs.build() };
}

export function eelParts() {
    const head = new Baker();
    head.add(S, '#23d6a4', [0, 0, 0], [0.24, 0.22, 0.36]);
    head.add(S, '#e8ff7a', [0, -0.1, 0.1], [0.19, 0.1, 0.3]);
    eyes(head, 0.17, 0.12, 0.17, 0.09);
    head.add(CONE, '#e8ff7a', [0, 0.28, -0.12], [0.03, 0.28, 0.2], [-0.4, 0, 0]);
    const seg = new Baker();
    seg.add(S, '#1cab88', [0, 0, 0], [0.2, 0.21, 0.27]);
    seg.add(CONE, '#e8ff7a', [0, 0.26, 0], [0.025, 0.2, 0.15]);
    for (const s of [-1, 1]) seg.add(S_LOW, '#f4ff9a', [s * 0.18, 0.02, 0], [0.04, 0.05, 0.12]);
    return { head: head.build(), seg: seg.build() };
}

export function octopusParts() {
    const col = '#ff6fc0';
    const body = new Baker();
    body.add(S, col, [0, 0.36, -0.1], [0.4, 0.48, 0.44], [-0.35, 0, 0]);
    body.add(S, '#ff9ad6', [0, 0.05, 0.05], [0.33, 0.24, 0.32]);
    for (let i = 0; i < 6; i++) body.add(S_LOW, '#c43c94', [Math.sin(i * 2.2) * 0.25, 0.58 + Math.cos(i * 1.7) * 0.16, -0.32 + (i % 3) * 0.1], 0.07);
    eyes(body, 0.17, 0.18, 0.3, 0.12);
    const arm = new Baker();
    let p = v3(0, 0, 0.18);
    for (let i = 0; i < 5; i++) {
        const q = p.clone().add(v3(0, [-0.12, -0.15, -0.08, 0.02, 0.1][i], [0.12, 0.1, 0.13, 0.12, 0.08][i]));
        arm.limb(p, q, 0.085 - i * 0.012, i % 2 ? col : '#ff8acb', CYL);
        arm.add(S_LOW, '#ffc4e6', q.toArray(), 0.07 - i * 0.01);
        p = q;
    }
    return { body: body.build(), arm: arm.build() };
}
