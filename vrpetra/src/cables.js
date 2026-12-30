// The electricity cables along the street fronts. Photos give the height on many houses (tools/cables.txt); the houses between
// them get the usual height. One thin bundle runs on from house to house and round the corners. It keeps close to the measured
// heights, rises and falls slowly, and passes above or below doors, windows and balconies.
import { Mesher } from './build.js';

const DARK = [0.055, 0.055, 0.058], BOX = [0.62, 0.62, 0.6], USUAL = 3.05, O = [0, 0];
const STEP = 0.4, LOW = 2.1, GRID = 0.08, LEVELS = 46, STEEP = 0.35, STIFF = 9;

// Every wall on a street with the cables it carries: { p, q, l, u, n, cap, lines: [{ y, seen }], holes }, where y(s) is the height at s
// metres from the left end and cap(s) the highest place for a cable
function walls(houses, W, skip, only) {
    const list = [];
    // the doors, windows and balconies that a cable has to pass by
    const blocks = (id, part, i) => (houses.holes.get(`${id}/${part}/${i}`) || []).map(h => {
        const slab = h.balcony || h.kind === 'persiana' && h.y1 - h.y0 > 1.7, wide = h.balcony ? 0.6 : 0.12;
        return [h.a - wide, h.b + wide, h.y0 - (slab ? 0.3 : 0.14), h.y1 + 0.07];
    });
    for (const b of W.data.buildings) {
        if (b.k || skip.includes(b.id)) continue;
        b.v.forEach((v, part) => {
            if (v.own || !v.tops || !b.chunk || only && !only.has(b.chunk)) return;
            v.pts.forEach((p, i) => {
                if (v.e[i] !== 's' || !v.tops[i] || W.bare.has(`${b.id}/${part}/${i}`)) return;
                const q = v.pts[(i + 1) % v.pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
                if (l < 0.25) return;
                const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], [t0, t1] = v.tops[i], cap = s => t0 + (t1 - t0) * s / l - 0.2;
                const ground = s => W.height(p[0] + u[0] * s, p[1] + u[1] * s);
                const w = { p, q, l, u, n: [-u[1], u[0]], cap, ground, lines: [], chunk: b.chunk, next: null, last: null, holes: blocks(b.id, part, i) };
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
    w.lines.push({ y: s => Math.min(w.ground(s) + USUAL, w.cap(s)) });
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

const carries = w => w.lines.length > 0 && w.cap(w.l / 2) - w.ground(w.l / 2) > LOW + 0.2;

// The walls in the order in which the cable passes them; a gap in the row of up to 14 m is crossed in the air
function rows(list) {
    const rows = [], done = new Set();
    const follow = first => {
        let row = [], w = first;
        const end = () => { if (row.length) rows.push(row); row = []; };
        while (w && !done.has(w)) {
            done.add(w);
            if (carries(w)) {
                const last = row.at(-1);
                if (last && last.next !== w) {
                    const dx = w.p[0] - last.q[0], dz = w.p[1] - last.q[1], d = Math.hypot(dx, dz), along = o => (dx * o.u[0] + dz * o.u[1]) / d;
                    if (d > 14 || d > 0.4 && Math.min(along(w), along(last)) < 0.9) end();
                }
                row.push(w);
            }
            w = w.next;
        }
        if (row.length > 2 && row.at(-1).next === row[0]) row.closed = true;
        end();
    };
    for (const w of list) if (!w.last) follow(w);
    for (const w of list) if (!done.has(w)) {                 // all round a block: begin where nothing is in the way
        let o = w;
        for (let k = 0; k < 200 && o.next && !(carries(o) && o.holes.length === 0 && o.l > 2); k++) { o = o.next; if (o === w) break; }
        follow(o);
    }
    return rows;
}

// The places along a row where the height is chosen: at = [x, z] on the wall, n = outwards, d = distance from the one before
function places(row) {
    const list = [];
    row.forEach((w, k) => {
        const n = Math.max(1, Math.round(w.l / STEP)), before = row[k - 1] || row.closed && row.at(-1), after = row[k + 1] || row.closed && row[0];
        const bend = (o, a, b) => {                       // both walls share this corner: outwards for both
            const c = o ? 1 + w.n[0] * o.n[0] + w.n[1] * o.n[1] : 0;
            return o && c > 0.5 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.06 ? [(w.n[0] + o.n[0]) / c, (w.n[1] + o.n[1]) / c] : null;
        };
        const start = bend(before, before && before.q, w.p), end = bend(after, after && after.p, w.q);
        for (let i = start && k ? 1 : 0; i <= n; i++) {
            const t = i / n, at = [w.p[0] + (w.q[0] - w.p[0]) * t, w.p[1] + (w.q[1] - w.p[1]) * t], last = list.at(-1);
            list.push({ w, s: w.l * t, at, n: i === 0 && start || i === n && end || w.n, ground: w.ground(w.l * t), d: last ? Math.max(0.05, Math.hypot(at[0] - last.at[0], at[1] - last.at[1])) : 0, free: i === 0 });
        }
    });
    return list;
}

const blocked = (p, y) => {
    let c = y > p.w.cap(p.s) + 0.02 ? 30 : 0;
    for (const h of p.w.holes) if (p.s > h[0] && p.s < h[1] && y > h[2] && y < h[3]) c += 3 + 14 * Math.min(y - h[2], h[3] - y);
    return c;
};

// The heights: the cheapest way through all places, where it costs to leave the measured height, to climb and to cross a window
function heights(list, closed) {
    const N = list.length, from = new Uint8Array(N * LEVELS), y = (p, k) => p.ground + LOW + k * GRID;
    let cost = new Float64Array(LEVELS), next = new Float64Array(LEVELS);
    for (let i = 0; i < N; i++) {
        const p = list[i], o = list[i - 1], lines = p.w.lines.map(l => [l.y(p.s), l.seen ? 1 : 0.15]);
        const reach = i ? Math.min(LEVELS, Math.ceil(STEEP * p.d / GRID) + 1) : 0, rise = i ? p.ground - o.ground : 0;
        for (let k = 0; k < LEVELS; k++) {
            const h = y(p, k);
            let own = Infinity;
            for (const l of lines) { const e = (h - l[0]) * (h - l[0]); own = Math.min(own, l[1] * e / (1 + e)); }
            if (closed && (i === 0 || i === N - 1)) own = Math.abs(h - lines[0][0]) < GRID ? 0 : 50;
            own = own * STEP + blocked(p, h) * STEP;
            let best = i ? Infinity : 0;
            if (i) for (let m = Math.max(0, k - reach); m <= Math.min(LEVELS - 1, k + reach); m++) {
                const e = rise + (k - m) * GRID, c = cost[m] + STIFF * e * e / p.d;
                if (c < best) { best = c; from[i * LEVELS + k] = m; }
            }
            next[k] = best + own;
        }
        [cost, next] = [next, cost];
    }
    let k = cost.indexOf(Math.min(...cost));
    for (let i = N - 1; i >= 0; i--) { list[i].y = y(list[i], k); k = from[i * LEVELS + k]; }
    // round off the steps of the grid
    for (let turn = 0; turn < 12; turn++) for (let i = 1; i + 1 < N; i++) {
        const [a, p, b] = [list[i - 1], list[i], list[i + 1]], h = (a.y * b.d + b.y * p.d) / (p.d + b.d), m = p.y + (h - p.y) * 0.7;
        if (blocked(p, m) <= blocked(p, p.y)) p.y = m;
    }
}

// Works in steps, so that the pictures go on meanwhile. `only`: a set of blocks, for a part of the village
export function* cables(houses, W, skip, only) {
    const list = walls(houses, W, skip, only);
    yield;
    chain(list);
    yield;
    // a front without a cable between two that have one: the cable passes there as well, under the edge of a low roof
    for (const w of list) {
        if (!w.lines.length || !w.next || w.next.lines.length) continue;
        const gap = [];
        let o = w.next, far = 0;
        while (o && !o.lines.length && o !== w && far < 40 && o.cap(o.l / 2) - o.ground(o.l / 2) > LOW) { gap.push(o); far += o.l; o = o.next; }
        if (o && o.lines.length && o !== w) gap.forEach(usual);
    }
    const out = new Map(), stats = { walls: list.length, rows: 0, ends: 0, crossed: 0, metres: 0 };
    for (const row of rows(list)) {
        const P = places(row), length = P.reduce((a, p) => a + p.d, 0);
        if (length < 5) continue;                              // no loose pieces
        heights(P, row.closed);
        yield;
        stats.rows++; stats.metres += length;
        const put = (p, o, y) => [p.at[0] + p.n[0] * o, y, p.at[1] + p.n[1] * o];
        let far = 0;
        // the second, thinner cable hangs a little lower between the clamps
        const loose = s => 0.034 + 0.03 * Math.sin(s / 1.7 * Math.PI) ** 2 + 0.012 * Math.sin(s * 0.9);
        for (let i = 1; i < P.length; i++) {
            const a = P[i - 1], b = P[i];
            if (!out.has(b.w.chunk)) out.set(b.w.chunk, new Mesher());
            const M = out.get(b.w.chunk);
            if (blocked(b, b.y)) stats.crossed++;
            for (const [h, down] of [[0.017, () => 0], [0.009, loose]]) {
                const ya = a.y - down(far), yb = b.y - down(far + b.d);
                if (b.free && b.d > 0.06) {                      // to a house set back or forward, or through the air
                    const n = b.d > 2 ? 8 : 1, sag = b.d > 2 ? b.d * 0.018 : 0, A = put(a, 0.03, ya), B = put(b, 0.03, yb);
                    const mid = (t, e) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sag * 4 * t * (1 - t) + e, A[2] + (B[2] - A[2]) * t];
                    for (let k = 0; k < n; k++) {
                        const q = [mid(k / n, -h), mid((k + 1) / n, -h), mid((k + 1) / n, h), mid(k / n, h)];
                        M.quad(...q, O, O, O, O, DARK); M.quad(q[1], q[0], q[3], q[2], O, O, O, O, DARK);
                    }
                    continue;
                }
                const f = 0.012 + h * 1.6;                      // a rod: one side looks up, one looks down
                M.quad(put(a, f, ya), put(b, f, yb), put(b, 0.01, yb + h), put(a, 0.01, ya + h), O, O, O, O, DARK);
                M.quad(put(a, 0.01, ya - h), put(b, 0.01, yb - h), put(b, f, yb), put(a, f, ya), O, O, O, O, DARK);
            }
            far += b.d;
        }
        if (row.closed) continue;
        for (const p of [P[0], P.at(-1)]) {                         // both ends go into a small box on the wall
            const u = p.w.u, s = p === P[0] ? 0.09 : -0.09;
            out.get(p.w.chunk)?.box(p.at[0] + u[0] * s + p.w.n[0] * 0.05, p.y - 0.13, p.at[1] + u[1] * s + p.w.n[1] * 0.05, 0.16, 0.22, 0.1, 3, BOX, Math.atan2(-u[1], u[0]));
            stats.ends++;
        }
    }
    cables.stats = stats;
    return out;
}
