// The festivals and traditions of Petra through the year: a sheet that starts with the one that comes next. The days are
// worked out from the custom of each festival, so the list never runs out. In the language of the guided tours.
import { json } from './files.js';
import * as THREE from 'three';
import { About } from './about.js';
import { Life } from './life.js';
import { Dimoni } from './dimoni.js';
import { label } from './lang.js';

const $ = id => document.getElementById(id);
const BESIDE = 5.5, _p = new THREE.Vector3();
const DAY = 864e5, HOURS = 'Europe/Madrid';

// Days are kept as midnight UTC, so that summer time cannot move them
const today = () => { const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: HOURS }).format(new Date()).split('-').map(Number); return Date.UTC(y, m - 1, d); };

export function easter(y) {                                       // Sunday, Gregorian calendar
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1);
}

// Its first day in the year `y`
export function dayOf(when, y) {
    if (when.easter !== undefined) return easter(y) + when.easter * DAY;
    if (when.nth) {
        const first = new Date(Date.UTC(y, when.month - 1, 1)).getUTCDay();
        return Date.UTC(y, when.month - 1, 1 + (when.weekday - first + 7) % 7 + (when.nth - 1) * 7) + (when.shift || 0) * DAY;
    }
    return Date.UTC(y, when.month - 1, when.day);
}

// The first day of the next one, or of the one that is on now
export function nextOf(when, now) {
    if (when.weekly !== undefined) return now + (when.weekly - new Date(now).getUTCDay() + 7) % 7 * DAY;
    const y = new Date(now).getUTCFullYear(), last = (when.days || 1) - 1, t = dayOf(when, y);
    return t + last * DAY >= now ? t : dayOf(when, y + 1);
}

export class Festivals {
    constructor(app, base) {
        this.app = app;
        this.open = false;
        this.tab = 'petra';
        Promise.all(['festivals', 'life', 'dimoni', 'about'].map(f => json(`${base}${f}.json`))).then(([data, life, dimoni, about]) => { this.about = new About(about, () => { this.show(false); app.toggleMap(true); app.routes.show(true); }); this.life = new Life(life, base); this.story = dimoni; this.build(data); }).catch(e => console.warn('no festivals', e));
    }

    build(data) {
        this.data = data;
        const { world, scene } = this.app, { at, look } = this.story.place;
        this.dimoni = new Dimoni();
        this.dimoni.stand(at[0], world.floor(at[0], at[1]), at[1], look, world);
        scene.add(this.dimoni.group);
        $('d-talk').onclick = () => this.tale();
        $('d-go').onclick = () => { const { visit } = this.story.place; this.go({ at: visit, look: at, name: this.story.words.tab }); };
        $('d-dates').onclick = e => { const id = e.target.closest('button')?.dataset.id; if (id) { this.tab = 'feasts'; this.turn(); this.scrollTo($('f-list').querySelector(`[data-feast="${id}"]`)); } };
        $('b-fest').hidden = false;
        $('b-fest').onclick = () => this.show();
        $('f-close').onclick = $('f-cross').onclick = () => { this.show(false); this.app.lock(); };
        $('f-langs').onclick = e => { const l = e.target.closest('button')?.dataset.lang; if (l) this.app.tours.setLang(l); };
        $('f-list').onclick = e => { const id = e.target.closest('button')?.dataset.id; if (id) this.go(data.festivals.find(f => f.id === id)); };
        $('f-tabs').onclick = e => { const t = e.target.closest('button')?.dataset.tab; if (t) { this.tab = t; this.turn(); $('festivals').scrollTop = 0; } };
        $('f-year').onclick = e => {
            const m = e.target.closest('button')?.dataset.month, item = m && $('f-list').querySelector(`[data-month="${m}"]`);
            if (item) this.scrollTo(item);
        };
        this.turn();
        this.words();
    }

    scrollTo(item) { $('festivals').scrollTo({ top: item.offsetTop - $('f-year').offsetHeight - 8, behavior: 'smooth' }); }

    // Petra itself, the festivals, the Dimoni or the traditional life
    turn() {
        for (const b of $('f-tabs').children) { b.classList.toggle('on', b.dataset.tab === this.tab); b.setAttribute('aria-selected', b.dataset.tab === this.tab); }
        $('f-petra').hidden = this.tab !== 'petra';
        $('f-feasts').hidden = this.tab !== 'feasts';
        $('f-dimoni').hidden = this.tab !== 'dimoni';
        $('f-life').hidden = this.tab !== 'life';
    }

    word(k) { return this.data.words[k][this.lang]; }

    // `tours` calls this too, when another language is chosen there
    words() {
        const { app, data } = this;
        if (!data) return;
        const lang = this.lang = app.tours.lang || 'en', now = today(), all = app.tours.data?.languages || { en: 'English' };
        const dates = o => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { timeZone: 'UTC', ...o }), say = (t, o) => dates(o).format(t);
        const far = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
        const list = data.festivals.map(f => ({ f, t: nextOf(f.when, now), weekly: f.when.weekly !== undefined })).sort((a, b) => a.weekly - b.weekly || a.t - b.t);
        $('festivals').lang = lang;
        label($('b-fest'), this.word('title'));
        $('f-title').textContent = this.word('head');
        const tab = (k, name) => { $('f-tabs').querySelector(`[data-tab=${k}]`).textContent = name; };
        this.about.words(lang);
        tab('petra', 'Petra');
        tab('feasts', this.word('feasts'));
        this.life.words(lang);
        tab('life', this.life.word('tab'));
        $('f-close').textContent = this.word('close');
        $('f-cross').setAttribute('aria-label', this.word('close'));
        $('f-note').firstChild.textContent = `${this.word('note')} `;
        $('f-langs').innerHTML = Object.entries(all).map(([k, v]) => `<button data-lang="${k}" lang="${k}" class="${k === lang ? 'on' : ''}">${v}</button>`).join('');
        const months = new Set(list.filter(e => !e.weekly).map(e => new Date(e.t).getUTCMonth())), first = new Date(now).getUTCMonth();
        $('f-year').innerHTML = Array.from({ length: 12 }, (_, i) => (first + i) % 12).map(m => {
            const t = Date.UTC(2001, m, 1), long = say(t, { month: 'long' });
            return `<button data-month="${m}" aria-label="${long}" title="${long}" ${months.has(m) ? '' : 'disabled'}>${say(t, { month: 'narrow' })}</button>`;
        }).join('');
        $('f-list').innerHTML = list.map(({ f, t, weekly }, i) => {
            const days = f.when.days || 1, left = Math.round((t - now) / DAY), on = left <= 0, end = t + (days - 1) * DAY;
            const full = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
            const when = weekly ? this.word('week') : days > 1 ? dates({ day: 'numeric', month: 'long', year: 'numeric' }).formatRange(t, end) : say(t, full);
            const wait = on ? this.word('now') : weekly ? far.format(left, 'day') : left < 60 ? far.format(left, 'day') : far.format(Math.round(left / 30.44), 'month');
            const day = weekly ? `<b>${say(t, { weekday: 'short' })}</b>` : `<b>${say(t, { day: 'numeric' })}${days > 1 ? `–${say(end, { day: 'numeric' })}` : ''}</b><span>${say(t, { month: 'short' })}</span>`;
            const go = f.place !== undefined || f.at ? `<button data-id="${f.id}">${this.word('go')}</button>` : '';
            return `<li data-feast="${f.id}" data-month="${weekly ? '' : new Date(t).getUTCMonth()}" class="${i ? '' : 'next'}"><div class="day" aria-hidden="true">${day}</div><div>${i || on ? '' : `<em>${this.word('next')}</em>`}<h3>${f.name[lang]}</h3><p class="when">${when} · ${wait}</p><p>${f.text[lang]}</p>${go}</div></li>`;
        }).join('');
        const { words, intro, items, dates: mine } = this.story, near = mine.map(id => list.find(e => e.f.id === id)).sort((a, b) => a.t - b.t);
        tab('dimoni', words.tab[lang]);
        $('d-talk').querySelector('span').textContent = words.talk[lang];
        $('d-go').textContent = words.go[lang];
        $('d-intro').textContent = intro[lang];
        $('d-caption').textContent = words.caption[lang];
        $('f-dimoni').querySelector('img').alt = words.tab[lang];
        $('d-when').textContent = words.when[lang];
        $('d-dates').innerHTML = near.map(({ f, t }) => `<button data-id="${f.id}"><b>${f.name[lang]}</b> ${say(t, { day: 'numeric', month: 'long', year: 'numeric' })}</button>`).join('');
        $('d-list').innerHTML = items.map(i => `<li><h3>${i.name[lang]}</h3><p>${i.text[lang]}</p></li>`).join('');
    }

    // ------------------------------------------------------------ the Dimoni
    get beside() {
        const { pos, fly, tours, started } = this.app, p = this.dimoni && { x: this.dimoni.at[0], z: this.dimoni.at[2] };      // his place, also while he hops about
        return !!p && started && !fly && !tours.touring && !tours.beside && Math.hypot(pos.x - p.x, pos.z - p.z) < BESIDE;
    }

    tale() { this.tab = 'dimoni'; this.turn(); this.show(true); }

    // A click or tap at x, y from -1 to 1: was it on him?
    pick(x, y) {
        if (!this.dimoni || this.open || this.app.tours.touring) return false;
        const ray = new THREE.Raycaster(), p = this.dimoni.group.position;
        ray.setFromCamera(new THREE.Vector2(x, y), this.app.camera);
        if (_p.set(p.x, p.y + 1.1, p.z).distanceTo(ray.ray.origin) > 14 || ray.ray.distanceToPoint(_p) > 0.7) return false;
        this.tale();
        return true;
    }

    // With glasses on there is no page to read, so his story in short is told beside him
    update(dt, vr) {
        if (!this.dimoni) return;
        const { app } = this, { tours } = app;
        this.dimoni.update(dt, app.camera.getWorldPosition(_p), tours.touring || this.open || !app.started);
        const near = this.beside;
        $('d-talk').hidden = !near || this.open || vr;
        if (near === this.wasNear) return;
        this.wasNear = near;
        if (!vr || !tours.speaker) return;
        if (near) tours.speaker.say(this.story.tell[this.lang], this.lang, 'dimoni', s => tours.show(s), () => setTimeout(() => { if (!tours.touring && !tours.speaker.talking) tours.show(''); }, 2500));
        else if (!tours.touring) { tours.speaker.stop(); tours.show(''); }
    }

    show(on = !this.open) {
        if (!this.data) return;
        const { app } = this;
        if (on) {
            app.tours.shut();
            app.finder.stop();
            app.finder.show(false);
            if (app.bigMap) app.toggleMap(false);
            document.exitPointerLock?.();
            this.words();                                         // the day may have changed
        }
        this.open = on;
        $('festivals').hidden = !on;
        app.ui.sync();
        if (on) $('festivals').scrollTop = 0;
    }

    // To where it happens
    go(f) {
        const { app } = this;
        this.show(false);
        app.tours.end(false);
        app.journey.go(() => { if (f.at) { const [x, z] = f.at, [a, b] = f.look; app.moveTo(...app.world.freeSpot(x, z), Math.atan2(x - a, z - b)); } else app.goTo(f.place); });
        app.toast(f.name[this.lang], 2600);
        app.lock();
    }

    key(code) {
        if (code === 'Enter' && !this.open && this.beside && !this.app.tours.open) { this.tale(); return true; }
        if (code === 'KeyI') { const on = !this.open || this.tab !== 'petra'; this.tab = 'petra'; this.turn(); this.show(on); return true; }
        if (code === 'KeyK' || this.open && code === 'Escape') { this.show(); return true; }
        return this.open;
    }
}
