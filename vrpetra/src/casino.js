// The round corner of Es Casino, where Carrer de Manacor leaves the square: an arched entrance between two columns, the name
// above it and a balcony that follows the curve. After the photo of the Catastro; the walls and the roof come from houses.js.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { box, leaf, side } from './shapes.js';

const HOUSE = '3fab23c6-a7fe', WOOD = rgb('#4b2c1c');

export function buildCasino(world, materials) {
    const group = new THREE.Group(), b = world.data.buildings.find(k => k.id === HOUSE), v = b?.v.find(k => k.pts.length > 12);
    if (!v) return group;
    for (let i = 0; i < 10; i++) world.handmade.add(`${HOUSE}/${b.v.indexOf(v)}/${i}`);
    // the curve: s metres from its middle, to the right seen from the street, o metres outwards
    const P = v.pts, length = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), turn = i => Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]);
    const at = [0];
    for (let i = 0; i < 10; i++) at.push(at[i] + length(P[i], P[i + 1]));
    const half = at[10] / 2, before = Math.atan2(P[0][1] - P.at(-1)[1], P[0][0] - P.at(-1)[0]), after = turn(10);
    const place = (s, o = 0) => {
        const d = s + half, i = Math.min(9, Math.max(0, at.findLastIndex(k => k <= d)));
        const k = Math.min(1, Math.max(0, (d - at[i]) / (at[i + 1] - at[i]))), straight = d < 0 ? before : d > at[10] ? after : turn(i), over = d < 0 ? d : Math.max(0, d - at[10]);
        const x = P[i][0] + (P[i + 1][0] - P[i][0]) * k + Math.cos(straight) * over, z = P[i][1] + (P[i + 1][1] - P[i][1]) * k + Math.sin(straight) * over;
        const a = before + THREE.MathUtils.euclideanModulo(after - before + Math.PI, 2 * Math.PI) * Math.min(1, Math.max(0, d / at[10])) - Math.PI * Math.min(1, Math.max(0, d / at[10]));
        return { x: x - Math.sin(a) * o, z: z + Math.cos(a) * o, a };
    };
    const mid = place(0, 1), low = world.height(mid.x, mid.z);
    const point = (s, y, o) => { const p = place(s, o); return [p.x, low + y, p.z]; };
    const facing = (s, o = 0) => { const p = place(s, o); return side(p.x, p.z, -p.a).setPosition(p.x, low, p.z); };
    const S = new Mesher(), D = new Mesher(), O = new Mesher(), G = new Mesher();
    const stone = rgb('#e2cfae'), pale = rgb('#d9cbb0');
    // a band along the curve: lower and upper edge and distance from the wall, each a function of s
    const band = (M, from, to, y0, y1, o0, o1, col, n = 24) => {
        for (let i = 0; i < n; i++) {
            const s = from + (to - from) * i / n, t = from + (to - from) * (i + 1) / n;
            M.quad(point(s, y0(s), o0(s)), point(t, y0(t), o0(t)), point(t, y1(t), o1(t)), point(s, y1(s), o1(s)), [s / 4, y0(s) / 4], [t / 4, y0(t) / 4], [t / 4, y1(t) / 4 + 0.1], [s / 4, y1(s) / 4 + 0.1], col);
        }
    };
    const flat = k => () => k;

    // --- entrance: folding glass doors in dark wood under a low arch, the middle one open
    const W = 1.3, SPRING = 3.2, head = (s, w, h) => SPRING + h * Math.sqrt(Math.max(0, 1 - (s / w) ** 2));
    band(D, -W, W, flat(0.02), s => head(s, W, 0.65), flat(0.03), flat(0.03), [0.006, 0.005, 0.004], 32);
    band(S, -W - 0.16, W + 0.16, s => Math.abs(s) < W ? head(s, W, 0.65) : SPRING, s => head(s, W + 0.16, 0.8), flat(0.09), flat(0.09), stone, 48);
    band(S, -W, W, s => head(s, W, 0.65), s => head(s, W, 0.65), flat(0.02), flat(0.09), stone.map(k => k * 0.7), 32);
    const bar = (s, y, w, h, o = 0.05) => box(G, facing(s), 0, y, o, w, h, 0.06, WOOD);
    for (const s of [-1.26, -0.62, 0.62, 1.26]) bar(s, 0.02, 0.09, head(s, W, 0.65) - 0.06);
    for (const [y, h] of [[2.95, 0.09], [3.2, 0.05]]) band(G, -1.26, 1.26, flat(y), flat(y + h), flat(0.085), flat(0.085), WOOD);
    for (const m of [-0.94, 0.94]) {
        band(G, m - 0.3, m + 0.3, flat(0.04), flat(0.85), flat(0.06), flat(0.06), WOOD, 4);
        band(D, m - 0.3, m + 0.3, flat(0.85), flat(2.95), flat(0.055), flat(0.055), [0.045, 0.045, 0.04], 4);
        for (const s of [m - 0.1, m + 0.1]) bar(s, 0.85, 0.03, 2.1);
        for (const y of [1.6, 2.3]) band(G, m - 0.3, m + 0.3, flat(y), flat(y + 0.035), flat(0.09), flat(0.09), WOOD, 4);
    }
    for (const a of [0.6, 1.1, 1.57, 2.04, 2.54]) G.add(new THREE.BoxGeometry(0.03, 0.5, 0.03).translate(0, 0.25, 0).rotateZ(a - Math.PI / 2).translate(0, 3.25, 0.07), facing(0), WOOD);
    // columns
    for (const s of [-1.48, 1.48]) {
        const p = place(s, 0.2), y = low - 0.1;
        S.prism(p.x, y, p.z, 0.2, 0.2, 0.22, 16, 4, stone);
        S.prism(p.x, y + 0.22, p.z, 0.17, 0.13, 0.08, 16, 4, stone, 0, false);
        S.prism(p.x, y + 0.3, p.z, 0.13, 0.115, 2.75, 16, 4, stone, 0, false);
        S.prism(p.x, y + 3.05, p.z, 0.12, 0.2, 0.14, 16, 4, stone, 0, false);
        box(S, facing(s, 0.2), 0, 3.09, 0, 0.42, 0.13, 0.4, stone);
        world.addCircle(p.x, p.z, 0.2);
    }

    // --- balcony: a stepped slab, turned balusters and a rail
    const FLOOR = 4.95, END = 2.25, bow = s => 0.95 * Math.sqrt(Math.max(0, 1 - Math.abs(s / END) ** 3));
    const steps = [[4.5, 4.66, 0.72], [4.66, 4.8, 0.88], [4.8, FLOOR, 1.04]];
    steps.forEach(([y0, y1, k], i) => {
        const inner = i ? steps[i - 1][2] : 0;
        band(S, -END, END, flat(y0), flat(y1), s => bow(s) * k, s => bow(s) * k, pale, 40);
        band(S, -END, END, flat(y0), flat(y0), s => bow(s) * inner, s => bow(s) * k, pale, 40);
    });
    band(S, -END, END, flat(FLOOR), flat(FLOOR), s => bow(s) * 1.04, flat(0), pale, 40);
    const rail = (y0, y1, d) => {
        band(S, -END, END, flat(y0), flat(y1), s => bow(s) + d, s => bow(s) + d, pale, 40);
        band(S, END, -END, flat(y0), flat(y1), s => bow(s) - 0.12 - d, s => bow(s) - 0.12 - d, pale, 40);
        band(S, -END, END, flat(y1), flat(y1), s => bow(s) + d, s => bow(s) - 0.12 - d, pale, 40);
        band(S, -END, END, flat(y0), flat(y0), s => bow(s) - 0.12 - d, s => bow(s) + d, pale, 40);
    };
    rail(FLOOR, FLOOR + 0.07, 0);
    rail(FLOOR + 0.72, FLOOR + 0.82, 0.02);
    let last = null;
    for (let s = -END + 0.01; s < END; s += 0.01) {                     // evenly spread along the edge
        const q = place(s, Math.max(0.05, bow(s) - 0.06));
        if (last && Math.hypot(q.x - last.x, q.z - last.z) < 0.19) continue;
        last = q;
        for (const [y, r0, r1, h] of [[0.07, 0.05, 0.03, 0.06], [0.13, 0.03, 0.055, 0.14], [0.27, 0.055, 0.028, 0.2], [0.47, 0.028, 0.045, 0.25]])
            S.prism(q.x, low + FLOOR + y, q.z, r0, r1, h, 7, 4, pale, 0, false);
    }
    // the door to the balcony in its sunken panel
    const door = facing(-0.12);
    box(S, door, 0, FLOOR, -0.05, 1.3, 2.42, 0.12, rgb('#dcbba2'));
    leaf(O, door, 'persiana', 0, FLOOR, 1.02, 2.16, 0.02, rgb('#5a3830'));

    // the cornice of the straight walls goes on round the curve
    const EAVES = v.t / 100 - low - 0.02, e = half + 0.05;
    band(S, -e, e, flat(EAVES - 0.42), flat(EAVES - 0.1), flat(0.02), flat(0.26), pale);
    band(G, -e, e, flat(EAVES - 0.1), flat(EAVES + 0.03), flat(0.3), flat(0.3), rgb('#6f665c'));
    band(G, -e, e, flat(EAVES - 0.1), flat(EAVES - 0.1), flat(0), flat(0.3), rgb('#6f665c'));
    band(G, -e, e, flat(EAVES + 0.03), flat(EAVES + 0.06), flat(0.3), flat(-0.1), rgb('#8d8172'));

    // --- the name, along the arch
    const c = document.createElement('canvas'), LOW = 3.55, TALL = 0.9, WIDE = 3;
    c.width = 1200; c.height = 360;
    const g = c.getContext('2d'), text = 'ES CASINO', scale = c.width / WIDE;
    g.fillStyle = '#3d2a24';
    g.font = `italic 700 ${0.34 * scale}px "Palatino Linotype", Palatino, Georgia, serif`;
    g.textAlign = 'center';
    [...text].forEach((k, i) => {
        const a = Math.PI * (0.84 - 0.68 * i / (text.length - 1)), x = Math.cos(a) * 1.5, y = SPRING + Math.sin(a) * 0.82;
        g.save();
        g.translate((x + WIDE / 2) * scale, (LOW + TALL - y) * scale);
        g.rotate(Math.atan2(Math.cos(a) * 0.82, Math.sin(a) * 1.5));
        g.fillText(k, 0, 0);
        g.restore();
    });
    const map = new THREE.CanvasTexture(c), T = new Mesher(), n = 16;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    for (let i = 0; i < n; i++) {
        const s = WIDE * (i / n - 0.5), t = WIDE * ((i + 1) / n - 0.5);
        T.quad(point(s, LOW, 0.1), point(t, LOW, 0.1), point(t, LOW + TALL, 0.1), point(s, LOW + TALL, 0.1), [i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1], [1, 1, 1]);
    }
    group.add(S.mesh(materials.stone), D.mesh(materials.dark, false), G.mesh(materials.plain), O.mesh(materials.openings),
        T.mesh(new THREE.MeshLambertMaterial({ map, transparent: true, vertexColors: true }), false));
    return group;
}
