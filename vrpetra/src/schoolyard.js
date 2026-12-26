// Walls, fences and gates around the grounds of both schools. Their lines and heights (2.1 to 2.2 m) come from the laser
// survey of 2024 and the aerial photo. The photo of the Catastro shows what they are made of by the corner of the primary
// school: a low rendered wall with a mesh fence on top, and green gates between rendered pillars. The rest of the primary
// school repeats that; at the infant school the kind of fence is a guess.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { gardenWall } from './props.js';

const CREAM = rgb('#ecdcc2', 1.5), GREEN = [0.035, 0.075, 0.055], STEEL = rgb('#a9aeb0');

export function buildSchoolyards(world, materials) {
    const group = new THREE.Group(), kind = k => world.data.buildings.some(b => b.k === k);
    const W = new Mesher(), M = new Mesher(), N = new Mesher();
    const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { l, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, turn: Math.atan2(a[1] - b[1], b[0] - a[0]) }; };

    // Wall of `h` metres along a line of points, with a mesh fence of `up` metres on it, posts every 2.5 m
    const fence = (pts, h = 1.0, up = 1.15) => {
        for (let i = 0; i + 1 < pts.length; i++) {
            const a = pts[i], b = pts[i + 1], { l, ux, uz, turn } = dir(a, b), n = Math.max(1, Math.round(l / 2.5));
            gardenWall(world, W, a, b, h, 0.22, CREAM);
            world.addLine(...a, ...b);
            if (!up) continue;
            for (let k = 0; k <= n; k++) {
                const p = [a[0] + ux * l * k / n, a[1] + uz * l * k / n], y = world.height(...p) + h;
                M.prism(p[0], y - 0.1, p[1], 0.024, 0.024, up + 0.12, 6, 1, STEEL);
                if (k === n) break;
                const q = [a[0] + ux * l * (k + 1) / n, a[1] + uz * l * (k + 1) / n], z = world.height(...q) + h, s = l * k / n, t = l * (k + 1) / n;
                N.quad([p[0], y, p[1]], [q[0], z, q[1]], [q[0], z + up, q[1]], [p[0], y + up, p[1]], [s, 0], [t, 0], [t, up], [s, up], STEEL);
                M.add(new THREE.BoxGeometry(Math.hypot(t - s, z - y), 0.03, 0.03).rotateZ(Math.atan2(z - y, t - s)).rotateY(turn).translate((p[0] + q[0]) / 2, (y + z) / 2 + up, (p[1] + q[1]) / 2), new THREE.Matrix4(), STEEL);
            }
        }
    };
    const pillar = (p, h, w, turn) => {
        const y = world.height(...p);
        W.box(p[0], y - 0.6, p[1], w, h + 0.6, w, 3, CREAM, turn);
        W.box(p[0], y + h, p[1], w + 0.1, 0.07, w + 0.1, 3, CREAM.map(v => v * 0.9), turn);
        world.addCircle(p[0], p[1], w / 2);
    };
    // Gate of upright bars from a to b in `leaves` parts, swung into the yard by `angle`
    const gate = (a, b, h, leaves = 2, angle = 0) => {
        const { l, ux, uz, turn } = dir(a, b);
        pillar(a, h + 0.15, 0.36, turn); pillar(b, h + 0.15, 0.36, turn);
        const w = (l - 0.4) / leaves;
        for (let i = 0; i < leaves; i++) {
            const right = i >= leaves / 2, s = right ? 0.2 + w * (i + 1) : 0.2 + w * i, x = a[0] + ux * s, z = a[1] + uz * s, y = world.height(x, z) + 0.06;
            const m = new THREE.Matrix4().makeRotationY(turn + (right ? Math.PI - angle : angle)).setPosition(x, y, z), box = (u, v, c, d) => M.add(new THREE.BoxGeometry(c, d, 0.035).translate(u, v, 0), m, GREEN);
            for (const v of [0.05, h * 0.5, h - 0.05]) box(w / 2, v, w, 0.05);
            for (let k = 0; k <= Math.round(w / 0.12); k++) box(k * w / Math.round(w / 0.12), h / 2, k % Math.round(w / 0.12) ? 0.02 : 0.05, h);
            if (angle) { const e = new THREE.Vector3(w, 0, 0).applyMatrix4(m); world.addLine(x, z, e.x, e.z); }
        }
        if (!angle) world.addLine(...a, ...b);
    };

    if (kind('school')) {
        const NW = [331.1, 84.0], NE = [367.9, 73.9], SE = [397.6, 165.2], { l, ux, uz } = dir(NE, SE), at = s => [NE[0] + ux * s, NE[1] + uz * s];
        fence([[342.2, 119.4], NW, NE, at(l - 7.4)]);
        gate(at(l - 7.2), at(l - 6.0), 2.0, 1);
        gate(at(l - 5.0), at(l - 1.9), 2.0, 2, 1.45);          // open, so that one can walk into the yard
        fence([at(l - 6.0), at(l - 5.0)], 2.1, 0);
        fence([at(l - 1.9), SE]);
        gate([342.4, 119.6], [346.0, 121.0], 2.0, 2);          // on the west side, and the crooked corner after it
        fence([[346.0, 121.0], [345.4, 129.4], [349.2, 141.2]]);
    }
    if (kind('infants')) {
        fence([[460.5, 185.6], [462.0, 201], [463.7, 224], [466.2, 247], [468.0, 262], [469.9, 280]], 1.9, 0);
        gate([453.0, 192.9], [460.2, 185.9], 1.6, 4);
        fence([[424.3, 212.6], [420.4, 200.2], [418.7, 194.8]], 0.6, 0.6);
        // the small yards along the street are closed as high as the rooms between them
        for (const [a, b] of [[[428.7, 227.4], [431.6, 235.5]], [[434.1, 243.6], [436.6, 250.6]]]) fence([a, b], 3.3, 0);
        fence([[438.9, 258.2], [442.4, 269.4]], 1.0, 1.1);
        gate([442.5, 269.7], [443.6, 272.9], 2.0, 2);
        fence([[443.7, 273.1], [450.0, 292.8]], 0.6, 1.4);
    }

    group.add(W.mesh(materials.plaster), M.mesh(materials.plain), N.mesh(new THREE.MeshLambertMaterial({ map: wires(), vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }), false));
    return group;
}

// Woven wire, 25 cm of it
export function wires() {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 128;
    g.strokeStyle = '#fff'; g.lineWidth = 3.2;
    for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 128, 128); g.moveTo(i * 32 + 128, 0); g.lineTo(i * 32, 128); g.stroke(); }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}
