// The festivals and traditions of Petra through the year: a sheet that starts with the one that comes next. The days are
// worked out from the custom of each festival, so the list never runs out. In the language of the guided tours.
import { Life } from './life.js';

const $ = id => document.getElementById(id);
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
        this.tab = 'feasts';
        Promise.all(['festivals', 'life'].map(f => fetch(`${base}${f}.json`).then(r => r.json()))).then(([data, life]) => { this.life = new Life(life, base); this.build(data); }).catch(e => console.warn('no festivals', e));
    }

    build(data) {
        this.data = data;
        $('b-fest').hidden = false;
        $('b-fest').onclick = () => this.show();
        $('f-close').onclick = $('f-cross').onclick = () => { this.show(false); this.app.lock(); };
        $('f-langs').onclick = e => { const l = e.target.closest('button')?.dataset.lang; if (l) this.app.tours.setLang(l); };
        $('f-list').onclick = e => { const id = e.target.closest('button')?.dataset.id; if (id) this.go(data.festivals.find(f => f.id === id)); };
        $('f-tabs').onclick = e => { const t = e.target.closest('button')?.dataset.tab; if (t) { this.tab = t; this.turn(); $('festivals').scrollTop = 0; } };
        $('l-list').onclick = e => { const i = e.target.closest('button')?.dataset.item; if (i !== undefined) this.go(this.life.item(+i)); };
        $('f-year').onclick = e => {
            const m = e.target.closest('button')?.dataset.month, item = m && $('f-list').querySelector(`[data-month="${m}"]`);
            if (item) $('festivals').scrollTo({ top: item.offsetTop - $('f-year').offsetHeight - 8, behavior: 'smooth' });
        };
        this.turn();
        this.words();
    }

    // The festivals or the traditional life
    turn() {
        for (const b of $('f-tabs').children) { b.classList.toggle('on', b.dataset.tab === this.tab); b.setAttribute('aria-selected', b.dataset.tab === this.tab); }
        $('f-feasts').hidden = this.tab !== 'feasts';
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
        $('b-fest').querySelector('span').textContent = this.word('title');
        $('f-title').textContent = this.word('head');
        $('f-tabs').children[0].textContent = this.word('feasts');
        this.life.words(lang);
        $('f-tabs').children[1].textContent = this.life.word('tab');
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
            const wait = on && !f.when.about ? this.word('now') : weekly ? far.format(left, 'day') : left < 60 ? far.format(left, 'day') : far.format(Math.round(left / 30.44), 'month');
            const near = f.when.about ? '~' : '', day = weekly ? `<b>${say(t, { weekday: 'short' })}</b>` : `<b>${near}${say(t, { day: 'numeric' })}${days > 1 ? `–${say(end, { day: 'numeric' })}` : ''}</b><span>${say(t, { month: 'short' })}</span>`;
            const go = f.place !== undefined || f.at ? `<button data-id="${f.id}">${this.word('go')}</button>` : '';
            return `<li data-month="${weekly ? '' : new Date(t).getUTCMonth()}" class="${i ? '' : 'next'}"><div class="day" aria-hidden="true">${day}</div><div>${i || on ? '' : `<em>${this.word('next')}</em>`}<h3>${f.name[lang]}</h3><p class="when">${when} · ${wait}${f.when.about ? `<br>${this.word('about')}` : ''}</p><p>${f.text[lang]}</p>${go}</div></li>`;
        }).join('');
    }

    show(on = !this.open) {
        if (!this.data) return;
        const { app } = this;
        if (on) {
            app.tours.shut();
            if (app.bigMap) app.toggleMap(false);
            document.exitPointerLock?.();
            this.words();                                         // the day may have changed
        }
        this.open = on;
        $('festivals').hidden = !on;
        if (on) $('festivals').scrollTop = 0;
    }

    // To where it happens
    go(f) {
        const { app } = this;
        this.show(false);
        app.tours.end(false);
        const shop = f.shop && app.shops.list.find(s => s.name === f.shop);
        if (shop) app.shops.visit(shop); else if (f.at) { const [x, z] = f.at, [a, b] = f.look; app.moveTo(...app.world.freeSpot(x, z), Math.atan2(x - a, z - b)); } else app.goTo(f.place);
        app.toast(f.name[this.lang], 2600);
        app.lock();
    }

    key(code) {
        if (code === 'KeyK' || this.open && code === 'Escape') { this.show(); return true; }
        return this.open;
    }
}
