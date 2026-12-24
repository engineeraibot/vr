// Small modelling kit: geometry helpers and a builder that merges everything that never
// moves into one mesh per material, which keeps phones fast.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAT } from './textures.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

export function place(geo, x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) {
    _q.setFromEuler(_e.set(rx, ry, rz));
    return geo.applyMatrix4(_m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)));
}

// Texture coordinates from position: every face uses the two axes it is most parallel to.
export function worldUV(geo, tile, bands = false) {
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
        const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        let u = x, v = z;
        if (bands || ny < nx || ny < nz) { v = y; u = nx > nz ? z : x; }
        uv[i * 2] = u / tile;
        uv[i * 2 + 1] = v / tile;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return geo;
}

function tidy(geo) {
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    geo.clearGroups();
    return geo;
}

export class Builder {
    constructor() { this.parts = new Map(); }

    add(mat, geo, x = 0, y = 0, z = 0, opts) {
        if (!MAT[mat]) throw new Error('No material ' + mat);
        place(geo, x, y, z, opts);
        const tile = MAT[mat].userData.tile;
        if (tile) worldUV(geo, tile, MAT[mat].userData.bands);
        if (!this.parts.has(mat)) this.parts.set(mat, []);
        this.parts.get(mat).push(tidy(geo));
        return this;
    }

    build({ cast = true, receive = true } = {}) {
        const group = new THREE.Group();
        for (const [mat, geos] of this.parts) {
            const mesh = new THREE.Mesh(mergeGeometries(geos), MAT[mat]);
            mesh.castShadow = cast && !MAT[mat].transparent;
            mesh.receiveShadow = receive;
            group.add(mesh);
        }
        return group;
    }
}

export const ball = (r, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);
export const cyl = (r0, r1, h, n = 32, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
export const lathe = (pts, n = 56) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
export const capsule = (r, len, n = 12) => new THREE.CapsuleGeometry(r, len, 6, n);
export const torus = (R, r, a = 12, b = 32, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arc);

// Box with rounded edges.
export function rbox(w, h, d, r = 0.3) {
    r = Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01);
    const s = new THREE.Shape();
    const x = w / 2 - r, z = d / 2 - r;
    s.moveTo(-x, -z - r);
    s.lineTo(x, -z - r); s.absarc(x, -z, r, -Math.PI / 2, 0);
    s.lineTo(x + r, z); s.absarc(x, z, r, 0, Math.PI / 2);
    s.lineTo(-x, z + r); s.absarc(-x, z, r, Math.PI / 2, Math.PI);
    s.lineTo(-x - r, -z); s.absarc(-x, -z, r, Math.PI, Math.PI * 1.5);
    const b = r * 0.7;
    const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 5 });
    g.translate(0, 0, -(h - 2 * b) / 2);
    g.rotateX(-Math.PI / 2);
    return g;
}

export function extrude(shape, depth, bevel = 0) {
    const g = new THREE.ExtrudeGeometry(shape, {
        depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 20,
    });
    g.translate(0, 0, -(depth - 2 * bevel) / 2);
    return g;
}

export function tube(points, r, seg = 40, n = 10) {
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), seg, r, n);
}
