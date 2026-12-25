// Sant Pere parish church, modelled by hand on its real outline from photographs:
// flat west front with a deep rose window and corner turrets, tall arcades between the
// buttresses, octagonal bell tower with a stepped roof. TALL stretches it to the surveyed heights:
// nave 22.5 m, chapels 9 m, sacristy 7.5 m, tower 39 m.
import * as THREE from 'three';
import { Mesher, finer, rgb } from './build.js';
import { toPoints } from './world.js';

const STONE = '#f0d3a0';
const TALL = 1.25;

export function buildChurch(world, materials) {
    const b = world.data.buildings.find(k => k.k === 'church');
    const pts = toPoints(b.p);
    for (let i = 0; i < pts.length; i++) {
        const q = pts[(i + 1) % pts.length];
        world.addLine(pts[i][0], pts[i][1], q[0], q[1]);
    }

    // Local frame: x runs from the front (west) to the apse, z towards the south, origin at the front's south corner.
    const angle = Math.atan2(15.12, 47.99);
    const group = new THREE.Group();
    const ox = -130.4, oz = -66.0;
    const floor = Math.min(...pts.map(p => world.height(p[0], p[1])));
    const front = world.height(ox - 3, oz - 8);
    group.position.set(ox, front, oz);
    group.rotation.y = angle;
    group.scale.y = TALL;
    const sink = floor - front - 1.5;

    const S = new Mesher(), T = new Mesher(), D = new Mesher(), O = new Mesher();
    const c = rgb(STONE), pale = rgb('#f8e6c2'), dark = rgb('#a98a5c'), shadow = rgb('#b89c70');
    const WID = 21.4, LEN = 45, H = 17.6, EAVES = 15.9, LOW = 7.4;
    const REC = 2.7;                            // depth of the arcades
    const k = 4;

    // --- west front
    const f = -0.6;                             // front plane
    const seg = 40, cy = 11.9, cz = -WID / 2, R = 3.0, r = 1.35, deep = 1.7;
    const face = new THREE.Shape([[-WID, sink], [0, sink], [0, H], [-WID, H]].map(p => new THREE.Vector2(...p)));
    face.holes.push(new THREE.Path().absellipse(cz, cy, R, R / TALL, 0, Math.PI * 2, true));
    const west = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)).setPosition(f, 0, 0);
    S.add(new THREE.ShapeGeometry(face, seg), west, c, k);
    // Splayed opening and tracery of the rose window
    for (let i = 0; i < seg; i++) {
        const a = i / seg * Math.PI * 2, e = (i + 1) / seg * Math.PI * 2;
        const p = (rad, t, x) => [f + x, cy + Math.sin(t) * rad / TALL, cz + Math.cos(t) * rad];
        const ring = (r0, x0, r1, x1, col) => S.quad(p(r0, a, x0), p(r0, e, x0), p(r1, e, x1), p(r1, a, x1), [i / 6, 0], [(i + 1) / 6, 0], [(i + 1) / 6, 0.4], [i / 6, 0.4], col);
        ring(R + 0.45, -0.16, R, -0.16, pale);
        ring(R + 0.45, 0, R + 0.45, -0.16, pale);
        ring(R, -0.16, R - 0.35, 0.35, c);
        ring(R - 0.35, 0.35, R - 0.5, 0.35, pale);
        ring(R - 0.5, 0.35, r, deep, c);
        ring(r, deep, r * 0.86, deep, pale);
    }
    const disc = new THREE.CircleGeometry(r, 24);
    D.add(disc, west.clone().setPosition(f + deep + 0.12, cy, cz).multiply(new THREE.Matrix4().makeScale(1, 1 / TALL, 1)), [0.02, 0.025, 0.035]);
    for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const m = new THREE.Matrix4().makeScale(1, 1 / TALL, 1).multiply(new THREE.Matrix4().makeRotationX(a)).setPosition(f + deep, cy, cz);
        S.add(new THREE.BoxGeometry(0.1, r * 0.8, 0.09).translate(0, r * 0.52, 0), m, pale, k);
        S.add(new THREE.TorusGeometry(0.19, 0.045, 5, 10).rotateY(Math.PI / 2).translate(0, r * 0.8, 0), m.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 12)), pale, k);
    }
    S.add(new THREE.TorusGeometry(0.26, 0.07, 6, 14).rotateY(Math.PI / 2), new THREE.Matrix4().makeScale(1, 1 / TALL, 1).setPosition(f + deep, cy, cz), pale, k);

    // String courses and balustrade
    const band = (y, h, d) => S.box(f - d / 2 + 0.05, y, -WID / 2, d, h, WID, k, pale);
    for (const y of [4.9, 9.0, 13.9]) band(y, 0.22, 0.28);
    band(H - 0.35, 0.35, 0.45);
    S.box(f + 0.15, H + 0.85, -WID / 2, 0.42, 0.2, WID, k, pale);
    for (let z = -WID + 1.5; z < -1.3; z += 0.62) S.box(f + 0.15, H, z, 0.2, 0.86, 0.22, k, pale);
    S.wall(f + 1.3, 0, f + 1.3, -WID, EAVES - 1, H, k, c);          // back of the raised front

    // Corner turrets
    for (const z of [-0.2, -WID + 0.2]) {
        S.prism(f + 0.5, sink, z, 1.4, 1.35, H - sink + 0.1, 8, k, c, Math.PI / 8);
        for (const y of [4.9, 9.0, 13.9, H - 0.3]) S.prism(f + 0.5, y, z, 1.5, 1.5, 0.24, 8, k, pale, Math.PI / 8);
        for (let i = 0; i < 8; i++) {
            const a = (i + 0.5) * Math.PI / 4;
            S.box(f + 0.5 + Math.cos(a) * 1.2, H, z + Math.sin(a) * 1.2, 0.26, 1.0, 0.26, k, pale, -a);
        }
        S.prism(f + 0.5, H + 0.95, z, 1.42, 1.42, 0.22, 8, k, pale, Math.PI / 8);
    }

    // Portal: pointed hood, small niche, wooden doors, steps
    const lower = new THREE.Matrix4().makeScale(1, 1 / 1.12, 1);     // keeps the arches from getting too steep
    portal(S, D, O, west.clone().setPosition(f, 0, cz).multiply(lower), pale, c, k, 0);
    S.box(f - 1.2, -0.5, cz, 2.2, 0.62, 5.4, k, pale);
    S.box(f - 1.9, -0.6, cz, 2.6, 0.5, 6.4, k, pale);

    // --- long sides: chapels below, tall arches between buttresses above
    const bays = 7, bay = (LEN - 1.2) / bays;
    for (const side of [1, -1]) {
        const z0 = side > 0 ? 0 : -WID;
        const inner = z0 - side * REC;
        const out = side > 0
            ? new THREE.Matrix4().setPosition(0, 0, z0)
            : new THREE.Matrix4().makeRotationY(Math.PI).setPosition(LEN + 0.6, 0, z0);
        const wall = (z, y0, y1, col) => (side > 0 ? S.wall(0, z, LEN, z, y0, y1, k, col) : S.wall(LEN, z, 0, z, y0, y1, k, col));
        wall(z0, sink, LOW, c);
        wall(inner, LOW, EAVES, shadow);
        S.box(LEN / 2, LOW - 0.12, z0 - side * REC / 2 + side * 0.12, LEN, 0.24, REC, k, pale);
        S.box(LEN / 2, EAVES - 0.2, z0 - side * REC / 2, LEN, 0.2, REC, k, shadow);
        // Arcade: one wall with seven round-headed openings
        const s = new THREE.Shape([[0.6, LOW], [LEN, LOW], [LEN, EAVES], [0.6, EAVES]].map(p => new THREE.Vector2(...p)));
        const rad = bay / 2 - 0.55;
        for (let i = 0; i < bays; i++) {
            const m = 0.9 + bay * (i + 0.5);
            const h = new THREE.Path();
            h.moveTo(m - rad, LOW + 0.12);
            h.lineTo(m - rad, EAVES - rad - 0.7);
            h.absarc(m, EAVES - rad - 0.7, rad, Math.PI, 0, true);
            h.lineTo(m + rad, LOW + 0.12);
            h.closePath();
            s.holes.push(h);
        }
        S.add(new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -0.5), out, c, k);
        for (let i = 0; i <= bays; i++) {
            const m = 0.9 + bay * i;
            const x = side > 0 ? m : LEN + 0.6 - m;
            S.box(Math.min(Math.max(x, 0.8), LEN - 0.5), LOW, z0 - side * REC / 2, 1.0, EAVES - LOW - 0.1, REC, k, c);
        }
        for (let i = 0; i < bays; i++) {          // small round chapel windows
            const x = 0.9 + bay * (i + 0.5);
            const m = side > 0 ? new THREE.Matrix4().setPosition(x, LOW - 2, z0 + 0.03) : new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x, LOW - 2, z0 - 0.03);
            D.add(new THREE.CircleGeometry(0.42, 16), m, [0.03, 0.03, 0.04]);
            S.add(new THREE.TorusGeometry(0.5, 0.1, 6, 18), m, pale, k);
        }
    }

    // --- low rooms around the apse, with the bell tower rising from them
    const apse = [[LEN, 0], [LEN + 5.6, -2.2], [LEN + 8.4, -7], [LEN + 8.4, -WID + 7], [LEN + 5.6, -WID + 2.2], [LEN, -WID]];
    for (let i = 0; i + 1 < apse.length; i++) S.wall(...apse[i], ...apse[i + 1], sink, LOW, k, c);
    const tip = [LEN - 0.2, LOW + 1.6, -WID / 2];
    for (let i = 0; i + 1 < apse.length; i++) {
        const [x0, z0] = apse[i], [x1, z1] = apse[i + 1];
        T.tri([x0, LOW, z0], [x1, LOW, z1], tip, [0, 0], [3, 0], [1.5, 5], [1, 1, 1]);
        S.box(x0, sink, z0, 1.1, LOW + 0.2 - sink, 1.1, k, c, i * 0.6);
    }
    S.wall(LEN, 0.02, LEN, -WID - 0.02, sink, EAVES, k, c);

    // --- low pitched roof
    const ridge = EAVES + 1.9, e = 0.35;
    for (const side of [1, -1]) {
        const z = side > 0 ? e : -WID - e;
        const a = [0.2, EAVES + 0.02, z], g = [LEN + e, EAVES + 0.02, z], h = [LEN + e, ridge, -WID / 2], m = [0.2, ridge, -WID / 2];
        const uv = [[0, 0], [LEN / 1.8, 0], [LEN / 1.8, 6], [0, 6]];
        if (side > 0) T.quad(a, g, h, m, ...uv, [1, 1, 1]);
        else T.quad(g, a, m, h, ...uv, [1, 1, 1]);
        S.box(LEN / 2, EAVES - 0.25, side > 0 ? 0.1 : -WID - 0.1, LEN, 0.27, 0.5, k, pale);
    }
    S.tri([LEN + 0.02, EAVES, 0], [LEN + 0.02, EAVES, -WID], [LEN + 0.02, ridge, -WID / 2], [0, 0], [5, 0], [2.5, 0.5], c);

    // --- low building on the north side (sacristy)
    const L = p => {                          // map outline to the local frame
        const dx = p[0] - ox, dz = p[1] - oz, C = Math.cos(angle), N = Math.sin(angle);
        return [dx * C - dz * N, dx * N + dz * C];
    };
    const sac = pts.slice(0, 5).map(L);
    const box = sac.reduce((q, p) => [Math.min(q[0], p[0]), Math.max(q[1], p[0]), Math.min(q[2], p[1])], [99, -99, 0]);
    const sx = (box[0] + box[1]) / 2, sw = box[1] - box[0], sd = -WID - box[2];
    S.box(sx, sink, -WID - sd / 2, sw, 6 - sink, sd, k, c);
    T.quad([sx - sw / 2 - 0.3, 5.95, box[2] - 0.3], [sx - sw / 2 - 0.3, 7.6, -WID], [sx + sw / 2 + 0.3, 7.6, -WID], [sx + sw / 2 + 0.3, 5.95, box[2] - 0.3], [0, 0], [0, 4], [6, 4], [6, 0], [1, 1, 1]);
    for (const x of [sx - sw / 2, sx + sw / 2]) {
        S.tri([x, 6, -WID], [x, 7.6, -WID], [x, 6, box[2]], [0, 0], [0, 0.4], [2, 0], c);
        S.tri([x, 6, box[2]], [x, 7.6, -WID], [x, 6, -WID], [2, 0], [0, 0.4], [0, 0], c);
    }

    // --- bell tower
    tower(S, D, T, 51.5, -12.2, sink, c, pale, k);

    // --- south door towards the square, with the white figure in the arch
    portal(S, D, O, new THREE.Matrix4().setPosition(0.9 + bay * 2.5, 0, 0.02).multiply(lower), pale, c, k, 1);
    S.box(0.9 + bay * 2.5, sink, 1.0, 5.4, -sink + 0.1, 2.0, k, pale);

    for (const [m, mat] of [[S, 'stone'], [T, 'tiles'], [D, 'dark'], [O, 'openings']]) {
        if (!m.empty) { const q = m.mesh(materials[mat]); q.matrixAutoUpdate = true; if (mat === 'stone') finer(q); group.add(q); }
    }
    // The tower stands on the ground with its own collision outline inside the church walls.
    return group;
}

// Pointed doorway. m: x to the right, y up, z out of the wall.
function portal(S, D, O, m, pale, c, k, statue) {
    const arch = (w, h, spring) => {
        const s = new THREE.Shape();
        s.moveTo(-w, 0);
        s.lineTo(-w, spring);
        s.quadraticCurveTo(-w, h - w * 0.35, 0, h);
        s.quadraticCurveTo(w, h - w * 0.35, w, spring);
        s.lineTo(w, 0);
        s.closePath();
        return s;
    };
    const layers = [[2.25, 5.0, 3.1, 0.18], [1.95, 4.6, 3.0, 0.32], [1.65, 4.2, 2.9, 0.44]];
    for (const [w, h, sp, d] of layers) {
        const s = arch(w, h, sp);
        const i = arch(w - 0.24, h - 0.3, sp - 0.05);
        s.holes.push(new THREE.Path(i.getPoints(10)));
        S.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }), m, pale, k);
    }
    S.add(new THREE.ShapeGeometry(arch(2.0, 4.7, 3.0), 10).translate(0, 0, 0.08), m, c, k);
    const wood = new THREE.PlaneGeometry(1, 1);
    const uv = wood.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.25 + 0.05 + uv.getX(i) * 0.15, 0.02 + uv.getY(i) * 0.1);
    O.add(wood.clone().scale(1.24, 2.5, 1).translate(-0.66, 1.25, 0.1), m, [0.8, 0.7, 0.6]);
    O.add(wood.clone().scale(1.24, 2.5, 1).translate(0.66, 1.25, 0.1), m, [0.8, 0.7, 0.6]);
    S.add(new THREE.BoxGeometry(2.9, 0.22, 0.3).translate(0, 2.6, 0.15), m, pale, k);
    // Figure or shield over the lintel, finial on top
    if (statue) {
        S.add(new THREE.CylinderGeometry(0.12, 0.24, 0.95, 10).translate(0, 3.2, 0.25), m, rgb('#f3ead8'), k);
        S.add(new THREE.SphereGeometry(0.13, 10, 8).translate(0, 3.78, 0.25), m, rgb('#f3ead8'), k);
        for (const x of [-0.8, 0.8]) D.add(new THREE.CircleGeometry(0.22, 12).translate(x, 3.1, 0.1), m, [0.05, 0.04, 0.03]);
    } else {
        D.add(new THREE.CircleGeometry(0.4, 14).translate(0, 3.35, 0.1), m, [0.05, 0.04, 0.03]);
    }
    S.add(new THREE.ConeGeometry(0.22, 0.9, 6).translate(0, 5.35, 0.12), m, pale, k);
}

function tower(S, D, T, x, z, sink, c, pale, k) {
    const turn = Math.PI / 8, R = 3.7;
    const top = [22.6, 26.8];                       // tops of the belfry storeys
    S.prism(x, sink, z, R + 0.1, R + 0.05, 18.4 - sink, 8, k, c, turn);
    S.prism(x, 18.4, z, R + 0.35, R + 0.35, 0.35, 8, k, pale, turn);
    let y = 18.75, r = R;
    for (const t of top) {
        S.prism(x, y, z, r, r, t - y, 8, k, c, turn);
        S.prism(x, t, z, r + 0.32, r + 0.32, 0.32, 8, k, pale, turn);
        const flat = r * Math.cos(Math.PI / 8);
        for (let i = 0; i < 8; i++) {                // twin round-headed bell openings on each face
            const a = i * Math.PI / 4;
            const m = new THREE.Matrix4().makeRotationY(Math.PI / 2 - a).setPosition(x + Math.cos(a) * (flat + 0.03), y + 0.7, z + Math.sin(a) * (flat + 0.03));
            for (const o of [-0.62, 0.62]) {
                const w = 0.42, h = t - y - 1.5;
                const s = new THREE.Shape();
                s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h - w); s.absarc(0, h - w, w, 0, Math.PI, false); s.lineTo(-w, 0);
                D.add(new THREE.ShapeGeometry(s, 8).translate(o, 0, 0), m, [0.03, 0.025, 0.02]);
                const e = new THREE.Shape();
                e.moveTo(-w - 0.16, -0.1); e.lineTo(w + 0.16, -0.1); e.lineTo(w + 0.16, h - w); e.absarc(0, h - w, w + 0.16, 0, Math.PI, false); e.lineTo(-w - 0.16, -0.1);
                e.holes.push(new THREE.Path(s.getPoints(8)));
                S.add(new THREE.ExtrudeGeometry(e, { depth: 0.1, bevelEnabled: false, curveSegments: 8 }).translate(o, 0, -0.03), m, pale, k);
            }
        }
        y = t + 0.32;
        r -= 0.25;
    }
    // Stepped pyramid roof
    S.prism(x, y, z, r - 0.2, r - 0.35, 0.7, 8, k, c, turn);
    y += 0.7;
    S.prism(x, y, z, r - 0.15, 0.12, 4.4, 8, k, rgb('#d8ac78'), turn);
    D.box(x, y + 4.3, z, 0.06, 1.7, 0.06, 1, [0.05, 0.05, 0.05]);
    D.box(x, y + 5.3, z, 0.7, 0.06, 0.06, 1, [0.05, 0.05, 0.05]);
}
