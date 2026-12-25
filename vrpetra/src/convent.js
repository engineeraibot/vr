// Convent church of Sant Bernadí (Franciscan, begun in 1657): long plain walls, a simple stone
// front with an arched doorway, and a square bell tower. Outline and heights are surveyed:
// church 18.6 m, bell tower 30 m (LiDAR of 2024).
import * as THREE from 'three';
import { Mesher, finer, rgb } from './build.js';
import { tileUV } from './textures.js';
import { toPoints } from './world.js';

const LEN = 43.6, WID = 18.9, EAVES = 14.8, RISE = 3.65, LOW = 7.2;

export function buildConvent(world, materials) {
    const b = world.data.buildings.find(k => k.k === 'convent');
    const group = new THREE.Group();
    if (!b) return group;
    const pts = toPoints(b.p);

    // Local frame: x along the nave from the front (west) to the apse, z to the south.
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
    const stone = rgb('#ecd5a6'), pale = rgb('#f3e3c0'), rough = rgb('#ccb491'), tile = [1, 0.96, 0.93], dark = [0.02, 0.022, 0.026];

    // --- chapels and sacristy: the whole outline, lower than the nave
    const low = pts.map(local);
    low.forEach((a, i) => {
        const d = low[(i + 1) % low.length];
        R.wall(a[0], a[1], d[0], d[1], sink, LOW, 3, rough);
    });
    for (const f of THREE.ShapeUtils.triangulateShape(low.map(k => new THREE.Vector2(k[0], -k[1])), [])) {
        const v = f.map(i => [low[i][0], LOW, low[i][1]]), t = v.map(k => [k[0] / 1.8, k[2] / 1.8]);
        const up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0;
        if (up) T.tri(v[0], v[1], v[2], t[0], t[1], t[2], tile);
        else T.tri(v[0], v[2], v[1], t[0], t[2], t[1], tile);
    }

    // --- nave
    const x0 = -0.12, x1 = LEN, z0 = -0.12, z1 = WID, mid = (z0 + z1) / 2, top = EAVES + RISE;
    S.wall(x0, z0, x0, z1, sink, EAVES, 4, stone);
    R.wall(x0, z1, x1, z1, sink, EAVES, 3, rough);
    R.wall(x1, z1, x1, z0, sink, EAVES, 3, rough);
    R.wall(x1, z0, x0, z0, sink, EAVES, 3, rough);
    S.tri([x0, EAVES, z0], [x0, EAVES, z1], [x0, top, mid], [z0 / 4, 0], [z1 / 4, 0], [mid / 4, RISE / 4], stone);
    R.tri([x1, EAVES, z1], [x1, EAVES, z0], [x1, top, mid], [z1 / 4, 0], [z0 / 4, 0], [mid / 4, RISE / 4], rough);
    const o = 0.4, drop = RISE / (mid - z0) * o, L = (x1 - x0) / 1.8, W = (mid - z0 + o) / 1.8;
    T.quad([x1, EAVES - drop, z0 - o], [x0, EAVES - drop, z0 - o], [x0, top, mid], [x1, top, mid], [0, 0], [L, 0], [L, W], [0, W], tile);
    T.quad([x0, EAVES - drop, z1 + o], [x1, EAVES - drop, z1 + o], [x1, top, mid], [x0, top, mid], [0, 0], [L, 0], [L, W], [0, W], tile);
    for (const [z, d] of [[z0, -1], [z1, 1]]) S.box((x0 + x1) / 2, EAVES - 0.45, z + d * 0.12, x1 - x0, 0.32, 0.24, 4, pale);
    // buttresses and high windows on the long sides
    for (let i = 0; i < 6; i++) {
        const x = 4 + i * 7.2;
        R.box(x, sink, z0 - 0.25, 1.0, 10.6 - sink, 0.5, 3, rough);
        if (i === 5) continue;
        S.box(x + 3.6, 9.6, z0 - 0.02, 1.3, 2.3, 0.1, 4, pale);
        D.box(x + 3.6, 9.8, z0 - 0.05, 0.8, 1.9, 0.1, 1, dark);
    }

    // high plain wall that closes the nave at the east end
    R.box(x1 - 0.6, EAVES - 1, 7.5, 1.3, 4.4, 14, 3, rough);
    S.box(x1 - 0.6, EAVES + 3.4, 7.5, 1.6, 0.2, 14.3, 4, pale);

    // --- front: arched doorway with steps, round window, small gable cross
    const [u0, u1, v0, v1] = tileUV('portalWood');
    O.quad([x0 - 0.05, 0.35, mid - 2.1], [x0 - 0.05, 0.35, mid + 2.1], [x0 - 0.05, 4.6, mid + 2.1], [x0 - 0.05, 4.6, mid - 2.1], [u0, v0], [u1, v0], [u1, v1], [u0, v1], [1, 1, 1]);
    S.box(x0 - 0.5, sink, mid, 1.0, 0.36 - sink, 4.6, 4, pale);
    S.box(x0 - 0.9, sink, mid, 1.8, 0.18 - sink, 5.4, 4, pale);
    const turn = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
    S.add(new THREE.TorusGeometry(1.05, 0.16, 6, 24), turn.clone().setPosition(x0 - 0.02, 9.6, mid), pale, 4);
    D.add(new THREE.CircleGeometry(1.0, 24), turn.clone().setPosition(x0 - 0.04, 9.6, mid), dark);
    S.box(x0 + 0.3, top, mid, 0.18, 1.3, 0.18, 4, pale);
    S.box(x0 + 0.3, top + 0.75, mid, 0.18, 0.18, 0.8, 4, pale);

    // --- bell tower beside the apse
    const tx = 40.8, tz = 17.3, tw = 4.7, belfry = 20.8, tt = 25.7;
    R.box(tx, sink, tz, tw, belfry - sink, tw, 3, rough);
    S.box(tx, belfry, tz, tw + 0.4, 0.3, tw + 0.4, 4, pale);
    for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) S.box(tx + a * (tw / 2 - 0.6), belfry + 0.3, tz + d * (tw / 2 - 0.6), 1.2, tt - belfry - 0.3, 1.2, 4, stone);
    D.box(tx, belfry + 0.31, tz, tw - 1.0, 0.02, tw - 1.0, 1, [0.12, 0.1, 0.08]);
    S.box(tx, tt - 0.9, tz, tw, 0.9, tw, 4, stone);
    S.box(tx, tt, tz, tw + 0.5, 0.35, tw + 0.5, 4, pale);
    T.prism(tx, tt + 0.35, tz, tw * 0.74, 0.05, 4.0, 4, 1.8, tile, Math.PI / 4, false);
    D.prism(tx, belfry + 1.5, tz, 0.55, 0.28, 0.9, 12, 1, [0.09, 0.07, 0.03]);
    D.box(tx, belfry + 2.4, tz, 0.12, 1.2, 0.12, 1, dark);

    group.add(finer(S.mesh(materials.stone)), R.mesh(materials.rubble), T.mesh(materials.tiles), O.mesh(materials.openings, false), D.mesh(materials.dark, false));
    return group;
}
