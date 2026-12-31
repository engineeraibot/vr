// The rooms that every guest uses: entrance hall, lobby, stairs, dining room, pantry, old kitchen, the room on Carrer des Sol and the
// yoga room. They follow the photos of the hotel's website; the outer walls and levels are measured, how the rooms share the space
// between them is read from what one sees through the doors. Two things are a guess: that the yoga room is the wing at the back of the
// courtyard, and the first floor beyond the last step. What stands in the rooms is here too; what stops the feet is at the end.
import * as THREE from 'three';
import { rgb } from '../../vrpetra/src/build.js';
import { BLACK, CREAM, OAK, Rooms, WALNUT, WHITE } from './finishes.js';
import { DINING, F1, FROM, G, GALLERY, HALL, KITCHEN, LOBBY, PANTRY, PATIO, SALON, STAIRS, TURN, YARD, YOGA, at, sol } from './frame.js';
import { DININGDOOR, DOORX, EASTDOORS, KITCHENDOORS, LOBBYDOOR, PANTRYDOOR, POOLDOOR } from './hotel.js';
import { TERRA, basket, bench, bigPalm, bistro, blade, cabinet, chandelier, clothTable, cupboard, curtain, desk, drum, pot, rattanChair, sewing, sofa, stove, teaTable, tucked, wallLamp, yogaMat } from './furniture.js';
import { archway, flight, moulding, railing } from './stairs.js';

const W = [1, 1, 1], WARM = rgb('#f3ead9'), DAY = [0.86, 0.95, 1.05], GLOW = [1, 0.72, 0.4], P = Math.PI;
const C = G + 3.72, TOP = F1 + 2.95, RISE = (F1 - G) / 25, L1 = G + 9 * RISE, L2 = G + 17 * RISE;
// the three flights: first step, turn, landing, last step; the well between them
const S = { x0: 12.95, x1: 15.4, z1: -6.5, z2: -8.95, end: 13.3 }, UPX = 7.2, OPEN = 8.6;
const SALOND = -7.75, STAIRD = 15.0, PANTRYD = 17.6, KITD = 15.25, WOOD = rgb('#6b3f28'), RED = rgb('#a93f22');

export function buildInside(world, hotel, materials) {
    const R = new Rooms(materials, 0.26);
    hall(R); lobby(R); stairs(R); gallery(R); salon(R); dining(R); pantry(R); kitchen(R); yoga(R);
    feet(world); walls(world);
    const g = R.finish([0.44, 0.42, 0.385]);
    g.position.set(FROM[0], 0, FROM[1]); g.rotation.y = TURN;
    g.userData = { room: R, middle: at(11, -15), reach: 55 };
    return g;
}

// ------------------------------------------------------------ parts
const opening = (R, x, y, w, h, d, col = WARM) => R.reveal('wall', x, y, w, h, d, col, { foot: true, m2: 'floor', col2: [0.95, 0.93, 0.9] });
const frameOf = (R, x, y, w, h, col = WOOD, b = 0.09) => { for (const e of [-1, 1]) R.box('wood', x + e * (w / 2 + b / 2 - 0.02), y, 0.012, b, h + b, 0.05, col, 0, 1.4); R.box('wood', x, y + h, 0.012, w, b, 0.05, col, 0, 1.4); };
// A leaf that hangs at the origin and reaches along +x: glazed over a wooden foot, or solid
function hung(R, w, h, { glass = true, col = OAK, rows = 5 } = {}) {
    for (const x of [0.04, w - 0.04]) R.box('wood', x, 0, 0, 0.08, h, 0.045, col, 0, 1.4);
    for (const y of [0, h - 0.09, 0.62]) R.box('wood', w / 2, y, 0, w - 0.1, 0.09, 0.045, col, 0, 1.4);
    if (!glass) { for (const [y, k] of [[0.09, 0.53], [0.71, h - 0.8]]) R.box('wood', w / 2, y, 0, w - 0.16, k, 0.025, col.map(v => v * 0.88), 0, 1.4); return; }
    R.box('wood', w / 2, 0.09, 0, w - 0.16, 0.53, 0.025, col.map(v => v * 0.9), 0, 1.4);
    for (let i = 1; i < rows; i++) R.box('wood', w / 2, 0.71 + i * (h - 0.8) / rows, 0, w - 0.16, 0.025, 0.03, col); R.box('wood', w / 2, 0.7, 0, 0.025, h - 0.8, 0.03, col);
    R.add('glowglass', new THREE.PlaneGeometry(w - 0.16, h - 0.8).translate(w / 2, 0.71 + (h - 0.8) / 2, 0), [0.85, 0.95, 1]);
}
// Two leaves in the opening whose middle is x in the plane of the wall, turned into the room by `a`
const pair = (R, x, y, w, h, a, o = {}) => { R.put(x - w / 2 + 0.03, y, o.z ?? 0.03, -a, () => hung(R, w / 2 - 0.03, h - 0.02, o)); R.put(x + w / 2 - 0.03, y, o.z ?? 0.03, P + a, () => hung(R, w / 2 - 0.03, h - 0.02, o)); };
const shut = (R, x, y, w, h, col = rgb('#e9e0cd')) => { R.box('wall', x, y, 0.012, w, h, 0.03, col); frameOf(R, x, y, w, h, col, 0.08); for (const [a, b] of [[0.12, 0.72], [0.98, h - 1.12]]) { R.box('wall', x, y + a, 0.028, w - 0.26, b, 0.012, col.map(v => v * 0.93)); } R.box('plain', x + w / 2 - 0.09, y + 1.02, 0.06, 0.11, 0.02, 0.02, rgb('#b89a5a')); };
const beams = (R, x0, x1, z0, z1, y, step = 0.62, col = [1.06, 1.0, 0.9]) => { R.frame(); const n = Math.round((x1 - x0) / step); for (let i = 0; i < n; i++) R.box('wall', x0 + (i + 0.5) * (x1 - x0) / n, y - 0.19, (z0 + z1) / 2, 0.14, 0.19, z1 - z0, col); };
const room = (R, [x0, x1, z0, z1], top, floor, k, col = W) => { R.level(floor, x0, x1, z0, z1, G, col, k); R.level('wall', x0, x1, z0, z1, top, WHITE, 1, true); };
const pier = (R, x, y, w, col) => { R.box('wall', x, G, 0.02, w, y - G, 0.09, col); R.box('wall', x, G, 0.03, w + 0.06, 0.4, 0.12, col); R.box('wall', x, y, 0.035, w + 0.1, 0.14, 0.13, col); R.box('wall', x, y + 0.14, 0.03, w + 0.05, 0.05, 0.09, col); };

// ------------------------------------------------------------ from the street to the lobby
const ARCH = [6.5, 9.2];
function hall(R) {
    const [x0, x1, z0, z1] = HALL;
    room(R, HALL, C, 'floor', 2.4); beams(R, x0, x1, z0, z1, C);
    R.wall('wall', [x1, z1], [x0, z1], G, C, WARM, { holes: [[x1 - DOORX, G, 1.3, 2.85]], skirt: CREAM });
    R.wall('wall', [x0, z1], [x0, z0], G, C, WARM, { skirt: CREAM }); shut(R, 2.3, G, 0.95, 2.5);
    R.wall('wall', [x1, z0], [x1, z1], G, C, WARM, { skirt: CREAM });
    // the glazed inner door stands open
    R.on([x1, z1], [x0, z1]); for (const e of [-1, 1]) R.put(x1 - DOORX + e * 0.68, G, 0.05, e > 0 ? -1.45 : P + 1.45, () => hung(R, 0.62, 2.8, { col: rgb('#efe9dc'), rows: 1 }));
    // the arch in the thick wall between the two rooms, on square piers with a plain capital
    const a = archway(ARCH[0] - x0, ARCH[1] - x0, G, G + 2.45, 0.95, 24, 2.05), b = archway(LOBBY[1] - ARCH[1], LOBBY[1] - ARCH[0], G, G + 2.45, 0.95, 24, 2.05);
    R.wall('wall', [x0, z0], [x1, z0], G, C, WARM, { holes: [a] }); R.soffit('wall', a, 0.58, WHITE); for (const x of [a[0][0] - 0.25, a.at(-1)[0] + 0.25]) pier(R, x, G + 2.3, 0.5, WHITE);
    R.wall('wall', [LOBBY[1], LOBBY[3]], [LOBBY[0], LOBBY[3]], G, C, WARM, { holes: [b], skirt: CREAM }); for (const x of [b[0][0] - 0.25, b.at(-1)[0] + 0.25]) pier(R, x, G + 2.3, 0.5, WHITE);
    R.level('floor', ARCH[0], ARCH[1], LOBBY[3], z0, G, W, 2.4); R.level('floor', DOORX - 0.65, DOORX + 0.65, z1, 0.02, G, W, 2.4);
    // a small armchair of rattan and a plant on the way in; the picture of the poppies on the north wall
    R.frame(); R.put(9.9, G, -3.9, -0.9, () => rattanChair(R, true)); R.put(5.9, G, -1.05, 0.5, () => { pot(R, 0.19, 0.24, TERRA); leafy(R, 0.22, 0.42, 26); });
    R.on([x0, z1], [x0, z0]); R.box('plain', 3.55, G + 1.22, 0.02, 0.98, 0.76, 0.03, WALNUT); R.sign('field', 3.55, G + 1.28, 0.04, 0.86, 0.64);
    R.lamp(DOORX, G + 1.9, -0.9, DAY, 2.2, 1.0); R.lamp((x0 + x1) / 2, G + 2.6, -2.7, [0.4, 0.37, 0.32], 3.2, 0.8);
}
// Leaves of a philodendron
function leafy(R, y, r, n) { for (let i = 0; i < n; i++) { const a = i * 2.39996, k = 0.5 + 0.5 * ((i * 7) % n) / n, f = rgb(i % 3 ? '#4d8a3c' : '#78a654'), q = [Math.cos(a) * r * k * 0.5, y + r * (1.25 - k * 0.8), Math.sin(a) * r * k * 0.5]; R.bar([0, y - 0.05, 0], q, 0.005, f, 'plain', 4); blade(R, ...q, a, r * 0.72, r * 0.42, 0.25, 0.5, f, 4); } }

function lobby(R) {
    const [x0, x1, z0, z1] = LOBBY, east = [[x0, z0], [x1, z0]], g = LOBBYDOOR - x0;
    room(R, LOBBY, C, 'floor', 2.4); beams(R, x0, x1, z0, z1, C);
    // north: the curtained door in its frame of dark wood
    R.wall('wall', [x0, z1], [x0, z0], G, C, WARM, { holes: [[z1 - SALOND, G, 1.0, 2.5]], skirt: CREAM }); const n = z1 - SALOND; opening(R, n, G, 1.0, 2.5, 0.45); frameOf(R, n, G, 1.0, 2.5, WOOD, 0.13); curtain(R, n - 0.48, n - 0.12, G + 0.03, G + 2.45, -0.12, [0.95, 0.93, 0.88]); curtain(R, n + 0.12, n + 0.48, G + 0.03, G + 2.45, -0.12, [0.95, 0.93, 0.88]);
    R.box('plain', 0.95, G + 0.35, 0.09, 0.72, 0.5, 0.18, WHITE); for (let i = 0; i < 5; i++) R.box('plain', 0.95, G + 0.7 + i * 0.022, 0.185, 0.6, 0.008, 0.005, rgb('#b9b4a8'));
    // east: the glazed door to the arches, both leaves open into the room, shutters of dark wood beside them
    R.wall('wall', ...east, G, C, WARM, { holes: [[g, G, 1.5, 2.9]], skirt: CREAM }); opening(R, g, G, 1.5, 2.9, 0.4); pair(R, g, G, 1.5, 2.88, 1.62, { col: rgb('#8a6242'), z: 0.05 });
    for (const e of [-1, 1]) { R.box('wood', g + e * 1.02, G + 0.3, 0.05, 0.36, 2.5, 0.05, rgb('#7b3f22'), 0, 1.4); curtain(R, g + e * 0.92 - 0.12, g + e * 0.92 + 0.12, G + 0.05, G + 3.2, 0.16, [0.93, 0.93, 0.92]); } R.bar([g - 1.3, G + 3.24, 0.15], [g + 1.3, G + 3.24, 0.15], 0.012, rgb('#d8d2c4'));
    R.on(...east); for (const x of [5.55 - x0 + 5.2, 5.55 - x0 + 6.55]) wallLamp(R, x - 0.1, G + 2.0); R.put(11.0 - x0 + 0.05, G, 0.6, 0, () => sofa(R, 2.0));
    // west wall: bench with cushions, lamp above; sewing machine on the other side of the arch
    R.on([x1, z1], [x0, z1]); wallLamp(R, x1 - 5.55, G + 2.0); R.put(x1 - 5.5, G, 0.42, 0, () => bench(R, 1.6)); R.put(x1 - 11.05, G, 0.3, 0, () => sewing(R));
    // the desk on its rug, two round chairs in front of it
    R.frame(); R.box('jute', 6.05, G, -8.15, 2.7, 0.014, 2.75, W, 0, 1); R.put(6.0, G + 0.014, -8.75, P / 2, () => desk(R)); for (const z of [-8.35, -9.15]) R.put(6.95, G + 0.014, z, -P / 2 + (z > -8.6 ? -0.25 : 0.2), () => rattanChair(R));
    R.put(5.15, G + 0.014, -8.8, P / 2, () => { R.box('plain', 0, 0.45, 0, 0.44, 0.04, 0.42, BLACK); R.box('plain', 0, 0.62, -0.22, 0.42, 0.3, 0.03, BLACK); for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.19], [0.2, 0.19]]) R.bar([x, 0, z], [x, 0.46, z], 0.012, BLACK); });
    R.lamp(6.0, G + 1.35, -8.6, GLOW, 1.0, 0.7);
    R.put(8.3, G + 2.95, -7.6, 0, () => chandelier(R, C - G - 2.95)); R.lamp(8.3, G + 2.8, -7.6, [0.9, 0.9, 0.76], 2.6, 0.95);
    R.lamp(LOBBYDOOR, G + 1.7, z0 + 0.7, DAY, 2.4, 1.5); R.lamp(11.2, G + 1.6, -7.6, [0.4, 0.36, 0.3], 2.4, 0.6);
    // the wide arch before the stairs, with a moulding and a keystone
    const w = z1 - z0, a = archway(0.2, w - 0.2, G, G + 2.55, 0.8, 26, 2.2); R.wall('wall', [x1, z0], [x1, z1], G, C, WARM, { holes: [a] }); R.soffit('wall', a, STAIRS[0] - x1, WHITE); moulding(R, a, WHITE.map(v => v * 1.45), 0.2);
    R.box('wall', w / 2, G + 3.3, 0.06, 0.2, 0.38, 0.14, WHITE); for (const x of [0.1, w - 0.1]) pier(R, x, G + 2.42, 0.2, WHITE);
    R.wall('wall', [STAIRS[0], z1], [STAIRS[0], z0], G, F1 - 0.2, WARM, { holes: [a] }); R.level('floor', x1, STAIRS[0], z0, z1, G, W, 2.4);
}

// ------------------------------------------------------------ the stairs of sandstone round their well, and the hall above
function stairs(R) {
    const [x0, x1, z0, z1] = STAIRS, m = 'sand', { x1: X, z1: A, z2: B, end } = S;
    R.level('floor', x0, x1, z0, z1, G, W, 2.4); R.frame();
    const o = { sides: [-1], under: true, k: 1.4 };
    R.put(S.x0, G, (z1 + A) / 2, -P / 2, () => flight(R, z1 - A, 9, RISE, (X - S.x0) / 8, m, { ...o, under: false }));
    R.put((X + x1) / 2, L1, A, 0, () => flight(R, x1 - X, 8, RISE, (A - B) / 7, m, o)); R.put(X, L2, (z0 + B) / 2, P / 2, () => flight(R, B - z0, 8, RISE, (X - end) / 7, m, { ...o, last: 'floor' }));
    for (const [a, b, c, d, y] of [[X - 0.03, x1, A, z1, L1], [X - 0.03, x1, z0, B, L2]]) { R.box(m, (a + b) / 2, y - 0.034, (c + d) / 2, b - a, 0.036, d - c + 0.03, rgb('#b3ab9c'), 0, 0.8); R.box('wall', (a + b) / 2, y - 0.24, (c + d) / 2, b - a, 0.2, d - c, WHITE); }
    // the white wall that closes the space under the first flight; the second one rests on a flat arch
    R.at = new THREE.Matrix4().makeRotationY(P).setPosition(X, 0, A - 0.004); R.add('wall', new THREE.ShapeGeometry(new THREE.Shape([[0, G], [X - S.x0, G], [0, L1 - 0.12]].map(p => new THREE.Vector2(...p)))), WARM);
    R.wall('wall', [X, A], [X, z1], G, L1 - 0.2, WARM); R.wall('wall', [x1, A - 0.004], [X, A - 0.004], G, L1 - 0.2, WARM);
    // walls of the stairwell, with small lights over the steps and a wooden handrail
    R.wall('wall', [x1, z1], [x0, z1], G, TOP, WARM); R.wall('wall', [x1, z0], [x1, z1], G, TOP, WARM); const d = STAIRD - x0; R.wall('wall', [x0, z0], [x1, z0], G, TOP, WARM, { holes: [[d, G, 1.0, 2.35]] }); opening(R, d, G, 1.0, 2.35, 0.45); frameOf(R, d, G, 1.0, 2.35, OAK);
    R.frame(); const spark = (x, y, z, dx, dz) => { R.ball(x + dx * 0.01, y, z + dz * 0.01, 0.028, [1, 0.9, 0.66], 1, 1, 1, 'glowplain'); R.lamp(x + dx * 0.2, y - 0.1, z + dz * 0.2, [1, 0.74, 0.4], 0.5, 0.75); };
    for (let i = 1; i < 9; i += 2) spark(S.x0 + i * 0.3, G + i * RISE + 0.62, z1, 0, -1); for (let i = 1; i < 8; i += 2) { spark(x1, L1 + i * RISE + 0.6, A - i * 0.33, -1, 0); spark(X - i * 0.3, L2 + i * RISE + 0.6, z0, 0, 1); }
    const rail = rgb('#7b3524'), hand = [[S.x0 + 0.1, G + 1.0, z1 - 0.08], [X, L1 + 0.95, z1 - 0.08], [x1 - 0.08, L1 + 0.97, z1 - 0.35], [x1 - 0.08, L1 + 1.05, A], [x1 - 0.08, L2 + 0.95, B], [x1 - 0.35, L2 + 0.97, z0 + 0.08], [X, L2 + 1.05, z0 + 0.08], [end, F1 + 0.95, z0 + 0.08]]; hand.slice(1).forEach((q, i) => R.bar(hand[i], q, 0.028, rail, 'plain', 8)); R.ball(...hand[0], 0.05, rail);
    const e = 0.05, c1 = [S.x0 + 0.05, G + RISE, A + e], c2 = [X + e, L1 + 0.05, A + e], c3 = [X + e, L2 + 0.05, B - e], c4 = [end, F1, B - e]; railing(R, c1, c2); railing(R, [c2[0], L1 + RISE, c2[2]], c3); railing(R, [c3[0], L2 + RISE, c3[2]], c4); railing(R, [end - 0.04, F1, B - e], [end - 0.04, F1, z1]);
    for (const p of [c1, c2, c3, c4]) { R.rod('plain', p[0], p[1] - 0.14, p[2], 0.026, 0.026, 1.12, rgb('#6f7377'), 10); R.ball(p[0], p[1] + 1.02, p[2], 0.05, rgb('#8a7a3f')); }
    // under the stairs: two palms and a lamp of woven sticks
    R.frame(); R.put(13.75, G, -9.45, 0, () => tucked(R, [-0.9, 0.7, -0.55, 1.0], () => bigPalm(R, 1.75, 0.95, 0.23))); R.put(15.95, G, -7.15, 0, () => tucked(R, [-0.75, 0.5, -0.8, 0.45], () => bigPalm(R, 1.15, 0.8, 0.2))); R.put(16.1, G, -8.2, 0, () => basket(R, 0.15, 0.46)); R.lamp(16.0, G + 0.45, -8.2, [1, 0.6, 0.25], 0.8, 1.1);
    R.lamp(14.6, TOP - 1.2, -7.8, DAY, 3.4, 1.5); R.add('glowplain', new THREE.CircleGeometry(0.6, 28).rotateX(P / 2).translate(14.7, TOP - 0.006, -7.9), [0.9, 0.96, 1]); R.add('wall', new THREE.TorusGeometry(0.62, 0.03, 6, 30).rotateX(P / 2).translate(14.7, TOP - 0.01, -7.9), WHITE);
    // first floor: a plain hall with closed doors, where the photos end; an opening leads to the gallery
    R.level('floor', UPX, end, z0, z1, F1, W, 2.4); R.level('wall', UPX, x1, z0, z1, TOP, WHITE, 1, true); R.frame(); R.box('wall', (x0 + end) / 2, F1 - 0.2, (z0 + z1) / 2, end - x0, 0.19, z1 - z0, WHITE);
    R.wall('wall', [x0, z1], [UPX, z1], F1, TOP, WARM, { skirt: CREAM }); shut(R, 1.4, F1, 0.88, 2.15); shut(R, 4.1, F1, 0.88, 2.15); R.wall('wall', [UPX, z1], [UPX, z0], F1, TOP, WARM, { skirt: CREAM }); shut(R, 2.4, F1, 0.88, 2.15);
    R.wall('wall', [UPX, z0], [x0, z0], F1, TOP, WARM, { skirt: CREAM, holes: [[OPEN - UPX, F1, 1.4, 2.4]] }); opening(R, OPEN - UPX, F1, 1.4, 2.4, 0.4); wallLamp(R, 3.4, F1 + 1.9); R.lamp(9.6, F1 + 2.2, -7.7, [0.5, 0.45, 0.36], 3, 0.9);
}

// ------------------------------------------------------------ the gallery above the arches, with its five tall windows to the courtyard
function gallery(R) {
    const [x0, x1, z0, z1] = GALLERY, l = x1 - x0; R.level('floor', x0, x1, z0, z1, F1, W, 2.4); R.level('wall', x0, x1, z0, z1, TOP, WHITE, 1, true);
    R.wall('wall', [x0, z0], [x1, z0], F1, TOP, WARM, { skirt: CREAM });
    for (let i = 0; i < 5; i++) { const x = 14.05 - x0 - 1.05 - i * 1.92; R.box('glowplain', x, F1 + 0.5, 0.01, 1.06, 2.0, 0.01, [0.95, 0.97, 1]); R.box('wall', x, F1 + 0.5, 0.02, 0.05, 2.0, 0.03, WHITE); R.box('wall', x, F1 + 1.48, 0.02, 1.06, 0.04, 0.03, WHITE); for (const e of [-1, 1]) curtain(R, x + e * 0.5 - 0.17, x + e * 0.5 + 0.17, F1 + 0.02, F1 + 2.72, 0.1, WHITE); R.lamp(x0 + x, F1 + 1.7, z0 + 0.7, DAY, 1.8, 0.75); }
    R.bar([0.5, F1 + 2.75, 0.1], [l - 0.4, F1 + 2.75, 0.1], 0.012, WHITE);
    R.wall('wall', [x1, z1], [x0, z1], F1, TOP, WARM, { skirt: CREAM, holes: [[x1 - OPEN, F1, 1.4, 2.4]] }); for (const x of [2.2, 7.4]) wallLamp(R, x, F1 + 1.9);
    R.wall('wall', [x1, z0], [x1, z1], F1, TOP, WARM, { skirt: CREAM }); R.wall('wall', [x0, z1], [x0, z0], F1, TOP, WARM, { skirt: CREAM }); shut(R, 1.5, F1, 0.88, 2.15);
    R.frame(); R.put(13.0, F1, -12.0, 0, () => tucked(R, [-0.9, 0.6, -0.9, 0.9], () => bigPalm(R, 1.5, 0.85, 0.22))); R.box('jute', 9.0, F1, -12.0, 5.6, 0.014, 1.3, W, 0, 1);
}

// ------------------------------------------------------------ the room with the old cabinet, on Carrer des Sol
function salon(R) {
    const [, x1, z0, z1] = SALON, x = z => sol(z) + 0.45, c = G + 3.4, F = [[x(z1), z1], [x1, z1], [x1, z0], [x(z0), z0]], win = z1 + 8.0;
    for (const [m, y, down, k, col] of [['floor', G, 0, 2.4, W], ['wall', c, 1, 1, WHITE]]) { const q = F.map(([a, b]) => [a, y, b]); if (!down) q.reverse(); R.M[m].quad(...q, ...q.map(p => [p[0] / k, p[2] / k]), col); }
    R.wall('wall', [x(z0), z0], [x1, z0], G, c, WARM, { skirt: CREAM }); shut(R, 2.7, G, 0.95, 2.35);
    R.wall('wall', [x(z1), z1], [x(z0), z0], G, c, WARM, { holes: [[win, G + 0.02, 0.95, 2.72]], skirt: CREAM }); R.reveal('wall', win, G + 0.02, 0.95, 2.72, 0.3, WHITE);
    for (const e of [-1, 1]) curtain(R, win + e * 0.72 - 0.2, win + e * 0.72 + 0.2, G + 0.02, G + 3.0, 0.12, rgb('#c9c4bb')); R.bar([win - 1, G + 3.05, 0.12], [win + 1, G + 3.05, 0.12], 0.012, WHITE);
    R.put(win + 1.25, G, 0.35, 0, () => basket(R, 0.13, 0.42)); R.put(win + 1.65, G, 0.38, 0, () => basket(R, 0.16, 0.78)); R.lamp(...new THREE.Vector3(win + 1.45, G + 0.5, 0.4).applyMatrix4(R.at).toArray(), [1, 0.6, 0.25], 0.9, 1.2);
    R.wall('wall', [x1, z0], [x1, z1], G, c, WARM, { holes: [[SALOND - z0, G, 1.0, 2.5]], skirt: CREAM });
    R.wall('wall', [x1, z1], [x(z1), z1], G, c, WARM, { skirt: CREAM }); R.put(1.9, G, 0.3, 0, () => cabinet(R));
    R.frame(); R.box('jute', 1.9, G, -8.3, 2.6, 0.014, 3.4, W, 0, 1); R.lamp(1.0, G + 1.7, -8.0, DAY, 2.4, 1.5);
}

// ------------------------------------------------------------ dining room
const CD = G + 3.25;
function dining(R) {
    const [x0, x1, z0, z1] = DINING; room(R, DINING, CD, 'floor', 2.4);
    const d = [x1 - PANTRYD, x1 - STAIRD]; R.wall('wall', [x1, z1], [x0, z1], G, CD, WARM, { holes: [[d[0], G, 0.95, 2.35], [d[1], G, 1.0, 2.35]], skirt: CREAM });
    for (const [x, w] of [[d[0], 0.95], [d[1], 1.0]]) { frameOf(R, x, G, w, 2.35, rgb('#a5673d')); pair(R, x, G, w, 2.34, 1.66, { glass: false, col: rgb('#a5673d'), z: 0.04 }); }
    // north: door to the arches; south: the French window to the pool behind long white curtains
    R.wall('wall', [x0, z1], [x0, z0], G, CD, WARM, { holes: [[z1 - DININGDOOR, G, 1.3, 2.75]], skirt: CREAM }); const n = z1 - DININGDOOR; opening(R, n, G, 1.3, 2.75, 0.45); pair(R, n, G, 1.3, 2.74, 1.68, { col: rgb('#b9834e'), z: 0.05 }); curtain(R, n - 1.05, n - 0.72, G + 0.02, G + 3.05, 0.14, WHITE); for (const x of [2.95, 3.55]) wallLamp(R, x, G + 1.85, 0.8);
    R.wall('wall', [x1, z0], [x1, z1], G, CD, WARM, { holes: [[POOLDOOR - z0, G, 1.5, 2.45]], skirt: CREAM }); const s = POOLDOOR - z0; opening(R, s, G, 1.5, 2.45, 0.42); pair(R, s, G, 1.5, 2.44, 1.7, { col: rgb('#b9834e'), z: 0.05 }); for (const [a, b] of [[s - 1.5, s - 0.78], [s + 0.78, s + 2.1]]) curtain(R, a, b, G + 0.02, G + 3.1, 0.15, WHITE); R.bar([s - 1.6, G + 3.13, 0.15], [s + 2.2, G + 3.13, 0.15], 0.012, WHITE); for (const x of [0.55, 1.1]) wallLamp(R, x, G + 1.85, 0.8);
    // east: way to the old kitchen, white fireplace with a black fire basket, sideboard
    R.wall('wall', [x0, z0], [x1, z0], G, CD, WARM, { holes: [[KITD - x0, G, 1.0, 2.4]], skirt: CREAM }); opening(R, KITD - x0, G, 1.0, 2.4, 0.45); curtain(R, KITD - x0 + 0.52, KITD - x0 + 0.7, G + 0.02, G + 2.5, 0.08, WHITE);
    const f = 2.3; for (const e of [-1, 1]) R.box('wall', f + e * 0.52, G, 0.13, 0.2, 0.98, 0.26, WHITE); R.box('wall', f, G + 0.82, 0.13, 1.24, 0.18, 0.26, WHITE); R.box('wall', f, G + 1.0, 0.16, 1.4, 0.06, 0.36, WHITE); R.box('plain', f, G, 0.02, 0.84, 0.82, 0.04, rgb('#26211e')); R.box('plain', f, G + 0.05, 0.14, 0.6, 0.35, 0.12, BLACK); for (const e of [-0.22, 0, 0.22]) R.ball(f + e, G + 0.45, 0.17, 0.08, BLACK, 1, 1.4, 0.6);
    R.box('wood', f, G + 1.06, 0.05, 0.42, 0.32, 0.03, WALNUT); R.sign('sea', f, G + 1.09, 0.07, 0.34, 0.25); R.box('wood', 3.75, G, 0.25, 0.85, 0.82, 0.42, rgb('#b98552'), 0, 1); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) R.box('plain', 3.45 + i * 0.2, G + 0.12 + j * 0.22, 0.462, 0.15, 0.17, 0.01, rgb('#5a3b24'));
    R.frame(); for (const [x, z, t, k] of [[16.5, -11.85, 0.5, 4], [16.3, -14.35, 0.1, 4]]) R.put(x, G, z, t, () => { clothTable(R, 0.58, k); for (let i = 0; i < k; i++) { const a = i * 2 * P / k; R.put(Math.sin(a) * 0.98, 0, Math.cos(a) * 0.98, a + P, () => rattanChair(R, true)); } });
    R.put(18.38, G, -10.95, 0, () => { R.box('wood', 0, 0, 0, 0.7, 0.78, 0.42, rgb('#b98552'), 0, 1); R.box('plain', 0, 0.78, 0, 0.76, 0.05, 0.46, BLACK); });
    R.lamp(15.1, G + 1.7, DININGDOOR, DAY, 2.0, 0.9); R.lamp(18.0, G + 1.8, POOLDOOR, DAY, 2.8, 1.7); R.lamp(16.6, G + 2.4, -13.4, [0.42, 0.39, 0.32], 3, 0.9);
}

function pantry(R) {
    const [x0, x1, z0, z1] = PANTRY, c = G + 2.9; room(R, PANTRY, c, 'floor', 2.4);
    R.wall('wall', [x1, z1], [x0, z1], G, c, WARM, { skirt: CREAM }); R.wall('wall', [x0, z1], [x0, z0], G, c, WARM, { skirt: CREAM }); R.wall('wall', [x1, z0], [x1, z1], G, c, WARM, { skirt: CREAM }); shut(R, 1.5, G, 0.85, 2.15);
    const a = PANTRYD - x0, b = PANTRYDOOR - x0; R.wall('wall', [x0, z0], [x1, z0], G, c, WARM, { holes: [[a, G, 0.95, 2.35], [b, G, 0.95, 2.3]], skirt: CREAM }); opening(R, a, G, 0.95, 2.35, z0 - DINING[3]); opening(R, b, G, 0.95, 2.3, 0.45); R.put(b - 0.45, G, 0.03, -1.6, () => hung(R, 0.86, 2.28, { col: rgb('#d9cfba') }));
    // shelves with glasses and crockery along the street side
    R.on([x1, z1], [x0, z1]); R.box('wood', 2.05, G, 0.3, 3.4, 0.88, 0.58, rgb('#d8cbb2'), 0, 1); R.box('plain', 2.05, G + 0.88, 0.3, 3.46, 0.04, 0.62, rgb('#3a3835')); for (let j = 0; j < 3; j++) { R.box('wood', 2.05, G + 1.35 + j * 0.4, 0.16, 3.3, 0.03, 0.3, rgb('#c9a877'), 0, 1); for (let i = 0; i < 16; i++) R.rod('plain', 0.55 + i * 0.2, G + 1.38 + j * 0.4, 0.16, 0.04 + 0.02 * (j === 1), 0.05 + 0.03 * (j === 1), 0.06 + 0.07 * ((i * 3 + j) % 3) / 2, [rgb('#8cc9b6'), WHITE, rgb('#d9e2dd')][(i + j) % 3], 10); }
    R.lamp(19.2, G + 2.4, -8, [0.8, 0.7, 0.52], 2.2, 1.1); R.lamp(PANTRYDOOR, G + 1.6, -9.2, DAY, 1.6, 0.9);
}

// ------------------------------------------------------------ the old kitchen with its hood
const CK = G + 3.0;
function kitchen(R) {
    const [x0, x1, z0, z1] = KITCHEN; room(R, KITCHEN, CK, 'octagon', 1.05);
    R.wall('wall', [x1, z1], [x0, z1], G, CK, WARM, { holes: [[x1 - KITD, G, 1.0, 2.4]], skirt: CREAM }); wallLamp(R, 1.0, G + 1.95, 0.8); wallLamp(R, 1.6, G + 1.95, 0.8); R.put(1.3, G, 0.32, 0, () => bistro(R, 0.33, { top: WHITE, iron: WHITE, h: 0.78 }));
    const doors = KITCHENDOORS.map(z => z1 - z); R.wall('wall', [x0, z1], [x0, z0], G, CK, WARM, { holes: doors.map(z => [z, G, 0.95, 2.3]), skirt: CREAM }); for (const z of doors) { opening(R, z, G, 0.95, 2.3, 0.45); pair(R, z, G, 0.95, 2.28, 1.66, { col: rgb('#b9834e'), z: 0.05 }); }
    R.wall('wall', [x1, z0], [x1, z1], G, CK, WARM, { skirt: CREAM });
    // hood of white plaster on curved cheeks over a stone hearth, black stove in it
    const h = z1 - 1.75 - z0, w = 1.9; R.box('sand', h, G, 0.45, w + 0.1, 0.14, 0.95, rgb('#cfc4b2'), 0, 1.2); R.box('wall', h, G + 0.14, 0.03, w - 0.3, 1.6, 0.04, rgb('#8d8a85'));
    for (const e of [-1, 1]) R.put(h + e * (w / 2 - 0.09), 0, 0, 0, () => { const s = new THREE.Shape(); s.moveTo(0, G + 0.1); s.lineTo(-0.42, G + 0.1); s.lineTo(-0.42, G + 0.95); s.quadraticCurveTo(-0.5, G + 1.4, -0.85, G + 1.72); s.lineTo(0, G + 1.72); s.closePath(); R.add('wall', new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false }).rotateY(P / 2).translate(-0.09, 0, 0), WHITE); });
    R.box('wall', h, G + 1.7, 0.44, w + 0.06, 0.2, 0.92, WHITE); R.box('wall', h, G + 1.9, 0.47, w + 0.16, 0.05, 1.0, WHITE); R.patch('wall', (u, v) => [h + (u - 0.5) * (w - 0.55 * v), G + 1.95 + v * (CK - G - 1.95), 0.88 - 0.4 * v], 2, 3, WHITE, [h, G + 1, 30], 1); for (const e of [-1, 1]) R.patch('wall', (u, v) => [h + e * (w / 2 - 0.275 * v), G + 1.95 + v * (CK - G - 1.95), u * (0.88 - 0.4 * v)], 1, 3, WHITE, [h + e * 30, G, 0], 1);
    R.put(h, G + 0.14, 0.32, 0, () => stove(R, 1.7, 0.6, 0.78));
    // the far end: a pier, a niche with blue and white tiles, two old glazed cupboards, wooden beams
    R.wall('wall', [x0, z0], [x1, z0], G, CK, WARM, { holes: [[2.2, G + 0.85, 1.15, 1.0]], skirt: CREAM }); R.reveal('wall', 2.2, G + 0.85, 1.15, 1.0, 0.3, WHITE); R.add('azulejo', new THREE.PlaneGeometry(1.15, 1.0).translate(2.2, G + 1.35, -0.3), W, 0.8); R.box('sand', 2.2, G + 0.78, 0.1, 1.35, 0.08, 0.3, W, 0, 1.2);
    R.on([x1, z0], [x1, z1]); for (const x of [0.72, 1.95]) R.put(x, G, 0.24, 0, () => cupboard(R, 1.05, 1.95, 0.42)); R.box('wall', 2.85, G, 0.22, 0.34, CK - G, 0.44, WHITE);
    R.frame(); for (let i = 0; i < 5; i++) R.box('wood', (x0 + x1) / 2, CK - 0.16, -21.0 - i * 0.55, x1 - x0, 0.16, 0.12, rgb('#a67a50'), 0, 1.4); R.box('wood', (x0 + x1) / 2, CK - 0.26, -20.5, x1 - x0, 0.26, 0.2, rgb('#a67a50'), 0, 1.4);
    R.box('jute', 15.85, G, -18.9, 1.9, 0.014, 2.6, W, 0, 1); R.put(15.85, G + 0.014, -18.9, P / 2, () => teaTable(R)); R.put(17.5, G, -16.8, 0, () => tucked(R, [-0.7, 0.45, -0.7, 0.3], () => { pot(R, 0.19, 0.26, TERRA); leafy(R, 0.45, 0.5, 34); R.rod('plain', 0, 0.2, 0, 0.02, 0.015, 0.75, rgb('#6d5237'), 6); leafy(R, 0.8, 0.42, 24); })); R.put(16.95, G, -16.7, 0, () => basket(R, 0.12, 0.34)); R.lamp(16.9, G + 0.4, -16.85, [1, 0.6, 0.25], 0.8, 1);
    for (const z of KITCHENDOORS) R.lamp(x0 + 0.6, G + 1.6, z, DAY, 2.2, 1.2); R.lamp(16.3, G + 2.3, -20.6, [0.4, 0.36, 0.28], 2.6, 0.9);
}

// ------------------------------------------------------------ yoga room: a row of stone pillars with arches down the middle
const CY = G + 4.2, MID = -27.7, PILLARS = [8.0, 11.3, 14.6];
function yoga(R) {
    const [x0, x1, z0, z1] = YOGA, l = x1 - x0, w = [EASTDOORS[1][0], EASTDOORS[0][0]]; room(R, YOGA, CY, 'floor', 3.2, rgb('#fdeee4'));
    // towards the courtyard: rough plaster, tall windows behind linen; the first one is the door
    R.wall('aged', [x1, z1], [x0, z1], G, CY, [1.02, 1.1, 1.18], { holes: [[x1 - w[1], G, 1.05, YARD + 2.37 - G], [x1 - w[0], YARD + 0.75, 0.9, 1.75]], k: 5 }); R.reveal('wall', x1 - w[0], YARD + 0.75, 0.9, 1.75, 0.45, WARM); opening(R, x1 - w[1], G, 1.05, YARD + 2.37 - G, 0.45);
    pair(R, x1 - w[1], G, 1.05, YARD + 2.36 - G, 1.7, { col: rgb('#d9cfba'), z: 0.05 }); const cl = rgb('#e9e2d3'); for (const [a, b] of [[x1 - w[1] - 1.2, x1 - w[1] - 0.6], [x1 - w[1] + 0.6, x1 - w[1] + 1.2], [x1 - w[0] - 1.1, x1 - w[0] - 0.25], [x1 - w[0] + 0.25, x1 - w[0] + 0.95], [x1 - 9.9, x1 - 8.3]]) curtain(R, a, b, G + 0.01, G + 3.7, 0.17, cl);
    R.bar([0.4, G + 3.73, 0.17], [l - 0.2, G + 3.73, 0.17], 0.012, WHITE);
    R.wall('wall', [x0, z0], [x1, z0], G, CY, WARM, { skirt: CREAM }); R.box('plain', 9.2, G + 0.18, 0.01, 0.7, 0.24, 0.015, rgb('#cfc7b6')); for (let i = 0; i < 16; i++) R.box('plain', 8.88 + i * 0.043, G + 0.2, 0.02, 0.012, 0.2, 0.006, rgb('#8f877a'));
    R.wall('wall', [x0, z1], [x0, z0], G, CY, WARM, { skirt: CREAM });
    // the end wall: rubble over a white foot, with a line of light along the ceiling
    R.wall('rough', [x1, z0], [x1, z1], G + 1.35, CY, W, { k: 2.4 }); R.box('wall', (z1 - z0) / 2, G, 0.06, z1 - z0, 1.35, 0.12, WHITE); R.box('glowplain', (z1 - z0) / 2, CY - 0.05, 0.05, z1 - z0, 0.03, 0.03, [1, 0.88, 0.62]); for (const x of [0.9, 2.5, 4.2, 5.8]) R.lamp(...new THREE.Vector3(x, CY - 0.25, 0.35).applyMatrix4(R.at).toArray(), [1, 0.76, 0.44], 0.9, 1);
    R.put(1.9, G, 0.42, 0, () => stove(R, CY - G, 0.66, 0.95));
    const ends = [x0, ...PILLARS.flatMap(x => [x - 0.27, x + 0.27]), x1], bays = [0, 1, 2, 3].map(i => [ends[i * 2], ends[i * 2 + 1]]), t = 0.2, arcs = f => bays.map(([a, b]) => archway(Math.min(f(a), f(b)) + 0.001, Math.max(f(a), f(b)) - 0.001, G + 2.45, G + 2.45, 1.25, 24, 2.05));
    const L = arcs(x => x - x0), K = arcs(x => x1 - x), sh = (pts, m) => { const s = new THREE.Shape([[0, CY], ...pts.flatMap(a => a.slice(1)), [l, CY]].map(p => new THREE.Vector2(...p))); R.add(m, new THREE.ShapeGeometry(s), W, 1.6); };
    R.on([x0, MID + t], [x1, MID + t]); sh(L, 'sand'); for (const a of L) R.soffit('sand', a.slice(1), 2 * t, W, 1.6); R.on([x1, MID - t], [x0, MID - t]); sh([...K].reverse(), 'sand');
    R.frame(); for (const x of PILLARS) { R.box('sand', x, G, MID, 0.54, 2.45, 0.5, W, 0, 1.6); R.box('sand', x, G, MID, 0.66, 0.42, 0.62, W, 0, 1.6); for (const [y, h, g] of [[2.18, 0.06, 0.06], [2.24, 0.12, 0.14], [2.36, 0.09, 0.2]]) R.box('sand', x, G + y, MID, 0.54 + g, h, 0.5 + g, W, 0, 1.6); }
    R.put(14.2, G + 2.45, -29.5, 0, () => drum(R, 0.52, 1.0, CY - G - 2.45)); R.lamp(14.2, G + 2.3, -29.5, [1, 0.86, 0.6], 2.0, 1.0);
    for (const [x, z, h] of [[9.6, -26.6, 2.0], [12.9, -28.3, 1.8], [16.6, -28.6, 1.7], [6.2, -30.4, 1.9]]) R.put(x, G, z, x, () => bigPalm(R, h, 1.0, 0.24)); [[9.8, -29.6], [11.4, -29.9], [13.0, -30.0], [7.9, -29.5]].forEach(([x, z], i) => R.put(x, G, z, 0.15 - i * 0.08, () => yogaMat(R, i)));
    for (const x of [w[0], 9.1, w[1], 16.2]) R.lamp(x, G + 2.2, z1 - 0.9, DAY, 2.8, 1.25); R.lamp(9.4, G + 2.9, -29.4, [0.42, 0.4, 0.34], 3.4, 1);
}

// ------------------------------------------------------------ every surface one can stand on, in the frame of the hotel
function feet(world) {
    const box = (x0, x1, z0, z1, y) => (x, z) => (x >= x0 && x <= x1 && z >= z0 && z <= z1 ? (typeof y === 'function' ? y(x, z) : y) : -Infinity);
    const up = (n, y, run, d) => Math.min(y + n * RISE, y + RISE * (1 + Math.floor(d / (run / (n - 1))))), [x0, x1, z0, z1] = STAIRS, { x1: X, z1: A, z2: B, end } = S;
    world.levels.push(
        box(LOBBY[0], 21.3, -10.6, 0.05, G), box(-1, 4.65, SALON[2], SALON[3], G), box(14, 18.8, -23.5, -10.1, G), box(YOGA[0], YOGA[1], YOGA[2], PATIO[2] + 0.02, G),
        box(S.x0, X, A, z1, x => up(9, G, X - S.x0, x - S.x0)), box(X, x1, A, z1, L1), box(X, x1, B, A, (x, z) => up(8, L1, A - B, A - z)), box(X, x1, z0, B, L2), box(end, X, z0, B, x => up(8, L2, X - end, X - x)), box(UPX, end, z0, z1, F1), box(GALLERY[0], GALLERY[1], GALLERY[2], z0 + 0.02, F1));
}

// What stops the feet, storey by storey. A path [x, z], [x, z] ... for feet between two heights
function walls(world) {
    const O = G - 1.5, H = F1 - 0.9, run = (lo, hi, ...p) => { for (let i = 0; i + 1 < p.length; i++) world.addLine(...at(...p[i]), ...at(...p[i + 1]), lo, hi); };
    const block = (x, z, w, d, lo = O, hi = H) => run(lo, hi, [x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2], [x - w / 2, z - d / 2]);
    // walls of a room with gaps: per side a list of [from, to] that stays open, and how deep the wall is there
    const sides = ([x0, x1, z0, z1], { n = [], s = [], e = [], w = [] }) => { const go = (a, b, gaps, f) => { let p = a; for (const [c, d] of [...gaps].sort((q, r) => q[0] - r[0])) { run(O, H, f(p), f(c)); p = d; } run(O, H, f(p), f(b)); }; go(z0, z1, n, v => [x0, v]); go(z0, z1, s, v => [x1, v]); go(x0, x1, e, v => [v, z0]); go(x0, x1, w, v => [v, z1]); };
    const jamb = (a, b, axis, ...c) => { for (const v of c) run(O, H, ...(axis ? [[a, v], [b, v]] : [[v, a], [v, b]])); };
    const D = DOORX, sl = [SALOND - 0.5, SALOND + 0.5], ld = [LOBBYDOOR - 0.75, LOBBYDOOR + 0.75], st = [STAIRD - 0.5, STAIRD + 0.5], pd = [PANTRYD - 0.475, PANTRYD + 0.475], pp = [PANTRYDOOR - 0.47, PANTRYDOOR + 0.47], dd = [DININGDOOR - 0.65, DININGDOOR + 0.65], po = [POOLDOOR - 0.75, POOLDOOR + 0.75], kd = [KITD - 0.5, KITD + 0.5], ks = KITCHENDOORS.map(z => [z - 0.475, z + 0.475]), yd = [EASTDOORS[0][0] - 0.525, EASTDOORS[0][0] + 0.525];
    sides(HALL, { w: [[D - 0.65, D + 0.65]], e: [ARCH] }); jamb(HALL[3], 0, 0, D - 0.65, D + 0.65); jamb(HALL[2], LOBBY[3], 0, ...ARCH);
    sides(LOBBY, { w: [ARCH], n: [sl], e: [ld], s: [[LOBBY[2] + 0.2, LOBBY[3] - 0.2]] }); jamb(LOBBY[0], SALON[1], 1, ...sl); jamb(LOBBY[2], -10.5, 0, ...ld); jamb(LOBBY[1], STAIRS[0], 1, LOBBY[2] + 0.2, LOBBY[3] - 0.2);
    const [x0, x1, z0, z1] = STAIRS, { x1: X, z1: A, z2: B, end } = S, T = 20;
    run(O, H, [x0, z1], [S.x0, z1]); run(O, T, [S.x0, z1], [x1, z1], [x1, z0], [st[1], z0]); run(O, G + 1.4, [x0, z0], [st[0], z0]); run(G + 1.4, H, [UPX, z0], [st[1], z0]); run(H, T, [UPX, z0], [OPEN - 0.7, z0]); run(H, T, [OPEN + 0.7, z0], [st[1], z0]); for (const v of [OPEN - 0.7, OPEN + 0.7]) run(H, T, [v, z0], [v, GALLERY[3]]);
    { const [a, b, c, d] = GALLERY; run(H, T, [OPEN + 0.7, d], [b, d], [b, c], [a, c], [a, d], [OPEN - 0.7, d]); block(13.0, -12, 0.6, 0.6, H, T); } jamb(z0, DINING[3], 0, ...st);
    run(O, T, [S.x0 + 0.05, A], [X, A]); run(G + 0.8, T, [X, A], [X, B]); run(L2 - 0.4, T, [X, B], [end, B]); run(H, T, [end, B], [end, z1]); run(O, G + 0.7, [X, A], [X, -8.55], [x1, -8.55]);
    run(H, T, [end, z1], [UPX, z1], [UPX, z0]);
    block(13.75, -9.55, 0.5, 0.6);
    const slope = z => [sol(z) + 0.45, z]; run(O, H, slope(SALON[3]), slope(SALON[2]), [SALON[1], SALON[2]], [SALON[1], sl[0]]); run(O, H, [SALON[1], sl[1]], [SALON[1], SALON[3]], slope(SALON[3]));
    sides(DINING, { w: [st, pd], n: [dd], s: [po], e: [kd] }); jamb(DINING[0], 14.05, 1, ...dd); jamb(DINING[1], 19.2, 1, ...po); jamb(DINING[2], KITCHEN[3], 0, ...kd); jamb(DINING[3], PANTRY[2], 0, ...pd);
    sides(PANTRY, { e: [pd, pp] }); block(19.1, -6.95, 3.5, 0.7);
    sides(KITCHEN, { w: [kd], n: ks }); sides(YOGA, { w: [yd] });
    // furniture
    for (const q of [[6.0, -8.75, 0.9, 1.75], [6.95, -8.35, 0.45, 0.45], [6.95, -9.15, 0.45, 0.45], [5.15, -8.8, 0.45, 0.5], [5.5, -5.72, 1.6, 0.75], [11.05, -5.6, 0.9, 0.5], [11.05, -9.5, 2.0, 1.0], [9.9, -3.9, 0.55, 0.55], [5.9, -1.05, 0.45, 0.45], [2.25, -6.0, 1.5, 0.6],
        [16.5, -11.85, 1.6, 1.6], [16.3, -14.35, 1.6, 1.6], [18.38, -10.95, 0.72, 0.5], [16.8, -15.75, 1.45, 0.4], [18.25, -15.7, 0.9, 0.45], [15.85, -18.9, 1.05, 1.75], [17.45, -18.15, 1.0, 2.0], [17.65, -21.9, 0.6, 2.6], [16.65, -16.72, 0.7, 0.65], [17.5, -16.8, 0.5, 0.5],
        ...PILLARS.map(x => [x, MID, 0.68, 0.64]), [17.5, -29.2, 0.6, 0.8], [9.6, -26.6, 0.55, 0.55], [12.9, -28.3, 0.55, 0.55], [16.6, -28.6, 0.55, 0.55], [6.2, -30.4, 0.55, 0.55]]) block(...q);
}
