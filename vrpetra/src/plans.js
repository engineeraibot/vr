// Fronts of the real houses, from data/facades.json. Each front was read from a photo of that house (or,
// where there is none, copied from a similar house nearby) and says which openings stand on each floor:
//   W window with shutters   w glazed window     n small opening       D wooden door        R shuttered door
//   P arched wooden door     A arched garage     a arched iron gate    G painted garage     M metal garage
//   S shop window or glazed door   B balcony with a door   L doors on a long balcony   O open loggia or porch   . wall
import { t } from './lang.js';
import { rgb } from './build.js';
import { PAINT, door as realDoor, opening, pane, paneWidth, terrace } from './openings.js';
import { rng } from './world.js';

const WALL = {
    s: ['Sandstone', 'Golden stone', 'Sandstone', 'Old brown stone'], r: ['Rubble stone'], c: ['Cream plaster'], w: ['White plaster'],
    y: ['Yellow plaster'], o: ['Ochre plaster'], t: ['Tan plaster'], p: ['Pink plaster'], g: ['Grey cement'],
};
const SHUTTER = { g: 'green', b: 'brown', u: 'blue', d: 'black', w: 'white', y: 'natural', l: 'turquoise', r: 'red', e: 'grey', c: 'cream' };
const BASE = { a: 'grey', g: 'grey', d: 'dark', s: 'stone', S: 'stone', r: 'rubble', R: 'rubble', t: 'tan', c: 'cream', w: 'white', y: '#d9b36a', p: '#d79a7c', u: '#2f5d8c' };
const KIND = {
    0: { W: 'window', w: 'glass', n: 'attic', D: 'door', R: 'persiana', P: 'portalWood', A: 'portal', a: 'gate', G: 'garage', M: 'roller', S: 'shop', B: 'persiana', L: 'persiana', O: 'porch' },
    1: { W: 'window', w: 'glass', n: 'attic', D: 'window', R: 'persiana', P: 'glass', A: 'open', a: 'glass', G: 'open', M: 'open', S: 'glass', B: 'persiana', L: 'persiana', O: 'open' },
};
const WIDE = 'GMASO';                       // these take more of the front than a window
const STEP = rgb('#d9c8a2'), STONE = rgb('#e8dac2');

export class FacadePlans {
    constructor(world) {
        this.world = world;
        const { houses, tones, fronts } = world.facades;
        this.houses = houses;
        this.tones = tones;                        // measured colours of the wall and the shutters
        this.byId = new Map(world.data.buildings.map(b => [b.id, b]));
        this.parts = new Map();
        this.walls = new Map();
        this.source = new Map();                   // where the look of each house comes from
        fronts.forEach((f, n) => {
            f.n = n;
            f.most = Math.max(...f.r.map(r => r.length));
            for (const [id, part, wall, at] of f.e) {
                if (!f.g || !this.parts.has(id + '/' + part)) this.parts.set(id + '/' + part, f.w);
                if (!f.g || !this.source.has(id)) this.source.set(id, f.g ? 'front copied from a similar house nearby' : 'front read from its photo');
                this.walls.set(`${id}/${part}/${wall}`, { front: f, at });
            }
        });
    }

    // For the editor: is this house like the real one?
    origin(id) {
        const doubt = this.world.facades.doubtful.find(d => d[0] === id);
        if (doubt) {
            const [a, b] = doubt[4].match(/[\d.]+/g), floors = doubt[4].includes('the photo shows');
            return t('doubtful photo, not used: ') + t(floors ? 'the photo shows {a} floors, the measured height is {b} m' : 'the doors and windows in the photo need {a} m, the wall is {b} m long', { a, b });
        }
        return t(this.world.overrides[id]?.face ? 'modelled from street photos' : this.source.get(id) || 'front invented');
    }

    // Wall, shutters and base of a house, or of one part of it.
    style(id, part) {
        const code = this.parts.get(id + '/' + part) || this.houses[id];
        return code ? this.look(id, code) : null;
    }

    // The same for one wall, if it has a front of its own that differs from the rest: the sides of a corner house are often
    // not built or painted alike.
    side(id, part, wall) {
        const front = this.wall(id, part, wall)?.front;
        if (!front || !front.k && !front.j && front.w === this.houses[id] && front.w === this.parts.get(id + '/' + part)) return null;
        return this.look(id, front.w, front.k, front.j);
    }

    look(id, code, own, shutters) {
        const walls = WALL[code[0]];
        const st = { wall: walls[Math.floor(rng(id + 'w')() * walls.length)], shutters: SHUTTER[code[1]], tone: undefined, paint: undefined };
        if (BASE[code[2]]) st.base = BASE[code[2]];
        const [tone, paint] = this.tones[id] || [];
        // A front of its own does not take the colours measured on another front of the house.
        if (own || tone && code === this.houses[id]) st.tone = '#' + (own || tone);
        if (shutters || paint && code[1] === this.houses[id][1]) st.paint = '#' + (shutters || paint);
        return st;
    }

    wall(id, part, wall) { return this.walls.get(`${id}/${part}/${wall}`); }

    // Height of the street and of the highest wall along a whole front, so that its floors are level.
    measure(front) {
        const W = this.world;
        let sum = 0, all = 0, top = 0;
        for (const [id, part, wall] of front.e) {
            const v = this.byId.get(id).v[part], p = v.pts[wall], q = v.pts[(wall + 1) % v.pts.length];
            const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
            sum += l * W.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
            all += l;
            top = Math.max(top, v.tall - 0.9);
        }
        if (front.h) top = front.h - 0.25;             // measured, from the street to the edge of the roof
        front.ground = sum / all;
        const rows = front.r.length, low = rows > 1 && !/[^wnO.]/.test(front.r[rows - 1])
            && !(front.r[rows - 1].includes('O') && /^[iswg]r/.test(front.b?.split(' ').pop()));       // a terrace with a railing is a whole floor
        front.step = Math.min(3.4, Math.max(2.5, top / (rows - (low ? 0.35 : 0))));
        front.low = low;
    }

    // Where each letter of a front stands in the photo, in metres from its left end: { m: middle, row: [start, end] of a
    // whole row of L or O }, see tools/places.txt. Fronts without a place for their openings get nothing.
    spots(front) {
        if (front.c === undefined) return null;
        return front.spots ||= front.c.split('/').map((line, floor) => {
            const marks = line.split(' ').filter(k => k), out = [];
            for (const { 0: k, index } of front.r[floor].matchAll(/L+|O+|[^.LO]/g)) {
                const [a, b] = marks.shift().split('-').map(v => v / 1000 * front.l);
                [...k].forEach((_, j) => out[index + j] = b === undefined ? { m: a } : { m: a + (b - a) * (j + 0.5) / k.length, row: [a, b] });
            }
            return out;
        });
    }

    // Size of each opening where it could be measured in the photo, in metres: { w, h, y: foot over the street, if known }
    sizes(front) {
        if (!front.z) return null;
        return front.sizes ||= front.z.split('/').map((line, floor) => {
            const marks = line.split(' '), out = [];
            for (const { 0: k, index } of front.r[floor].matchAll(/L+|O+|[^.LO]/g)) {
                const m = marks.shift();
                if (k.length === 1 && m && m !== '-') { const [w, h, y] = m.split(',').map(v => v / 100); out[index] = { w, h, y }; }
            }
            return out;
        });
    }

    // How wide the opening at place i can be before it meets the next one, or the end of the front.
    room(spot, share, i, length) {
        const { m } = spot[i];
        let room = 2 * Math.min(m, length - m);
        spot.forEach((o, k) => { if (o && k !== i) room = Math.min(room, 2 * Math.abs(o.m - m) * share[i] / (share[i] + share[k])); });
        return Math.max(0.55, room - 0.12);
    }

    // Flower pots along the foot of the wall, where there is no door.
    pots(F, holes, r, out) {
        const clay = rgb('#b5653f'), greens = ['#4d6b2f', '#64803a', '#3f5d35'];
        for (let s = 0.4; s < F.l - 0.35; s += 0.55 + r() * 0.9) {
            if (r() < 0.3 || holes.some(h => h.y0 < F.ground(s) + 0.5 && h.a < s + 0.35 && h.b > s - 0.35)) continue;
            const k = 0.7 + r() * 0.6, [x, y, z] = F.at(s, F.ground(s), 0.27), green = rgb(greens[Math.floor(r() * 3)]), S = out.sills;
            S.prism(x, y, z, 0.13 * k, 0.19 * k, 0.32 * k, 8, 3, clay);
            const w = (0.2 + r() * 0.1) * k, h = (0.22 + r() * 0.25) * k;
            S.prism(x, y + 0.3 * k, z, w * 0.5, w, h * 0.5, 6, 1, green.map(v => v * 0.75), r() * 6);
            S.prism(x, y + 0.3 * k + h * 0.5, z, w, w * 0.25, h * 0.5, 6, 1, green, r() * 6);
        }
    }

    // A terrace, porch or gallery from s0 to s1 along the wall `F`, see balconies.txt.
    wide(list, extra, { F, front, floor, rail, c, n, colour, s0, s1 }) {
        const a = Math.max(0.16, s0 + 0.12), b = Math.min(F.l - 0.16, s1 - 0.12), w = b - a;
        if (w < 0.8) return;
        const y = front.ground + floor * front.step + 0.1, low = front.low && floor === front.r.length - 1;
        if (rail[1] === 'c') return void extra.push({ a, b, y0: y, rail });
        const [style, , arch] = rail, up = !floor || style !== 'n' && style !== 'm' ? 0 : low ? 0.6 : 0.9;       // height of the wall below it
        const h = low ? 1.7 - up : Math.min(2.55, front.step - 0.45) - up, bays = arch ? Math.max(1, Math.round(w / 2.7)) : 1;
        for (let i = 0; i < bays; i++) {
            const p = a + w * i / bays + (i ? 0.16 : 0), q = a + w * (i + 1) / bays - (i < bays - 1 ? 0.16 : 0), m = (p + q) / 2;
            const count = c === 'O' ? 1 : Math.max(1, Math.round(n / bays)), doors = [];
            for (let k = 0; k < count && !low && !up; k++) if (q - p > count * 1.25) doors.push(p + (q - p) * (k + 0.5) / count);
            const t = terrace(p, q, h, !floor ? 1.4 : low ? 0.9 : 1.2, arch, doors, colour);
            t.y0 = floor ? y + up : Math.max(F.ground(p), F.ground(q)) + 0.06;
            t.y1 = t.y0 + h;
            t.floor = floor ? y : undefined;
            t.rail = up ? 'n' : rail;
            t.plain = front.m === 0;
            list.push(t);
        }
    }

    // The openings of the wall `F`, which is a piece of `front` starting `at` metres from its left end.
    openings({ front, at }, F, st, door, isFront, out) {
        if (front.step === undefined) this.measure(front);
        const r = rng('front' + front.n + '/' + at), list = [], runs = [];
        const doors = front.d ? front.d.split(' ') : [];        // one for each door of the ground floor
        const shutters = { code: front.w[1], colour: rgb(st.paint || PAINT[st.shutters] || st.shutters || PAINT.green) };
        const panes = front.x === undefined ? null : front.x.split('/').map(k => k.match(/\d[a-z]?[A-Z]?/g) || []);      // one for each window
        const rails = front.b ? front.b.split(' ') : [], extra = [];             // one for each balcony, row of L and row of O
        const spots = this.spots(front), sizes = this.sizes(front);
        front.r.forEach((row, floor) => {
            const marks = [...row].map(c => panes && 'Wwn'.includes(c) ? panes[floor].shift() : null);
            const share = [...row].map((c, i) => marks[i] ? 0.45 + 0.55 * paneWidth(marks[i]) : WIDE.includes(c) ? 1.5 : c === '.' ? 0.8 : 1);
            const total = share.reduce((a, b) => a + b, 0), unit = front.l / total;
            let x = 0, run = null, rail = null;
            const spot = spots?.[floor];
            [...row].forEach((c, i) => {
                const mid = (spot?.[i] ? spot[i].m : (x + share[i] / 2) * unit) - at;
                // an empty place beside it leaves more room
                const room = spot?.[i] ? this.room(spot, share, i, front.l) : unit * (share[i] + (row[i - 1] === '.' ? 0.5 : 0) + (row[i + 1] === '.' ? 0.5 : 0)) - 0.3;
                const from = x;
                x += share[i];
                if (c === 'B' || 'LO'.includes(c) && row[i - 1] !== c) rail = rails.shift() || null;
                if (rail && 'BLO'.includes(c) && 'rc'.includes(rail[1])) {
                    // set into the house, or closed with windows: one wide opening for the whole row
                    if (c !== 'B' && row[i - 1] === c) return;
                    let k = i + 1, to = x;
                    while (c !== 'B' && row[k] === c) to += share[k++];
                    const wide = spot?.[i] && (c === 'B' ? [spot[i].m - unit / 2, spot[i].m + unit / 2] : spot[i].row);
                    this.wide(list, extra, { F, front, floor, rail, c, n: k - i, colour: shutters.colour, s0: (wide ? wide[0] : from * unit) - at, s1: (wide ? wide[1] : to * unit) - at });
                    return;
                }
                const code = !floor && 'DRPAaGMS'.includes(c) ? doors.shift() : null;
                if (c !== 'L') run = null;
                if (c === '.' || mid < 0 || mid > F.l) return;
                let kind = KIND[floor ? 1 : 0][c], own = false;
                if (!floor && isFront && door && /[DRPAaGMS]/.test(c)) { kind = door; door = null; own = true; }
                if (kind === 'window' && r() < 0.2) kind = 'pane';
                const y = front.ground + floor * front.step + 0.1, low = front.low && floor === front.r.length - 1;
                const place = Math.max(0.5, Math.min(room, F.l - 0.3)), real = code && code !== '~' && !own && !(c === 'S' && code[0] === 'v');
                const mark = marks[i], size = sizes?.[floor]?.[i];
                const h = mark ? pane(c, mark, shutters, place, r, size, floor > 0) : real ? realDoor(c, code, shutters, place, r, size) : opening(kind, 0, 0, st.paint || st.shutters, place, size);
                kind = h.kind;
                const w = (h.b - h.a) / 2, s = Math.min(Math.max(mid, w + 0.14), F.l - w - 0.14), g = F.ground(s);
                h.a = s - w; h.b = s + w;
                h.floor = floor ? y + 0.15 : g + 0.3;
                h.plain = front.m === 0;
                if (low && mark) h.y1 = Math.min(h.y1, h.round ? 0.62 : 0.85);
                else if (low && kind !== 'attic') h.y1 = kind === 'open' ? 1.0 : 0.75;
                const onGround = !floor && !['window', 'pane', 'glass', 'attic'].includes(kind);
                if (onGround) { h.y0 = Math.max(F.ground(h.a), F.ground(h.b)) + 0.06; h.floor = undefined; }
                else if (mark) h.y0 = low ? y + 0.6 : floor ? y + h.sill : Math.max(y + h.sill, g + Math.min(0.7, h.sill));
                else if (!floor) h.y0 = Math.max(y + 0.9, g + 0.8) + (kind === 'attic' ? 0.45 : 0);
                else if (kind === 'persiana') h.y0 = y + 0.05;
                else h.y0 = y + (low ? 0.6 : kind === 'attic' ? 1.15 : 0.92);
                if (floor && c === 'R') h.y1 = 2.05;
                if (size) {
                    if (h.y0 && !onGround && size.y !== undefined) { h.y0 = Math.max(front.ground + size.y, g + 0.05); h.floor = Math.min(h.floor, h.y0); }
                    h.y1 = size.h + (onGround ? Math.max(0, size.y || 0) : 0);      // a car may hide the foot of a door
                }
                h.y1 += h.y0;
                if (!real && (kind === 'door' || kind === 'portalWood')) { const v = 0.75 + r() * 0.5; h.tint = [v, v * (0.92 + r() * 0.1), v * 0.95]; }
                if (kind === 'open' && !low && (front.n % 2) && w > 0.7) h.rise = Math.min(0.5, w);
                if (floor && 'BL'.includes(c)) {
                    h.balcony = c;
                    h.rail = rail;
                    if (rail?.[2] === 'a') h.rise = (h.b - h.a) / 2;
                    if (c === 'L') { if (!run) runs.push(run = { a: h, b: h, y: h.y0, unit, rail, row: spot?.[i]?.row }); run.b = h; }
                }
                list.push(h);
            });
        });
        const holes = F.fit(list), body = st.tone ? rgb(st.tone) : STONE;
        for (const h of holes) {
            const s = (h.a + h.b) / 2, [style, form] = h.rail || 'ip';
            if (h.balcony && form === 'f') {
                if (style !== 'n') F.railing(out.sills, out.leaves, h.a - 0.04, h.b + 0.04, h.y0, 0.07, 0, 0.95, style, STONE);
            } else if (h.balcony === 'B') {
                const next = holes.filter(o => o !== h && o.balcony === 'B' && o.y0 === h.y0).map(o => Math.abs(o.a + o.b - h.a - h.b) / 2 - 0.05);
                const w = Math.min(h.b - h.a + 1.1, 2 * s - 0.1, 2 * (F.l - s) - 0.1, ...next);
                if (w > 1) F.balcony(out.sills, out.leaves, s, h.y0, w, 0.8, style, body);
            } else if (['door', 'persiana', 'glassDoor'].includes(h.kind) && !h.balcony && h.y0 < front.ground + 1.8) {
                F.block(out.sills, h.a - 0.08, h.b + 0.08, h.y0 - 0.5, h.y0, 0.28, STEP);
            } else if (h.kind === 'terrace' && h.rail[0] !== 'n') {
                F.railing(out.sills, out.leaves, h.a, h.b, h.y0, -0.04, -0.04, Math.min(0.98, (h.y1 - h.y0) * 0.55), h.rail[0], STONE);
            }
        }
        for (const g of extra) F.gallery(out.sills, out.leaves, g.a, g.b, g.y0, 0.75, Math.min(2.45, F.top((g.a + g.b) / 2) - g.y0 - 0.1), g.rail[0], body);
        if (front.p) this.pots(F, holes, r, out);
        for (const { a, b, y, unit, rail, row } of runs) {
            if (!holes.includes(a) && !holes.includes(b) || rail?.[1] === 'f') continue;
            const s0 = Math.max(0.05, row ? Math.min(row[0] - at, a.a - 0.15) : a.a - unit * 0.3);
            const s1 = Math.min(F.l - 0.05, row ? Math.max(row[1] - at, b.b + 0.15) : b.b + unit * 0.3);
            if (s1 - s0 > 1) F.balcony(out.sills, out.leaves, (s0 + s1) / 2, y, s1 - s0, 1.0, rail?.[0], body);
        }
        return holes;
    }
}
