// Ground floor: entrance hall, lobby, the stairs of marble and the small hall in front of the lift. After the films of the hotel. The
// front, the wall to the courtyard and the levels are measured; how the rooms share the space between them is read from the films.
import * as THREE from 'three';
import { rgb } from '../../vrpetra/src/build.js';
import { G, F1 } from './frame.js';
import { BLACK, CREAM, DARK, GREIGE, IRON, SAGE, STEEL, TAUPE, WALNUT, WHITE } from './finishes.js';
import { PURPLE, blade, branches, bush, candles, chesterfield, cushion, demijohn, door, extinguisher, palm, pot, spanish, tucked, woodTable } from './furniture.js';
import { archway, flight, moulding, newel, railing } from './stairs.js';

export const CE = 4.15, TOP = 7.55, RISE = (F1 - G) / 24, L1 = G + 8 * RISE, L2 = G + 16 * RISE;     // ceilings, one step, the two landings
export const X0 = 5.1, FRONT = -0.455, HALL = -4.75, BACK = -9.195, STAIR = 9.2, WELL = 11.4, SIDE = 12.5, LIFT = 14;
export const LIFTZ = -8.1;
const VEST = -2.2, H0 = 5.3, H1 = 9.2, MAHOGANY = rgb('#7a3322'), DAY = [0.86, 0.95, 1.05];

export function buildLobby(R) {
    hall(R); lobby(R); marble(R); desk(R); liftHall(R);
}

// A glazed leaf of the inner door: tall ribbed panes over a row of small ones. x from the hinge
function ribbed(R, w, h, e) {
    const c = MAHOGANY, X = v => e * v;
    for (const x of [0.05, w - 0.05]) R.box('wood', X(x), 0, 0, 0.1, h, 0.05, c, 0, 1.6);
    for (const [y, b] of [[0, 0.5], [0.72, 0.07], [h - 0.1, 0.1]]) R.box('wood', X(w / 2), y, 0, w - 0.2, b, 0.045, c, 0, 1.6);
    R.box('wood', X(0.27), 0.72, 0, 0.05, h - 0.8, 0.045, c, 0, 1.6); R.box('wood', X(0.19), h - 0.45, 0, 0.12, 0.05, 0.04, c);
    for (const x of [0.35, 0.6]) if (x < w - 0.15) R.box('wood', X(x), 0.5, 0, 0.05, 0.24, 0.04, c);
    R.box('plain', X(w / 2), 0.1, 0, w - 0.32, 0.32, 0.055, c.map(v => v * 0.8));
    R.add('glowribs', new THREE.PlaneGeometry(w - 0.2, h - 0.6).translate(X(w / 2), 0.5 + (h - 0.6) / 2, 0), [0.95, 0.97, 1], 0.5);
    for (const s of [-1, 1]) { R.box('plain', X(w - 0.05), 0.92, s * 0.03, 0.05, 0.3, 0.015, STEEL); R.box('plain', X(w - 0.05), 1.13, s * 0.04, 0.04, 0.09, 0.012, BLACK); R.box('plain', X(w - 0.12), 1, s * 0.06, 0.15, 0.02, 0.02, STEEL); }
}

function hall(R) {
    const l = H1 - H0, c = 7.25;
    R.level('lobby', H0, H1, HALL, FRONT, G, [1, 1, 1], 1.4);
    R.level('wall', H0, H1, HALL, FRONT, CE, WHITE, 1, true);
    R.wall('wall', [H1, FRONT], [H0, FRONT], G, CE, WHITE, { holes: [[H1 - c, G, 1.88, 2.96]], skirt: CREAM });
    R.wall('wall', [H0, FRONT], [H0, -4.4], G, CE, CREAM, { skirt: CREAM });
    door(R, 3.15, G, 0.9, 2.25, { number: '102', hand: -1, side: -1 });
    R.wall('wall', [H1, -4.4], [H1, FRONT], G, CE, WHITE, { skirt: CREAM });
    door(R, 1.0, G, 0.9, 2.25, { number: '101' });
    // the inner door, both leaves open towards the hall
    for (const [a, b, z] of [[H0, H1, VEST + 0.07], [H1, H0, VEST - 0.07]]) {
        const x = Math.abs(c - a); R.wall('wall', [a, z], [b, z], G, CE, WHITE, { holes: [[x, G, 1.9, 2.95]] });
        for (const e of [-1, 1]) R.box('wood', x + e * 0.99, G, 0.01, 0.1, 3.05, 0.05, MAHOGANY, 0, 1.6);
        R.box('wood', x, G + 2.95, 0.01, 1.9, 0.1, 0.05, MAHOGANY, 0, 1.6); R.reveal('wall', x, G, 1.9, 2.95, 0.14, MAHOGANY, { foot: false });
    }
    R.frame();
    for (const e of [-1, 1]) R.put(c + e * 0.9, G + 0.01, VEST - 0.07, e * 1.38, () => ribbed(R, 0.92, 2.9, -e));
    // mat, stand with the menu, coat stand, plant beside the pier
    R.box('plain', c, G, -1.35, 1.36, 0.012, 0.95, rgb('#8d7048')); R.box('plain', c, G, -1.35, 1.24, 0.014, 0.83, rgb('#ac8c5e'));
    R.put(8.75, G, -1.6, -0.7, () => { R.rod('plain', 0, 0, 0, 0.17, 0.17, 0.02, BLACK, 16); R.rod('plain', 0, 0, 0, 0.018, 0.018, 1.08, BLACK, 8); R.add('plain', new THREE.BoxGeometry(0.34, 0.46, 0.03).rotateX(-0.7).translate(0, 1.18, 0), WALNUT); R.add('plain', new THREE.BoxGeometry(0.29, 0.41, 0.034).rotateX(-0.7).translate(0, 1.182, 0.003), rgb('#efe8da')); });
    R.put(8.88, G, -2.7, 0.3, () => { R.rod('plain', 0, 0, 0, 0.022, 0.018, 1.85, IRON, 8); for (let i = 0; i < 5; i++) { const a = i * 1.257, q = r => [Math.cos(a) * r, Math.sin(a) * r]; R.bar([0, 0.25, 0], [q(0.27)[0], 0, q(0.27)[1]], 0.012, IRON); R.bar([0, 1.6, 0], [q(0.2)[0], 1.78, q(0.2)[1]], 0.011, IRON); R.ball(q(0.2)[0], 1.8, q(0.2)[1], 0.022, IRON); } });
    R.put(5.68, G, -2.72, 0, () => { pot(R, 0.2, 0.36, rgb('#d8d2c6')); R.rod('plain', 0, 0.3, 0, 0.02, 0.014, 1.25, rgb('#6d5237'), 7); for (let i = 0; i < 34; i++) blade(R, Math.cos(i) * 0.05, 0.75 + (i % 17) * 0.055, Math.sin(i) * 0.05, i * 2.4, 0.3, 0.19, 0.55, 0.45, rgb('#3f7a35').map(v => v * (0.7 + 0.5 * ((i * 5) % 7) / 7)), 3); });
    R.on([H0, FRONT], [H0, -4.4]); extinguisher(R, 2.45, G + 0.35);
    for (const [x, z] of [[6.4, -1.3], [8.1, -1.3], [6.4, -3.4], [8.1, -3.4]]) R.spot(x, CE, z, 0.8);
    R.lamp(c, 2.4, -0.7, DAY, 1.6, 0.9);

    // the wide low arch to the lobby
    const a = l => archway(5.72 - H0 + l, 8.78 - H0 + l, G, 2.8, 0.98), full = [[H0, -4.4], [H1, -4.4]], p = a(0), q = archway(H1 - 8.78, H1 - 5.72, G, 2.8, 0.98);
    R.wall('wall', ...full, G, CE, CREAM, { holes: [p] }); moulding(R, p, CREAM); R.soffit('wall', p, 0.35, CREAM);
    R.wall('wall', [H1, HALL], [X0, HALL], G, CE, CREAM, { holes: [q] }); moulding(R, q, CREAM);
    for (const [m, z] of [[p, 0], [q, 0]]) for (const e of [0, 1]) { if (m === p) R.on(...full); else R.on([H1, HALL], [X0, HALL]); const x = e ? m.at(-1)[0] + 0.1 : m[0][0] - 0.1; R.box('wall', x, G, 0.03, 0.27, 0.5, 0.12, CREAM); R.box('wall', x, G + 0.5, 0.025, 0.24, 0.04, 0.09, CREAM); }
}

function lobby(R) {
    R.level('lobby', X0, LIFT, BACK, HALL, G, [1, 1, 1], 1.4);
    R.level('wall', X0, STAIR, BACK, HALL, CE, WHITE, 1, true); R.level('wall', STAIR, SIDE, -5.85, HALL, CE, WHITE, 1, true);
    R.frame();
    for (let i = 0; i < 7; i++) R.box('wood', X0 + 0.32 + i * 0.6, CE - 0.21, (BACK + HALL) / 2, 0.11, 0.21, HALL - BACK, WALNUT, 0, 1.6);
    R.wall('wall', [X0, HALL], [X0, BACK], G, CE, GREIGE, { skirt: CREAM });
    R.sign('pale', 1.55, 2.05, 0.05, 1.3, 1.05); for (const [x, y, w, h] of [[1.55, 2.02, 1.36, 0.03], [1.55, 3.1, 1.36, 0.03], [0.88, 2.02, 0.03, 1.11], [2.22, 2.02, 0.03, 1.11]]) R.box('plain', x, y, 0.025, w, h, 0.05, rgb('#d9cdb8'));
    R.put(0.8, G, 0.7, 0.25, () => { chesterfield(R, 1.06, 1); cushion(R, 0, 0.42, -0.12, 0.46, CREAM); });
    R.put(2.58, G, 0.56, 0, () => { chesterfield(R, 1.95, 3); for (const x of [-0.5, 0.49]) cushion(R, x, 0.42, -0.1, 0.5, CREAM, -0.35, x * 0.3); });
    // rubble wall to the courtyard with its tall glazed door
    const door0 = [7.2 - X0, G, 1.5, 2.8];
    R.wall('rough', [X0, BACK], [STAIR, BACK], G, CE, [1, 1, 1], { holes: [door0], k: 2.2 });
    surround(R, ...door0, 0.2);
    extinguisher(R, 3.87, G + 0.55, 0.09, 1.0);
    R.put(3.41, G, 0.22, 0, () => { R.rod('plain', 0, 0, 0, 0.12, 0.13, 0.5, rgb('#8c8a84'), 14); for (let i = 0; i < 4; i++) { const a = i * 1.6; R.bar([Math.cos(a) * 0.05, 0.1, Math.sin(a) * 0.05], [Math.cos(a) * 0.11, 0.66, Math.sin(a) * 0.09], 0.022, BLACK); R.add('plain', new THREE.TorusGeometry(0.04, 0.009, 5, 8, 3.2).translate(Math.cos(a) * 0.11, 0.66, Math.sin(a) * 0.09), WALNUT); } });
    R.frame();
    R.put(X0 + 0.4, G, BACK + 0.32, 0, () => { pot(R, 0.21, 0.4, rgb('#7c6a55')); tucked(R, [-0.34, 1.5, -0.24, 0.62], () => palm(R, 0.38, 1.6, 0.95, 11, rgb('#41702f'))); });
    R.put(7.05, G, -7.15, 0.04, () => { woodTable(R, 0.66, 1.1, 0.46); R.put(0, 0.46, 0, 1.3, () => candles(R)); });
    R.lamp(7.2, 2.4, BACK + 0.55, DAY, 2.6, 1.7);
    for (const [x, z] of [[6.1, -6.2], [8.3, -6.2], [6.1, -8.1], [8.4, -8.3]]) R.spot(x, CE, z, 0.6);
    // console against the wall between the door and the stairs
    R.put(8.51, G, BACK + 0.22, 0, () => {
        const w = rgb('#8a5637'); R.box('wood', 0, 0.8, 0, 0.68, 0.06, 0.3, w, 0, 1.4); for (const e of [-0.27, 0.27]) R.box('wood', e, 0, 0, 0.08, 0.8, 0.22, w, 0, 1.4);
        R.put(-0.14, 0.86, 0, 0, () => tucked(R, [-0.2, 0.4, -0.19, 0.4], () => { R.lathe('plain', 0, 0, 0, [[0, 0], [0.09, 0], [0.13, 0.1], [0.13, 0.22], [0.11, 0.22]], rgb('#e9e2d4'), 16); R.box('plain', 0.02, 0.0, 0.132, 0.03, 0.22, 0.006, rgb('#c3203a')); branches(R, 0.2, 0.42, rgb('#5a3a3a'), 13, [PURPLE, rgb('#9a3f63'), rgb('#5d2246')], 0.24); bush(R, 0, 0.28, 0, 0.16, rgb('#4b5e46'), 40, 0.06); }));
        for (const [x, h] of [[0.14, 0.2], [0.25, 0.27]]) { R.rod('plain', x, 0.86, 0, 0.03, 0.012, 0.03, WALNUT, 8); R.rod('plain', x, 0.86, 0, 0.009, 0.007, h, WALNUT, 6); }
    });

    // the second arch, in front of the stairs, in a wall of sandstone
    const A = [STAIR - 0.12, BACK], B = [STAIR - 0.12, HALL], w = R.on(A, B), p = archway(0.02, w - 0.02, 2.75, 2.75, 1.02), s = new THREE.Shape([[0, CE], ...p.slice(1, -1), [w, CE]].map(q => new THREE.Vector2(...q)));
    R.add('sand', new THREE.ShapeGeometry(s), [1, 1, 1], 1.6); R.soffit('sand', p, 0.26, [1, 1, 1], 1.6); moulding(R, p.slice(1, -1), CREAM, 0.17);
    R.box('wall', w / 2, 3.68, 0.05, 0.17, 0.4, 0.14, CREAM); R.box('wall', w / 2, 4.04, 0.06, 0.22, 0.05, 0.18, CREAM);
    for (const x of [0.09, w - 0.09]) { R.box('wall', x, 2.62, 0.02, 0.18, 0.12, 0.2, CREAM); R.box('wall', x, 2.5, 0, 0.12, 0.12, 0.14, CREAM); }
    R.on([STAIR + 0.14, HALL], [STAIR + 0.14, BACK]); R.add('sand', new THREE.ShapeGeometry(s), [0.95, 0.95, 0.95], 1.6);
}

// Dressed stones round an opening in a rubble wall, in the plane of the wall
export function surround(R, x, y, w, h, b, d = 0.012, col = [1, 1, 1]) {
    for (const e of [-1, 1]) R.box('sand', x + e * (w / 2 + b / 2), y, d / 2, b, h + b * 1.3, d + 0.02, col, 0, 1.6);
    R.box('sand', x, y + h, d / 2, w, b * 1.3, d + 0.02, col, 0, 1.6);
}

// Three flights of eight steps round the well of the stairs
function marble(R) {
    const w1 = -5.85 - HALL, t1 = (WELL - STAIR) / 7, t2 = 2.25 / 7, m = 'vein';
    R.frame();
    R.put(STAIR, G, (HALL - 5.85) / 2, -Math.PI / 2, () => flight(R, -w1, 8, RISE, t1, m, { sides: [-1], under: false }));
    R.put((WELL + SIDE) / 2, L1, -5.85, 0, () => flight(R, SIDE - WELL, 8, RISE, t2, m, { sides: [-1] }));
    R.put(WELL, L2, (-8.1 + BACK) / 2, Math.PI / 2, () => flight(R, -8.1 - BACK, 8, RISE, t1, m, { sides: [-1], last: 'slab' }));
    for (const [x0, x1, z0, z1, y] of [[WELL, SIDE, -5.85, HALL, L1], [WELL, SIDE, BACK, -8.1, L2]]) { R.box(m, (x0 + x1) / 2, y - 0.034, (z0 + z1) / 2, x1 - x0 + 0.03, 0.036, z1 - z0 + 0.03, [1.04, 1.04, 1.04], 0, 1.6); R.box('wall', (x0 + x1) / 2, y - 0.22, (z0 + z1) / 2, x1 - x0, 0.186, z1 - z0, WHITE); }
    // what stands under the first flight
    const dark = new THREE.Shape([[0, G], [2.2, G], [2.2, L1 - 0.2], [0, G]].map(p => new THREE.Vector2(...p)));
    R.on([WELL, -5.852], [STAIR, -5.852]); R.add('wall', new THREE.ShapeGeometry(new THREE.Shape([[0, G], [2.2, G], [0, L1 - 0.18]].map(p => new THREE.Vector2(...p)))), DARK.map(v => v * 1.2));
    R.wall('wall', [SIDE, -5.852], [WELL, -5.852], G, L1 - 0.2, DARK);
    // walls: white towards the street, olive brown below and white above at the end, rubble towards the courtyard
    R.wall('wall', [SIDE, HALL], [STAIR, HALL], G, CE, WHITE);
    const l = R.on([SIDE, BACK], [SIDE, HALL]), V = p => new THREE.Vector2(...p), a = -8.1 - BACK, b = -5.85 - BACK, line = [[a, L2 - 0.1], [b, L1 - 0.1]], low = new THREE.Shape([[0, G], [l, G], [l, L1 - 0.1], line[1], line[0], [0, L2 - 0.1]].map(V)), up = new THREE.Shape([[0, L2 - 0.1], line[0], line[1], [l, L1 - 0.1], [l, CE], [0, CE]].map(V));
    low.holes.push(new THREE.Path([[0.12, G], [1.02, G], [1.02, G + 2.1], [0.12, G + 2.1]].map(V)));
    R.add('wall', new THREE.ShapeGeometry(low), DARK.map(v => v * 1.35)); R.add('wall', new THREE.ShapeGeometry(up), WHITE);
    R.reveal('wall', 0.57, G, 0.9, 2.1, 0.15, DARK, { foot: false });
    R.sign('bytra', 1.95, G + 1.3, 0.02, 0.62, 0.17);
    const niche = [2.75, L2 + 0.35, 0.85, 1.75], shelf = [0.62, G + 0.85, 0.9, 1.45];
    R.wall('rough', [STAIR, BACK], [SIDE, BACK], G, TOP, [1.02, 1.02, 1.02], { holes: [niche, shelf], k: 2.2 });
    for (const [x, y, w, h, d, k, c] of [[...niche, 0.34, 'sand', [1, 1, 1]], [...shelf, 0.3, 'wall', rgb('#b79a72')]]) {
        R.reveal(k, x, y, w, h, d, c); R.add(k, new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, -d), c, 1 / 1.6); surround(R, x, y, w, h, 0.13);
    }
    for (const y of [0.42, 0.86]) R.box('wood', shelf[0], shelf[1] + y, -0.15, 0.9, 0.03, 0.28, rgb('#a98358'), 0, 1);
    for (const [x, y, r, h, c] of [[-0.2, 0.89, 0.05, 0.16, '#cfc4b0'], [0.12, 0.45, 0.06, 0.13, '#d8cdb9'], [-0.15, 0.45, 0.05, 0.1, '#c6b79c'], [0.25, 0.45, 0.045, 0.18, '#8f8371']]) R.lathe('plain', shelf[0] + x, shelf[1] + y, -0.14, [[0, 0], [r, 0.01], [r * 1.1, h * 0.5], [r * 0.6, h], [r * 0.5, h]], rgb(c), 12);
    for (const x of [-0.16, 0.14]) R.box('plain', shelf[0] + x, shelf[1] + 0.01, -0.12, 0.24, 0.32, 0.03, rgb('#e8e0d0'));
    R.put(niche[0], niche[1], -0.16, 0, () => tucked(R, [0.05 - niche[2] / 2, niche[2] / 2 - 0.05, -0.09, 0.5], () => vase(R, 0.62)));
    // skirting of the same marble, along the slopes
    const slope = (A, B, p) => { R.on(A, B); R.add(m, new THREE.ShapeGeometry(new THREE.Shape(p.map(V))).translate(0, 0, 0.012), [0.95, 0.95, 0.95], 1.6); };
    slope([SIDE, HALL], [STAIR, HALL], [[0, L1], [1.1, L1 - 0.17], [3.3, G - 0.17], [3.3, G + 0.36], [1.1, L1 + 0.34], [0, L1 + 0.22]]);
    slope([SIDE, BACK], [SIDE, HALL], [[0, L2], [a, L2 - 0.17], [b, L1 - 0.17], [l, L1], [l, L1 + 0.22], [b, L1 + 0.34], [a, L2 + 0.34], [0, L2 + 0.22]]);
    slope([STAIR, BACK], [SIDE, BACK], [[0, F1 - 0.17], [2.2, L2 - 0.17], [3.3, L2], [3.3, L2 + 0.22], [2.2, L2 + 0.34], [0, F1 + 0.36]]);
    // railings along the well
    R.frame();
    railing(R, [STAIR + 0.05, G + RISE, -5.82], [WELL + 0.03, L1, -5.82]); railing(R, [WELL + 0.03, L1 + RISE, -5.87], [WELL + 0.03, L2, -8.08]); railing(R, [WELL, L2 + RISE, -8.13], [STAIR + 0.05, F1, -8.13]);
    newel(R, STAIR + 0.02, G, -5.82, 1.12, rgb('#b98372')); newel(R, WELL + 0.03, L1, -5.84, 1.15); newel(R, WELL + 0.03, L2, -8.11, 1.15);
    R.put(12.1, L1, -5.08, 0, () => tucked(R, [-1, 0.35, -1, 0.28], () => vase(R, 0.75)));
    // three lamps of clay on ropes in the well
    for (const [x, y, z, r] of [[10.15, 5.7, -7.0, 0.13], [10.4, 3.35, -6.75, 0.15], [10.32, 4.7, -7.25, 0.1]]) { R.bar([x, y + 0.3, z], [x, TOP, z], 0.008, rgb('#a58a63')); R.lathe('plain', x, y, z, [[r * 0.75, 0], [r, r], [r * 0.9, r * 1.7], [r * 0.3, r * 2.3], [r * 0.25, r * 2.7], [0, r * 2.7]], rgb('#b9b5ab'), 16); R.add('glowplain', new THREE.SphereGeometry(r * 0.4, 8, 6).translate(x, y + r * 0.8, z), [1, 0.9, 0.7]); R.lamp(x, y - 0.1, z, [0.9, 0.7, 0.45], 1.2, 0.7); }
    R.lamp(11.9, L1 + 2, -5.2, [0.9, 0.85, 0.75], 1.6, 0.8); R.lamp(11.9, L2 + 1.9, -8.5, [1, 0.8, 0.5], 1.3, 0.9);
}

export function vase(R, h) { R.lathe('plain', 0, 0, 0, [[0, 0], [0.08, 0], [0.115, h * 0.2], [0.11, h * 0.42], [0.06, h * 0.52], [0.075, h * 0.56]], rgb('#3a322c'), 16); branches(R, h * 0.5, h * 1.05, rgb('#8d7a62'), 10, [rgb('#c9bfa4'), rgb('#9b8d70')], 0.34); }

function desk(R) {
    R.frame();
    R.put(10.35, G, -6.98, Math.PI / 2, () => {
        const w = rgb('#a8683f');
        R.box('wood', 0, 0.72, 0, 1.75, 0.05, 0.8, w, 0, 1.4); for (const e of [-0.78, 0.78]) for (const f of [-0.33, 0.33]) R.box('wood', e, 0, f, 0.07, 0.72, 0.07, w); R.box('wood', 0, 0.6, 0, 1.6, 0.12, 0.68, w);
        R.box('cloth', 0, 0.77, 0.02, 1.78, 0.008, 0.5, [1, 1, 1], 0, 0.7);
        R.put(-0.62, 0.78, 0, 0, () => { R.lathe('plain', 0, 0, 0, [[0, 0], [0.06, 0], [0.1, 0.09], [0.06, 0.19], [0.02, 0.22]], rgb('#e6dfd2'), 14); R.lathe('plain', 0, 0.22, 0, [[0.13, 0], [0.095, 0.2]], rgb('#efe8d9'), 18); R.lathe('glowplain', 0, 0.22, 0, [[0.125, 0.004], [0.09, 0.19]], [1, 0.9, 0.72], 14); });
        R.put(0.55, 0.78, 0.02, 0.2, () => { R.add('plain', new THREE.BoxGeometry(0.34, 0.27, 0.02).rotateX(-0.35).translate(0, 0.14, -0.05), rgb('#cf9a2f')); R.add('plain', new THREE.BoxGeometry(0.31, 0.24, 0.022).rotateX(-0.35).translate(0.01, 0.145, -0.045), WHITE); });
        R.box('plain', 0.1, 0.78, 0.12, 0.2, 0.03, 0.13, WALNUT); R.rod('plain', -0.32, 0.78, -0.1, 0.03, 0.02, 0.12, rgb('#d8cfbe'), 10);
        for (const x of [-0.42, 0.42]) R.put(x, 0, 0.78, Math.PI + x * 0.3, () => spanish(R));
        R.put(0.12, 0, -0.7, 0.1, () => spanish(R));
    });
    R.lamp(10.35, 1.75, -6.36, [1, 0.8, 0.52], 1.1, 0.8);
}

// Behind the opening beside the desk: the lift, two mirrors and a private door
function liftHall(R) {
    const x0 = SIDE + 0.15, z1 = -5.9, y = 3.0, c = DARK.map(v => v * 1.3), l = z1 - BACK;
    R.level('wall', x0, LIFT, BACK, z1, y, WHITE, 1, true);
    R.wall('wall', [x0, z1], [x0, BACK], G, y, c, { holes: [[l - 0.57, G, 0.9, 2.1]] });
    R.wall('wall', [x0, BACK], [LIFT, BACK], G, y, c);
    R.put(0.35, G, 0.3, 0, () => demijohn(R, 0.2));
    R.wall('wall', [LIFT, BACK], [LIFT, z1], G, y, c, { holes: [[LIFTZ - BACK, G, 0.9, 2.1]] });
    liftFront(R, LIFTZ - BACK, G);
    for (const [x, h, r] of [[2.2, 1.25, 0.24], [2.75, 1.05, 0.2]]) { const o = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, q = r * (1 + 0.16 * Math.sin(2 * a + x) + 0.08 * Math.sin(3 * a)); return [x + Math.cos(a) * q, G + h + 0.45 + Math.sin(a) * q * 1.9]; }); R.plate('plain', o.map(([a, b]) => [x + (a - x) * 1.09, G + h + 0.45 + (b - G - h - 0.45) * 1.05]), 0.01, BLACK, { d: 0.02 }); R.plate('plain', o, 0.032, rgb('#a7aca8')); }
    R.wall('wall', [LIFT, z1], [x0, z1], G, y, c); door(R, 0.62, G, 0.8, 2.1, { hand: -1, lock: false }); R.sign('private', 1.21, G + 1.6, 0.012, 0.13, 0.03);
    R.spot(13.3, y, -8.3, 1.1); R.spot(13.3, y, -6.8, 0.9);
}

// Frame of the lift with its two leaves drawn aside, and the cabin behind. In the plane of the wall
export function liftFront(R, x, y) {
    for (const e of [-1, 1]) R.box('plain', x + e * 0.52, y, 0.03, 0.14, 2.2, 0.08, SAGE); R.box('plain', x, y + 2.1, 0.03, 0.9, 0.14, 0.08, SAGE);
    for (const e of [0, 0.03]) R.box('plain', x + 0.4 - e, y, -0.06 - e, 0.1, 2.1, 0.025, SAGE.map(v => v * (1.08 - e)));
    R.box('plain', x - 0.7, y + 1.05, 0.015, 0.09, 0.2, 0.03, STEEL); R.add('glowplain', new THREE.CircleGeometry(0.018, 12).translate(x - 0.7, y + 1.15, 0.032), [1, 0.6, 0.3]);
    const s = rgb('#a5a49e'), w = 1.2, d = 1.35, h = 2.2, f = (W, g, c = s, m = 'wall') => R.add(m, g(new THREE.PlaneGeometry(...W)), c);
    R.put(x, y, -0.12, 0, () => {
        f([w, h], g => g.translate(0, h / 2, -d)); for (const e of [-1, 1]) f([d, h], g => g.rotateY(-e * Math.PI / 2).translate(e * w / 2, h / 2, -d / 2));
        f([w, d], g => g.rotateX(-Math.PI / 2).translate(0, 0.004, -d / 2), rgb('#77736b')); f([w, d], g => g.rotateX(Math.PI / 2).translate(0, h, -d / 2), WHITE);
        f([w - 0.1, 1.1], g => g.translate(0, 1.5, -d + 0.01), rgb('#c3c9c8'), 'plain'); R.bar([-w / 2 + 0.08, 0.92, -d + 0.05], [w / 2 - 0.08, 0.92, -d + 0.05], 0.018, STEEL);
        for (const e of [-1, 1]) f([(w - 0.9) / 2, h], g => g.rotateY(Math.PI).translate(e * (w + 0.9) / 4, h / 2, -0.005));
        R.box('glowplain', 0, h - 0.012, -d / 2, 0.5, 0.01, 0.5, [1, 0.97, 0.9]);
    });
    const v = new THREE.Vector3(x, y + 1.9, -0.12 - d / 2).applyMatrix4(R.at); R.lamp(v.x, v.y, v.z, [0.9, 0.88, 0.8], 0.9, 0.8);
}
