// Hotel Can Rey from outside: the two street fronts, the roofs, the courtyard with its three arches and the stone stairs, and the
// court of the pool. Outlines and the heights of the roofs are measured (land registry, laser survey); the fronts, doors, windows
// and colours are after the photos of the hotel's website.
import * as THREE from 'three';
import { Mesher, rgb } from '../../vrpetra/src/build.js';
import { V, arch, box, leaf, plate, rect, roof, sheet } from '../../vrpetra/src/shapes.js';
import { Rooms, WHITE, CREAM } from './finishes.js';
import { DINING, EAVE, F1, FROM, G, LEN, LOBBY, LOGGIA, PATIO, POOL, PORTAL, RIDGE, RIM, TURN, YARD, at, facing, far, sol } from './frame.js';
import { archway } from './stairs.js';
import { furnish } from './outdoors.js';

const LIME = rgb('#f6efe3'), DADO = rgb('#bda68a'), RED = rgb('#9c2227'), GREEN = rgb('#a3bd52'), IRON = rgb('#efeae0'), PIPE = rgb('#a4a39c');
const STONE = rgb('#d9c09a'), PLASTER = [1, 0.97, 0.94], RUBBLE = rgb('#f2dfc4'), DOOR = rgb('#5b3c28'), PINE = rgb('#b98a55');
const GLASS = [0.045, 0.05, 0.05], SKY = [0.13, 0.17, 0.19];
export const DOORX = 7.85, UP = G + 2.95;                       // the main door, and the top of the stairs in the courtyard

export function buildHotel(world, materials) {
    const group = new THREE.Group(), M = {};
    group.position.set(FROM[0], 0, FROM[1]);
    group.rotation.y = TURN;
    for (const k of ['plaster', 'stone', 'rubble', 'tiles', 'plain', 'dark', 'openings', 'glass']) M[k] = new Mesher();
    const H = {
        world, M, Y: new Rooms(materials),
        line(a, b, lo, hi) { world.addLine(...at(...a), ...at(...b), lo, hi); },
        block(x, z, w, d, lo, hi) { const p = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]; p.forEach((q, i) => this.line(q, p[(i + 1) % 4], lo, hi)); },
    };
    major(H); side(H); roofs(H); patio(H); loggia(H); stairs(H); pool(H); furnish(H, group); floors(H);
    const both = m => Object.assign(m.clone(), { side: THREE.DoubleSide, onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey });
    const clear = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    for (const k in M) if (!M[k].empty) group.add(M[k].mesh(k === 'plain' || k === 'tiles' ? both(materials[k]) : k === 'glass' ? clear : materials[k], k !== 'dark' && k !== 'glass'));
    group.add(H.Y.outdoors());
    return group;
}

// ------------------------------------------------------------ parts
const turned = (m, x, z, a) => m.clone().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z));
const rod = (M, a, b, r, col) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length(); M.add(new THREE.BoxGeometry(r, l, r), new THREE.Matrix4().compose(p.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col); };
const flat = (M, y, col, scale, ...p) => { const v = p.map(([x, z]) => [x, y, z]), up = (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) > 0; if (!up) v.reverse(); for (let i = 1; i + 1 < v.length; i++) M.tri(v[0], v[i], v[i + 1], ...[v[0], v[i], v[i + 1]].map(q => [q[0] / scale, q[2] / scale]), col); };

// A glazed door or window some way back in its opening. With `clear` one looks through it into the rooms; `kick`: height of the wooden foot
function glazing({ dark, plain, glass }, m, x, y, w, h, { panes = 2, bars = [], col = PINE, z = -0.28, kick = 0, clear = false } = {}) {
    if (clear) dark = glass;
    const p = (a, b) => new THREE.Vector3(x + a * w / 2, y + b * h, z - 0.02).applyMatrix4(m).toArray(), t = [0, 0];
    dark.quad(p(-1, 0), p(1, 0), p(1, 0.55), p(-1, 0.55), t, t, t, t, GLASS, SKY); dark.quad(p(-1, 0.55), p(1, 0.55), p(1, 1), p(-1, 1), t, t, t, t, SKY, GLASS);
    box(plain, m, x, y + h - 0.07, z, w, 0.07, 0.06, col); box(plain, m, x, y, z, w, 0.09 + kick, 0.06, col);
    for (let i = 0; i <= panes; i++) box(plain, m, x - w / 2 + 0.04 + i * (w - 0.08) / panes, y, z, i % panes ? 0.1 : 0.08, h, 0.065, col);
    for (const b of bars) box(plain, m, x, y + b, z, w, 0.03, 0.05, col);
}

// Louvred shutters, folded back against the wall or standing a little off it
function shutters({ openings, plain }, m, x, y, w, h, col, ajar = 0.14) {
    for (const e of [-1, 1]) {
        const k = turned(m, x + e * w / 2, 0.03, -e * ajar), X = e * w / 4;
        box(plain, k, X, y, 0.022, w / 2, h, 0.03, col.map(v => v * 0.75)); leaf(openings, k, 'persiana', X, y, w / 2, h, 0.04, col); leaf(openings, turned(k, X, 0, Math.PI), 'persiana', 0, y, w / 2, h, 0.0, col);
    }
}
const closed = ({ openings, plain }, m, x, y, w, h, col, z = -0.05) => { for (const e of [-1, 1]) { box(plain, m, x + e * w / 4, y, z - 0.02, w / 2 - 0.01, h, 0.03, col.map(v => v * 0.7)); leaf(openings, m, 'persiana', x + e * w / 4, y, w / 2 - 0.015, h, z, col); } };

// White railing with bars that swell a little, in front of an opening or round a balcony that stands out by d
function railing({ plain }, m, x, y, w, d = 0.05, h = 1) {
    const p = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(m).toArray(), run = [[x - w / 2, 0], [x - w / 2, d], [x + w / 2, d], [x + w / 2, 0]];
    for (let i = d > 0.2 ? 0 : 1; i < (d > 0.2 ? 3 : 2); i++) {
        const [a, b] = [run[i], run[i + 1]], l = far(a, b), n = Math.round(l / 0.115), q = (t, Y, o = 0) => p(a[0] + (b[0] - a[0]) * t, Y, a[1] + (b[1] - a[1]) * t + (i === 1 ? o : 0));
        for (const Y of [y + 0.05, y + h]) rod(plain, q(0, Y), q(1, Y), 0.024, IRON);
        for (let k = 0; k <= n; k++) { const t = k / n; rod(plain, q(t, y + 0.05), q(t, y + 0.38, 0.05), 0.013, IRON); rod(plain, q(t, y + 0.38, 0.05), q(t, y + h), 0.013, IRON); }
    }
}

// Roughcast foot of the street walls, up to one level line, between the openings
function dado({ plaster }, m, from, to, top, free) {
    let x = from;
    for (const [a, b] of [...free.sort((p, q) => p[0] - q[0]), [to, to]]) { if (a > x + 0.03) plate(plaster, m, sheet(x, a, 1.4, top), 0, 0.022, DADO, 1.6); x = Math.max(x, b); }
}

// ------------------------------------------------------------ the front in Carrer Major
function major(H) {
    const { M } = H, m = facing([0, 0], [LEN, 0]), top = 4.42, low = 3.55, hi = F1 + 0.12, h = 2.6;
    const down = [[3.0, low, 1.0, h + 0.05], [14.8, low + 0.05, 0.95, h], [21.3, low + 0.15, 0.85, h - 0.1], [25.9, low + 0.2, 0.85, h - 0.15]], up = [[3.0, hi, 1.0, 2.45], [DOORX, hi, 1.0, 2.4], [14.8, hi, 0.95, 2.35], [21.3, hi + 0.35, 0.85, 1.95], [25.9, hi + 0.35, 0.85, 1.95]];
    plate(M.plain, m, sheet(0, LEN, 1.4, EAVE, [...down, ...up].map(q => rect(...q)).concat(rect(DOORX, 1.41, 1.3, G + 2.85 - 1.41))), -0.43, 0.43, LIME, 3);
    for (const q of [...down, ...up]) {
        const first = q[1] < F1, x = q[0];
        glazing(M, m, ...q, { bars: [0.75, 1.35, 1.95].filter(b => b < q[3] - 0.25), kick: q[3] > 2.1 ? 0.4 : 0, clear: x < 4 && first }); shutters(M, m, ...q, RED, 0.12 + 0.06 * Math.sin(x * 7));
        box(M.plain, m, x, q[1] - 0.06, 0.02, q[2] + 0.06, 0.06, 0.08, LIME);
        if (x < 4 || x < 15 && first && x > 14) railing(M, m, x, q[1], q[2] - 0.04, 0.01);
    }
    for (const x of [DOORX, 14.8]) { box(M.plain, m, x, F1 - 0.05, 0.29, 1.9, 0.12, 0.58, LIME); box(M.plain, m, x, F1 - 0.16, 0.24, 1.75, 0.12, 0.48, LIME); railing(M, m, x, F1 + 0.07, 1.82, 0.54); }
    dado(M, m, 0, LEN, top, [[DOORX - 0.65, DOORX + 0.65], ...down.map(q => [q[0] - q[2] / 2, q[0] + q[2] / 2])]);
    for (const q of down) plate(M.plaster, m, sheet(q[0] - q[2] / 2, q[0] + q[2] / 2, 1.4, q[1] - 0.06), 0, 0.022, DADO, 1.6);
    // round vents, pipes with a bend under the gutter, lamp and bell beside the door
    for (const x of [DOORX, 14.8]) M.dark.add(new THREE.CircleGeometry(0.09, 18).translate(x, EAVE - 0.55, 0.004), m, [0.2, 0.14, 0.1]);
    for (const x of [11.6]) { box(M.plain, m, x, 2.9, 0.07, 0.09, EAVE - 3.7, 0.09, PIPE); rod(M.plain, [x, EAVE - 0.8, 0.07], [x + 0.3, EAVE - 0.35, 0.32], 0.09, PIPE); }
    box(M.plain, m, DOORX - 1.55, G + 2.35, 0.06, 0.1, 0.16, 0.12, WHITE); box(M.dark, m, DOORX + 1.5, G + 1.35, 0.025, 0.09, 0.16, 0.01, [0.05, 0.05, 0.05]);
    // the main door: louvred shutters outside, two old leaves of dark wood that stand open inside
    shutters(M, m, DOORX, G - 0.05, 1.3, 2.85, RED, 0.5);
    box(M.stone, m, DOORX, G - 0.32, -0.15, 1.34, 0.32, 0.55, STONE);
    for (const e of [-1, 1]) { const k = turned(m, DOORX + e * 0.64, -0.44, e * 1.5); for (const f of [0, Math.PI]) leaf(M.openings, turned(k, -e * 0.32, 0, f), 'panelled', 0, G + 0.01, 0.63, 2.8, 0.02, DOOR); }
    H.line([0, 0], [DOORX - 0.65, 0]); H.line([DOORX + 0.65, 0], [LEN, 0]);
}

// ------------------------------------------------------------ the front in Carrer des Sol, with the arch of the old gate
const DEEP = -31.3;
function side(H) {
    const { M } = H, A = [sol(DEEP), DEEP], m = facing(A, [0, 0]), l = far(A, [0, 0]), u = d => l - d, top = 4.42, g = u(-PORTAL), r = 1.05, spring = 4.75;
    const french = [[8.0, 3.35, 0.95, 2.75], [13.2, 3.3, 0.95, 2.75]], up = [[8.0, F1 + 0.12, 0.95, 2.4], [13.2, F1 + 0.12, 0.95, 2.4]], small = [[16.8, F1 + 0.7, 0.75, 1.35], [20.3, F1 + 0.7, 0.75, 1.35], [23.9, F1 + 0.7, 0.75, 1.35]], thin = [[28.0, 3.75, 0.5, 1.8], [28.0, F1 + 0.25, 0.5, 1.8]];
    const on = q => [u(q[0]), ...q.slice(1)], all = [...french, ...up, ...small, ...thin].map(on);
    plate(M.plain, m, sheet(0, l, 1.2, EAVE, [...all.map(q => rect(...q)), arch(g, r, 1.21, spring)]), -0.43, 0.43, LIME, 3);
    for (const q of [...french, ...up, ...small]) { const s = small.includes(q); glazing(M, m, ...on(q), { bars: s ? [0.65] : [0.75, 1.35, 1.95], kick: s ? 0 : 0.4, clear: q === french[0] }); shutters(M, m, ...on(q), RED, 0.12 + 0.05 * Math.sin(q[0] * 5)); if (!s) railing(M, m, u(q[0]), q[1], q[2] - 0.04, 0.01); }
    for (const q of thin) { closed(M, m, ...on(q), rgb('#c9b0a4')); }
    dado(M, m, 0, l, top, [[g - r, g + r], ...french.map(on).map(q => [q[0] - q[2] / 2, q[0] + q[2] / 2]), [u(28) - 0.25, u(28) + 0.25]]);
    for (const q of french.map(on)) plate(M.plaster, m, sheet(q[0] - q[2] / 2, q[0] + q[2] / 2, 1.2, q[1] - 0.02), 0, 0.022, DADO, 1.6);
    plate(M.plaster, m, sheet(u(28) - 0.25, u(28) + 0.25, 1.2, 3.75), 0, 0.022, DADO, 1.6);
    // the red doors of the meters near the corner
    for (const [d, y, w, h] of [[3.0, 3.35, 0.62, 1.65], [2.07, 3.85, 1.2, 1.15]]) { box(M.plain, m, u(d), y, 0.03, w, h, 0.03, RED); leaf(M.openings, m, 'persiana', u(d), y, w, h, 0.05, RED); }
    for (const d of [15.3]) { box(M.plain, m, u(d), 5.6, 0.07, 0.09, EAVE - 6.4, 0.09, PIPE); rod(M.plain, new THREE.Vector3(u(d), EAVE - 0.8, 0.07).applyMatrix4(m).toArray(), new THREE.Vector3(u(d) - 0.3, EAVE - 0.35, 0.32).applyMatrix4(m).toArray(), 0.09, PIPE); }
    M.dark.add(new THREE.CircleGeometry(0.09, 18).translate(u(8), EAVE - 0.45, 0.004), m, [0.2, 0.14, 0.1]);
    // the passage to the courtyard: plastered, it climbs a little; both leaves of the gate stand open
    const x0 = sol(PORTAL) + 0.1, x1 = PATIO[0], y0 = H.world.height(...at(x0 - 0.3, PORTAL)) + 0.02;
    for (const [z, a, b] of [[PORTAL + r, [x0, PORTAL + r], [x1, PORTAL + r]], [PORTAL - r, [x1, PORTAL - r], [x0, PORTAL - r]]]) { H.Y.wall('aged', a, b, 1.6, 6.1, [1, 1, 1], { k: 5 }); H.line([x0 - 0.1, z], [x1, z]); }
    H.Y.frame();
    for (let i = 0; i < 9; i++) H.Y.box('wood', x0 + 0.6 + i * 0.6, 5.94, PORTAL, 0.12, 0.16, 2 * r, rgb('#8d6a48'), 0, 1);
    H.Y.level('aged', x0, x1, PORTAL - r, PORTAL + r, 6.1, [0.9, 0.86, 0.8], 5, true);
    const ramp = x => y0 + (YARD - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    H.Y.frame(); H.Y.patch('flags', (a, b) => { const x = x0 - 0.12 + (x1 - x0 + 0.12) * a; return [x, ramp(x) + 0.004, PORTAL - r + 2 * r * b]; }, 6, 2, [0.95, 0.93, 0.9], [1, 90, PORTAL], 3);
    H.ramp = (x, z) => (x > x0 - 0.6 && x < x1 + 0.05 && Math.abs(z - PORTAL) < r + 0.05 ? ramp(x) : -Infinity);
    for (const e of [-1, 1]) { const k = turned(m, g + e * (r - 0.02), -0.48, e * 1.5); for (const f of [0, Math.PI]) leaf(M.openings, turned(k, -e * r / 2, 0, f), 'planks', 0, y0 + 0.05, r, 2.55, 0.025, rgb('#7c2a26')); }
    H.line([0, 0], [sol(PORTAL + r), PORTAL + r]); H.line([sol(PORTAL - r), PORTAL - r], A);
}

// ------------------------------------------------------------ roofs of old tiles, and the walls that stand up between them
const LOW = 10.4, BACK = -14.2, EASTY = [10.15, 10.67, 9.3], SOUTH = [8.55, 9.85];
function roofs(H) {
    const { M } = H, e = 0.36, d = 0.09, S = z => sol(z) - e, R = [5.1, RIDGE, -5.1], T = M.tiles, y = EAVE - d;
    roof(T, [-e, y, e], [LEN, y, e], [LEN, RIDGE, -5.1], R);
    roof(T, [LEN, RIDGE, -5.1], [14.05, RIDGE, -5.1], [14.05, y, -10.32], [LEN, y, -10.32]);
    roof(T, R, [14.2, RIDGE, -5.1], [14.2, LOW, BACK], [4.4, LOW, BACK], [4.4, RIDGE, -5.1]);
    roof(T, [-e, y, e], R, [4.5, RIDGE, -15.24], [S(-15.24), y, -15.24]);
    const ridge = 11.35, b = 10.5; roof(T, [S(-15.24), y, -15.2], [1.5, ridge, -15.2], [1.5, ridge, DEEP], [S(DEEP), y, DEEP]); roof(T, [1.5, ridge, -15.2], [4.62, b, -15.2], [4.62, b, DEEP], [1.5, ridge, DEEP]);
    const [ye, yr, yb] = EASTY; roof(T, [4.3, ye, -23.55], [18.5, ye, -23.55], [18.5, yr, -26], [4.3, yr, -26]); roof(T, [4.3, yr, -26], [18.5, yr, -26], [18.5, yb, -31.75], [4.3, yb, -31.75]);
    roof(T, [13.72, SOUTH[0] - 0.08, -10.4], [19.5, SOUTH[1], -10.4], [19.5, SOUTH[1], -16.2], [13.72, SOUTH[0] - 0.08, -16.2]); roof(T, [13.72, SOUTH[0] - 0.08, -16.1], [18.7, 9.62, -16.1], [18.7, 9.62, -24.3], [13.72, SOUTH[0] - 0.08, -24.3]);
    // caps along ridges and hips; gutters
    for (const [a, c] of [[R, [LEN, RIDGE, -5.1]], [[-e, y, e], R], [[1.5, ridge, -15.2], [1.5, ridge, DEEP]], [[4.3, yr, -26], [18.5, yr, -26]]]) rod(T, [a[0], a[1] + 0.02, a[2]], [c[0], c[1] + 0.02, c[2]], 0.17, [1, 0.92, 0.86]);
    for (const [a, c] of [[[-e, y, e], [LEN, y, e]], [[-e, y, e], [S(DEEP), y, DEEP]], [[14.2, LOW, BACK], [4.4, LOW, BACK]], [[13.72, 8.47, -13.9], [13.72, 8.47, -23.6]], [[4.4, 10.15, -23.5], [13.8, 10.15, -23.5]], [[4.66, b, -14.2], [4.66, b, -23.6]], [[14.05, y, -10.32], [LEN, y, -10.32]]]) rod(M.plain, [a[0], a[1] - 0.04, a[2]], [c[0], c[1] - 0.04, c[2]], 0.12, PIPE);
    // white cornice in a hollow curve under the eaves of the streets
    for (const [m, l] of [[facing([0, 0], [LEN, 0]), LEN], [facing([sol(DEEP), DEEP], [0, 0]), 31.35]]) for (let i = 0; i < 4; i++) box(M.plain, m, l / 2, EAVE - 0.34 + i * 0.075, 0.03 + i * i * 0.012, l + 0.02 * i, 0.08, 0.06 + i * i * 0.025, LIME);
    const poly = (m, p, col = LIME, k = 'plain') => plate(M[k], m, new THREE.Shape(p.map(q => V(...q))), -0.3, 0.3, col, 3);
    poly(facing([14.08, -5.1], [14.08, -14]), [[0, 10.42], [5.05, 10.42], [5.05, 8], [8.9, 8], [8.9, LOW], [0, RIDGE]], PLASTER.map(v => v * 0.92), 'plaster');
    poly(facing([4.35, -15.24], [4.35, -5.1]), [[0, 9.8], [10.1, 9.8], [10.1, RIDGE - 0.14], [0, RIDGE - 0.14]], PLASTER, 'plaster');
    poly(facing([4.5, -15.26], [sol(-15.26), -15.26]), [[0, 9.8], [5.4, 9.8], [5.4, EAVE - 0.1], [0, RIDGE - 0.12]], PLASTER, 'plaster');
    poly(facing([14.05, -10.42], [LEN, -10.42]).multiply(new THREE.Matrix4().makeRotationY(Math.PI)), [[-5.4, 8.4], [0, 8.4], [0, EAVE], [-5.4, EAVE]], LIME);
    const end = facing([18.35, DEEP - 0.35], [sol(DEEP), DEEP]); poly(end, [[0, 1.5], [20.2, 1.5], [20.2, EAVE], [16.85, ridge], [14, b], [14, yb], [0, yb]], RUBBLE, 'rubble');
    poly(facing([18.38, -24.3], [18.38, -31.7]), [[0, 1.5], [7.4, 1.5], [7.4, yb], [1.7, yr], [0, ye]], RUBBLE, 'rubble'); poly(facing([18.38, -16.05], [18.38, -24.4]), [[0, 1.5], [8.35, 1.5], [8.35, 9.6], [0, 9.6]], RUBBLE, 'rubble');
    poly(facing([4.32, DEEP], [4.32, -23.9]), [[0, 9], [7.4, 9], [7.4, b], [0, b]], LIME); poly(facing([4.32, -23.9], [4.32, DEEP]), [[0, 9], [7.4, 9], [7.4, b], [0, b]], LIME);
    // chimneys
    for (const [x, z, y0] of [[8.4, -9.2, 11.2], [16.8, -16.8, 9.1], [15.5, -28.8, 9.6]]) { box(M.plain, new THREE.Matrix4(), x, y0 - 0.5, z, 0.62, 1.5, 0.5, LIME); box(M.tiles, new THREE.Matrix4(), x, y0 + 1.0, z, 0.8, 0.09, 0.66, [1, 0.9, 0.85]); }
    // the round skylight over the stairs
    M.plain.add(new THREE.CylinderGeometry(0.62, 0.66, 0.35, 24, 1, true).translate(14.7, 11.1, -7.9), new THREE.Matrix4(), LIME); M.glass.add(new THREE.CircleGeometry(0.6, 24).rotateX(-Math.PI / 2).translate(14.7, 11.27, -7.9), new THREE.Matrix4(), SKY.map(v => v * 4));
}

// ------------------------------------------------------------ the walls of the courtyard, old rose and brown plaster
export const EASTDOORS = [[12.75, YARD + 0.02, 1.05, 2.35], [5.7, YARD + 0.75, 0.9, 1.75]], KITCHENDOORS = [-17.35, -22.3];
function framed(M, m, x, y, w, h, b = 0.16) { plate(M.stone, m, sheet(x - w / 2 - b, x + w / 2 + b, y, y + h + b, [rect(x, y + 0.001, w, h - 0.001)]), 0, 0.022, STONE, 2.4); }
function patio(H) {
    const { M, Y } = H, [x0, x1, z1, z0] = PATIO, T = [1, 1, 1], wall = (a, b, y0, y1, holes, more) => { Y.wall('aged', a, b, y0, y1, T, { holes, k: 5, ...more }); };
    // south, towards the old kitchen: two glazed doors, the well between them, a green and a white window above
    const s = facing([x1, z1], [x1, z0]), su = z => z - z1, sh = [...KITCHENDOORS.map(z => [su(z), YARD + 0.05, 0.95, 2.45]), [su(-22.0), YARD + 3.05, 1.1, 1.4], [su(-17.4), YARD + 3.05, 0.95, 1.4], [su(-19.75), YARD + 1.55, 0.42, 0.62], [su(-15.2), YARD + 3.6, 0.35, 0.35]];
    wall([x1, z1], [x1, z0], 2.4, 8.62, sh); const deep = q => { Y.on([x1, z1], [x1, z0]); Y.reveal('aged', ...q, 0.45, T, { k: 5 }); }; sh.forEach(deep);
    for (const q of sh.slice(0, 2)) { glazing(M, s, ...q, { panes: 1, bars: [0.8, 1.55], col: rgb('#d9cfbd'), z: -0.2, clear: true }); framed(M, s, ...q); }
    closed(M, s, ...sh[2], GREEN, 0.02); glazing(M, s, ...sh[3], { bars: [0.5, 0.95], col: WHITE, z: -0.12 }); for (const q of [sh[4], sh[5]]) box(M.dark, s, q[0], q[1], -0.32, q[2], q[3], 0.02, GLASS);
    framed(M, s, ...sh[3], 0.12);
    // east: the wing with the stairs outside
    const e = facing([x0, z1], [x1, z1]), eh = [...EASTDOORS.map(([x, y, w, h]) => [x - x0, y, w, h]), [6.3 - x0, UP, 0.95, 2.15], [9.4 - x0, UP + 0.75, 0.95, 1.4], [12.7 - x0, UP + 0.75, 0.95, 1.4], [8.35 - x0, YARD + 1.05, 0.75, 0.55]];
    wall([x0, z1], [x1, z1], 2.4, 10.2, eh); for (const q of eh) { Y.on([x0, z1], [x1, z1]); Y.reveal('aged', ...q, 0.45, T, { k: 5 }); }
    framed(M, e, ...eh[0]); glazing(M, e, ...eh[1], { bars: [0.85], clear: true, col: WHITE }); glazing(M, e, ...eh[2], { panes: 1, bars: [0.8, 1.45], kick: 0.3, col: DOOR, z: -0.15 }); for (const q of eh.slice(3, 5)) closed(M, e, ...q, GREEN, 0.02); box(M.dark, e, eh[5][0], eh[5][1], -0.32, eh[5][2], eh[5][3], 0.02, GLASS); glazing(M, e, ...eh[5], { panes: 1, col: WHITE, z: -0.2 });
    // north: the arch of the passage, windows of the first floor
    const n = facing([x0, z0], [x0, z1]), nu = z => z0 - z, arc = archway(nu(PORTAL) - 1.05, nu(PORTAL) + 1.05, YARD - 0.6, YARD + 1.75, 0.85, 16, 2), nh = [[nu(-16.9), YARD + 4.1, 1.05, 1.5], [nu(-21.9), YARD + 4.1, 0.95, 1.4], [nu(-15.7), YARD + 1.75, 0.5, 0.42], [nu(-22.6), YARD + 1.2, 0.8, 1.2]];
    Y.wall('aged', [x0, z0], [x0, z1], 2.4, 10.5, T, { holes: [arc, ...nh], k: 5 }); for (const q of nh) { Y.on([x0, z0], [x0, z1]); Y.reveal('aged', ...q, 0.45, T, { k: 5 }); }
    glazing(M, n, ...nh[0], { bars: [0.5, 1], col: rgb('#4f7ea6') }); shutters(M, n, ...nh[0], GREEN, 0.3); closed(M, n, ...nh[1], GREEN, 0.02); glazing(M, n, ...nh[2], { panes: 1, col: WHITE }); glazing(M, n, ...nh[3], { bars: [0.6], col: WHITE });
    // iron arm over the well, pipes in the corners
    const o = new THREE.Matrix4(), K = [0.1, 0.09, 0.085]; box(M.dark, s, su(-19.75), YARD + 2.75, 0.4, 0.03, 0.03, 0.8, K); rod(M.dark, [x1 - 0.02, YARD + 2.2, -19.75], [x1 - 0.7, YARD + 2.76, -19.75], 0.025, K);
    for (const [x, z, y1] of [[x1 - 0.1, z1 + 0.12, 8.4], [x0 + 0.12, z0 - 0.5, 10.4], [x1 - 0.1, -14.05, 8.4]]) box(M.plain, o, x, YARD, z, 0.09, y1 - YARD, 0.09, PIPE);
    Y.level('flags', x0, x1, z1, z0, YARD, T, 2.5); Y.frame();
    // what stops the feet: the doors to the old kitchen and to the yoga room stand open
    const gaps = (a, b, axis, fixed, doors, back) => { let p = a; for (const [c, w] of doors) { const lo = c + w / 2, hi = c - w / 2, P = v => (axis ? [fixed, v] : [v, fixed]), B = v => (axis ? [back, v] : [v, back]); H.line(P(p), P(lo)); H.line(P(lo), B(lo)); H.line(P(hi), B(hi)); p = hi; } H.line(axis ? [fixed, p] : [p, fixed], axis ? [fixed, b] : [b, fixed]); };
    gaps(z0, z1, 1, x1, KITCHENDOORS.map(z => [z, 0.95]), x1 + 0.45); gaps(x1, x0, 0, z1, [[EASTDOORS[0][0], 1.05]], z1 - 0.45);
    H.line([x0, z0], [x0, PORTAL + 1.05]); H.line([x0, PORTAL - 1.05], [x0, z1]);
}

// ------------------------------------------------------------ three flat arches on stone pillars, and the gallery above them
export const BAYS = [[4.75, 7.45], [7.95, 10.55], [11.05, 13.65]];
function loggia(H) {
    const { M, Y } = H, [x0, x1, z1, z0] = LOGGIA, C = G + 3.72, a = [x1, z1], b = [x0, z1], u = x => x1 - x, m = facing(a, b), T = [1, 1, 1], arcs = BAYS.map(([p, q]) => archway(u(q), u(p), 2.5, G + 2.35, 0.55, 18, 2.2));
    // seen from the courtyard: arches of sandstone, a wall of plaster above them with five tall windows between flat pilasters
    Y.wall('sand', a, b, 2.4, G + 3.35, T, { holes: arcs, k: 1.6 }); const wins = [0, 1, 2, 3, 4].map(i => [1.05 + i * 1.92, F1 + 0.5, 1.12, 2.05]);
    Y.wall('aged', a, b, G + 3.35, LOW, T, { holes: wins, k: 5 }); for (const q of wins) { Y.on(a, b); Y.reveal('aged', ...q, 0.35, T, { k: 5 }); }
    for (const q of wins) { glazing(M, m, ...q, { bars: [0.7, 1.4], col: WHITE, z: -0.22 }); Y.on(a, b); Y.patch('cloth', (s, t) => [q[0] - 0.52 + 1.04 * s, q[1] + 0.05 + 1.95 * t, -0.2 + 0.02 * Math.sin(s * 40)], 40, 1, [0.95, 0.94, 0.9], [q[0], 9, 9], 0.8); }
    for (let i = 0; i < 6; i++) box(M.stone, m, 0.09 + i * 1.92, F1 + 0.1, 0.03, 0.26, LOW - F1 - 0.3, 0.06, STONE);
    box(M.stone, m, u(x0) / 2, G + 3.35, 0.05, u(x0), 0.14, 0.12, STONE); box(M.stone, m, u(x0) / 2, LOW - 0.2, 0.05, u(x0), 0.12, 0.12, STONE);
    // inside of the arches: reveals, back face, capitals and feet of the pillars
    for (const p of arcs) { Y.on(a, b); Y.soffit('sand', p, 0.45, T, 1.6); }
    Y.wall('sand', [x0, z1 + 0.45], [x1, z1 + 0.45], 2.4, C, T, { holes: BAYS.map(([p, q]) => archway(p - x0, q - x0, 2.5, G + 2.35, 0.55, 18, 2.2)), k: 1.6 });
    Y.frame(); for (const x of [4.52, 7.7, 10.8, 13.85]) { const w = x < 5 || x > 13 ? 0.46 : 0.5; for (const [y, h, g] of [[G + 2.12, 0.07, 0.05], [G + 2.19, 0.13, 0.1], [G - 0.2, 0.42, 0.1]]) Y.box('sand', x, y, z1 + 0.225, w + g, h, 0.45 + g, T, 0, 1.6); }
    // low walls in the outer bays, cream walls, floor of pebbles, white ceiling
    for (const [p, q] of [[BAYS[0][0], BAYS[0][1]], [BAYS[2][0], BAYS[2][1]]]) { Y.box('aged', (p + q) / 2, 2.6, z1 + 0.22, q - p, G + 0.5 - 2.6, 0.36, T, 0, 5); H.line([p, z1 + 0.05], [q, z1 + 0.05], undefined, F1 - 1); H.line([p, z1 + 0.42], [q, z1 + 0.42], undefined, F1 - 1); }
    Y.box('sand', 9.25, YARD - 0.3, z1 + 0.2, 2.7, 0.3 + G - YARD, 0.5, T, 0, 1.6);
    Y.wall('wall', [x0, z0], [x1, z0], G, C, CREAM, { holes: [[LOBBYDOOR - x0, G, 1.5, 2.9]] });
    Y.wall('wall', [x1, z0], [x1, z1], G, C, CREAM, { holes: [[z0 - DININGDOOR, G, 1.3, 2.75]] }); Y.wall('wall', [x0, z1 + 0.45], [x0, z0], G, C, CREAM);
    Y.level('pebble', x0, x1, z1 + 0.05, z0, G, T, 1.2); Y.level('wall', x0, x1, z1, z0, C, WHITE, 1, true);
    // red shutters of the doors to the lobby and to the dining room, folded back
    shutters(M, facing([x0, z0], [x1, z0]), LOBBYDOOR - x0, G + 0.02, 1.5, 2.85, RED, 0.25); shutters(M, facing([x1, z0], [x1, z1]), z0 - DININGDOOR, G + 0.02, 1.3, 2.7, RED, 0.3);
    for (const x of [7.7, 10.8]) H.block(x, z1 + 0.22, 0.6, 0.5, undefined, F1 - 1); H.block(4.5, z1 + 0.22, 0.6, 0.5, undefined, F1 - 1); H.block(13.9, z1 + 0.22, 0.6, 0.5, undefined, F1 - 1);
    const door = (P, Q, c, w, d) => { const l = far(P, Q), q = s => [P[0] + (Q[0] - P[0]) * s / l, P[1] + (Q[1] - P[1]) * s / l]; H.line(P, q(c - w / 2), undefined, F1 - 1); H.line(q(c + w / 2), Q, undefined, F1 - 1); for (const s of [c - w / 2, c + w / 2]) H.line(q(s), [q(s)[0] + d[0], q(s)[1] + d[1]], undefined, F1 - 1); };
    door([x0, z0], [x1, z0], LOBBYDOOR - x0, 1.5, [0, 0.4]); door([x1, z0], [x1, z1], z0 - DININGDOOR, 1.3, [0.45, 0]); H.line([x0, z0], [x0, z1], undefined, F1 - 1);
}
export const LOBBYDOOR = 9.2, DININGDOOR = -12.2;

// ------------------------------------------------------------ the stone stairs along the east side of the courtyard
export const FLIGHT = { x: 11.65, n: 17, t: 0.27, w: 1.05, r: (UP - YARD) / 17 };
function stairs(H) {
    const { Y } = H, { x, n, t, w, r } = FLIGHT, z = PATIO[2] + w / 2, col = [1, 1, 1], end = x - (n - 1) * t;
    Y.frame();
    for (let i = 0; i < n - 1; i++) { const X = x - (i + 0.5) * t, y = YARD + (i + 1) * r, foot = i < 7 ? YARD - 0.1 : Math.max(YARD + (i - 2.4) * r, YARD); Y.box('aged', X, foot, z, t, y - 0.05 - foot, w, col, 0, 5); Y.box('sand', X + 0.02, y - 0.05, z + 0.02, t + 0.05, 0.05, w + 0.06, [1.05, 1.03, 1], 0, 1.6); }
    Y.box('sand', (end + PATIO[0]) / 2, UP - 0.22, z, end - PATIO[0], 0.22, w + 0.04, col, 0, 1.6);
    // white iron railing with knobs
    const Z = z + w / 2 - 0.05, top = [end, UP, Z], low = [x - 0.1, YARD + r, Z], P = (s, y) => [low[0] + (top[0] - low[0]) * s, low[1] + (top[1] - low[1]) * s + y, Z];
    for (const h of [0.92, 0.72, 0.16]) { Y.bar(P(0, h), P(1, h), 0.013, IRON); Y.bar([end, UP + h, Z], [PATIO[0] + 0.05, UP + h, Z], 0.013, IRON); }
    for (let i = 0; i <= 26; i++) { const p = P(i / 26, 0), q = P(i / 26, i % 2 ? 0.92 : 0.72); Y.bar(p, q, 0.008, IRON); Y.ball(p[0], p[1] + 0.42 + 0.12 * (i % 2), Z, 0.022, IRON); }
    for (let i = 1; i < 18; i++) { const X = end - (end - PATIO[0]) * i / 18; Y.bar([X, UP, Z], [X, UP + 0.92, Z], 0.008, IRON); }
    Y.rod('plain', low[0] + 0.06, YARD + 0.1, Z, 0.045, 0.035, 1.15, IRON, 12); Y.ball(low[0] + 0.06, YARD + 1.3, Z, 0.06, IRON); Y.box('sand', x + 0.05, YARD, Z, 0.34, 0.14, 0.34, col, 0, 1.6);
    H.line([x - 0.05, PATIO[2] + w + 0.02], [PATIO[0], PATIO[2] + w + 0.02]); H.line([x, PATIO[2] + w], [x, PATIO[2]], undefined, YARD - 1);
}

// ------------------------------------------------------------ the court of the pool
export const POOLDOOR = -13.25, PANTRYDOOR = 19.95;
function pool(H) {
    const { M, Y } = H, [x0, x1, z1, z0] = POOL, W = [1, 1, 1];
    // north: the white wall of the dining room, with its French window, and the garden side of the street wing on the west
    const n = facing([x0, z0], [x0, z1]), c = z0 - POOLDOOR; plate(M.plain, n, sheet(0, z0 - z1 + 0.1, 2.4, SOUTH[1] - 0.2, [rect(c, G + 0.02, 1.53, 2.465), rect(3.1, G + 4.0, 0.95, 1.5), rect(5.3, G + 4.1, 0.28, 0.32)]), -0.43, 0.43, LIME, 3);
    shutters(M, n, c, G + 0.02, 1.5, 2.45, GREEN, 0.16); glazing(M, n, 3.1, G + 4.0, 0.95, 1.5, { bars: [0.5, 1] }); box(M.dark, n, 5.3, G + 4.1, -0.2, 0.28, 0.32, 0.02, GLASS); box(M.plain, n, c, G + 2.72, 0.02, 2.2, 0.025, 0.04, LIME);
    for (const x of [c - 1.75, c + 1.75]) box(M.plain, n, x, G + 1.55, 0.04, 0.1, 0.2, 0.07, STONE);
    const w = facing([x1, z0], [x0, z0]), u = x => x1 - x, low = G + 2.95, holes = [[u(21.6), G + 1.05, 0.95, 1.35], [u(PANTRYDOOR), G + 0.02, 0.95, 2.3]], hi = [[u(21.5), low + 0.75, 0.95, 1.7], [u(24.8), low + 0.75, 0.95, 1.7]];
    plate(M.plain, w, sheet(0, u(x0), 2.4, low, holes.map(q => rect(...q))), -0.43, 0.43, LIME, 3); plate(M.rubble, w, sheet(0, u(x0), low, EAVE, hi.map(q => rect(...q))), -0.45, 0.43, RUBBLE, 2.6); box(M.plain, w, u(x0) / 2, low - 0.04, 0.01, u(x0), 0.06, 0.05, STONE);
    for (const q of [holes[0], ...hi]) { glazing(M, w, ...q, { bars: [0.45, 0.9, 1.35].filter(b => b < q[3] - 0.2), col: WHITE }); shutters(M, w, ...q, GREEN, 0.35); }
    // east: old rubble with a crenellated edge; south: the tall plastered wall of the bank
    const e = facing([x0 - 0.42, z1], [x1, z1]), l = x1 - x0 + 0.42; plate(M.rubble, e, sheet(0, l, 2.4, G + 3.35), -0.3, 0.3, RUBBLE, 2.6); box(M.plain, e, l / 2, G + 3.35, 0.03, l, 0.07, 0.1, LIME); plate(M.stone, e, sheet(0, l, G + 3.42, G + 4.65), -0.34, 0.3, STONE, 2.6);
    for (let i = 0; i < 12; i++) box(M.plain, e, 0.75 + i * 0.68, G + 3.42, 0.0, 0.34, 0.2, 0.05, STONE); for (let i = 0; i < 5; i++) box(M.dark, e, 2.2 + i * 1.45, G + 4.05, -0.03, 0.4, 0.14, 0.02, [0.24, 0.18, 0.13]);
    plate(M.plaster, facing([x1, z1], [x1, z0]), sheet(0, z0 - z1, 2.4, 14.2), -0.1, 0.12, rgb('#e6d8c3'), 3);
    // the strip in front of the French window, then the edge of the pool two steps higher
    Y.level('clay', x0, 21, z1, z0, G + 0.004, W, 1.2); Y.frame();
    H.pool = { low };
    H.line([x0, z0], [x0, POOLDOOR + 0.75]); H.line([x0, POOLDOOR - 0.75], [x0, z1]); for (const z of [POOLDOOR + 0.75, POOLDOOR - 0.75]) H.line([x0 - 0.45, z], [x0, z]);
    H.line([x0, z0], [PANTRYDOOR - 0.47, z0]); H.line([PANTRYDOOR + 0.47, z0], [x1, z0]); for (const x of [PANTRYDOOR - 0.47, PANTRYDOOR + 0.47]) H.line([x, z0], [x, z0 + 0.45]);
    H.line([x0, z1], [x1, z1]); H.line([x1, z1], [x1, z0]);
}

// ------------------------------------------------------------ where the feet stand
function floors(H) {
    const { world } = H, box = (x0, x1, z0, z1, y) => (x, z) => (x >= x0 && x <= x1 && z >= z0 && z <= z1 ? (typeof y === 'function' ? y(x, z) : y) : -Infinity), c = Math.cos(TURN), s = Math.sin(TURN), [px0, px1, pz1, pz0] = PATIO, F = FLIGHT;
    world.levels = [
        box(px0, px1, pz1, pz0 + 0.02, YARD), box(LOGGIA[0], LOGGIA[1], LOGGIA[2] - 0.05, LOBBY[2] + 0.05, G), H.ramp,
        box(px0, F.x, pz1, pz1 + F.w + 0.02, x => Math.min(UP, YARD + F.r * (1 + Math.floor((F.x - x) / F.t)))),
        box(DINING[1], 21, POOL[2], POOL[3], G), box(20.95, POOL[1], POOL[2], POOL[3], RIM), box(20.7, 20.95, POOL[3] - 1.3, POOL[3], G + 0.22)];
    // The feet go to the highest surface that they can step on to, or to the lowest of all when they are under every one
    world.rooms.push((X, Z, y) => {
        const dx = X - FROM[0], dz = Z - FROM[1], x = dx * c - dz * s, z = dx * s + dz * c;
        if (x < -3 || x > 28 || z > 0.6 || z < -32) return -Infinity;
        let best = -Infinity, low = Infinity;
        for (const f of world.levels) { const h = f(x, z); if (h === -Infinity) continue; if (h < low) low = h; if (h <= y + 0.55 && h > best) best = h; }
        return best > -Infinity ? best : low < Infinity ? low : -Infinity;
    });
    world.cuts.push([[0.2, -0.15], [LEN - 0.1, -0.15], [LEN - 0.2, -16.1], [sol(-16.1) + 0.15, -16.1]].map(p => at(...p)), [[sol(-16) + 0.15, -16], [18.4, -16], [18.4, -31.6], [sol(-31.4) + 0.15, -31.4]].map(p => at(...p)));
}
