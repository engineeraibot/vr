// Walks and rides that start in Petra, on the aerial photo of the country around it: a button for each one, its line, how long
// it takes and a file for the maps on the phone. The lines follow the paths of OpenStreetMap, see tools/routes.py.
import { language, onLanguage, t } from './lang.js';
import { toGps } from './survey.js';

const $ = id => document.getElementById(id);
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const WALK = svg('M13 4.5v.1M9 21l2.5-6L10 12l1-4 3 2 3 1M11 8l-3 2-1 3M11.5 15l3 2 1 4'), BIKE = svg('M6 13a3.5 3.5 0 1 0 .1 0M18 13a3.5 3.5 0 1 0 .1 0M6 16.5l4-7h5l3 7M10 9.5l3 7M15 9.5l-1-3h2.5M8.5 7h3');

export class Routes {
    constructor(app, base) {
        Object.assign(this, { app, base, list: [], on: false, chosen: null });
        fetch(`${base}routes.json`).then(r => r.json()).then(({ routes, photo }) => {
            this.list = routes;
            this.photo = photo;
            this.words();
            onLanguage(() => this.words());
            app.shops.words();
        }).catch(e => console.warn('no routes', e));
        $('m-routes').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) this.choose(this.list.find(r => r.id === b.dataset.id)); else this.show(false); };
        $('r-gpx').onclick = () => this.save();
    }

    words() {
        $('m-routes').innerHTML = `<button data-id="">← ${t('Village')}</button>` + this.list.map(r => `<button data-id="${r.id}" style="--c:${r.color}"><i>${r.kind === 'bike' ? BIKE : WALK}</i>${r.name[language()]}</button>`).join('');
        this.sync();
    }

    show(on) {
        if (on && !this.list.length) return;
        this.on = on;
        this.chosen = null;
        if (on && !this.image) { this.image = new Image(); this.image.onload = () => { this.app.mapDirty = true; }; this.image.src = `${this.base}routes.jpg`; }
        this.app.shops.open();
        this.sync();
    }

    choose(r) { this.chosen = r === this.chosen ? null : r; this.sync(); }

    sync() {
        const on = this.on && !!this.app.bigMap, r = on && this.chosen;
        $('m-routes').hidden = !on;
        document.body.classList.toggle('routes', on);
        $('r-card').hidden = !r;
        for (const b of $('m-routes').children) { const mine = !!r && b.dataset.id === r.id; b.classList.toggle('on', mine); b.setAttribute('aria-pressed', mine); }
        if (!r) return;
        const number = v => new Intl.NumberFormat(language(), { maximumFractionDigits: 1 }).format(v);
        const long = h => { const m = Math.round(h * 60), a = Math.floor(m / 60), b = m % 60; return [a && `${a} h`, b && `${b} min`].filter(Boolean).join(' '); };
        const [foot, bike] = r.time;
        $('r-name').textContent = r.name[language()];
        $('r-data').textContent = [`${number(r.km)} km`, foot && t('{time} on foot', { time: long(foot) }), bike && t('{time} by bicycle', { time: long(bike) }), t('{n} m uphill', { n: Math.round(r.up / 10) * 10 })].filter(Boolean).join(' · ');
        $('r-text').textContent = r.text[language()];
        $('r-card').style.setProperty('--c', r.color);
    }

    // The part of the country on the map: all of it, or the chosen route
    get area() {
        const { x, z, half } = this.photo, r = this.chosen;
        if (!r) return { cx: x, cz: z, half };
        const X = r.line.map(p => p[0]), Z = r.line.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), d = Math.max(...Z);
        const h = Math.min(half, Math.max(b - a, d - c) / 2 * 1.1 + 100), keep = (v, m) => Math.min(m + half - h, Math.max(m - half + h, v));
        return { cx: keep((a + b) / 2, x), cz: keep((c + d) / 2, z), half: h };
    }

    draw(g, size) {
        const { cx, cz, half } = this.area, S = size / (2 * half), P = this.photo, i = this.image, at = ([x, z]) => [(x - cx + half) * S, (z - cz + half) * S];
        if (i?.complete && i.naturalWidth) g.drawImage(i, ...at([P.x - P.half, P.z - P.half]), 2 * P.half * S, 2 * P.half * S);
        g.lineJoin = g.lineCap = 'round';
        const u = size / 100, mine = this.chosen;
        for (const r of [...this.list].sort((a, b) => (a === mine) - (b === mine) || b.km - a.km)) {
            g.globalAlpha = mine && r !== mine ? 0.35 : 1;
            for (const [w, c] of [[r === mine ? 1.7 : 1.4, '#fffaf0'], [r === mine ? 1 : 0.8, r.color]]) {
                g.beginPath();
                for (const p of r.line) g.lineTo(...at(p));
                g.lineWidth = w * u; g.strokeStyle = c; g.stroke();
            }
        }
        g.globalAlpha = 1;
        const f = Math.max(size / 30, 13);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${f}px Georgia, serif`; g.lineWidth = f / 4; g.strokeStyle = 'rgba(40,25,10,0.75)'; g.fillStyle = '#fffaf0';
        for (const [name, x, z] of [['Petra', 60, 330], ['Bonany', -2130, 2480], ['Ariany', 30, -4330], ['Maria', -3180, -5930], ['Sa Valleta', 3560, 560]]) {
            const [a, b] = at([x, z]);
            if (a < f || b < f || a > size - f || b > size - f) continue;
            const w = g.measureText(name).width / 2 + 4, q = Math.min(size - w, Math.max(w, a));
            g.strokeText(name, q, b); g.fillText(name, q, b);
        }
        if (mine) { const [a, b] = at(mine.line[0]); g.beginPath(); g.arc(a, b, u * 1.3, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = u * 0.7; g.strokeStyle = mine.color; g.stroke(); }
    }

    // A tap chooses the nearest line, or lets go of it
    tap(u, v) {
        const { cx, cz, half } = this.area, x = cx + (2 * u - 1) * half, z = cz + (2 * v - 1) * half;
        const away = r => Math.min(...r.line.slice(1).map((b, i) => {
            const a = r.line[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
            return Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z);
        }));
        const [r] = this.list.map(r => ({ r, d: away(r) })).filter(q => q.d < half * 0.07).sort((a, b) => a.d - b.d);
        if (r ? r.r !== this.chosen : this.chosen) this.choose(r ? r.r : this.chosen);
    }

    // A GPX file, which map apps can open
    save() {
        const r = this.chosen, name = `Petra, ${r.name[language()]}`.replace(/&/g, '&amp;');
        const points = r.line.map(([x, z]) => { const [lat, lon] = toGps(x, z); return `<trkpt lat="${lat.toFixed(6)}" lon="${lon.toFixed(6)}"/>`; }).join('\n');
        const text = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Petra" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><copyright author="OpenStreetMap contributors"><license>https://www.openstreetmap.org/copyright</license></copyright></metadata>\n<trk><name>${name}</name><trkseg>\n${points}\n</trkseg></trk>\n</gpx>\n`;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'application/gpx+xml' }));
        a.download = `petra-${r.id}.gpx`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
}
