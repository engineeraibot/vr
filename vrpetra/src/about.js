// The page about Petra itself: what it is, where its name comes from and what happened here. It opens from the first screen
// and with the key I. The texts, with the pages every fact comes from, are in data/about.json.
import { language, onLanguage } from './lang.js';

const $ = id => document.getElementById(id);

export class About {
    constructor(app, base) {
        Object.assign(this, { app, open: false });
        fetch(`${base}about.json`).then(r => r.json()).then(data => {
            this.data = data;
            $('about-open').hidden = false;
            $('about-open').onclick = () => this.show(true);
            $('a-cross').onclick = $('a-close').onclick = () => { this.show(false); if (app.started) app.lock(); };
            $('a-routes').onclick = () => { this.walk(); app.toggleMap(true); app.routes.show(true); };
            this.words();
            onLanguage(() => this.words());
        }).catch(e => console.warn('no page about Petra', e));
    }

    // Out of the page and into the village, also when the walk had not begun yet
    walk() {
        this.show(false);
        if (!this.app.started) this.app.start();
    }

    words() {
        const { words, intro, facts, items } = this.data, l = language(), say = k => words[k][l];
        $('about').lang = l;
        $('about-open').textContent = say('open');
        $('a-cross').setAttribute('aria-label', say('close'));
        $('a-close').textContent = say('close');
        $('a-routes').textContent = say('routes');
        $('a-intro').textContent = intro[l];
        $('a-caption').textContent = $('about').querySelector('img').alt = say('caption');
        $('a-more').firstChild.textContent = `${say('more')} `;
        $('a-facts').innerHTML = facts.map(f => `<div><dd>${f.value[l]}</dd><dt>${f.name[l]}</dt></div>`).join('');
        $('a-list').innerHTML = items.map(i => `<li><h3>${i.name[l]}</h3><p>${i.text[l]}</p></li>`).join('');
    }

    show(on = !this.open) {
        if (!this.data) return;
        const { app } = this;
        if (on) {
            app.tours.shut();
            app.festivals.show(false);
            if (app.bigMap) app.toggleMap(false);
            document.exitPointerLock?.();
        }
        this.open = on;
        $('about').hidden = !on;
        document.body.classList.toggle('about', on);
        if (on) { $('about').scrollTop = 0; $('a-cross').focus({ preventScroll: true }); }
    }

    key(code) {
        if (code === 'KeyI' || this.open && code === 'Escape') { this.show(); return true; }
        return this.open;
    }
}
