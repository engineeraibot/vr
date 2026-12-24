// Plays a song from the event list made by songs.js, and keeps the clock everything else follows.
// The song is split into stems, so the music can react to how well you walk:
//   drums, bass, chords   always there
//   arp, perc, harmony    join in as your streak grows
//   lead                  the melody. It goes silent when you miss, until your next good step.
import { sample, isDrum, reverbIR } from './synth.js';

const AHEAD = 0.4;     // seconds of music handed to the audio thread in advance
const STEMS = ['drums', 'perc', 'bass', 'chords', 'arp', 'lead', 'harmony'];
const LAYERS = {        // stem volume at multiplier 1..4
    perc: [0.25, 1, 1, 1],
    arp: [0.4, 0.75, 1, 1],
    harmony: [0, 0, 0.7, 1],
};
const SEND = { drums: 0.05, perc: 0.05, bass: 0, chords: 0.3, arp: 0.35, lead: 0.32, harmony: 0.4 };
const ECHO = { arp: 0.22, lead: 0.2, harmony: 0.2 };

// Mixer: stems -> tone filter -> compressor -> out, with a shared reverb and a tempo echo.
function buildMixer(ctx) {
    const mix = { ctx, stems: {}, buffers: new Map() };
    mix.out = ctx.createGain();
    mix.out.gain.value = 0.85;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;
    // The compressor adds make-up gain, so bring the result back below full scale.
    const post = ctx.createGain();
    post.gain.value = 0.58;
    mix.out.connect(comp).connect(post).connect(ctx.destination);

    mix.tone = ctx.createBiquadFilter();
    mix.tone.type = 'lowpass';
    mix.tone.frequency.value = 18000;
    mix.tone.connect(mix.out);

    const conv = ctx.createConvolver();
    const [l, r] = reverbIR(ctx.sampleRate);
    const ir = ctx.createBuffer(2, l.length, ctx.sampleRate);
    ir.copyToChannel(l, 0);
    ir.copyToChannel(r, 1);
    conv.buffer = ir;
    mix.reverb = ctx.createGain();
    mix.reverb.connect(conv).connect(mix.tone);

    mix.echo = ctx.createGain();
    mix.delay = ctx.createDelay(1.5);
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 3200;
    mix.echo.connect(mix.delay).connect(damp).connect(mix.tone);
    damp.connect(fb).connect(mix.delay);

    for (const s of STEMS) {
        const g = mix.stems[s] = ctx.createGain();
        g.connect(mix.tone);
        for (const [amount, to] of [[SEND[s], mix.reverb], [ECHO[s], mix.echo]]) {
            if (!amount) continue;
            const send = ctx.createGain();
            send.gain.value = amount;
            g.connect(send).connect(to);
        }
    }
    // Your own footsteps bypass the filter that dulls the music after a miss.
    mix.fx = ctx.createGain();
    mix.fx.connect(mix.out);
    const fxSend = ctx.createGain();
    fxSend.gain.value = 0.35;
    mix.fx.connect(fxSend).connect(mix.reverb);
    return mix;
}

function bufferFor(mix, inst, m) {
    const { s, rate, rel } = sample(inst, m);
    let b = mix.buffers.get(s.key);
    if (!b) {
        b = mix.ctx.createBuffer(s.data.length, s.data[0].length, s.sr);
        s.data.forEach((ch, i) => b.copyToChannel(ch, i));
        mix.buffers.set(s.key, b);
    }
    return { b, rate, rel };
}

function voice(mix, dest, inst, m, v, when, dur, pan = 0) {
    const { ctx } = mix;
    const { b, rate, rel } = bufferFor(mix, inst, m);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = rate;
    src.start(when);
    const g = ctx.createGain();
    g.gain.value = v;
    if (rel) {
        g.gain.setValueAtTime(v, when + dur);
        g.gain.setTargetAtTime(0, when + dur, rel / 3);
        src.stop(when + dur + rel * 2);
    }
    let node = src.connect(g);
    if (pan) {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        node = node.connect(p);
    }
    node.connect(dest);
    return src;
}

export class Music {
    constructor() {
        this.ctx = null;
        this.mix = null;
        this.built = null;
        this.live = new Set();
        this.playing = false;
        this.offset = null;     // song time minus performance.now() time
        this.mult = 1;
        setInterval(() => this.schedule(), 60);
    }

    // Must be called from a tap or click the first time.
    unlock() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
            this.mix = buildMixer(this.ctx);
        }
        if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    }

    // Renders every instrument note the song needs. Reports progress 0..1 between short bursts of work.
    async load(built, onProgress) {
        const need = new Map();
        for (const e of built.events) need.set(e.inst + (isDrum(e.inst) ? '' : Math.round(e.m / 3)), e);
        for (const c of built.chords) for (const m of c.tones) need.set('bell' + Math.round(m / 3), { inst: 'bell', m });
        for (const i of ['crack', 'foot', 'fall', 'crash']) need.set(i, { inst: i, m: 0 });
        let i = 0, last = performance.now();
        for (const e of need.values()) {
            bufferFor(this.mix, e.inst, e.m);
            i++;
            if (performance.now() - last > 12) {
                if (onProgress) onProgress(i / need.size);
                await new Promise(r => setTimeout(r));
                last = performance.now();
            }
        }
    }

    start(built, leadIn = 1) {
        this.stop(0.05);
        const { ctx, mix } = this;
        const t = ctx.currentTime;
        this.built = built;
        this.i = 0;
        this.t0 = t + leadIn + 0.1;
        this.offset = null;
        this.playing = true;
        this.muted = false;
        mix.delay.delayTime.value = built.spb * 0.75;
        // Each run gets its own bus, so whatever is still scheduled can be silenced at once.
        this.bus = {};
        for (const s of STEMS) {
            this.bus[s] = ctx.createGain();
            this.bus[s].connect(mix.stems[s]);
            mix.stems[s].gain.cancelScheduledValues(t);
            mix.stems[s].gain.value = LAYERS[s] ? LAYERS[s][0] : 1;
        }
        mix.tone.frequency.cancelScheduledValues(t);
        mix.tone.frequency.value = 18000;
        this.mult = 1;
        this.schedule();
    }

    schedule() {
        if (!this.playing || this.ctx.state !== 'running') return;
        const { events, spb } = this.built;
        const now = this.ctx.currentTime;
        while (this.i < events.length) {
            const e = events[this.i];
            const when = this.t0 + e.b * spb;
            if (when > now + AHEAD) break;
            this.i++;
            if (when < now - 0.05) continue; // the page was stalled: skip rather than bunch up
            const src = voice(this.mix, this.bus[e.stem], e.inst, e.m, e.v, Math.max(when, now), e.d * spb, e.pan);
            this.live.add(src);
            src.onended = () => this.live.delete(src);
        }
    }

    // What you are hearing right now, in seconds from the first beat, at the given
    // performance.now() time in seconds. The audio clock moves in small jumps, so it is smoothed.
    time(perf) {
        // While paused the song stands still, also in the moment before the sound device is back.
        if (!this.playing || this.paused) return this.lastTime || 0;
        if (this.ctx.state === 'running') {
            const delay = this.ctx.outputLatency || this.ctx.baseLatency || 0;
            const raw = this.ctx.currentTime - delay - this.t0 - performance.now() / 1000;
            if (this.offset === null || Math.abs(raw - this.offset) > 0.08) this.offset = raw;
            else this.offset += (raw - this.offset) * 0.04;
        }
        this.lastTime = perf + (this.offset || 0);
        return this.lastTime;
    }

    setMult(m) {
        if (m === this.mult || !this.playing) return;
        this.mult = m;
        for (const s in LAYERS) this.mix.stems[s].gain.setTargetAtTime(LAYERS[s][m - 1], this.ctx.currentTime, 0.15);
    }

    // The melody drops out and the music goes dull after a miss; the next good step brings it back.
    setMuted(on) {
        if (on === this.muted || !this.playing) return;
        this.muted = on;
        const t = this.ctx.currentTime;
        this.mix.stems.lead.gain.setTargetAtTime(on ? 0 : 1, t, on ? 0.03 : 0.015);
        this.mix.tone.frequency.setTargetAtTime(on ? 1100 : 18000, t, on ? 0.05 : 0.06);
    }

    async pause() {
        if (!this.ctx) return;
        this.paused = true;
        await this.ctx.suspend();
    }

    async resume() {
        if (!this.ctx) return;
        await this.ctx.resume();
        this.offset = null;
        this.paused = false;
    }

    stop(fade = 0.3) {
        if (!this.ctx || !this.playing) return;
        const t = this.ctx.currentTime;
        this.playing = false;
        for (const g of Object.values(this.bus)) g.gain.setTargetAtTime(0, t, fade / 3);
        for (const s of this.live) { try { s.stop(t + fade * 2); } catch { /* already over */ } }
        this.live.clear();
    }

    // The bridge gives way: the music sinks with it.
    collapse() {
        if (!this.playing) return;
        this.mix.tone.frequency.setTargetAtTime(160, this.ctx.currentTime, 0.25);
        this.sfx('fall', 0.7);
        this.stop(1.4);
    }

    // Every good step rings a note of the chord that is playing, climbing with your streak.
    chime(chord, streak, grade, hop) {
        const t = this.ctx.currentTime;
        const seq = [2, 3, 4, 5, 6, 5, 4, 3];
        const m = chord.tones[Math.min(chord.tones.length - 1, seq[streak % 8])];
        const v = grade === 'perfect' ? 0.26 : grade === 'great' ? 0.19 : 0.11;
        voice(this.mix, this.mix.fx, 'foot', 0, 0.35, t, 0.2);
        voice(this.mix, this.mix.fx, 'bell', m, v, t, 0.5);
        if (hop) {
            voice(this.mix, this.mix.fx, 'bell', m + 12, v * 0.7, t + 0.06, 0.6);
            voice(this.mix, this.mix.fx, 'crash', 0, 0.16, t, 1);
        }
    }

    // A little rising run on the chord, for menus, the aurora and the finish.
    sparkle(chord, n = 5) {
        if (!this.ctx) return;
        for (let i = 0; i < n; i++) voice(this.mix, this.mix.fx, 'bell', chord.tones[i + 2], 0.17, this.ctx.currentTime + i * 0.07, 0.5, (i % 2 ? 1 : -1) * 0.4);
    }

    sfx(name, v = 0.4) {
        if (this.ctx) voice(this.mix, this.mix.fx, name, 0, v, this.ctx.currentTime, 1);
    }
}

// The whole song at once, for checking the mix (see readme.md). mult = which layers are on.
export async function renderOffline(built, mult = 4, sampleRate = 44100) {
    const ctx = new OfflineAudioContext(2, Math.ceil((built.duration + 2.5) * sampleRate), sampleRate);
    const mix = buildMixer(ctx);
    mix.delay.delayTime.value = built.spb * 0.75;
    for (const s in LAYERS) mix.stems[s].gain.value = LAYERS[s][mult - 1];
    for (const e of built.events) voice(mix, mix.stems[e.stem], e.inst, e.m, e.v, 0.05 + e.b * built.spb, e.d * built.spb, e.pan);
    return ctx.startRendering();
}
