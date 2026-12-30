// Geometry helpers shared by the houses, the church and the street furniture.
import * as THREE from 'three';

const turn_ = new THREE.Matrix3();

export class Mesher {
    constructor() {
        this.pos = [];
        this.nor = [];
        this.uv = [];
        this.col = [];
        this.worn = 0;                 // how worn the walls are that come next, see weathered() in textures.js
        this.wear = [];
    }

    // Points go counter-clockwise when seen from outside. p = [x, y, z], t = [u, v], c = [r, g, b]
    tri(a, b, c, ta, tb, tc, ca, cb = ca, cc = ca) {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz);
        if (l < 1e-7) return;
        nx /= l; ny /= l; nz /= l;
        // number by number: spreading the lists took a seventh of the whole building time
        this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
        this.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
        this.uv.push(ta[0], ta[1], tb[0], tb[1], tc[0], tc[1]);
        this.col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
        this.wear.push(this.worn, this.worn, this.worn);
    }

    quad(a, b, c, d, ta, tb, tc, td, col, top = col) {
        this.tri(a, b, c, ta, tb, tc, col, col, top);
        this.tri(a, c, d, ta, tc, td, col, top, top);
    }

    // Vertical wall from (x0, z0) to (x1, z1); outside is on the right-hand side when walking along it.
    wall(x0, z0, x1, z1, y0, y1, scale, col, yb1 = y1, yb0 = y0, u0 = 0) {
        const l = Math.hypot(x1 - x0, z1 - z0);
        const u = u0 / scale, v = (u0 + l) / scale;
        this.quad([x0, y0, z0], [x1, yb0, z1], [x1, yb1, z1], [x0, y1, z0],
            [u, y0 / scale], [v, yb0 / scale], [v, yb1 / scale], [u, y1 / scale], col);
    }

    // Box with its base centre at (x, y, z); `angle` turns it around the vertical axis.
    box(x, y, z, w, h, d, scale, col, angle = 0) {
        const c = Math.cos(angle), s = Math.sin(angle);
        const P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
        const a = w / 2, b = d / 2;
        const f = (p, q, r, t, lu, lv) => this.quad(p, q, r, t, [0, 0], [lu / scale, 0], [lu / scale, lv / scale], [0, lv / scale], col);
        f(P(-a, 0, b), P(a, 0, b), P(a, h, b), P(-a, h, b), w, h);
        f(P(a, 0, -b), P(-a, 0, -b), P(-a, h, -b), P(a, h, -b), w, h);
        f(P(a, 0, b), P(a, 0, -b), P(a, h, -b), P(a, h, b), d, h);
        f(P(-a, 0, -b), P(-a, 0, b), P(-a, h, b), P(-a, h, -b), d, h);
        f(P(-a, h, b), P(a, h, b), P(a, h, -b), P(-a, h, -b), w, d);
        f(P(-a, 0, -b), P(a, 0, -b), P(a, 0, b), P(-a, 0, b), w, d);
    }

    // Upright prism / cone with n sides.
    prism(x, y, z, r0, r1, h, n, scale, col, turn = 0, cap = true) {
        for (let i = 0; i < n; i++) {
            const a = turn + i / n * Math.PI * 2, b = turn + (i + 1) / n * Math.PI * 2;
            const p = (r, t, yy) => [x + Math.cos(t) * r, yy, z + Math.sin(t) * r];
            const w = 2 * Math.PI * Math.max(r0, r1) / n / scale;
            this.quad(p(r0, b, y), p(r0, a, y), p(r1, a, y + h), p(r1, b, y + h),
                [i * w, y / scale], [(i + 1) * w, y / scale], [(i + 1) * w, (y + h) / scale], [i * w, (y + h) / scale], col);
            if (cap && r1 > 0.01) {
                const m = [x, y + h, z], A = p(r1, a, y + h), B = p(r1, b, y + h);
                const t = q => [q[0] / scale, q[2] / scale];
                this.tri(m, B, A, t(m), t(B), t(A), col);
            }
        }
    }

    // Any three.js geometry, moved by a matrix.
    add(geometry, matrix, col, scale = 1) {
        const { position, normal, uv } = geometry.attributes, p = position.array, n = normal.array, t = uv && uv.array, index = geometry.index && geometry.index.array;
        const e = matrix.elements, q = turn_.getNormalMatrix(matrix).elements, count = position.count, P = new Float32Array(count * 3), N = new Float32Array(count * 3);
        for (let i = 0; i < count * 3; i += 3) {
            const x = p[i], y = p[i + 1], z = p[i + 2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
            P[i] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; P[i + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; P[i + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
            const a = n[i], b = n[i + 1], c = n[i + 2], X = q[0] * a + q[3] * b + q[6] * c, Y = q[1] * a + q[4] * b + q[7] * c, Z = q[2] * a + q[5] * b + q[8] * c, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1);
            N[i] = X * l; N[i + 1] = Y * l; N[i + 2] = Z * l;
        }
        const { pos, nor } = this, [r, g, b] = col;
        for (let k = 0, m = index ? index.length : count; k < m; k++) {
            const j = index ? index[k] : k, i = j * 3;
            pos.push(P[i], P[i + 1], P[i + 2]);
            nor.push(N[i], N[i + 1], N[i + 2]);
            this.uv.push(t ? t[j * 2] / scale : 0, t ? t[j * 2 + 1] / scale : 0);
            this.col.push(r, g, b);
        }
    }

    // The points as the graphics card gets them, packed to save memory: points that triangles share are kept once, normals take
    // one byte and colours half a float for each number. `raw`: three separate points for every triangle, all in whole floats.
    geometry(raw = false) {
        const g = new THREE.BufferGeometry(), { pos, nor, uv, col, wear } = this, n = pos.length / 3;
        this.kept = null;
        if (raw) {
            for (const [k, a, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, size));
            return g;
        }
        const index = new Uint32Array(n), kept = [], worn = wear.length === n;
        for (let i = 0; i < n; i++) {
            const a = i * 3, x = pos[a], y = pos[a + 1], z = pos[a + 2], b = i * 2;
            let j = kept.length - 1;
            for (const far = Math.max(0, kept.length - 6); j >= far; j--) {
                const k = kept[j], c = k * 3;
                if (x === pos[c] && y === pos[c + 1] && z === pos[c + 2] && nor[a] === nor[c] && nor[a + 1] === nor[c + 1] && nor[a + 2] === nor[c + 2] && uv[b] === uv[k * 2] && uv[b + 1] === uv[k * 2 + 1]
                    && col[a] === col[c] && col[a + 1] === col[c + 1] && col[a + 2] === col[c + 2] && (!worn || wear[i] === wear[k])) break;
            }
            if (j < 0 || j < kept.length - 6) { j = kept.length; kept.push(i); }
            index[i] = j;
        }
        const m = kept.length, P = new Float32Array(m * 3), N = new Int8Array(m * 4), T = new Float32Array(m * 2), C = new Uint16Array(m * 4), half = THREE.DataUtils.toHalfFloat;
        for (let k = 0, r, g, b, R, G, B; k < m; k++) {
            const i = kept[k], a = i * 3, p = k * 3, q = k * 4;
            P[p] = pos[a]; P[p + 1] = pos[a + 1]; P[p + 2] = pos[a + 2];
            N[q] = Math.round(nor[a] * 127); N[q + 1] = Math.round(nor[a + 1] * 127); N[q + 2] = Math.round(nor[a + 2] * 127);
            if (col[a] !== r) R = half(r = col[a]);                // the colour is mostly the same as before
            if (col[a + 1] !== g) G = half(g = col[a + 1]);
            if (col[a + 2] !== b) B = half(b = col[a + 2]);
            C[q] = R; C[q + 1] = G; C[q + 2] = B;
            T[k * 2] = uv[i * 2]; T[k * 2 + 1] = uv[i * 2 + 1];
        }
        const colours = new THREE.InterleavedBuffer(C, 4);
        colours.isFloat16BufferAttribute = true;                   // tells three.js that these are halves of floats
        g.setAttribute('position', new THREE.BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true));
        g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
        g.setAttribute('color', new THREE.InterleavedBufferAttribute(colours, 3, 0));
        g.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(index) : index, 1));
        this.kept = kept;
        return g;
    }

    // Height above the ground and wear of every point, for the damp at the foot of the walls. After geometry().
    wearAbove(ground) {
        const kept = this.kept, a = new Float32Array(kept.length * 2);
        kept.forEach((i, k) => { a[k * 2] = this.pos[i * 3 + 1] - ground(this.pos[i * 3], this.pos[i * 3 + 2]); a[k * 2 + 1] = this.wear[i]; });
        return new THREE.BufferAttribute(a, 2);
    }

    // The finished mesh. The lists it was made from are let go, unless wearAbove() still needs them.
    mesh(material, cast = true, keep = false) {
        const m = new THREE.Mesh(this.geometry(), material);
        if (!keep) { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.wear = []; this.kept = null; }
        m.castShadow = cast;
        m.receiveShadow = true;
        m.matrixAutoUpdate = false;
        return m;
    }

    get empty() { return !this.pos.length; }
}

// The churches are built of smaller blocks than the houses.
export function finer(mesh) {
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.6);
    return mesh;
}

const _c = new THREE.Color();
export function rgb(hex, k = 1) {
    _c.set(hex);
    return [_c.r * k, _c.g * k, _c.b * k];
}
