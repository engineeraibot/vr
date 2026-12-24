// All sound is synthesized with the Web Audio API: effects, original music and the calls of
// the sea creatures, which are placed in 3D so you can hear where they are.

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function noteFreq(n) {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
    if (!m) return 0;
    const s = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 440 * Math.pow(2, ((parseInt(m[3], 10) + 1) * 12 + s - 69) / 12);
}

// "C5:2 -:2 x:1" -> [[freq|0|'x', sixteenths], ...]
function seq(str) {
    return str.trim().split(/\s+/).map(tok => {
        const [n, d] = tok.split(':');
        return [n === '-' ? 0 : n === 'x' ? 'x' : noteFreq(n), parseFloat(d)];
    });
}

const TRACKS = {
    // Slow, floating harp over long bass notes. The drums only come in when you are hunted.
    dive: {
        bpm: 84,
        voices: [
            { wave: 'bell', vol: 0.12, ring: 3, notes: seq(`
                D4:2 A4:2 F4:2 C5:2 A4:2 E5:4 -:2   D4:2 A4:2 F4:2 C5:2 G5:2 E5:4 -:2
                Bb3:2 F4:2 D4:2 A4:2 F4:2 C5:4 -:2  C4:2 G4:2 E4:2 Bb4:2 D5:2 G4:4 -:2
                D4:2 F4:2 A4:2 E5:2 F5:2 C5:4 -:2   G3:2 D4:2 Bb4:2 F4:2 A4:2 D5:4 -:2
                Bb3:2 D4:2 F4:2 A4:2 C5:2 F5:4 -:2  A3:2 E4:2 G4:2 C#5:2 E5:6 -:2`) },
            { wave: 'triangle', vol: 0.2, ring: 1, notes: seq(`
                D2:12 A2:4 D2:12 F2:4 Bb1:12 F2:4 C2:12 G2:4 D2:12 A2:4 G2:12 D2:4 Bb1:12 F2:4 A1:12 E2:4`) },
            { wave: 'noise', vol: 0.05, danger: true, notes: seq('x:2 x:1 x:1 x:2 x:2 '.repeat(16)) },
            { wave: 'triangle', vol: 0.3, danger: true, ring: 0.6, notes: seq('D2:2 -:2 D2:1 D2:1 -:2 '.repeat(16)) },
        ],
    },
    sun: {
        bpm: 132,
        voices: [
            { wave: 'bell', vol: 0.12, ring: 2, notes: seq(`
                D5:1 F#5:1 A5:1 D6:1 A5:1 F#5:1 E5:1 G5:1 B5:1 E6:1 B5:1 G5:1 A5:2 C#6:2
                D5:1 G5:1 B5:1 D6:1 B5:1 G5:1 F#5:1 A5:1 D6:1 F#6:1 D6:1 A5:1 C#6:2 E6:2`) },
            { wave: 'triangle', vol: 0.24, ring: 1, notes: seq('D3:2 A3:2 D3:2 E3:2 B3:2 E3:2 A2:2 A3:2 G2:2 D3:2 G3:2 D3:2 A3:2 F#3:2 A2:2 E3:2') },
            { wave: 'noise', vol: 0.04, notes: seq('x:1 -:1 '.repeat(16)) },
        ],
    },
    // All pearls found: run for the bell.
    home: {
        bpm: 126,
        voices: [
            { wave: 'bell', vol: 0.12, ring: 1.6, notes: seq(`
                D5:2 D5:1 F5:1 A5:2 G5:2 F5:2 E5:2 F5:2 A4:2
                Bb4:2 Bb4:1 D5:1 F5:2 E5:2 D5:2 C5:2 E5:4`) },
            { wave: 'triangle', vol: 0.26, ring: 0.8, notes: seq('D3:2 D3:2 A2:2 D3:2 F3:2 D3:2 A2:2 D3:2 Bb2:2 Bb2:2 F2:2 Bb2:2 C3:2 C3:2 G2:2 C3:2') },
            { wave: 'noise', vol: 0.06, notes: seq('x:2 x:1 x:1 '.repeat(8)) },
        ],
    },
};

export class Sound {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.track = null;
        this.danger = 0;
        this.callers = new Map(); // creature -> { panner, next }
        this.breathT = 0;
    }

    unlock() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            const ctx = this.ctx = new AC();
            this.master = ctx.createGain();
            this.master.gain.value = this.muted ? 0 : 0.7;
            this.master.connect(ctx.destination);
            const bus = v => { const g = ctx.createGain(); g.gain.value = v; g.connect(this.master); return g; };
            this.sfxBus = bus(0.9);
            this.musicBus = bus(0.5);
            this.callBus = bus(1);
            this.out = this.sfxBus;
            // Bell-like tone for the harp.
            this.waves = { bell: ctx.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, 0.28, 0.02, 0.14, 0, 0.03, 0.02])) };
            const len = ctx.sampleRate;
            this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = this.noiseBuf.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.master) this.master.gain.value = this.muted ? 0 : 0.7;
    }

    osc(freq, t, dur, { wave = 'sine', vol = 0.15, to = null, bus = this.out, attack = 0.005 } = {}) {
        const ctx = this.ctx;
        const o = ctx.createOscillator();
        if (this.waves[wave]) o.setPeriodicWave(this.waves[wave]);
        else o.type = wave;
        o.frequency.setValueAtTime(freq, t);
        if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.02));
        o.connect(g).connect(bus);
        o.start(t);
        o.stop(t + dur + 0.05);
    }

    noise(t, dur, { vol = 0.2, freq = 2000, q = 0.8, to = null, attack = 0, bus = this.out } = {}) {
        const ctx = this.ctx;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(freq, t);
        if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
        f.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(attack ? 0.0001 : vol, t);
        if (attack) g.gain.linearRampToValueAtTime(vol, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f).connect(g).connect(bus);
        src.start(t, Math.random() * 0.5);
        src.stop(t + dur + 0.02);
    }

    arp(t, notes, step, opts = {}) {
        notes.forEach((n, i) => this.osc(noteFreq(n), t + i * step, step * (opts.ring || 2.5), opts));
    }

    panner(bus) {
        const p = this.ctx.createPanner();
        p.panningModel = 'HRTF';
        p.distanceModel = 'exponential';
        p.refDistance = 2.5;
        p.rolloffFactor = 1.5;
        p.connect(bus);
        return p;
    }

    place(p, x, y, z) {
        if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z);
    }

    // at: anything with x and z, to hear the sound from there.
    play(name, at = null, arg = 0) {
        if (!this.ctx || !SFX[name]) return;
        const t = this.ctx.currentTime + 0.01;
        if (at) {
            const p = this.panner(this.sfxBus);
            this.place(p, at.x, 1, at.z);
            this.out = p;
            setTimeout(() => p.disconnect(), 3000);
        }
        SFX[name](this, t, arg);
        this.out = this.sfxBus;
    }

    listen(x, y, z, f, u) {
        if (!this.ctx) return;
        const l = this.ctx.listener;
        if (l.positionX) {
            l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z;
            l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z;
            l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z;
        } else {
            l.setPosition(x, y, z);
            l.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z);
        }
    }

    // Each creature keeps calling out from where it is; faster and louder when it hunts.
    creatureCalls(creatures) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        for (const c of creatures) {
            let v = this.callers.get(c);
            if (!v) this.callers.set(c, v = { panner: this.panner(this.callBus), next: now + Math.random() * 2 });
            this.place(v.panner, c.x, 1, c.z);
            if (now < v.next || c.state !== 'active') continue;
            this.out = v.panner;
            CALLS[c.kind](this, now + 0.02, c.hunting, c.mood);
            this.out = this.sfxBus;
            v.next = now + (c.hunting ? 0.45 : 1.3) * (0.85 + Math.random() * 0.3);
        }
    }

    forget() {
        for (const v of this.callers.values()) v.panner.disconnect();
        this.callers.clear();
    }

    // Slow breathing through the helmet, faster when in danger.
    breathe(dt) {
        if (!this.ctx) return;
        this.breathT -= dt * (1 + this.danger * 0.8);
        if (this.breathT > 0) return;
        this.breathT = 4.2;
        const t = this.ctx.currentTime + 0.02;
        this.noise(t, 1.3, { vol: 0.035, freq: 900, to: 1500, q: 1.2, attack: 0.6 });
        for (let i = 0; i < 7; i++) this.osc(220 + Math.random() * 260, t + 1.7 + i * 0.1 + Math.random() * 0.06, 0.09, { to: 600 + Math.random() * 300, vol: 0.03 });
    }

    music(name) {
        if (!this.ctx || (this.track && this.track.name === name)) return;
        this.stopMusic();
        const def = TRACKS[name];
        const gain = this.ctx.createGain();
        gain.connect(this.musicBus);
        const dgain = this.ctx.createGain();
        dgain.gain.value = 0;
        dgain.connect(gain);
        const start = this.ctx.currentTime + 0.08;
        this.track = { name, def, gain, dgain, voices: def.voices.map(v => ({ ...v, i: 0, time: start })) };
    }

    stopMusic() {
        if (!this.track) return;
        const g = this.track.gain;
        g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
        setTimeout(() => g.disconnect(), 800);
        this.track = null;
    }

    pause(on) {
        if (!this.ctx) return;
        for (const [b, v] of [[this.musicBus, 0.5], [this.callBus, 1]]) b.gain.setTargetAtTime(on ? 0 : v, this.ctx.currentTime, 0.05);
    }

    update() {
        const tr = this.track;
        if (!tr) return;
        const now = this.ctx.currentTime;
        tr.dgain.gain.setTargetAtTime(this.danger, now, 0.4);
        const sixteenth = 60 / tr.def.bpm / 4;
        for (const v of tr.voices) {
            const bus = v.danger ? tr.dgain : tr.gain;
            if (v.time < now - 0.1) v.time = now + 0.02; // tab was hidden: skip ahead
            while (v.time < now + 0.25) {
                const [f, len] = v.notes[v.i];
                const dur = len * sixteenth;
                if (f === 'x') this.noise(v.time, 0.06, { vol: v.vol * 2, freq: 5000, q: 0.5, bus });
                else if (f > 0) this.osc(f, v.time, dur * (v.ring || 1), { wave: v.wave, vol: v.vol, bus });
                v.time += dur;
                v.i = (v.i + 1) % v.notes.length;
            }
        }
    }
}

const CALLS = {
    angler: (s, t, h) => { s.osc(h ? 130 : 85, t, 0.35, { wave: 'sawtooth', to: h ? 75 : 60, vol: h ? 0.32 : 0.16 }); if (h) s.osc(95, t + 0.16, 0.2, { wave: 'sawtooth', to: 60, vol: 0.25 }); },
    puffer: (s, t) => { for (let i = 0; i < 3; i++) s.osc(330 + i * 50, t + i * 0.1, 0.1, { to: 520 + i * 40, vol: 0.22 }); },
    crab: (s, t, h) => { for (let i = 0; i < (h ? 4 : 2); i++) s.noise(t + i * 0.08, 0.03, { vol: 0.6, freq: 2600, q: 3 }); },
    eel: (s, t, h) => s.osc(h ? 520 : 240, t, 0.3, { wave: 'square', to: h ? 900 : 200, vol: h ? 0.12 : 0.07 }),
    octopus: (s, t, h, mood) => { if (mood !== 'frozen') s.osc(h ? 440 : 300, t, 0.4, { wave: 'triangle', to: h ? 300 : 380, vol: 0.25, attack: 0.1 }); },
};

const PEARL_SCALE = ['D5', 'F5', 'G5', 'A5', 'C6', 'D6', 'F6', 'G6'];

const SFX = {
    pearl: (s, t, n) => {
        const f = noteFreq(PEARL_SCALE[Math.min(n, PEARL_SCALE.length - 1)]);
        s.osc(f, t, 0.35, { wave: 'bell', vol: 0.12 });
        s.osc(f * 2.01, t + 0.03, 0.2, { vol: 0.04 });
    },
    sun: (s, t) => { s.arp(t, ['D4', 'A4', 'D5', 'F#5', 'A5', 'D6'], 0.07, { wave: 'bell', vol: 0.16, ring: 6 }); s.noise(t, 0.9, { vol: 0.12, freq: 600, to: 4000 }); },
    sunEnd: (s, t) => s.arp(t, ['A5', 'F5', 'D5'], 0.12, { wave: 'bell', vol: 0.1 }),
    catch: (s, t) => { s.osc(300, t, 0.3, { to: 1300, vol: 0.2 }); s.arp(t + 0.12, ['A5', 'D6', 'F#6'], 0.06, { wave: 'bell', vol: 0.13 }); },
    blow: (s, t) => { s.osc(260, t, 0.22, { to: 720, vol: 0.22 }); s.noise(t, 0.2, { vol: 0.1, freq: 1200 }); },
    trap: (s, t) => { s.osc(500, t, 0.14, { to: 200, vol: 0.35 }); s.osc(700, t + 0.1, 0.18, { to: 1100, vol: 0.25 }); },
    empty: (s, t) => { s.osc(220, t, 0.08, { to: 180, vol: 0.1 }); },
    alert: (s, t) => { s.osc(620, t, 0.12, { wave: 'triangle', vol: 0.3 }); s.osc(830, t + 0.1, 0.2, { wave: 'triangle', vol: 0.3 }); },
    puff: (s, t) => { s.osc(120, t, 0.35, { to: 420, vol: 0.4 }); s.noise(t, 0.3, { vol: 0.25, freq: 500 }); },
    zap: (s, t) => { for (let i = 0; i < 6; i++) s.osc(700 + Math.random() * 900, t + i * 0.1, 0.06, { wave: 'sawtooth', vol: 0.25 }); },
    thud: (s, t) => { s.osc(110, t, 0.25, { to: 45, vol: 0.8 }); s.noise(t, 0.15, { vol: 0.3, freq: 300 }); },
    whirl: (s, t) => { s.noise(t, 0.9, { vol: 0.3, freq: 300, to: 2200, q: 3, attack: 0.15 }); s.osc(200, t, 0.7, { to: 900, vol: 0.15 }); },
    gate: (s, t) => { s.noise(t, 0.35, { vol: 0.35, freq: 1800, to: 500, q: 2 }); s.osc(1900, t, 0.2, { wave: 'bell', to: 1500, vol: 0.1 }); },
    vent: (s, t) => s.noise(t, 1.6, { vol: 0.5, freq: 900, to: 1600, q: 0.5, attack: 0.1 }),
    chest: (s, t) => s.arp(t, ['A4', 'D5', 'E5', 'A5'], 0.1, { wave: 'bell', vol: 0.14, ring: 4 }),
    treasure: (s, t) => s.arp(t, ['D5', 'G5', 'B5', 'D6', 'B5', 'G6'], 0.08, { wave: 'bell', vol: 0.16, ring: 5 }),
    hurt: (s, t) => { s.osc(320, t, 0.6, { wave: 'sawtooth', to: 70, vol: 0.2 }); s.noise(t, 0.7, { vol: 0.35, freq: 700, to: 200 }); for (let i = 0; i < 8; i++) s.osc(300 + Math.random() * 300, t + 0.3 + i * 0.08, 0.1, { to: 900, vol: 0.08 }); },
    home: (s, t) => { for (let i = 0; i < 3; i++) s.osc(noteFreq('A4'), t + i * 0.55, 1.4, { wave: 'bell', vol: 0.22 }); },
    clear: (s, t) => { s.arp(t, ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6'], 0.13, { wave: 'bell', vol: 0.16, ring: 6 }); s.osc(noteFreq('D3'), t, 1.8, { wave: 'triangle', vol: 0.25 }); },
    gameover: (s, t) => s.arp(t, ['A4', 'F4', 'D4', 'Bb3', 'A3', 'D3'], 0.28, { wave: 'bell', vol: 0.16, ring: 3 }),
    step: (s, t) => s.noise(t, 0.09, { vol: 0.07, freq: 260, q: 1 }),
};
