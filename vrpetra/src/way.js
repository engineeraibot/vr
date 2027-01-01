// The shortest way on foot between two places of the village, along the centre lines of its streets, and what to say at each
// turn. No drawing here: src/finder.js shows it. Points are [x, z] in metres, as in world.js.

const SNAP = 1.2;                                   // an end of a street this close to another one joins it
const SLOW = { primary: 1.5, secondary: 1.25, track: 1.25, unknown: 1.15, path: 1.15, service: 1.1, steps: 1.3 };      // the others are nicer to walk
const OFF = 2;                                      // a metre away from the lines counts as two: it may not be possible there
const TURN = 0.6, BEND = 9;                         // radians that count as a turn, looking this many metres back and ahead
const { hypot, min, max, atan2, sin, cos, abs } = Math;

const turned = (a, b) => atan2(sin(b - a), cos(b - a));
// Nearest point of the line from a to b: [part of the way along it, distance]
function onto([px, pz], [ax, az], [bx, bz]) {
    const dx = bx - ax, dz = bz - az, k = min(1, max(0, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
    return [k, hypot(px - ax - dx * k, pz - az - dz * k)];
}
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

export class Streets {
    // streets: [{ pts, name, kind }]; solid(a, b): how many metres of the line between two places lie in houses
    constructor(streets, solid = () => 0) {
        this.solid = solid;
        this.nodes = []; this.links = []; this.edges = [];
        const index = new Map(), node = p => {
            const key = `${Math.round(p[0] * 20)},${Math.round(p[1] * 20)}`;
            if (!index.has(key)) { index.set(key, this.nodes.length); this.nodes.push(p); this.links.push([]); }
            return index.get(key);
        };
        let pieces = [];
        for (const s of streets) for (let i = 0; i + 1 < s.pts.length; i++) pieces.push({ a: s.pts[i], b: s.pts[i + 1], name: s.name, kind: s.kind });
        // ends that stop just short of the side of another street
        for (const s of streets) for (const end of [s.pts[0], s.pts[s.pts.length - 1]]) {
            pieces = pieces.flatMap(q => {
                const [k, d] = onto(end, q.a, q.b), l = hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
                if (d > SNAP || k * l < 0.1 || (1 - k) * l < 0.1) return [q];
                return [{ ...q, b: end }, { ...q, a: end }];
            });
        }
        for (const { a, b, name, kind } of pieces) {
            const from = node(a), to = node(b);
            if (from === to) continue;
            const long = hypot(b[0] - a[0], b[1] - a[1]), edge = { from, to, long, cost: long * (SLOW[kind] || 1), name, kind, id: this.edges.length };
            this.edges.push(edge);
            this.links[from].push(edge); this.links[to].push(edge);
        }
        this.whole();
    }

    // Keeps the net that hangs together; a loose end cannot be walked to
    whole() {
        const seen = new Int32Array(this.nodes.length).fill(-1), sizes = [];
        for (let i = 0; i < seen.length; i++) {
            if (seen[i] >= 0) continue;
            const todo = [i]; let n = 0;
            seen[i] = sizes.length;
            while (todo.length) { const a = todo.pop(); for (const e of this.links[a]) { n += e.long; const b = e.from === a ? e.to : e.from; if (seen[b] < 0) { seen[b] = sizes.length; todo.push(b); } } }
            sizes.push(n);
        }
        const main = sizes.indexOf(max(...sizes));
        this.edges = this.edges.filter(e => seen[e.from] === main);
    }

    // Where one can step onto a street from a place, the nearest first. `name`: the street of an address goes first
    doors(p, name, spare = 8) {
        const all = this.edges.map(e => { const [k, d] = onto(p, this.nodes[e.from], this.nodes[e.to]); return { e, k, d }; }).sort((a, b) => a.d - b.d);
        // a house in between counts as a long way round
        const near = all.filter(q => q.d < all[0].d + 15).slice(0, 24);
        for (const q of near) q.d += 8 * this.solid(p, mix(this.nodes[q.e.from], this.nodes[q.e.to], q.k));
        near.sort((a, b) => a.d - b.d);
        const own = name && near.find(q => q.e.name === name);
        if (own && own.d < near[0].d + 12) return [own];
        return near.filter(q => q.d < near[0].d + spare).slice(0, 8);
    }

    // How far every corner is from a place. It is kept, for the next way from the same place
    spread(start) {
        if (this.last && hypot(this.last.start[0] - start[0], this.last.start[1] - start[1]) < 0.01) return this.last;
        const A = this.doors(start), n = this.nodes.length, best = new Float64Array(n).fill(Infinity), from = new Array(n).fill(null), open = new Set();
        for (const { e, k, d } of A) for (const [i, part] of [[e.from, k], [e.to, 1 - k]]) {
            const c = d * OFF + part * e.cost;
            if (c < best[i]) { best[i] = c; from[i] = { door: { e, k } }; open.add(i); }
        }
        while (open.size) {
            let a = -1;
            for (const i of open) if (a < 0 || best[i] < best[a]) a = i;
            open.delete(a);
            for (const e of this.links[a]) {
                const b = e.from === a ? e.to : e.from, c = best[a] + e.cost;
                if (c < best[b] - 1e-9) { best[b] = c; from[b] = { node: a, e }; open.add(b); }
            }
        }
        return this.last = { start, A, best, from };
    }

    // The way from a place to another, or null if there is none. `street`: the one in the address of the second
    find(start, end, street) {
        const { A, best, from } = this.spread(start), B = this.doors(end, street);
        let goal = null;
        for (const { e, k, d } of B) {
            for (const [i, part] of [[e.from, k], [e.to, 1 - k]]) { const c = best[i] + part * e.cost + d * OFF; if (!goal || c < goal.c) goal = { c, i, e, k }; }
            const same = A.find(q => q.e === e);      // both on the same piece of street
            if (same) { const c = same.d * OFF + abs(same.k - k) * e.cost + d * OFF; if (!goal || c <= goal.c) goal = { c, e, k, same }; }
        }
        if (!goal || goal.c === Infinity) return null;
        const at = (e, k) => mix(this.nodes[e.from], this.nodes[e.to], k), pts = [end, at(goal.e, goal.k)], names = ['', goal.e.name], forks = [false, false];
        if (goal.same) { pts.push(at(goal.same.e, goal.same.k)); forks.push(false); } else {
            for (let i = goal.i; ;) {
                pts.push(this.nodes[i]); forks.push(this.links[i].length > 2);
                const f = from[i];
                if (f.door) { pts.push(at(f.door.e, f.door.k)); names.push(f.door.e.name); forks.push(false); break; }
                names.push(f.e.name);
                i = f.node;
            }
        }
        pts.push(start); names.push(''); forks.push(false);
        return new Way(pts.reverse(), names.reverse(), forks.reverse());
    }
}

export class Way {
    constructor(pts, names, forks) {
        // points in the same place count once
        this.pts = [pts[0]]; this.names = []; this.forks = [false]; this.at = [0];
        for (let i = 1; i < pts.length; i++) {
            const a = this.pts[this.pts.length - 1], l = hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
            if (l < 0.05) { this.forks[this.forks.length - 1] ||= forks[i]; continue; }
            this.pts.push(pts[i]); this.names.push(names[i - 1]); this.forks.push(forks[i]); this.at.push(this.at[this.at.length - 1] + l);
        }
        if (this.pts.length === 1) { this.pts.push(this.pts[0]); this.names.push(''); this.forks.push(false); this.at.push(0); }
        this.long = this.at[this.at.length - 1];
        this.steps = this.turns();
    }

    piece(s) { let i = 0; while (i < this.pts.length - 2 && this.at[i + 1] <= s) i++; return i; }

    // The point s metres along it
    point(s) {
        const i = this.piece(s), l = this.at[i + 1] - this.at[i];
        return mix(this.pts[i], this.pts[i + 1], l ? min(1, max(0, (s - this.at[i]) / l)) : 0);
    }

    // Direction there, clockwise from north, looking `far` metres ahead
    course(s, far = 6) {
        const a = this.point(s), b = this.point(min(this.long, s + far)), d = hypot(b[0] - a[0], b[1] - a[1]);
        if (d > 0.3) return atan2(b[0] - a[0], a[1] - b[1]);
        const c = this.point(max(0, s - far));
        return atan2(b[0] - c[0], c[1] - b[1]);
    }

    street(s) { return this.names[this.piece(s)] || ''; }

    // The corners where one has to be told: { s, turn: 'left' | 'right' | 'half left' | 'half right', name }
    turns() {
        const out = [];
        for (let i = 1; i + 1 < this.pts.length; i++) {
            const s = this.at[i];
            if (s < 5 || this.long - s < 8) continue;
            const before = this.course(max(0, s - BEND), min(BEND, s)), after = this.course(s, BEND), by = turned(before, after);
            if (abs(by) < TURN || !this.forks[i] && abs(by) < 1.1) continue;
            const last = out[out.length - 1], k = abs(by);
            const step = { s, by, turn: (k < 1 ? 'half ' : '') + (by < 0 ? 'left' : 'right'), name: this.street(min(this.long, s + BEND)) };
            if (last && s - last.s < 11 && last.by * by > 0) { if (k > abs(last.by)) out[out.length - 1] = step; continue; }      // one corner in several pieces
            out.push(step);
        }
        return out;
    }

    // Where a position belongs on the way: { s, off }. `near` is where one was before: of two streets side by side it is that one
    match(p, near = null) {
        let best = null;
        for (let i = 0; i + 1 < this.pts.length; i++) {
            const [k, off] = onto(p, this.pts[i], this.pts[i + 1]), s = this.at[i] + k * (this.at[i + 1] - this.at[i]);
            const score = off + (near === null ? 0 : max(0, abs(s - near) - 15) * 0.15);
            if (!best || score < best.score) best = { s, off, score };
        }
        return best;
    }
}
