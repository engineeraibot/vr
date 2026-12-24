// The songs and their beat maps. Everything here is an original composition, written as data:
// buildSong() turns it into a list of sounds to play and a list of steps to take.
//
// Lead lines:  "D5:4 -:2 ..."  note (or - for silence) : length in sixteenths. One bar = 16.
// Steps:       one string per bar, eight characters = eight eighth-notes.
//              x = step, H = hop, . = nothing
// Drums/bass/arp/comp: sixteen characters per bar.

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = {
    '': [0, 4, 7], m: [0, 3, 7], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
    add9: [0, 4, 7, 14], sus4: [0, 5, 7], 7: [0, 4, 7, 10],
};

export function midi(n) {
    const m = /^([A-G])(#|b)?(\d)$/.exec(n);
    if (!m) throw new Error('Bad note ' + n);
    return (parseInt(m[3], 10) + 1) * 12 + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

export function chord(name) {
    const m = /^([A-G])(#|b)?(.*)$/.exec(name);
    if (!m || !QUAL[m[3]]) throw new Error('Bad chord ' + name);
    const root = (SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
    const pcs = QUAL[m[3]].map(i => (root + i) % 12);
    const range = (lo, hi) => { const r = []; for (let n = lo; n <= hi; n++) if (pcs.includes(n % 12)) r.push(n); return r; };
    return {
        name, root, pcs,
        bass: 31 + ((root - 31 % 12 + 12) % 12),    // G1..F#2
        pad: range(53, 68).slice(0, 5),
        tones: range(62, 96),                       // for arpeggios and step chimes
    };
}

const Q = 'x.x.x.x.', HALF = 'x...x...', REST = '........', TRES = 'x..x..x.', PUSH = 'x.x..x..';

// k kick, s snare, c clap, r rim, h hat, o open hat, a shaker, t tom
const DRUMS = {
    none: {},
    tick: { r: 'x...x...x...x...' },
    soft: { k: 'x.......x.......', r: '....x.......x...', a: '..x...x...x...x.' },
    walk: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', a: 'xxxxxxxxxxxxxxxx' },
    lantern: { k: 'x..x....x.......', r: '....x..x....x...', a: 'x.xxx.xxx.xxx.xx', t: '..........x...x.' },
    drive: { k: 'x...x...x...x...', c: '....x.......x...', h: '..x...x...x...x.', a: 'xxxxxxxxxxxxxxxx' },
    tres: { k: 'x.....x.....x...', c: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    clock: { k: 'x.......x.x.....', r: 'x.x...x.x.x...x.', c: '....x.......x...', a: '..x...x...x...x.' },
    run: { k: 'x...x...x...x...', s: '....x.......x...', o: '..x...x...x...x.', a: 'xxxxxxxxxxxxxxxx' },
    build: { s: 'x...x...x.x.xxxx', k: 'x...x...x...x...' },
    stop: { k: 'x...............', c: 'x...............' },
};

const BASS = {
    long: 'R...............',
    walk: 'R.....R.5...8...',
    pulse: 'R.R.R.R.R.R.R.R.',
    octave: 'R.8.R.8.R.8.R.8.',
    tres: 'R.....R.....5...',
    pizz: 'R...5...8...5...',
    stop: 'R...............',
};

export const SONGS = [
    {
        id: 'firstlight', title: 'First Light', note: 'A gentle walk at dawn', bpm: 92,
        theme: 'dawn', lead: 'flute', arpInst: 'ep', compInst: 'ep', swing: 0, leadVol: 0.5,
        phrases: {
            a: `F#5:4 E5:2 D5:2 A4:4 D5:4    B4:4 D5:4 F#5:6 E5:2    D5:4 B4:4 G4:4 B4:4    C#5:4 E5:8 -:4`,
            a2: `F#5:4 G5:2 A5:2 F#5:4 D5:4   F#5:4 E5:4 D5:6 C#5:2   B4:4 D5:4 G5:4 F#5:4   E5:12 -:4`,
            b: `G5:4 F#5:2 G5:2 B5:4 A5:4    A5:4 E5:4 C#5:4 E5:4    F#5:4 E5:2 F#5:2 A5:4 F#5:4   F#5:4 D5:8 -:4
                G5:4 A5:4 B5:4 D6:4          C#6:4 B5:4 A5:4 E5:4    F#5:8 A5:4 F#5:4       D5:12 -:4`,
        },
        sections: [
            { chords: 'Dadd9 Gmaj7', drums: 'tick', bass: 'long', arp: '0...2...3...2...', steps: [REST, REST] },
            { chords: 'Dadd9 Bm7 Gmaj7 A', drums: 'soft', bass: 'long', arp: '0...2...3...2...', lead: 'a', steps: [HALF, HALF, HALF, HALF] },
            { chords: 'Dadd9 Bm7 Gmaj7 Asus4', drums: 'soft', bass: 'walk', arp: '0.1.2.3.4.3.2.1.', lead: 'a2', steps: [Q, Q, Q, HALF] },
            { chords: 'Gmaj7 A F#m7 Bm7 Gmaj7 A Dadd9 D', drums: 'walk', bass: 'walk', arp: '0.1.2.3.4.3.2.1.', comp: 'x.....x...x.....', lead: 'b', steps: [Q, Q, Q, HALF, Q, Q, Q, 'x.x.x...'] },
            { chords: 'Dadd9 Bm7 Gmaj7 A Dadd9 Bm7 Gmaj7 A', drums: 'walk', bass: 'walk', arp: '0.2.1.3.2.4.3.5.', comp: 'x.....x...x.....', lead: 'a a2', steps: [Q, Q, Q, Q, Q, Q, Q, 'x.x.x...'] },
            { chords: 'Dadd9 Dadd9', drums: 'none', bass: 'long', arp: '0.1.2.3.4.5.....', steps: ['x.......', REST], crash: true },
        ],
    },
    {
        id: 'lanterns', title: 'Paper Lanterns', note: 'Hop over the gold bars', bpm: 100,
        theme: 'lanterns', lead: 'kalimba', arpInst: 'bell', compInst: 'ep', swing: 0.16, leadVol: 0.8, arpVol: 1.1,
        phrases: {
            a: `A4:2 C5:2 E5:4 D5:2 C5:2 A4:4   C5:2 D5:2 F5:4 E5:2 C5:2 A4:4   G4:2 C5:2 E5:4 G5:4 E5:4   D5:6 E5:2 D5:4 B4:4`,
            a2: `A5:4 G5:2 E5:2 G5:4 E5:4       F5:4 E5:2 C5:2 A4:4 C5:4       E5:2 D5:2 C5:4 G4:4 C5:4   D5:8 B4:4 -:4`,
            b: `D5:2 F5:2 A5:4 G5:2 F5:2 D5:4   E5:2 G5:2 B5:4 A5:2 G5:2 E5:4   F5:2 A5:2 C6:4 B5:2 A5:2 F5:4   G5:4 B5:4 D6:4 B5:4
                A5:4 F5:4 D5:4 F5:4             G5:4 E5:4 B4:4 E5:4             A4:4 C5:4 F5:4 A5:4             G5:8 D5:4 -:4`,
        },
        sections: [
            { chords: 'Am7 Fmaj7', drums: 'tick', bass: 'long', arp: '0.....2.....3...', steps: [REST, REST] },
            { chords: 'Am7 Fmaj7 C G', drums: 'lantern', bass: 'tres', arp: '0.....2.....3...', lead: 'a', steps: [Q, Q, Q, HALF] },
            { chords: 'Am7 Fmaj7 C G', drums: 'lantern', bass: 'tres', arp: '3..2..1.3..2..1.', lead: 'a2', steps: [Q, Q, Q, 'x...H...'] },
            { chords: 'Dm7 Em7 Fmaj7 G Dm7 Em7 Fmaj7 G', drums: 'walk', bass: 'walk', arp: '0.1.2.3.4.3.2.1.', comp: '..x...x...x...x.', lead: 'b', steps: [Q, Q, Q, 'x.x.H...', Q, Q, Q, 'x...H...'], crash: true },
            { chords: 'Am7 Fmaj7', drums: 'none', bass: 'long', arp: '0...1...2...3...', steps: [REST, Q] },
            { chords: 'Am7 Fmaj7 C G Am7 Fmaj7 C G', drums: 'lantern', bass: 'walk', arp: '3..2..1.3..2..1.', comp: '..x...x...x...x.', lead: 'a a2', steps: [Q, 'x.x.H...', Q, 'x.x.H...', Q, Q, 'x.x.x...', 'H.......'], crash: true },
            { chords: 'Am7 Am7', drums: 'none', bass: 'long', arp: '5.4.3.2.1.0.....', steps: ['x.......', REST], crash: true },
        ],
    },
    {
        id: 'neonrain', title: 'Neon Rain', note: 'Watch out for the off-beats', bpm: 112,
        theme: 'neon', lead: 'saw', arpInst: 'synth', compInst: 'synth', swing: 0, leadVol: 0.85,
        phrases: {
            a: `C#5:6 B4:2 A4:4 F#4:4   A4:6 B4:2 A4:4 F#4:4   E5:6 C#5:2 B4:4 A4:4    B4:8 G#4:4 B4:4`,
            a2: `C#5:3 E5:3 F#5:6 E5:4   F#5:4 E5:4 D5:4 A4:4   C#5:3 D5:3 E5:6 C#5:4   B4:10 -:6`,
            b: `F#5:6 A5:2 F#5:4 D5:4   G#5:6 B5:2 G#5:4 E5:4   A5:6 G#5:2 F#5:4 C#5:4   F#5:12 -:4
                F#5:4 A5:4 D6:4 C#6:4   B5:6 A5:2 G#5:4 E5:4    C#6:4 A5:4 F#5:4 A5:4    G#5:8 B5:4 -:4`,
        },
        sections: [
            { chords: 'F#m D', drums: 'tick', bass: 'pulse', arp: '0.1.2.1.3.1.2.1.', steps: [REST, REST] },
            { chords: 'F#m D A E', drums: 'drive', bass: 'pulse', arp: '0.1.2.1.3.1.2.1.', lead: 'a', steps: [Q, Q, Q, HALF] },
            { chords: 'F#m D A E', drums: 'tres', bass: 'octave', arp: '0.1.2.1.3.1.2.1.', lead: 'a2', steps: [TRES, Q, TRES, 'x...H...'] },
            { chords: 'D E F#m F#m D E F#m E', drums: 'drive', bass: 'octave', arp: '0123432101234321', comp: 'x..x..x...x..x..', lead: 'b', steps: [Q, Q, PUSH, HALF, Q, TRES, Q, 'x...H...'], crash: true },
            { chords: 'F#m D', drums: 'none', bass: 'long', arp: '0...2...1...3...', steps: [REST, 'x...x...'] },
            { chords: 'A E', drums: 'build', bass: 'pulse', arp: '0.1.2.3.4.5.6.7.', steps: [Q, 'x.x.x...'] },
            { chords: 'F#m D A E F#m D A E', drums: 'drive', bass: 'octave', arp: '0123432101234321', comp: 'x..x..x...x..x..', lead: 'a a2', steps: ['H...x.x.', PUSH, Q, PUSH, TRES, Q, TRES, 'x...H...'], crash: true },
            { chords: 'F#m F#m', drums: 'stop', bass: 'long', arp: '7.6.5.4.3.2.1.0.', steps: ['x.......', REST], crash: true },
        ],
    },
    {
        id: 'clockwork', title: 'Clockwork Garden', note: 'Quick double steps', bpm: 96,
        theme: 'clockwork', lead: 'pizz', arpInst: 'kalimba', compInst: 'bell', swing: 0, leadVol: 1.25, arpVol: 1.1, compVol: 0.6,
        phrases: {
            a: `G4:2 Bb4:2 D5:2 Bb4:2 G5:4 D5:4   Eb5:2 D5:2 C5:2 Bb4:2 G4:4 Bb4:4   D5:2 F5:2 Bb5:4 A5:2 F5:2 D5:4   C5:4 A4:4 F4:4 A4:4`,
            a2: `G5:2 F#5:2 G5:2 A5:2 Bb5:4 G5:4   G5:2 F5:2 Eb5:2 D5:2 Eb5:4 Bb4:4  D5:2 Eb5:2 F5:2 D5:2 Bb4:4 D5:4  C5:6 D5:2 C5:4 A4:4`,
            b: `Eb5:4 G5:2 Eb5:2 C5:4 Eb5:4   D5:4 F#5:2 A5:2 F#5:4 D5:4   G5:4 Bb5:2 A5:2 G5:4 D5:4   Eb5:4 G5:4 Bb5:4 G5:4
                C6:4 Bb5:2 A5:2 G5:4 Eb5:4    F#5:4 A5:4 C6:4 A5:4         Bb5:4 A5:2 G5:2 D5:4 G5:4   F#5:8 D5:4 -:4`,
        },
        sections: [
            { chords: 'Gm Eb', drums: 'tick', bass: 'pizz', arp: '0.....1.....2...', steps: [REST, REST] },
            { chords: 'Gm Eb Bb F', drums: 'clock', bass: 'pizz', arp: '..0...1...2...1.', lead: 'a', steps: [Q, 'x.x.xxx.', Q, HALF] },
            { chords: 'Gm Eb Bb F', drums: 'clock', bass: 'pizz', arp: '..0...1...2...1.', lead: 'a2', steps: ['x.x.xxx.', Q, 'xxx.x.x.', 'x...H...'] },
            { chords: 'Cm D7 Gm Eb Cm D7 Gm D7', drums: 'walk', bass: 'walk', arp: '0.2.1.3.2.4.3.5.', comp: 'x.....x...x.....', lead: 'b', steps: ['x.xxx.x.', Q, 'x.xxx.x.', HALF, 'x.xxx.x.', Q, 'xxx.xxx.', 'x...H...'], crash: true },
            { chords: 'Gm Eb', drums: 'tick', bass: 'stop', arp: '0...1...2...3...', steps: [REST, 'x.x.xxx.'] },
            { chords: 'Gm Eb Bb F Gm Eb Bb F', drums: 'walk', bass: 'pizz', arp: '0.2.1.3.2.4.3.5.', comp: 'x.....x...x.....', lead: 'a a2', steps: ['xxx.x.x.', 'x.x.xxx.', 'x.xxx.x.', 'x...H...', 'xxx.xxx.', Q, 'xxx.xxx.', 'x...H...'], crash: true },
            { chords: 'Gm Gm', drums: 'stop', bass: 'long', arp: '6.5.4.3.2.1.0...', steps: ['x.......', REST], crash: true },
        ],
    },
    {
        id: 'aurorarun', title: 'Aurora Run', note: 'Jog to the end of the sky', bpm: 132,
        theme: 'aurora', lead: 'saw', arpInst: 'bell', compInst: 'synth', swing: 0, leadVol: 0.85, arpVol: 0.6,
        phrases: {
            a: `C#5:4 E5:4 G#5:6 F#5:2   E5:4 C#5:4 A4:4 C#5:4   B4:4 E5:4 G#5:6 A5:2   F#5:8 D#5:4 B4:4`,
            a2: `G#5:4 C#6:4 B5:4 G#5:4   A5:4 G#5:4 E5:4 C#5:4   G#5:6 F#5:2 E5:4 B4:4   F#5:4 G#5:4 F#5:4 D#5:4`,
            b: `E5:4 A5:4 C#6:6 B5:2     B5:4 F#5:4 D#5:4 F#5:4   G#5:4 B5:4 D#6:6 C#6:2  C#6:4 G#5:4 E5:4 G#5:4
                A5:4 C#6:4 E6:6 D#6:2    D#6:4 B5:4 F#5:4 B5:4    E6:8 B5:4 G#5:4         B5:12 -:4`,
        },
        sections: [
            { chords: 'C#m A', drums: 'tick', bass: 'long', arp: '0.1.2.3.4.3.2.1.', steps: [REST, REST] },
            { chords: 'C#m A E B', drums: 'run', bass: 'pulse', arp: '0.1.2.3.4.3.2.1.', lead: 'a', steps: [Q, Q, Q, HALF] },
            { chords: 'C#m A E B', drums: 'run', bass: 'octave', arp: '0.1.2.3.4.3.2.1.', lead: 'a2', steps: [Q, TRES, Q, 'x...H...'] },
            { chords: 'A B G#m C#m A B E B', drums: 'run', bass: 'octave', arp: '0123432101234321', comp: 'x..x..x...x..x..', lead: 'b', steps: [Q, Q, TRES, Q, Q, PUSH, Q, 'x...H...'], crash: true },
            { chords: 'C#m A E B', drums: 'none', bass: 'long', arp: '0...2...4...2...', lead: 'a', steps: [HALF, HALF, HALF, REST] },
            { chords: 'A B', drums: 'build', bass: 'pulse', arp: '0.1.2.3.4.5.6.7.', steps: [Q, 'x.x.x...'] },
            { chords: 'A B G#m C#m A B E B', drums: 'run', bass: 'octave', arp: '0123432101234321', comp: 'x..x..x...x..x..', lead: 'b', steps: ['H...x.x.', PUSH, Q, TRES, Q, PUSH, TRES, 'x...H...'], crash: true },
            { chords: 'C#m A E B', drums: 'run', bass: 'octave', arp: '0123432101234321', comp: 'x..x..x...x..x..', lead: 'a2', steps: [Q, TRES, PUSH, 'x...H...'], crash: true },
            { chords: 'E E', drums: 'stop', bass: 'long', arp: '7.6.5.4.3.2.1.0.', steps: ['x.......', REST], crash: true },
        ],
    },
];

// A plain walk with a metronome, used to measure how late your steps reach the game.
export const TUNING = {
    id: 'tuning', title: 'Tune my steps', note: 'Walk with the click', bpm: 100, tuning: true,
    theme: 'dawn', lead: 'flute', arpInst: 'ep', compInst: 'ep', swing: 0, leadVol: 0.5, phrases: {},
    sections: [
        { chords: 'Cadd9', drums: 'tick', bass: 'long', steps: [REST] },
        { chords: 'Cadd9 Fmaj7 Am7 G Cadd9', drums: 'soft', bass: 'long', arp: '0...1...2...1...', steps: [Q, Q, Q, Q, Q] },
        { chords: 'Cadd9', drums: 'none', bass: 'long', steps: [REST] },
    ],
};

function parseLead(str) {
    let at = 0;
    const out = [];
    for (const tok of str.trim().split(/\s+/)) {
        const [n, d] = tok.split(':');
        const len = parseInt(d, 10);
        if (n !== '-') out.push({ m: midi(n), at, len });
        at += len;
    }
    return { notes: out, len: at };
}

const DRUM_VOL = { k: 0.95, s: 0.5, c: 0.42, r: 0.3, h: 0.42, o: 0.36, a: 0.3, t: 0.4 };
const DRUM_PAN = { h: 0.25, o: 0.25, a: -0.35, r: -0.2, t: 0.3 };

// -> { events, notes, chords, orbs, bars, beats, duration, spb }
export function buildSong(song) {
    const events = [], notes = [], chords = [], orbs = [];
    const add = (six, len, stem, inst, m, v, pan = 0) => {
        const s = six % 2 && song.swing ? six + song.swing * 2 : six;
        events.push({ b: s / 4, d: len / 4, stem, inst, m, v, pan });
    };
    let bar = 0, foot = 0;
    for (const sec of song.sections) {
        const names = sec.chords.split(' ');
        const start = bar;
        if (sec.steps.length !== names.length) throw new Error(`${song.id}: section at bar ${bar} has mismatched steps`);
        if (sec.crash) add(bar * 16, 8, 'drums', 'crash', 0, 0.28, 0.1);
        names.forEach((name, i) => {
            const c = chord(name);
            const at = bar * 16;
            chords.push(c);
            for (const [d, pat] of Object.entries(DRUMS[sec.drums])) {
                for (let s = 0; s < 16; s++) {
                    if (pat[s] !== 'x') continue;
                    const accent = s % 4 === 0 ? 1 : s % 2 ? 0.55 : 0.8;
                    // Hats and shaker belong to the layer that joins in as your streak grows.
                    add(at + s, 1, 'hao'.includes(d) ? 'perc' : 'drums', d, 0, DRUM_VOL[d] * ('hao'.includes(d) ? accent : 1), DRUM_PAN[d] || 0);
                }
            }
            const bp = BASS[sec.bass];
            for (let s = 0; s < 16; s++) {
                if (bp[s] === '.') continue;
                let e = s + 1;
                while (e < 16 && bp[e] === '.') e++;
                const n = c.bass + (bp[s] === '5' ? 7 : bp[s] === '8' ? 12 : 0);
                add(at + s, Math.min(e - s, 14) * 0.92, 'bass', 'bass', n, 0.5);
            }
            c.pad.forEach((n, j) => add(at, 16.5, 'chords', 'pad', n, 0.13, (j % 2 ? 1 : -1) * 0.3));
            if (sec.comp) {
                for (let s = 0; s < 16; s++) {
                    if (sec.comp[s] === 'x') c.pad.slice(0, 4).forEach(n => add(at + s, 2.5, 'chords', song.compInst, n + 12, 0.1 * (song.compVol || 1), 0.2));
                }
            }
            if (sec.arp) {
                for (let s = 0; s < 16; s++) {
                    if (sec.arp[s] === '.') continue;
                    add(at + s, 2, 'arp', song.arpInst, c.tones[+sec.arp[s]], (s % 4 ? 0.17 : 0.22) * (song.arpVol || 1), s % 4 < 2 ? -0.4 : 0.4);
                }
            }
            const st = sec.steps[i];
            if (st.length !== 8) throw new Error(`${song.id}: bad step pattern "${st}"`);
            for (let s = 0; s < 8; s++) {
                if (st[s] === '.') continue;
                const beat = bar * 4 + s / 2;
                if (st[s] === 'H') notes.push({ beat, kind: 'hop', foot: 0 });
                else { notes.push({ beat, kind: 'step', foot }); foot = 1 - foot; }
            }
            if (bar >= 4 && bar % 2 === 1 && !song.tuning) {
                const k = orbs.length;
                orbs.push({ beat: bar * 4 + 2, side: k % 2 ? 1 : -1, y: 1.5 + (k * 0.7) % 1.6 });
            }
            bar++;
        });
        if (sec.lead) {
            let at = start * 16;
            for (const p of sec.lead.split(' ')) {
                const L = parseLead(song.phrases[p]);
                if (L.len % 16) throw new Error(`${song.id}: phrase ${p} is ${L.len} sixteenths long`);
                for (const n of L.notes) {
                    const v = n.at % 8 === 0 ? 0.5 : 0.43;
                    add(at + n.at, n.len * 0.96, 'lead', song.lead, n.m, v * (song.leadVol || 1));
                    // Harmony: the closest chord tone at least a minor third below.
                    const c = chords[Math.floor((at + n.at) / 16)];
                    let h = n.m - 3;
                    while (!c.pcs.includes(h % 12)) h--;
                    add(at + n.at, n.len * 0.96, 'harmony', song.lead, h, v * 0.75 * (song.leadVol || 1), 0.35);
                }
                at += L.len;
            }
            if (at !== bar * 16) throw new Error(`${song.id}: lead ends at ${at / 16}, section at ${bar}`);
        }
    }
    const spb = 60 / song.bpm;
    events.sort((a, b) => a.b - b.b);
    for (const n of notes) n.t = n.beat * spb;
    orbs.pop(); // nothing to look at after the finish gate
    return { song, events, notes, chords, orbs, bars: bar, beats: bar * 4, duration: bar * 4 * spb, spb, endBeat: bar * 4 - 4 };
}
