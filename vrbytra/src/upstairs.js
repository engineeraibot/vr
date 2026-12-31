// First floor, the corridor in the wing, the stairs to the attic and the lounge beside the pool. After the films of the hotel; the doors
// of the rooms stay closed.
import * as THREE from 'three';
import { rgb } from '../../vrpetra/src/build.js';
import { F1, DECK, LOUNGE, WING, G, wing } from './frame.js';
import { BLACK, CREAM, DARK, GREIGE, IRON, OAK, WALNUT, WHITE } from './finishes.js';
import { blade, bush, branches, cordChair, cupboard, curtain, demijohn, door, extinguisher, flowers, greyChair, palm, pot, roundTable, sideboard, stool, suitcase, tucked, upDown } from './furniture.js';
import { BACK, CE, HALL, LIFT, LIFTZ, SIDE, STAIR, TOP, X0, liftFront, surround, vase } from './lobby.js';
import { archway } from './stairs.js';

const SKIRT = rgb('#a9a498'), DAY = [0.86, 0.95, 1.05], V = p => new THREE.Vector2(...p), ONE = [1, 1, 1], PASS = -7.9, END = 1.5;
export const ATTIC = { x0: 8.1, x1: 9.1, x2: 9.2, x3: 10.2, front: -1.04, turn: -1.81, top: -3.49, back: -4.365, low: 13, high: 9, rise: (DECK - F1) / 22 };
export const HOUSE = { x0: 9.07, x1: 15.7, z0: -9.9, z1: -14.03, door: 13.2, w: 1.05 };
export const PASSAGE = { near: -0.85, far: -2.1, end: 12.1, steps: 5, t: 0.29, first: 0.02 };
const roofed = z => 7.62 + (z - HOUSE.z0) * 0.265;                    // ceiling of the lounge
const eaves = z => 11.6 - (z - ATTIC.back) * 0.268;                    // and of the attic

export function buildUpstairs(R) { gallery(R); corridor(R); attic(R); lounge(R); }

function gallery(R) {
    const flat = (...q) => R.level('slab', ...q, F1, ONE, 1.8);
    flat(X0, STAIR, BACK, HALL); flat(STAIR, SIDE, -5.85, HALL); flat(SIDE, LIFT, BACK, HALL); flat(END, X0, BACK, PASS);
    R.level('wall', X0, LIFT, BACK, HALL, TOP, WHITE, 1, true); R.level('wall', END, X0, BACK, PASS, TOP, WHITE, 1, true);

    // wall with the picture, and the corridor to room 203
    R.wall('wall', [X0, HALL], [X0, PASS], F1, TOP, CREAM, { skirt: SKIRT });
    R.sign('green', 1.75, F1 + 1.45, 0.045, 1.85, 1.08); R.box('plain', 1.75, F1 + 1.42, 0.02, 1.91, 1.14, 0.035, rgb('#cbc6ba'));
    R.put(0.78, F1, 0.72, 0.5, () => greyChair(R)); R.put(2.6, F1, 0.72, -0.4, () => greyChair(R));
    R.put(1.5, F1, 0.62, 0, () => roundTable(R, 0.24, 0.42)); R.put(1.95, F1, 0.48, 0, () => { roundTable(R, 0.27, 0.55); R.put(0, 0.55, 0, 0, () => flowers(R, 0.24, rgb('#d58f86'))); });
    R.wall('wall', [X0, PASS], [END, PASS], F1, TOP, WHITE, { skirt: SKIRT });
    R.wall('wall', [END, PASS], [END, BACK], F1, TOP, WHITE); door(R, 0.55, F1, 0.88, 2.2, { number: '203', hand: -1, side: 1 });

    // rubble towards the courtyard: way into the wing, window with its curtain, way into the lounge
    const way = [2.75 - END, F1, 1.05, 2.15], window = [7.2 - END, F1, 1.25, 2.1], lounge = [HOUSE.door - SIDE, F1, HOUSE.w, 2.2];
    R.wall('rough', [END, BACK], [STAIR, BACK], F1, TOP, ONE, { holes: [way, window], k: 2.2 });
    surround(R, ...way, 0.16); surround(R, ...window, 0.16); R.reveal('rough', ...way, 0.52, ONE, { foot: false });
    extinguisher(R, 4.0 - END, F1 + 0.55, 0.09, 1.15);
    for (const e of [-1, 1]) curtain(R, window[0] + e * 0.62 - 0.2, window[0] + e * 0.62 + 0.2, F1 + 0.02, F1 + 2.6, 0.14, [0.9, 0.84, 0.74], 4);
    R.bar([window[0] - 1, F1 + 2.63, 0.14], [window[0] + 1, F1 + 2.63, 0.14], 0.014, IRON);
    R.put(window[0] + 0.12, F1, 0.5, 0, () => { for (let i = 0; i < 3; i++) { const a = i * 2.09; R.bar([Math.cos(a) * 0.17, 0.26, Math.sin(a) * 0.17], [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], 0.01, IRON); R.add('plain', new THREE.TorusGeometry(0.05, 0.008, 5, 10, 4.5).rotateY(-a).translate(Math.cos(a) * 0.2, 0.06, Math.sin(a) * 0.2), IRON); } R.add('plain', new THREE.TorusGeometry(0.18, 0.012, 5, 20).rotateX(1.57).translate(0, 0.26, 0), IRON); R.put(0, 0.26, 0, 0, () => { pot(R, 0.21, 0.24, rgb('#6e4a38')); tucked(R, [-2, 2, -0.3, 2], () => palm(R, 0.2, 1.45, 0.75, 13, rgb('#5c9a38'))); }); });
    R.on([0, 0], [1, 0]); R.lamp(7.2, F1 + 1.6, BACK + 0.45, DAY, 2.4, 1.6);
    R.wall('rough', [SIDE, BACK], [LIFT, BACK], F1, TOP, ONE, { holes: [lounge], k: 2.2 }); surround(R, ...lounge, 0.2);

    // wall with the lift
    R.wall('wall', [LIFT, BACK], [LIFT, HALL], F1, TOP, WHITE, { holes: [[LIFTZ - BACK, F1, 0.9, 2.1]], skirt: SKIRT }); liftFront(R, LIFTZ - BACK, F1);
    R.sign('small', 2.35, F1 + 1.2, 0.04, 0.55, 0.75); R.box('plain', 2.35, F1 + 1.17, 0.018, 0.61, 0.81, 0.03, IRON);
    door(R, 3.55, F1, 0.82, 2.15, { hand: -1, lock: false }); R.sign('private', 4.1, F1 + 1.6, 0.012, 0.13, 0.03);
    R.frame(); for (const [x, z] of [[13.72, -9.0], [13.72, -5.05]]) R.put(x, F1, z, 0, () => { pot(R, 0.14, 0.24, rgb('#4f3a30')); for (let i = 0; i < 11; i++) blade(R, Math.cos(i * 2.4) * 0.05, 0.22, Math.sin(i * 2.4) * 0.05, i * 2.4, 0.36 + (i % 4) * 0.06, 0.06, 1.42, 0.02, rgb('#5a8a3c').map(v => v * (0.8 + (i % 3) * 0.2))); });

    // towards the street: 202, the stairs to the attic, rubble with a niche, 201
    const at = x => LIFT - x, cut = 10.0, stairs = [(ATTIC.x0 + ATTIC.x1) / 2, F1, 0.98, 2.45];
    R.wall('wall', [cut, HALL], [X0, HALL], F1, TOP, WHITE, { holes: [[cut - stairs[0], ...stairs.slice(1)]], skirt: SKIRT });
    door(R, cut - 6.2, F1, 0.88, 2.2, { number: '202' });
    const o = cut - stairs[0]; for (const e of [-1, 1]) R.box('wood', o + e * 0.545, F1, 0, 0.11, 2.56, 0.12, OAK, 0, 1.4); R.box('wood', o, F1 + 2.45, 0, 0.98, 0.11, 0.12, OAK, 0, 1.4); R.reveal('wood', o, F1, 0.98, 2.45, 0.2, OAK, { foot: false, k: 1.4 });
    const niche = [at(11.55), F1 + 0.55, 0.95, 1.6], deep = [at(13.2), F1, 1.0, 2.3];
    R.wall('rough', [LIFT, HALL], [cut, HALL], F1, TOP, ONE, { holes: [niche, deep], k: 2.2 });
    for (const [q, d] of [[niche, 0.35], [deep, 0.45]]) { R.reveal('sand', ...q, d, ONE, { k: 1.6 }); surround(R, ...q, 0.2); }
    R.add('sand', new THREE.PlaneGeometry(niche[2], niche[3]).translate(niche[0], niche[1] + niche[3] / 2, -0.35), ONE, 0.6); R.put(niche[0] + 0.1, niche[1], -0.17, 0, () => { tucked(R, [-0.05 - niche[2] / 2, niche[2] / 2 - 0.15, -0.13, 0.5], () => vase(R, 0.62)); for (let i = 0; i < 9; i++) R.ball(Math.cos(i * 2.4) * 0.13, 0.55 + (i % 4) * 0.05, Math.sin(i * 2.4) * 0.09, 0.022, WHITE); });
    R.put(deep[0], 0, -0.45, 0, () => { door(R, 0, F1, 0.86, 2.2, { frame: true }); }); R.number('201', deep[0] + 0.62, F1 + 1.56, 0.03);

    // parapet round the well of the stairs: white outside, sandstone inside, under a rough slab of stone
    const h = F1 + 0.98, side = (a, b, c = WHITE) => R.wall('wall', a, b, F1, h, c, { skirt: SKIRT }), inner = (a, b) => R.wall('sand', a, b, CE - 0.01, h, ONE, { k: 1.6 });
    const n = -5.72, w = STAIR - 0.13, e = SIDE + 0.13;
    side([w, -8.1], [w, n]);
    side([w, n], [e, n]); side([e, n], [e, BACK]);
    // seen from inside the well
    inner([STAIR, -5.85], [STAIR, -8.1]); inner([SIDE, -5.852], [STAIR, -5.852]); inner([SIDE, BACK], [SIDE, -5.85]);
    R.wall('sand', [STAIR, -8.1], [w, -8.1], F1, h, ONE);
    R.frame();
    for (const [x0, x1, z0, z1] of [[w - 0.05, STAIR + 0.05, -8.15, n + 0.05], [STAIR + 0.05, e + 0.05, -5.9, n + 0.05], [SIDE - 0.05, e + 0.05, BACK, -5.9]]) R.box('sand', (x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0, 0.09, z1 - z0, [1.04, 1, 0.95], 0, 1.6);
    R.level('wall', STAIR, SIDE, -5.85, -5.849, CE, WHITE);
    R.put(w - 0.35, F1, -6.8, 0, () => { R.add('weave', new THREE.CylinderGeometry(0.012, 0.15, 0.95, 16, 1).translate(0, 0.475, 0), rgb('#8b7566'), 0.4); R.lamp(0, 0, 0, [0, 0, 0], 0.1); });
    for (const [x, z] of [[6.3, -5.4], [8.4, -5.4], [6.3, -7.6], [8.3, -8.6], [10.8, -5.2], [13.3, -5.5], [13.3, -7.2], [13.3, -8.7], [3.9, -8.5], [2.2, -8.5]]) R.spot(x, TOP, z, 1);
}

// Down five steps into the wing: white wall with the doors of pine, rubble with deep white windows towards the courtyard
function corridor(R) {
    const { near, far, end, steps, t, first } = PASSAGE, W = (a, o) => wing(a, o), top = 6.45, r = (F1 - WING) / steps, a0 = -0.02;
    const l = end - a0, win = [[5.4, 0.8, 4.3, 1.1], [9.0, 0.6, 4.6, 0.8]];
    // floor and ceiling follow the slant of the wing
    const quad = (m, a, b, y, down, k = 1.8) => { const P = [W(a, near + 0.02), W(b, near + 0.02), W(b, far), W(a, far)].map(([x, z]) => [x, y, z]); if (down) P.reverse(); R.M[m].quad(...P, ...P.map(p => [p[0] / k, p[2] / k]), m === 'wall' ? WHITE : ONE); };
    for (let i = 0; i < steps; i++) {
        const a = first + i * t, y = F1 - i * r;
        const [A, B] = [W(a, far), W(a, near)]; R.wall('slab', A, B, y - r, y, [0.95, 0.95, 0.95], { k: 1.8 });
        if (i < steps - 1) quad('slab', a, a + t, y - r); else quad('slab', a, end, WING);
    }
    quad('slab', a0 - 0.3, first, F1); quad('wall', a0, end, top, true);
    R.wall('wall', W(a0, near), W(a0, far), F1, top, WHITE, { holes: [[(near - far) / 2, F1, 1.05, top - F1 - 0.001]] });
    // rubble side, seen from the end to the beginning
    R.wall('rough', W(end, near), W(a0, near), WING, top, ONE, { holes: win.map(([a, w, y, h]) => [end - a, WING + 0.45, w + 0.5, 2.05]), k: 2.2 });
    for (const [a, w, y, h] of win) {
        const x = end - a, q = [x, WING + 0.45, w + 0.5, 2.05];
        R.reveal('wall', ...q, 0.345, WHITE, { m2: 'plain', col2: rgb('#bb7a58') });
        const s = new THREE.Shape([[x - q[2] / 2, q[1]], [x + q[2] / 2, q[1]], [x + q[2] / 2, q[1] + q[3]], [x - q[2] / 2, q[1] + q[3]]].map(V)); s.holes.push(new THREE.Path([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]].map(V)));
        R.add('wall', new THREE.ShapeGeometry(s).translate(0, 0, -0.343), WHITE);
        const [X, Z] = W(a, near - 0.35); R.lamp(X, y + h / 2, Z, DAY, 1.7, 1.6);
    }
    R.on(W(end, near), W(a0, near)); extinguisher(R, 0.35, WING + 0.75, 0.09, 0);
    R.wall('wall', W(a0, far), W(end, far), WING, top, WHITE, { skirt: SKIRT });
    door(R, 3.1, WING, 0.86, 2.15, { kind: 'pine', hand: -1, lock: false }); door(R, 8.7, WING, 0.86, 2.15, { kind: 'pine', number: '204', side: -1 });
    R.wall('wall', W(end, far), W(end, near), WING, top, WHITE); door(R, 0.62, WING, 0.86, 2.15, { kind: 'pine', number: '205', hand: -1, side: -1 });
    for (const a of [1.2, 3.6, 7.2, 10.9]) { const [x, z] = W(a, (near + far) / 2); R.spot(x, top, z, 0.8); }
}

function attic(R) {
    const { x0, x1, x2, x3, front, turn, top, back, low, high, rise } = ATTIC, z0 = HALL + 0.15, y1 = F1 + low * rise, w = x1 - x0, t1 = (turn - HALL) / (low - 1), t2 = (turn - top) / (high - 1), pale = [0.98, 0.98, 0.98];
    R.frame();
    // steps like the floor below, up to the front and back again
    const run = (x, z, y, n, t, dir) => { for (let i = 0; i < n; i++) { const Z = z + dir * i * t; R.put(x, 0, Z, dir > 0 ? Math.PI : 0, () => { R.add('slab', new THREE.PlaneGeometry(1, rise).translate(0, y + (i + 0.5) * rise, 0), pale, 0.55); if (i < n - 1) R.add('slab', new THREE.PlaneGeometry(1, t).rotateX(-Math.PI / 2).translate(0, y + (i + 1) * rise, -t / 2), ONE, 0.55); }); } };
    run((x0 + x1) / 2, HALL, F1, low, t1, 1); run((x2 + x3) / 2, turn, y1, high, t2, -1);
    R.level('slab', x0, x3, turn, front, y1, ONE, 1.8); R.level('slab', x0, x3, back, top, DECK, ONE, 1.8); R.level('wall', x0, x1, back, top, DECK - 0.25, WHITE, 1, true);
    R.wall('wall', [x1, top], [x0, top].slice(), DECK - 0.25, DECK, WHITE); R.wall('wall', [x0, top], [x1, top], DECK - 0.25, DECK, WHITE);
    // walls of the shaft; slats of oak on them up to a slanting rail
    const X = x3 - x0, slope = (a, b, ya, yb, topA, topB) => { const l = R.on(a, b); R.add('slats', new THREE.ShapeGeometry(new THREE.Shape([[0, ya], [l, yb], [l, topB], [0, topA]].map(V))).translate(0, 0, 0.02), ONE, 0.6); const r = Math.hypot(l, topB - topA); R.add('wood', new THREE.BoxGeometry(r, 0.03, 0.05).rotateZ(Math.atan2(topB - topA, l)).translate(l / 2, (topA + topB) / 2, 0.025), OAK, 1.2); };
    R.wall('wall', [x0, back], [x0, HALL], F1, DECK, WHITE); R.wall('wall', [x1, HALL], [x1, back], F1, DECK, WHITE);
    R.wall('wall', [x0, front], [x0, back], F1, eaves(front), WHITE, { top: eaves(back) });
    door(R, back * -1 + front - 0.45, DECK, 0.75, 2.05, { kind: 'pine', hand: -1 });
    slope([x0, front], [x0, HALL], y1, F1, y1 + 1.05, F1 + 1.05 + 0.25);
    R.wall('wall', [x3, back], [x3, front], F1, eaves(back), WHITE, { top: eaves(front) });
    door(R, 0.45, DECK, 0.75, 2.05, { kind: 'pine' });
    slope([x3, top + 0.02], [x3, front], DECK, y1, DECK + 0.95, y1 + 1.05);
    const window = [x3 - 8.76, 9.55, 1.12, 0.98];
    R.wall('wall', [x3, front], [x0, front], F1, eaves(front), WHITE, { holes: [window] }); slope([x3, front], [x0, front], y1, y1, y1 + 1.05, y1 + 1.05);
    for (const e of [-1, 0, 1]) R.box('pine', window[0] + e * 0.55, window[1] - 0.06, 0.02, e ? 0.1 : 0.12, 1.1, 0.07, ONE, 0, 1); for (const y of [-0.07, 0.95]) R.box('pine', window[0], window[1] + y, 0.02, 1.2, 0.1, 0.07, ONE, 0, 1);
    R.box('plain', window[0] + 0.02, window[1] + 0.4, 0.07, 0.02, 0.13, 0.02, IRON);
    R.lamp(8.76, 10.05, front - 0.4, DAY, 2.6, 1.8);
    R.wall('wall', [x0, back], [x3, back], DECK, eaves(back), CREAM, { skirt: SKIRT }); extinguisher(R, 1.5, DECK + 0.55, 0.09, 0.95);
    // both numbers hang on this wall, beside the corner where each door is; a red call point next to 301
    R.number('302', 0.12, DECK + 1.56); R.number('301', X - 0.12, DECK + 1.56); R.box('plain', X - 0.3, DECK + 1.2, 0.02, 0.1, 0.1, 0.035, rgb('#b3211e')); R.box('plain', X - 0.3, DECK + 1.23, 0.04, 0.06, 0.035, 0.004, WHITE);
    R.rod('plain', 1.0, DECK + 1.75, 0.09, 0.035, 0.035, 0.12, BLACK, 10); R.box('plain', 1.0, DECK + 1.86, 0.05, 0.02, 0.02, 0.1, BLACK); R.shine(1.0, DECK + 1.35, 0.1, 0.45, 0.6);
    // wall over the opening, seen from the steps
    R.wall('wall', [x0, z0], [x1, z0], F1 + 2.45, DECK - 0.2, WHITE); R.wall('wall', [x0, top - 0.01], [x3, top - 0.01], y1 - 1, DECK - 0.2, WHITE, { holes: [[(x1 - x0) / 2, y1 - 1.01, w - 0.02, DECK - 0.27 - y1 + 1]] });
    R.level('wall', x0, x1, HALL, top, DECK - 0.26, WHITE, 1, true);
    // wall between the two flights, with slats and a rail
    const mid = (a, b, s) => { const l = R.on(a, b), g = [[0, F1], [l, F1], [l, s ? DECK + 0.95 : y1 + 1.05], [0, s ? y1 + 1.05 : DECK + 0.95]]; R.add('slats', new THREE.ShapeGeometry(new THREE.Shape(g.map(V))), ONE, 0.6); };
    mid([x2, turn + 0.05], [x2, top], true); mid([x1, top], [x1, turn + 0.05], false);
    R.on([x1, turn + 0.05], [x1, top]); { const l = turn + 0.05 - top, d = DECK - y1 - 0.1, r = Math.hypot(l, d); R.add('wood', new THREE.BoxGeometry(r, 0.05, 0.17).rotateZ(Math.atan2(d, l)).translate(l / 2, (y1 + 1.05 + DECK + 0.95) / 2 + 0.02, 0.05), OAK, 1.2); }
    R.wall('slats', [x1, turn + 0.05], [x2, turn + 0.05], y1, y1 + 1.05, ONE, { k: 0.6 }); R.wall('slats', [x2, top], [x1, top], DECK - 0.3, DECK + 0.95, ONE, { k: 0.6 });
    // black bars above the first flight
    R.frame(); for (const y of [0.06, 0.98]) R.bar([x0 + 0.02, DECK + y, top + 0.02], [x1, DECK + y, top + 0.02], 0.014, BLACK); for (let i = 0; i <= 9; i++) R.bar([x0 + 0.03 + i * (w - 0.04) / 9, DECK - 0.05, top + 0.02], [x0 + 0.03 + i * (w - 0.04) / 9, DECK + 0.98, top + 0.02], 0.008, BLACK);
    // sloping ceiling on beams of pine
    R.patch('wall', (u, v) => { const z = back + (front - back) * v; return [x0 + X * u, eaves(z), z]; }, 1, 6, WHITE, [9, 0, -2.5]);
    for (let i = 0; i < 5; i++) { const z = (back + front) / 2, l = Math.hypot(front - back, eaves(back) - eaves(front)); R.add('pine', new THREE.BoxGeometry(0.09, 0.15, l).rotateX(Math.atan(0.268)).translate(x0 + 0.21 + i * 0.42, eaves(z) - 0.08, z), [0.9, 0.82, 0.72], 1); }
    // fern in a white basket on the rail at the turn
    R.put(x0 + 0.42, y1 + 1.08, front - 0.14, 0, () => tucked(R, [-0.38, 1, -1, 0.12], () => { R.rod('plain', 0, 0, 0, 0.1, 0.12, 0.24, WHITE, 12); bush(R, 0, 0.3, 0, 0.2, rgb('#4d7f42'), 60, 0.07); for (let i = 0; i < 20; i++) blade(R, Math.cos(i) * 0.1, 0.26, Math.sin(i) * 0.1, i * 2.4, 0.4, 0.07, 0.3, 1.25, rgb('#4d7f42').map(v => v * (0.7 + (i % 4) * 0.14)), 4); }));
    R.lamp(9.1, DECK - 0.6, -3.9, [1, 0.72, 0.36], 0.9, 0.9);
}

function lounge(R) {
    const { x0, x1, z0, z1, door: dx, w } = HOUSE, L = LOUNGE, yb = roofed(z0), yf = roofed(z1), l = x1 - x0;
    R.level('cotto', x0, x1, z1, z0, L, ONE, 1.7);
    R.patch('wall', (u, v) => { const z = z0 + (z1 - z0) * v; return [x0 + l * u, roofed(z), z]; }, 1, 4, WHITE, [12, 0, -12]);
    R.frame(); for (let i = 0; i < 9; i++) { const n = Math.hypot(z0 - z1, yb - yf); R.add('wood', new THREE.BoxGeometry(0.13, 0.17, n).rotateX(-Math.atan(0.265)).translate(x0 + 0.42 + i * 0.73, (yb + yf) / 2 - 0.09, (z0 + z1) / 2), [1.12, 1.1, 1.05], 1.2); }
    // rubble with the way in, two steps down, and the blind arch; a line of light along its top
    const way = [x1 - dx, L, w, F1 + 2.2 - L], N = x1 - 11.15, niche = archway(N - 0.62, N + 0.62, L + 0.02, L + 2.25, 0.34, 14, 2);
    R.wall('rough', [x1, z0], [x0, z0], L, yb - 0.3, ONE, { holes: [way, niche], k: 2.2 }); surround(R, ...way, 0.24);
    R.soffit('sand', niche, 0.36, ONE, 1.6); R.add('sand', new THREE.ShapeGeometry(new THREE.Shape(niche.map(V))).translate(0, 0, -0.36), ONE, 1.6);
    const ring = new THREE.Shape(archway(N - 0.9, N + 0.9, L + 0.02, L + 2.3, 0.6, 14, 2).map(V)); ring.holes.push(new THREE.Path(niche.map(V))); R.add('sand', new THREE.ShapeGeometry(ring).translate(0, 0, 0.014), ONE, 1.6);
    R.box('glowplain', l / 2, yb - 0.29, 0.03, l - 0.1, 0.012, 0.05, [1, 0.83, 0.5]); R.add('wall', new THREE.PlaneGeometry(l, 0.34).translate(l / 2, yb - 0.14, -0.02), WHITE);
    for (let i = 0; i < 6; i++) R.lamp(x0 + 0.6 + i * 1.1, yb - 0.32, z0 - 0.28, [1, 0.7, 0.34], 0.55, 1.1);
    const r = (F1 - L) / 2, deep = [[z0, L, 0], [z0 + 0.32, L + r, 1]];
    for (const [z, y] of deep) R.wall('slab', [dx + w / 2, z], [dx - w / 2, z], y, y + r, [1.02, 1.02, 1.02], { k: 1.8 });
    R.level('slab', dx - w / 2, dx + w / 2, z0, z0 + 0.32, L + r, ONE, 1.8); R.level('slab', dx - w / 2, dx + w / 2, z0 + 0.32, BACK, F1, ONE, 1.8);
    R.wall('sand', [dx - w / 2, BACK], [dx - w / 2, z0], L, F1 + 2.2, ONE, { k: 1.6 }); R.wall('sand', [dx + w / 2, z0], [dx + w / 2, BACK], L, F1 + 2.2, ONE, { k: 1.6 }); R.level('sand', dx - w / 2, dx + w / 2, z0, BACK, F1 + 2.2, [0.92, 0.92, 0.92], 1.6, true);

    // wall with the mirror
    R.wall('wall', [x0, z0], [x0, z1], L, yb, GREIGE.map(v => v * 1.12), { top: yf });
    R.box('wood', 2.2, L + 1.45, 0.03, 1.12, 0.82, 0.06, rgb('#6b4a30'), 0, 1); R.box('plain', 2.2, L + 1.55, 0.062, 0.9, 0.62, 0.004, rgb('#c7cdc8'));
    R.put(2.3, L, 0.32, 0, () => { const c = rgb('#c49a68'); R.box('wood', 0, 0.42, 0, 0.44, 0.04, 0.4, c); R.box('wood', 0, 0.28, 0, 0.4, 0.13, 0.36, c); for (const a of [-0.19, 0.19]) for (const b of [-0.17, 0.17]) R.box('wood', a, 0, b, 0.04, 0.42, 0.04, c); R.put(0, 0.46, 0, 0, () => flowers(R, 0.24, rgb('#c8502c'))); });
    // cupboard in the corner and the old suitcase
    R.frame();
    R.put(x0 + 0.55, L, z0 - 0.4, Math.PI * 0.86, () => cupboard(R, 0.92, 1.95, 0.4)); R.put(x0 + 0.38, L, -13.6, 0, () => suitcase(R));
    // armchairs round the low tables
    const spot = rgb('#c9b8a6');
    for (const [x, z, a, p] of [[9.72, -11.35, 1.75, spot], [9.75, -12.92, 1.4, spot], [11.95, -10.55, 3.5, undefined], [10.75, -10.6, 2.75, undefined], [12.0, -12.6, -1.25, spot]]) R.put(x, L, z, a, () => p ? cordChair(R, p) : cordChair(R));
    R.put(10.95, L, -12.0, 0, () => { roundTable(R, 0.38, 0.4, BLACK, rgb('#c9b08c')); R.put(0, 0.4, 0, 0, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; bush(R, Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17, 0.075, rgb('#3f6b3f'), 14, 0.06); if (i % 3 === 0) R.ball(Math.cos(a) * 0.17, 0.12, Math.sin(a) * 0.17, 0.02, rgb('#b8322c')); } for (const [x, z, h] of [[-0.05, 0, 0.14], [0.06, 0.03, 0.1], [0, -0.07, 0.17]]) R.rod('plain', x, 0, z, 0.03, 0.03, h, rgb('#e4d8bf'), 10); }); });
    R.put(10.25, L, -12.3, 0, () => { R.rod('wood', 0, 0, 0, 0.15, 0.13, 0.44, rgb('#b98f5e'), 14); R.rod('wood', 0, 0.44, 0, 0.21, 0.21, 0.04, rgb('#cda676'), 18); R.rod('plain', 0, 0.48, 0, 0.05, 0.12, 0.03, rgb('#7c8f94'), 14); });
    R.put(11.15, L, z0 + 0.02, 0, () => { R.put(0.2, 0, -0.27, 0, () => tucked(R, [-1, 1, -1, 0.22], () => demijohn(R, 0.2))); });

    // towards the pool: curtained window, cabinet with the coffee machine under a lamp, glazed door
    const pool = [13.8 - x0, L, 1.3, 2.15], win = [10.4 - x0, 4.6, 0.9, 1.2];
    R.wall('wall', [x0, z1], [x1, z1], L, yf, GREIGE.map(v => v * 1.12), { holes: [pool, win] });
    curtain(R, win[0] - 0.85, win[0] - 0.42, L + 0.03, L + 2.35, 0.13); curtain(R, win[0] + 0.42, win[0] + 0.85, L + 0.03, L + 2.35, 0.13); R.bar([win[0] - 1, L + 2.38, 0.13], [win[0] + 1, L + 2.38, 0.13], 0.014, IRON);
    R.put(3.0, L, 0.27, 0, () => sideboard(R, 0.95, 0.9, 0.42)); upDown(R, 3.0, L + 1.75); R.put(3.78, L, 0.3, 0, () => { pot(R, 0.16, 0.28, rgb('#4d5148')); bush(R, 0, 0.32, 0, 0.13, rgb('#b9b6ac'), 26, 0.09); });
    for (const e of [-1, 1]) R.box('pine', pool[0] + e * 0.71, L, 0.02, 0.12, 2.27, 0.08, ONE, 0, 1); R.box('pine', pool[0], L + 2.15, 0.02, 1.3, 0.12, 0.08, ONE, 0, 1);
    for (const e of [-1, 1]) R.put(pool[0] + e * 0.61, L, -0.4, e * 1.5, () => { for (const x of [0.045, 0.585]) R.box('pine', -e * x, 0, 0, 0.09, 2.13, 0.05, ONE, 0, 1); for (const [y, h] of [[0, 0.2], [2.03, 0.1]]) R.box('pine', -e * 0.315, y, 0, 0.5, h, 0.05, ONE, 0, 1); R.add('glowglass', new THREE.PlaneGeometry(0.46, 1.85).translate(-e * 0.315, 1.12, 0), [0.8, 0.9, 0.95]); });
    R.lamp(13.8, L + 1.3, z1 + 0.45, DAY, 2.5, 2); R.lamp(10.4, L + 1.4, z1 + 0.4, DAY, 1.7, 1);
    // bar of slats under a recess of rubble; beside it the fridge
    const bar = [2.55, L + 1.08, 2.5, 1.55];
    R.wall('wall', [x1, z1], [x1, z0], L, yf, WHITE, { top: yb, holes: [bar] });
    R.reveal('wall', ...bar, 0.14, WHITE, { foot: false }); R.add('rough', new THREE.PlaneGeometry(bar[2], bar[3]).translate(bar[0], bar[1] + bar[3] / 2, -0.13), ONE, 0.8);
    R.add('slats', new THREE.BoxGeometry(bar[2], 1.03, 0.2).translate(bar[0], L + 0.53, 0.1), ONE, 0.24); R.add('slats', new THREE.PlaneGeometry(0.42, bar[3]).translate(bar[0] + 1.03, bar[1] + bar[3] / 2, -0.09), ONE, 0.8);
    R.box('wood', bar[0], L + 1.03, 0.2, bar[2] + 0.04, 0.045, 0.52, OAK, 0, 1.4);
    R.put(bar[0] - 0.85, L + 1.08, 0.12, 0, () => { pot(R, 0.07, 0.13, WHITE); bush(R, 0, 0.2, 0, 0.1, rgb('#c4a284'), 24, 0.05); }); R.put(bar[0] + 0.6, L + 1.08, 0.15, 0, () => { R.rod('plain', 0, 0, 0, 0.07, 0.07, 0.012, CREAM, 14); R.rod('plain', 0, 0, 0, 0.008, 0.008, 0.36, CREAM, 6); R.add('plain', new THREE.CylinderGeometry(0.03, 0.05, 0.12, 12).rotateZ(1).translate(-0.05, 0.36, 0), CREAM); });
    for (const x of [-0.55, 0.5]) R.put(bar[0] + x, L, 0.72, Math.PI + x * 0.4, () => stool(R));
    R.put(0.62, L, 0.3, 0, () => { R.box('plain', 0, 0.02, 0, 0.5, 0.86, 0.5, BLACK); R.sign('drinks', 0, 0.09, 0.256, 0.42, 0.7); R.lathe('plain', 0, 0.88, 0, [[0, 0], [0.04, 0], [0.045, 0.1]], rgb('#b8653a'), 12); });
    R.on([x0, z1], [x1, z1]); extinguisher(R, l - 0.42, L + 0.75, 0.09, 0.8);
    R.lamp(12.4, L + 2.2, -12, [0.55, 0.52, 0.46], 2.4);
}
