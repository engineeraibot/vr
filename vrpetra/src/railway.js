// The railway from Inca to Manacor and today's station, from the aerial photo, the laser survey of 2024 and photographs of
// the platforms: two tracks at the station and one outside it, masts and wires, platforms with ramps, fences and lamps.
// Distances along the line start at its west end, distances across it are to the north of the main track, all in metres.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { rng } from './world.js';

const STEP = 8, PART = 160;
const RUST = rgb('#6b4a38'), WORN = rgb('#a39a90'), SLEEPER = rgb('#a39a8b'), STEEL = rgb('#8d9391'), MAST = rgb('#7f8787'), GREEN = rgb('#2c3a34');
const CONCRETE = rgb('#bdb6aa'), EDGE = rgb('#d3cdc1'), SLAB = rgb('#cfccc6'), GROOVED = rgb('#b3ada3'), YELLOW = rgb('#e8b820'), IRON = rgb('#23292b');
const CROSSING = [461, 470], PADS = [518.7, 521.3];
const PLATFORMS = [
    { near: -1.5, far: -7, ramp: [-2, -4.3], from: 537, to: 626 },
    { near: 5, far: 7.7, ramp: [5.4, 7.7], from: 537, to: 626 },
];
const RAMP = 520, HIGH = 1.28;
const single = [33, 78.5, 118.7, 159.6, 195, 224.7, 255, 284, 316, 350.6, 381, 412, 447, 485.5, 677, 705, 738.5, 773, 806, 838.5, 876, 913, 948, 983, 1018, 1052, 1087, 1122, 1157, 1192, 1227, 1262, 1297];
const portals = [[515, -5.9, 5.4], [545, -7.6, 8.4], [582, -7.6, 8.4], [618, -7.6, 8.4], [648.5, -5.5, 5.8]];

const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
// the second track leaves the main one west of the station and comes back east of it
const second = s => 3.5 * smooth(s < 580 ? (s - 485) / 45 : (690 - s) / 45);

export function* buildRailway(world, materials) {
    const group = new THREE.Group(), line = world.data.railway;
    group.name = 'railway';
    if (!line) return group;
    const P = line.map(p => [p[0] / 100, p[2] / 100, -p[1] / 100]), last = (P.length - 1) * STEP;
    const N = P.map((_, i) => {
        const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, P.length - 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]);
        return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l];
    });
    // point at s metres along the line, o across it and h above the bed; `turn` for boxes that lie along it
    const at = (s, o, h) => {
        const k = Math.min(Math.max(s / STEP, 0), P.length - 1.001), i = Math.floor(k), t = k - i, mix = (a, b) => a + (b - a) * t;
        return [mix(P[i][0], P[i + 1][0]) + mix(N[i][0], N[i + 1][0]) * o, mix(P[i][1], P[i + 1][1]) + h, mix(P[i][2], P[i + 1][2]) + mix(N[i][1], N[i + 1][1]) * o];
    };
    const turn = s => { const a = at(s - 1, 0, 0), b = at(s + 1, 0, 0); return Math.atan2(a[2] - b[2], b[0] - a[0]); };
    const block = (M, s, o, h, along, high, across, col) => M.box(...at(s, o, h), along, high, across, 1, col, turn(s));
    // a flat strip along the line, seen from above, between two offsets; o0 is the southern one
    const strip = (M, s0, s1, o0, o1, h0, h1, col, size = 1) => M.quad(at(s0, o0, h0), at(s1, o0, h1), at(s1, o1, h1), at(s0, o1, h0),
        [s0 / size, o0 / size], [s1 / size, o0 / size], [s1 / size, o1 / size], [s0 / size, o1 / size], col);
    // an upright one; it faces south, or north when `north` is set
    const face = (M, s0, s1, o, lo0, hi0, lo1, hi1, col, north) => {
        const p = [at(s0, o, lo0), at(s1, o, lo1), at(s1, o, hi1), at(s0, o, hi0)], t = [[s0, lo0], [s1, lo1], [s1, hi1], [s0, hi0]];
        if (north) { p.reverse(); t.reverse(); }
        M.quad(...p, ...t, col);
    };
    const steps = (from, to, size, f) => { const n = Math.max(1, Math.round((to - from) / size)); for (let i = 0; i < n; i++) f(from + (to - from) * i / n, from + (to - from) * (i + 1) / n, i); };
    const fence = [];

    // ---- bed, sleepers and rails
    const gravel = new THREE.MeshLambertMaterial({ vertexColors: true, map: ballast() });
    for (let from = 0; from < last; from += PART) {
        yield;
        const G = new Mesher(), T = new Mesher(), to = Math.min(from + PART, last), white = [1, 1, 1];
        steps(from, to, 4, (a, b) => {
            const wide = s => 1.6 + second(s), foot = s => wide(s) + 1.2;
            const q = (o0, h0, o1, h1) => G.quad(at(a, o0(a), h0), at(b, o0(b), h0), at(b, o1(b), h1), at(a, o1(a), h1), ...[[a, o0(a)], [b, o0(b)], [b, o1(b)], [a, o1(a)]].map(t => [t[0] / 1.5, t[1] / 1.5]), white);
            q(() => -2.8, -0.75, () => -1.6, 0); q(() => -1.6, 0, wide, 0); q(wide, 0, foot, -0.75);
        });
        const crossed = s => (s > CROSSING[0] && s < CROSSING[1]) || (s > PADS[0] && s < PADS[1]);
        const track = o => {
            steps(from, to, 0.6, a => {
                if (crossed(a) || o !== zero && o(a) < 1.9) return;
                block(T, a, o(a), -0.12, 0.2, 0.128, 1.9 + (o === zero ? Math.min(second(a), 1.9) * (second(a) < 1.9) : 0), SLEEPER);
            });
            steps(from, to, 4, (a, b) => {
                for (const e of [-0.52, 0.52]) {
                    const L = (s, d, h) => at(s, o(s) + e + d, h);
                    if (o !== zero && o((a + b) / 2) < 0.02) continue;
                    T.quad(L(a, -0.035, 0.15), L(b, -0.035, 0.15), L(b, 0.035, 0.15), L(a, 0.035, 0.15), [0, 0], [0, 0], [0, 0], [0, 0], WORN);
                    T.quad(L(a, -0.05, 0), L(b, -0.05, 0), L(b, -0.035, 0.15), L(a, -0.035, 0.15), [0, 0], [0, 0], [0, 0], [0, 0], RUST);
                    T.quad(L(a, 0.035, 0.15), L(b, 0.035, 0.15), L(b, 0.05, 0), L(a, 0.05, 0), [0, 0], [0, 0], [0, 0], [0, 0], RUST);
                }
            });
        };
        track(zero);
        if (to > 485 && from < 690) track(second);
        group.add(G.mesh(gravel, false), T.mesh(materials.plain, false));
    }

    // ---- masts and wires. The contact wire hangs from the carrying one, which sags between the masts
    yield;
    const M = new Mesher(), W = new Mesher();
    const bar = (a, b, r, col, K = M) => {
        const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B);
        K.add(new THREE.CylinderGeometry(r, r, l, r > 0.02 ? 6 : 3, 1, true), new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5),
            new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()), new THREE.Vector3(1, 1, 1)), col);
    };
    const post = (s, o, top) => {
        const [x, , z] = at(s, o, 0), foot = Math.min(at(s, o, 0)[1], world.height(x, z)) - 0.3, base = at(s, o, 0)[1];
        for (const e of [-0.1, 0.1]) M.box(...withY(at(s, o + e, 0), foot), 0.2, base + top - foot, 0.02, 1, MAST, turn(s));
        M.box(x, foot, z, 0.02, base + top - foot, 0.2, 1, MAST, turn(s));
        block(M, s, o, -0.3, 0.55, 0.42, 0.55, CONCRETE);
        world.addCircle(x, z, 0.22);
    };
    const CONTACT = 5.35, CARRIER = 6.35, WIRE = [0.09, 0.075, 0.06];
    const arm = (s, o, foot) => {                       // the bracket from a post at `foot` to the wires above `o`
        bar(at(s, foot, 5.6), at(s, o, CARRIER), 0.035, STEEL); bar(at(s, foot, 6.9), at(s, o, CARRIER), 0.025, STEEL);
        bar(at(s, foot + (o - foot) * 0.35, 5.88), at(s, o - Math.sign(o - foot) * 0.2, CONTACT + 0.12), 0.022, STEEL);
        for (const h of [5.6, 6.9]) bar(at(s, foot + Math.sign(o - foot) * 0.12, h), at(s, foot + Math.sign(o - foot) * 0.42, h + (h < 6 ? 0.09 : -0.06)), 0.06, rgb('#5b3b30'));
    };
    const side = s => s > 860 ? 2.5 : 3.1;
    for (const s of single) if (s < last) { post(s, side(s), 7.3); arm(s, 0, side(s)); }
    for (const [s, a, b] of portals) {
        post(s, a, 8.4); post(s, b, 8.4);
        for (const e of [-0.12, 0.12]) bar(at(s + e, a, 6.95), at(s + e, b, 6.95), 0.05, MAST);
        for (const o of [0, second(s)]) { bar(at(s, o + 0.5, 6.95), at(s, o + 0.5, 5.5), 0.04, STEEL); bar(at(s, o + 0.5, 6.3), at(s, o, CARRIER), 0.025, STEEL); bar(at(s, o + 0.5, 5.5), at(s, o, CONTACT + 0.05), 0.02, STEEL); }
    }
    const hang = (stops, o) => {
        for (let i = 0; i + 1 < stops.length; i++) {
            const a = stops[i], b = stops[i + 1], n = Math.max(2, Math.round((b - a) / 6)), sag = t => CARRIER - 4 * t * (1 - t) * 0.6 * Math.min(1, ((b - a) / 38) ** 2);
            for (let k = 0; k < n; k++) {
                const t = k / n, u = (k + 1) / n, p = a + (b - a) * t, q = a + (b - a) * u;
                bar(at(p, o(p), CONTACT), at(q, o(q), CONTACT), 0.011, WIRE, W);
                bar(at(p, o(p), sag(t)), at(q, o(q), sag(u)), 0.011, WIRE, W);
                if (k) bar(at(p, o(p), CONTACT), at(p, o(p), sag(t)), 0.006, WIRE, W);
            }
        }
    };
    yield;
    const all = [0, ...single, ...portals.map(p => p[0]), last].sort((a, b) => a - b);
    hang(all, zero);
    yield;
    hang(all.filter(s => s > 480 && s < 700), second);

    // ---- platforms
    yield;
    const S = new Mesher(), D = new Mesher(), pave = new THREE.MeshLambertMaterial({ vertexColors: true, map: slabs() }), F = new Mesher();
    const high = s => HIGH * Math.min(1, Math.max(0, (s - RAMP) / (537 - RAMP)));
    for (const { near, far, ramp, from, to } of PLATFORMS) {
        const e = Math.sign(near), lay = (a, b, p, q, h0, h1, col, K = S, size = 1.6) => strip(K, a, b, Math.min(p, q), Math.max(p, q), h0, h1, col, size);
        steps(from, to, 5, (a, b) => {
            lay(a, b, near, near + e * 0.85, HIGH, HIGH, GROOVED, S, 0.8);
            lay(a, b, near + e * 0.85, near + e * 0.99, HIGH, HIGH, YELLOW, D);
            lay(a, b, near + e * 0.99, far, HIGH, HIGH, SLAB);
            face(D, a, b, near, -0.4, HIGH - 0.14, -0.4, HIGH - 0.14, CONCRETE, e < 0);
            face(D, a, b, near - e * 0.05, HIGH - 0.14, HIGH, HIGH - 0.14, HIGH, EDGE, e < 0);
            lay(a, b, near - e * 0.05, near, HIGH, HIGH, EDGE, D);
            face(D, a, b, far, -1.6, HIGH, -1.6, HIGH, CONCRETE, e > 0);
        });
        for (let s = from + 1.25; s < to; s += 1.25) block(D, s, near - e * 0.004, -0.3, 0.02, HIGH + 0.16, 0.02, rgb('#8f897f'));         // joints between the blocks
        steps(RAMP, from, 4, (a, b) => {
            lay(a, b, ...ramp, high(a) + 0.02, high(b) + 0.02, SLAB);
            face(D, a, b, ramp[0], -0.6, high(a) + 0.02, -0.6, high(b) + 0.02, CONCRETE, e < 0);
            face(D, a, b, ramp[1], -1.6, high(a) + 0.02, -1.6, high(b) + 0.02, CONCRETE, e > 0);
        });
        // ends of the platform
        for (const [s, back] of [[from, true], [to, false]]) {
            const p = [at(s, Math.min(near, far), -1.6), at(s, Math.max(near, far), -1.6), at(s, Math.max(near, far), HIGH), at(s, Math.min(near, far), HIGH)];
            if (back) p.reverse();
            D.quad(...p, [0, 0], [1, 0], [1, 1], [0, 1], CONCRETE);
        }
        const rail = (a, b, o, h = high, K = D) => {          // hand rail of steel tubes
            steps(a, b, 1.9, (p, q) => { bar(at(p, o, h(p)), at(p, o, h(p) + 1), 0.022, STEEL, K); for (const y of [0.3, 0.62, 1]) bar(at(p, o, h(p) + y), at(q, o, h(q) + y), y > 0.9 ? 0.026 : 0.014, STEEL, K); });
            bar(at(b, o, h(b)), at(b, o, h(b) + 1), 0.022, STEEL, K);
            block3(a, b, o);
        };
        const block3 = (a, b, o) => steps(a, b, 8, (p, q) => fence.push([p, o, q, o]));
        rail(RAMP + 0.5, from, ramp[0] + e * 0.08); rail(RAMP + 0.5, from, ramp[1] - e * 0.08);
        rail(from, to, far - e * 0.12);
        const across = (s, a, b) => { for (const y of [0.3, 0.62, 1]) bar(at(s, a, HIGH + y), at(s, b, HIGH + y), y > 0.9 ? 0.026 : 0.014, STEEL, D); for (const o of [a, b]) bar(at(s, o, HIGH), at(s, o, HIGH + 1), 0.022, STEEL, D); fence.push([s, a, s, b]); };
        across(to - 0.1, near + e * 0.2, far); across(from + 0.05, near + e * 0.1, ramp[0]);
        if (Math.abs(far - ramp[1]) > 0.5) across(from + 0.05, ramp[1], far);
        fence.push(...stepsOf(from, to, near));
        // tall green fence of wire panels behind it
        steps(RAMP - 1, to, 2.5, (a, b) => {
            const o = far + e * 0.2, y = -0.7, h = HIGH + 2;
            block(D, a, o, y, 0.06, h - y, 0.06, GREEN);
            for (const f of [false, true]) face(F, a, b, o, y, h, y, h, [1, 1, 1], f);
        });
        // lamps with two heads, benches that look at the tracks
        for (const s of [540.5, 571, 601]) {
            const o = far - e * 1, [x, , z] = at(s, o, 0);
            bar(at(s, o, HIGH), at(s, o, HIGH + 4.6), 0.055, STEEL); block(D, s, o, HIGH, 0.2, 0.5, 0.16, STEEL);
            for (const k of [-1, 1]) {
                bar(at(s, o, HIGH + 4.35), at(s, o + k * 0.35, HIGH + 4.42), 0.025, STEEL);
                D.add(new THREE.SphereGeometry(1, 10, 6), new THREE.Matrix4().compose(new THREE.Vector3(...at(s, o + k * 0.55, HIGH + 4.42)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn(s)), new THREE.Vector3(0.16, 0.085, 0.3)), rgb('#c9ccc6'));
            }
            world.addCircle(x, z, 0.12);
        }
        for (const s of [551, 566.5, e > 0 ? 584 : 595, 612]) {
            const o = far - e * 0.55;
            for (let i = 0; i < 5; i++) block(D, s, o - e * (i * 0.1 - 0.1), HIGH + 0.43, 1.8, 0.02, 0.06, IRON);
            for (let i = 0; i < 4; i++) block(D, s, o + e * 0.2, HIGH + 0.52 + i * 0.1, 1.8, 0.06, 0.02, IRON);
            for (const k of [-0.7, 0.7]) block(D, s + k, o, HIGH, 0.05, 0.44, 0.4, IRON);
        }
    }

    // ---- shelter on the wide platform: grey panels under a flat roof with the name on top
    {
        const s = 586.5, o = -6, wide = 6.5, deep = 1.5;
        block(D, s, o - deep / 2 + 0.05, HIGH, wide, 2.35, 0.06, rgb('#9ea3a1'));
        for (const k of [-1, 1]) block(D, s + k * wide / 2, o, HIGH, 0.06, 2.35, deep, rgb('#9ea3a1'));
        block(D, s, o + 0.1, HIGH + 2.35, wide + 0.4, 0.14, deep + 0.5, rgb('#c4c7c4'));
        block(D, s, o - 0.35, HIGH + 0.44, wide - 0.6, 0.05, 0.4, IRON);
        fence.push([s - wide / 2, o - 0.6, s + wide / 2, o - 0.6], [s - wide / 2, o - 0.6, s - wide / 2, o + 0.7], [s + wide / 2, o - 0.6, s + wide / 2, o + 0.7]);
    }

    // ---- where people and the road cross: level with the rails
    yield;
    for (const [a, b] of [[518.7, 521.3]]) for (const o of [0, second(520)]) block(D, 520, o, 0.02, b - a, 0.125, 2.2, rgb('#6f6d69'));
    {
        const dark = rgb('#77746f'), r = [-0.62, -0.42, 0.42, 0.62], [a, b] = CROSSING;
        for (const [p, q] of [[-2.2, r[0]], [r[1], r[2]], [r[3], 2.2]]) strip(D, a, b, p, q, 0.14, 0.14, dark);
        strip(D, a, b, -5, -2.2, -0.05, -0.05, dark); strip(D, a, b, 2.2, 5, -0.05, -0.05, dark);
        for (const e of [-1, 1]) {
            D.quad(...(e > 0 ? [at(a, 2.2, 0.14), at(b, 2.2, 0.14), at(b, 5, -0.12), at(a, 5, -0.12)] : [at(a, -5, -0.12), at(b, -5, -0.12), at(b, -2.2, 0.14), at(a, -2.2, 0.14)]), [0, 0], [0, 0], [0, 0], [0, 0], dark);
            // signal with a St Andrew's cross and the raised barrier, on the right of the road
            const s = e > 0 ? a - 0.8 : b + 0.8, o = e * 4.3, p = at(s, o, 0), base = Math.min(p[1], world.height(p[0], p[2])) - 0.2 - p[1], w = turn(s), red = rgb('#b3231c'), pale = rgb('#e9e7e1');
            bar(at(s, o, base), at(s, o, 3.1), 0.05, STEEL);
            for (const k of [-1, 1]) for (const [f, col, len] of [[0, red, 1.15], [0.012, pale, 0.8]]) bar(at(s - 0.42 * k * len, o + e * (0.06 + f), 2.75 - 0.22 * len), at(s + 0.42 * k * len, o + e * (0.06 + f), 2.75 + 0.22 * len), 0.055, col);
            M.box(...at(s, o + e * 0.05, 1.85), 0.62, 0.36, 0.08, 1, IRON, w);
            for (const k of [-0.16, 0.16]) M.box(...at(s + k, o + e * 0.1, 1.95), 0.17, 0.17, 0.05, 1, rgb('#5a1613'), w);
            const t = e > 0 ? a - 0.3 : b + 0.3, n = 8;
            M.box(...at(t, e * 3.4, base), 0.4, 1.15 - base, 0.4, 1, STEEL, w);
            for (let i = 0; i < n; i++) bar(at(t + e * i * 0.05, e * 3.4, 0.9 + i * 0.6), at(t + e * (i + 1) * 0.05, e * 3.4, 1.5 + i * 0.6), 0.04, i % 2 ? red : pale);
            world.addCircle(p[0], p[2], 0.2); const q = at(t, e * 3.4, 0); world.addCircle(q[0], q[2], 0.35);
        }
    }

    // ---- signals at both ends of the station
    yield;
    for (const [s, o] of [[457, -2.4], [630, -2.4], [630, 5.6], [688, -2]]) {
        bar(at(s, o, -0.5), at(s, o, 3.6), 0.055, STEEL);
        block(M, s, o, 2.7, 0.18, 1, 0.36, IRON);
        for (const h of [2.85, 3.15, 3.42]) block(M, s, o, h, 0.24, 0.12, 0.12, [0.09, 0.03, 0.025]);
        const [x, , z] = at(s, o, 0); world.addCircle(x, z, 0.15);
    }

    // ---- low fences along the tracks between the road and the platforms
    yield;
    for (const list of [[[471, 2.9], [485, 3.1], [500, 5.1], [517, 5.9]], [[473, -2.2], [508.5, -2.2]]]) for (let i = 0; i + 1 < list.length; i++) {
        const [a, p] = list[i], [b, q] = list[i + 1];
        const foot = (s, o) => { const v = at(s, o, 0); return world.height(v[0], v[2]) - v[1]; };
        steps(a, b, 2.2, (s, t) => {
            const o = p + (q - p) * (s - a) / (b - a), u = p + (q - p) * (t - a) / (b - a), f = Math.max(foot(s, o), -0.7), g = Math.max(foot(t, u), -0.7);
            bar(at(s, o, f - 0.2), at(s, o, f + 0.95), 0.025, STEEL, D);
            for (const y of [0.35, 0.65, 0.95]) bar(at(s, o, f + y), at(t, u, g + y), 0.018, STEEL, D);
        });
        fence.push([a, p, b, q]);
    }

    yield;
    for (const [a, o, b, q] of fence) { const p = at(a, o, 0), r = at(b, q, 0); world.addLine(p[0], p[2], r[0], r[2]); }
    // feet stand on the platforms, the ramps and the bed
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    P.forEach(([x, , z]) => { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z); });
    world.decks.push((x, z) => {
        if (x < box[0] - 9 || x > box[2] + 9 || z < box[1] - 9 || z > box[3] + 9) return -Infinity;
        for (let i = 0; i + 1 < P.length; i++) {
            const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz, t = ((x - a[0]) * dx + (z - a[2]) * dz) / l;
            if (t < -0.01 || t > 1.01) continue;
            const o = ((x - a[0]) * dz - (z - a[2]) * dx) / Math.sqrt(l), s = (i + t) * STEP, y = a[1] + (b[1] - a[1]) * t;
            if (Math.abs(o) > 9) continue;
            for (const { near, far, ramp, from, to } of PLATFORMS) {
                const within = (p, q) => o > Math.min(p, q) && o < Math.max(p, q);
                if (s >= from && s <= to && within(near, far)) return y + HIGH;
                if (s >= RAMP && s < from && within(...ramp)) return y + high(s);
            }
            if (s > CROSSING[0] && s < CROSSING[1] && Math.abs(o) < 5) return y + (Math.abs(o) < 2.2 ? 0.14 : 0.14 - 0.26 * (Math.abs(o) - 2.2) / 2.8);
            if (o > -1.7 && o < 1.7 + second(s)) return y;
        }
        return -Infinity;
    });

    yield;
    const wire = new THREE.MeshLambertMaterial({ map: panels(), transparent: true, depthWrite: false });
    group.add(M.mesh(materials.plain), W.mesh(materials.dark, false), S.mesh(pave, false), D.mesh(materials.plain), F.mesh(wire, false));
    return group;
}

const zero = () => 0;
const withY = (p, y) => [p[0], y, p[2]];
const stepsOf = (from, to, o) => { const out = []; for (let s = from; s < to; s += 8) out.push([s, o, Math.min(s + 8, to), o]); return out; };

function picture(size, draw) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
}

// Crushed limestone, 1.5 m of it
function ballast() {
    return picture(512, g => {
        const r = rng('ballast');
        g.fillStyle = '#7d7466'; g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 5200; i++) {
            const x = r() * 512, y = r() * 512, s = 5 + r() * 7, a = r() * 6.3, v = 0.72 + r() * 0.4, n = 5 + Math.floor(r() * 2);
            for (const [ox, oy] of [[0, 0], [x < 14 ? 512 : x > 498 ? -512 : 0, y < 14 ? 512 : y > 498 ? -512 : 0]]) {
                g.beginPath();
                for (let k = 0; k < n; k++) { const t = a + k / n * 6.283, q = s * (0.75 + 0.25 * Math.sin(k * 2.7 + a)); g.lineTo(x + ox + Math.cos(t) * q, y + oy + Math.sin(t) * q * 0.8); }
                g.closePath();
                g.fillStyle = `rgb(${Math.min(255, 196 * v)},${Math.min(255, 184 * v)},${Math.min(255, 166 * v)})`; g.fill();
                g.strokeStyle = 'rgba(70,60,48,.45)'; g.lineWidth = 1.2; g.stroke();
            }
        }
    });
}

// Paving of the platforms: slabs of 40 cm, 1.6 m of them
function slabs() {
    return picture(256, g => {
        const r = rng('slabs');
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
            const v = 226 + r() * 22;
            g.fillStyle = `rgb(${v},${v},${v - 3})`; g.fillRect(i * 64, j * 64, 64, 64);
        }
        for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(90,85,78,${r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2); }
        g.strokeStyle = 'rgba(105,98,88,.75)'; g.lineWidth = 2;
        for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
    });
}

// Welded wire: uprights every 5 cm, 1 m of fence
function panels() {
    return picture(256, g => {
        g.strokeStyle = 'rgba(34,46,41,.8)'; g.lineWidth = 2;
        for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 16 + 8, 0); g.lineTo(i * 16 + 8, 256); g.stroke(); }
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, i * 51.2 + 8); g.lineTo(256, i * 51.2 + 8); g.stroke(); }
    });
}
