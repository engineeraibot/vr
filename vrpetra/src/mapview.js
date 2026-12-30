// The large map: a plate with the map on one side and, beside or below it, what it shows. Three maps share it: the village,
// Petra with Bonany, and the routes around. The signs, their card and the zoom are in shops.js, the lines in routes.js.
import { PLACES } from './world.js';
import { onLanguage, t } from './lang.js';

const $ = id => document.getElementById(id);

export class MapView {
    constructor(app) {
        this.app = app;
        this.key = '';
        $('m-modes').onclick = e => { const m = e.target.closest('button')?.dataset.mode; if (m) this.show(m); };
        $('m-list').onclick = e => {
            const d = e.target.closest('button')?.dataset;
            if (!d) return;
            if (d.shop) app.shops.pick(app.shops.list[d.shop]);
            else if (d.cross) app.crossing.pickPlace(+d.cross);
            else { app.toggleMap(false); app.visit(+d.place); app.lock(); }
        };
        onLanguage(() => { this.key = ''; this.sync(); });
    }

    get mode() { return this.app.routes?.on ? 'routes' : this.app.wide ? 'wide' : 'near'; }

    show(mode) {
        this.app.wide = mode === 'wide';
        this.app.routes.show(mode === 'routes');                 // this also starts the map of the village afresh
        $('atlas-side').scrollTop = 0;
    }

    // Follows what was chosen on the map
    sync() {
        const { app, mode } = this, { shops, crossing, routes } = app, on = !!app.bigMap;
        $('atlas').hidden = $('m-over').hidden = !on;
        if (!on) { this.key = ''; return; }
        const kind = mode === 'near' ? shops.kind : null, key = [mode, kind, crossing.away, shops.list.length, routes.list.length].join();
        if (key !== this.key) {
            this.key = key;
            const modes = [['near', crossing.away ? 'Bonany' : t('Village')], ['wide', t('Petra and Bonany')], ...(routes.list.length ? [['routes', t('Routes')]] : [])];
            $('m-modes').innerHTML = modes.map(([k, name]) => `<button data-mode="${k}" class="${k === mode ? 'on' : ''}" aria-pressed="${k === mode}">${name}</button>`).join('');
            $('m-hint').textContent = mode === 'routes' ? '' : t('Tap the map or a place to go there');
            $('m-list').innerHTML = this.rows(mode, kind);
        }
        for (const b of $('m-list').children) b.classList.toggle('on', !!b.dataset.shop && shops.list[b.dataset.shop] === shops.chosen);
    }

    rows(mode, kind) {
        const { shops, crossing, world } = this.app;
        if (mode === 'routes') return '';
        if (mode === 'wide') return crossing.marks().map(m => `<button data-cross="${m.place}"><i>${m.place + 1}</i><span>${m.name}</span></button>`).join('');
        if (kind) return shops.list.map((s, i) => (s.kind === kind ? `<button data-shop="${i}" style="--c:${shops.colour(s)}"><i class="dot"></i><span>${s.name}<small>${t(s.what || '') || t(s.where)}</small></span></button>` : '')).join('');
        return PLACES.map((p, i) => (crossing.away && i && !world.site.covers(p.x, p.z) ? '' : `<button data-place="${i}"><i>${i + 1}</i><span>${t(p.name)}</span></button>`)).join('');
    }
}
