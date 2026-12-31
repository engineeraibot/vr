// The rooms of the hotel that every guest uses: hall, lobby, stairs, first floor, corridor, attic landing, lounge and the small lobby of
// rooms 103 and 104. Where the feet stand and what stops them is here; the rooms themselves are in lobby.js and upstairs.js.
import * as THREE from 'three';
import { at, back, inWing, wing, DECK, F1, FROM, G, LOUNGE, TURN, WING } from './frame.js';
import { CREAM, DARK, Rooms, WHITE } from './finishes.js';
import { demijohn, door } from './furniture.js';
import { BACK, HALL, L1, L2, LIFT, LIFTZ, RISE, SIDE, STAIR, WELL, X0, buildLobby } from './lobby.js';
import { ATTIC, HOUSE, PASSAGE, buildUpstairs } from './upstairs.js';

export function buildInside(world, hotel, materials) {
    const R = new Rooms(materials, 0.24);
    buildLobby(R); buildUpstairs(R); nook(R);
    feet(world); walls(world);
    const g = R.finish([0.4, 0.385, 0.36]);
    g.position.set(FROM[0], 0, FROM[1]); g.rotation.y = TURN;
    g.userData = { room: R, middle: at(8, -11), reach: 45 };
    return g;
}

// Behind the open doorway in the wall of the wing: olive wall, two doors of pine, round mats
const NOOK = { x0: 0.3, x1: 2.4, z: -2.6, top: G + 2.75 };
function nook(R) {
    // 105 has its own glazed door in the courtyard, that hotel.js builds; the plate hangs on the stones to the left of it
    R.on([8.6, -14.5], [8.6, -9.7]); R.number('105', 1.4 - 0.575 - 0.1, G + 1.56, 0.045); R.box('plain', 1.4 - 0.575 - 0.1, G + 1.465, 0.038, 0.04, 0.19, 0.004, [0.95, 0.9, 0.8]);      // light behind the digits: the stone is dark there
    const { x0, x1, z, top } = NOOK, W = wing, c = DARK.map(v => v * 1.55), l = x1 - x0;
    const P = [W(x0, -0.505), W(x1, -0.505), W(x1, z), W(x0, z)];
    for (const [m, y, down, col] of [['slab', G, false, [1.12, 1.12, 1.12]], ['wall', top, true, WHITE]]) { const q = P.map(([x, Z]) => [x, y, Z]); if (down) q.reverse(); R.M[m].quad(...q, ...q.map(p => [p[0] / 1.8, p[2] / 1.8]), col); }
    R.wall('wall', W(x0, z), W(x1, z), G, top, c, { skirt: CREAM }); R.put(l * 0.45, G, 0.3, 0, () => demijohn(R, 0.21));
    R.shine(0.5, top - 0.5, 0.1, 0.4, 0.8); R.shine(l - 0.5, top - 0.5, 0.1, 0.4, 0.8);
    R.wall('wall', W(x0, -0.505), W(x0, z), G, top, WHITE, { skirt: CREAM }); door(R, 1.1, G, 0.86, 2.15, { kind: 'pine', number: '103', side: 1 });
    R.wall('wall', W(x1, z), W(x1, -0.505), G, top, WHITE, { skirt: CREAM }); door(R, 1.0, G, 0.86, 2.15, { kind: 'pine', number: '104', hand: -1, side: -1 });
    R.wall('wall', W(x1, -0.505), W(x0, -0.505), G, top, WHITE, { holes: [[x1 - 1.35, G, 1.15, 2.3]] });
    for (const x of [x0 + 0.42, x1 - 0.42]) { const [X, Z] = W(x, z / 2 - 0.35); R.at = new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(X, G + 0.012, Z + 0.32); R.sign('mat', 0, 0, 0, 0.62, 0.62); }
    for (const x of [x0 + 0.55, x1 - 0.55]) { const [X, Z] = W(x, z + 0.4); R.spot(X, top, Z, 1); }
    const [X, Z] = W(1.35, -0.9); R.lamp(X, G + 1.7, Z, [0.86, 0.95, 1.05], 1.4, 0.9);
}

// Every surface one can stand on, in the frame of the hotel: height at (x, z), or nothing beside it
function feet(world) {
    const box = (x0, x1, z0, z1, y) => (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1 ? typeof y === 'function' ? y(x, z) : y : -Infinity;
    const up = (from, t, n, y, r) => v => y + r * Math.min(n, 1 + Math.floor((v - from) / t)), t1 = (WELL - STAIR) / 7, t2 = 2.25 / 7, A = ATTIC, H = HOUSE;
    const f1 = up(STAIR, t1, 8, G, RISE), f2 = up(5.85, t2, 8, L1, RISE), f3 = up(-WELL, t1, 8, L2, RISE), a1 = up(HALL, (A.turn - HALL) / (A.low - 1), A.low, F1, A.rise), y1 = F1 + A.low * A.rise, a2 = up(-A.turn, (A.turn - A.top) / (A.high - 1), A.high, y1, A.rise);
    world.levels.push(
        box(5.3, 9.2, HALL, 0.05, G), box(X0, STAIR, BACK - 0.55, HALL, G), box(STAIR, LIFT, BACK, HALL, G),
        box(STAIR, WELL, -5.85, HALL, x => f1(x)), box(WELL, SIDE, -5.85, HALL, L1), box(WELL, SIDE, -8.1, -5.85, (x, z) => f2(-z)), box(WELL, SIDE, BACK, -8.1, L2), box(STAIR, WELL, BACK, -8.1, x => f3(-x)),
        box(X0, STAIR, BACK, HALL, F1), box(STAIR, LIFT, -5.85, HALL, F1), box(SIDE, LIFT, BACK, HALL, F1), box(1.5, X0, BACK, -7.9, F1),
        box(A.x0, A.x1, HALL, A.turn, (x, z) => a1(z)), box(A.x0, A.x3, A.turn, A.front, y1), box(A.x2 - 0.05, A.x3, A.top, A.turn, (x, z) => a2(-z)), box(A.x0, A.x3, A.back, A.top, DECK),
        box(H.x0, H.x1, H.z1 - 0.6, H.z0, LOUNGE), box(H.door - 0.6, H.door + 0.6, H.z0, H.z0 + 0.32, (LOUNGE + F1) / 2), box(H.door - 0.6, H.door + 0.6, H.z0 + 0.32, BACK, F1),
        box(LIFT, LIFT + 1.6, LIFTZ - 0.7, LIFTZ + 0.7, G), box(LIFT, LIFT + 1.6, LIFTZ - 0.7, LIFTZ + 0.7, F1),
        (x, z) => {
            const [a, o] = inWing(x, z), p = PASSAGE;
            if (z < BACK && a <= p.end && o < p.near + 0.05 && o > p.far - 0.05) return a < p.first ? F1 : F1 - (F1 - WING) / p.steps * Math.min(p.steps, 1 + Math.floor((a - p.first) / p.t));
            return -Infinity;
        },
        (x, z) => { const [a, o] = inWing(x, z); return a > NOOK.x0 && a < NOOK.x1 && o < 0.05 && o > NOOK.z ? G : -Infinity; });
    world.lift = { inside: (X, Z) => { const [x, z] = back(X, Z); return x > LIFT + 0.35 && x < LIFT + 1.6 && Math.abs(z - LIFTZ) < 0.7; }, half: (G + F1) / 2, low: G, high: F1, yaw: TURN + Math.PI / 2 };
    world.cuts.push([[LIFT + 0.05, LIFTZ + 0.8], [LIFT + 1.7, LIFTZ + 0.8], [LIFT + 1.7, LIFTZ - 0.8], [LIFT + 0.05, LIFTZ - 0.8]].map(p => at(...p)));
    world.cuts.push([[X0 - 0.1, -0.1], [LIFT + 0.1, -0.1], [LIFT + 0.1, -9.75], [X0 - 0.1, -9.75]].map(p => at(...p)), [[0, 0.02], [2.6, 0.02], [2.6, -2.7], [0, -2.7]].map(p => at(...wing(...p))));
}

// What stops the feet, storey by storey. A path [x, z], [x, z] ... for feet between two heights
function walls(world) {
    const run = (lo, hi, ...p) => { for (let i = 0; i + 1 < p.length; i++) world.addLine(...at(...p[i]), ...at(...p[i + 1]), lo, hi); };
    const block = (lo, hi, x, z, w, d) => run(lo, hi, [x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2], [x - w / 2, z - d / 2]);
    const O = -9, low = 3.35, A = ATTIC, H = HOUSE, S = [HOUSE.door - HOUSE.w / 2, HOUSE.door + HOUSE.w / 2], LZ = [LIFTZ - 0.45, LIFTZ + 0.45];
    // hall and lobby, with the leaves of the front door
    run(O, low, [6.36, -0.45], [6.4, -1.36]); run(O, low, [8.14, -0.45], [8.1, -1.36]);
    run(O, low, [6.31, 0], [6.31, -0.45], [5.3, -0.45], [5.3, -4.4], [5.72, -4.4], [5.72, HALL], [X0, HALL], [X0, BACK], [6.45, BACK], [6.45, -9.7]);
    run(O, low, [8.19, 0], [8.19, -0.45], [9.2, -0.45], [9.2, -4.4], [8.78, -4.4], [8.78, HALL], [9.2, HALL]); run(O, F1, [STAIR, HALL], [SIDE, HALL]);
    run(O, low, [5.3, -2.2], [6.3, -2.2]); run(O, low, [8.2, -2.2], [9.2, -2.2]); run(O, low, [6.3, -2.2], [6.1, -3.1]); run(O, low, [8.2, -2.2], [8.4, -3.1]);
    run(O, low, [7.95, -9.7], [7.95, BACK], [STAIR, BACK]); run(O, F1 - 0.2, [STAIR, BACK], [SIDE, BACK]);
    block(O, low, 5.65, -6.55, 1.1, 3.5); block(O, low, 7.05, -7.15, 0.66, 1.1); block(O, low, 8.55, -9.0, 0.9, 0.4); block(O, low, 5.5, -8.88, 0.5, 0.5); block(O, low, 10.35, -7.0, 0.8, 1.75);
    // stairs: walls, the well, and what is too low under them
    run(O, L2 - 0.2, [SIDE, HALL], [SIDE, -8.17]); run(O, L2 - 0.2, [SIDE, -9.08], [SIDE, BACK]); run(1.1, L2 + 1, [SIDE, HALL], [SIDE, BACK]);
    run(O, L1 + 0.3, [STAIR, -5.85], [WELL, -5.85]); run(1.7, L2 + 0.1, [WELL, -5.85], [WELL, -8.1]); run(O, 0.9, [WELL, -5.85], [WELL, -7.3], [SIDE, -7.3]); run(L2 - 0.1, F1 - 0.05, [STAIR, -8.1], [WELL, -8.1]);
    // hall of the lift, the cabin
    run(O, low, [SIDE + 0.15, -9.08], [SIDE + 0.15, BACK], [LIFT, BACK], [LIFT, LZ[0]]); run(O, low, [LIFT, LZ[1]], [LIFT, -5.9], [SIDE + 0.15, -5.9], [SIDE + 0.15, -8.17]);
    run(O, 6, [LIFT, LZ[0]], [LIFT, LZ[0] - 0.15], [LIFT + 1.5, LZ[0] - 0.15], [LIFT + 1.5, LZ[1] + 0.15], [LIFT, LZ[1] + 0.15], [LIFT, LZ[1]]);
    // first floor
    const f = 3.75, g = 6;
    run(f, g, [2.2, BACK], [1.5, BACK], [1.5, -7.9], [X0, -7.9], [X0, HALL], [A.x0, HALL]); run(f, g, [A.x1, HALL], [LIFT, HALL], [LIFT, LZ[1]]); run(f, g, [LIFT, LZ[0]], [LIFT, BACK], [S[1], BACK], [S[1], H.z0]);
    run(f, g, [3.27, BACK], [SIDE, BACK]); run(f, g, [SIDE, BACK], [S[0], BACK], [S[0], H.z0]);
    run(F1 - 0.35, g, [STAIR - 0.13, -8.1], [STAIR - 0.13, -5.72], [SIDE + 0.13, -5.72], [SIDE + 0.13, BACK]); run(F1 - 0.35, g, [STAIR, -8.1], [STAIR, -5.85]);
    block(f, g, 5.75, -6.35, 1, 2.9); block(f, g, 7.32, -8.7, 0.5, 0.5);
    // corridor in the wing
    const p = PASSAGE; run(3.1, g, [3.27, BACK], wing(-0.02, p.near), wing(p.end, p.near), wing(p.end, p.far), wing(-0.02, p.far), [2.2, BACK]);
    // stairs to the attic
    run(F1 - 0.1, 10, [A.x0, HALL], [A.x0, A.front], [A.x3, A.front], [A.x3, A.back]); run(DECK - 0.5, 10, [A.x3, A.back], [A.x0, A.back], [A.x0, A.top]); run(F1 - 0.1, 8.2, [A.x1, HALL], [A.x1, A.turn + 0.05]); run(6, 10, [A.x2, A.top], [A.x2, A.turn + 0.05]); run(DECK - 0.5, 10, [A.x0, A.top], [A.x1, A.top]);
    // lounge
    const a = 3.4, b = 5; run(a, b, [S[0], H.z0], [H.x0, H.z0], [H.x0, H.z1], [13.25, H.z1], [13.25, -14.5]); run(a, b, [S[1], H.z0], [H.x1, H.z0], [H.x1, H.z1], [14.35, H.z1], [14.35, -14.5]);
    for (const q of [[9.6, -10.3, 1.1, 0.8], [9.7, -11.35, 0.8, 0.8], [9.7, -12.95, 0.8, 0.8], [11.95, -10.5, 0.8, 0.8], [10.75, -10.55, 0.8, 0.8], [12.0, -12.6, 0.8, 0.8], [10.8, -12.05, 1.1, 0.8], [12.05, -13.8, 1, 0.5], [15.55, -11.5, 0.5, 2.6], [15.4, -13.45, 0.6, 0.6]]) block(a, b, ...q);
    // rooms 103 and 104
    const n = NOOK; run(O, low, wing(0.775, 0), wing(0.775, -0.5), wing(n.x0, -0.5), wing(n.x0, n.z), wing(n.x1, n.z), wing(n.x1, -0.5), wing(1.925, -0.5), wing(1.925, 0));
}
