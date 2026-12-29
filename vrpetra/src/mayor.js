// The mayor of the model: an invented old man on a rush chair, dressed like any other in the square: flat cap, cardigan over
// a light blue shirt, grey trousers and a walking stick. He looks like nobody in particular.
// He takes his chair along on the tours. A board beside his place in the square says what he offers.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';

const WOOD = rgb('#6b4426'), RUSH = rgb('#c9a765'), KNIT = rgb('#5d6b58'), RIB = rgb('#4c5948'), SHIRT = rgb('#b9cbdc'), COLLAR = rgb('#cbd9e6'), TROUSER = rgb('#6a665f'), SHOE = rgb('#4a3020'), SOLE = rgb('#2a1f18'), CAP = rgb('#8a7c68'), SKIN = rgb('#d8a27e'), WHITE = [0.86, 0.84, 0.8], HAIR = [0.72, 0.71, 0.69], INK = [0.015, 0.013, 0.013];
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), STILL = new THREE.Matrix4();

export class Body extends Mesher {
    add(geometry, matrix, col) { super.add(geometry, matrix || STILL, col); }
    ball(x, y, z, rx, ry, rz, col, n = 14) { this.add(new THREE.SphereGeometry(1, n, Math.ceil(n * 0.7)).scale(rx, ry, rz).translate(x, y, z), null, col); }
    limb(a, b, r0, r1, col, n = 10) {
        const p = V(...a), q = V(...b), d = q.clone().sub(p), l = d.length();
        const m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1));
        this.add(new THREE.CylinderGeometry(r1, r0, l, n, 1), m, col);
        this.ball(...a, r0, r0, r0, col, n); this.ball(...b, r1, r1, r1, col, n);
    }
    block(x, y, z, w, h, d, col) { this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), null, col); }
}

function chair(b) {
    for (const x of [-0.21, 0.21]) {
        b.limb([x, 0, 0.2], [x, 0.47, 0.2], 0.019, 0.019, WOOD, 7);
        b.limb([x, 0, -0.2], [x * 0.96, 0.98, -0.29], 0.02, 0.017, WOOD, 7);
        for (const y of [0.17, 0.3]) b.limb([x, y, 0.2], [x, y, -0.215], 0.012, 0.012, WOOD, 6);
    }
    for (const y of [0.2, 0.33]) b.limb([-0.21, y, 0.2], [0.21, y, 0.2], 0.012, 0.012, WOOD, 6);
    b.block(0, 0.455, -0.005, 0.45, 0.04, 0.44, RUSH);
    for (const y of [0.64, 0.78, 0.92]) b.add(new THREE.BoxGeometry(0.4, 0.06, 0.016).rotateX(-0.18).translate(0, y, -0.215 - (y - 0.47) * 0.15), null, WOOD);
}

function body(b) {
    for (const s of [-1, 1]) {
        b.limb([s * 0.09, 0.545, -0.06], [s * 0.125, 0.55, 0.36], 0.088, 0.068, TROUSER);
        b.limb([s * 0.125, 0.55, 0.36], [s * 0.135, 0.12, 0.4], 0.066, 0.046, TROUSER);
        b.ball(s * 0.14, 0.05, 0.46, 0.05, 0.047, 0.13, SHOE); b.ball(s * 0.138, 0.08, 0.4, 0.046, 0.05, 0.055, SHOE); b.add(new THREE.CylinderGeometry(1, 1, 0.022, 16).scale(0.05, 1, 0.133).translate(s * 0.14, 0.012, 0.455), null, SOLE);
    }
    // trunk: the shirt with its buttons, the cardigan hanging open over it, a belt
    b.add(new THREE.CylinderGeometry(0.185, 0.168, 0.5, 18, 1).scale(1, 1, 0.68).rotateX(-0.06).translate(0, 0.83, -0.1), null, KNIT);
    b.ball(0, 1.08, -0.115, 0.185, 0.07, 0.125, KNIT, 18);
    b.ball(0, 0.8, -0.03, 0.128, 0.27, 0.118, SHIRT, 20);
    b.ball(0, 1.03, -0.055, 0.082, 0.115, 0.096, SHIRT, 20);
    b.add(new THREE.CylinderGeometry(0.15, 0.155, 0.04, 18, 1).scale(1, 1, 0.8).translate(0, 0.61, -0.045), null, SHOE);
    b.block(0, 0.61, 0.081, 0.04, 0.034, 0.008, rgb('#9a958a'));
    for (const y of [0.7, 0.78, 0.86, 0.94]) b.ball(0, y, -0.03 + 0.118 * Math.sqrt(1 - ((y - 0.8) / 0.27) ** 2) + 0.002, 0.007, 0.007, 0.004, WHITE, 6);
    for (const s of [-1, 1]) {                                    // knitted edges, from the neck down to the lap
        const edge = [[0.066, 1.125, -0.035], [0.074, 1.06, 0.018], [0.09, 0.97, 0.036], [0.112, 0.85, 0.046], [0.122, 0.72, 0.046], [0.126, 0.6, 0.035]];
        for (let i = 0; i + 1 < edge.length; i++) b.limb([s * edge[i][0], edge[i][1], edge[i][2]], [s * edge[i + 1][0], edge[i + 1][1], edge[i + 1][2]], 0.018, 0.018, RIB, 8);
    }
    b.limb([0, 1.08, -0.1], [0, 1.18, -0.085], 0.058, 0.052, SKIN);
    b.add(new THREE.CylinderGeometry(0.063, 0.074, 0.045, 14).translate(0, 1.112, -0.093), null, COLLAR);
    for (const s of [-1, 1]) {                                    // the points of an open collar
        const p = [[s * 0.006, 1.118, 0.044], [s * 0.066, 1.14, -0.02], [s * 0.058, 1.062, 0.05]], t = [0, 0];
        b.tri(...p, t, t, t, COLLAR); b.tri(p[0], p[2], p[1], t, t, t, COLLAR);
    }
    // the right hand holds a walking stick
    b.limb([-0.2, 1.04, -0.11], [-0.27, 0.79, 0.02], 0.062, 0.05, KNIT); b.limb([-0.27, 0.79, 0.02], [-0.25, 0.86, 0.27], 0.05, 0.037, KNIT);
    b.limb([-0.25, 0.862, 0.275], [-0.249, 0.867, 0.3], 0.036, 0.034, SHIRT); b.ball(-0.25, 0.875, 0.34, 0.036, 0.045, 0.045, SKIN);
    const cane = rgb('#7a4a26');
    b.limb([-0.25, 0.01, 0.36], [-0.25, 0.9, 0.345], 0.01, 0.012, cane, 8);
    b.add(new THREE.TorusGeometry(0.045, 0.012, 8, 14, Math.PI).rotateY(Math.PI / 2).translate(-0.25, 0.9, 0.3), null, cane);
}

// Around the top of the neck, looking along z
function head(b) {
    b.ball(0, 0.115, 0, 0.083, 0.118, 0.098, SKIN, 20); b.ball(0, 0.05, 0.03, 0.062, 0.055, 0.066, SKIN, 16);
    b.ball(0, 0.105, 0.102, 0.016, 0.026, 0.02, SKIN.map((v, i) => v * [1, 0.88, 0.85][i]), 10);
    for (const s of [-1, 1]) {
        b.ball(s * 0.084, 0.11, -0.005, 0.013, 0.03, 0.02, SKIN, 8);
        b.ball(s * 0.045, 0.082, 0.07, 0.02, 0.018, 0.02, SKIN.map((v, i) => v * [1.03, 0.8, 0.78][i]), 10);
        b.ball(s * 0.031, 0.132, 0.083, 0.0125, 0.008, 0.008, WHITE, 8); b.ball(s * 0.031, 0.132, 0.089, 0.0055, 0.006, 0.004, INK, 6);
        b.add(new THREE.SphereGeometry(1, 8, 5).scale(0.021, 0.0065, 0.009).rotateZ(-s * 0.15).translate(s * 0.032, 0.154, 0.088), null, HAIR);
        // moustache: each side in two pieces that hang down a little
        b.add(new THREE.SphereGeometry(1, 10, 6).scale(0.032, 0.012, 0.015).rotateZ(-s * 0.25).translate(s * 0.026, 0.07, 0.096), null, HAIR);
        b.add(new THREE.SphereGeometry(1, 8, 5).scale(0.014, 0.008, 0.01).rotateZ(-s * 0.7).translate(s * 0.05, 0.06, 0.088), null, HAIR);
        b.ball(s * 0.07, 0.115, -0.025, 0.022, 0.055, 0.05, HAIR, 10);
    }
    b.ball(0, 0.105, -0.045, 0.079, 0.085, 0.065, HAIR, 16);
    b.ball(0, 0.043, 0.09, 0.018, 0.005, 0.008, rgb('#8c4a40'), 8);
    // flat cap: full at the back, drawn down over a short peak
    b.add(new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(0.106, 0.062, 0.122).rotateX(0.12).translate(0, 0.19, -0.004), null, CAP);
    b.add(new THREE.CylinderGeometry(0.091, 0.089, 0.03, 22).scale(1, 1, 1.13).rotateX(0.06).translate(0, 0.178, -0.004), null, CAP.map(v => v * 0.8));
    b.add(new THREE.SphereGeometry(1, 18, 8).scale(0.078, 0.009, 0.06).rotateX(0.28).translate(0, 0.178, 0.108), null, CAP.map(v => v * 0.85));
}

// The left arm around the shoulder: it hangs to the knee, and tells the story with him
function arm(b) {
    b.limb([0, 0, 0], [0.06, -0.25, 0.09], 0.062, 0.05, KNIT); b.limb([0.06, -0.25, 0.09], [-0.04, -0.33, 0.33], 0.05, 0.038, KNIT);
    b.limb([-0.04, -0.33, 0.335], [-0.045, -0.332, 0.36], 0.036, 0.034, SHIRT); b.ball(-0.05, -0.335, 0.4, 0.036, 0.022, 0.052, SKIN);
}

// What the board says: the guided tours and their names, in the language of the visitor
function write(c, { words, tours }, lang) {
    const g = c.getContext('2d'), font = (size, bold) => { g.font = `${bold ? 600 : 400} ${size}px Georgia, serif`; };
    g.fillStyle = '#25382f'; g.fillRect(0, 0, 840, 1120); g.strokeStyle = '#7b5230'; g.lineWidth = 52; g.strokeRect(0, 0, 840, 1120);
    g.textAlign = 'center'; g.fillStyle = '#e4b95a'; font(92, true); g.fillText(words.tours[lang], 420, 176, 720);
    g.textAlign = 'left';
    tours.forEach((tour, i) => {
        const y = 300 + i * 164, lines = [''];
        g.fillStyle = '#e4b95a'; font(84, true); g.fillText(i + 1, 74, y + 28);
        g.fillStyle = '#f7efdc'; font(53);
        for (const w of tour.title[lang].split(' ')) { const s = `${lines.at(-1)} ${w}`.trim(); if (g.measureText(s).width > 620) lines.push(w); else lines[lines.length - 1] = s; }
        lines.forEach((l, k) => g.fillText(l, 158, y + 18 + (k - (lines.length - 1) / 2) * 62, 640));
    });
}

function board(data) {
    const c = document.createElement('canvas'); c.width = 840; c.height = 1120;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const sign = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshLambertMaterial({ map: t }));
    face.position.set(0, 0.72, 0.012);
    const b = new Body();
    b.block(0, 0.72, -0.004, 0.62, 0.82, 0.024, WOOD);
    const legs = new Body();
    for (const s of [-1, 1]) legs.limb([s * 0.27, 0, 0.09], [s * 0.2, 1.2, -0.1], 0.014, 0.012, WOOD, 6);
    legs.limb([0, 0, -0.46], [0, 1.15, -0.11], 0.014, 0.012, WOOD, 6);
    const tilted = new THREE.Group(); tilted.rotation.x = -0.16; tilted.position.z = 0.13;
    tilted.add(b.mesh(paint), face);
    sign.add(tilted, legs.mesh(paint));
    sign.traverse(o => { o.castShadow = true; });
    sign.userData.write = lang => { write(c, data, lang); t.needsUpdate = true; };
    return sign;
}

const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
export const piece = make => { const b = new Body(); make(b); const m = b.mesh(paint); m.matrixAutoUpdate = true; return m; };

export class Mayor {
    constructor(data) {
        this.group = new THREE.Group();
        this.head = piece(head); this.head.position.set(0, 1.165, -0.085);
        this.arm = piece(arm); this.arm.position.set(0.2, 1.04, -0.11);
        this.group.add(piece(b => { chair(b); body(b); }), this.head, this.arm);
        this.sign = board(data);
        this.time = 0;
        this.lift = 0;
    }

    // Sits him down at x, z, looking at the point `to`
    sit(x, y, z, to) {
        this.group.position.set(x, y, z);
        this.group.rotation.y = this.facing = Math.atan2(to[0] - x, to[1] - z);
        this.group.updateMatrixWorld();
    }

    // Follows the visitor with his head; while he talks, he nods and his hand moves
    update(dt, eye, talking) {
        const p = this.group.position, far = Math.hypot(eye.x - p.x, eye.z - p.z);
        this.group.visible = far < 90;
        if (far > 30) return;
        this.time += dt;
        const t = this.time, k = 1 - Math.exp(-dt * 4);
        let a = Math.atan2(eye.x - p.x, eye.z - p.z) - this.facing;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        a = Math.abs(a) < 2 && far < 12 ? Math.max(-1, Math.min(1, a)) : 0;
        const up = Math.max(-0.35, Math.min(0.3, Math.atan2(eye.y - p.y - 1.28, Math.max(far, 0.5)) * 0.7)) * (a ? 1 : 0);
        this.lift += ((talking ? 1 : 0) - this.lift) * k;
        const h = this.head.rotation, nod = this.lift * (Math.sin(t * 5.1) * 0.035 + Math.sin(t * 1.7) * 0.03);
        h.y += (a - h.y) * k;
        h.x += (nod - up - h.x) * Math.min(1, k * 2);
        h.z = this.lift * Math.sin(t * 1.3) * 0.05;
        this.arm.rotation.set(-this.lift * (0.45 + Math.sin(t * 2.3) * 0.2 + Math.sin(t * 3.9) * 0.08), this.lift * Math.sin(t * 1.9) * 0.18, this.lift * 0.12);
    }
}
