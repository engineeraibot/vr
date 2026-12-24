// The rules: how well a step was timed, streaks, score and how solid the bridge is.
// No rendering or sound in here, so it can be tested on its own.

export const TIMING = {
    relaxed: { label: 'Relaxed', window: 1.3, loss: 0.6, stray: 0, score: 0.8 },
    normal: { label: 'Normal', window: 1, loss: 1, stray: 1.5, score: 1 },
    strict: { label: 'Strict', window: 0.7, loss: 1.4, stray: 4, score: 1.3 },
};
const GRADES = [
    { id: 'perfect', win: 0.065, pts: 100, acc: 1, heal: 3 },
    { id: 'great', win: 0.115, pts: 70, acc: 0.8, heal: 2 },
    { id: 'ok', win: 0.18, pts: 40, acc: 0.5, heal: 0.8 },
];
const HOP_WINDOW = 1.4;             // hops are harder to time, so they get more room
export const STREAK_PER_MULT = 8;
export const MAX_MULT = 4;
export const AURORA_ORBS = 3;       // orbs needed to light the aurora
export const AURORA_BEATS = 16;

export class Run {
    constructor(notes, level = 'normal', { practice = false, spb = 0.6 } = {}) {
        this.rules = TIMING[level] || TIMING.normal;
        this.notes = notes.map(n => ({ ...n, grade: null, err: 0, at: 0, soft: null }));
        this.practice = practice;
        this.spb = spb;
        this.next = 0;              // first note that is not finished yet
        this.score = 0;
        this.streak = 0;
        this.best = 0;
        this.energy = 70;           // how solid the bridge is, 0..100
        this.acc = 0;
        this.counts = { perfect: 0, great: 0, ok: 0, miss: 0 };
        this.charge = 0;
        this.auroraUntil = -1;
        this.lastHit = -9;
        this.failed = false;
    }

    window(n) { return GRADES[2].win * this.rules.window * (n.kind === 'hop' ? HOP_WINDOW : 1); }
    get mult() { return Math.min(MAX_MULT, 1 + Math.floor(this.streak / STREAK_PER_MULT)); }
    aurora(t) { return t < this.auroraUntil; }

    // kind: 'step', 'hop' or 'any' (a tap, which does for both).
    hit(kind, t) {
        let best = null, bestD = Infinity;
        for (let i = this.next; i < this.notes.length; i++) {
            const n = this.notes[i];
            if (n.t - t > 1) break;
            if (n.grade) continue;
            let d = Math.abs(t - n.t);
            if (d > this.window(n)) continue;
            if (kind === 'hop' && n.kind === 'hop') d -= 1; // a hop always prefers a hop
            if (d < bestD) { best = n; bestD = d; }
        }
        if (!best) {
            // The bounce after a good step is not a second step.
            if (t - this.lastHit < 0.22) return null;
            if (!this.practice && this.rules.stray && !this.aurora(t)) this.drain(this.rules.stray);
            return { type: 'stray' };
        }
        const err = t - best.t;
        if (kind === 'step' && best.kind === 'hop') {
            // The push-off of a hop feels like a step first. Wait for the hop itself; if it was
            // too small to notice, the step still counts a little when the window closes.
            if (best.soft === null) best.soft = err;
            return { type: 'soft', note: best };
        }
        const scale = this.rules.window * (best.kind === 'hop' ? HOP_WINDOW : 1);
        const g = GRADES.find(x => Math.abs(err) <= x.win * scale) || GRADES[2];
        return this.award(best, g, err, t);
    }

    award(n, g, err, t) {
        n.grade = g.id;
        n.err = err;
        n.at = t;
        this.lastHit = t;
        this.streak++;
        this.best = Math.max(this.best, this.streak);
        this.counts[g.id]++;
        this.acc += g.acc;
        const pts = Math.round(g.pts * this.mult * (this.aurora(t) ? 2 : 1) * this.rules.score * (n.kind === 'hop' ? 2 : 1));
        this.score += pts;
        this.energy = Math.min(100, this.energy + g.heal * (n.kind === 'hop' ? 2 : 1));
        return { type: 'hit', note: n, grade: g.id, err, pts };
    }

    // Call every frame. Returns the notes that were just missed (or rescued by a small hop).
    update(t) {
        const out = [];
        while (this.next < this.notes.length) {
            const n = this.notes[this.next];
            if (n.grade) { this.next++; continue; }
            if (t - n.t <= this.window(n)) break;
            this.next++;
            if (n.soft !== null) { out.push(this.award(n, GRADES[2], n.soft, t)); continue; }
            n.grade = 'miss';
            n.at = t;
            this.counts.miss++;
            const lost = this.streak;
            this.streak = 0;
            if (!this.practice && !this.aurora(t)) this.drain((n.kind === 'hop' ? 13 : 9) * this.rules.loss);
            out.push({ type: 'miss', note: n, lost });
        }
        return out;
    }

    drain(v) {
        this.energy = Math.max(0, this.energy - v);
        if (this.energy <= 0) this.failed = true;
    }

    // Returns true when this orb lights the aurora.
    orb(t) {
        this.score += 150;
        if (this.aurora(t)) return false;
        if (++this.charge < AURORA_ORBS) return false;
        this.charge = 0;
        this.auroraUntil = t + AURORA_BEATS * this.spb;
        return true;
    }

    // True if a hop is due around time t, so the motion sensor should look for one.
    hopNear(t) {
        for (let i = this.next; i < this.notes.length && this.notes[i].t < t + 0.45; i++) {
            if (this.notes[i].kind === 'hop' && !this.notes[i].grade) return true;
        }
        return false;
    }

    get accuracy() { return this.notes.length ? this.acc / this.notes.length : 0; }
    get stars() {
        const a = this.accuracy;
        return a >= 0.93 ? 5 : a >= 0.83 ? 4 : a >= 0.7 ? 3 : a >= 0.5 ? 2 : 1;
    }
}

// How late the steps are on average, from their raw times (seconds) against a steady beat.
// Averages on a circle, and expects a delay between -0.1 s and the rest of the beat.
export function measureDelay(times, spb) {
    if (times.length < 8) return null;
    let x = 0, y = 0;
    for (const t of times) { const a = t / spb * Math.PI * 2; x += Math.cos(a); y += Math.sin(a); }
    const steady = Math.hypot(x, y) / times.length;
    if (steady < 0.6) return null; // too uneven to trust
    let d = Math.atan2(y, x) / (Math.PI * 2) * spb;
    if (d < -0.1) d += spb;
    return d;
}
