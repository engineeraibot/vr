// The map: the streets round the hotel, or the floor of the hotel where the visitor is, with the street at the bottom. Small in the
// corner, or large beside the list of places and rooms.
import * as THREE from 'three';
import { drawMap } from '../../vrpetra/src/ground.js';
import { onLanguage, t } from '../../vrpetra/src/lang.js';
import { BASIN, DINING, F1, G, GALLERY, HALL, KITCHEN, LEN, LOBBY, LOGGIA, PANTRY, PATIO, POOL, PORTAL, SALON, STAIRS, YOGA, at, back, sol } from './frame.js';
import { ROOMS } from './rooms.js';
import { PLACES, zone } from './places.js';

const $ = id => document.getElementById(id), { clamp } = THREE.MathUtils;
const MIDDLE = [12.7, -14.6], HALF = 18.5;                                     // the square of a floor plan, metres
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], of = r => box(...r);
const HOUSE = [[0, 0], [LEN, 0], [27, -16.1], [18.4, -16.1], [18.35, -31.7], [sol(-31.3), -31.3]];
const STEP = [[12.95, 15.35, -6.5, -5.3], [15.4, 16.6, -9, -6.5], [13.3, 15.4, -10.1, -8.95]];          // the three flights
const lines = STEP.flatMap(([x0, x1, z0, z1], k) => Array.from({ length: 8 }, (_, i) => { const t = i / 7.5; return k === 1 ? [[x0, z1 + (z0 - z1) * t], [x1, z1 + (z0 - z1) * t]] : [[x0 + (x1 - x0) * t, z0], [x0 + (x1 - x0) * t, z1]]; }));
// what one can walk on, per floor; the passages through the walls belong to the rooms
export const FLOORS = ['Ground floor', 'First floor'];
const SHAPES = [
    { yard: [of(PATIO), of(POOL)], water: [of(BASIN)], arches: [of(LOGGIA), [[sol(PORTAL), PORTAL - 1.05], [4.35, PORTAL - 1.05], [4.35, PORTAL + 1.05], [sol(PORTAL), PORTAL + 1.05]]],
        rooms: [of(HALL), of(LOBBY), of(STAIRS), of(DINING), of(KITCHEN), of(PANTRY), of(YOGA), [[sol(-5.7) + 0.45, -5.7], [4.15, -5.7], [4.15, -12], [sol(-12) + 0.45, -12]],
            box(7.2, 8.5, -0.5, 0), box(6.3, 9.3, -5.35, -4.7), box(12.1, 12.6, -9.9, -5.5), box(4.1, 4.65, -8.25, -7.2), box(8.45, 9.95, -10.55, -10), box(14.5, 15.5, -10.6, -10), box(17.1, 18.1, -10.6, -9.5), box(19.48, 20.42, -10.05, -9.5), box(14, 14.55, -12.85, -11.55), box(18.7, 19.25, -14, -12.5), box(14.75, 15.75, -16.45, -15.9), box(14, 14.55, -17.83, -16.87), box(14, 14.55, -22.78, -21.82), box(12.2, 13.3, -24.4, -23.85)],
        stairs: STEP.map(of) },
    { yard: [], water: [], arches: [], rooms: [box(7.2, 13.3, -10.1, -5.3), box(13.25, 16.6, -10.1, -5.3), of(GALLERY), box(7.9, 9.3, -10.6, -10)], stairs: STEP.map(of) },
];

const SIDES = ['Around the hotel', ...FLOORS];
// The floor for feet at a height: 0 or 1, or -1 outside
export function floorAt(X, Z, y) {
    if (!zone(X, Z, y)) return -1;
    return y > F1 - 1.4 ? 1 : 0;
}

export class Plan {
    constructor(app) {
        this.app = app;
        this.big = false;
        this.streets = drawMap(app.world, 1024);
        const c = $('minimap');
        c.onclick = e => {
            if (!this.big) return this.show(true);
            const b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
            const pin = this.pins(b.width).map(p => ({ ...p, d: Math.hypot(p.x - x, p.y - y) })).sort((p, q) => p.d - q.d)[0];
            if (pin?.d < 24) return this.choose(pin);
            if (this.side) return;
            const { cx, cz, half } = app.world.plan, spot = app.world.freeSpot(cx + (2 * x / b.width - 1) * half, cz + (2 * y / b.height - 1) * half);
            this.show(false);
            app.travel(() => app.moveTo(...spot, -Infinity, app.yaw));
        };
        $('m-close').onclick = () => { this.show(false); app.lock(); };
        $('m-modes').onclick = e => { const b = e.target.closest('button'); if (b) { this.side = +b.dataset.i; this.write(); } };
        $('m-list').onclick = e => { const b = e.target.closest('button'); if (b) this.choose(b.dataset); };
        onLanguage(() => { if (this.big) this.write(); });
    }

    choose({ place, room }) {
        this.show(false);
        if (room) this.app.ui.find(room); else { this.app.visit(+place); this.app.lock(); }
    }

    show(on = !this.big) {
        const { app } = this;
        if (on === this.big) return;
        if (on) { app.ui.open(null); app.ui.room(false); document.exitPointerLock?.(); this.side = app.fly ? 0 : floorAt(app.pos.x, app.pos.z, app.feet) + 1; }
        this.big = on;
        $('atlas').hidden = $('m-over').hidden = !on;
        $('minimap').classList.toggle('big', on);
        document.body.classList.toggle('map', on);
        $('b-map').classList.toggle('on', on);
        if (on) this.write();
        this.draw();
    }

    // The buttons of the floors, and what there is on the chosen one
    write() {
        $('m-modes').innerHTML = SIDES.map((s, i) => `<button data-i="${i}" class="${i === this.side ? 'on' : ''}" aria-pressed="${i === this.side}">${t(s)}</button>`).join('');
        const places = PLACES.map((p, i) => ({ p, i })).filter(({ p }) => this.has(p)).map(({ p, i }) => `<button data-place="${i}"><i>${i + 1}</i><span>${t(p.name)}</span></button>`);
        const rooms = Object.entries(ROOMS).filter(([, r]) => r.floor === this.side - 1).map(([id, r]) => `<button data-room="${id}"><i class="room"><svg class="i" aria-hidden="true"><use href="#i-bed"/></svg></i><span>${t(r.name)}<small>${t('Watch the way there')}</small></span></button>`);
        $('m-list').innerHTML = [...places, ...rooms].join('');
        $('m-hint').textContent = t(this.side === 2 ? 'The rooms are drawn where the photos fit best. Their real positions may differ.' : this.side ? 'The street is at the bottom of the plan' : 'Tap the map or a place to go there');
        this.draw();
    }

    has(p) { return (p.y === undefined ? 0 : floorAt(p.x, p.z, p.y) + 1) === this.side; }

    // Numbers on the large map, in pixels of the page
    pins(wide) {
        const k = this.view(wide, this.side, 1);
        const list = PLACES.map((p, i) => ({ place: i, text: String(i + 1), on: this.has(p), p: [p.x, p.z] })).filter(q => q.on);
        for (const [id, r] of Object.entries(ROOMS)) if (r.floor === this.side - 1) list.push({ room: id, text: t(r.short), p: at(...r.pin) });
        return list.map(q => { const [x, y] = k(...q.p); return { ...q, x: clamp(x, 14, wide - 14), y: clamp(y, 14, wide - 14) }; });
    }

    // From the world to pixels: north up for the streets, the street down for a floor
    view(size, side, zoom) {
        const { pos, world: { plan } } = this.app;
        if (!side) { const S = size / (zoom === 1 ? 2 * plan.half : 90), [cx, cz] = zoom === 1 ? [plan.cx, plan.cz] : [pos.x, pos.z]; return Object.assign((X, Z) => [(X - cx) * S + size / 2, (Z - cz) * S + size / 2], { S, cx, cz }); }
        const S = size / (zoom === 1 ? 2 * HALF : 17), [cx, cz] = zoom === 1 ? MIDDLE : back(pos.x, pos.z), here = (x, z) => [(x - cx) * S + size / 2, (z - cz) * S + size / 2];
        return Object.assign((X, Z) => here(...back(X, Z)), { S, here });
    }

    draw() {
        const c = $('minimap'), { app } = this, wide = c.clientWidth, size = Math.round(wide * Math.min(devicePixelRatio, 2));
        if (!size) return;
        if (c.width !== size) c.width = c.height = size;
        const g = c.getContext('2d'), now = app.fly ? 0 : floorAt(app.pos.x, app.pos.z, app.feet) + 1, side = this.big ? this.side : now, r = size / wide, k = this.view(size, side, this.big ? 1 : 2);
        g.fillStyle = '#dde4d1'; g.fillRect(0, 0, size, size);
        if (side) this.floor(g, k, side - 1);
        else {
            const { cx, cz, half } = app.world.plan, s = 1024 / (2 * half), w = size / k.S;
            g.drawImage(this.streets, (k.cx - w / 2 - cx + half) * s, (k.cz - w / 2 - cz + half) * s, w * s, w * s, 0, 0, size, size);
        }
        if (app.guide.on && (!this.big || side)) this.way(g, k, side - 1, r);
        if (this.big) this.pins(wide).forEach(p => this.pin(g, p.x * r, p.y * r, p.text, !!p.room, r));
        if (side === now) this.arrow(g, ...k(app.pos.x, app.pos.z), app.yaw + (side ? this.turn : 0), this.big ? 11 * r : size * 0.062);
    }

    // how much a floor plan is turned against the world
    get turn() { if (this.angle === undefined) { const [a, b] = back(0, 0), [c, d] = back(0, -1); this.angle = Math.atan2(-(c - a), -(d - b)); } return this.angle; }

    floor(g, k, n) {
        const path = p => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...k.here(...q))); g.closePath(); }, fill = (list, colour) => { g.fillStyle = colour; for (const p of list) { path(p); g.fill(); } };
        const { yard, water, arches, rooms, stairs } = SHAPES[n];
        g.lineJoin = 'round';
        g.fillStyle = '#ffffff'; g.fillRect(...k.here(-40, 6.4), 80 * k.S, 6 * k.S);         // Carrer Major, and Carrer des Sol beside it
        g.fillRect(...k.here(-6.2, 6.4), 5.6 * k.S, 60 * k.S);
        fill([HOUSE], '#dcbfa2'); fill(yard, '#e9e3cf'); fill(water, '#9fc6d3'); fill(arches, '#f2e6cf');
        if (n) { const a = Object.values(ROOMS).map(q => q.area); fill(a, '#edd9c6'); g.save(); g.setLineDash([0.35 * k.S, 0.3 * k.S]); g.strokeStyle = '#b98a72'; g.lineWidth = Math.max(1, 0.08 * k.S); for (const q of a) { path(q); g.stroke(); } g.restore(); }
        g.strokeStyle = '#a4746a'; g.lineWidth = Math.max(1.5, 0.16 * k.S);
        for (const p of rooms) { path(p); g.stroke(); }
        fill(rooms, '#fffdf8'); fill(stairs, '#f3ddcb');
        g.strokeStyle = '#b8795a'; g.lineWidth = Math.max(1, 0.05 * k.S); g.beginPath();
        for (const [a, b] of lines) { g.moveTo(...k.here(...a)); g.lineTo(...k.here(...b)); }
        g.stroke();
    }

    // The way of the film, on the floor that is shown
    way(g, k, n, r) {
        const { way } = this.app.guide;
        g.strokeStyle = '#1f7a4a'; g.lineWidth = 3.5 * r; g.lineCap = g.lineJoin = 'round'; g.beginPath();
        let pen = false;
        for (let i = 0; i < way.x.length; i += 4) {
            const y = way.feet[i], on = n < 0 || (n ? y > G + 1.6 : y < G + 2.6);
            if (on) g[pen ? 'lineTo' : 'moveTo'](...k(way.x[i], way.z[i]));
            pen = on;
        }
        g.stroke();
    }

    pin(g, x, y, text, room, r) {
        g.font = `650 ${(room ? 11.5 : 12.5) * r}px 'Instrument Sans', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const w = room ? g.measureText(text).width + 14 * r : 22 * r, h = room ? 20 * r : 22 * r;
        g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = room ? '#8a2a2c' : '#622f31'; g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.5 * r; g.stroke();
        g.fillStyle = '#fff'; g.fillText(text, x, y + 0.5 * r);
    }

    arrow(g, x, y, yaw, s) {
        g.save(); g.translate(x, y); g.rotate(-yaw);
        g.beginPath(); g.moveTo(0, -s * 1.25); g.lineTo(s * 0.85, s); g.lineTo(0, s * 0.5); g.lineTo(-s * 0.85, s); g.closePath();
        g.fillStyle = '#d43a22'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = s * 0.2; g.lineJoin = 'round'; g.stroke();
        g.restore();
    }
}
