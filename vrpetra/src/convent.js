// Convent church of Sant Bernadí (Franciscan, begun in 1657), modelled by hand from photographs: a high plain stone
// front to the street at its east end with an arched porch and a round window, a square bell tower on its south
// corner, long plain walls and lower wings. The outline is surveyed and the heights come from the laser survey of 2024:
// front 19.4 m over the street, nave eaves 15.5 and ridge 19.3 m, tower 26.3 m to the cornice and 30.9 m to the tip.
import * as THREE from 'three';
import { Mesher, finer, rgb } from './build.js';
import { tileUV } from './textures.js';
import { toPoints } from './world.js';
import { ground } from './inside.js';

const EAVES = 13.95, RIDGE = 17.75;            // over the ground at the west end, which is 1.6 m above the street
const V = (...p) => new THREE.Vector2(...p);

export function buildConvent(world, materials) {
    const b = world.data.buildings.find(k => k.k === 'convent');
    const group = new THREE.Group();
    if (!b) return group;
    const pts = toPoints(b.p);

    // Local frame: x along the nave from the west end to the front on the street, z to the south.
    // It starts at the north-west corner, the outline point furthest to the left of the long north wall.
    let side = 0, best = 0;
    pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l > best) { best = l; side = i; }
    });
    const [p, q] = [pts[side], pts[(side + 1) % pts.length]];
    const [west, east] = p[0] < q[0] ? [p, q] : [q, p];
    const angle = Math.atan2(-(east[1] - west[1]), east[0] - west[0]);
    const c = Math.cos(angle), s = Math.sin(angle);
    const local = ([x, z]) => [(x - west[0]) * c - (z - west[1]) * s, (x - west[0]) * s + (z - west[1]) * c];
    const y0 = world.height(west[0], west[1]);
    const sink = Math.min(...pts.map(k => world.height(k[0], k[1]))) - y0 - 1;
    group.position.set(west[0], y0, west[1]);
    group.rotation.y = angle;

    const S = new Mesher(), R = new Mesher(), T = new Mesher(), O = new Mesher(), D = new Mesher();
    const stone = rgb('#d6c0a2'), old = rgb('#8f887c'), worn = rgb('#b59f84'), pale = rgb('#f0e0c0'), rough = rgb('#ccb491'), tile = [1, 0.96, 0.93], dark = [0.02, 0.022, 0.026];

    // A flat or sloping roof piece: corner points [x, y, z] in order, seen from above counter-clockwise or not
    const lid = (M, p, col, k) => {
        const t = p.map(q => [q[0] / k, q[2] / k]);
        for (let i = 1; i + 1 < p.length; i++) {
            const [a, d, e] = [0, i, i + 1], up = (p[d][2] - p[a][2]) * (p[e][0] - p[a][0]) - (p[d][0] - p[a][0]) * (p[e][2] - p[a][2]) > 0;
            if (up) M.tri(p[a], p[d], p[e], t[a], t[d], t[e], col);
            else M.tri(p[a], p[e], p[d], t[a], t[e], t[d], col);
        }
    };
    // Tiled saddle roof between z0 and z1 with the ridge along x
    const saddle = (x0, x1, z0, z1, eaves, ridge) => {
        const m = (z0 + z1) / 2, L = (x1 - x0) / 1.8, W = (m - z0) / 1.8;
        T.quad([x1, eaves, z0], [x0, eaves, z0], [x0, ridge, m], [x1, ridge, m], [0, 0], [L, 0], [L, W], [0, W], tile);
        T.quad([x0, eaves, z1], [x1, eaves, z1], [x1, ridge, m], [x0, ridge, m], [0, 0], [L, 0], [L, W], [0, W], tile);
    };
    const F = world.height(...((x, z) => [west[0] + x * c + z * s, west[1] - x * s + z * c])(46.5, 9.6)) - y0;   // the street at the front

    // --- nave: bare rubble walls under a tiled saddle roof with a projecting edge
    const x0 = -0.12, x1 = 41, z0 = -0.12, z1 = 19.4, mid = (z0 + z1) / 2, rise = (RIDGE - EAVES) / (mid - z0 + 0.42);
    R.wall(x0, z0, x0, z1, sink, EAVES, 3, rough);
    R.wall(x0, z1, x1, z1, sink, EAVES + 0.1, 3, rough);
    R.wall(x1, z0, x0, z0, sink, EAVES + 0.1, 3, rough);
    R.tri([x0, EAVES, z0], [x0, EAVES, z1], [x0, RIDGE - 0.1, mid], [z0 / 3, 0], [z1 / 3, 0], [mid / 3, (RIDGE - EAVES) / 3], rough);
    saddle(x0 - 0.45, 43.2, z0 - 0.42, z1 + 0.42, EAVES, RIDGE);
    for (const [z, d] of [[z0, -1], [z1, 1]]) S.box((x0 + x1) / 2, EAVES - 0.22, z + d * 0.16, x1 - x0 + 0.6, 0.2, 0.32, 4, pale);
    S.box(x0 - 0.1, EAVES - 0.22, mid, 0.3, 0.2, z1 - z0, 4, pale);

    // --- wings around it, each with its own height
    const block = (M, x0, x1, z0, z1, top, k, col) => M.box((x0 + x1) / 2, sink, (z0 + z1) / 2, x1 - x0, top - sink, z1 - z0, k, col);
    const quoins = (x, z, y0, y1) => {               // dressed stones on a corner of a rubble wall, long and short in turn
        for (let y = y0, i = 0; y < y1; y += 0.42, i++) {
            const w = i % 2 ? 0.6 : 1, d = i % 2 ? 1 : 0.6;
            S.box(x + w / 2 - 0.04, y, z + (z < 20 ? 1 : -1) * (d / 2 - 0.04), w, 0.4, d, 4, stone);
        }
    };
    block(R, -4, 0, 10.9, 16.4, 7.55, 3, rough);
    lid(T, [[-4.2, 7.6, 10.7], [0, 7.8, 10.7], [0, 7.8, 16.4], [-4.2, 7.6, 16.4]], tile, 1.8);
    {                                                // south-west block: holes under the edge of the roof, two buttresses
        const [a, e, n, f, top, ridge] = [-10.15, 0.1, 16.3, 23.8, 11.6, 12.85], m = (n + f) / 2;
        block(R, a, e, n, f, top, 3, rough);
        R.tri([a, top, n], [a, top, f], [a, ridge - 0.1, m], [0, 0], [2.5, 0], [1.25, 0.4], rough);
        R.tri([e, top, f], [e, top, n], [e, ridge - 0.1, m], [0, 0], [2.5, 0], [1.25, 0.4], rough);
        saddle(a - 0.45, e, n - 0.4, f + 0.4, top - 0.02, ridge);
        quoins(a, f, 0, top - 0.6);
        quoins(a, n, 0, top - 0.6);
        for (let i = 0; i < 6; i++) {
            D.box(a + 1.2 + i * 1.6, top - 0.6, f, 1.0, 0.38, 0.06, 1, [0.1, 0.08, 0.06]);
            if (i < 5) D.box(a, top - 0.6, n + 1 + i * 1.4, 0.06, 0.38, 0.8, 1, [0.1, 0.08, 0.06]);
        }
        S.box(a, 7.4, m + 0.6, 0.1, 1.5, 1.5, 4, pale);                                  // walled-up window
        R.box(a - 0.02, 7.6, m + 0.6, 0.12, 1.1, 1.1, 3, worn);
        for (const [x, h] of [[-3.3, 4.3], [-0.9, 3.9]]) {
            S.box(x, sink, f + 0.55, 0.95, h - sink, 1.1, 4, worn);
            const q = (dx, z, y) => [x + dx, y, f + z];
            S.quad(q(-0.6, 1.25, h), q(0.6, 1.25, h), q(0.6, 0, h + 0.9), q(-0.6, 0, h + 0.9), [0, 0], [0.3, 0], [0.3, 0.4], [0, 0.4], old);
            S.tri(q(0.6, 1.25, h), q(0.6, 0, h), q(0.6, 0, h + 0.9), [0, 0], [0.3, 0], [0.3, 0.2], old);
            S.tri(q(-0.6, 0, h), q(-0.6, 1.25, h), q(-0.6, 0, h + 0.9), [0, 0], [0.3, 0], [0, 0.2], old);
        }
        const [u0, u1, v0, v1] = tileUV('persiana'), green = [0.2, 0.3, 0.24];
        D.box(-2.1, 4.9, f + 0.01, 1.2, 2.3, 0.06, 1, dark);
        for (const x of [-3.0, -1.2]) O.quad([x - 0.45, 4.9, f + 0.1], [x + 0.45, 4.9, f + 0.1], [x + 0.45, 7.2, f + 0.1], [x - 0.45, 7.2, f + 0.1], [u0, v0], [u1, v0], [u1, v1], [u0, v1], green);
        lid(T, [[-3.6, 7.3, f + 0.7], [-0.6, 7.3, f + 0.7], [-0.6, 7.65, f], [-3.6, 7.65, f]], tile, 1.8);
    }
    block(R, 28.3, 34.2, 18.9, 22.3, 8.4, 3, rough);
    lid(T, [[28.3, 8.42, 19], [34.2, 8.42, 19], [34.2, 8.42, 22.3], [28.3, 8.42, 22.3]], tile, 1.8);

    // --- the high front. In its frame x runs to the right (north), y up from the street, z out of the wall
    const fx = 43.95, cz = 9.65, half = 9.85, TOP = 19.4;
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(fx, F, cz);
    const plate = (M, shape, z, d, col, k = 4) => M.add(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, z), m, col, k);
    const slab = (M, x, y, w, h, z, d, col, k = 4) => M.add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z + d / 2), m, col, k);
    const RIM = 1.75, GLASS = 1.0, RY = 12.5, AW = 2.15, SPRING = 5.45, IN = 2.0;
    const hall = (w, spring, foot) => {              // an opening with a round head
        const p = new THREE.Path();
        p.moveTo(-w, foot); p.lineTo(-w, spring); p.absarc(0, spring, w, Math.PI, 0, true); p.lineTo(w, foot); p.closePath();
        return p;
    };
    {
        const low = sink - F, s = new THREE.Shape([V(-half, low), V(half, low), V(half, 15.35), V(-half, 15.35)]);
        s.holes.push(new THREE.Path().absarc(0, RY, RIM, 0, Math.PI * 2, true), hall(AW, SPRING, 0.02));
        const slit = new THREE.Path([V(-7.85, 8.4), V(-7.85, 9.4), V(-7.6, 9.4), V(-7.6, 8.4)]);
        s.holes.push(slit);
        plate(S, s, -0.6, 0.6, stone);
        slab(D, -7.72, 8.3, 0.5, 1.3, -0.4, 0.05, dark, 1);
        slab(S, 0, 15.35, half * 2, TOP - 15.35, -0.6, 0.6, old);                        // darker and weathered above the string course
        slab(S, 0, 15.27, half * 2 + 0.3, 0.2, -0.3, 0.5, old);
        slab(S, 0, TOP - 0.1, half * 2 + 0.24, 0.2, -0.7, 0.85, old);
        for (const x of [-half + 0.3, -5.9, -1.95, 2, 5.95, half - 0.3]) {
            if (x < -7) continue;                                                       // the tower stands on this corner
            slab(S, x, TOP + 0.1, 0.44, 0.12, -0.5, 0.44, old);
            S.add(new THREE.SphereGeometry(0.27, 12, 8).translate(x, TOP + 0.45, -0.28), m, old, 2);
        }
        for (const [a, e] of [[-half, -AW - 0.55], [AW + 0.55, half]]) {                  // foot of rough stones under a sloping ledge
            const w = e - a, x = (a + e) / 2;
            R.add(new THREE.BoxGeometry(w, 1.94 - low, 0.22).translate(x, (1.94 + low) / 2, 0.02), m, worn, 3);
            slab(S, x, 1.86, w, 0.16, -0.05, 0.26, old);
        }
        // sides of the front, which is four metres deep, with a walkway behind the parapet
        for (const z of [cz - half, cz + half]) {
            const g = z < cz;
            S.wall(...(g ? [fx, z, 40, z] : [40, z, fx, z]), sink, F + 15.35, 4, stone);
            S.wall(...(g ? [fx, z, 40, z] : [40, z, fx, z]), F + 15.35, F + TOP, 4, old);
            S.box((40 + fx) / 2, F + 15.27, z + (g ? -0.05 : 0.05), fx - 40, 0.2, 0.2, 4, old);
            S.box((40 + fx) / 2, F + 15.3, g ? z + 2.4 : z - 2.4, fx - 40, 3.4, 4.7, 4, old);
            S.box((40 + fx) / 2, F + 18.7, g ? z + 0.2 : z - 0.2, fx - 40, TOP - 18.7, 0.4, 4, old);
        }
    }
    {   // round window: a carved ring, a deep funnel, glass with spokes
        const seg = 48, p = (r, t, z) => new THREE.Vector3(Math.cos(t) * r, RY + Math.sin(t) * r, z).applyMatrix4(m).toArray();
        for (let i = 0; i < seg; i++) {
            const a = i / seg * Math.PI * 2, e = (i + 1) / seg * Math.PI * 2;
            const ring = (r0, z0, r1, z1, col) => S.quad(p(r0, a, z0), p(r0, e, z0), p(r1, e, z1), p(r1, a, z1), [i / 8, 0], [(i + 1) / 8, 0], [(i + 1) / 8, 0.3], [i / 8, 0.3], col);
            ring(2.02, 0.12, RIM, 0.1, pale);
            ring(2.12, 0, 2.02, 0.12, stone);
            ring(RIM, 0.1, 1.7, -0.25, old);
            ring(1.7, -0.25, 1.5, -0.5, stone);
            ring(1.5, -0.5, 1.22, -1.1, i % 2 ? pale : worn);
            ring(1.22, -1.1, 1.1, -1.1, pale);
            ring(1.1, -1.1, GLASS, -1.5, stone);
            S.add(new THREE.DodecahedronGeometry(0.12).translate(Math.cos(a) * 2.12, RY + Math.sin(a) * 2.12, 0.05), m, worn, 2);
        }
        D.add(new THREE.CircleGeometry(GLASS + 0.05, 32).translate(0, RY, -1.48), m, [0.42, 0.5, 0.53]);
        for (const [r, w] of [[0.36, 0.045], [0.98, 0.05]]) D.add(new THREE.TorusGeometry(r, w, 5, 28).translate(0, RY, -1.45), m, dark);
        for (let i = 0; i < 8; i++) D.add(new THREE.BoxGeometry(0.62, 0.07, 0.06).translate(0.67, 0, 0).rotateZ(i * Math.PI / 4 + 0.2).translate(0, RY, -1.45), m, dark);
        // carved arms over it, breaking the string course
        const arms = new THREE.Shape([V(-0.36, 15.6), V(-0.44, 15.1), V(-0.3, 14.75), V(0, 14.55), V(0.3, 14.75), V(0.44, 15.1), V(0.36, 15.6), V(0, 15.75)]);
        plate(S, arms, 0, 0.26, old);
        plate(S, new THREE.Shape([V(-0.22, 15.4), V(-0.22, 15.0), V(0, 14.8), V(0.22, 15.0), V(0.22, 15.4)]), 0.26, 0.08, worn);
    }
    {   // porch: a coffered barrel vault two metres deep with a shell niche on each side, and the door at the back
        const rim = new THREE.Shape(hall(AW + 0.5, SPRING, 1.9).getPoints(20));
        rim.holes.push(hall(AW, SPRING, 1.9));
        plate(S, rim, 0, 0.05, stone);
        for (const x of [-1, 1]) {
            slab(S, x * (AW + 0.28), -0.6, 0.56, 2.55, 0, 0.12, stone);
            slab(S, x * (AW - 0.02), SPRING - 0.2, 0.34, 0.2, -IN, IN + 0.12, pale);
        }
        const ribs = 9, rings = 4;
        const v = (r, i, z) => new THREE.Vector3(-Math.cos(i / ribs * Math.PI) * r, SPRING + Math.sin(i / ribs * Math.PI) * r, z).applyMatrix4(m).toArray();
        for (let i = 0; i < ribs * 2; i++) {
            const a = i / 2, e = a + 0.5;
            S.quad(v(AW + 0.16, a, -IN), v(AW + 0.16, e, -IN), v(AW + 0.16, e, 0), v(AW + 0.16, a, 0), [0, 0], [0.1, 0], [0.1, 0.5], [0, 0.5], worn);
            S.quad(v(AW, a, -0.01), v(AW, e, -0.01), v(AW + 0.17, e, -0.01), v(AW + 0.17, a, -0.01), [0, 0], [0.1, 0], [0.1, 0.05], [0, 0.05], stone);
        }
        const bar = (i, z, w, d) => {
            const t = i / ribs * Math.PI;
            S.add(new THREE.BoxGeometry(0.18, w, d).translate(-AW - 0.09, 0, 0).rotateZ(-t).translate(0, SPRING, z), m, stone, 4);
        };
        for (let i = 0; i <= ribs; i++) bar(i, -IN / 2, 0.16, IN);
        for (let j = 0; j <= rings; j++) for (let i = 0; i < ribs; i++) bar(i + 0.5, -0.08 - j * (IN - 0.16) / rings, 0.76, 0.16);
        for (let j = 0; j < rings; j++) for (let i = 0; i < ribs; i++) {               // a rose in every coffer
            const t = (i + 0.5) / ribs * Math.PI;
            S.add(new THREE.DodecahedronGeometry(0.075).translate(-Math.cos(t) * (AW + 0.1), SPRING + Math.sin(t) * (AW + 0.1), -0.31 - j * (IN - 0.16) / rings), m, stone, 2);
        }
        for (const x of [-1, 1]) {
            const n = new THREE.Matrix4().makeRotationY(-x * Math.PI / 2).setPosition(x * AW, 0, -IN / 2).premultiply(m);
            const s = new THREE.Shape([V(-IN / 2, -0.6), V(IN / 2, -0.6), V(IN / 2, SPRING), V(-IN / 2, SPRING)]), h = hall(0.55, 4.0, 2.1);
            s.holes.push(h);
            S.add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -0.3), n, stone, 4);
            S.add(new THREE.PlaneGeometry(1.3, 3).translate(0, 3.4, -0.29), n, worn, 4);
            S.add(new THREE.BoxGeometry(1.3, 0.14, 0.16).translate(0, 2.05, 0.06), n, stone, 4);
            for (let i = 0; i < 7; i++) S.add(new THREE.CylinderGeometry(0.035, 0.06, 0.45, 5).translate(0, 0.26, 0).rotateZ((i - 3) * 0.46).translate(0, 4.02, -0.24), n, pale, 4);
        }
        // back wall, door frame, bracket without its statue
        const back = new THREE.Shape(hall(AW + 0.16, SPRING, -0.6).getPoints(20));
        back.holes.push(new THREE.Path([V(-1.22, 0.64), V(-1.22, 4.35), V(1.22, 4.35), V(1.22, 0.64)]));
        plate(S, back, -IN - 0.3, 0.3, stone);
        slab(S, 0, 4.35, 2.8, 0.22, -IN, 0.06, pale);
        slab(S, 0, 4.57, 3.2, 0.12, -IN, 0.22, pale);
        slab(S, 0, 4.69, 3.4, 0.1, -IN, 0.3, pale);
        S.add(new THREE.SphereGeometry(0.28, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, 5.6, -IN + 0.05), m, pale, 4);
        const [u0, u1, v0, v1] = tileUV('panelled');
        for (const x of [-1, 1]) {                       // both leaves stand open against the wall of the church
            const g = new THREE.PlaneGeometry(1.22, 3.68), uv = g.attributes.uv;
            for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
            O.add(g.rotateY(-x * Math.PI / 2).translate(x * 1.2, 2.49, -IN - 0.92), m, [0.2, 0.13, 0.1]);
        }
        slab(S, 0, -0.6, AW * 2, 1.24, -IN - 0.3, 1.2, pale);                              // threshold and steps
        slab(S, 0, -0.6, AW * 2, 1.03, -1.1, 0.35, pale);
        slab(S, 0, -0.6, AW * 2, 0.82, -0.75, 0.75, pale);
        slab(S, 0, -0.6, AW * 2 + 1.1, 0.72, 0, 0.4, pale);
    }

    // --- terrace between the front and the wing: carved door hood, shuttered window, balustrade on top
    {
        const zs = 22.25, zn = cz + half, top = F + 12.75, x = fx - 0.05, zc = (zn + zs) / 2, y = h => F + h;
        S.box((34.2 + x) / 2, sink, zc, x - 34.2, top - sink, zs - zn, 4, worn);
        S.box((34.2 + x) / 2, top - 0.1, zc, x - 34.2 + 0.4, 0.22, zs - zn + 0.4, 4, old);
        const rail = (ax, az, bx, bz) => {
            const l = Math.hypot(bx - ax, bz - az), a = Math.atan2(az - bz, bx - ax), n = Math.round(l / 0.28);
            S.box((ax + bx) / 2, top + 0.95, (az + bz) / 2, l + 0.3, 0.16, 0.34, 4, old, a);
            S.box((ax + bx) / 2, top + 0.1, (az + bz) / 2, l + 0.3, 0.14, 0.3, 4, old, a);
            for (let i = 0; i <= n; i++) {
                const t = i / n, post = i % 10 === 0 || i === n, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
                if (post) S.box(px, top + 0.1, pz, 0.36, 0.95, 0.36, 4, old, a);
                else S.prism(px, top + 0.22, pz, 0.075, 0.075, 0.74, 5, 4, old, 0, false);
            }
        };
        rail(x - 0.1, zn + 0.25, x - 0.1, zs - 0.15);
        rail(34.4, zs - 0.15, x - 0.1, zs - 0.15);
        S.box(x, y(10.4), zc, 0.1, 1.5, 1.2, 4, old);
        D.box(x + 0.03, y(10.6), zc, 0.08, 1.0, 0.75, 1, dark);
        S.box(x, y(5.75), zc, 0.1, 2.6, 1.55, 4, stone);
        const [u0, u1, v0, v1] = tileUV('persiana'), brown = [0.42, 0.26, 0.17];
        O.quad([x + 0.08, y(6), zc + 0.5], [x + 0.08, y(6), zc - 0.5], [x + 0.08, y(8.1), zc - 0.5], [x + 0.08, y(8.1), zc + 0.5], [u0, v0], [u1, v0], [u1, v1], [u0, v1], brown);
        const [a0, a1, b0, b1] = tileUV('panelled');
        S.box(x, y(0), zc, 0.3, 4.3, 2.0, 4, stone);
        O.quad([x + 0.17, y(0.15), zc + 0.62], [x + 0.17, y(0.15), zc - 0.62], [x + 0.17, y(3.2), zc - 0.62], [x + 0.17, y(3.2), zc + 0.62], [a0, b0], [a1, b0], [a1, b1], [a0, b1], [0.36, 0.24, 0.18]);
        for (const d of [-0.86, 0.86]) S.box(x + 0.2, y(0), zc + d, 0.24, 3.5, 0.3, 4, pale);
        for (const [h, w, d] of [[3.5, 2.05, 0.4], [3.75, 1.9, 0.25], [4.2, 2.2, 0.55], [4.35, 2.5, 0.8]]) S.box(x + d / 2, y(h), zc, d, h === 3.75 ? 0.45 : 0.18, w, 4, old);
    }

    // --- bell tower on the south corner of the front
    {
        const tx = 41.35, tz = 17.15, w = 4.6, y = h => F + h, cream = rgb('#efe0c8'), dusk = rgb('#5f5444'), P4 = Math.PI / 4;
        S.box(tx, y(15.3), tz, w, 6.2, w, 4, cream);
        const band = (h, o, t = 0.18) => S.box(tx, y(h), tz, w + o, t, w + o, 4, old);
        band(20.0, 0.3); band(21.4, 0.3);
        const side = i => new THREE.Matrix4().makeRotationY(i * Math.PI / 2).setPosition(tx, F, tz);
        for (let i = 0; i < 4; i++) {
            const s = new THREE.Shape([V(-w / 2, 21.5), V(w / 2, 21.5), V(w / 2, 25.6), V(-w / 2, 25.6)]), n = side(i);
            const h = hall(0.72, 23.45, 21.75);
            s.holes.push(h);
            S.add(new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, w / 2 - 0.35), n, cream, 4);
            S.add(new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, w / 2 - 0.7), n, dusk, 4);
            const e = new THREE.Shape(hall(0.92, 23.45, 23.45).getPoints(14));
            e.holes.push(hall(0.72, 23.45, 23.45));
            S.add(new THREE.ExtrudeGeometry(e, { depth: 0.1, bevelEnabled: false }).translate(0, 0, w / 2), n, stone, 4);
            for (const x of [-1, 1]) S.add(new THREE.BoxGeometry(w / 2 - 0.62, 0.16, 0.16).translate(x * (w / 4 + 0.38), 23.4, w / 2 + 0.06), n, old, 4);
            // balustrade over the cornice, with stone balls on its posts
            S.add(new THREE.BoxGeometry(w + 0.5, 0.14, 0.28).translate(0, 26.98, w / 2 + 0.1), n, old, 4);
            for (let j = 0; j < 15; j++) S.add(new THREE.CylinderGeometry(0.06, 0.08, 0.56, 5).translate((j - 7) * 0.3, 26.65, w / 2 + 0.1), n, cream, 4);
            for (const x of [-w / 2 - 0.1, 0]) {
                S.add(new THREE.BoxGeometry(0.36, 0.75, 0.36).translate(x, 26.75, w / 2 + 0.1), n, cream, 4);
                S.add(new THREE.SphereGeometry(0.2, 10, 8).translate(x, 27.36, w / 2 + 0.1), n, old, 2);
            }
        }
        S.box(tx, y(25.3), tz, w - 0.8, 0.2, w - 0.8, 4, dusk);
        D.box(tx, y(21.52), tz, w - 1.4, 0.04, w - 1.4, 1, [0.12, 0.1, 0.08]);
        for (const [h, o] of [[25.55, 0.25], [25.8, 0.55], [26.08, 0.9]]) S.box(tx, y(h), tz, w + o, 0.29, w + o, 4, h === 25.8 ? stone : old);
        D.prism(tx, y(22.3), tz, 0.52, 0.42, 0.25, 14, 1, [0.16, 0.2, 0.15], 0, false);
        D.prism(tx, y(22.55), tz, 0.42, 0.24, 0.6, 14, 1, [0.16, 0.2, 0.15]);
        D.box(tx, y(23.2), tz, 0.22, 0.3, w - 0.8, 1, [0.12, 0.08, 0.05]);
        // eight-sided drum with a ball on each corner, low dome and its tip
        const t8 = Math.PI / 8;
        S.prism(tx, y(26.3), tz, 1.95, 1.95, 1.75, 8, 4, cream, t8);
        S.prism(tx, y(28.05), tz, 2.12, 2.12, 0.18, 8, 4, old, t8);
        for (let i = 0; i < 8; i++) {
            const a = t8 + i * P4, q = [tx + Math.cos(a) * 1.95, tz + Math.sin(a) * 1.95];
            S.prism(q[0], y(28.23), q[1], 0.13, 0.1, 0.22, 6, 4, old);
            S.add(new THREE.SphereGeometry(0.17, 8, 6), new THREE.Matrix4().makeTranslation(q[0], y(28.6), q[1]), old, 2);
        }
        for (const [h, r, r1, d] of [[28.23, 1.85, 1.6, 0.55], [28.78, 1.6, 1.05, 0.6], [29.38, 1.05, 0.25, 0.4]]) S.prism(tx, y(h), tz, r, r1, d, 8, 4, worn, t8);
        S.prism(tx, y(29.78), tz, 0.2, 0.1, 0.4, 8, 4, old);
        S.add(new THREE.SphereGeometry(0.2, 10, 8), new THREE.Matrix4().makeTranslation(tx, y(30.3), tz), old, 2);
        D.box(tx + 0.5, y(29.4), tz + 0.6, 0.04, 4, 0.04, 1, dark);
    }

    // The outline stops feet, except in the porch
    const { line } = ground(world, group), o = pts.map(local);
    o.forEach((a, i) => {
        const e = o[(i + 1) % o.length], cut = Math.abs(a[1] - e[1]) > 15 && a[0] > 40, at = z => a[0] + (e[0] - a[0]) * (z - a[1]) / (e[1] - a[1]), d = Math.sign(e[1] - a[1]) * AW;
        if (cut) { line(...a, at(cz - d), cz - d); line(at(cz + d), cz + d, ...e); } else line(...a, ...e);
    });
    group.userData.floor = F + 0.64;                     // of the church, at the height of the threshold

    group.add(finer(S.mesh(materials.stone)), R.mesh(materials.rubble), T.mesh(materials.tiles), O.mesh(materials.openings, false), D.mesh(materials.dark, false));
    return group;
}
