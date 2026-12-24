// Instruments, computed sample by sample in plain JavaScript. Each note is rendered once,
// every third semitone, and the music engine plays it back at the right pitch.

const TAU = Math.PI * 2;
const freq = m => 440 * Math.pow(2, (m - 69) / 12);

// Repeatable noise, so the drums sound the same on every device.
let seed = 1;
function rnd() {
    seed = (seed * 16807) % 2147483647;
    return seed / 1073741823.5 - 1;
}

// Band-limited sawtooth oscillator (polyBLEP).
function saw(f, sr, phase = 0) {
    let p = phase;
    const dt = f / sr;
    return (bend = 1) => {
        const d = dt * bend;
        p += d;
        if (p >= 1) p -= 1;
        let v = 2 * p - 1;
        if (p < d) { const t = p / d; v -= t + t - t * t - 1; }
        else if (p > 1 - d) { const t = (p - 1) / d; v -= t * t + t + t + 1; }
        return v;
    };
}

// State-variable filter. mode: 0 low-pass, 1 band-pass, 2 high-pass.
function svf(sr, mode = 0) {
    let a = 0, b = 0;
    return (x, fc, q = 0.7) => {
        const g = Math.tan(Math.PI * Math.min(fc, sr * 0.45) / sr), k = 1 / q;
        const h = (x - (g + k) * a - b) / (1 + g * (g + k));
        const bp = g * h + a, lp = g * bp + b;
        a = g * h + bp;
        b = g * bp + lp;
        return mode === 0 ? lp : mode === 1 ? bp : h;
    };
}

const attack = (t, a) => (t < a ? t / a : 1);

// Each instrument: seconds, sample rate, release time, and make(f, sr) -> (t) => sample.
const TONES = {
    bass: { len: 2.4, sr: 22050, rel: 0.06, make(f, sr) {
        const o = saw(f, sr), lp = svf(sr);
        return t => (lp(o(), 180 + f * 3 + 900 * Math.exp(-t * 9), 1.1) * 0.55 + Math.sin(TAU * f * t) * 0.6) * attack(t, 0.004) * (0.25 + 0.75 * Math.exp(-t * 1.6));
    } },
    ep: { len: 2.6, sr: 32000, rel: 0.25, make(f) {
        return t => {
            const m = Math.sin(TAU * f * t) * 1.3 * Math.exp(-t * 3);
            const tine = Math.sin(TAU * f * 7 * t) * 0.12 * Math.exp(-t * 14);
            return (Math.sin(TAU * f * t + m) + tine) * attack(t, 0.003) * Math.exp(-t * 1.9);
        };
    } },
    kalimba: { len: 1.8, sr: 32000, rel: 0.3, make(f, sr) {
        const n = svf(sr, 1);
        return t => (Math.sin(TAU * f * t) * Math.exp(-t * 3.4) + Math.sin(TAU * f * 2 * t) * 0.22 * Math.exp(-t * 6)
            + Math.sin(TAU * f * 5.4 * t) * 0.16 * Math.exp(-t * 22) + n(rnd(), 1800, 2) * 0.25 * Math.exp(-t * 120)) * attack(t, 0.002);
    } },
    bell: { len: 2.4, sr: 32000, rel: 0.4, make(f) {
        return t => {
            const m = Math.sin(TAU * f * 3.01 * t) * 1.1 * Math.exp(-t * 4);
            return (Math.sin(TAU * f * t + m) * 0.8 + Math.sin(TAU * f * 2.003 * t) * 0.25 * Math.exp(-t * 3)) * attack(t, 0.002) * Math.exp(-t * 2.6);
        };
    } },
    flute: { len: 2.6, sr: 32000, rel: 0.16, make(f, sr) {
        const n = svf(sr, 1);
        let p = 0;
        return t => {
            const vib = 1 + 0.0045 * Math.sin(TAU * 5.1 * t) * Math.min(1, Math.max(0, (t - 0.18) * 3));
            p += TAU * f * vib / sr;
            const breath = n(rnd(), f * 2, 3) * (0.05 + 0.25 * Math.exp(-t * 28));
            return (Math.sin(p) + 0.26 * Math.sin(2 * p) + 0.13 * Math.sin(3 * p) + 0.05 * Math.sin(4 * p) + breath) * attack(t, 0.035) * (0.72 + 0.28 * Math.exp(-t * 3));
        };
    } },
    saw: { len: 2.6, sr: 32000, rel: 0.14, make(f, sr) {
        const os = [saw(f * 0.9955, sr, 0.1), saw(f, sr, 0.45), saw(f * 1.0052, sr, 0.8)], lp = svf(sr);
        return t => {
            const vib = 1 + 0.004 * Math.sin(TAU * 5.4 * t) * Math.min(1, Math.max(0, (t - 0.22) * 3));
            return lp(os[0](vib) + os[1](vib) + os[2](vib), 1500 + f * 1.6 + 2600 * Math.exp(-t * 7), 0.8) * attack(t, 0.008) * (0.7 + 0.3 * Math.exp(-t * 4));
        };
    } },
    synth: { len: 0.9, sr: 32000, rel: 0.12, make(f, sr) {
        const a = saw(f * 0.997, sr, 0.2), b = saw(f * 1.003, sr, 0.7), lp = svf(sr);
        return t => lp(a() + b(), 350 + f + 3600 * Math.exp(-t * 13), 1.4) * attack(t, 0.003) * Math.exp(-t * 5.5);
    } },
    pizz: { len: 1, sr: 32000, rel: 0.15, make(f, sr) {
        const a = saw(f, sr, 0.3), lp = svf(sr);
        return t => (lp(a(), 500 + f * 1.2 + 3000 * Math.exp(-t * 30), 1) * 0.8 + Math.sin(TAU * f * t) * 0.5) * attack(t, 0.003) * Math.exp(-t * 6);
    } },
    pad: { len: 3.6, sr: 22050, rel: 0.5, stereo: true, make(f, sr, side) {
        const det = side ? [0.9935, 1.0021, 1.0074] : [0.9921, 0.9984, 1.0062];
        const os = det.map((d, i) => saw(f * d, sr, (i * 0.37 + side * 0.21) % 1)), lp = svf(sr);
        return t => lp(os[0]() + os[1]() + os[2](), 700 + 350 * Math.sin(t * 1.3 + side), 0.7) * Math.min(1, t / 0.35);
    } },
};

const DRUMS = {
    k: { len: 0.45, make(sr) {
        let p = 0;
        return t => { p += TAU * (46 + 130 * Math.exp(-t * 34)) / sr; return Math.sin(p) * Math.exp(-t * 8) + rnd() * 0.25 * Math.exp(-t * 300); };
    } },
    s: { len: 0.32, make(sr) {
        const hp = svf(sr, 2);
        return t => hp(rnd(), 1400) * 0.75 * Math.exp(-t * 17) + Math.sin(TAU * 185 * t) * 0.6 * Math.exp(-t * 24);
    } },
    c: { len: 0.3, make(sr) {
        const bp = svf(sr, 1);
        return t => bp(rnd(), 1500, 1.3) * (t < 0.03 ? Math.exp(-(t % 0.01) * 260) : Math.exp(-(t - 0.03) * 20));
    } },
    r: { len: 0.1, make: () => t => (Math.sin(TAU * 1720 * t) + Math.sin(TAU * 1120 * t) * 0.7) * Math.exp(-t * 60) },
    h: { len: 0.07, make(sr) { const hp = svf(sr, 2); return t => hp(rnd(), 8000) * Math.exp(-t * 70); } },
    o: { len: 0.35, make(sr) { const hp = svf(sr, 2); return t => hp(rnd(), 7500) * Math.exp(-t * 13); } },
    a: { len: 0.09, make(sr) { const bp = svf(sr, 1); return t => bp(rnd(), 6500, 1) * Math.min(1, t / 0.015) * Math.exp(-t * 45); } },
    t: { len: 0.4, make(sr) {
        let p = 0;
        return t => { p += TAU * (105 + 60 * Math.exp(-t * 18)) / sr; return Math.sin(p) * Math.exp(-t * 10); };
    } },
    crash: { len: 2, make(sr) { const hp = svf(sr, 2); return t => hp(rnd(), 4500) * (Math.exp(-t * 2.6) * 0.7 + Math.exp(-t * 18) * 0.5); } },
    // Not part of the songs: a tile breaking, and a foot landing on the bridge.
    crack: { len: 0.5, make(sr) {
        const bp = svf(sr, 1), lp = svf(sr);
        let hold = 0;
        return t => { if (rnd() > 0.985) hold = rnd(); return bp(hold + rnd() * 0.3, 900 * Math.exp(-t * 3) + 200, 1.2) * Math.exp(-t * 9) + lp(rnd(), 120) * 3 * Math.exp(-t * 14); };
    } },
    foot: { len: 0.16, make(sr) { const lp = svf(sr); return t => (lp(rnd(), 380) * 1.6 + Math.sin(TAU * 88 * t)) * Math.exp(-t * 32); } },
    fall: { len: 1.6, make(sr) { const bp = svf(sr, 1); return t => bp(rnd(), 1600 * Math.exp(-t * 1.6) + 120, 2) * Math.min(1, t * 4) * Math.exp(-t * 1.2); } },
};

function finish(data, sr) {
    let peak = 1e-6;
    for (const ch of data) for (const v of ch) peak = Math.max(peak, Math.abs(v));
    for (const ch of data) {
        const n = ch.length, tail = Math.floor(sr * 0.02);
        for (let i = 0; i < n; i++) ch[i] *= (i > n - tail ? (n - i) / tail : 1) / peak;
    }
    return { data, sr };
}

const cache = new Map();

// -> { data: [Float32Array, ...], sr, rate, rel }
export function sample(inst, m = 0) {
    const tone = TONES[inst], d = DRUMS[inst];
    const root = tone ? Math.round(m / 3) * 3 : 0;
    const key = inst + root;
    let s = cache.get(key);
    if (!s) {
        const sr = tone ? tone.sr : 44100;
        const n = Math.floor((tone || d).len * sr);
        const chans = [];
        for (let c = 0; c < (tone && tone.stereo ? 2 : 1); c++) {
            seed = 1234 + c;
            const f = tone ? tone.make(freq(root), sr, c) : d.make(sr);
            const buf = new Float32Array(n);
            for (let i = 0; i < n; i++) buf[i] = f(i / sr);
            chans.push(buf);
        }
        s = finish(chans, sr);
        s.key = key;
        cache.set(key, s);
    }
    return { s, rate: tone ? Math.pow(2, (m - root) / 12) : 1, rel: tone ? tone.rel : 0 };
}

export const isDrum = inst => !!DRUMS[inst];

// Impulse response for the reverb: soft stereo noise that gets darker as it fades.
export function reverbIR(sr, seconds = 2.4) {
    const n = Math.floor(sr * seconds);
    seed = 77;
    return [0, 1].map(() => {
        const buf = new Float32Array(n);
        let lp = 0;
        for (let i = 0; i < n; i++) {
            const t = i / sr;
            lp += (rnd() - lp) * (0.12 + 0.6 * Math.exp(-t * 3));
            buf[i] = lp * Math.exp(-t * 2.7) * Math.min(1, t / 0.012);
        }
        return buf;
    });
}
