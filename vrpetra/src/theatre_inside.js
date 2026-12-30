// The inside of the Teatre de Petra, es Quarter: the foyer behind the street front and the hall in the west wing.
//
// After the film of its opening night of 2005 by Televisió de Petra (TVPetra), with permission, and published photographs:
// red columns, two earth-coloured reliefs, a wooden wall with the door to the hall; blue seats, wooden panels with a lamp over
// each, dark red walls above them, a blue curtain. The papers of the day give 334 seats, all on one floor, and a stage of
// 120 square metres. The outline of the building is surveyed and the laser shows where the hall ends behind the front.
// No plan was at hand: the slope of the seats, their rows and the heights of the rooms are estimated.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { Interior, arched, ground } from './inside.js';
import { opening } from './openings.js';
import { place } from './landmarks.js';
import { bar, gap, wall } from './serra_inside.js';

const HOUSE = 'c10deed6-1bea', white = [1, 1, 1];
// Frame of the front: x along Carrer des Sol from the east corner, z out to the street, y = 0 on the floor of the foyer
const frame = world => { const { g, at } = place(world, [278.42, -34.47], [236.33, -20.62], 22.87); g.position.y += 0.2; return { g, at }; };
const SILL = -0.18;                                           // the pavement at the gate
const GATE = [21.13, 24.67], MID = 22.9, IN = -1.45;          // the glass doors stand back from the street
const EAST = 12.7, WALL = 27.0, BACK = -8.35;                 // foyer
const ARCH = 22.25, SLOTS = [18.65, 25.85];                   // openings to the courtyard
const L = 27.55, R1 = 44.0, REAR = -4.5, APRON = -22.4, END = -29.9, HIGH = 6.5;            // hall
const DOOR = -6.35;                                           // from the foyer to the hall
const ROWS = 14, PITCH = 0.9, DROP = 0.11, FIRST = -7.7, LOW = -DROP * ROWS, STAGE = LOW + 0.95, PANEL = 1.8;
const BLUE = rgb('#27368a'), BLACK = [0.022, 0.022, 0.026], TERRA = rgb('#7c4437'), HONEY = rgb('#c08a52'), CREAM = rgb('#efe3cf'), CARPET = rgb('#4a494d'), RED = rgb('#a0342e'), STEEL = rgb('#6f7476'), FLOOR = rgb('#b27f72');

const rowOf = z => Math.min(ROWS, Math.max(0, Math.floor((FIRST + 0.5 - z) / PITCH) + 1));

export function openTheatre(world) {
    const b = world.data.buildings.find(k => k.id === HOUSE);
    if (!b) return;
    const y = frame(world).g.position.y, hole = (a, c, y0, y1, rise = 0) => ({ a, b: c, y0, y1, rise, through: true });
    const clear = k => world.cutouts.set(`${HOUSE}/${k}`, (F, low) => [hole(0, F.l, low, y + 3.75)]);
    for (const k of ['0/0', '0/5', '1/2', '1/3', '2/6', '2/7']) clear(k);         // walls between parts with different roofs
    // the side on Carrer de Monterrei is drawn in landmarks.js
    world.cutouts.set(`${HOUSE}/2/9`, () => []);
    world.bare.add(`${HOUSE}/2/9`);
    for (const k of ['0/4', '2/8', '2/9']) world.handmade.add(`${HOUSE}/${k}`);
    world.cutouts.set(`${HOUSE}/0/4`, (F, low) => [hole(19.3, 26.48, Math.max(low, y - 0.3), y + 3.0)]);
    world.cutouts.set(`${HOUSE}/1/0`, F => [...SLOTS.map(x => hole(27.23 - x - 0.45, 27.23 - x + 0.45, y, y + 2.9)), hole(27.23 - ARCH - 0.95, 27.23 - ARCH + 0.95, y - 0.05, y + 2.95, 0.95),
        ...[3, 7, 11, 15, 19].map(s => opening('persiana', s, y + 4.9, '#2c4a3a', 2, { w: 0.9, h: 1.6 }))]);
    const p = b.v[0].pts, q = b.v[1].pts;
    const { g: G } = frame(world); G.updateMatrixWorld();
    const { out } = ground(world, G);                    // the terrain is left out under the foyer and the hall
    world.cuts.push([[EAST, -0.05], [L, -0.05], [L, BACK - 0.35], [EAST, BACK - 0.35]].map(p => out(...p)), [[L, -0.2], [R1 + 0.1, -0.2], [R1 + 0.1, END - 0.1], [L, END - 0.1]].map(p => out(...p)));
    world.openLine(p[4], p[5], GATE[0], GATE[1]);
    world.openLine(q[0], q[1], 27.23 - ARCH - 0.9, 27.23 - ARCH + 0.9);
}

// Hanging cloth in folds from x0 to x1
function drape(R, x0, x1, y0, y1, z, col, fold = 0.3, deep = 0.09) {
    const n = Math.round((x1 - x0) / fold) * 4, M = R.M.plain, at = i => [x0 + (x1 - x0) * i / n, z + Math.cos(i * Math.PI / 2) * deep];
    for (let i = 0; i < n; i++) {
        const [a, c] = at(i), [b, d] = at(i + 1), k = [1.25, 0.6, 0.45, 1][i % 4], tint = col.map(v => v * k), H = Math.ceil((y1 - y0) / 3);
        for (let j = 0; j < H; j++) { const u = y0 + (y1 - y0) * j / H, v = y0 + (y1 - y0) * (j + 1) / H; M.quad([a, u, c], [b, u, d], [b, v, d], [a, v, c], [0, 0], [0, 0], [0, 0], [0, 0], tint); }
    }
}

// Folding seat that looks to the stage (-z): blue cloth in front, a black shell behind
function seat(R, x, y, z) {
    const M = R.M.plain, box = (a, b, c, w, h, d, col, tilt = 0) => R.add('plain', new THREE.BoxGeometry(w, h, d).rotateX(tilt).translate(x + a, y + b, z + c), col);
    const w = 0.235, [y0, y1, z0, z1] = [0.36, 0.98, 0.1, 0.24], T = [0, 0];
    const P = (a, b, c) => [x + a, y + b, z + c], q = (a, b, c, d, col) => M.quad(a, b, c, d, T, T, T, T, col);
    q(P(w, y0, z0), P(-w, y0, z0), P(-w, y1 - 0.05, z1 - 0.06), P(w, y1 - 0.05, z1 - 0.06), BLUE);                       // back rest: front, top, shell
    q(P(w, y1 - 0.05, z1 - 0.06), P(-w, y1 - 0.05, z1 - 0.06), P(-w, y1, z1), P(w, y1, z1), BLUE.map(v => v * 1.25));
    q(P(-w, y0 - 0.1, z0 + 0.08), P(w, y0 - 0.1, z0 + 0.08), P(w, y1, z1 + 0.02), P(-w, y1, z1 + 0.02), BLACK);
    for (const s of [-1, 1]) q(...(s > 0 ? [P(w, y0 - 0.1, z0 + 0.08), P(w, y0, z0), P(w, y1 - 0.05, z1 - 0.06), P(w, y1, z1 + 0.02)] : [P(-w, y0, z0), P(-w, y0 - 0.1, z0 + 0.08), P(-w, y1, z1 + 0.02), P(-w, y1 - 0.05, z1 - 0.06)]), BLACK);
    box(0, 0.4, -0.12, 0.46, 0.1, 0.44, BLUE, 0.08);
    box(0.275, 0.3, -0.02, 0.055, 0.6, 0.34, BLACK);
    box(0.275, 0.62, -0.06, 0.06, 0.035, 0.42, BLACK);
}

function piano(R, x, y, z, turn) {
    const ink = [0.014, 0.014, 0.016], o = [[-0.75, 0], [0.75, 0], [0.75, -1.0], [0.5, -1.35], [0.32, -1.9], [0.05, -2.15], [-0.4, -2.2], [-0.75, -2.0]];
    const s = new THREE.Shape(o.map(p => new THREE.Vector2(...p)));
    R.frame(x, y, z, turn);
    R.add('plain', new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(1, 1, -1).scale(1, 1, -1).translate(0, 0.68, 0), ink);
    R.add('plain', new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0.75, 0, 0).rotateZ(0.6).translate(-0.75, 1.0, 0), ink.map(v => v * 1.6));
    R.box('plain', 0, 0.68, -0.14, 1.4, 0.06, 0.24, [0.8, 0.78, 0.72]); R.box('plain', 0, 0.62, 0.02, 1.5, 0.1, 0.3, ink);
    for (const [a, c] of [[-0.62, -0.3], [0.62, -0.3], [-0.1, -1.8]]) R.rod('plain', a, 0, c, 0.035, 0.06, 0.68, ink, 7);
    bar(R, 'plain', [0.6, 0.98, -0.8], [0.02, 1.52, -0.8], 0.012, ink, 4);
    R.box('plain', 0, 0.42, 0.62, 0.6, 0.08, 0.35, ink); for (const a of [-0.25, 0.25]) R.box('plain', a, 0, 0.62, 0.04, 0.42, 0.3, ink);
}

export function buildTheatreInside(world, outside) {
    if (!world.data.buildings.some(b => b.id === HOUSE)) return [];
    const R = new Interior(outside, 0.35), { g: G } = frame(world), g = ground(world, G);
    G.updateMatrixWorld();
    const flat = (m, x0, x1, z0, z1, y, col, up = true, k = 2.5, y1 = y) => R.frame().patch(m, (u, v) => [x0 + (x1 - x0) * u, y + (y1 - y) * v, z0 + (z1 - z0) * v], 1, 1, col, [(x0 + x1) / 2, y + (up ? 50 : -50), (z0 + z1) / 2], k);
    const spot = (x, y, z, r = 0.07) => R.frame().add('glowplain', new THREE.CircleGeometry(r, 10).rotateX(Math.PI / 2).translate(x, y - 0.012, z), [1, 0.95, 0.82]);

    // ---------------------------------------------------------------- the way in
    flat('stone', 19.3, 26.48, 0.0, -0.1, SILL, rgb('#b8ab9a'));
    flat('stone', GATE[0], GATE[1], -0.1, IN, SILL, rgb('#b8ab9a'), true, 2.5, 0);
    flat('plaster', GATE[0], GATE[1], 0, IN, 2.98, CREAM, false);
    for (const [x, s] of [[GATE[0], 1], [GATE[1], -1]]) {
        R.frame(x, 0, IN / 2, s * Math.PI / 2).box('plain', 0, SILL, -0.04, -IN, 3.2, 0.08, [0.05, 0.05, 0.055]);
        R.box('glowplain', 0, 1.0, 0.003, 0.5, 0.75, 0.004, s < 0 ? [0.75, 0.7, 0.58] : [0.1, 0.1, 0.11]);
    }
    R.frame(0, 0, IN);
    for (const x of [GATE[0] + 0.04, MID - 0.95, MID + 0.95, GATE[1] - 0.04]) R.box('plain', x, 0, 0, 0.07, 2.98, 0.07, STEEL);
    R.box('plain', MID, 2.25, 0, GATE[1] - GATE[0], 0.08, 0.09, STEEL); R.box('plain', MID, 2.88, 0, GATE[1] - GATE[0], 0.1, 0.12, STEEL);
    R.box('glowplain', MID, 2.4, 0.03, 0.42, 0.16, 0.03, [0.1, 0.55, 0.3]); R.box('glowplain', MID, 2.4, -0.03, 0.42, 0.16, 0.03, [0.1, 0.55, 0.3]);
    for (const [x0, x1] of [[GATE[0] + 0.1, MID - 1], [MID + 1, GATE[1] - 0.1]]) for (let i = 0; i < 6; i++) R.box('plain', (x0 + x1) / 2, 0.85 + i * 0.075, 0, x1 - x0, 0.018, 0.012, [0.7, 0.75, 0.75]);
    for (const s of [-1, 1]) {                                 // the glass doors stand open
        R.frame(MID + s * 0.92, 0, IN - 0.05, s * Math.PI / 2);
        for (const a of [0.03, 0.87]) R.box('plain', s * a, 0.02, 0, 0.04, 2.2, 0.03, STEEL);
        for (const y of [0.02, 2.18]) R.box('plain', s * 0.45, y, 0, 0.86, 0.05, 0.03, STEEL);
        for (let i = 0; i < 6; i++) R.box('plain', s * 0.45, 0.85 + i * 0.075, 0, 0.8, 0.018, 0.012, [0.7, 0.75, 0.75]);
        R.box('plain', s * 0.78, 0.9, 0.04, 0.03, 0.5, 0.03, HONEY);
    }

    // ---------------------------------------------------------------- foyer
    flat('plaster', EAST, WALL + 0.02, IN, BACK, 0, FLOOR); for (const [x, w] of [[ARCH, 0.95], ...SLOTS.map(x => [x, 0.45])]) flat('plaster', x - w, x + w, BACK, BACK - 0.4, 0, FLOOR.map(v => v * 0.8)); flat('plaster', EAST, GATE[0], -0.42, IN, 0, FLOOR); flat('plaster', GATE[1], WALL, -0.42, IN, 0, FLOOR);
    // ceiling: two shallow vaults with light behind their edges, on either side of the row of columns
    const curve = z => { for (const [a, b] of [[-1.3, -3.7], [-4.9, -7.6]]) if (z < a && z > b) { const t = (z - b) / (a - b) * 2 - 1; return 3.22 + 0.34 * Math.sqrt(1 - t * t); } return 3.05; };
    const cuts = [-0.42]; for (const [a, b] of [[-1.3, -3.7], [-4.9, -7.6]]) { cuts.push(a, a - 0.001); for (let i = 1; i < 8; i++) cuts.push(a + (b - a) * (1 - Math.cos(i / 8 * Math.PI)) / 2); cuts.push(b + 0.001, b); } cuts.push(BACK);
    for (let i = 0; i + 1 < cuts.length; i++) { const lit = Math.abs(cuts[i] - cuts[i + 1]) < 0.01; R.frame().patch(lit ? 'glowplain' : 'plaster', (u, v) => { const z = v ? cuts[i + 1] : cuts[i]; return [EAST + (WALL - EAST) * u, curve(z), z]; }, 6, 1, lit ? [1, 0.93, 0.8] : rgb('#fbf6ec'), [20, lit ? 3.1 : 0, cuts[i] > -3.65 ? -2.5 : cuts[i] < -4.89 ? -6.2 : lit ? -2.5 : -4.4], 2.5); }
    for (let x = EAST + 1; x < WALL; x += 1.55) for (const z of [-0.85, -4.3, -7.98]) spot(x, 3.05, z);
    // walls; the street side is closed, its shutters are never opened
    wall(R, EAST, -0.42, GATE[0], -0.42, 3.6, { d: 0.06, col: CREAM }); wall(R, GATE[1], -0.42, WALL, -0.42, 3.6, { d: 0.06, col: CREAM });
    const bay = [arched(ARCH - EAST, 0.95, -0.045, 2.0, 0.95, 10), ...SLOTS.map(x => gap(x - EAST, 0.9, 2.9, 0))];
    wall(R, EAST, BACK - 0.11, L - 0.05, BACK - 0.11, 3.6, { d: 0.22, col: CREAM, holes: bay });
    wall(R, EAST, BACK, EAST, -0.4, 3.7, { d: 0.1, col: CREAM });
    // wooden wall with the double door of the hall, and an opening to the corridor behind the front
    const at = z => -0.42 - z, door = gap(at(DOOR), 2.1, 2.2), side = arched(at(-2.1), 1.35, -0.045, 1.4, 1.35, 10);
    wall(R, (WALL + L) / 2 - 0.02, -0.42, (WALL + L) / 2 - 0.02, BACK, 3.6, { d: L - WALL - 0.04, col: CREAM, holes: [side, door] });
    R.frame(WALL - 0.02, 0, -4.05, -Math.PI / 2).plate('plain', [[BACK + 4.05, 0], [0, 0], [0, 3.05], [BACK + 4.05, 3.05]].map(([x, y]) => [x, y]), 0, rgb('#cf9f74'), { holes: [gap(DOOR + 4.05, 2.1, 2.2, 0.005)] });
    for (const z of [-5.2, -6.35, -7.5]) { R.frame().rod('plain', WALL - 0.35, 3.0, z, 0.05, 0.05, 0.06, STEEL, 8); R.lamp(WALL - 0.5, 2.7, z, [1, 0.85, 0.6], 1.2, 0.5); }
    for (const s of [-1, 1]) {
        R.frame(WALL - 0.04, 0, DOOR + s * 1.05, -Math.PI / 2 + s * 1.35).box('plain', s * 0.52, 0.01, 0, 1.03, 2.18, 0.05, HONEY);
        R.box('plain', s * 0.95, 0.75, 0.05, 0.03, 0.6, 0.03, STEEL); R.box('plain', s * 0.95, 0.75, -0.05, 0.03, 0.6, 0.03, STEEL);
    }
    // columns, reliefs, skirting
    for (const x of [16.9, 21.1, 25.3]) { R.frame().rod('plain', x, 0.12, -4.3, 0.215, 0.215, 2.95, RED, 18); R.rod('plain', x, 0, -4.3, 0.225, 0.225, 0.13, STEEL, 18); }
    R.frame(0, 0, BACK + 0.002);
    for (const x of [ARCH - 1.95, ARCH + 1.95]) { R.box('plain', x, 0.75, 0.05, 1.42, 1.75, 0.1, rgb('#6b3f28')); R.pic('relief', x, 0.75, 0.102, 1.42, 1.75, white); for (let i = 0; i < 22; i++) { const a = Math.sin(i * 7.3) * 0.58, b = Math.cos(i * 4.1) * 0.74; R.ball(x + a, 1.62 + b, 0.098, 0.1 + (i % 4) * 0.02, rgb(['#8a5236', '#a0664a', '#74432b'][i % 3]), 1, 0.4 + (i % 5) * 0.2, 0.1); } }
    for (const [a, b] of [[EAST, SLOTS[0] - 0.45], [SLOTS[0] + 0.45, ARCH - 0.95], [ARCH + 0.95, SLOTS[1] - 0.45]]) R.box('plain', (a + b) / 2, 0, 0.01, b - a, 0.09, 0.02, FLOOR.map(v => v * 0.6));
    // openings to the courtyard: narrow panes, and steel doors that stand open under the round head
    for (const x of SLOTS) { R.frame(x, 0, BACK - 0.3); for (const s of [-1, 1]) R.box('plain', s * 0.42, 0, 0, 0.06, 2.9, 0.06, STEEL); for (const y of [0, 2.84]) R.box('plain', 0, y, 0, 0.9, 0.06, 0.06, STEEL); }
    R.frame(ARCH, 0, BACK - 0.3); R.box('plain', 0, 2.0, 0, 1.9, 0.08, 0.08, STEEL); for (const s of [-1, 1]) R.box('plain', s * 0.92, 0, 0, 0.06, 2.05, 0.08, STEEL);
    for (const s of [-1, 1]) { R.frame(ARCH + s * 0.95, 0, BACK - 0.4, s * 1.95).box('plain', s * 0.46, 0.03, 0, 0.9, 1.97, 0.05, STEEL); }
    // door to the rooms of the east wing under its round window
    R.frame(EAST + 0.06, 0, -4.7, Math.PI / 2);
    R.plate('plain', arched(0, 0.95, 0, 1.95, 0.95, 10), 0.002, STEEL.map(v => v * 0.55)); R.plate('glowplain', arched(0, 0.84, 2.06, 2.07, 0.8, 10), 0.006, [0.36, 0.42, 0.25]);
    for (const s of [-1, 1]) { R.box('plain', s * 0.44, 0.02, 0.02, 0.84, 1.95, 0.035, rgb('#6f8478')); R.box('plain', s * 0.1, 0.95, 0.05, 0.03, 0.22, 0.03, STEEL); }
    // counter for the tickets with the bills behind it, fire extinguisher, a dark mat
    R.frame(EAST + 1.0, 0, -1.7, Math.PI / 2); R.box('plain', 0, 0, 0, 1.9, 1.02, 0.5, rgb('#3b2620')); R.box('plain', 0, 1.02, 0.02, 2.0, 0.05, 0.62, rgb('#241814'));
    R.pic('bills', 0, 1.25, -0.93, 1.5, 0.75); R.frame(EAST + 0.12, 0, -3.35, Math.PI / 2); R.rod('plain', 0, 0.75, 0.05, 0.08, 0.08, 0.42, rgb('#b3201c'), 9); R.box('plain', 0, 1.17, 0.05, 0.05, 0.08, 0.1, BLACK);
    R.frame().box('plain', MID, 0.004, IN - 1.35, 3.2, 0.012, 1.7, rgb('#23283c'));
    // corridor behind the front
    flat('plaster', WALL, 34, -0.42, -4.2, 0, FLOOR); flat('plaster', WALL, 34, -0.42, -4.2, 2.9, CREAM, false);
    wall(R, L, -0.42, 34, -0.42, 2.95, { d: 0.06, col: CREAM }); wall(R, 34, -0.42, 34, -4.2, 2.95, { d: 0.06, col: CREAM }); wall(R, L, -4.2, 34, -4.2, 2.95, { d: 0.06, col: CREAM });
    R.frame(0, 0, -4.165); for (const x of [29.4, 31.6]) { R.box('plain', x, 0, 0.01, 0.9, 2.1, 0.04, HONEY.map(v => v * 0.7)); R.box('plain', x + 0.35, 1.0, 0.05, 0.12, 0.03, 0.04, STEEL); }

    // ---------------------------------------------------------------- hall
    const rowZ = i => FIRST - i * PITCH, edge = i => FIRST + 0.5 - (i - 1) * PITCH;       // front edge of the step of row i
    flat('plaster', WALL, L + 0.02, DOOR - 1.05, DOOR + 1.05, 0.004, CARPET);
    flat('plaster', L, R1, REAR, edge(1), 0, CARPET);
    const aisles = [L + 0.35 + 5 * 0.56, R1 - 0.35 - 5 * 0.56 - 1.15];
    for (let i = 1; i <= ROWS; i++) {
        const y = -DROP * i, z0 = edge(i), z1 = i < ROWS ? edge(i + 1) : APRON;
        flat('plaster', L, R1, z0, z1, y, CARPET);
        R.frame().patch('plain', (u, v) => [L + (R1 - L) * u, y + DROP * v, z0], 1, 1, CARPET.map(v => v * 0.6), [36, y, z0 - 5]);
        for (const a of aisles) { R.box('plain', a + 0.575, y + DROP - 0.012, z0 + 0.03, 1.15, 0.016, 0.07, HONEY); R.box('glowplain', a + 0.03, y + 0.03, z0 - 0.004, 0.03, 0.03, 0.01, [1, 0.25, 0.12]); }
    }
    R.frame();
    let seats = 0;
    for (let i = 0; i < ROWS; i++) for (const [x0, n] of [[L + 0.35, 5], [aisles[0] + 1.15, 14], [aisles[1] + 1.15, 5]]) for (let k = 0; k < n; k++) {
        const x = x0 + 0.28 + k * 0.56;
        if (i === 0 && (x < L + 0.7 || x > R1 - 0.7)) continue;
        seat(R, x, -DROP * (i + 1), rowZ(i) - 0.45); seats++;
    }
    // side walls: wooden panels, each with a lamp above it, and dark red above; the same behind, without the lamps
    const panels = (x, turn) => {
        const n = 15, z0 = REAR, w = (REAR - APRON) / n;
        for (let i = 0; i < n; i++) {
            const z = z0 - (i + 0.5) * w, foot = -DROP * rowOf(z - w / 2) - 0.02;
            if (x < 30 && Math.abs(z - DOOR) < 1.05 + w / 2) { const h = PANEL - 1; R.frame(x, 0, z, turn).pic('lit', 0, PANEL - h * 0.5, 0.05, w, h * 0.5, white, { part: [0, 0.7, 1, 1] }); continue; }
            R.frame(x, 0, z, turn).pic('lit', 0, foot, 0.05, w, PANEL - foot, white);
            R.frame().add('glowplain', new THREE.SphereGeometry(0.035, 6, 4).translate(x + Math.sin(turn) * 0.13, PANEL - 0.03, z), [1, 0.92, 0.7]);
        }
        R.frame(x, 0, (REAR + APRON) / 2, turn).box('plain', 0, PANEL, 0.08, REAR - APRON, 0.07, 0.18, HONEY.map(v => v * 0.6));
        for (let i = 1; i < 11; i++) R.box('plain', (REAR - APRON) * (i / 11 - 0.5), PANEL + 0.07, 0.012, 0.018, HIGH - PANEL, 0.006, TERRA.map(v => v * 0.6));
        R.box('plain', 0, 4.1, 0.012, REAR - APRON, 0.018, 0.006, TERRA.map(v => v * 0.6));
    };
    const inner = -DROP * ROWS - 0.05;
    R.frame(L, 0, DOOR, Math.PI / 2).plate('plaster', [[DOOR - REAR, inner], [DOOR - APRON, inner], [DOOR - APRON, HIGH], [DOOR - REAR, HIGH]], 0, TERRA, { holes: [gap(0, 2.1, 2.2, -0.01)] });
    R.frame(R1, 0, REAR, -Math.PI / 2).plate('plaster', [[APRON - REAR, inner], [0, inner], [0, HIGH], [APRON - REAR, HIGH]], 0, TERRA);
    R.frame(L, 0, REAR, Math.PI).plate('plaster', [[L - R1, -0.05], [0, -0.05], [0, HIGH], [L - R1, HIGH]], 0, TERRA);
    panels(L, Math.PI / 2); panels(R1, -Math.PI / 2);
    for (const [a, b] of [[DOOR + 1.05, 0.06], [DOOR - 1.05, 0.06]]) R.frame(L + 0.03, 0, a).box('plain', 0, 0, 0, 0.1, 2.26, b, HONEY);
    R.frame(L + 0.03, 0, DOOR).box('plain', 0, 2.2, 0, 0.1, 0.06, 2.16, HONEY); R.box('glowplain', 0.06, 2.34, 0, 0.03, 0.14, 0.4, [0.1, 0.55, 0.3]);
    R.frame((L + R1) / 2, 0, REAR - 0.03, Math.PI);
    for (let i = 0; i < 12; i++) R.box('plain', (i - 5.5) * (R1 - L) / 12, 0, 0, (R1 - L) / 12 - 0.012, PANEL, 0.05, HONEY.map(v => v * (0.93 + (i * 5 % 4) * 0.035)));
    R.box('plain', 0, PANEL, 0.03, R1 - L, 0.07, 0.12, HONEY.map(v => v * 0.6));
    for (let i = 1; i < 9; i++) R.box('plain', (R1 - L) * (i / 9 - 0.5), PANEL + 0.07, 0.03, 0.018, HIGH - PANEL, 0.006, TERRA.map(v => v * 0.6));
    R.box('plain', 0, 3.2, 0.06, 2.6, 0.9, 0.05, BLACK); R.box('plain', 0, 3.14, 0.07, 2.76, 0.06, 0.08, HONEY); R.box('plain', 0, 4.1, 0.07, 2.76, 0.06, 0.08, HONEY);        // window of the projection room
    // ceiling with its lamps, the bar with the spotlights, two loudspeakers on wires
    flat('plaster', L, R1, REAR, APRON, HIGH, rgb('#e9e4dc'), false);
    for (let z = -6; z > -21.5; z -= 2.5) for (let x = L + 1.5; x < R1; x += 2.72) spot(x, HIGH, z, 0.1);
    for (const [y, z] of [[5.75, -18.6], [5.75, -18.9], [6.0, -18.75]]) bar(R.frame(), 'plain', [L + 1.6, y, z], [R1 - 1.6, y, z], 0.025, BLACK, 5);
    for (let i = 0; i < 28; i++) bar(R, 'plain', [L + 1.6 + i * 0.475, i % 2 ? 5.75 : 6.0, i % 2 ? -18.6 : -18.75], [L + 1.6 + (i + 1) * 0.475, i % 2 ? 6.0 : 5.75, i % 2 ? -18.75 : -18.6], 0.012, BLACK, 3);
    for (const x of [L + 2, L + 6, R1 - 6, R1 - 2]) bar(R, 'plain', [x, 6.0, -18.75], [x, HIGH, -18.75], 0.012, BLACK, 4);
    for (let i = 0; i < 9; i++) { const x = L + 2.4 + i * 1.45; R.frame(x, 5.5, -18.75).add('plain', new THREE.CylinderGeometry(0.11, 0.08, 0.34, 9).rotateX(1.15), BLACK); R.add('glowplain', new THREE.CircleGeometry(0.085, 9).rotateX(1.15).rotateY(0).rotateX(Math.PI / 2 * 0).translate(0, -0.075, -0.16), i % 3 ? [1, 0.85, 0.6] : [0.45, 0.5, 1]); }
    for (const x of [L + 1.5, R1 - 1.5]) { R.frame(x, 3.7, APRON + 1.1, Math.PI).box('plain', 0, 0, 0, 0.55, 0.36, 0.4, BLACK); R.box('plain', 0, 0.04, 0.202, 0.48, 0.28, 0.005, [0.06, 0.06, 0.065]); for (const s of [-1, 1]) bar(R, 'plain', [s * 0.22, 0.36, 0], [s * 0.45, HIGH - 3.7, 0.2], 0.007, STEEL, 3); }
    // white slats beside the stage
    for (const [x, t] of [[L + 0.06, Math.PI / 2], [R1 - 0.06, -Math.PI / 2]]) { R.frame(x, LOW, APRON + 0.95, t).box('plain', 0, 0.45, 0.02, 1.1, 2.4, 0.03, [0.55, 0.55, 0.53]); for (let i = 0; i < 20; i++) R.box('plain', 0, 0.5 + i * 0.116, 0.05, 1.04, 0.07, 0.03, [1.2, 1.2, 1.15]); }

    // stage: wooden front with a vent, steps on both sides, black cloths, blue curtain, a lit cloth at the back
    const STEPS = [[L + 0.05, L + 1.25], [R1 - 1.25, R1 - 0.05]], TREAD = 0.3, N = 5, RISE = (STAGE - LOW) / N;
    flat('plaster', L, R1, APRON + 0.02, END, STAGE, rgb('#4b4440'));
    R.frame((L + R1) / 2, 0, APRON).box('plain', 0, LOW, 0, R1 - L, STAGE - LOW - 0.002, 0.04, HONEY); R.box('plain', 0, STAGE - 0.05, 0.03, R1 - L, 0.052, 0.12, rgb('#8a4a2c'));
    for (const x of [-4.6, 0, 4.6]) { R.box('plain', x, LOW + 0.25, 0.022, 0.8, 0.45, 0.01, BLACK); for (let i = 0; i < 6; i++) R.box('plain', x, LOW + 0.28 + i * 0.07, 0.03, 0.78, 0.03, 0.012, [0.09, 0.09, 0.09]); }
    for (const [a, b] of STEPS) for (let i = 0; i < N - 1; i++) { const z = APRON + (N - 1 - i) * TREAD; R.frame().box('plain', (a + b) / 2, LOW, z - TREAD / 2, b - a, RISE * (i + 1), TREAD, HONEY); R.box('plain', (a + b) / 2, LOW + RISE * (i + 1) - 0.004, z - 0.03, b - a, 0.012, 0.05, rgb('#6e3d24')); }
    const cloth = (x0, x1, z, y0 = STAGE, y1 = HIGH) => drape(R.frame(), x0, x1, y0, y1, z, [0.03, 0.03, 0.036], 0.4, 0.07);
    for (const [x, t] of [[L, Math.PI / 2], [R1, -Math.PI / 2]]) R.frame(x, STAGE, (APRON + END) / 2, t).plate('plaster', [[(END - APRON) / 2, 0], [(APRON - END) / 2, 0], [(APRON - END) / 2, HIGH - STAGE], [(END - APRON) / 2, HIGH - STAGE]], 0, BLACK);
    flat('plaster', L, R1, APRON, END, HIGH, BLACK, false);
    R.frame(L, 0, END).plate('plaster', [[0, STAGE], [R1 - L, STAGE], [R1 - L, HIGH], [0, HIGH]], 0, BLACK);
    for (const z of [-24.6, -26.6, -28.4]) { cloth(L, L + 3.1, z); cloth(R1 - 3.1, R1, z); cloth(L, R1, z + 0.1, 4.3); }
    { const M = R.M.glowplain, a = L + 2.6, b = R1 - 2.6, z = END + 0.35, hues = [[0.32, 0.55, 0.95], [0.1, 0.24, 0.8], [0.035, 0.08, 0.42], [0.02, 0.035, 0.2]], ys = [STAGE, STAGE + 0.9, STAGE + 2.6, 5]; for (let i = 0; i < 3; i++) M.quad([a, ys[i], z], [b, ys[i], z], [b, ys[i + 1], z], [a, ys[i + 1], z], [0, 0], [0, 0], [0, 0], [0, 0], hues[i], hues[i + 1]); }
    drape(R.frame(), L, L + 2.7, STAGE + 0.02, 5, APRON - 0.45, BLUE); drape(R, R1 - 2.7, R1, STAGE + 0.02, 5, APRON - 0.45, BLUE); drape(R, L, R1, 4.75, HIGH, APRON - 0.25, BLUE);
    for (let i = 0; i < 10; i++) { const x = L + 4 + i * 0.93; R.frame(x, 4.62, -23.6).add('plain', new THREE.CylinderGeometry(0.1, 0.07, 0.28, 8), BLACK); R.add('glowplain', new THREE.CircleGeometry(0.08, 8).rotateX(Math.PI / 2).translate(0, -0.142, 0), i % 2 ? [0.6, 0.7, 1] : [1, 0.8, 0.95]); }
    R.frame((L + R1) / 2, 0, -24.33); R.box('plain', 0, 0.13, 0, 7.84, 4.52, 0.04, BLACK);
    for (const s of [-1, 1]) { R.box('plain', s * 3.4, STAGE, 0, 0.05, 0.75, 0.05, BLACK); R.box('plain', s * 3.4, STAGE, 0, 0.06, 0.04, 1.0, BLACK); }
    piano(R, 37.6, STAGE, -25.4, 0.95);
    for (const [x, z] of [[33.2, -24.9], [34.4, -25.6]]) { R.frame(x, STAGE, z, -0.3 + (x - 33) * 0.4); R.box('plain', 0, 0.44, 0, 0.42, 0.05, 0.42, BLACK); R.box('plain', 0, 0.62, -0.2, 0.42, 0.34, 0.03, BLACK); for (const s of [-1, 1]) for (const e of [-1, 1]) R.box('plain', s * 0.18, 0, e * 0.18, 0.025, 0.44, 0.025, STEEL); bar(R, 'plain', [0, 0, 0.75], [0, 1.05, 0.75], 0.012, BLACK, 4); R.add('plain', new THREE.BoxGeometry(0.48, 0.32, 0.015).rotateX(-0.45).translate(0, 1.15, 0.75), BLACK); for (let k = 0; k < 3; k++) bar(R, 'plain', [0, 0.25, 0.75], [Math.sin(k * 2.1) * 0.25, 0, 0.75 + Math.cos(k * 2.1) * 0.25], 0.01, BLACK, 3); }

    // ---------------------------------------------------------------- light
    const warm = [1, 0.88, 0.7], day = [0.95, 0.97, 1];
    R.lamp(MID, 1.4, 0.4, day, 2.6, 1.1); R.lamp(ARCH, 1.4, BACK - 0.6, day, 2.2, 1.0); for (const x of SLOTS) R.lamp(x, 1.6, BACK - 0.5, day, 1.4, 0.5);
    for (const x of [14.8, 19, 23.2]) for (const z of [-2.5, -6.2]) R.lamp(x, 2.75, z, warm, 3, 0.5);
    R.lamp(30.5, 2.4, -2.2, warm, 2.4, 0.7);
    for (const z of [-7, -12, -17]) for (const x of [L + 4, R1 - 4]) R.lamp(x, 5.6, z, [1, 0.93, 0.82], 5, 0.48);
    R.lamp(35.8, 4.2, -22.8, [0.9, 0.92, 1], 4.5, 1.1); R.lamp(35.8, 1.0, -28.6, [0.35, 0.5, 1], 3, 0.9);

    // ---------------------------------------------------------------- where feet go
    g.line(GATE[0], 0.1, GATE[0], IN, MID - 0.95, IN, MID - 0.95, IN - 0.9); g.line(GATE[1], 0.1, GATE[1], IN, MID + 0.95, IN, MID + 0.95, IN - 0.9);
    g.line(GATE[0], IN, GATE[0], -0.42, EAST, -0.42, EAST, BACK, ARCH - 0.9, BACK, ARCH - 0.9, BACK - 0.4); g.line(ARCH + 0.9, BACK - 0.4, ARCH + 0.9, BACK, WALL, BACK, WALL, DOOR - 1.05, L, DOOR - 1.05);
    g.line(L, DOOR + 1.05, WALL, DOOR + 1.05, WALL, -3.45, L, -3.45, L, -4.2, 34, -4.2, 34, -0.42, L, -0.42, L, -0.75, WALL, -0.75, WALL, -0.42, GATE[1], -0.42, GATE[1], IN);
    for (const x of [16.9, 21.1, 25.3]) g.rect(x - 0.16, x + 0.16, -4.46, -4.14);
    g.rect(EAST, EAST + 1.3, -2.75, -0.7);
    g.line(L, DOOR + 1.05, L, REAR, R1, REAR, R1, END + 0.5, L, END + 0.5, L, DOOR - 1.05);
    const first = rowZ(0) + 0.0, last = rowZ(ROWS - 1) - 0.72;                          // the three blocks of seats
    for (const [a, b] of [[L, aisles[0]], [aisles[0] + 1.15, aisles[1]], [aisles[1] + 1.15, R1]]) g.rect(a, b, last, first);
    g.line(STEPS[0][1], APRON + (N - 1) * TREAD, STEPS[0][1], APRON, STEPS[1][0], APRON, STEPS[1][0], APRON + (N - 1) * TREAD);
    g.rect(36.6, 39.6, -26.6, -24.9);
    g.deck((x, z) => {
        if (z > 0.1 || z < END || x < EAST) return undefined;
        if (z > IN && x > GATE[0] && x < GATE[1]) return SILL * Math.min(1, (z - IN) / (-0.1 - IN));
        if (z > IN && x > 19.3 && x < 26.5 && z > -0.3) return undefined;
        if (x < L) return z > BACK - 0.5 ? 0 : undefined;
        if (x > R1 + 0.2) return undefined;
        if (z > REAR) return x < 34 ? 0 : undefined;
        if (z < APRON) return STAGE;
        if (z < APRON + (N - 1) * TREAD && (x < STEPS[0][1] || x > STEPS[1][0])) return LOW + RISE * (N - 1 - Math.floor((z - APRON) / TREAD));
        return -DROP * rowOf(z);
    });

    const far = new Mesher(), dark = [0.05, 0.043, 0.036];
    far.add(new THREE.PlaneGeometry(GATE[1] - GATE[0], 3.2).translate(MID, 1.4, -0.2), G.matrixWorld, dark);
    for (const [x, w, h] of [[ARCH, 1.9, 2.95], ...SLOTS.map(s => [s, 0.9, 2.9])]) far.add(new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(x, h / 2, BACK - 0.05), G.matrixWorld, dark);
    const m = new THREE.Vector3(28, 0, -10).applyMatrix4(G.matrixWorld);
    G.add(R.finish([0.4, 0.38, 0.35]));
    // the screen for films, in front of the black cloths; src/screen.js fills it
    const SCREEN = [(L + R1) / 2 - 3.8, (L + R1) / 2 + 3.8, 0.25, 4.525, -24.3], [a, b, y0, y1, zs] = SCREEN;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), new THREE.MeshBasicMaterial({ toneMapped: false }));
    screen.position.set((a + b) / 2, (y0 + y1) / 2, zs);
    G.add(screen);
    g.line(a, zs, b, zs);
    G.userData = { room: R, middle: [m.x, m.z], reach: 42, far: far.mesh(outside.plain), name: 'Teatre de Petra', seats, screen: { mesh: screen, corners: [[a, y1], [b, y1], [b, y0], [a, y0]].map(([x, y]) => new THREE.Vector3(x, y, zs).applyMatrix4(G.matrixWorld)), hall: (x, z) => { const [u, v] = g.back(x, z); return u > L && u < R1 && v < REAR && v > zs + 0.4; } }, inside: (x, z) => { const [u, v] = g.back(x, z); return v < -0.2 && u > EAST && u < R1 && v > (u < L ? BACK : END); } };
    return [G];
}
