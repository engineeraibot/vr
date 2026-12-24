// Kitchen sounds and a music-box waltz, synthesized with the Web Audio API.
// The melody is an original composition.

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function noteFreq(n) {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
    if (!m) return 0;
    const s = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    const midi = (parseInt(m[3], 10) + 1) * 12 + s;
    return 440 * Math.pow(2, (midi - 69) / 12);
}

// "C5:2 -:2 x:1" -> [[freq|0|'x', sixteenths], ...]
function seq(str) {
    return str.trim().split(/\s+/).map(tok => {
        const [n, d] = tok.split(':');
        const len = parseFloat(d);
        if (n === '-') return [0, len];
        if (n === 'x') return ['x', len];
        return [noteFreq(n), len];
    });
}

const TRACKS = {
    waltz: {
        bpm: 96,
        voices: [
            { wave: 'sine', vol: 0.2, notes: seq(`
                E5:4 G5:4 C6:4 B5:6 A5:2 G5:4 A5:4 F5:4 A5:4 G5:8 -:4
                D5:4 F5:4 B5:4 A5:6 G5:2 F5:4 E5:4 G5:4 E5:4 D5:8 -:4
                E5:4 G5:4 C6:4 D6:6 C6:2 A5:4 F5:4 A5:4 C6:4 B5:8 G5:4
                A5:4 F5:4 D5:4 G5:4 E5:4 C5:4 D5:4 B4:4 D5:4 C5:8 -:4`) },
            { wave: 'triangle', vol: 0.13, notes: seq(`
                C3:4 G3:4 G3:4 E3:4 G3:4 G3:4 F3:4 A3:4 A3:4 C3:4 G3:4 E3:4
                G2:4 F3:4 F3:4 D3:4 F3:4 F3:4 C3:4 G3:4 G3:4 G2:4 F3:4 D3:4
                C3:4 G3:4 G3:4 D3:4 A3:4 A3:4 F3:4 A3:4 A3:4 G2:4 F3:4 D3:4
                F3:4 A3:4 A3:4 E3:4 G3:4 G3:4 G2:4 F3:4 F3:4 C3:4 G3:4 -:4`) },
        ],
    },
    watched: {
        bpm: 120,
        voices: [
            { wave: 'triangle', vol: 0.3, notes: seq('A2:1 -:3 A2:1 -:3 A2:1 -:3 A#2:1 -:3') },
            { wave: 'sine', vol: 0.07, notes: seq('E5:1 -:7 D#5:1 -:7') },
        ],
    },
};

function pulseWave(ctx, duty) {
    const n = 64;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) {
        real[k] = Math.sin(2 * Math.PI * k * duty) / (k * Math.PI);
        imag[k] = (1 - Math.cos(2 * Math.PI * k * duty)) / (k * Math.PI);
    }
    return ctx.createPeriodicWave(real, imag);
}

export class Sound {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.track = null;
        this.tempo = 1;
    }

    unlock() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            const ctx = this.ctx = new AC();
            this.master = ctx.createGain();
            this.master.gain.value = this.muted ? 0 : 0.6;
            this.master.connect(ctx.destination);
            this.sfxBus = ctx.createGain();
            this.sfxBus.gain.value = 0.9;
            this.sfxBus.connect(this.master);
            this.musicBus = ctx.createGain();
            this.musicBus.gain.value = 0.55;
            this.musicBus.connect(this.master);
            this.waves = { pulse25: pulseWave(ctx, 0.25), pulse50: pulseWave(ctx, 0.5), pulse12: pulseWave(ctx, 0.125) };
            const len = ctx.sampleRate;
            this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = this.noiseBuf.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.master) this.master.gain.value = this.muted ? 0 : 0.6;
        return this.muted;
    }

    osc(freq, t, dur, { wave = 'pulse50', vol = 0.15, to = null, bus = this.sfxBus, attack = 0.004 } = {}) {
        const ctx = this.ctx;
        const o = ctx.createOscillator();
        if (this.waves[wave]) o.setPeriodicWave(this.waves[wave]);
        else o.type = wave;
        o.frequency.setValueAtTime(freq, t);
        if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + attack);
        g.gain.setValueAtTime(vol, t + Math.max(attack, dur * 0.6));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(bus);
        o.start(t);
        o.stop(t + dur + 0.02);
    }

    noise(t, dur, { vol = 0.2, freq = 2000, q = 0.8, bus = this.sfxBus } = {}) {
        const ctx = this.ctx;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = freq;
        f.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f).connect(g).connect(bus);
        src.start(t, Math.random() * 0.5);
        src.stop(t + dur + 0.02);
    }

    arp(t, notes, step, opts) {
        notes.forEach((n, i) => this.osc(typeof n === 'number' ? n : noteFreq(n), t + i * step, step * 1.1, opts));
    }

    play(name) {
        if (!this.ctx) return;
        const t = this.ctx.currentTime + 0.01;
        const fn = SFX[name];
        if (fn) fn(this, t);
    }

    music(name) {
        if (!this.ctx) return;
        this.stopMusic();
        const def = TRACKS[name];
        if (!def) return;
        const gain = this.ctx.createGain();
        gain.gain.value = 1;
        gain.connect(this.musicBus);
        const start = this.ctx.currentTime + 0.08;
        this.track = { name, def, gain, voices: def.voices.map(v => ({ ...v, i: 0, time: start })) };
        this.tempo = 1;
    }

    stopMusic() {
        if (!this.track || !this.ctx) return;
        const g = this.track.gain;
        g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
        setTimeout(() => g.disconnect(), 400);
        this.track = null;
    }

    pauseMusic(paused) {
        if (this.musicBus) this.musicBus.gain.setTargetAtTime(paused ? 0 : 0.55, this.ctx.currentTime, 0.03);
    }

    update() {
        const tr = this.track;
        if (!tr || !this.ctx) return;
        const now = this.ctx.currentTime;
        const horizon = now + 0.25;
        const sixteenth = 60 / tr.def.bpm / 4 / this.tempo;
        for (const v of tr.voices) {
            if (v.time < now - 0.1) v.time = now + 0.02; // tab was hidden: skip ahead
            while (v.time < horizon) {
                const [f, len] = v.notes[v.i];
                const dur = len * sixteenth;
                if (f === 'x') this.noise(v.time, 0.05, { vol: v.vol * 2, freq: 7000, q: 0.5, bus: tr.gain });
                else if (f > 0) this.osc(f, v.time, dur * 0.92, { wave: v.wave, vol: v.vol, bus: tr.gain, attack: 0.006 });
                v.time += dur;
                v.i = (v.i + 1) % v.notes.length;
            }
        }
    }
}

// A big low voice: detuned tones gliding between pitches.
function voice(s, t, notes, step, vol = 0.32) {
    for (let i = 0; i < notes.length - 1; i++) {
        for (const d of [1, 1.012]) {
            s.osc(notes[i] * d, t + i * step, step * 1.15, { wave: 'pulse25', to: notes[i + 1] * d, vol: vol * 0.45, attack: 0.05 });
            s.osc(notes[i] * d * 2, t + i * step, step * 1.15, { wave: 'triangle', to: notes[i + 1] * d * 2, vol: vol * 0.5, attack: 0.05 });
        }
    }
}

const SFX = {
    step: (s, t) => s.noise(t, 0.04, { vol: 0.06, freq: 900 }),
    jump: (s, t) => s.osc(280, t, 0.2, { wave: 'sine', to: 620, vol: 0.16 }),
    land: (s, t) => s.osc(170, t, 0.1, { wave: 'triangle', to: 80, vol: 0.3 }),
    boing: (s, t) => { for (let i = 0; i < 4; i++) s.osc(150 + i * 60, t + i * 0.07, 0.1, { wave: 'triangle', to: 420 + i * 60, vol: 0.32 - i * 0.06 }); },
    steam: (s, t) => { s.noise(t, 1.2, { vol: 0.16, freq: 3200, q: 0.4 }); s.osc(330, t, 0.9, { wave: 'sine', to: 760, vol: 0.09 }); },
    crumb: (s, t) => s.arp(t, ['E6', 'G6', 'C7', 'E7'], 0.07, { wave: 'sine', vol: 0.2 }),
    open: (s, t) => s.arp(t, ['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'], 0.11, { wave: 'triangle', vol: 0.26 }),
    pea: (s, t) => s.osc(110, t, 0.7, { wave: 'triangle', to: 160, vol: 0.2, attack: 0.2 }),
    bonk: (s, t) => { s.osc(420, t, 0.16, { wave: 'triangle', to: 120, vol: 0.4 }); s.noise(t, 0.06, { vol: 0.14, freq: 700 }); },
    splash: (s, t) => { s.noise(t, 0.6, { vol: 0.35, freq: 1100, q: 0.5 }); s.osc(500, t + 0.05, 0.25, { wave: 'sine', to: 140, vol: 0.2 }); },
    fall: (s, t) => s.osc(900, t, 1.1, { wave: 'sine', to: 160, vol: 0.14 }),
    hmm: (s, t) => voice(s, t, [78, 86, 72], 0.55),
    look: (s, t) => { s.osc(147, t, 0.9, { wave: 'triangle', to: 139, vol: 0.3, attack: 0.1 }); s.osc(208, t, 0.9, { wave: 'triangle', to: 196, vol: 0.18, attack: 0.1 }); },
    aha: (s, t) => voice(s, t, [80, 150, 118], 0.24, 0.42),
    slap: (s, t) => {
        s.osc(95, t, 0.5, { wave: 'triangle', to: 32, vol: 0.85 });
        s.noise(t, 0.25, { vol: 0.5, freq: 260, q: 0.4 });
        for (let i = 0; i < 4; i++) s.osc(1900 + i * 310, t + 0.05 + i * 0.05, 0.07, { wave: 'sine', vol: 0.05 }); // rattling china
    },
    phew: (s, t) => s.arp(t, ['G5', 'E5'], 0.12, { wave: 'sine', vol: 0.13 }),
    win: (s, t) => {
        s.arp(t, ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'], 0.12, { wave: 'triangle', vol: 0.24 });
        s.arp(t, ['C3', 'G3', 'C4', 'E4'], 0.24, { wave: 'triangle', vol: 0.25 });
        s.osc(noteFreq('C6'), t + 0.95, 1.2, { wave: 'sine', vol: 0.2 });
    },
    pause: (s, t) => s.arp(t, ['E5', 'C5'], 0.09, { wave: 'sine', vol: 0.15 }),
};
