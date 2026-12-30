// The inside of the church of Bonany: the porch, the low bay under the choir with the crib, a nave with four small
// altarpieces, the crossing under its dome, and the gilded altarpiece from the parish church of Petra, open in the middle
// to the lit chamber of the Virgin. Shapes and colours after published photographs, which are not copied; the plan is
// fitted to the outline of the building, and heights are estimated. Same frame as bonany.js; y from the floor.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { rng } from './world.js';
import { FLOOR } from './bonany.js';
import { Interior, arched, rise, ground, GOLD, OLD, WOOD, CLOTH } from './inside.js';

const HALF = 3, DOORS = -4.4, IN = -4.8, CHOIR = -8.6, BAY = -12.6, CROSS = -16.9, APSE = -22.7, FRONT = -26.5, BACK = -28.4, ARM = 6.2;
const SPRING = 9, MID = (CROSS + APSE) / 2, SIDE = (CROSS - APSE) / 2, RING = 12.35, STEP = 0.15, HIGH = 4 * STEP;
const cream = rgb('#e2cfa6'), pale = rgb('#ead9b4'), vault = rgb('#dcc89c'), RED = rgb('#8a3f2d'), white = [1, 1, 1], IRON = [0.035, 0.032, 0.03], DARK = rgb('#3c2418'), OAK = rgb('#7a4a2a'), ROCK = rgb('#8d7d66');
const PI = Math.PI;

export function* buildBonanyInside(world, front, outside) {
    const R = new Interior(outside), g = ground(world, front);
    R.mats = { ...R.mats, bloom: new THREE.MeshBasicMaterial({ map: flowers(), vertexColors: true, fog: false }), glowglass: new THREE.MeshBasicMaterial({ map: stained(), vertexColors: true, fog: false, side: THREE.DoubleSide }) };
    R.M.bloom = new Mesher(); R.M.glowglass = new Mesher();

    yield;
    porch(R); shell(R); yield; entrance(R); nave(R); yield; crossing(R); yield; sanctuary(R); yield; altarpiece(R);

    // floor: tiles with flowers, and the slab at the door
    yield;
    R.frame().box('bloom', 0, -0.1, (IN + APSE) / 2, 2 * HALF, 0.1, IN - APSE, white, 0, 1.6);
    for (const s of [-1, 1]) R.box('bloom', s * (HALF + ARM) / 2, -0.1, MID, ARM - HALF, 0.1, 2 * SIDE, white, 0, 1.6);
    for (let z = CHOIR - 1.2; z > CROSS + 0.4; z -= 0.86) { R.frame(-0.5, 0, z, PI / 2); R.pew(0, 0, 0, 3.7, OAK); }
    R.frame();

    // light: day from the door and the windows, warm lamps along the cornice, orange in the lantern
    yield;
    const day = [0.95, 0.97, 1];
    R.lamp(0, 2, -1.2, day, 4, 1.1); R.lamp(0, 11.6, -6, day, 6, 0.8);
    for (const s of [-1, 1]) { R.lamp(s * 5.2, 11.4, MID, day, 6, 0.75); for (const z of [-10.6, -14.6]) R.lamp(s * 2.2, 10.4, z, day, 4.5, 0.42); }
    R.lamp(0, 14.8, MID, [1, 0.62, 0.26], 4.5, 1.2); R.lamp(0, 7.5, -14.5, [1, 0.86, 0.62], 7, 0.6); R.lamp(0, 8.0, MID - 1, [1, 0.86, 0.62], 7, 0.6);
    R.lamp(0, 6.5, FRONT + 3, [1, 0.8, 0.5], 4, 0.85); R.lamp(0, 5.4, FRONT - 0.7, [1, 0.86, 0.55], 1.6, 1.6); R.lamp(0, 3.0, -6.7, [1, 0.8, 0.55], 3.2, 0.6);

    // where feet go
    g.line(-1.0, 0, -1.0, -0.75, -2.2, -0.75, -2.2, DOORS, -1.0, DOORS, -1.0, IN, -HALF, IN, -HALF, CROSS, -ARM, CROSS, -ARM, APSE, -HALF, APSE, -HALF, FRONT + 0.75, HALF, FRONT + 0.75, HALF, APSE, ARM, APSE, ARM, CROSS, HALF, CROSS, HALF, IN, 1.0, IN, 1.0, DOORS, 2.2, DOORS, 2.2, -0.75, 1.0, -0.75, 1.0, 0);
    g.rect(-2.45, 1.45, CROSS + 0.55, CHOIR - 0.75);
    g.rect(-1.25, 1.25, -25.35, -24.45);
    g.rect(-HALF, -HALF + 1.15, CHOIR + 0.2, IN); g.rect(HALF - 1.0, HALF, CHOIR + 0.9, IN - 0.5);
    for (const s of [-1, 1]) g.rect(s * ARM - 1.1, s * ARM + 1.1, MID - 1.3, MID + 1.3);
    g.deck((x, z) => {
        const a = Math.abs(x);
        if (z > 0.3 || z < FRONT + 0.5) return undefined;
        if (z > IN) return a > 2.3 || (z > -0.75 && a > 1.1) ? undefined : z > 0 ? 0.17 : z > -0.35 ? 0.34 : FLOOR;
        if (z > APSE) return a > (z < CROSS ? ARM : HALF) + 0.1 ? undefined : FLOOR + Math.max(0, Math.min(4, Math.ceil((APSE + 1.2 - z) / 0.3))) * STEP * (a < HALF ? 1 : 0);
        return a > HALF + 0.1 ? undefined : FLOOR + HIGH;
    });

    yield;
    const group = R.finish([0.36, 0.335, 0.29]), far = new Mesher();
    group.position.y = FLOOR;
    front.add(group);
    far.add(new THREE.PlaneGeometry(2, 3.5).translate(0, 1.75, -0.62), front.matrixWorld, [0.07, 0.058, 0.045]);
    group.userData = { room: R, middle: g.out(0, -6), reach: 62, far: far.mesh(outside.plain), name: 'Church of Bonany', inside: (x, z) => { const [u, v] = g.back(x, z); return v < -0.3 && v > BACK && Math.abs(u) < ARM; } };
    return group;
}

// Wall between two heights along a line, facing the room: place first with R.frame
const wall = (R, l, y0, y1, holes = [], k = 'stone') => R.plate(k, [[-l / 2, y0], [l / 2, y0], [l / 2, y1], [-l / 2, y1]], 0, cream, { holes });
const circle = (r, y, n = 32, x = 0) => Array.from({ length: n }, (_, i) => new THREE.Vector2(x + Math.cos(-i / n * 2 * PI) * r, y + Math.sin(-i / n * 2 * PI) * r));

// ---------------------------------------------------------------- porch
function porch(R) {
    const l = -0.75 - DOORS, z = (-0.75 + DOORS) / 2, top = 4.3;
    for (const s of [-1, 1]) {
        R.frame(s * 2.2, 0, z, -s * PI / 2); wall(R, l, 0, top, [], 'plaster');
        R.box('stone', 0, 0, 0.18, l - 0.5, 0.45, 0.36, pale); R.box('stone', 0, 2.1, 0.03, 1.1, 0.75, 0.05, rgb('#efe9dc'));       // bench and a plaque
        for (let i = 0; i < 5; i++) R.box('plain', 0, 2.24 + i * 0.11, 0.06, 0.8 - (i % 3) * 0.12, 0.025, 0.005, DARK);
        R.frame(s * 1.0, 0, -0.37, -s * PI / 2); wall(R, 0.76, -0.5, 3.45, [], 'plaster');
    }
    R.frame(0, 0, -0.75, PI); R.plate('plaster', [[-2.2, 0], [2.2, 0], [2.2, top], [-2.2, top]], 0, cream, { holes: [[[-1, 0.001], [-1, 3.45], [1, 3.45], [1, 0.001]]] });
    R.frame(); R.box('plaster', 0, top, z, 4.4, 0.1, l, pale); R.box('stone', 0, -0.1, z, 4.4, 0.1, l, rgb('#c9b592'));
    R.box('stone', 0, -0.33, -0.1, 2.0, 0.17, 0.5, pale); R.box('stone', 0, -0.17, -0.55, 2.0, 0.17, 0.4, pale);
    R.rod('plain', 0, top - 0.7, z, 0.012, 0.012, 0.7, IRON, 4); R.rod('plain', 0, top - 1.05, z, 0.1, 0.16, 0.35, OLD, 6); R.add('glowplain', new THREE.SphereGeometry(0.07, 6, 5).translate(0, top - 0.85, z), [1, 0.85, 0.55]);
    // the front of the church inside the porch: red marble round glazed wooden doors, which stand open
    R.frame(0, 0, DOORS);
    R.plate('plaster', [[-2.2, 0], [2.2, 0], [2.2, top], [-2.2, top]], 0, cream, { holes: [[[-1, 0.001], [-1, 3.1], [1, 3.1], [1, 0.001]]] });
    for (const s of [-1, 1]) { R.pic('redmarble', s * 1.15, 0, 0.12, 0.3, 3.1); R.box('plain', s * 1.15, 0, 0.055, 0.3, 3.1, 0.11, RED); R.pic('redmarble', s * 1.75, 0, 0.03, 0.8, 0.9, rgb('#e8d8d0')); }
    R.pic('redmarble', 0, 3.1, 0.14, 2.7, 0.32); R.box('plain', 0, 3.1, 0.06, 2.75, 0.33, 0.13, RED); R.box('plain', 0, 3.43, 0.08, 2.95, 0.09, 0.24, RED);
    for (const s of [-1, 1]) {
        R.frame(s * 0.98, 0, DOORS - 0.1, -s * PI / 2);          // leaf against the jamb, half of it glass
        R.box('plain', -s * 0.46, 0, 0.02, 0.92, 3.05, 0.05, OAK); R.pic('carve', -s * 0.46, 0.12, 0.05, 0.66, 0.85); R.pic('lattice', -s * 0.46, 1.15, 0.05, 0.66, 1.7, rgb('#e8e2d0'));
    }
    R.frame(0, 0, (DOORS + IN) / 2); for (const s of [-1, 1]) R.box('stone', s * 1.06, 0, 0, 0.1, 3.1, 0.42, pale); R.box('stone', 0, 3.1, 0, 2.2, 0.1, 0.42, pale); R.box('stone', 0, -0.1, 0, 2.2, 0.1, 0.42, pale);
}

// ---------------------------------------------------------------- walls and vaults
const LUN = 1.12, TALL = 2.35, BAYS = [[-6.7, IN, CHOIR], [-10.6, CHOIR, BAY], [-14.75, BAY, CROSS]];
function shell(R) {
    R.frame();
    const lunette = (c, z0, z1) => {                               // barrel with a window cutting into each side
        const at = (z, t, a0) => { const a = a0 + (PI - 2 * a0) * t; return [Math.cos(a) * HALF, SPRING + Math.sin(a) * HALF, z]; }, to = [0, SPRING, c];
        for (const [a, b] of [[z0, c + LUN], [c - LUN, z1]]) if (a > b) R.patch('stone', (u, v) => at(a + (b - a) * u, v, 0), 1, 18, vault, to);
        const h = d => TALL * Math.sqrt(Math.max(0, 1 - d * d)), cut = d => Math.asin(h(d) / HALF), D = u => -Math.cos(u * PI);
        R.patch('stone', (u, v) => at(c + D(u) * LUN, v, cut(D(u))), 12, 14, vault, to);
        for (const s of [-1, 1]) R.patch('stone', (u, v) => { const d = D(u), x = HALF * (1 - v) + Math.cos(cut(d)) * HALF * v; return [s * x, SPRING + h(d), c + d * LUN]; }, 12, 2, pale, [s * HALF * 0.9, SPRING, c]);
    };
    for (const b of BAYS) lunette(...b);
    lunette((APSE + FRONT) / 2, APSE, FRONT - 0.1);
    // ribs
    const rib = (x0, x1, z0, z1) => R.arch('stone', [x0, z0], [x1, z1], SPRING, HALF - 0.02, [[-0.3, -0.05], [-0.3, 0.1], [-0.2, 0.15], [0.2, 0.15], [0.3, 0.1], [0.3, -0.05]], pale, [(x0 + x1) / 2, SPRING, (z0 + z1) / 2], 12);
    for (const z of [CHOIR, BAY, CROSS + 0.32, APSE - 0.32]) rib(HALF, -HALF, z, z);
    // arms of the transept: a barrel across each
    for (const s of [-1, 1]) {
        R.patch('stone', (u, v) => { const a = v * PI; return [s * (HALF + (ARM - HALF) * u), SPRING + Math.sin(a) * SIDE, MID + Math.cos(a) * SIDE]; }, 2, 18, vault, [s * 4.6, SPRING, MID]);
        R.arch('stone', [s * (HALF + 0.32), CROSS], [s * (HALF + 0.32), APSE], SPRING, SIDE - 0.02, [[-0.3, -0.05], [-0.3, 0.1], [0.3, 0.1], [0.3, -0.05]], pale, [s * 3.3, SPRING, MID], 12);
        R.frame(s * ARM, 0, MID, -s * PI / 2);
        R.plate('stone', [[-SIDE, 0], [SIDE, 0], ...arched(0, SIDE, SPRING, SPRING, SIDE, 12).reverse().slice(1, -1).map(p => [p.x, p.y])], 0, cream, { holes: [circle(1.0, 10.3)] });
        rose(R, 10.3, 1.0);
        for (const [z, turn] of [[CROSS, PI], [APSE, 0]]) { R.frame(s * (HALF + ARM) / 2, 0, z, turn); wall(R, ARM - HALF, 0, SPRING); }
        R.frame();
    }
    // side walls of the nave and the presbytery
    for (const s of [-1, 1]) {
        for (const [c, z0, z1] of BAYS) {
            R.frame(s * HALF, 0, (z0 + z1) / 2, -s * PI / 2); wall(R, z0 - z1, 0, SPRING);
            tympanum(R, s, c);
        }
        const c = (APSE + FRONT) / 2, l = APSE - BACK;
        R.frame(s * HALF, 0, (APSE + BACK) / 2, -s * PI / 2);
        const off = (c - (APSE + BACK) / 2) * -s * -1, three = [-0.95, 0, 0.95].map(q => arched(off + q, 0.34, 5.0, 6.6, 0.34, 6).reverse().map(p => [p.x, p.y])), low = arched(off, 0.62, HIGH + 0.001, 2.9, 0.62, 8).reverse().map(p => [p.x, p.y]);
        wall(R, l, 0, SPRING, [low, ...three]);
        R.box('plain', off, HIGH, -0.35, 1.6, 3.2, 0.05, DARK); R.box('plaster', off, 4.8, -0.6, 3.2, 2.6, 0.05, rgb('#b79a68'));
        for (const q of [-0.95, 0, 0.95]) { R.plate('stone', arched(off + q, 0.44, 5.0, 6.6, 0.44, 6), 0, pale, { d: 0.07, holes: [arched(off + q, 0.34, 5.0, 6.6, 0.34, 6).reverse()] }); for (let i = -1; i <= 1; i++) R.rod('stone', off + q + i * 0.2, 5.0, -0.06, 0.05, 0.05, 0.75, pale, 6); R.box('stone', off + q, 5.75, -0.06, 0.68, 0.08, 0.14, pale); }
        R.box('stone', off, 4.82, 0.08, 3.3, 0.14, 0.24, pale); R.plate('stone', arched(off, 0.76, HIGH, 2.9, 0.76, 8), 0, pale, { d: 0.08, holes: [arched(off, 0.62, HIGH, 2.9, 0.62, 8).reverse()] });
        tympanum(R, s, c);
    }
    // entablature with its row of teeth, all the way round
    const run = (x, z, turn, l) => {
        R.frame(x, 0, z, turn);
        for (const [y, h, d] of [[8.05, 0.1, 0.14], [8.15, 0.3, 0.08], [8.62, 0.1, 0.34], [8.72, 0.1, 0.44], [8.82, 0.16, 0.54]]) R.box('stone', 0, y, d / 2, l, h, d, pale);
        for (let i = 0, n = Math.round(l / 0.3); i < n; i++) R.box('plain', (i + 0.5) * l / n - l / 2, 8.47, 0.12, 0.16, 0.14, 0.24, pale);
    };
    for (const s of [-1, 1]) {
        run(s * HALF, (IN + CROSS) / 2, -s * PI / 2, IN - CROSS); run(s * HALF, (APSE + FRONT) / 2, -s * PI / 2, APSE - FRONT); run(s * ARM, MID, -s * PI / 2, 2 * SIDE);
        run(s * (HALF + ARM) / 2, CROSS, PI, ARM - HALF); run(s * (HALF + ARM) / 2, APSE, 0, ARM - HALF);
    }
    // front wall with the door and the rose, back wall
    const end = arched(0, HALF, SPRING, SPRING, HALF, 12).reverse().slice(1, -1).map(p => [p.x, p.y]);
    R.frame(0, 0, IN, PI); R.plate('stone', [[-HALF, 0], [HALF, 0], ...end], 0, cream, { holes: [[[-1, 0.001], [-1, 3.1], [1, 3.1], [1, 0.001]], circle(1.2, 10.4)] });
    rose(R, 10.4, 1.2);
    R.frame(0, 0, FRONT - 0.03); R.plate('stone', [[-HALF, 0], [HALF, 0], ...end], 0, cream, { holes: [[[-1.02, 2.4], [-1.02, 6.6], [1.02, 6.6], [1.02, 2.4]]] });
    // pendentives, ring, dome and lantern
    R.frame();
    const r = 2.88;
    for (let k = 0; k < 4; k++) R.patch('stone', (u, v) => {
        const a = (u - 0.5) * PI / 2, t = a + k * PI / 2 + PI / 4;
        const c = Math.cos(t), s = Math.sin(t), m = Math.max(Math.abs(c), Math.abs(s)), x = c / m * HALF, z = s / m * SIDE;       // on the arch below
        const along = Math.abs(c) > Math.abs(s) ? Math.abs(z) / SIDE : Math.abs(x) / HALF, y = SPRING + (HALF - 0.02) * Math.sqrt(Math.max(0, 1 - along * along));
        return [x + (c * r - x) * v, y + (RING - y) * (1 - Math.cos(v * PI / 2)), MID + z + (s * r - z) * v];
    }, 16, 5, pale, [0, 10, MID]);
    for (const [y, q, t] of [[RING, r, 0.12], [RING + 0.28, r, 0.17], [RING + 0.45, r + 0.03, 0.08]]) R.add('stone', new THREE.TorusGeometry(q, t, 6, 40).rotateX(PI / 2).translate(0, y, MID), pale);
    R.patch('stone', (u, v) => { const a = u * 2 * PI, b = v * 1.36; return [Math.cos(a) * Math.cos(b) * r, RING + 0.4 + Math.sin(b) * 2.75, MID + Math.sin(a) * Math.cos(b) * r]; }, 32, 8, vault, [0, RING, MID]);
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * PI / 4, p = Array.from({ length: 9 }, (_, i) => { const b = i / 8 * 1.34; return [Math.cos(a) * Math.cos(b) * (r - 0.02), RING + 0.45 + Math.sin(b) * 2.72, MID + Math.sin(a) * Math.cos(b) * (r - 0.02)]; }); R.sweep('stone', p, [[-0.12, -0.03], [-0.12, 0.07], [0.12, 0.07], [0.12, -0.03]], [0, RING, MID], pale); }
    const o = r * Math.cos(1.36), top = RING + 0.4 + Math.sin(1.36) * 2.75;
    R.patch('stone', (u, v) => [Math.cos(u * 2 * PI) * o, top + v * 1.3, MID + Math.sin(u * 2 * PI) * o], 16, 2, rgb('#f0b060'), [0, top + 0.6, MID]);
    R.add('stone', new THREE.TorusGeometry(o, 0.08, 6, 20).rotateX(PI / 2).translate(0, top, MID), pale);
    R.add('glowplain', new THREE.CircleGeometry(o, 16).rotateX(PI / 2).translate(0, top + 1.28, MID), [1, 0.6, 0.22]);
}

// The wall under a lunette with its window
function tympanum(R, s, c) {
    R.frame(s * HALF, 0, c, -s * PI / 2);
    const o = Array.from({ length: 21 }, (_, i) => { const d = -Math.cos(i / 20 * PI); return [d * LUN, SPRING + TALL * Math.sqrt(1 - d * d)]; }), hole = arched(0, 0.42, SPRING + 0.75, SPRING + 1.6, 0.42, 8);
    R.plate('stone', o, 0, cream, { holes: [hole.slice().reverse()] });
    R.plate('stone', arched(0, 0.52, SPRING + 0.65, SPRING + 1.6, 0.52, 8), 0, pale, { d: 0.05, holes: [hole.slice().reverse()] });
    glass(R, hole, 0, SPRING + 0.75, 0.84, 1.27, 0, -0.01);
}

function glass(R, outline, x, y, w, h, part, z) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(outline)), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((p.getX(i) - x) / w + 0.5) * (part ? 0.5 : 0.25) + (part ? 0.5 : 0.0), (p.getY(i) - y) / h);
    R.add('glowglass', g.translate(0, 0, z), white);
}

function rose(R, y, r) {
    glass(R, circle(r, y).reverse(), 0, y - r, 2 * r, 2 * r, 1, -0.16);
    for (const [q, t] of [[r + 0.18, 0.07], [r + 0.02, 0.06]]) R.add('stone', new THREE.TorusGeometry(q, t, 6, 36).translate(0, y, 0.01), pale);
    R.add('stone', new THREE.CylinderGeometry(r, r, 0.2, 32, 1, true).scale(-1, 1, 1).rotateX(PI / 2).translate(0, y, -0.1), pale);
}

// ---------------------------------------------------------------- under the choir
function entrance(R) {
    R.frame();
    const soffit = x => 3.75 + rise(HALF, 1.0, 1 - Math.abs(x) / HALF), deck = 5.15;
    R.patch('stone', (u, v) => { const x = HALF - v * 2 * HALF; return [x, soffit(x), IN + u * (CHOIR - IN)]; }, 2, 14, vault, [0, 1, -6.7]);
    R.box('stone', 0, deck - 0.1, (IN + CHOIR) / 2, 2 * HALF, 0.1, IN - CHOIR, pale);
    R.frame(0, 0, CHOIR);                                          // face of the choir towards the altar
    R.at.multiply(new THREE.Matrix4().makeRotationY(PI));
    R.plate('stone', [[-HALF, deck], ...arched(0, HALF, 3.75, 3.75, 1.0, 12).slice(1, -1).map(p => [p.x, p.y]), [HALF, deck]].reverse(), 0, cream);
    R.box('stone', 0, deck - 0.06, 0.06, 2 * HALF, 0.16, 0.26, pale); R.arch('stone', [HALF, 0.02], [-HALF, 0.02], 3.75, 0.98, [[-0.12, -0.05], [-0.12, 0.08], [0.12, 0.08], [0.12, -0.05]], pale, [0, 1, 0.02], 10);
    for (let i = 0; i <= 48; i++) R.rod('plain', (i - 24) * 0.122, deck + 0.1, 0.05, 0.012, 0.012, 0.95, IRON, 4);
    for (let i = 0; i < 12; i++) R.add('plain', new THREE.TorusGeometry(0.13, 0.012, 4, 12).translate((i - 5.5) * 0.488, deck + 0.75, 0.05), IRON);
    for (const y of [0.18, 0.58, 1.05]) R.box('plain', 0, deck + y, 0.05, 2 * HALF, 0.035, 0.035, IRON);
    // left as one comes in: the crib, a landscape of rocks behind an eight-sided golden frame
    R.frame(-HALF, 0, (IN + CHOIR) / 2 + 0.1, PI / 2);
    const o = q => Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * PI / 4) * q * 1.12, 2.25 + Math.sin((i + 0.5) * PI / 4) * q]);
    R.box('plain', 0, 0, 0.45, 2.7, 1.0, 0.9, rgb('#8fa6b4')); R.pic('bluemarble', 0, 0.06, 0.906, 2.5, 0.86); R.box('plain', 0, 1.0, 0.48, 2.85, 0.06, 0.98, CLOTH);
    R.plate('plain', [[-1.45, 1.06], [1.45, 1.06], [1.45, 3.45], [-1.45, 3.45]], 0.82, rgb('#a4b3b4'), { d: 0.05, holes: [o(0.98).reverse()] }); R.plate('plain', o(1.1), 0.86, GOLD, { d: 0.06, holes: [o(0.94).reverse()] });
    R.box('plain', 0, 1.06, 0.03, 2.7, 2.35, 0.03, rgb('#56718c'));
    const r = rng('crib');
    for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * 2, z = 0.12 + r() * 0.4; R.ball(x, 1.2 + (0.5 - z) * 2.2 + r() * 0.3 * Math.abs(x), z, 0.16 + r() * 0.12, i % 3 ? ROCK : rgb('#a3947a'), 1, 0.9 + r() * 0.5, 0.8); }
    for (let i = 0; i < 9; i++) R.saint((r() - 0.5) * 1.3, 1.36, 0.62 + r() * 0.1, 0.24, ...[[rgb('#7b3a2a'), CLOTH], [rgb('#3f5b7a'), rgb('#c79a3a')], [rgb('#6b5a3c'), rgb('#8b3a2a')]][i % 3], { halo: false });
    R.box('plain', 0, 1.28, 0.62, 1.7, 0.08, 0.3, rgb('#a58f63')); R.box('plain', 0.62, 1.36, 0.45, 0.4, 0.34, 0.25, rgb('#d8c9a8')); R.box('plain', -0.6, 1.7, 0.4, 0.34, 0.3, 0.22, rgb('#cdb994'));
    R.lamp(-2.3, 2.6, -6.6, [1, 0.8, 0.5], 1.2, 0.8);
    // right: the altarpiece of the archangel Gabriel
    R.frame(HALF, 0, (IN + CHOIR) / 2, -PI / 2);
    R.retable({ base: 1.05, h: 1.75, d: 0.25, r: 0.07, main: GOLD, field: 'goldred', lanes: [{ w: 0.45 }, { w: 1.2, niche: rgb('#3d5a70'), robe: [CLOTH, rgb('#b8563f')] }, { w: 0.45 }], crown: 'arc', altar: { w: 1.9, d: 0.6, candles: 2 }, statue: { max: 1.1 } });
}

// ---------------------------------------------------------------- pilasters, panelling, the four altarpieces, the stations
function pilaster(R, x, w = 0.62, foot = 0) {
    R.pic('redmarble', x, foot, 0.245, w + 0.16, 1.75); R.box('plain', x, foot, 0.12, w + 0.16, 1.75, 0.24, RED); R.box('stone', x, foot + 1.75, 0.13, w + 0.24, 0.14, 0.3, pale);
    R.box('stone', x, foot + 1.89, 0.07, w, 5.3 - foot, 0.14, cream);
    for (let i = 0; i < 5; i++) R.box('stone', x + (i - 2) * w / 5.4, foot + 2.1, 0.15, w / 11, 4.9 - foot, 0.05, pale);
    R.box('stone', x, 7.19, 0.09, w + 0.04, 0.08, 0.2, OLD);
    for (const s of [-1, 0, 1]) { R.ball(x + s * w * 0.36, 7.42, 0.15, 0.13, GOLD, 0.9, 1.3, 0.7); if (s) R.add('plain', new THREE.TorusGeometry(0.09, 0.035, 5, 10).translate(x + s * w * 0.46, 7.75, 0.2), GOLD); }
    R.box('stone', x, 7.27, 0.08, w, 0.6, 0.16, pale); R.box('stone', x, 7.87, 0.12, w + 0.18, 0.18, 0.28, pale);
}

function nave(R) {
    const spec = { base: 1.0, h: 2.5, d: 0.28, r: 0.09, altar: { w: 1.9, d: 0.55, candles: 2 }, statue: { max: 1.5 } }, c = rgb;
    const saints = {
        '-1': [{ ...spec, main: GOLD, field: 'goldblue', plinth: 'bluemarble', lanes: [{ w: 0.4 }, { w: 1.4, niche: c('#4a7396'), robe: [c('#b8402e'), c('#d9b566')] }, { w: 0.4 }], attic: { w: 1.2, h: 0.8, picture: 'p2' }, crown: 'arc' },
            { ...spec, main: GOLD, field: 'goldred', lanes: [{ w: 0.4 }, { w: 1.4, niche: c('#d8c48e'), robe: [c('#4a6a9a'), c('#b8402e')] }, { w: 0.4 }], crown: 'shell' }],
        1: [{ ...spec, main: OLD, field: 'gold', lanes: [{ w: 0.4 }, { w: 1.4, niche: c('#5f7a66'), robe: [c('#d9a883'), CLOTH] }, { w: 0.4 }], attic: { w: 1.2, h: 0.8, picture: 'p5' }, crown: 'triangle' },
            { ...spec, main: GOLD, field: 'carve', plinth: 'redmarble', lanes: [{ w: 0.4 }, { w: 1.4, niche: c('#8a5a34'), robe: [c('#7a5a3c'), c('#a8332c')] }, { w: 0.4 }], crown: 'arc' }],
    };
    for (const s of [-1, 1]) {
        BAYS.slice(1).forEach(([, z0, z1], i) => {
            const l = z0 - z1, mid = (z0 + z1) / 2;
            R.frame(s * HALF, 0, mid, -s * PI / 2);
            for (const q of [-1, 1]) {                             // wood along the wall beside the altar, a bench below
                const w = l / 2 - 1.25 - 0.35, x = q * (1.25 + w / 2);
                R.box('plain', x, 0, 0.03, w, 1.8, 0.06, OAK); R.box('plain', x, 1.8, 0.05, w, 0.07, 0.12, WOOD); R.pic('carve', x, 0.95, 0.064, w * 0.8, 0.7); R.box('plain', x, 0.42, 0.2, w, 0.05, 0.36, WOOD); R.box('plain', x, 0, 0.2, w, 0.42, 0.05, WOOD);
                station(R, q * (l / 2 - 0.72), 2.35);
            }
            R.retable(saints[s][i]);
        });
        for (const z of [CHOIR - 0.36, BAY, CROSS + 0.36]) { R.frame(s * HALF, 0, z, -s * PI / 2); pilaster(R, 0); }
        for (const z of [APSE - 0.36]) { R.frame(s * HALF, 0, z, -s * PI / 2); pilaster(R, 0, 0.62, HIGH); }
        R.frame(s * 2.72, 0, CROSS + 0.36, -s * PI / 2); R.box('plain', 0, 3.1, 0.15, 0.34, 0.12, 0.34, GOLD); R.ball(0, 3.0, 0.1, 0.13, GOLD); R.saint(0, 3.22, 0.15, 0.95, ...(s < 0 ? [rgb('#6b4a30'), rgb('#8f6a3c')] : [CLOTH, rgb('#3c5a8a')]));
    }
    // chandelier of glass
    const x = 0, y = 6.3, z = BAY - 0.2, ice = rgb('#eef2f4');
    R.frame();
    R.rod('plain', x, y + 0.6, z, 0.012, 0.012, 12 - y - 0.6, OLD, 4); R.rod('plain', x, y - 0.1, z, 0.05, 0.03, 0.9, GOLD, 8); R.ball(x, y - 0.18, z, 0.1, ice);
    for (const [q, h, n] of [[0.62, 0, 10], [0.34, 0.42, 6]]) for (let i = 0; i < n; i++) {
        const a = i / n * 2 * PI, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q;
        R.add('plain', new THREE.TorusGeometry(q / 2, 0.014, 4, 8, PI).rotateX(PI).rotateY(-a).translate(x + Math.cos(a) * q / 2, y + h + 0.12, z + Math.sin(a) * q / 2), GOLD);
        R.rod('plain', X, y + h + 0.12, Z, 0.016, 0.016, 0.13, CLOTH, 5); R.add('glowplain', new THREE.SphereGeometry(0.03, 5, 4).scale(1, 1.7, 1).translate(X, y + h + 0.3, Z), [1, 0.9, 0.68]);
        for (let k = 0; k < 3; k++) R.ball(X, y + h + 0.05 - k * 0.075, Z, 0.026, ice);
    }
    R.lamp(x, y, z, [1, 0.86, 0.62], 4, 0.6);
}

function station(R, x, y) {
    R.framed('p4', x, y, 0.0, 0.3, 0.38, DARK, 0.05); R.box('plain', x, y + 0.44, 0.04, 0.03, 0.17, 0.03, DARK); R.box('plain', x, y + 0.53, 0.04, 0.11, 0.03, 0.03, DARK);
}

// ---------------------------------------------------------------- the crossing and its two arms
function crossing(R) {
    for (const s of [-1, 1]) {
        for (const z of [CROSS, APSE]) {                           // fluted columns at the corners
            const x = s * (HALF + 0.22), d = z === CROSS ? -0.22 : 0.22;
            R.frame(x, 0, z + d);
            R.box('plain', 0, 0, 0, 0.66, 1.75, 0.66, RED); for (let k = 0; k < 4; k++) { R.at = new THREE.Matrix4().makeRotationY(k * PI / 2).setPosition(x, 0, z + d); R.pic('redmarble', 0, 0, 0.335, 0.66, 1.75); } R.frame(x, 0, z + d);
            R.box('stone', 0, 1.75, 0, 0.74, 0.14, 0.74, pale); R.rod('stone', 0, 1.89, 0, 0.27, 0.23, 5.3, cream, 16);
            for (let k = 0; k < 12; k++) R.rod('stone', Math.cos(k * PI / 6) * 0.25, 2.05, Math.sin(k * PI / 6) * 0.25, 0.028, 0.024, 5.0, pale, 5);
            R.rod('plain', 0, 7.2, 0, 0.25, 0.4, 0.66, GOLD, 10); R.box('stone', 0, 7.86, 0, 0.82, 0.19, 0.82, pale);
        }
        // altar at the end of the arm: the crucifix on the left, Saint Joseph on the right
        R.frame(s * ARM, 0, MID, -s * PI / 2);
        R.box('plain', 0, 0, 0.5, 2.4, 0.12, 1.1, OAK);
        R.box('stone', 0, 0.12, 0.42, 1.9, 0.95, 0.6, pale); R.box('plain', 0, 1.07, 0.42, 2.1, 0.05, 0.75, CLOTH); R.pic('altarcloth', 0, 0.16, 0.724, 1.75, 0.85);
        for (const q of [-0.8, 0.8]) R.candle(q, 1.12, 0.35, 0.5);
        for (const q of [-2.0, 2.0]) { R.box('plain', q, 0, 0.03, 1.3, 1.8, 0.06, OAK); R.box('plain', q, 1.8, 0.05, 1.3, 0.07, 0.12, WOOD); R.box('plain', q, 0.42, 0.22, 1.3, 0.05, 0.4, WOOD); R.box('plain', q, 0, 0.22, 1.3, 0.42, 0.05, WOOD); station(R, q, 2.4); }
        if (s < 0) {
            R.plate('plain', arched(0, 0.95, 1.2, 4.2, 0.95, 10), 0.01, rgb('#6e2a24')); R.plate('plain', arched(0, 1.05, 1.2, 4.2, 1.05, 10), 0.0, GOLD, { d: 0.06, holes: [arched(0, 0.95, 1.2, 4.2, 0.95, 10).reverse()] });
            R.cross(0, 1.5, 0.12, 3.1);
            for (const q of [-1.35, 1.35]) { R.rod('plain', q, 0, 1.0, 0.03, 0.03, 1.9, IRON, 6); R.rod('plain', q, 1.9, 1.0, 0.1, 0.13, 0.32, OLD, 6); R.add('glowplain', new THREE.SphereGeometry(0.06, 6, 5).translate(q, 2.05, 1.0), [1, 0.75, 0.4]); }
        } else {
            R.box('plain', 0, 1.12, 0.22, 0.75, 0.7, 0.42, GOLD); R.pic('gold', 0, 1.14, 0.44, 0.66, 0.64); R.plate('plain', arched(0, 0.8, 1.82, 3.4, 0.8, 10), 0.01, rgb('#35506a')); R.plate('plain', arched(0, 0.92, 1.72, 3.4, 0.92, 10), 0.0, GOLD, { d: 0.09, holes: [arched(0, 0.8, 1.82, 3.4, 0.8, 10).reverse()] });
            R.saint(0, 1.82, 0.26, 1.7, rgb('#5a4a78'), rgb('#a8742c')); R.saint(0.22, 2.62, 0.42, 0.5, CLOTH, CLOTH, { halo: false });
        }
        R.frame(s * (ARM - 1.5), 0, APSE); R.box('plain', 0, 0, 0.35, 1.1, 2.3, 0.7, WOOD); R.pic('lattice', 0, 1.05, 0.705, 0.5, 0.6); R.pic('carve', 0, 0.06, 0.704, 0.95, 0.85); R.box('plain', 0, 2.3, 0.36, 1.25, 0.12, 0.8, WOOD);       // confessional
        R.frame(s * (ARM - 1.5), 0, CROSS, PI); R.framed(s < 0 ? 'w0' : 'w1', 0, 2.4, 0, 1.5, 1.1, OLD, 0.09); for (const q of [-0.35, 0.35]) { R.box('plain', q, 0, 0.4, 0.45, 0.46, 0.42, OAK); R.box('plain', q, 0.46, 0.2, 0.45, 0.6, 0.05, OAK); }
    }
}

// ---------------------------------------------------------------- presbytery
function sanctuary(R) {
    R.frame();
    for (let i = 0; i < 4; i++) { const z = APSE + 1.2 - i * 0.3; R.box('plain', 0, 0, (z + FRONT) / 2, 2 * HALF - 0.002 * i, STEP * (i + 1), z - FRONT, i === 3 ? rgb('#c9b08c') : i % 2 ? RED : rgb('#934838')); R.pic('redmarble', 0, STEP * i, z + 0.004, 2 * HALF, STEP - 0.02); }
    for (const s of [-1, 1]) {                                     // what is left of the rail
        for (let i = 0; i < 9; i++) R.rod('plain', s * (1.75 + i * 0.13), HIGH, APSE + 0.1, 0.012, 0.012, 0.85, IRON, 4);
        R.box('plain', s * 2.27, HIGH + 0.85, APSE + 0.1, 1.2, 0.05, 0.09, OLD);
        R.box('plain', s * 2.4, HIGH, -23.7, 0.5, 1.0, 0.45, OAK); R.box('plain', s * 2.4, HIGH + 1.0, -23.72, 0.6, 0.04, 0.5, OAK, 0);
    }
    R.frame(0, HIGH, -24.9);
    R.box('stone', 0, 0, 0, 1.7, 0.92, 0.6, pale); R.box('plain', 0, 0.92, 0, 2.3, 0.05, 0.85, CLOTH); R.box('plain', 0, 0.55, 0.43, 2.3, 0.4, 0.015, CLOTH); for (const s of [-1, 1]) { R.box('plain', s * 1.15, 0.45, 0, 0.015, 0.5, 0.85, CLOTH); R.candle(s * 0.95, 0.97, 0, 0.4); }
    for (const x of [-0.65, 0, 0.65]) { R.box('plain', x, 0, -1.0, 0.5, 0.46, 0.45, DARK); R.box('plain', x, 0.46, -1.2, 0.5, 0.65, 0.06, RED); }
}

// The great altarpiece: twin columns, Paul the Hermit with his bird, Anthony with his pig, Catalina Tomàs above, and in the
// middle an arch through which one sees the Virgin
function altarpiece(R) {
    R.frame(0, HIGH, FRONT);
    const base = 2.0, h = 4.3, d = 0.42, top = base + h, hole = arched(0, 0.95, base + 0.15, base + 2.55, 0.95, 12), dim = rgb('#6e4c1f'), W = 2 * HALF - 0.1;
    R.clad('goldred', 0, 0, d / 2, W, base - 0.15, d, white, 5, dim); R.box('plain', 0, base - 0.15, d / 2 + 0.03, W, 0.15, d + 0.16, GOLD);
    for (const s of [-1, 1]) {                                     // wall of gold on both sides of the arch
        for (const [x, w] of [[1.62, 1.35], [2.62, 0.66]]) R.pic('gold', s * x, base, 0.1, w, h);
        const x = s * 2.02;
        const a = 0.42, o = arched(x, a, base + 0.55, base + 2.35, a, 8);
        R.plate('plain', o, 0.12, rgb('#5a2a1e')); R.plate('plain', arched(x, a + 0.09, base + 0.45, base + 2.35, a + 0.09, 8), 0.11, GOLD, { d: 0.1, holes: [o.slice().reverse()] });
        R.box('plain', x, base + 0.4, 0.3, 0.86, 0.16, 0.4, GOLD); R.pic('goldblue', x, base + 3.0, 0.13, 0.85, 1.0);
        R.saint(x, base + 0.56, 0.32, 1.65, ...(s < 0 ? [rgb('#a5864e'), rgb('#7a5a30')] : [rgb('#4a3426'), rgb('#2e221a')]));
        if (s < 0) { R.ball(x + 0.24, base + 2.0, 0.36, 0.07, IRON, 1.5, 0.8, 0.8); R.ball(x + 0.33, base + 2.06, 0.38, 0.035, IRON); }
        else { R.ball(x + 0.22, base + 0.72, 0.52, 0.12, rgb('#3a2a24'), 1.5, 0.9, 0.8); R.ball(x + 0.4, base + 0.78, 0.54, 0.065, rgb('#3a2a24')); }
        for (const q of [1.2, 1.5, 2.56, 2.84]) { R.column(s * q, base, d + 0.02, 0.105, h, rgb('#b98a3a'), rgb('#dcb35c'), {}); R.box('plain', s * q, base, 0.2, 0.24, h, 0.2, dim); }
    }
    R.plate('plain', [[-1.05, base], [1.05, base], [1.05, top], [-1.05, top]], 0.14, dim, { holes: [hole.slice().reverse()] });
    R.plate('plain', arched(0, 1.08, base, base + 2.55, 1.08, 12), 0.13, GOLD, { d: 0.16, holes: [hole.slice().reverse()] });
    R.pic('gold', 0, base + 3.62, 0.15, 2.0, 0.66, white, { part: [0, 0.3, 1, 0.62] }); R.ball(0, base + 3.75, 0.3, 0.2, rgb('#dcb35c'), 1.2, 0.9, 0.5);
    for (const [y, hh, o] of [[0, 0.14, 0.1], [0.14, 0.24, 0], [0.38, 0.1, 0.2], [0.48, 0.1, 0.32]]) R.box('plain', 0, top + y, (d + o) / 2 + 0.05, W, hh, d + o + 0.1, y === 0.14 ? dim : GOLD);
    R.pic('goldred', 0, top + 0.16, d + 0.16, W, 0.2, white, { part: [0, 0.4, 1, 0.46] });
    // upper storey
    const up = top + 0.58, ah = 2.0, a = 0.5, q = arched(0, a, up + 0.15, up + 1.25, a, 8);
    R.box('plain', 0, up, 0.12, 2.3, ah, 0.24, dim); R.pic('gold', 0, up, 0.25, 2.3, ah); R.plate('plain', q, 0.26, rgb('#35506a')); R.plate('plain', arched(0, a + 0.1, up + 0.05, up + 1.25, a + 0.1, 8), 0.255, GOLD, { d: 0.1, holes: [q.slice().reverse()] });
    R.saint(0, up + 0.15, 0.42, 1.35, rgb('#2e2a28'), CLOTH);
    for (const s of [-1, 1]) {
        R.column(s * 0.95, up, 0.36, 0.09, ah, rgb('#b98a3a'), rgb('#dcb35c'), {});
        const o = []; for (let i = 0; i <= 10; i++) { const t = i / 10; o.push([s * (1.15 + 1.55 * t), up + 1.6 * (1 - t) ** 1.8 + 0.15]); }
        R.plate('plain', [[s * 1.15, up], ...o, [s * 2.7, up]][s > 0 ? 'slice' : 'reverse'](), 0.1, GOLD, { d: 0.12 }); R.add('plain', new THREE.TorusGeometry(0.2, 0.06, 6, 14).translate(s * 2.55, up + 0.28, 0.24), GOLD);
        R.saint(s * 1.75, up + 0.55, 0.3, 0.75, GOLD, rgb('#e8c878'), { halo: false, gold: 0.5 });
    }
    R.box('plain', 0, up + ah, 0.25, 2.5, 0.12, 0.6, GOLD); R.crown('arc', up + ah + 0.12, 1.9, 0.5, GOLD, 'gold');
    // the chamber behind: green walls with gold, very bright
    const green = rgb('#6f9a72');
    R.frame(0, HIGH, BACK); R.plate('plain', [[-1.6, base - 0.2], [1.6, base - 0.2], [1.6, 6.4], [-1.6, 6.4]], 0, green); for (const x of [-1.1, 0, 1.1]) R.pic('gold', x, base, 0.012, 0.36, 3.9, white, { part: [0.2, 0, 0.8, 1] });
    for (const s of [-1, 1]) { R.frame(s * 1.6, HIGH, (BACK + FRONT) / 2, -s * PI / 2); R.plate('plain', [[-0.95, base - 0.2], [0.95, base - 0.2], [0.95, 6.4], [-0.95, 6.4]], 0, green); R.pic('gold', 0, base, 0.012, 0.5, 3.9); }
    R.frame(0, HIGH, (BACK + FRONT) / 2); R.box('plain', 0, 6.3, 0, 3.2, 0.1, 1.9, rgb('#8fb08a')); R.box('plain', 0, base - 0.25, 0, 3.2, 0.1, 1.9, RED);
    // the Virgin, seated, with the Child: gold, a silver halo, clouds and two angels at her feet
    const G = rgb('#dcb35c'), S = rgb('#d9dce0'), y = base + 0.55, z = 0.25;
    R.box('plain', 0, base - 0.15, z, 1.1, 0.35, 0.7, GOLD); for (let i = 0; i < 9; i++) R.ball((i - 4) * 0.13, base + 0.34 + (i % 2) * 0.07, z + 0.12, 0.13, rgb('#eceff2')); for (const s of [-1, 1]) R.ball(s * 0.3, base + 0.4, z + 0.3, 0.085, rgb('#e3bd97'));
    R.box('plain', 0, y, z - 0.12, 0.72, 1.0, 0.3, OLD);
    const part = (geo, x, yy, zz, col) => R.add('plain', geo.translate(x, y + yy, z + zz), col);
    part(new THREE.CylinderGeometry(0.27, 0.36, 0.62, 12), 0, 0.31, 0.12, G); part(new THREE.SphereGeometry(0.3, 12, 8).scale(1.05, 0.6, 1), 0, 0.62, 0.12, GOLD); part(new THREE.CylinderGeometry(0.15, 0.25, 0.55, 12), 0, 0.92, 0.0, G);
    part(new THREE.SphereGeometry(0.125, 12, 9).scale(0.9, 1.15, 1), 0, 1.33, 0.03, rgb('#d9ae80')); part(new THREE.SphereGeometry(0.155, 12, 9).scale(1, 1.15, 0.9), 0, 1.35, -0.03, GOLD); part(new THREE.CylinderGeometry(0.15, 0.11, 0.14, 10, 1, true), 0, 1.53, 0, S);
    for (const s of [-1, 1]) part(new THREE.CapsuleGeometry(0.055, 0.34, 3, 7).rotateX(-0.9).rotateZ(s * 0.25), s * 0.24, 0.9, 0.16, G);
    part(new THREE.CapsuleGeometry(0.1, 0.24, 3, 8), -0.13, 0.86, 0.26, rgb('#e8c878')); part(new THREE.SphereGeometry(0.075, 9, 7), -0.13, 1.12, 0.28, rgb('#d9ae80')); part(new THREE.CylinderGeometry(0.075, 0.055, 0.07, 8, 1, true), -0.13, 1.21, 0.27, S);
    part(new THREE.TorusGeometry(0.36, 0.02, 5, 28), 0, 1.4, -0.12, S); for (let i = 0; i < 24; i++) part(new THREE.BoxGeometry(0.02, 0.12, 0.01).translate(0, 0.44, 0).rotateZ(i * PI / 12), 0, 1.4, -0.12, S);
}

// ---------------------------------------------------------------- drawings
// Eight by eight cement tiles: sprigs of olive on cream, rows of pink flowers that run slantwise, dark stars on white
function flowers() {
    const c = document.createElement('canvas'), n = 1024, s = 128, g = c.getContext('2d'), r = rng('flowers');
    c.width = c.height = n;
    const leaf = (x, y, a, l, w, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(l / 2, 0, l / 2, w, 0, 0, 7); g.fill(); g.restore(); };
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const k = (i + j) % 4, x = i * s, y = j * s;
        g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip(); g.translate(x + s / 2, y + s / 2);
        g.fillStyle = k === 2 && (i - j + 8) % 4 === 0 ? '#e9e4d6' : '#dccfae'; g.fillRect(-s / 2, -s / 2, s, s);
        if (k === 0) {
            for (let q = 0; q < 6; q++) leaf(0, 0, q * PI / 3 + 0.3, 40, 12, '#c98078'); for (let q = 0; q < 6; q++) leaf(0, 0, q * PI / 3 + 0.8, 26, 8, '#dba39a'); g.fillStyle = '#8f4a44'; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill();
            for (const [a, b] of [[-1, 1], [1, -1]]) for (let q = -1; q < 2; q++) leaf(a * 30, b * 30, Math.atan2(b, a) + q * 0.6, 30, 6, '#7f8a5c');
        } else if (k === 2 && (i - j + 8) % 4 === 0) { g.fillStyle = '#3f4038'; g.beginPath(); for (let q = 0; q < 16; q++) { const a = q * PI / 8, l = q % 2 ? 14 : 42; g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.fill(); g.fillStyle = '#e9e4d6'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); }
        else { g.strokeStyle = '#8b8c60'; g.lineWidth = 4; g.beginPath(); g.moveTo(-44, 40); g.quadraticCurveTo(0, 14, 40, -42); g.stroke(); for (let q = 0; q < 5; q++) { const t = q / 5, X = -40 + t * 76, Y = 36 - t * 70 + Math.sin(t * PI) * 8; leaf(X, Y, -1.7, 28, 6, '#8d9467'); leaf(X, Y, 0.3, 28, 6, '#9aa076'); } }
        g.fillStyle = `rgba(70,50,30,${r() * 0.07})`; g.fillRect(-s, -s, 2 * s, 2 * s);
        g.restore(); g.strokeStyle = 'rgba(80,66,48,0.55)'; g.lineWidth = 2; g.strokeRect(x, y, s, s);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
}

// Coloured glass: a round-headed window in the left quarter, a rose in the right half
function stained() {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 1024; c.height = 512;
    const star = (x, y, a, b, n, col) => { g.fillStyle = col; g.beginPath(); for (let q = 0; q < 2 * n; q++) { const t = q * PI / n, l = q % 2 ? b : a; g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); } g.fill(); };
    g.fillStyle = '#e9dfb8'; g.fillRect(0, 0, 256, 512);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) {
        const x = i * 85, y = j * 85; star(x, y, 40, 26, 8, '#c8332a'); star(x, y, 14, 9, 8, '#f0cf5a');
        g.fillStyle = '#3f8f5a'; g.fillRect(x + 34, y + 20, 17, 46); g.fillRect(x + 20, y + 34, 46, 17);
    }
    g.strokeStyle = '#26221e'; g.lineWidth = 3; for (let k = 0; k <= 12; k++) { g.beginPath(); g.moveTo(0, k * 42.5); g.lineTo(256, k * 42.5); g.stroke(); if (k < 7) { g.beginPath(); g.moveTo(k * 42.5, 0); g.lineTo(k * 42.5, 512); g.stroke(); } }
    g.translate(768, 256); g.fillStyle = '#2a2520'; g.fillRect(-256, -256, 512, 512);
    const petal = (l, w, at, cols, n, turn = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i * 2 * PI / n + turn); g.translate(0, -at); for (const s of [-1, 1]) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(0, l * 0.9); g.bezierCurveTo(s * w * 1.5, l * 0.1, s * w * 1.2, -l, 0, -l * 0.45); g.fill(); } g.fillStyle = '#f3e3a0'; g.beginPath(); g.arc(0, 0, w * 0.3, 0, 7); g.fill(); g.restore(); } };
    petal(62, 34, 176, ['#c8332a', '#2f62b8', '#3f9a5a', '#e6b83a'], 12); petal(44, 24, 96, ['#e6b83a', '#c8332a', '#2f62b8'], 9, 0.2);
    for (let i = 0; i < 12; i++) { g.save(); g.rotate((i + 0.5) * PI / 6); g.fillStyle = i % 2 ? '#7fb6d8' : '#d98a3a'; g.beginPath(); g.arc(0, -226, 20, 0, 7); g.fill(); g.restore(); }
    for (let q = 0; q < 4; q++) { g.rotate(PI / 2); g.fillStyle = '#c8332a'; g.beginPath(); g.arc(0, -20, 20, 0, 7); g.fill(); } g.fillStyle = '#f3e3a0'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
}
