// Bars, hotels, banks, shops and services on the map: buttons to choose a kind, a card for the one that is tapped with a way
// to go there, and the zoom of the big map. The list is in data/shops.json: x to the east, n to the north, in metres;
// `about` marks those of which only the street is certain.
import { json } from './files.js';
import { drawMap } from './ground.js';
import { onLanguage, t } from './lang.js';
import { MathUtils } from 'three';

const $ = id => document.getElementById(id), { clamp } = MathUtils;
export const KINDS = {                                                   // name, colour, and the sign drawn in a box of 24
    eat: ['Eat & drink', '#c4541a', 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2.5 1.5-3.5 5-3.5 9H17'],
    stay: ['Stay', '#6b4fa0', 'M3 6v13M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5M7 11.4v.1'],
    bank: ['Banks', '#1f6d9b', 'M4 10l8-6 8 6zM6 10v8M10 10v8M14 10v8M18 10v8M3.5 20h17'],
    shop: ['Shops', '#97700f', 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2'],
    health: ['Health', '#c2305e', 'M12 4v16M4 12h16'],
    useful: ['Useful', '#48566a', 'M12 11v8M12 5.5v.1'],
};
export const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = {};
for (const k in KINDS) ICON[k] = new Path2D(KINDS[k][2]);
const CLOSEST = 55;                                               // metres from the middle to the edge at the largest scale

export class Shops {
    constructor(app, base) {
        Object.assign(this, { app, list: [], kind: null, chosen: null, view: null, sharp: null });
        this.ready = json(base + 'shops.json').then(l => { this.list = l.map(s => ({ ...s, z: -s.n })); this.sync(); app.mapDirty = true; }).catch(e => console.warn('no shops', e));
        this.words();
        onLanguage(() => { this.words(); this.sync(); });
        $('m-kinds').onclick = e => { const b = e.target.closest('button'); if (b) this.choose(b.dataset.k || null); };
        $('m-in').onclick = () => this.zoom(1.8);
        $('m-out').onclick = () => this.zoom(1 / 1.8);
        $('m-go').onclick = () => { const s = this.chosen; app.toggleMap(false); this.visit(s); app.lock(); };
        $('m-lead').onclick = () => { const s = this.chosen; app.toggleMap(false); app.finder.start(app.finder.of(s)); };
        this.gestures($('minimap'));
    }

    words() {
        $('m-kinds').innerHTML = `<button data-k="">${t('All')}</button>` + Object.entries(KINDS).map(([k, [name, col, d]]) => `<button data-k="${k}" style="--c:${col}"><i>${svg(d)}</i>${t(name)}</button>`).join('');
    }

    // Only the map of the village has them, not the wide one or that of the hill
    get on() { return this.app.bigMap && !this.app.wide && !this.app.routes?.on && !this.app.crossing.away; }

    open() { this.kind = this.chosen = this.view = null; this.sync(); }

    sync() {
        const { on } = this, s = on && this.chosen;
        document.body.classList.toggle('map', !!this.app.bigMap);
        this.app.atlas?.sync();
        $('m-kinds').hidden = $('m-zoom').hidden = !on;
        $('m-card').hidden = !s;
        for (const b of $('m-kinds').children) { const mine = (b.dataset.k || null) === this.kind; b.classList.toggle('on', mine); b.setAttribute('aria-pressed', mine); }
        $('m-out').disabled = !this.view;
        if (s) {
            $('m-name').textContent = s.name;
            $('m-what').textContent = [t(s.what || ''), t(s.where) + (s.about ? t(' (exact house not checked)') : '')].filter(Boolean).join(' · ');
            $('m-card').style.setProperty('--c', KINDS[s.kind][1]);
        }
    }

    colour(s) { return KINDS[s.kind][1]; }

    // From the list beside the map: closer to it, with its card
    pick(s) { this.chosen = s; this.look(s.x, s.z, Math.min(this.app.mapped().half, 150)); }

    get shown() { return this.list.filter(s => !this.kind || s.kind === this.kind); }

    // One kind only, with the map just large enough for all of them
    choose(kind) {
        this.kind = kind;
        this.chosen = null;
        const l = this.shown;
        if (!kind || !l.length) this.view = null;
        else {
            const X = l.map(s => s.x), Z = l.map(s => s.z), [a, b, c, d] = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)];
            this.look((a + b) / 2, (c + d) / 2, Math.max(b - a, d - c) / 2 * 1.25 + 25);
        }
        this.sync();
    }

    // The part of the map that is shown; null is all of it
    look(cx, cz, half) {
        const P = this.app.world.plan, H = P.half, h = clamp(half, CLOSEST, H), keep = (v, m) => clamp(v, m + h - H, m + H - h);
        this.view = h > H * 0.97 ? null : { cx: keep(cx, P.cx), cz: keep(cz, P.cz), half: h };
        this.sync();
        this.sharp = null;
        clearTimeout(this.timer);
        const { view } = this;
        if (view) this.timer = setTimeout(() => { if (this.view === view && this.on) this.sharp = drawMap(this.app.world, Math.min(1400, $('minimap').width), view); }, 180);
    }

    // `u`, `v`: the point that stays where it is, from 0 to 1 across
    zoom(k, u = 0.5, v = 0.5) {
        const { cx, cz, half } = this.app.mapped(), h = clamp(half / k, CLOSEST, this.app.world.plan.half), d = 2 * (half - h);
        this.look(cx + (u - 0.5) * d, cz + (v - 0.5) * d, h);
    }

    // Drag with a finger or the mouse, pinch or turn the wheel. What was dragged is not a tap: see `moved`.
    gestures(c) {
        const down = new Map();
        const at = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
        const state = () => { const p = [...down.values()], n = p.length; return { u: p.reduce((s, q) => s + q[0], 0) / n, v: p.reduce((s, q) => s + q[1], 0) / n, d: n > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0 }; };
        c.addEventListener('pointerdown', e => {
            if (!down.size) { this.moved = false; this.from = at(e); }
            if (!this.on) return;
            down.set(e.pointerId, at(e));
            if (down.size > 1) this.moved = true;
            try { c.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
        });
        c.addEventListener('pointermove', e => {
            if (!down.has(e.pointerId)) return;
            const p = at(e), a = state();
            if (!this.moved && Math.hypot(p[0] - this.from[0], p[1] - this.from[1]) * c.clientWidth < 8) return;
            this.moved = true;
            down.set(e.pointerId, p);
            const b = state(), { cx, cz, half } = this.app.mapped();
            const h = a.d > 0.02 && b.d > 0.02 ? clamp(half * a.d / b.d, CLOSEST, this.app.world.plan.half) : half;
            this.look(cx + (2 * a.u - 1) * half - (2 * b.u - 1) * h, cz + (2 * a.v - 1) * half - (2 * b.v - 1) * h, h);
        });
        for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, e => down.delete(e.pointerId));
        c.addEventListener('wheel', e => { if (this.on) { e.preventDefault(); this.zoom(Math.exp(-clamp(e.deltaY, -120, 120) / 300), ...at(e)); } }, { passive: false });
    }

    // Where the signs go, in points of the screen: next to each other where they would cover one another
    place(size) {
        const { cx, cz, half } = this.app.mapped(), k = size / (2 * half), signs = k >= 0.5 || !!this.kind, r = signs ? k < 0.5 ? 10 : 12 : 5.5;
        const pins = this.app.pins().map(p => ({ x: p.u * size, y: p.v * size, r: this.app.pinSize(size) }));
        const out = this.shown.map(s => ({ s, x: (s.x - cx) * k + size / 2, y: (s.z - cz) * k + size / 2 }));
        if (!this.view) for (const p of out) { p.x = clamp(p.x, r + 3, size - r - 3); p.y = clamp(p.y, r + 3, size - r - 3); }      // just outside the map
        for (let n = 0; n < 12; n++) for (let i = 0; i < out.length; i++) {
            for (const p of pins) {                               // the numbers of the places stay where they are
                const a = out[i], dx = a.x - p.x || 0.01, dy = a.y - p.y, d = Math.hypot(dx, dy), gap = r + p.r + 1 - d;
                if (gap > 0) { a.x += dx / d * gap; a.y += dy / d * gap; }
            }
            for (let j = 0; j < i; j++) {
                const a = out[i], b = out[j], dx = a.x - b.x || 0.01, dy = a.y - b.y, d = Math.hypot(dx, dy), gap = (signs ? 2.05 : 1.6) * r - d;
                if (gap > 0) { a.x += dx / d * gap / 2; a.y += dy / d * gap / 2; b.x -= dx / d * gap / 2; b.y -= dy / d * gap / 2; }
            }
        }
        return { signs, r, k, out, pins };
    }

    draw(g, pixels, css) {
        const { signs, r, k, out, pins } = this.place(css), names = [];
        g.save();
        g.scale(pixels / css, pixels / css);
        for (const { s, x, y } of out) {
            const col = KINDS[s.kind][1], big = s === this.chosen, R = big ? Math.max(r, 12) * 1.25 : r;
            g.beginPath(); g.arc(x, y, R, 0, 7);
            g.fillStyle = col; g.fill();
            g.lineWidth = big ? 3 : 1.6; g.strokeStyle = '#fffaf0'; g.stroke();
            if (!signs && !big) continue;
            g.save();
            g.translate(x, y); g.scale(R / 17, R / 17); g.translate(-12, -12);
            g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff';
            g.stroke(ICON[s.kind]);
            g.restore();
        }
        if (signs && (k > 1.3 || this.kind)) {                    // names, as far as there is room
            g.font = "600 12px 'Instrument Sans', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round';
            const taken = [...out.map(p => [p.x, p.y, r]), ...pins.map(p => [p.x, p.y, p.r])].map(([x, y, q]) => [x - q, y - q, x + q, y + q]);
            for (const { s, x, y } of out) {
                const w = g.measureText(s.name).width / 2 + 2, mid = clamp(x, w + 3, css - w - 3), spots = [[mid, y + r + 3], [mid, y - r - 16], [x + r + 4 + w, y - 6], [x - r - 4 - w, y - 6]];
                const spot = spots.find(([a, b]) => a - w > 2 && a + w < css - 2 && b > 2 && b < css - 16 && !taken.some(t => a - w < t[2] && a + w > t[0] && b < t[3] && b + 13 > t[1]));
                if (!spot) continue;
                taken.push([spot[0] - w, spot[1], spot[0] + w, spot[1] + 13]);
                names.push([s, ...spot]);
            }
            g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,250,240,0.92)';
            for (const [s, x, y] of names) { g.strokeText(s.name, x, y); g.fillStyle = KINDS[s.kind][1]; g.fillText(s.name, x, y); }
        }
        g.restore();
    }

    // Small dots on the little map while walking
    dots(g, X, Y, size) {
        for (const s of this.list) {
            const x = X(s.x), y = Y(s.z);
            if (x < 0 || y < 0 || x > size || y > size) continue;
            g.beginPath(); g.arc(x, y, size / 42, 0, 7); g.fillStyle = KINDS[s.kind][1]; g.fill();
            g.lineWidth = size / 130; g.strokeStyle = '#fffaf0'; g.stroke();
        }
    }

    // A tap on the map. True when it was for this: a drag, one of the signs, or the end of the card.
    // `other`: how far from the finger the nearest number is, in points
    tap(u, v, other) {
        if (this.moved) { this.moved = false; return true; }
        if (!this.on) return false;
        const css = $('minimap').clientWidth, { signs, out } = this.place(css), near = out.map(p => ({ ...p, d: Math.hypot(p.x - u * css, p.y - v * css) })).filter(p => p.d < (signs ? 20 : 17)).sort((a, b) => a.d - b.d);
        if (near.length && near[0].d <= other) {
            if (!signs && near.length > 1) this.zoom(3.5, u, v);         // several under one finger: closer first
            else this.chosen = near[0].s;
        } else if (this.chosen) this.chosen = null;
        else return false;
        this.sync();
        return true;
    }

    // To the street in front of it, a few steps back, looking at it
    visit(s) {
        const { app } = this, W = app.world, start = { x: s.x, z: s.z };
        W.keep(start, 12);
        let [x, z] = W.freeSpot(start.x, start.z);
        const dx = x - s.x, dz = z - s.z, l = Math.hypot(dx, dz) || 1;
        for (let k = 0.5; k <= 5; k += 0.5) {
            const p = x + dx / l * k, q = z + dz / l * k, g = W.ground(p, q);
            if (g.built > -0.8 || g.street < 0.6 && g.paved < 0.6 || !W.within(p, q, 5)) { if (k > 0.5) { x += dx / l * (k - 0.5); z += dz / l * (k - 0.5); } break; }
            if (k === 5) { x = p; z = q; }
        }
        app.journey.go(() => app.moveTo(x, z, Math.hypot(s.x - x, s.z - z) > 0.5 ? Math.atan2(x - s.x, z - s.z) : app.yaw));
        // where only the street is known, the visitor already stands on the spot: its name in short
        if (Math.hypot(s.x - x, s.z - z) < 1.5) { app.ui.sign(null); app.toast(s.name, 2600); } else app.ui.sign({ x: s.x, z: s.z, name: s.name, what: [t(s.what || ''), t(s.where)].filter(Boolean).join(' · '), colour: this.colour(s) });
    }
}
