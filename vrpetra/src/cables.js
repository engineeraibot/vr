// The electricity cables along the street fronts. Photos give the height on many houses (tools/cables.txt); the houses between
// them get the usual height. A cable runs on from house to house, round corners and past houses whose own height differs.
import { Mesher } from './build.js';

const DARK = [0.045, 0.045, 0.045], USUAL = 3.05, RAMP = 1.8, O = [0, 0];

// Every wall on a street with the cables it carries: { p, q, l, u, n, cap, lines: [{ y, seen }] }, where y(s) is the height at s
// metres from the left end and cap(s) the highest place for a cable
function walls(houses, W, skip) {
    const list = [];
    for (const b of W.data.buildings) {
        if (b.k || skip.includes(b.id)) continue;
        b.v.forEach((v, part) => {
            if (v.own || !v.tops || !b.chunk) return;
            v.pts.forEach((p, i) => {
                if (v.e[i] !== 's' || !v.tops[i] || W.bare.has(`${b.id}/${part}/${i}`)) return;
                const q = v.pts[(i + 1) % v.pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
                if (l < 0.25) return;
                const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], [t0, t1] = v.tops[i], cap = s => t0 + (t1 - t0) * s / l - 0.2;
                const ground = s => W.height(p[0] + u[0] * s, p[1] + u[1] * s);
                const w = { p, q, l, u, n: [-u[1], u[0]], cap, ground, lines: [], chunk: b.chunk, shift: [0, 0], next: null, last: null };
                const known = houses.plans.wall(b.id, part, i);
                if (known && known.front.u !== undefined) {
                    const { front, at } = known;
                    if (front.step === undefined) houses.plans.measure(front);
                    for (const line of front.u ? front.u.split('/') : []) {
                        const h = line.split(' ').map(k => k / 100);
                        const y = s => { const t = Math.min(Math.max((at + s) / front.l, 0), 1) * 4, k = Math.min(3, Math.floor(t)); return front.ground + h[k] + (h[k + 1] - h[k]) * (t - k); };
                        if ([0, l / 2, l].every(s => y(s) < cap(s) + 0.05)) w.lines.push({ y, seen: true });
                    }
                } else if (l > 3 && Math.min(t0, t1) - ground(l / 2) > 4.4) usual(w);
                list.push(w);
            });
        });
    }
    return list;
}

function usual(w) {
    w.lines.push({ y: s => Math.min(w.ground(s) + USUAL + w.shift[0] + (w.shift[1] - w.shift[0]) * s / w.l, w.cap(s)) });
}

// The wall that carries on where each one ends: at the same corner, or set back or forward a little
function chain(list) {
    const cells = new Map(), key = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4);
    for (const w of list) { const k = key(...w.p); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(w); }
    const pairs = [];
    for (const w of list) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of cells.get(key(w.q[0] + a * 4, w.q[1] + b * 4)) || []) {
        if (o === w) continue;
        const dx = o.p[0] - w.q[0], dz = o.p[1] - w.q[1], d = Math.hypot(dx, dz), same = w.u[0] * o.u[0] + w.u[1] * o.u[1], on = dx * w.u[0] + dz * w.u[1];
        if (d < 0.4 || d < 3.5 && same > 0.75 && on > -0.6 && on < 1.5) pairs.push([d + (1 - same) * 0.2, w, o]);
    }
    for (const [, w, o] of pairs.sort((a, b) => a[0] - b[0])) if (!w.next && !o.last) { w.next = o; o.last = w; }
}

export function cables(houses, W, skip) {
    const list = walls(houses, W, skip);
    chain(list);
    // a front without a cable between two that have one: the cable passes there as well, under the edge of a low roof
    for (const w of list) {
        if (!w.lines.length || !w.next || w.next.lines.length) continue;
        const gap = [];
        let o = w.next, far = 0;
        while (o && !o.lines.length && o !== w && far < 40 && o.cap(o.l / 2) - o.ground(o.l / 2) > 2.1) { gap.push(o); far += o.l; o = o.next; }
        if (o && o.lines.length && o !== w) gap.forEach(usual);
    }
    // the joints: each with the two cables that lie closest there
    const joints = [];
    for (const w of list) {
        const o = w.next;
        if (!o || !w.lines.length || !o.lines.length) continue;
        let best = null;
        for (const a of w.lines) for (const b of o.lines) { const d = Math.abs(a.y(w.l) - b.y(0)); if (!best || d < best.d) best = { w, o, a, b, d }; }
        joints.push(best); w.joint1 = best; o.joint0 = best;
    }
    // the usual cables rise or fall slowly to the height of the measured ones
    const wish = (y, g) => Math.max(-0.45, Math.min(0.75, y - g - USUAL));
    for (const j of joints) j.fix = j.a.seen === j.b.seen ? null : j.a.seen ? wish(j.a.y(j.w.l), j.o.ground(0)) : wish(j.b.y(0), j.w.ground(j.w.l));
    for (const j of joints) j.shift = j.fix ?? 0;
    for (let k = 0; k < 60; k++) for (const j of joints) {
        if (j.fix !== null || j.a.seen) continue;
        const l = j.w.joint0, r = j.o.joint1, a = l ? l.shift : j.shift, b = r ? r.shift : j.shift;
        j.shift = (a / j.w.l + b / j.o.l) / (1 / j.w.l + 1 / j.o.l);
    }
    for (const w of list) w.shift = [w.joint0 ? w.joint0.shift : w.joint1 ? w.joint1.shift : 0, w.joint1 ? w.joint1.shift : w.joint0 ? w.joint0.shift : 0];
    // the height at which both meet; a big step goes straight up the wall
    for (const j of joints) { const y0 = j.a.y(j.w.l), y1 = j.b.y(0); j.step = Math.abs(y0 - y1) > 0.7; j.ends = j.step ? [y0, y1] : [(y0 + y1) / 2, (y0 + y1) / 2]; }

    const out = new Map(), stats = { walls: list.length, joints: joints.length, steps: 0, open: 0 };
    for (const w of list) {
        if (!w.lines.length) continue;
        if (!out.has(w.chunk)) out.set(w.chunk, new Mesher());
        const M = out.get(w.chunk), J0 = w.joint0, J1 = w.joint1;
        const off = o => [0, 1].map(e => {                  // the corner that the cable goes round
            const m = e ? w.next : w.last, v = e ? w.q : w.p, to = m && (e ? m.p : m.q), c = m ? 1 + w.n[0] * m.n[0] + w.n[1] * m.n[1] : 2;
            if (!m || c < 0.5 || Math.hypot(to[0] - v[0], to[1] - v[1]) > 0.06) return [v[0] + w.n[0] * o, v[1] + w.n[1] * o];
            return [(v[0] + to[0]) / 2 + (w.n[0] + m.n[0]) / c * o, (v[1] + to[1]) / 2 + (w.n[1] + m.n[1]) / c * o];
        });
        const [E, D] = [off(0.05), off(0.06)], n = Math.max(2, Math.ceil(w.l / 1.6)), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const strip = (A, B, ya, yb, C = A, F = B) => { for (const [lo, hi] of [[-0.03, 0.03], [-0.085, -0.055]]) M.quad([A[0], ya + lo, A[1]], [B[0], yb + lo, B[1]], [F[0], yb + hi, F[1]], [C[0], ya + hi, C[1]], O, O, O, O, DARK); };
        const rise = (e, y0, y1) => {                       // straight up beside the end of the wall
            if (Math.abs(y1 - y0) < 0.05) return;
            const s = e ? w.l - 0.08 : 0.04, lo = Math.min(y0, y1) - 0.085, hi = Math.max(y0, y1) + 0.03, at = (d, y) => { const c = mix(D[0], D[1], (s + d) / w.l); return [c[0], y, c[1]]; };
            for (const d of [0, 0.045]) M.quad(at(d, lo), at(d + 0.022, lo), at(d + 0.022, hi), at(d, hi), O, O, O, O, DARK);
        };
        for (const line of w.lines) {
            const h0 = J0 && J0.b === line ? J0.ends[1] - line.y(0) : 0, h1 = J1 && J1.a === line ? J1.ends[0] - line.y(w.l) : 0, r = Math.min(RAMP, w.l / 2);
            const y = s => line.y(s) + h0 * Math.max(0, 1 - s / r) + h1 * Math.max(0, 1 - (w.l - s) / r);
            for (let i = 0; i < n; i++) {
                const a = i / n, b = (i + 1) / n, sag = k => k % 2 && k < n ? 0.03 : 0;
                strip(mix(D[0], D[1], a), mix(D[0], D[1], b), y(a * w.l) - sag(i), y(b * w.l) - sag(i + 1), mix(E[0], E[1], a), mix(E[0], E[1], b));
            }
            // another cable of this house that does not go on next door joins the one that does
            if (J0 && J0.b !== line) rise(0, line.y(0), J0.ends[1]);
            if (J1 && J1.a !== line) rise(1, line.y(w.l), J1.ends[0]);
        }
        if (J1?.step) { rise(1, ...J1.ends); stats.steps++; }
        if (!J1) stats.open++;
        if (J1 && Math.hypot(J1.o.p[0] - w.q[0], J1.o.p[1] - w.q[1]) > 0.06) {       // to a house set back or forward
            const o = J1.o, B = [o.p[0] + o.n[0] * 0.06, o.p[1] + o.n[1] * 0.06];
            strip(D[1], B, J1.ends[1], J1.ends[1]); strip(B, D[1], J1.ends[1], J1.ends[1]);
        }
    }
    cables.stats = stats;
    return out;
}
