// The supermarket on the corner of Carrer de Ciutat and Carrer de Manacor: the narrow front with its iron balcony and the
// panel in the old doorway, and the open door round the corner under its sign. After a photo taken in the street; the walls and
// the roof come from houses.js. The lettering and the panel are drawn here, they are no copies.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { opening } from './openings.js';
import { between, box } from './shapes.js';

const HOUSE = '441adc3b-f33a', BROWN = '#5b4339', FLOOR = 3.62, SEAM = 3.24;
const PANEL = [0.85, 2.3, 0.14, 2.75], DOOR = [3.3, 4.45, 2.35], WINDOW = 6.35;      // metres from the left end of each front
const pts = (world, part) => world.data.buildings.find(b => b.id === HOUSE)?.v[part]?.pts;
const through = (a, b, y0, y1) => ({ a, b, y0, y1, rise: 0, through: true });

function fronts(world) {
    const a = pts(world, 9), b = pts(world, 10);
    if (!a || !b) return null;
    const on = (p, q) => between(p, q, world.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2));
    return { corner: on(a[0], a[1]), street: on(a[1], b[1]), y: p => world.height(...p), a, b };
}

// Before the houses are built: the openings
export function openEsCine(world) {
    const f = fronts(world);
    if (!f) return;
    const foot = k => k.m.elements[13], c = foot(f.corner), s = foot(f.street);
    const shut = (x, y, w, h) => Object.assign(opening('persiana', x, y, BROWN, 9, { w, h }), { floor: y });
    world.cutouts.set(`${HOUSE}/9/0`, () => [through(PANEL[0], PANEL[1], c + PANEL[2], c + PANEL[3]), shut(1.62, c + FLOOR + 0.02, 1.9, 2.45)]);
    world.cutouts.set(`${HOUSE}/9/1`, () => []);
    world.cutouts.set(`${HOUSE}/10/0`, () => [through(DOOR[0] - SEAM, DOOR[1] - SEAM, s, s + DOOR[2]), shut(WINDOW - SEAM, s + 3.8, 1.45, 1.2)]);
    for (const k of ['9/0', '9/1', '10/0']) world.handmade.add(`${HOUSE}/${k}`);
}

export function buildEsCine(world, materials) {
    const group = new THREE.Group(), f = fronts(world);
    if (!f) return group;
    const M = {}, text = lettering();
    for (const k of ['stone', 'plain', 'dark']) M[k] = new Mesher();
    corner(world, M, text, f.corner);
    street(world, M, text, f.street);
    for (const k in M) if (!M[k].empty) group.add(M[k].mesh(materials[k], k !== 'dark'));
    group.add(text.mesh());
    return group;
}

const IRON = [0.05, 0.05, 0.055], GREY = rgb('#8b8e8e'), WHITE = rgb('#eceae4'), STONE = rgb('#cdbfa8'), PLASTER = rgb('#c9b296');

// Four sides of an opening from the wall back to `d`
function reveal(M, m, [a, b], y0, y1, d, col) {
    box(M, m, a - 0.02, y0, -d / 2, 0.04, y1 - y0, d, col); box(M, m, b + 0.02, y0, -d / 2, 0.04, y1 - y0, d, col);
    box(M, m, (a + b) / 2, y1, -d / 2, b - a, 0.04, d, col); box(M, m, (a + b) / 2, y0 - 0.04, -d / 2, b - a, 0.04, d, col);
}

function corner(world, { stone, plain }, text, { m, l }) {
    const [a, b, y0, y1] = PANEL, x = (a + b) / 2;
    reveal(plain, m, [a, b], y0, y1, 0.14, PLASTER);
    box(stone, m, x, y0 - 0.1, 0.02, b - a + 0.1, 0.1, 0.12, STONE);
    box(plain, m, x, y0, -0.12, b - a, y1 - y0, 0.03, WHITE);
    text.put('panel', m, x + 0.02, y0 + 0.07, -0.1, b - a - 0.1, y1 - y0 - 0.1);
    // the balcony: a slab with a moulding, from corner to corner, with thin bars and two pots
    const D = 0.72, from = 0.02, to = l - 0.02, c = (from + to) / 2, w = to - from;
    [[FLOOR - 0.24, 0.08, 0.5], [FLOOR - 0.16, 0.07, 0.62], [FLOOR - 0.09, 0.09, D + 0.06]].forEach(([y, h, d]) => box(stone, m, c, y, d / 2, w - 2 * (D - d) * 0.5, h, d, STONE));
    const rail = (y, h, t) => {
        box(plain, m, c, y, D - 0.02, w, h, t, IRON);
        for (const s of [from, to]) box(plain, m, s, y, D / 2, t, h, D, IRON);
    };
    rail(FLOOR + 0.08, 0.025, 0.02); rail(FLOOR + 0.98, 0.03, 0.045);
    const n = Math.round(w / 0.12);
    for (let i = 0; i <= n; i++) box(plain, m, from + w * i / n, FLOOR, D - 0.02, i % n ? 0.014 : 0.03, 0.98, i % n ? 0.014 : 0.03, IRON);
    for (const s of [from, to]) for (let i = 1; i < 6; i++) box(plain, m, s, FLOOR, D * i / 6, 0.014, 0.98, 0.014, IRON);
    for (const s of [from + 0.22, to - 0.2]) {
        const [px, py, pz] = new THREE.Vector3(s, FLOOR, D - 0.2).applyMatrix4(m).toArray();
        plain.prism(px, py, pz, 0.075, 0.105, 0.2, 10, 3, rgb('#9a5238'));
    }
    // small things on the wall: a bell box, the plate of the street
    box(plain, m, 0.42, 2.42, 0.05, 0.16, 0.26, 0.1, rgb('#4b4d4f'));
    box(plain, m, l - 0.33, 2.2, 0.012, 0.34, 0.38, 0.024, WHITE);
    box(plain, m, l - 0.33, 2.23, 0.014, 0.3, 0.17, 0.026, rgb('#2f6fae'));
    // no entry, on its post at the kerb
    const p = new THREE.Vector3(0.3, 0, 0.42).applyMatrix4(m), g = world.height(p.x, p.z), at = m.clone().setPosition(p.x, g, p.z);
    box(plain, at, 0, 0, 0, 0.06, 2.3, 0.05, GREY);
    const disc = (r, z, col) => plain.add(new THREE.CircleGeometry(r, 28).translate(0, 2.05, z), at, col);
    disc(0.31, 0.034, WHITE); disc(0.295, 0.037, rgb('#c3202c'));
    plain.add(new THREE.PlaneGeometry(0.43, 0.1).translate(0, 2.05, 0.04), at, WHITE);
    plain.add(new THREE.CircleGeometry(0.31, 28).rotateY(Math.PI).translate(0, 2.05, 0.03), at, GREY);
    world.addCircle(p.x, p.z, 0.08);
}

function street(world, { stone, plain, dark }, text, { m, l }) {
    const [a, b, top] = DOOR, x = (a + b) / 2, d = 1.7, O = [0, 0];
    // the open door: white leaves folded to the right, and the first shelves behind it
    const at = (p, q, r) => new THREE.Vector3(p, q, r).applyMatrix4(m).toArray(), quad = (M, p, col) => M.quad(...p.map(k => at(...k)), O, O, O, O, col);
    const inner = rgb('#5b564d');
    quad(dark, [[a, 0, -d], [b, 0, -d], [b, top, -d], [a, top, -d]], [0.09, 0.085, 0.075]);
    quad(plain, [[a, 0, 0], [a, 0, -d], [a, top, -d], [a, top, 0]], inner); quad(plain, [[b, 0, -d], [b, 0, 0], [b, top, 0], [b, top, -d]], inner);
    quad(plain, [[a, top, -d], [b, top, -d], [b, top, 0], [a, top, 0]], inner); quad(plain, [[a, 0.05, 0], [b, 0.05, 0], [b, 0.05, -d], [a, 0.05, -d]], rgb('#8f8a80'));
    box(stone, m, x, -0.1, 0.0, b - a, 0.15, 0.1, STONE);
    for (const s of [a + 0.03, b - 0.03]) box(plain, m, s, 0.05, -0.05, 0.06, top - 0.05, 0.1, WHITE);
    for (const s of [0, 0.05]) box(plain, m, b - 0.1 - s, 0.06, -0.38, 0.035, top - 0.12, 0.5, WHITE);
    box(plain, m, x, top - 0.08, -0.05, b - a, 0.08, 0.1, WHITE);
    const goods = ['#b8323a', '#d9a13a', '#3f7d4e', '#e4e0d4', '#345f97', '#c4632e'];
    for (let k = 0; k < 5; k++) {
        const y = 0.35 + k * 0.38;
        box(plain, m, a + 0.4, y - 0.03, -1.45, 0.78, 0.025, 0.32, rgb('#b9b5aa'));
        for (let i = 0; i < 6; i++) box(plain, m, a + 0.1 + i * 0.12, y, -1.42, 0.1, 0.16 + (i * 7 + k * 3) % 5 * 0.025, 0.12, rgb(goods[(i + k * 2) % 6]).map(v => v * 0.55));
    }
    box(plain, m, a + 0.32, 0.06, -0.5, 0.38, 0.3, 0.32, rgb('#2f9fb4')); box(plain, m, a + 0.32, 0.36, -0.5, 0.34, 0.24, 0.28, rgb('#3a86a8'));
    // the sign over the door and the one that sticks out near the corner
    box(plain, m, x - 0.05, 2.42, 0.12, 2.1, 0.55, 0.2, WHITE);
    text.put('sign', m, x - 0.05, 2.44, 0.224, 2.04, 0.51);
    const S = 1.45;
    box(plain, m, S, 3.38, 0.47, 0.14, 0.62, 0.7, WHITE);
    for (const e of [-1, 1]) text.put('small', m.clone().multiply(new THREE.Matrix4().makeRotationY(e * Math.PI / 2).setPosition(S + e * 0.073, 0, 0.47)), 0, 3.4, 0, 0.64, 0.57);
    box(plain, m, S, 3.6, 0.06, 0.05, 0.05, 0.12, GREY);
    // the post of the cables, the meter, the notice board, the grille, the end of a gutter
    box(plain, m, 1.2, -0.1, 0.07, 0.08, 3.1, 0.08, GREY);
    box(plain, m, 0.52, 1.35, 0.012, 0.36, 0.72, 0.024, rgb('#5d564e')); box(plain, m, 0.52, 1.38, 0.014, 0.3, 0.66, 0.026, rgb('#6c645b'));
    box(plain, m, 2.62, 1.3, 0.04, 0.8, 0.86, 0.08, rgb('#d5d6d4')); text.put('board', m, 2.62, 1.36, 0.083, 0.68, 0.74);
    box(plain, m, 5.2, 1.95, 0.015, 0.42, 0.52, 0.03, rgb('#c9c9c4'));
    for (let i = 0; i < 6; i++) box(plain, m, 5.2, 2.0 + i * 0.075, 0.034, 0.36, 0.012, 0.01, rgb('#8e8f8c'));
    const pipe = rgb('#77746d');
    box(plain, m, 5.05, 5.5, 0.09, 0.1, 0.1, 0.18, rgb('#a55b3b'));
    plain.add(new THREE.BoxGeometry(0.09, 0.62, 0.09).rotateZ(-0.45).translate(4.92, 5.22, 0.12), m, pipe); box(plain, m, 4.79, 4.72, 0.12, 0.09, 0.26, 0.09, pipe);
    // the stone frame of the window
    const w = 0.725, y0 = 3.8, h = 1.2;
    for (const e of [-1, 1]) box(stone, m, WINDOW + e * (w + 0.09), y0, 0.012, 0.18, h, 0.024, STONE);
    box(stone, m, WINDOW, y0 + h, 0.012, 2 * w + 0.36, 0.2, 0.024, STONE); box(stone, m, WINDOW, y0 - 0.1, 0.07, 2 * w + 0.42, 0.1, 0.14, STONE);
}

// --- what is written, all on one sheet
function lettering() {
    const S = 1024, c = document.createElement('canvas'), M = new Mesher(), GREEN = '#1f6b4a', ORANGE = '#e98a35', FONT = 'Verdana, Arial, sans-serif';
    c.width = c.height = S;
    const g = c.getContext('2d'), spot = {};
    const draw = (name, x, y, w, h, fill) => { spot[name] = [x, y, w, h]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fill(w, h); g.restore(); };
    const paint = (col, ...r) => { g.fillStyle = col; g.fillRect(...r); };
    const words = (t, x, y, size, col, most) => { g.fillStyle = col; g.font = `700 ${size}px ${FONT}`; g.fillText(t, x, y, most); };
    const slant = (x, w, h, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, h); g.lineTo(x + h * 0.25, 0); g.lineTo(x + h * 0.25 + w, 0); g.lineTo(x + w, h); g.fill(); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    draw('panel', 0, 0, 440, 820, (w, h) => {
        paint(GREEN, 0, 0, w, h);
        for (const [col, r] of [[ORANGE, 340], ['#f4f3ee', 296]]) { g.fillStyle = col; g.beginPath(); g.arc(w / 2, 130, r, 0, 7); g.fill(); }
        paint('#f4f3ee', 0, 0, w, 180);
        words('SUPERMERCAT', w / 2, 74, 50, GREEN, w - 40); words('ES CINE', w / 2, 146, 84, GREEN, w - 40); words('idò', w / 2 + 14, 290, 84, GREEN);
        for (let i = 0; i < 10; i++) {
            const x = 18 + (i % 5) * 83, y = 508 + (i > 4 ? 106 : 0);
            g.fillStyle = '#eef0ea'; g.beginPath(); g.roundRect(x, y, 70, 92, 14); g.fill();
            g.fillStyle = ['#c65a3c', '#d9a13a', '#5f93b8', '#8aa86a', '#b98a5e'][(i * 3) % 5]; g.beginPath(); g.arc(x + 35, y + 38, 17, 0, 7); g.fill(); paint('#7d8a80', x + 14, y + 68, 42, 7);
        }
        g.fillStyle = '#efb93a'; g.beginPath(); [[120, 744], [246, 744], [246, 722], [312, 764], [246, 806], [246, 784], [120, 784]].forEach(p => g.lineTo(...p)); g.fill();
    });
    draw('sign', 0, 830, 760, 190, (w, h) => {
        paint('#f4f3ee', 0, 0, w, h);
        words('idò', 92, 84, 76, GREEN); paint('#9db4a6', 34, 142, 118, 10);
        slant(168, 40, h, ORANGE); slant(w - 98, 26, h, ORANGE); slant(w - 66, 90, h, GREEN);
        words('SUPERMERCAT', 440, 48, 42, GREEN, 400); words('ES CINE', 430, 124, 92, GREEN, 410);
    });
    draw('small', 450, 0, 256, 228, (w, h) => {
        paint('#f4f3ee', 0, 0, w, h); words('idò', w / 2, 58, 84, GREEN);
        paint(GREEN, 0, 116, w, h); words('SUPERMERCAT', w / 2, 142, 26, '#f4f3ee', w - 30); words('ES CINE', w / 2, 186, 50, '#f4f3ee', w - 30);
    });
    draw('board', 450, 240, 256, 280, (w, h) => {
        paint('#a98c66', 0, 0, w, h);
        [[14, 16, 70, 96, '#eceae2'], [96, 24, 62, 84, '#c9d6de'], [170, 14, 74, 104, '#eeeae0'], [22, 132, 90, 64, '#e9d9b0'], [124, 126, 54, 78, '#eceae2'], [190, 136, 54, 72, '#d9b8b0'], [40, 212, 76, 56, '#e6e6e0'], [132, 218, 96, 50, '#eceae2']]
            .forEach(([x, y, a, b, col]) => { paint(col, x, y, a, b); for (let k = 10; k < b - 8; k += 12) paint('rgba(70,70,70,0.45)', x + 8, y + k, a - 16 - (k * 7) % 20, 4); });
    });
    return {
        put(name, m, x, y, z, w, h) {                              // middle, foot, distance from the wall, size
            const [a, b, p, q] = spot[name], u = [(a + 1) / S, (a + p - 1) / S], v = [1 - (b + q - 1) / S, 1 - (b + 1) / S];
            const k = (i, j) => new THREE.Vector3(x + (i - 0.5) * w, y + j * h, z).applyMatrix4(m).toArray();
            M.quad(k(0, 0), k(1, 0), k(1, 1), k(0, 1), [u[0], v[0]], [u[1], v[0]], [u[1], v[1]], [u[0], v[1]], [1, 1, 1]);
        },
        mesh() {
            const map = new THREE.CanvasTexture(c);
            map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
            return M.mesh(new THREE.MeshLambertMaterial({ map, vertexColors: true }), false);
        },
    };
}
