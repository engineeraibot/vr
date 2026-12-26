// Speaks the text of the tours sentence by sentence and says which one is on, for the subtitles. It takes the voice of the
// device when it has one for the language, else the recordings in data/voice. Without sound the subtitles go on alone.
const STORE = 'petra-voice';
const WANTED = /google|natural|online|enhanced|premium/i, MEN = /male|daniel|george|guy|ryan|thomas|jorge|pablo|alvaro|álvaro|enric|stefan|conrad|markus|martin|yannick|diego|juan/i;

// A full stop after a day ("19. April") does not end a sentence
export function sentences(text) {
    const out = [];
    for (const part of text.split(/\s+(?=[A-ZÀ-Þ¡¿\d])/)) {
        const last = out[out.length - 1];
        if (last && (!/[.!?]$/.test(last) || /(^|\s)\d{1,2}\.$/.test(last))) out[out.length - 1] = `${last} ${part}`;
        else out.push(part);
    }
    return out;
}

export class Speaker {
    constructor(base) {
        this.base = base;
        this.on = true;
        try { this.on = localStorage.getItem(STORE) !== 'off'; } catch { /* ignore */ }
        this.turn = 0;                              // every new text makes the calls of the one before it void
        this.talking = false;
        this.synth = window.speechSynthesis;
        this.synth?.getVoices();                    // some browsers only load the list when asked
        this.audio = new Audio();
        this.audio.preload = 'auto';
    }

    setOn(on) {
        this.on = on;
        try { localStorage.setItem(STORE, on ? 'on' : 'off'); } catch { /* ignore */ }
    }

    voice(lang) {
        const own = (this.synth?.getVoices() || []).filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(lang));
        const score = v => (WANTED.test(v.name) ? 2 : 0) + (MEN.test(v.name) && !/female/i.test(v.name) ? 1 : 0) + (v.default ? 0.5 : 0);
        return own.sort((a, b) => score(b) - score(a))[0] || null;
    }

    stop() {
        this.turn++;
        this.talking = false;
        clearTimeout(this.timer);
        this.synth?.cancel();
        this.audio.pause();
        this.audio.ontimeupdate = this.audio.onended = this.audio.onerror = null;
    }

    // key: name of the recording. show(sentence) is called as each one starts, done() after the last.
    say(text, lang, key, show, done) {
        this.stop();
        const turn = this.turn, list = sentences(text), live = f => (...a) => { if (turn === this.turn) f(...a); };
        const finish = live(() => { this.talking = false; done?.(); });
        this.talking = true;
        const silent = i => {
            if (i >= list.length) { finish(); return; }
            show(list[i]);
            this.timer = setTimeout(live(() => silent(i + 1)), 1200 + list[i].length * 62);
        };
        const recorded = async from => {
            const times = await (this.times ||= fetch(`${this.base}times.json`).then(r => r.json()).catch(() => { this.times = null; return {}; }));
            if (turn !== this.turn) return;
            const at = times[`${lang}/${key}`], a = this.audio;
            if (!at || at.length !== list.length) { silent(from); return; }
            let now = -1;
            const fail = live(() => { a.onerror = a.ontimeupdate = a.onended = null; silent(Math.max(now, from)); });
            a.onerror = fail;
            a.ontimeupdate = live(() => {
                let i = at.length - 1;
                while (i > 0 && a.currentTime < at[i] - 0.1) i--;
                if (i !== now) { now = i; show(list[i]); }
            });
            a.onended = finish;
            a.src = `${this.base}${lang}/${key}.mp3`;
            show(list[from]);
            a.currentTime = at[from];
            a.play().catch(fail);
        };
        if (!this.on) { silent(0); return; }
        const voice = this.voice(lang);
        if (!voice) { recorded(0); return; }
        const spoken = i => {
            if (i >= list.length) { finish(); return; }
            show(list[i]);
            const u = this.saying = new SpeechSynthesisUtterance(list[i]);       // kept, or Chrome forgets its events
            u.voice = voice;
            u.lang = voice.lang;
            u.pitch = 0.85;
            let started = false, over = false;
            const next = live(() => { if (over) return; over = true; clearTimeout(this.timer); spoken(i + 1); });
            const lost = live(() => { if (over) return; over = true; clearTimeout(this.timer); this.synth.cancel(); recorded(i); });
            u.onstart = live(() => { started = true; clearTimeout(this.timer); this.timer = setTimeout(next, 4000 + list[i].length * 130); });
            u.onend = () => (started ? next() : lost());
            u.onerror = lost;
            this.timer = setTimeout(lost, 3500);    // a voice that is listed but not installed never starts
            this.synth.speak(u);
        };
        spoken(0);
    }
}
