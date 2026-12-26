// The Dimoni of Petra in front of the old town hall, where his runs begin at Santa Praxedis: red overalls with black patches,
// the black hood and the horned mask with a second face at the back, and the long stick. Made by hand after press photos of
// the festival. When a visitor comes close he dances.
import * as THREE from 'three';
import { rgb } from './build.js';
import { Body, piece } from './mayor.js';

const RED = rgb('#c92a26'), FOLD = rgb('#a81f1d'), BLACK = rgb('#1b1b1d'), PATCH = rgb('#26282b'), MASK = rgb('#a3171a'), BLUSH = rgb('#c93a30'), WIG = rgb('#0d0d0f'), HORN = rgb('#33363d'), TIP = rgb('#7d2320'), TONGUE = rgb('#dd5a55'), WHITE = [0.86, 0.84, 0.78], IRIS = rgb('#8d9aa5'), STICK = rgb('#6b2f1f'), WOOD = rgb('#c9ab7c'), GLOVE = rgb('#b01c20');
const NECK = 1.47, NEAR = 9;

const curve = (points, n) => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))).getPoints(n).map(p => p.toArray());
// A smooth skin over rings of points; the rings go counter-clockwise when their row is seen from its far end
function skin(b, rows, col) {
    const n = rows[0].length, pos = rows.flatMap(r => [...r, r[0]]).flat(), index = [];
    for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < n; i++) { const p = k * (n + 1) + i, q = p + n + 1; index.push(p, p + 1, q + 1, p, q + 1, q); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.setIndex(index); g.computeVertexNormals();
    const N = g.attributes.normal;
    for (let k = 0; k < rows.length; k++) { const p = k * (n + 1), q = p + n, v = new THREE.Vector3().fromBufferAttribute(N, p).add(new THREE.Vector3().fromBufferAttribute(N, q)).normalize(); N.setXYZ(p, v.x, v.y, v.z); N.setXYZ(q, v.x, v.y, v.z); }
    b.add(g, null, col);
}
const between = (r, t) => { const k = Math.min(r.length - 2, Math.floor(t * (r.length - 1))); return r[k] + (r[k + 1] - r[k]) * (t * (r.length - 1) - k); };
// A bent rope whose thickness goes through the values of `r`; `from` and `to` choose a part of it
function rope(b, points, r, col, n = 16, sides = 10, from = 0, to = 1) {
    const line = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), rows = [], x = new THREE.Vector3(), y = new THREE.Vector3(), up = new THREE.Vector3(0.31, 0.2, 0.93);
    for (let k = 0; k <= n; k++) {
        const t = from + (to - from) * k / n, p = line.getPoint(t), d = line.getTangent(t), w = between(r, t);
        x.crossVectors(up, d).normalize(); y.crossVectors(d, x);
        rows.push(Array.from({ length: sides }, (_, i) => { const a = i / sides * 2 * Math.PI; return p.clone().addScaledVector(x, Math.cos(a) * w).addScaledVector(y, Math.sin(a) * w).toArray(); }));
    }
    skin(b, rows, col);
    for (const t of [from, to]) { const w = between(r, t); b.ball(...line.getPoint(t).toArray(), w, w, w, col, sides); }
}
const oval = (b, x, y, z, rx, ry, rz, col, turn = [0, 0, 0], n = 14) => b.add(new THREE.SphereGeometry(1, n, Math.ceil(n * 0.7)).scale(rx, ry, rz).rotateX(turn[0]).rotateZ(turn[2]).rotateY(turn[1]).translate(x, y, z), null, col);
// A tube of cloth that is wider than deep, given from the bottom as rings [y, half width, half depth, z], with some folds
function cloth(b, rings, col, x = 0, folds = 0.018) {
    const n = 32, line = curve(rings.map(([y, w, d]) => [w, y, d]), rings.length * 3), z = curve(rings.map(r => [r[3], 0, 0]), rings.length * 3);
    skin(b, line.map(([w, y, d], k) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, f = 1 + (Math.sin(a * 5 + y * 13) + Math.sin(a * 3 - y * 21)) * folds; return [x + Math.sin(a) * w * f, y, z[k][0] + Math.cos(a) * d * f]; })), col);
}

// One leg around the hip: a wide trouser with a black cuff over a black shoe
function leg(b, s) {
    const x = s * 0.02;
    cloth(b, [[-0.79, 0.1, 0.105, 0.0], [-0.72, 0.108, 0.112, 0.0], [-0.45, 0.11, 0.115, 0.015], [-0.2, 0.118, 0.125, 0.005]], RED, x, 0.022);
    cloth(b, [[-0.205, 0.121, 0.128, 0.005], [-0.08, 0.12, 0.13, 0], [0.04, 0.09, 0.1, 0]], PATCH, x);
    cloth(b, [[-0.86, 0.07, 0.075, 0.0], [-0.8, 0.088, 0.092, 0.0], [-0.75, 0.09, 0.09, 0]], BLACK, x);
    oval(b, s * 0.035, -0.862, 0.05, 0.054, 0.048, 0.14, BLACK, [0, s * 0.15, 0]);
}

function trunk(b) {
    // front pockets and a band at the back are black, the rest is red
    cloth(b, [[0.86, 0.155, 0.12, 0], [0.96, 0.215, 0.158, 0], [1.05, 0.225, 0.16, 0]], PATCH);
    rope(b, [[0, 0.85, 0.112], [0, 0.94, 0.147], [0, 1.05, 0.153]], [0.012, 0.012], RED, 6, 8);
    cloth(b, [[1.045, 0.222, 0.158, 0], [1.14, 0.226, 0.158, 0], [1.25, 0.232, 0.155, -0.005], [1.36, 0.232, 0.14, -0.012], [1.43, 0.175, 0.105, -0.018], [1.47, 0.08, 0.07, -0.015]], RED);
    b.limb([0, 0.88, 0.128], [0, 1.4, 0.13], 0.006, 0.006, FOLD, 6);
    for (const y of [1.06, 1.16, 1.26]) b.ball(0.012, y, 0.163, 0.012, 0.012, 0.006, BLACK, 8);
    // the flames on his back
    const on = (x, y) => [x, y, -0.006 - 0.157 * Math.sqrt(Math.max(0, 1 - (x / 0.23) ** 2)) - 0.003];
    const flame = (points, r) => { const p = curve(points.map(([x, y]) => [x, y, 0]), 12); p.forEach(([x, y], i) => { const t = i / 12, k = r * Math.sin(Math.PI * (0.18 + t * 0.8)); oval(b, ...on(x, y), k, 0.017, 0.004, BLACK, [0, Math.PI + Math.asin(x / 0.23), 0], 8); }); };
    flame([[0.03, 1.12], [0.062, 1.19], [0.045, 1.25], [0.056, 1.3]], 0.017); flame([[-0.03, 1.12], [-0.062, 1.19], [-0.045, 1.25], [-0.056, 1.3]], 0.017);
    flame([[0.012, 1.12], [0.022, 1.2], [0.01, 1.27], [0.018, 1.33]], 0.014); flame([[-0.012, 1.12], [-0.022, 1.2], [-0.01, 1.27], [-0.018, 1.33]], 0.014);
    flame([[-0.04, 1.115], [0, 1.1], [0.04, 1.115]], 0.03);
    flame([[0.005, 1.095], [0.03, 1.075], [0.075, 1.068]], 0.012); flame([[-0.005, 1.095], [-0.03, 1.075], [-0.075, 1.068]], 0.012);
}

// Around the top of the neck, looking along z
function head(b) {
    // hood: over the shoulders, and to a point on the chest
    cloth(b, [[-0.17, 0.262, 0.17, -0.02], [-0.06, 0.225, 0.158, -0.02], [0, 0.15, 0.14, -0.02], [0.1, 0.125, 0.13, -0.02], [0.2, 0.13, 0.13, -0.025]], BLACK);
    cloth(b, [[-0.29, 0.02, 0.012, 0.16], [-0.22, 0.13, 0.03, 0.142], [-0.13, 0.17, 0.05, 0.12], [-0.03, 0.14, 0.07, 0.08], [0.05, 0.1, 0.06, 0.05]], BLACK);
    oval(b, 0, 0.2, -0.03, 0.135, 0.17, 0.13, BLACK, undefined, 20);
    // mask
    oval(b, 0, 0.155, 0.055, 0.128, 0.165, 0.098, MASK, undefined, 26);
    oval(b, 0, 0.045, 0.105, 0.062, 0.05, 0.05, MASK, undefined, 18);
    oval(b, 0, 0.262, 0.095, 0.095, 0.045, 0.05, MASK, undefined, 16);
    for (const s of [-1, 1]) {
        oval(b, s * 0.068, 0.135, 0.12, 0.036, 0.032, 0.034, BLUSH, undefined, 14);
        oval(b, s * 0.05, 0.196, 0.126, 0.035, 0.033, 0.026, BLACK);          // painted round the eyes
        oval(b, s * 0.05, 0.196, 0.139, 0.026, 0.026, 0.02, WHITE);
        oval(b, s * 0.05, 0.196, 0.153, 0.016, 0.016, 0.008, IRIS); oval(b, s * 0.05, 0.196, 0.158, 0.009, 0.009, 0.005, BLACK, undefined, 10);
        rope(b, [[s * 0.016, 0.226, 0.148], [s * 0.05, 0.247, 0.143], [s * 0.096, 0.24, 0.112]], [0.011, 0.013, 0.004], BLACK, 8, 8);
        rope(b, [[s * 0.004, 0.107, 0.158], [s * 0.045, 0.096, 0.152], [s * 0.088, 0.118, 0.121], [s * 0.1, 0.14, 0.104]], [0.014, 0.015, 0.01, 0.003], BLACK, 10, 8);
        // ears, and beside them the wide painted mouths with teeth
        oval(b, s * 0.132, 0.185, 0.02, 0.018, 0.05, 0.034, MASK, [0, 0, -s * 0.35]);
        oval(b, s * 0.112, 0.128, 0.075, 0.016, 0.04, 0.024, BLACK, [0, 0, s * 0.2]);
        for (const y of [0.107, 0.125, 0.143]) oval(b, s * 0.123, y, 0.081, 0.005, 0.007, 0.011, WHITE, undefined, 8);
        oval(b, s * 0.03, 0.074, 0.158, 0.0065, 0.017, 0.006, WHITE, undefined, 8);
    }
    oval(b, 0, 0.148, 0.163, 0.024, 0.036, 0.03, BLUSH, undefined, 14);
    oval(b, 0, 0.066, 0.14, 0.052, 0.02, 0.018, BLACK, undefined, 14);
    oval(b, 0.006, 0.05, 0.158, 0.02, 0.034, 0.009, TONGUE, [-0.25, 0, 0]);
    // the face at the back: two eyes and an open mouth painted on the hood
    for (const s of [-1, 1]) { oval(b, s * 0.05, 0.13, -0.155, 0.024, 0.014, 0.008, WHITE); oval(b, s * 0.05, 0.13, -0.162, 0.008, 0.009, 0.004, BLACK, undefined, 8); }
    oval(b, 0, 0.045, -0.158, 0.046, 0.02, 0.008, MASK);
    for (let i = -2; i < 3; i++) oval(b, i * 0.015, 0.052, -0.165, 0.005, 0.008, 0.003, WHITE, undefined, 6);
    // curly wig
    for (let i = 0; i < 230; i++) {
        const y = 1 - i / 230 * 1.25, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.sin(a) * r, z = Math.cos(a) * r;
        if (z > 0.32 && y < 0.42 || z < 0 && y < -0.12 || Math.abs(x) > 0.6 && y < 0 && z > -0.05) continue;
        const k = 0.021 + (i * 7 % 5) * 0.0026, f = 1 + (i * 11 % 7) * 0.022;
        oval(b, x * f * 0.165, 0.23 + y * f * 0.145, -0.012 + z * f * 0.155, k, k, k, i % 3 ? WIG : BLACK, undefined, 7);
    }
    // horns: up from the hair, then far out, with a flat red tip that turns up
    for (const s of [-1, 1]) { const w = [0.041, 0.038, 0.033, 0.026, 0.006], path = [[s * 0.055, 0.31, 0.03], [s * 0.085, 0.4, 0.035], [s * 0.15, 0.462, 0.03], [s * 0.235, 0.476, 0.02], [s * 0.31, 0.53, 0.012]]; rope(b, path, w, HORN, 18, 12, 0, 0.88); rope(b, path, w, TIP, 4, 12, 0.88, 1); }
}

// An arm around the shoulder down to the glove; the right one holds the stick
function arm(b, s) {
    const elbow = s < 0 ? [-0.11, -0.24, 0.06] : [0.17, -0.2, 0.0], hand = s < 0 ? [-0.1, -0.2, 0.31] : [0.13, -0.38, 0.19];
    const wrist = elbow.map((v, i) => v + (hand[i] - v) * 0.78), cuff = elbow.map((v, i) => v + (hand[i] - v) * 0.62);
    rope(b, [[0, 0, 0], elbow.map(v => v * 0.55), elbow, cuff], [0.092, 0.088, 0.084, 0.076], RED, 14, 16); rope(b, [cuff, wrist], [0.081, 0.074], BLACK, 2, 16);
    oval(b, ...hand, 0.045, 0.047, 0.05, s < 0 ? BLACK : GLOVE);
    if (s < 0) { b.limb([hand[0], -1.35, hand[2] + 0.08], [hand[0], 0.5, hand[2] - 0.05], 0.021, 0.017, STICK, 10); b.ball(hand[0], 0.505, hand[2] - 0.05, 0.02, 0.014, 0.02, WOOD); }
}

// Dark ground close round the feet, where the shadow map is too coarse
function contact() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64;
    const d = g.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, 'rgba(20,14,8,0.9)'); d.addColorStop(0.5, 'rgba(20,14,8,0.5)'); d.addColorStop(1, 'rgba(20,14,8,0)');
    g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.position.set(0, 0.02, 0.05);
    return m;
}

export class Dimoni {
    constructor() {
        this.group = new THREE.Group();
        const part = (make, x, y, z) => { const m = piece(make); m.position.set(x, y, z); this.group.add(m); return m; };
        this.body = part(trunk, 0, 0, 0);
        this.head = part(head, 0, NECK, -0.01);
        this.legs = [-1, 1].map(s => part(b => leg(b, s), s * 0.1, 0.915, 0));
        this.arms = [-1, 1].map(s => part(b => arm(b, s), s * 0.215, 1.37, -0.015));
        this.ground = contact();
        this.group.add(this.ground);
        this.time = this.joy = 0;
    }

    stand(x, y, z, to) {
        this.at = [x, y, z];
        this.group.position.set(x, y, z);
        this.group.rotation.y = this.facing = Math.atan2(to[0] - x, to[1] - z);
        this.group.updateMatrixWorld();
    }

    // Follows the visitor with the mask; close by he dances from one foot to the other and swings the stick
    update(dt, eye) {
        const [x, y, z] = this.at, far = Math.hypot(eye.x - x, eye.z - z);
        this.group.visible = far < 110;
        if (far > 40) return;
        this.time += dt;
        const { group, head: h, arms: [stick, free], legs } = this, k = 1 - Math.exp(-dt * 3), beat = this.time * 5.2;
        this.joy += ((far < NEAR ? 1 : 0) - this.joy) * k;
        const j = this.joy, step = Math.sin(beat), hop = Math.abs(Math.cos(beat));
        let a = Math.atan2(eye.x - x, eye.z - z) - group.rotation.y;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        h.rotation.y += (Math.max(-0.9, Math.min(0.9, far < 25 && Math.abs(a) < 2.2 ? a : 0)) - h.rotation.y) * k;
        h.rotation.z = Math.sin(this.time * 1.1) * 0.03 + j * step * 0.1;
        h.rotation.x = j * hop * 0.08;
        group.position.y = y + j * hop * 0.05;
        this.ground.position.y = 0.02 - j * hop * 0.05;
        group.rotation.y = this.facing + j * Math.sin(beat / 4) * 0.35;
        group.rotation.z = j * step * 0.045;
        legs[0].rotation.x = -j * Math.max(0, step) * 0.55; legs[1].rotation.x = -j * Math.max(0, -step) * 0.55;
        stick.rotation.set(-j * (0.35 + step * 0.12), 0, -j * 0.12);
        free.rotation.set(-j * (0.5 + step * 0.3), 0, j * (0.55 + hop * 0.2));
    }
}
