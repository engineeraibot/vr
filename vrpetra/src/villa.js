// The house with the tower opposite the theatre, after a photo taken in the street: the tower with its open gallery, the
// terrace with a balustrade, the low wing under tiles, and the garden fence with stone pillars. Outline and heights are from
// the map and the laser survey; the sides that the photo does not show are plain.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { arch, between, box, leaf, plate, rect, roof, sheet } from './shapes.js';

const HOUSE = '3b4a76d1-0754', PARTS = [1, 3, 5, 6];          // the parts that are built here and not in houses.js
const at = ([x, n]) => [x, -n];
const of = world => world.data.buildings.find(b => b.id === HOUSE);

export function openVilla(world) {
    const b = of(world);
    if (b) for (const i of PARTS) if (b.v[i]) b.v[i].own = true;
}

export function buildVilla(world, materials) {
    const group = new THREE.Group();
    if (!of(world)) return group;
    const W = new Mesher(), S = new Mesher(), P = new Mesher(), T = new Mesher(), O = new Mesher(), D = new Mesher();
    const y = world.height(303, -28), wall = rgb('#ead3a6'), old = rgb('#c9bda6'), stone = rgb('#d9ccb0'), yellow = rgb('#dcbf84'), green = rgb('#1f6b4c'), wood = rgb('#5b3722'), dark = [0.03, 0.03, 0.035];
    const ring = list => list.map((p, i) => between(at(p), at(list[(i + 1) % list.length]), y));
    // --- tower: north and west sides from the photo
    const tower = ring([[304.3, 37.3], [305.72, 32.95], [309.82, 34.3], [308.4, 38.6]]), SILL = 11.0, HEAD = 12.35;
    const tall = (w, x, foot, r, h) => { leaf(O, w.m, 'persiana', x, foot, r * 2, h, -0.12, green); };
    tower.forEach((w, i) => {
        const { m, l } = w, north = i === 3, holes = [], open = rect(l / 2, SILL + 0.02, l - 1.3, HEAD - SILL - 0.02);
        if (north) holes.push(arch(l / 2 - 0.33, 0.24, 5.5, 6.65), arch(l / 2 + 0.33, 0.24, 5.5, 6.65), new THREE.Path().absellipse(l / 2, 8.75, 0.27, 0.36, 0, Math.PI * 2, true));
        if (i === 0) holes.push(rect(l * 0.68, 8.6, 0.8, 1.0));
        plate(W, m, sheet(0, l, -1, HEAD + 0.25, [...holes, open]), -0.3, 0.3, north ? old : wall, 3);
        for (const [a, h, d] of [[9.55, 0.12, 0.07], [9.67, 0.14, 0.16], [SILL - 0.3, 0.14, 0.1], [SILL - 0.16, 0.18, 0.2]]) box(S, m, l / 2, a, d / 2, l + d * 2, h, d, i % 2 ? stone : yellow);
        for (const x of [l / 2 - 0.55, l / 2 + 0.55]) { box(S, m, x, SILL, -0.15, 0.2, HEAD - SILL, 0.2, stone); box(S, m, x, HEAD - 0.12, -0.15, 0.3, 0.12, 0.3, stone); }
        if (north) {
            for (const x of [l / 2 - 0.33, l / 2 + 0.33]) { tall(w, x, 5.5, 0.24, 1.4); box(D, m, x, 5.5, -0.2, 0.6, 1.5, 0.02, dark); }
            for (const x of [l / 2 - 0.66, l / 2, l / 2 + 0.66]) box(S, m, x, 5.5, 0.02, 0.13, 1.15, 0.1, stone);
            for (const x of [l / 2 - 0.66, l / 2 + 0.66]) box(S, m, x, 6.45, 0.05, 0.26, 0.22, 0.16, stone);
            box(S, m, l / 2, 5.34, 0.08, 1.6, 0.16, 0.2, stone);
            for (const x of [-0.33, 0.33]) S.add(new THREE.TorusGeometry(0.31, 0.06, 6, 14, Math.PI).translate(l / 2 + x, 6.65, 0.02), m, stone, 4);
            S.add(new THREE.TorusGeometry(0.33, 0.06, 6, 20).scale(1, 1.25, 1).translate(l / 2, 8.75, 0.02), m, stone, 4);
            box(D, m, l / 2, 8.3, -0.25, 0.7, 0.9, 0.02, dark);
        }
        if (i === 0) leaf(O, m, 'persiana', l * 0.68, 8.6, 0.8, 1.0, -0.05, green);
    });
    const corner = (w, o, h) => new THREE.Vector3(-o, h, o).applyMatrix4(w.m).toArray();         // o metres out from the corner at the left end
    const eaves = tower.map(w => corner(w, 0.75, HEAD + 0.1)), top = [0, 1, 2].map(k => tower.reduce((s, w) => s + corner(w, 0, 13.55)[k] / 4, 0));
    const hip = (M, list, tip, col) => list.forEach((p, i) => { const q = list[(i + 1) % list.length]; M.tri(p, tip, q, [0, 0], [0.5, 1], [1, 0], col); });
    eaves.forEach((p, i) => roof(T, p, eaves[(i + 1) % 4], top));
    hip(P, eaves, top, wood);
    tower.forEach(({ m, l }) => box(P, m, l / 2, HEAD + 0.02, 0.72, l + 1.5, 0.09, 0.07, wood));
    // --- the terrace with its balustrade
    const main = ring([[305.1, 23.3], [308.5, 24.5], [305.0, 35.0], [301.6, 33.8]]), FLOOR = 6.75, RAIL = 7.6;
    main.forEach(({ m, l }, i) => {
        const holes = i === 2 ? [arch(l / 2 + 0.2, 0.3, 4.75, 5.75)] : i === 3 ? [rect(l * 0.4, 5.3, 0.5, 0.7)] : [];
        plate(W, m, sheet(0, l, -1, FLOOR + 0.1, holes), -0.3, 0.3, i === 2 ? old : wall, 3);
        for (const [a, h, d] of [[FLOOR - 0.32, 0.12, 0.08], [FLOOR - 0.2, 0.14, 0.18], [FLOOR + 0.02, 0.1, 0.1]]) box(S, m, l / 2, a, d / 2, l + d * 2, h, d, stone);
        if (i === 2) {
            tall({ m }, l / 2 + 0.2, 4.75, 0.3, 1.3);
            S.add(new THREE.TorusGeometry(0.38, 0.07, 6, 14, Math.PI).translate(l / 2 + 0.2, 5.75, 0.02), m, stone, 4);
            for (const x of [-0.42, 0.42]) box(S, m, l / 2 + 0.2 + x, 5.6, 0.05, 0.26, 0.2, 0.16, stone);
            box(S, m, l / 2 + 0.2, 4.6, 0.06, 1.0, 0.15, 0.18, stone);
        }
        if (i === 3) box(D, m, l * 0.4, 5.3, -0.2, 0.5, 0.7, 0.02, dark);
        if (i === 1 || i === 0) return;                      // towards the other roofs
        const n = Math.max(1, Math.round(l / 3.6));
        for (let k = 0; k <= n; k++) box(S, m, Math.min(l - 0.18, Math.max(0.18, l * k / n)), FLOOR + 0.12, -0.14, 0.36, RAIL - FLOOR + 0.05, 0.3, stone);
        box(S, m, l / 2, RAIL, -0.14, l, 0.1, 0.26, stone);
        for (let x = 0.5; x < l - 0.4; x += 0.24) {
            const [px, py, pz] = new THREE.Vector3(x, FLOOR + 0.12, -0.14).applyMatrix4(m).toArray();
            S.prism(px, py, pz, 0.05, 0.085, 0.24, 6, 4, stone, 0, false); S.prism(px, py + 0.24, pz, 0.085, 0.045, 0.24, 6, 4, stone, 0, false); S.prism(px, py + 0.48, pz, 0.045, 0.06, 0.26, 6, 4, stone, 0, false);
        }
    });
    const deck = [[305.1, 23.3], [308.5, 24.5], [305.0, 35.0], [301.6, 33.8]].map(p => [at(p)[0], y + FLOOR + 0.08, at(p)[1]]);
    W.quad(...deck, [0, 0], [1, 0], [1, 3], [0, 3], rgb('#cdb79a'));
    // --- the low wing along the street, with a hipped roof
    const low = ring([[301.4, 22.0], [305.1, 23.3], [301.6, 33.8], [297.7, 32.5]]), EAVE = 4.15;
    low.forEach(({ m, l }, i) => {
        if (i === 1) return;
        const doors = i === 3 ? [1.6, 5.4, 9.3] : i === 2 ? [2.0] : [];
        plate(W, m, sheet(0, l, -1, EAVE, doors.map(x => rect(x, 0.15, 1.05, 2.35))), -0.3, 0.3, wall, 3);
        for (const x of doors) {
            leaf(O, m, 'persiana', x, 0.15, 1.05, 2.35, -0.1, green);
            for (const e of [-0.6, 0.6]) box(S, m, x + e, 0.15, 0.01, 0.15, 2.35, 0.05, yellow);
            box(S, m, x, 2.5, 0.01, 1.35, 0.15, 0.05, yellow);
        }
        box(S, m, l / 2, EAVE - 0.3, 0.06, l + 0.24, 0.28, 0.12, yellow);
    });
    const L = low.map(w => new THREE.Vector3(-0.4, EAVE - 0.02, 0.4).applyMatrix4(w.m).toArray()), high = 5.85;
    const ridge = [0.0, 0.76].map(t => { const p = low[1], v = new THREE.Vector3(p.l * t, high, 0.02).applyMatrix4(p.m); return v.toArray(); });
    const wallEnd = new THREE.Vector3(0, EAVE - 0.02, 0.4).applyMatrix4(low[2].m).toArray();
    roof(T, L[3], L[0], ridge[0], ridge[1]);
    roof(T, wallEnd, L[3], ridge[1]);
    // --- pillars and iron railing on the low garden wall
    const fence = [[297.9, 20.9], [291.9, 38.5], [318.6, 47.0]].map(at), grey = rgb('#b5ab98'), iron = [0.05, 0.05, 0.055];
    for (let k = 0; k + 1 < fence.length; k++) {
        const [a, b] = [fence[k], fence[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 3.8), turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
        const spot = t => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, world.height(x, z), z]; };
        for (let i = k ? 1 : 0; i <= n; i++) {
            const [x, g, z] = spot(i / n);
            S.box(x, g - 0.4, z, 0.52, 2.75, 0.52, 4, grey, turn); S.box(x, g + 2.35, z, 0.68, 0.12, 0.68, 4, grey, turn); S.box(x, g, z, 0.6, 0.35, 0.6, 4, grey, turn);
        }
        for (let s = 0.4; s < l - 0.35; s += 0.14) {
            const u = s * n / l % 1, h = 1.82 + 0.35 * (2 * u - 1) ** 2, [x, g, z] = spot(s / l);
            if (Math.min(u, 1 - u) * l / n < 0.3) continue;
            P.box(x, g + 0.78, z, 0.018, h - 0.78, 0.018, 1, iron, turn); P.prism(x, g + h, z, 0.022, 0.002, 0.1, 4, 1, iron, turn, false);
        }
        for (let i = 0; i < n; i++) { const [x, g, z] = spot((i + 0.5) / n); for (const h of [0.86, 1.72]) P.box(x, g + h, z, l / n - 0.5, 0.03, 0.03, 1, iron, turn); }
    }
    group.add(W.mesh(materials.plaster), S.mesh(materials.stone), P.mesh(materials.plain), T.mesh(materials.tiles), O.mesh(materials.openings, false), D.mesh(materials.dark, false));
    return group;
}
