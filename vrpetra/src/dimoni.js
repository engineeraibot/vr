// The Dimoni of Petra in front of the old town hall, where his runs begin at Santa Praxedis: red overalls with black patches,
// the black hood and the horned mask with a second face at the back, and the long stick. Made by hand after press photos of
// the festival, and his ways after the films of Televisió de Petra (2022 and 2025). He stands as if carved until a visitor comes
// close. Then he wakes up, jumps at them, hops around them with the stick in the air or pointed at them, kneels and beats it
// on the ground, springs up for a blow at the shins that stops short, and goes back to his place. He never makes a sound.
import * as THREE from 'three';
import { rgb } from './build.js';
import { Body, piece } from './mayor.js';

const RED = rgb('#c92a26'), FOLD = rgb('#a81f1d'), BLACK = rgb('#1b1b1d'), PATCH = rgb('#26282b'), MASK = rgb('#a3171a'), BLUSH = rgb('#c93a30'), WIG = rgb('#0d0d0f'), HORN = rgb('#33363d'), TIP = rgb('#7d2320'), TONGUE = rgb('#dd5a55'), WHITE = [0.86, 0.84, 0.78], IRIS = rgb('#8d9aa5'), STICK = rgb('#6b2f1f'), WOOD = rgb('#c9ab7c'), GLOVE = rgb('#b01c20');
const NECK = 1.47, NEAR = 6.5, HIP = 0.915, THIGH = 0.43, SHIN = 0.48, STICK_LONG = 1.15;
const REST = 14, LEASH = 13;                          // seconds he stands still between two scares, and how far he goes from his place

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

// One leg: the thigh around the hip, and around the knee the shin in a wide trouser with a black cuff over a black shoe
function thigh(b, s) {
    const x = s * 0.02;
    cloth(b, [[-0.5, 0.1, 0.106, 0.004], [-0.45, 0.11, 0.115, 0.015], [-0.2, 0.118, 0.125, 0.005]], RED, x, 0.022);
    cloth(b, [[-0.205, 0.121, 0.128, 0.005], [-0.08, 0.12, 0.13, 0], [0.04, 0.09, 0.1, 0]], PATCH, x);
    oval(b, x, -THIGH - 0.01, 0.012, 0.106, 0.105, 0.11, RED);
}
function shin(b, s) {
    const x = s * 0.02, k = THIGH;
    cloth(b, [[-0.79 + k, 0.1, 0.105, 0.0], [-0.72 + k, 0.108, 0.112, 0.0], [-0.45 + k, 0.11, 0.115, 0.012], [0.02, 0.106, 0.11, 0.012]], RED, x, 0.022);
    cloth(b, [[-0.86 + k, 0.07, 0.075, 0.0], [-0.8 + k, 0.088, 0.092, 0.0], [-0.75 + k, 0.09, 0.09, 0]], BLACK, x);
    oval(b, s * 0.035, -0.862 + k, 0.05, 0.054, 0.048, 0.14, BLACK, [0, s * 0.15, 0]);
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

// An arm around the shoulder down to the glove
const HAND = [[-0.1, -0.2, 0.31], [0.13, -0.38, 0.19]];
function arm(b, s) {
    const elbow = s < 0 ? [-0.11, -0.24, 0.06] : [0.17, -0.2, 0.0], hand = HAND[s < 0 ? 0 : 1];
    const wrist = elbow.map((v, i) => v + (hand[i] - v) * 0.78), cuff = elbow.map((v, i) => v + (hand[i] - v) * 0.62);
    rope(b, [[0, 0, 0], elbow.map(v => v * 0.55), elbow, cuff], [0.092, 0.088, 0.084, 0.076], RED, 14, 16); rope(b, [cuff, wrist], [0.081, 0.074], BLACK, 2, 16);
    oval(b, ...hand, 0.045, 0.047, 0.05, s < 0 ? BLACK : GLOVE);
}
// The stick around the hand that holds it, its long end down
function rod(b) { b.limb([0, -STICK_LONG, 0.08], [0, 0.7, -0.05], 0.021, 0.017, STICK, 10); b.ball(0, 0.705, -0.05, 0.02, 0.014, 0.02, WOOD); }

// Dark ground close round the feet, where the shadow map is too coarse
function contact() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64;
    const d = g.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, 'rgba(20,14,8,0.9)'); d.addColorStop(0.5, 'rgba(20,14,8,0.5)'); d.addColorStop(1, 'rgba(20,14,8,0)');
    g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.position.set(0, 0.02, 0.05);
    return m;
}

// What a pose is made of: how each leg bends at the hip and at the knee, how far he leans, twists and turns his head, how his arms
// are raised (forward and out), where the stick points (0 down, -PI / 2 straight ahead, -PI up), and how high he is off the ground
const STILL = { h0: 0, k0: 0, h1: 0, k1: 0, lean: 0, twist: 0, nod: 0, look: 0, tilt: 0, ax: 0, az: 0, fx: 0, fz: 0, aim: 0, hop: 0 };
const { sin, cos, max, min, PI, hypot, atan2, abs, exp } = Math;
const smooth = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); }, wrap = a => atan2(sin(a), cos(a));

// Hopping from one foot to the other, as he does all along the street
function hopping(beat, high = 1) {
    const s = sin(beat), l = max(0, s), r = max(0, -s);
    return { h0: -l * 0.95 * high + r * 0.12, k0: l * 1.25 * high + 0.12, h1: -r * 0.95 * high + l * 0.12, k1: r * 1.25 * high + 0.12, hop: abs(s) ** 0.8 * 0.13 * high, tilt: s * 0.1, twist: s * 0.12 };
}
const running = beat => { const s = sin(beat), c = cos(beat); return { h0: -s * 0.85, k0: 0.35 + max(0, c) * 1.1, h1: s * 0.85, k1: 0.35 + max(0, -c) * 1.1, hop: abs(c) * 0.07, lean: 0.28, twist: s * 0.16 }; };

export class Dimoni {
    constructor() {
        this.group = new THREE.Group();
        const part = (make, x, y, z, to) => { const m = piece(make); m.position.set(x, y, z); to.add(m); return m; };
        this.hips = new THREE.Group(); this.hips.position.y = HIP; this.group.add(this.hips);
        this.top = new THREE.Group(); this.hips.add(this.top);              // all above the hips
        const whole = piece(trunk); whole.position.y = -HIP; this.top.add(whole);
        this.head = part(head, 0, NECK - HIP, -0.01, this.top);
        this.legs = [-1, 1].map(s => part(b => thigh(b, s), s * 0.1, 0, 0, this.hips));
        this.knees = [-1, 1].map((s, i) => part(b => shin(b, s), 0, -THIGH, 0, this.legs[i]));
        this.arms = [-1, 1].map(s => part(b => arm(b, s), s * 0.215, 1.37 - HIP, -0.015, this.top));
        this.stick = part(rod, ...HAND[0], this.arms[0]);
        this.ground = contact();
        this.group.add(this.ground);
        this.pose = { ...STILL };
        this.act = 'still'; this.time = 0; this.rest = 0; this.beat = 0;
    }

    stand(x, y, z, to, world) {
        this.at = [x, y, z];
        this.world = world;
        this.group.position.set(x, y, z);
        this.group.rotation.y = this.facing = atan2(to[0] - x, to[1] - z);
        this.group.updateMatrixWorld();
    }

    start(act) { this.act = act; this.time = 0; const p = this.group.position; this.from = [p.x, p.z]; }

    // Moves him to a place as far as walls and furniture allow, not nearer than an arm's length to the visitor
    go(x, z, eye) {
        const p = this.group.position, d = hypot(x - eye.x, z - eye.z);
        if (d < 1.25) { x = eye.x + (x - eye.x) * 1.25 / (d || 1); z = eye.z + (z - eye.z) * 1.25 / (d || 1); }
        const q = { x, z }, y = this.at[1];
        this.world?.collide(q, 0.4, y + 0.3);
        const g = this.world ? this.world.floor(q.x, q.z, y) : y;
        if (abs(g - y) > 1) return;
        p.x = q.x; p.z = q.z; this.floor = g;
    }

    turn(to, k) { this.group.rotation.y += wrap(to - this.group.rotation.y) * k; }

    // `calm`: he leaves the visitor alone, during a tour or while a page is open
    update(dt, eye, calm = false) {
        const [x0, y0, z0] = this.at, { group, pose } = this, p = group.position, far = hypot(eye.x - x0, eye.z - z0);
        group.visible = hypot(eye.x - p.x, eye.z - p.z) < 110;
        if (far > 60 && this.act === 'still') return;
        dt = min(dt, 0.1);
        this.time += dt;
        const t = this.time, away = hypot(eye.x - p.x, eye.z - p.z), to = atan2(eye.x - p.x, eye.z - p.z), want = { ...STILL }, set = o => Object.assign(want, o);
        const gone = calm || far > LEASH || abs(eye.y - y0 - 1.4) > 2.2;                  // the visitor walked off, or flies
        let quick = 9;
        if (this.floor === undefined) this.floor = y0;
        if (gone && !['still', 'home', 'settle'].includes(this.act)) this.start('home');
        const { act } = this;
        if (act === 'still') {
            // he moves no finger; someone who stays with him sees it all again after a while
            this.rest -= dt;
            quick = 5;
            if (far < NEAR && !gone && this.rest <= 0) this.start('wake');
            else if (far > LEASH) this.rest = 0;
        } else if (act === 'wake') {
            quick = 3.2;
            const a = wrap(to - group.rotation.y);
            set({ look: max(-1.25, min(1.25, a)) * smooth(t / 0.9), nod: 0.12, lean: 0.1 * smooth(t - 1), tilt: t > 1.3 ? sin((t - 1.3) * 7) * 0.12 : 0 });
            if (t > 1.2) this.turn(to, 1 - exp(-dt * 3.5));
            if (t > 2.3) { this.start('leap'); this.side = sin(this.beat + eye.x) > 0 ? 1 : -1; }
        } else if (act === 'leap') {
            quick = 17;
            this.turn(to, 1 - exp(-dt * 12));
            if (t < 0.28) set({ h0: -0.95, k0: 1.6, h1: -0.95, k1: 1.6, lean: 0.55, ax: 0.35, fx: 0.8, aim: -0.3 });
            else {
                const f = min(1, (t - 0.28) / 0.45), dx = this.from[0] - eye.x, dz = this.from[1] - eye.z, l = hypot(dx, dz) || 1, near = 1.55, e = smooth(f);
                if (l > near) this.go(this.from[0] + (eye.x + dx / l * near - this.from[0]) * e, this.from[1] + (eye.z + dz / l * near - this.from[1]) * e, eye);
                if (f < 1) { set({ h0: -1.0, k0: 1.0, h1: 0.35, k1: 1.1, lean: -0.05, ax: -2.2, fx: -2.7, fz: 0.5, az: -0.4, aim: -2.5, hop: sin(f * PI) * 0.5 }); quick = 22; }
                else set({ h0: -0.95, k0: 1.05, h1: 0.45, k1: 0.35, lean: 0.4 + sin(t * 24) * 0.02 * max(0, 1.6 - t), nod: -0.3, ax: -2.0, az: -0.35, fx: -2.3 + sin(t * 26) * 0.05, fz: 0.75, aim: -2.35 });
            }
            if (t > 1.75) { this.start('round'); this.angle = atan2(p.x - eye.x, p.z - eye.z); this.beat = 0; }
        } else if (act === 'round') {
            // once around the visitor: first with the stick pointed at them, then with it over his head, then with one arm in the air
            this.beat += dt * 7.6;
            this.angle += this.side * dt * 0.86 * smooth(t);
            const r = 2.25 + sin(t * 0.9) * 0.25, k = 1 - exp(-dt * 5), gx = eye.x + sin(this.angle) * r, gz = eye.z + cos(this.angle) * r;
            this.go(p.x + (gx - p.x) * k, p.z + (gz - p.z) * k, eye);
            if (hypot(gx - p.x, gz - p.z) > 1.1 && this.world) { this.side = -this.side; this.angle = atan2(p.x - eye.x, p.z - eye.z); }       // a wall in the way
            this.turn(to, 1 - exp(-dt * 8));
            const b = sin(this.beat * 2);
            quick = 16;
            set({ ...hopping(this.beat), lean: 0.12, look: sin(t * 2.1) * 0.25 });
            if (t < 2.9) set({ ax: -1.25 + b * 0.05, az: -0.1, aim: -1.62 + b * 0.05, fx: -0.7, fz: 0.75 + b * 0.1 });
            else if (t < 5.2) set({ ax: -2.35 + b * 0.08, az: -0.3, aim: -2.55 + b * 0.16, fx: -0.5, fz: 0.9 });
            else set({ ax: -0.5, az: -0.35, aim: -0.7, fx: -2.75 + b * 0.12, fz: 0.35 + sin(this.beat) * 0.2 });
            if (t > 7.4) this.start('kneel');
        } else if (act === 'kneel') {
            // on one knee: beats the stick on the ground, and his free hand tells you to get down
            this.turn(to, 1 - exp(-dt * 8));
            quick = 13;
            const beat = (t - 0.7) / 0.42, up = beat > 0 && beat < 4 ? abs(sin(beat * PI)) : 0;
            set({ h0: 0.12, k0: 1.5, h1: -1.45, k1: 1.42, lean: 0.38, nod: -0.32, ax: 0.05, aim: this.down(0.05, 0.38) - up * 0.42, fx: -1.25 + (t > 2.4 ? sin((t - 2.4) * 8) * 0.28 : 0), fz: 0.3 });
            if (t > 4.1) this.start('blow');
        } else if (act === 'blow') {
            // springs up, the stick high, and strikes low; it stops a hand short of the shins
            this.turn(to, 1 - exp(-dt * 14));
            const dx = p.x - eye.x, dz = p.z - eye.z, l = hypot(dx, dz) || 1;
            if (t < 0.4) { quick = 20; if (l > 1.75) this.go(p.x - dx / l * dt * 5, p.z - dz / l * dt * 5, eye); set({ h0: -0.9, k0: 1.0, h1: 0.3, k1: 0.9, lean: -0.05, ax: -2.4, az: -0.2, aim: -2.9, fx: -1.2, fz: 0.9, hop: 0.24 * sin(t / 0.4 * PI) }); }
            else { quick = 24; const shake = max(0, 1 - (t - 0.55) * 2.5) * sin(t * 46) * 0.03; set({ h0: 0.55, k0: 0.45, h1: -1.0, k1: 1.0, lean: 0.55, nod: -0.42, twist: 0.25, ax: -0.35, aim: this.down(-0.35, 0.55) - 0.16 + shake, fx: 0.5, fz: 0.9 }); }
            if (t > 1.7) this.start('home');
        } else if (act === 'home') {
            const dx = x0 - p.x, dz = z0 - p.z, l = hypot(dx, dz);
            this.beat += dt * 9;
            quick = 14;
            this.turn(atan2(dx, dz), 1 - exp(-dt * 7));
            const s = min(l, dt * 2.9), ex = (eye.x - p.x) / (away || 1), ez = (eye.z - p.z) / (away || 1);
            let u = dx / (l || 1), v = dz / (l || 1);
            if (away < 2 && l > 1 && u * ex + v * ez > 0) { const w = u * -ez + v * ex < 0 ? -1.6 : 1.6; u += -ez * w; v += ex * w; const n = hypot(u, v); u /= n; v /= n; }          // round the visitor, not through them
            if (l > 0.02) { const [a, b] = [p.x, p.z]; this.go(p.x + u * s, p.z + v * s, eye); if (hypot(p.x - a, p.z - b) < s * 0.25) this.stuck = (this.stuck || 0) + dt; }
            set({ ...running(this.beat), ax: -0.35, aim: -0.75, fx: sin(this.beat) * 0.6, fz: 0.2 });
            if (l < 0.03 || this.stuck > 0.8 || t > 9) { p.x = x0; p.z = z0; this.floor = y0; this.stuck = 0; this.start('settle'); }
        } else {
            this.turn(this.facing, 1 - exp(-dt * 6));
            quick = 7;
            if (t > 1.6) { group.rotation.y = this.facing; this.rest = REST; this.start('still'); }
        }
        const k = 1 - exp(-dt * quick);
        for (const n in pose) pose[n] += (want[n] - pose[n]) * k;
        this.bend();
    }

    // Where the stick must point for its end to touch the ground, with the arm at `ax` and the body leaning
    down(ax, lean) {
        const [, y, z] = HAND[0], a = ax, hand = this.hips.position.y + (1.37 - HIP) * cos(lean) + (y * cos(a + lean) - z * sin(a + lean));
        return -Math.acos(min(1, max(0.1, (hand - 0.03) / STICK_LONG)));
    }

    // Puts the pose on the figure; the lowest foot or knee stands on the ground
    bend() {
        const { group, pose: q, hips, top, head: h, legs, knees, arms: [a, f], stick } = this;
        legs[0].rotation.x = q.h0; knees[0].rotation.x = q.k0; legs[1].rotation.x = q.h1; knees[1].rotation.x = q.k1;
        const low = (h, k) => max(THIGH * cos(h) + SHIN * cos(h + k), THIGH * cos(h) + 0.1), foot = max(low(q.h0, q.k0), low(q.h1, q.k1));
        hips.position.y = min(HIP, foot + (HIP - THIGH - SHIN)) + q.hop;
        hips.rotation.z = q.tilt * 0.4;
        top.rotation.set(q.lean, q.twist, 0);
        h.rotation.set(q.nod - q.lean * 0.5, q.look - q.twist * 0.5, q.tilt);
        a.rotation.set(q.ax, 0, q.az); f.rotation.set(q.fx, 0, q.fz);
        stick.rotation.x = q.aim - q.ax - q.lean;
        group.position.y = this.floor;
        this.ground.material.opacity = max(0.25, 1 - q.hop * 2);
    }
}
