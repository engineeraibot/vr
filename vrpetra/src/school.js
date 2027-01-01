// CEIP Juníper Serra, two buildings that face each other across Camí de Son Fogó. The primary school (1977, enlarged in
// 2011) is modelled by hand: its street corner from the photo of the Catastro, the side of the yard from a video of
// TVPetra, the plan, the roofs and the gym from the laser survey of 2024. No photo shows the west side and the ends of the
// yard well, so the openings there repeat those of the street. The infant school (2005) has its surveyed plan and heights;
// of its fronts there is no photo at all, so its windows are a guess.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { V, box, leaf, plate, rect, roof, sheet, side } from './shapes.js';

const ANGLE = 16.526 * Math.PI / 180, X0 = 369.1, Z0 = 199.2;
const E = 37, S = 0.35, RIDGE = 9.2, EAVE = 6.9;              // east and south wall; heights over the street in front

export function buildSchool(world, materials) {
    const group = new THREE.Group();
    group.add(infants(world, materials));
    if (!world.data.buildings.some(b => b.k === 'school')) return group;
    // Local frame: x along the street front from its west end, y up from the street, z out to the street (south)
    const g = new THREE.Group(), c = Math.cos(ANGLE), s = Math.sin(ANGLE), at = (x, z) => [X0 + x * c + z * s, Z0 - x * s + z * c];
    g.position.set(X0, world.height(...at(18, 1)), Z0);
    g.rotation.y = ANGLE;
    group.add(g);
    const land = (x, z) => world.height(...at(x, z)) - g.position.y;

    const P = new Mesher(), T = new Mesher(), D = new Mesher(), O = new Mesher(), M = new Mesher();
    const cream = rgb('#f8dcc4', 1.75), shade = rgb('#e6c8a4', 1.75), sill = rgb('#efdfc8', 1.75), soffit = rgb('#efd6b4', 1.75), brown = rgb('#3a221b'), slat = rgb('#4f4043'), zinc = rgb('#a9adb0');
    const dark = [0.035, 0.04, 0.046], pipe = rgb('#3d2620'), LOW = -2.6;
    P.worn = 0.12;

    // Four or more narrow louvred leaves side by side, some of them folded out so that the window shows
    const shutters = (m, x, y, w, h, open = 0) => {
        box(D, m, x, y, -0.2, w, h, 0.04, dark);
        if (open) for (let i = 0; i < 4; i++) {                // pale window frames behind
            const q = x - w / 2 + (i + 0.5) * w / 4;
            box(M, m, q - w / 8, y, -0.16, 0.06, h, 0.05, [0.7, 0.7, 0.68]); box(M, m, q, y + h * 0.72, -0.16, w / 4, 0.05, 0.05, [0.7, 0.7, 0.68]);
        }
        const n = 4, l = w / n;
        for (let i = 0; i < n; i++) {
            if (!(open & 1 << i)) leaf(O, m, 'persiana', x - w / 2 + (i + 0.5) * l, y, l, h, -0.03, slat);
            else for (const e of [-1, 1]) {                    // both halves stand out from the wall
                const k = m.clone().multiply(new THREE.Matrix4().makeRotationY(e * 1.35).setPosition(x - w / 2 + (i + 0.5 + e * 0.5) * l, y, 0.02));
                M.add(new THREE.BoxGeometry(l / 2, h, 0.035).translate(0, h / 2, 0).translate(l / 4, 0, 0), k, brown);
                for (let j = 1; j < 9; j++) M.add(new THREE.BoxGeometry(l / 2 - 0.08, 0.02, 0.05).translate(l / 4, h * j / 9, 0), k, slat);
            }
        }
        box(M, m, x, y, 0, 0.05, h, 0.05, brown);
        box(P, m, x, y - 0.06, 0.03, w + 0.1, 0.06, 0.14, sill);
    };
    const wall = (m, x0, x1, y1, list, col = cream) => {
        plate(P, m, sheet(x0, x1, LOW, y1, list.map(([x, y, w, h]) => rect(x, y, w, h))), -0.3, 0.3, col, 3);
        for (const [x, y, w, h, kind = 'shutters', open] of list) {
            if (kind === 'shutters') shutters(m, x, y, w, h, open);
            else if (kind === 'glass') {
                box(D, m, x, y, -0.22, w, h, 0.04, dark);
                const n = Math.max(1, Math.round(w / 0.95)), alu = [0.19, 0.2, 0.21];
                for (let i = 0; i <= n; i++) box(M, m, x - w / 2 + i * w / n, y, -0.17, 0.07, h, 0.06, alu);
                for (const q of [0, h * 0.72, h - 0.06]) box(M, m, x, y + q, -0.17, w, 0.07, 0.06, alu);
            } else if (kind === 'panel') box(M, m, x, y, -0.08, w, h, 0.05, rgb('#b7a78e'));
            else if (kind === 'door') { box(M, m, x, y, -0.2, w, h, 0.05, zinc); box(M, m, x, y, -0.17, 0.03, h, 0.03, [0.3, 0.31, 0.32]); }
            else { box(D, m, x, y, -0.2, w, h, 0.04, dark); box(M, m, x, y, -0.16, w, 0.05, 0.05, [0.75, 0.75, 0.73]); box(P, m, x, y - 0.06, 0.03, w + 0.12, 0.06, 0.12, sill); }
        }
    };

    // --- street front: ten wide windows on each floor
    const south = side(0, S, 0), list = [], up = [], down = [];             // all closed in the video of January 2027
    for (let i = 0; i < 10; i++) { const x = 1.9 + 3.65 * i; list.push([x, 1.18, 3.2, 2.05, 'shutters', down[i]], [x, 4.5, 3.2, 2.15, 'shutters', up[i]]); }
    wall(south, -0.2, E, 7.05, list);
    // --- east side with the entrance. Along this wall x runs from the street corner to the yard
    const east = side(E, S, Math.PI / 2), N = 23.1;
    wall(east, 0, 11.1, 7.03, [[4.9, 1.75, 0.75, 0.95, 'small'], [9.0, 0.75, 1.75, 2.5]]);
    wall(east, 15.2, N, 7.03, [[19.2, 0.75, 6.2, 2.05, 'shutters', 0], [19.0, 4.05, 6.8, 1.95, 'shutters', 6]]);
    {
        const back = side(E - 1.7, S, Math.PI / 2);            // the entrance lies back, with a door of grey metal
        wall(back, 11.1, 15.2, 7.03, [[13.7, 0.35, 1.7, 2.6, 'door'], [12.2, 4.0, 1.1, 1.9, 'glass']]);
        for (const [x, t] of [[11.1, Math.PI], [15.2, 0]]) plate(P, side(E, S - x, t), sheet(t ? 0 : -1.7, t ? 1.7 : 0, LOW, 7.1), 0, 0.02, shade, 3);
        box(P, east, 13.15, 0, -0.85, 4.1, 0.35, 1.7, sill);
        box(P, east, 14.1, 3.15, -0.7, 2.2, 3.8, 1.4, cream, 3);                       // the upper floor comes forward again over the door
        box(P, east, 9.2, 3.35, 0.5, 3.5, 3.25, 1.0, cream, 3);                        // projecting box on the first floor
        box(M, east, 10.7, 0.6, 0.03, 0.85, 1.75, 0.1, zinc); box(D, east, 10.7, 0.65, 0.085, 0.02, 1.65, 0.01, dark);
        box(M, back, 12.4, 1.55, 0.02, 0.4, 0.28, 0.02, rgb('#e8e8e4'));
        // ramp along the wall with its railing of grey tubes
        const top = 0.36, foot = 5.4 + 3.2, r = (a, b, ya, yb) => { P.quad([E, ya, S - a], [E + 1.5, ya, S - a], [E + 1.5, yb, S - b], [E, yb, S - b], [0, 0], [0.5, 0], [0.5, 1], [0, 1], [0.62, 0.6, 0.56]); P.quad([E + 1.5, LOW, S - a], [E + 1.5, LOW, S - b], [E + 1.5, yb, S - b], [E + 1.5, ya, S - a], [0, 0], [2, 0], [2, 1], [0, 1], shade); };
        const g0 = land(E + 1, S - foot), g1 = land(E + 1, S - 20.5);
        r(foot, 12.4, g0 + 0.01, top); r(12.4, 15.2, top, top); r(15.2, 20.5, top, g1 + 0.01);
        const yAt = x => x < 12.4 ? g0 + (top - g0) * (x - foot) / (12.4 - foot) : x < 15.2 ? top : top + (g1 - top) * (x - 15.2) / 5.3;
        for (let i = 0; i <= 9; i++) { const x = foot + 0.2 + i * (20.3 - foot - 0.2) / 9; box(M, east, x, yAt(x), 1.42, 0.045, 1.0, 0.045, zinc); }
        for (const h of [0.35, 0.68, 0.98]) for (const [a, b] of [[foot + 0.2, 12.4], [12.4, 15.2], [15.2, 20.3]]) { const l = Math.hypot(b - a, yAt(b) - yAt(a)); M.add(new THREE.BoxGeometry(l, 0.04, 0.04).rotateZ(Math.atan2(yAt(b) - yAt(a), b - a)).translate((a + b) / 2, (yAt(a) + yAt(b)) / 2 + h, 1.42), east, zinc); }
    }
    // --- the ends and the side of the yard
    const windows = (from, n, step, y, h, w = 3.0) => Array.from({ length: n }, (_, i) => [from + i * step, y, w, h, 'shutters', [0, 6, 0, 9][i % 4]]);
    wall(side(E, S - N, Math.PI), 0, E - 25.3, 7.03, [...windows(2.1, 3, 3.65, 1.0, 2.05), ...windows(2.1, 3, 3.65, 4.4, 2.0)]);
    P.tri([E, 6.95, -22.75], [25.3, 6.95, -22.75], [25.3, RIDGE, -22.75], [0, 0], [4, 0], [4, 0.8], cream);
    wall(side(25.3, -22.2, -Math.PI / 2), -0.5, 11.9, RIDGE - 0.12, []);                       // the east wing over the lower middle part
    // middle part: glass doors on a raised platform, as in the video
    const mid = side(25.3, -22.2, Math.PI), yard = land(18, -23.5);
    wall(mid, 0, 11.9, 6.9, [[3.4, yard + 0.45, 2.0, 2.45, 'glass'], [6.9, yard + 1.35, 2.6, 1.5, 'glass'], [3.4, 4.0, 2.6, 1.9, 'glass'], [8.2, 4.0, 2.6, 1.9, 'glass']]);
    box(P, mid, 5.4, yard - 1, 0.95, 9.4, 1.45, 1.9, [0.6, 0.58, 0.54]);
    for (let i = 0; i <= 6; i++) box(M, mid, 0.9 + i * 1.5, yard + 0.45, 1.82, 0.05, 0.98, 0.05, zinc);
    for (const h of [0.3, 0.62, 0.95]) box(M, mid, 5.4, yard + 0.45 + h, 1.82, 9.1, 0.04, 0.04, zinc);

    // west wing, two floors, and the gym, one high floor
    const west = side(-1.7, -36.8, -Math.PI / 2), ye = side(13.5, -10, Math.PI / 2);
    wall(west, 0, 26.5, 7.0, [[1.9, 0.9, 1.9, 2.1, 'door'], ...windows(6.4, 2, 3.65, 0.95, 2.0), [16.0, 0.55, 1.1, 2.3, 'door'], [18.4, 0.55, 1.1, 2.3, 'door'], ...windows(3.2, 6, 3.75, 4.3, 2.1)]);
    wall(ye, 12.2, 26.8, 7.0, [...windows(14.6, 3, 3.75, 0.55, 2.2), ...windows(14.6, 3, 3.75, 4.3, 2.1)]);
    wall(side(-0.2, -10.3, -Math.PI / 2), 0, 10.65, 6.9, [[5.4, 0.1, 1.5, 2.5, 'panel']]);
    P.wall(-1.7, -10.3, -0.2, -10.3, LOW, 7.0, 3, cream);
    P.tri([-0.2, 6.9, -10.3], [-0.2, 6.9, S], [-0.2, RIDGE, -10.3], [0, 0], [3.5, 0], [0, 0.7], cream);
    const GYM = 60.9, gw = side(-2.6, -GYM, -Math.PI / 2), ge = side(13.5, -36.8, Math.PI / 2), low = 3.6, high = 5.7;
    const strip = (from, n) => Array.from({ length: n }, (_, i) => [from + i * 4.6, 1.75, 3.2, 1.0, 'glass']);
    wall(gw, 0, 24.1, low, strip(2.8, 5));
    wall(ge, 0, 24.1, low, [[2.6, land(14.5, -39) + 0.05, 1.8, 2.3, 'door'], ...strip(7.6, 4)]);
    for (const [z, d] of [[-GYM, -1], [-36.8, 1]]) {
        const a = d < 0 ? [13.5, -2.6] : [-2.6, 13.5];
        P.wall(a[0], z, a[1], z, LOW, low, 3, cream);
        P.tri([a[0], low, z], [a[1], low, z], [5.4, high, z], [0, 0], [5.4, 0], [2.7, 0.7], cream);
    }
    for (const [z, d] of [[-36.85, -1]]) {                     // gable of the higher wing over the roof of the gym
        const a = d < 0 ? [13.5, -1.7] : [-1.7, 13.5];
        P.wall(a[0], z, a[1], z, 3, 7.0, 3, cream);
        P.tri([a[0], 7.0, z], [a[1], 7.0, z], [5.9, RIDGE, z], [0, 0], [5, 0], [2.5, 0.7], cream);
    }

    // --- roofs: tiles, sloping from the walls round the flat middle part
    const R = RIDGE + 0.1, e = EAVE;
    roof(T, [-1.1, e, 1.4], [38, e, 1.4], [25.3, R, -10.3], [-1.1, R, -10.3]);
    roof(T, [38, e, 1.4], [38, e, -23.9], [25.2, R, -23.9], [25.2, R, -10.3]);
    roof(T, [-2.35, e, -10.3], [5.9, R, -10.3], [5.9, R, -37.1], [-2.35, e, -37.1]);
    roof(T, [14.2, e, -10.3], [5.9, R, -10.3], [5.9, R, -37.1], [14.2, e, -37.1]);
    roof(T, [-3.2, 3.45, -36.8], [5.4, high + 0.1, -36.8], [5.4, high + 0.1, -61.4], [-3.2, 3.45, -61.4]);
    roof(T, [14, 3.45, -36.8], [5.4, high + 0.1, -36.8], [5.4, high + 0.1, -61.4], [14, 3.45, -61.4]);
    roof(T, [13.8, 8.1, -17.4], [25.3, 8.1, -17.4], [25.3, 6.7, -22.7], [13.8, 6.7, -22.7]);
    P.wall(25.3, -10.3, 6, -10.3, 6.9, RIDGE, 3, shade);
    P.wall(13.8, -17.4, 25.3, -17.4, 6.9, 8.05, 3, shade);
    P.quad([13.4, 7.05, -10.3], [25.3, 7.05, -10.3], [25.3, 7.05, -17.4], [13.4, 7.05, -17.4], [0, 0], [4, 0], [4, 2.4], [0, 2.4], [0.5, 0.45, 0.42]);
    box(P, side(0, 0, 0), 22.6, 7.0, -14, 2.4, 1.2, 2.6, shade);                       // lift
    // boxed eaves: a pale soffit and a board under the last tiles, with a brown gutter pipe on the corners
    const eave = (x, z, l, d, turn, y = e) => { const m = side(x, z, turn); box(P, m, l / 2, y - 0.3, d / 2, l, 0.05, d, soffit, 3); box(P, m, l / 2, y - 0.3, d - 0.03, l, 0.26, 0.06, soffit, 3); box(M, m, l / 2, y - 0.1, d + 0.04, l, 0.09, 0.1, rgb('#a4623f')); };
    eave(-1.1, S, 39.1, 1.05, 0); eave(E, 1.4, 25.3, 1.0, Math.PI / 2); eave(-1.7, -37.1, 26.8, 0.65, -Math.PI / 2); eave(13.5, -22.2, 14.9, 0.7, Math.PI / 2);
    eave(-2.6, -61.4, 24.6, 0.6, -Math.PI / 2, 3.45); eave(13.5, -36.8, 24.6, 0.5, Math.PI / 2, 3.45); eave(38, -23.45, 12.7, 0.45, Math.PI); eave(25.3, -22.2, 11.5, 0.5, Math.PI, 6.7);
    for (const [x, z] of [[E - 0.45, S + 0.07], [0.15, S + 0.07], [E + 0.07, S - N + 0.2]]) M.prism(x, land(x, z), z, 0.05, 0.05, 6.6 - land(x, z), 6, 1, pipe);

    // wall painting of the church by the yard and the letters of the library, as in the video, drawn again here
    const paint = sign(512, 384, q => {
        q.fillStyle = '#9fd0ea'; q.fillRect(0, 0, 512, 384); q.fillStyle = '#f7f3e6'; for (const [x, y, r] of [[80, 70, 28], [120, 62, 36], [160, 74, 26], [400, 50, 26], [436, 56, 32]]) { q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); }
        q.fillStyle = '#e3b678'; q.fillRect(130, 170, 210, 180); q.fillStyle = '#d3a062'; q.fillRect(340, 70, 74, 280); q.fillStyle = '#b4633a'; q.beginPath(); q.moveTo(334, 70); q.lineTo(377, 20); q.lineTo(420, 70); q.fill(); q.fillRect(124, 158, 222, 14);
        q.fillStyle = '#5a3a26'; for (const y of [100, 170]) { q.beginPath(); q.arc(377, y, 14, Math.PI, 0); q.lineTo(391, y + 34); q.lineTo(363, y + 34); q.fill(); } q.beginPath(); q.arc(235, 300, 24, Math.PI, 0); q.lineTo(259, 350); q.lineTo(211, 350); q.fill(); q.beginPath(); q.arc(235, 215, 20, 0, 7); q.fill();
        q.fillStyle = '#6da04b'; q.fillRect(0, 346, 512, 38); for (const x of [40, 90, 470]) { q.beginPath(); q.arc(x, 310, 34, 0, 7); q.fill(); }
    });
    const word = sign(1024, 160, q => { q.clearRect(0, 0, 1024, 160); q.font = '800 130px system-ui, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; [...'BIBLIOTECA'].forEach((t, i) => { q.fillStyle = ['#d8412f', '#2f7fc1', '#e5a524', '#4d9a4a', '#8b4fa0'][i % 5]; q.fillText(t, 60 + i * 100, 84); }); });
    for (const [map, m, x, y, w, h] of [[paint, mid, 10.3, yard + 0.5, 2.9, 2.2], [word, ge, 5.0, 2.95, 2.6, 0.42]]) {
        const k = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, 0.02).applyMatrix4(m), new THREE.MeshLambertMaterial({ map, transparent: true }));
        k.receiveShadow = true; g.add(k);
    }
    g.add(P.mesh(materials.plaster), T.mesh(materials.tiles), D.mesh(materials.dark, false), O.mesh(materials.openings, false), M.mesh(materials.plain));
    return group;
}

function sign(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

// Eleven flat-roofed rooms round small patios
function infants(world, materials) {
    const group = new THREE.Group(), b = world.data.buildings.find(q => q.k === 'infants');
    if (!b) return group;
    const P = new Mesher(), D = new Mesher(), M = new Mesher(), F = new Mesher();
    const wall = rgb('#f1e8d8', 1.75), cap = rgb('#c9c3b8'), alu = [0.42, 0.43, 0.44], dark = [0.05, 0.06, 0.07];
    P.worn = 0.1;
    for (const v of b.v) {
        const n = v.pts.length, ground = v.pts.map(p => world.height(...p)), top = v.t / 100, low = Math.min(...ground) - 0.8;
        v.pts.forEach((p, i) => {
            if (v.e[i] === 'x') return;
            const q = v.pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (l < 0.05) return;
            const y = Math.max(ground[i], ground[(i + 1) % n]), m = new THREE.Matrix4().makeRotationY(Math.atan2(p[1] - q[1], q[0] - p[0])).setPosition(p[0], 0, p[1]);
            const list = [], open = v.e[i] !== 'p' && l > 2.4;
            if (open && l > 4.6 && v.e[i] === 'b') list.push([l / 2, y + 0.06, Math.min(l - 1.6, 3.6), 2.35]);
            else if (open) for (let k = 0, c = Math.max(1, Math.floor(l / 3)); k < c; k++) list.push([(k + 0.5) * l / c, y + 0.95, Math.min(1.8, l / c - 0.9), 1.45]);
            plate(P, m, sheet(0, l, low, top + 0.35, list.map(k => rect(...k))), -0.25, 0.25, wall, 3);
            box(M, m, l / 2, top + 0.35, -0.12, l + 0.06, 0.06, 0.36, cap);
            for (const [x, f, w, h] of list) {
                box(D, m, x, f, -0.2, w, h, 0.04, dark);
                const c = Math.max(2, Math.round(w / 0.9));
                for (let k = 0; k <= c; k++) box(M, m, x - w / 2 + k * w / c, f, -0.15, 0.06, h, 0.06, alu);
                for (const k of [0, h - 0.05]) box(M, m, x, f + k, -0.15, w, 0.06, 0.06, alu);
            }
        });
        const s = new THREE.Shape(v.pts.map(p => V(p[0], -p[1])));
        F.add(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, top, 0), new THREE.Matrix4(), [1, 1, 1], 3);
    }
    group.add(P.mesh(materials.plaster), D.mesh(materials.dark, false), M.mesh(materials.plain), F.mesh(materials.terrace));
    return group;
}
