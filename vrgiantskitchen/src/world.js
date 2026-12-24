// The breakfast table: every piece of giant food, its collision, and what floats or wobbles.
// The table is 240 x 140 units, about 1.2 m x 0.7 m of real kitchen. y = 0 is the table top.
import * as THREE from 'three';
import { Builder, ball, cyl, lathe, capsule, torus, rbox, extrude, tube, place, worldUV } from './kit.js';
import { MAT, paint, range } from './textures.js';
import { Solids, Round, Slab } from './physics.js';

export const TABLE = { hx: 120, hz: 70 };
export const START = { x: -104, y: 0.3, z: 50 };
export const HOME = { x: 110, z: 14, doorX: 103 };
export const PLATE = { x: -64, z: -8 };
export const BOWL = { x: 0, z: 18, milk: 12.3 };
export const MUG = { x: 8, z: -44, cocoa: 18.4 };
export const PEA_LANE = { x: 34, z0: -49 };
const CUPCAKE = { x: 66, z: 38 };
const JELLY = { x: 51.8, z: 44.2 };
const CHEESE = { x: 62, z: -36, top: 11.5 };
const SPOON_ANGLE = Math.atan2(47, -36);

// Golden crumbs: [x, y of the surface below, z, hint].
export const CRUMBS = [
    [-93, 0, 43],
    [-63.7, 12.9, -7.4],
    [-47, 1.3, -18],
    [-62, 2.4, 89],
    [BOWL.x, 14.3, BOWL.z],
    [BOWL.x + 14, 14, BOWL.z - 18.6],
    [MUG.x + 6.2 * Math.cos(0.9), 19.5, MUG.z + 6.2 * Math.sin(0.9)],
    [MUG.x, 36.5, MUG.z],
    [CHEESE.x, 2.5, CHEESE.z],
    [CHEESE.x - 8, CHEESE.top, CHEESE.z],
    [CUPCAKE.x, 18, CUPCAKE.z],
    [PEA_LANE.x, 0, 10],
];

// Straight lines through a list of [r, y] points.
const profile = pts => r => {
    for (let i = 1; i < pts.length; i++) {
        if (r <= pts[i][0]) {
            const [r0, y0] = pts[i - 1], [r1, y1] = pts[i];
            return y0 + (y1 - y0) * (r1 > r0 ? (r - r0) / (r1 - r0) : 1);
        }
    }
    return pts[pts.length - 1][1];
};

export class World {
    constructor() {
        this.group = new THREE.Group();
        this.solids = new Solids();
        this.floaters = [];
        this.time = 0;
        this.b = new Builder();
        this.table();
        this.start();
        this.plate();
        this.breadstick();
        this.bowl();
        this.mug();
        this.board();
        this.cupcake();
        this.extras();
        this.home();
        this.litter();
        this.group.add(this.b.build());
        this.b = null;
    }

    // ---------------------------------------------------------------- helpers

    slab(x, z, hx, hz, top, opts) { return this.solids.add(new Slab(x, z, hx, hz, top, top, opts)); }
    round(x, z, R, top, bot, opts) { return this.solids.add(new Round(x, z, R, top, bot, opts)); }

    // A ball-shaped solid; you can stand on top but slide off the sides.
    dome(x, y, z, R, squash = 1) {
        const h = r => Math.sqrt(Math.max(0, R * R - r * r)) * squash;
        return this.round(x, z, R, r => y + h(r), r => Math.max(0, y - h(r)), { dome: true });
    }

    // Flat bar from a to b (points on its top surface).
    ramp(mat, a, b, width, thick, visible = true) {
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
        const L = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx);
        const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2;
        this.solids.add(new Slab(x, z, L / 2, width / 2, a[1], b[1], { yaw, thick }));
        if (visible) {
            this.b.add(mat, rbox(Math.hypot(L, dy), thick, width, thick * 0.45), x, y - thick / 2, z, { ry: yaw, rz: Math.atan2(dy, L) });
        }
        return yaw;
    }

    strawberry(x, y, z, R, opts = {}) {
        const pts = [[0, -1.25], [0.35, -1.1], [0.75, -0.45], [0.97, 0.2], [0.85, 0.65], [0.45, 0.85], [0, 0.88]];
        this.b.add('berry', lathe(pts, 28), x, y, z, { s: R, ...opts });
        const leaves = new THREE.Group();
        leaves.position.set(x, y, z);
        leaves.rotation.set(opts.rx || 0, opts.ry || 0, opts.rz || 0, 'YXZ');
        leaves.updateMatrix();
        for (let i = 0; i < 6; i++) {
            const a = i / 6 * Math.PI * 2;
            const g = place(ball(0.42 * R, 10, 6), Math.cos(a) * 0.42 * R, 0.9 * R, Math.sin(a) * 0.42 * R, { ry: -a, rz: -0.25, sy: 0.16, sz: 0.45 });
            this.b.add('leaf', g.applyMatrix4(leaves.matrix));
        }
    }

    // ---------------------------------------------------------------- set pieces

    table() {
        const { hx, hz } = TABLE;
        this.b.add('wood', rbox(hx * 2, 5, hz * 2, 1.2), 0, -2.5, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.b.add('wood', cyl(6, 4.5, 146, 20), sx * (hx - 12), -77, sz * (hz - 12));
        for (const sz of [-1, 1]) this.b.add('wood', rbox(hx * 2 - 24, 14, 3), 0, -11, sz * (hz - 10));
        this.slab(0, 0, hx, hz, 0, { thick: 5 });
    }

    start() {
        this.b.add('gingham', rbox(28, 0.3, 28, 0.12), -104, 0.15, 50, { ry: 0.12 });
        this.b.add('gingham', rbox(20, 0.3, 9, 0.12), -108, 0.45, 57, { ry: 0.3 });
        this.slab(-104, 50, 14, 14, 0.3, { yaw: 0.12 });
        // Milk jug and jam jar tower behind the start.
        this.b.add('china', lathe([[0, 0], [10, 0], [12, 3], [13, 12], [11, 24], [8.5, 31], [9.5, 38], [8.8, 38], [7.8, 31], [0, 28]]), -102, 0, -46);
        this.b.add('china', torus(8, 1.4, 12, 28, Math.PI), -114, 18, -46, { rz: Math.PI / 2 });
        for (const y of [9, 11]) this.b.add('chinaBlue', torus(12.7, 0.5, 8, 48), -102, y, -46, { rx: Math.PI / 2 });
        this.round(-102, -46, 13, 38);
        this.b.add('jelly', cyl(7.6, 7.6, 14, 40), -78, 7.4, -54);
        this.b.add('ginghamBlue', cyl(8.6, 9, 3, 40), -78, 16, -54);
        this.b.add('china', rbox(7, 5, 0.3), -78, 7.5, -46.3);
        this.round(-78, -54, 9, 17.5);
    }

    plate() {
        const { x, z } = PLATE;
        const top = [[0, 0.9], [17, 0.9], [20, 1.25], [27, 2.6]];
        const bot = [[0, 0], [15, 0], [17, 0.35], [27, 2.15]];
        this.b.add('china', lathe([...bot, [27.15, 2.4], ...[...top].reverse()], 80), x, 0, z);
        this.b.add('chinaBlue', lathe([[25.2, 2.29], [26.4, 2.52]], 80), x, 0, z);
        this.b.add('chinaBlue', lathe([[20.6, 1.4], [21, 1.48]], 80), x, 0, z);
        this.round(x, z, 27, profile(top), profile(bot));

        // Pancake tower: every ledge is one jump high.
        const P = 2.6;
        [[13.5, 0, 0], [12, 0.7, -0.5], [10.5, -0.6, 0.3], [9, 0.3, 0.6]].forEach(([R, ox, oz], i) => {
            const y = 0.9 + i * P;
            this.b.add('batter', lathe([[R - 0.9, 0.06], [R - 0.15, 0.45], [R, 1.3], [R - 0.15, 2.15], [R - 0.7, 2.5]], 64), x + ox, y, z + oz);
            this.b.add('pancake', lathe([[R - 0.7, 2.5], [R - 1.6, P], [0, P]], 64), x + ox, y, z + oz);
            this.round(x + ox, z + oz, R, y + P, y);
        });
        const yt = 0.9 + 4 * P;
        this.syrup = { x: x + 0.3, z: z + 0.6, r: 6.8, y: yt };
        this.b.add('syrup', lathe([[7, 0], [6.8, 0.16], [6, 0.24], [0, 0.24]], 48), this.syrup.x, yt, this.syrup.z);
        [[0.4, 7.4], [1.5, 4.6], [2.7, 8.6], [3.9, 5.4], [5.2, 7]].forEach(([a, len]) => {
            const c = Math.cos(a), s = Math.sin(a), X = this.syrup.x, Z = this.syrup.z;
            this.b.add('syrup', tube([[X + c * 5, yt + 0.1, Z + s * 5], [X + c * 8.4, yt + 0.12, Z + s * 8.4], [X + c * 9.35, yt - 0.9, Z + s * 9.35], [X + c * 9.5, yt - 2.3, Z + s * 9.5]], 0.6, 24, 8));
            if (len > 7) this.b.add('syrup', ball(0.85, 12, 10), X + c * 9.6, yt - 2.4, Z + s * 9.6);
        });
        this.b.add('butter', rbox(4.6, 1.6, 4.6, 0.5), x + 0.3, yt + 0.8, z + 0.6, { ry: 0.5 });
        this.slab(x + 0.3, z + 0.6, 2.3, 2.3, yt + 1.6, { yaw: 0.5, thick: 1.6 });

        this.strawberry(x + 20.5, 3.6, z - 5, 2.9, { rz: 1.4, ry: 0.6 });
        this.dome(x + 20.5, 3.6, z - 5, 2.7);
        for (const [a, r] of [[0.35, 20], [0.52, 18.2], [0.6, 21.5], [2.4, 20.5], [2.55, 17.6], [4.1, 20], [4.25, 18]]) {
            const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
            this.b.add('blueberry', ball(1.5), bx, 2.75, bz);
            this.b.add('blueberry', torus(0.45, 0.16, 6, 10), bx, 4.2, bz, { rx: Math.PI / 2 });
            this.dome(bx, 2.75, bz, 1.5);
        }

        // Fork leaning on the rim: the way up.
        const A = [-82, 0.5, 41], B = [-70.5, 3.7, 16.5], C = [-68, 1.9, 9.5];
        const yaw = this.ramp('metal', A, B, 3.2, 0.5);
        this.ramp('metal', B, C, 4.6, 0.4, false);
        this.b.add('metal', cyl(2.2, 2.2, 0.5, 24), A[0], 0.25, A[2]);
        this.b.add('metal', rbox(3.2, 0.5, 5.2, 0.2), B[0] + 0.2, B[1] - 0.22, B[2] - 0.5, { ry: yaw });
        for (let i = -1.5; i <= 1.5; i++) {
            const ox = Math.sin(yaw) * i * 1.35, oz = Math.cos(yaw) * i * 1.35;
            this.b.add('metal', tube([[B[0] + ox, B[1] - 0.25, B[2] + oz], [B[0] + ox + 1.2, B[1] - 0.6, B[2] + oz - 3.3], [C[0] + ox, C[1] - 0.25, C[2] + oz]], 0.4, 16, 8));
        }
    }

    // Sticks out over the edge of the table, with the kitchen floor far below.
    breadstick() {
        const x = -62, z = 76, len = 32;
        this.b.add('crust', capsule(1.4, len - 2.8, 16), x, 1.05, z, { rx: Math.PI / 2 });
        for (let i = 0; i < 7; i++) this.b.add('bread', ball(0.8, 10, 6), x, 2.32, z - 12 + i * 4, { ry: 0.6, sx: 1.3, sy: 0.16, sz: 0.5 });
        this.slab(x, z, 1.3, len / 2, 2.4, { thick: 2.4 });
    }

    bowl() {
        const { x, z, milk } = BOWL;
        const outer = [[0, 0], [10, 0], [10.4, 1], [16, 2.6], [21, 7], [24, 13], [24.4, 14]];
        this.b.add('bowl', lathe([...outer, [23.9, 14.3], [23, 14.3], [22.4, 14], [21.6, 11.4], [16, 6], [0, 5]], 96), x, 0, z);
        this.b.add('china', lathe([[21.9, 8.6], [22.75, 10.4]], 96), x, 0, z);
        this.round(x, z, 24.4, r => (r < 22.4 ? 11 : 14.1), profile(outer));

        this.milk = new THREE.Mesh(new THREE.CircleGeometry(22.1, 64).rotateX(-Math.PI / 2), MAT.milk);
        this.milk.position.set(x, milk, z);
        this.milk.receiveShadow = true;
        this.group.add(this.milk);

        // Spoon: a long climb from the table to the rim.
        const c = Math.cos(SPOON_ANGLE), s = Math.sin(SPOON_ANGLE);
        const top = [x + c * 23, 14.7, z + s * 23];
        const yaw = this.ramp('metal', [-36, 0.5, 65], top, 3.2, 0.5);
        this.b.add('metal', cyl(2.4, 2.4, 0.5, 24), -36, 0.25, 65);
        this.ramp('metal', top, [x + c * 20.5, 13.6, z + s * 20.5], 3, 0.4);
        this.b.add('metal', ball(5, 28, 14), x + c * 17.5, 11.9, z + s * 17.5, { ry: yaw, rz: -0.42, sy: 0.18, sz: 0.72 });

        // Cereal rings float in the milk; a strawberry island waits in the middle.
        for (let i = 0; i < 8; i++) this.floater(this.ring(), BOWL, 17.2, SPOON_ANGLE + Math.PI / 8 + i * Math.PI / 4, 3.1, milk + 0.85);
        for (let i = 0; i < 4; i++) this.floater(this.ring(), BOWL, 8.4, SPOON_ANGLE + Math.PI / 4 + i * Math.PI / 2, 3.1, milk + 0.85);
        this.strawberry(x, 11.6, z, 3.4, { rx: Math.PI, ry: 0.4 });
        this.round(x, z, 3.3, r => 14.3 - r * r * 0.05, () => 8);
    }

    ring() {
        const m = new THREE.Mesh(torus(2.1, 1.05, 14, 28).rotateX(Math.PI / 2).scale(1, 0.85, 1), MAT.cereal);
        m.position.y = -0.85;
        return m;
    }

    // Something that bobs on milk or cocoa and carries whoever stands on it.
    floater(mesh, around, r, angle, R, top) {
        const g = new THREE.Group();
        g.add(mesh);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.rotation.y = range(0, 6);
        this.group.add(g);
        const x = around.x + Math.cos(angle) * r, z = around.z + Math.sin(angle) * r;
        const s = this.round(x, z, R, 0, -1.6, { moving: true, unsafe: true, dx: 0, dz: 0 });
        s.y = top;
        this.floaters.push({ g, s, x, z, top, phase: range(0, 6), sink: 0 });
    }

    mug() {
        const { x, z, cocoa } = MUG;
        this.b.add('mug', lathe([[0, 0], [9, 0], [9.8, 0.8], [10, 2], [10, 19.5], [9.7, 20], [9.4, 20], [9.1, 19.6], [9.1, 3], [0, 3]], 72), x, 0, z);
        this.b.add('china', lathe([[10.04, 4], [10.04, 5]], 72), x, 0, z);
        this.b.add('china', lathe([[10.04, 15], [10.04, 16]], 72), x, 0, z);
        this.b.add('mug', torus(5, 1.2, 14, 32, Math.PI), x + 9.6, 10.5, z, { rz: -Math.PI / 2 });
        this.round(x, z, 10, r => (r < 9.1 ? 17 : 20));
        this.slab(x + 12.5, z, 2.8, 1.2, 16.5, { thick: 12 });
        const top = new THREE.Mesh(new THREE.CircleGeometry(9.15, 48).rotateX(-Math.PI / 2), MAT.cocoa);
        top.position.set(x, cocoa, z);
        top.receiveShadow = true;
        this.group.add(top);
        const marsh = () => {
            const m = new THREE.Mesh(rbox(4.4, 2.6, 4.4, 1.2), MAT.marsh);
            m.position.y = -1.3;
            return m;
        };
        this.floater(marsh(), MUG, 0, 0, 2.3, cocoa + 1.1);
        for (let i = 0; i < 5; i++) this.floater(marsh(), MUG, 6.2, 0.9 + i * Math.PI * 0.4, 2.3, cocoa + 1.1);

        // Sugar cubes stacked into a winding stair.
        for (let i = 0; i < 6; i++) {
            const a = (100 + i * 15.6) * Math.PI / 180;
            const sx = x + Math.cos(a) * 11.7, sz = z + Math.sin(a) * 11.7;
            for (let k = 0; k <= i; k++) this.b.add('sugar', rbox(3.15, 3, 3.15, 0.18), sx, k * 3 + 1.5, sz, { ry: -a + (k === i ? 0 : range(-0.07, 0.07)) });
            this.slab(sx, sz, 1.6, 1.6, (i + 1) * 3, { yaw: -a });
        }
        for (const [cx, cz, r] of [[-3, -24, 0.4], [2, -27, 1.1]]) {
            this.b.add('sugar', rbox(3.1, 3, 3.1, 0.18), cx, 1.5, cz, { ry: r });
            this.slab(cx, cz, 1.55, 1.55, 3, { yaw: r });
        }
    }

    board() {
        const B = 2.5, bx = 75, bz = -37;
        this.b.add('board', rbox(64, B, 42, 0.8), bx, B / 2, bz);
        this.b.add('board', rbox(10, B, 10, 0.8), bx + 36, B / 2, bz);
        this.slab(bx, bz, 32, 21, B);
        this.slab(bx + 36, bz, 5, 5, B);
        this.b.add('cracker', rbox(6, 0.6, 9.6, 0.2), 84, 1.32, -12.4, { rx: 0.26 });
        this.solids.add(new Slab(84, -12.4, 4.7, 3, 0.4, 2.7, { yaw: Math.PI / 2 }));

        // Cheese with a tunnel to walk through and holes to look through.
        const { x, z, top } = CHEESE, H = top - B;
        const s = new THREE.Shape();
        s.moveTo(-12, 0); s.lineTo(-2.2, 0); s.lineTo(-2.2, 2.4); s.absarc(0, 2.4, 2.2, Math.PI, 0, true);
        s.lineTo(2.2, 0); s.lineTo(12, 0); s.lineTo(12, H); s.lineTo(-12, H); s.closePath();
        for (const [hx, hy, r] of [[-7.5, 5.6, 1.7], [-5, 2.2, 1], [6, 3, 1.5], [8.6, 6.4, 1.1], [4.2, 6.8, 0.8], [-10.2, 2.6, 0.8]]) {
            const h = new THREE.Path();
            h.absarc(hx, hy, r, 0, Math.PI * 2, true);
            s.holes.push(h);
        }
        this.b.add('cheese', extrude(s, 14), x, B, z);
        this.b.add('tomato', rbox(0.6, H, 14.1, 0.1), x - 12.1, B + H / 2, z);
        this.slab(x - 7.1, z, 4.9, 7, top);
        this.slab(x + 7.1, z, 4.9, 7, top);
        this.slab(x, z, 2.3, 7, top, { thick: H - 4.6 });

        // Bread slices make the stairs up the cheese.
        const slice = (w, d) => {
            const p = new THREE.Shape();
            p.moveTo(-w, -d); p.lineTo(w, -d); p.lineTo(w, d * 0.55);
            p.bezierCurveTo(w * 1.25, d * 1.05, w * 0.4, d * 1.05, 0, d);
            p.bezierCurveTo(-w * 0.4, d * 1.05, -w * 1.25, d * 1.05, -w, d * 0.55);
            p.closePath();
            return p;
        };
        const loaf = (sx, y, sz, w, d) => {
            this.b.add('crust', extrude(slice(w, d), 2.8, 0.25), sx, y + 1.45, sz, { rx: -Math.PI / 2 });
            this.b.add('bread', extrude(slice(w - 0.7, d - 0.7), 2.9, 0.1), sx, y + 1.45, sz, { rx: -Math.PI / 2 });
            this.slab(sx, sz, w, d * 0.95, y + 2.9);
        };
        loaf(83.6, B, -36, 9.6, 9);
        loaf(79, B + 2.9, -36, 5, 8);

        for (const [tx, ty, tz] of [[98, B, -27], [101, B, -46], [97.5, B + 1.3, -28.4]]) {
            this.b.add('tomato', cyl(5, 5, 1.3, 40), tx, ty + 0.65, tz);
            this.b.add('tomatoFlesh', cyl(4.5, 4.5, 1.34, 40), tx, ty + 0.67, tz);
            for (let i = 0; i < 5; i++) this.b.add('butter', ball(0.5, 8, 6), tx + Math.cos(i * 1.257) * 2.8, ty + 1.3, tz + Math.sin(i * 1.257) * 2.8, { sy: 0.2 });
            this.round(tx, tz, 5, ty + 1.3, ty);
        }
        const k = new THREE.Shape();
        k.moveTo(-14, -1.8); k.lineTo(12, -1.8); k.quadraticCurveTo(15, 0.4, 15.5, 1.8); k.lineTo(-14, 1.8); k.closePath();
        this.b.add('metal', extrude(k, 0.3, 0.1), 62, B + 0.2, -21, { rx: -Math.PI / 2 });
        this.b.add('strap', rbox(12, 1.4, 2.6, 0.5), 43, B + 0.7, -21);
        this.slab(62, -21, 14.5, 1.8, B + 0.35);
        this.slab(43, -21, 6, 1.3, B + 1.4, { thick: 1.4 });
    }

    cupcake() {
        const { x, z } = CUPCAKE;
        const pleats = cyl(9.4, 7, 9, 72, true), p = pleats.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const k = 1 + (i % 2 ? 0.025 : -0.025);
            p.setX(i, p.getX(i) * k);
            p.setZ(i, p.getZ(i) * k);
        }
        pleats.computeVertexNormals();
        this.b.add('wrapper', pleats, x, 4.5, z);
        this.b.add('muffin', lathe([[8.9, 8], [9.9, 9.2], [9.6, 10.6], [8, 11.2], [0, 11.4]]), x, 0, z);
        const tiers = [[9.4, 10.4, 12.5], [6.4, 12.4, 15.5], [3.4, 15.4, 18]];
        for (const [R, y0, y1] of tiers) {
            const h = y1 - y0;
            this.b.add('frosting', lathe([[R - 1.4, 0], [R - 0.2, h * 0.25], [R, h * 0.55], [R - 0.4, h * 0.86], [R - 1.1, h], [0, h]], 64), x, y0, z);
        }
        for (let i = 0; i < 90; i++) {
            const [R, , y1] = tiers[i % 5 === 0 ? 2 : i % 2];
            const a = range(0, 6.28), r = R - range(0.9, 2.6);
            this.b.add(['berry', 'chinaBlue', 'butter', 'leaf'][i % 4], capsule(0.15, 0.7, 6), x + Math.cos(a) * r, y1 + 0.1, z + Math.sin(a) * r, { rz: Math.PI / 2, ry: range(0, 6) });
        }
        this.round(x, z, 9.6, r => (r < 3.4 ? 18 : r < 6.4 ? 15.5 : 12.5), profile([[0, 0], [7, 0], [9.6, 9]]));
        const ca = -2.2, cx = x + Math.cos(ca) * 7.6, cz = z + Math.sin(ca) * 7.6;
        this.b.add('cherry', ball(1.9), cx, 14.1, cz);
        this.b.add('stem', tube([[cx, 15.8, cz], [cx + 0.6, 18, cz], [cx + 2, 20.4, cz + 0.5]], 0.16, 12, 6));
        this.dome(cx, 14.1, cz, 1.9);

        // Wobbly jelly: a trampoline.
        const j = JELLY;
        this.b.add('china', lathe([[0, 0], [7, 0], [8.4, 0.5], [8.4, 0.65], [7, 0.35], [0, 0.35]], 56), j.x, 0, j.z);
        const flutes = lathe([[6.4, 0], [6.2, 1.2], [5.6, 2.6], [5, 3], [4, 3.2], [0, 3.2]], 72), q = flutes.attributes.position;
        for (let i = 0; i < q.count; i++) {
            const k = 1 + 0.045 * Math.cos(Math.atan2(q.getZ(i), q.getX(i)) * 12);
            q.setX(i, q.getX(i) * k);
            q.setZ(i, q.getZ(i) * k);
        }
        flutes.computeVertexNormals();
        this.jelly = new THREE.Mesh(flutes, MAT.jelly);
        this.jelly.position.set(j.x, 0.35, j.z);
        this.group.add(this.jelly);
        this.jellySolid = this.round(j.x, j.z, 6.2, 3.5, 0, { bounce: 28, unsafe: true, squash: 0 });
    }

    extras() {
        // Crackers on sugar cubes: places to hide from the giant.
        for (const [x, z, r] of [[-47, 31, 0.3], [-8, -19, -0.2], [47, 14, 0.5], [88, 6, 0.1]]) {
            const c = Math.cos(r), s = Math.sin(r);
            for (const k of [-1, 1]) {
                const cx = x + c * 3.6 * k, cz = z - s * 3.6 * k;
                this.b.add('sugar', rbox(3, 3, 3, 0.18), cx, 1.5, cz, { ry: r });
                this.slab(cx, cz, 1.5, 1.5, 3, { yaw: r });
            }
            this.b.add('cracker', rbox(11, 0.8, 9, 0.3), x, 3.4, z, { ry: r });
            this.slab(x, z, 5.5, 4.5, 3.8, { yaw: r, thick: 0.8 });
        }
        // Chocolate-chip cookies.
        for (const [x, y, z] of [[-29, 0, -13], [-26.5, 1.7, -14.5], [24, 0, 60]]) {
            this.b.add('cracker', lathe([[0, 0], [6, 0], [6.4, 0.6], [6.1, 1.3], [5, 1.7], [0, 1.8]], 40), x, y, z);
            for (let i = 0; i < 9; i++) {
                const a = i * 2.4, r = 0.6 + i * 0.52;
                this.b.add('cocoa', ball(0.75, 10, 8), x + Math.cos(a) * r, y + 1.7, z + Math.sin(a) * r, { sy: 0.6 });
            }
            this.round(x, z, 6.3, y + 1.75, y);
        }
        // Egg in its cup, half eaten apple, loose strawberries.
        this.b.add('chinaBlue', lathe([[0, 0], [5, 0], [5, 0.8], [1.6, 2], [1.6, 4], [5, 7], [5.8, 10], [5.4, 10], [0, 6]]), -31, 0, -48);
        this.b.add('egg', ball(5.1, 32, 22), -31, 12, -48, { sy: 1.28 });
        this.round(-31, -48, 5.6, 18, r => (r > 2 ? 2.5 : 0));
        this.b.add('apple', lathe([[0, 1.2], [3, 0], [6.2, 1.6], [8.6, 6.5], [9, 10.5], [7.4, 14.6], [4, 16], [1.4, 15], [0, 13.6]]), 96, 0, 52);
        this.b.add('stem', tube([[96, 13.8, 52], [96.4, 17, 52], [97.8, 19.4, 52.4]], 0.4, 12, 8));
        this.b.add('leaf', ball(2.6, 14, 8), 99.4, 18, 53, { ry: 0.5, rz: 0.3, sy: 0.08, sz: 0.5 });
        this.round(96, 52, 9, r => 8 + Math.sqrt(Math.max(0, 81 - r * r)) * 0.9, r => (r < 5 ? 0 : (r - 5) * 1.2), { dome: true });
        for (const [x, z, a] of [[-22, 58, 0.4], [45, -5, 2.4], [-100, 12, 1.2]]) {
            this.strawberry(x, 2.6, z, 2.7, { rz: 1.45, ry: a });
            this.dome(x, 2.6, z, 2.6);
        }
        // Tipped-over pea tin.
        const px = PEA_LANE.x;
        this.b.add('metal', cyl(7, 7, 17, 48, true), px, 7, -58.5, { rx: Math.PI / 2 });
        this.b.add('metal', cyl(6.8, 6.8, 17, 48, true).scale(-1, 1, 1), px, 7, -58.5, { rx: Math.PI / 2 });
        this.b.add('dark', new THREE.CircleGeometry(6.8, 40), px, 7, -58);
        this.b.add('leaf', cyl(7.06, 7.06, 12, 48, true), px, 7, -59, { rx: Math.PI / 2 });
        for (const pz of [-50, -67]) this.b.add('metal', torus(7, 0.3, 8, 48), px, 7, pz);
        for (let i = 0; i < 16; i++) this.b.add('pea', ball(1.5, 14, 10), px + (i % 4 - 1.5) * 2.6, 2 + Math.floor(i / 4) * 2.2, -55.5 + (i % 3) * 0.6 - Math.floor(i / 4) * 0.7);
        this.slab(px, -58.5, 7, 8.5, 13);
    }

    // A matchbox made into a house: the way out.
    home() {
        const { x, z, doorX } = HOME;
        this.b.add('card', rbox(14, 10, 20, 0.3), x, 5, z);
        this.b.add('match', rbox(14.2, 1, 20.2, 0.2), x, 9, z);
        const label = paint(512, 256, g => {
            g.fillStyle = '#f3e4bf';
            g.fillRect(0, 0, 512, 256);
            g.strokeStyle = '#c33424';
            g.lineWidth = 14;
            g.strokeRect(16, 16, 480, 224);
            g.fillStyle = '#31507e';
            g.textAlign = 'center';
            g.font = 'bold 92px Georgia, serif';
            g.fillText('HOME', 256, 130);
            g.font = '34px Georgia, serif';
            g.fillText('40 small matches', 256, 192);
        }, false);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshStandardMaterial({ map: label, roughness: 0.9 }));
        sign.position.set(doorX - 0.7, 11.8, z);
        sign.rotation.y = -Math.PI / 2;
        this.group.add(sign);
        this.b.add('match', rbox(0.6, 4.6, 8.8, 0.1), doorX - 0.3, 11.8, z);
        const arch = r => {
            const s = new THREE.Shape();
            s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, 2.4); s.absarc(0, 2.4, r, 0, Math.PI, false); s.closePath();
            return s;
        };
        this.b.add('match', extrude(arch(1.9), 0.5), doorX - 0.1, 0, z, { ry: Math.PI / 2 });
        this.door = new THREE.Mesh(extrude(arch(1.45), 0.4), MAT.tomato);
        this.door.position.set(doorX - 0.3, 0, z);
        this.door.rotation.y = Math.PI / 2;
        this.glow = new THREE.Mesh(extrude(arch(1.45), 0.2), MAT.glow);
        this.glow.position.set(doorX - 0.28, 0, z);
        this.glow.rotation.y = Math.PI / 2;
        this.glow.visible = false;
        this.group.add(this.door, this.glow);
        for (const k of [-1, 1]) {
            this.b.add('match', rbox(0.4, 3, 3, 0.1), doorX - 0.1, 4.6, z + k * 6);
            this.b.add('glow', new THREE.BoxGeometry(0.42, 2.3, 2.3), doorX - 0.13, 4.6, z + k * 6);
            this.b.add('match', new THREE.BoxGeometry(0.5, 2.4, 0.2), doorX - 0.16, 4.6, z + k * 6);
        }
        this.slab(x, z, 7, 10, 10);
        for (const [mx, mz, r] of [[97, 25.5, 0.3], [95, 28, 0.55]]) {
            this.b.add('match', new THREE.BoxGeometry(10, 0.7, 0.7), mx, 0.35, mz, { ry: r });
            this.b.add('matchHead', ball(0.65, 12, 10), mx + Math.cos(r) * 5, 0.5, mz - Math.sin(r) * 5, { sx: 1.4 });
        }
    }

    // Loose crumbs and sugar grains. They make the table feel huge close up.
    litter() {
        const sprinkle = (geo, mat, n, sMin, sMax) => {
            const m = new THREE.InstancedMesh(geo, MAT[mat], n);
            const o = new THREE.Object3D();
            for (let i = 0; i < n; i++) {
                let x, z;
                do { x = range(-117, 117); z = range(-67, 67); } while (this.solids.ground(x, z, 60, 0.6).y > 0);
                const s = range(sMin, sMax);
                o.position.set(x, s * 0.35, z);
                o.rotation.set(range(0, 3), range(0, 3), range(0, 3));
                o.scale.set(s, s * range(0.6, 1), s);
                o.updateMatrix();
                m.setMatrixAt(i, o.matrix);
            }
            m.receiveShadow = true;
            this.group.add(m);
        };
        sprinkle(worldUV(new THREE.IcosahedronGeometry(0.5, 0), 10), 'bread', 420, 0.15, 0.9);
        sprinkle(new THREE.BoxGeometry(0.2, 0.2, 0.2), 'white', 700, 0.4, 1);
    }

    // ---------------------------------------------------------------- queries

    isSticky(x, y, z) {
        const s = this.syrup;
        return Math.abs(y - s.y) < 0.3 && Math.hypot(x - s.x, z - s.z) < s.r;
    }

    updraft(x, y, z) {
        if (y < MUG.cocoa + 0.6 || y > 44 || Math.hypot(x - MUG.x, z - MUG.z) > 2.6) return 0;
        return y < 34 ? 7 : Math.max(0.01, (38 - y) * 1.75);
    }

    // What the player fell into, if anything.
    liquid(x, y, z) {
        if (y < 11.9 && y > 7 && Math.hypot(x - BOWL.x, z - BOWL.z) < 22.4) return 'milk';
        if (y < 18 && y > 14 && Math.hypot(x - MUG.x, z - MUG.z) < 9.1) return 'cocoa';
        return null;
    }

    hidden(x, y, z) { return this.solids.ceiling(x, z, y + 1.6) < y + 20; }

    update(dt, player) {
        const t = this.time += dt;
        for (const f of this.floaters) {
            const on = player.solid === f.s && player.onGround;
            f.sink += ((on ? 0.3 : 0) - f.sink) * (1 - Math.exp(-4 * dt));
            const nx = f.x + Math.sin(t * 0.5 + f.phase) * 0.35, nz = f.z + Math.cos(t * 0.43 + f.phase) * 0.35;
            f.s.dx = nx - f.s.x;
            f.s.dz = nz - f.s.z;
            f.s.x = nx;
            f.s.z = nz;
            f.s.y = f.top + Math.sin(t * 1.3 + f.phase) * 0.1 - f.sink;
            f.g.position.set(nx, f.s.y, nz);
            f.g.rotation.set(Math.sin(t + f.phase) * 0.03, 0, Math.cos(t * 0.9 + f.phase) * 0.03);
        }
        const j = this.jellySolid;
        j.squash *= Math.exp(-2.2 * dt);
        const w = Math.cos(t * 17) * j.squash * 0.28 + Math.sin(t * 2.1) * 0.012;
        this.jelly.scale.set(1 + w * 0.5, 1 - w, 1 + w * 0.5);
    }

    openDoor(open) {
        this.door.visible = !open;
        this.glow.visible = open;
    }
}
