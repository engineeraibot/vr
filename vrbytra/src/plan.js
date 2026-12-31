// The map: the streets round the hotel, or the floor of the hotel where the visitor is, with the street at the bottom. Small in the
// corner, or large beside the list of places and rooms.
import * as THREE from 'three';
import { drawMap } from '../../vrpetra/src/ground.js';
import { onLanguage, t } from '../../vrpetra/src/lang.js';
import { at, back, wing, S0, S1, F1, G } from './frame.js';
import { PLACES, zone } from './places.js';
import { FLOORS, ROOMS } from './rooms.js';

const $ = id => document.getElementById(id), { clamp } = THREE.MathUtils;
const MIDDLE = [6.6, -12.4], HALF = 15;                                        // the square of a floor plan, metres
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const strip = (a, b, near, far) => [wing(a, near), wing(b, near), wing(b, far), wing(a, far)];
const HOUSE = [[0, 0], [16.39, 0], [16.39, -9.7], [16, -9.7], [16, -14.5], [8.6, -14.5], [8.6, -9.7], S0, S1, [-2.2, -24.78], [-1.05, -9.7]];
const YARD = [S0, S1, [13.04, -24.95], [13.04, -14.5], [8.6, -14.5], [8.6, -9.7]], POOL = box(13.04, 15.8, -24.95, -14.5);
const MARBLE = box(9.2, 12.5, -9.2, -4.75), LIFT = box(14, 15.5, -8.8, -7.4);
// what one can walk on, per floor; s: stairs, with the lines of their steps
const SHAPES = [
    { yard: [YARD], rooms: [box(5.3, 9.2, -4.6, 0), box(5.1, 9.2, -9.2, -4.6), box(9.2, 14, -5.85, -4.75), box(12.6, 14, -9.2, -4.75), box(6.45, 7.95, -9.75, -9.1), strip(0.3, 2.4, 0.05, -2.6)], stairs: [MARBLE], lift: [LIFT] },
    { yard: [POOL], rooms: [box(5.1, 9.2, -9.2, -4.75), box(9.2, 14, -5.85, -4.75), box(12.5, 14, -9.2, -4.75), box(1.5, 5.2, -9.2, -7.9), strip(-0.6, 12.1, -0.85, -2.1), box(9.07, 15.7, -14.03, -9.9), box(12.7, 13.7, -9.95, -9.1)], stairs: [MARBLE, box(8.1, 9.1, -4.75, -1.8)], lift: [LIFT] },
    { yard: [], rooms: [box(8.1, 10.2, -1.81, -1.04), box(8.1, 10.2, -4.365, -3.49)], stairs: [box(8.1, 9.1, -3.49, -1.8), box(9.2, 10.2, -3.49, -1.81)], lift: [] },
];
// the lines of the steps
const STEPS = { marble: [...Array(7)].flatMap((_, i) => [[[9.2 + i * 0.314, -5.85], [9.2 + i * 0.314, -4.75]], [[9.2 + i * 0.314, -9.2], [9.2 + i * 0.314, -8.1]], [[11.4, -5.85 - i * 0.32], [12.5, -5.85 - i * 0.32]]]),
    attic: x => [...Array(10)].map((_, i) => [[x, -4.6 + i * 0.31], [x + 1, -4.6 + i * 0.31]]) };

const SIDES = ['Around the hotel', ...FLOORS];
// The floor for feet at a height: 0 to 2, or -1 outside
export function floorAt(X, Z, y) {
    if (!zone(X, Z, y)) return -1;
    return y > 6 ? 2 : y > 3.3 ? 1 : 0;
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
        const rooms = Object.entries(ROOMS).filter(([, r]) => r.floor === this.side - 1).map(([n]) => `<button data-room="${n}"><i class="room">${n}</i><span>${t('Room {n}', { n })}<small>${t('Watch the way there')}</small></span></button>`);
        $('m-list').innerHTML = [...places, ...rooms].join('');
        $('m-hint').textContent = t(this.side ? 'The street is at the bottom of the plan' : 'Tap the map or a place to go there');
        this.draw();
    }

    has(p) { return (p.y === undefined ? 0 : floorAt(p.x, p.z, p.y) + 1) === this.side; }

    // Numbers on the large map, in pixels of the page
    pins(wide) {
        const k = this.view(wide, this.side, 1);
        const list = PLACES.map((p, i) => ({ place: i, text: i + 1, on: this.has(p), p: [p.x, p.z] })).filter(q => q.on);
        for (const [n, r] of Object.entries(ROOMS)) if (r.floor === this.side - 1) list.push({ room: n, text: n, p: at(r.face[0], r.face[1]) });
        return list.map(q => { const [x, y] = k(...q.p); return { ...q, x: clamp(x, 14, wide - 14), y: clamp(y, 14, wide - 14) }; });
    }

    // From the world to pixels: north up for the streets, the street down for a floor
    view(size, side, zoom) {
        const { pos, world: { plan } } = this.app;
        if (!side) { const S = size / (zoom === 1 ? 2 * plan.half : 90), [cx, cz] = zoom === 1 ? [plan.cx, plan.cz] : [pos.x, pos.z]; return Object.assign((X, Z) => [(X - cx) * S + size / 2, (Z - cz) * S + size / 2], { S, cx, cz }); }
        const top = side === 3, S = size / (zoom === 1 ? top ? 9 : 2 * HALF : top ? 8 : 17), [cx, cz] = zoom === 1 ? top ? [9.15, -2.7] : MIDDLE : back(pos.x, pos.z), here = (x, z) => [(x - cx) * S + size / 2, (z - cz) * S + size / 2];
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
        if (this.big) this.pins(wide).forEach(p => this.pin(g, p.x * r, p.y * r, String(p.text), !!p.room, r));
        else if (side) for (const [n, o] of Object.entries(ROOMS)) if (o.floor === side - 1) { const [x, y] = k(...at(...o.face)); if (Math.min(x, y) > -20 && Math.max(x, y) < size + 20) this.pin(g, x, y, n, true, r * 0.8); }
        if (side === now) this.arrow(g, ...k(app.pos.x, app.pos.z), app.yaw + (side ? this.turn : 0), this.big ? 11 * r : size * 0.062);
    }

    // how much a floor plan is turned against the world
    get turn() { if (this.angle === undefined) { const [a, b] = back(0, 0), [c, d] = back(0, -1); this.angle = Math.atan2(-(c - a), -(d - b)); } return this.angle; }

    floor(g, k, n) {
        const path = p => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...k.here(...q))); g.closePath(); }, fill = (list, colour) => { g.fillStyle = colour; for (const p of list) { path(p); g.fill(); } };
        const { yard, rooms, stairs, lift } = SHAPES[n];
        g.lineJoin = 'round';
        g.fillStyle = '#ffffff'; g.fillRect(...k.here(-40, 1.6), 80 * k.S, 6 * k.S);         // the street
        fill([HOUSE], '#d9b893');
        fill(yard, n ? '#efe6d2' : '#e9e3cf'); if (n === 1) fill([box(13.55, 15.3, -23.6, -17.6)], '#9fc6d3');
        g.strokeStyle = '#b08d66'; g.lineWidth = Math.max(1.5, 0.16 * k.S);
        for (const p of [...rooms, ...stairs, ...lift]) { path(p); g.stroke(); }
        fill(rooms, '#fffdf8'); fill(stairs, '#f3ddcb'); fill(lift, '#cfd6d1');
        g.strokeStyle = '#b8795a'; g.lineWidth = Math.max(1, 0.05 * k.S); g.beginPath();
        for (const [a, b] of [...(n < 2 ? STEPS.marble : []), ...(n ? STEPS.attic(8.1) : []), ...(n > 1 ? STEPS.attic(9.2) : [])].filter(([[, z]]) => n < 2 || z > -3.45)) { g.moveTo(...k.here(...a)); g.lineTo(...k.here(...b)); }
        g.stroke();
    }

    // The way of the film, on the floor that is shown
    way(g, k, n, r) {
        const { way } = this.app.guide;
        g.strokeStyle = '#1f7a4a'; g.lineWidth = 3.5 * r; g.lineCap = g.lineJoin = 'round'; g.beginPath();
        let pen = false;
        for (let i = 0; i < way.x.length; i += 4) {
            const y = way.feet[i], on = n < 0 ? true : n === 0 ? y < G + 2 : n === 1 ? y > G + 1.6 && y < F1 + 2.2 : y > F1 - 0.1 && back(way.x[i], way.z[i])[1] > -4.9 && back(way.x[i], way.z[i])[0] < 10.3;
            if (on) g[pen ? 'lineTo' : 'moveTo'](...k(way.x[i], way.z[i]));
            pen = on;
        }
        g.stroke();
    }

    pin(g, x, y, text, room, r) {
        g.font = `650 ${(room ? 11.5 : 12.5) * r}px 'Instrument Sans', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const w = room ? 30 * r : 22 * r, h = room ? 19 * r : 22 * r;
        g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fillStyle = room ? '#6b3b1f' : '#16110d'; g.fill();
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
