// Fronts of the real houses, from data/facades.json. Each front was read from a photo of that house (or,
// where there is none, copied from a similar house nearby) and says which openings stand on each floor:
//   W window with shutters   w glazed window     n small opening       D wooden door        R shuttered door
//   P arched wooden door     A arched garage     a arched iron gate    G painted garage     M metal garage
//   S shop window or glazed door   B balcony with a door   L doors on a long balcony   O open loggia or porch   . wall
import { rgb } from './build.js';
import { PAINT, door as realDoor, opening, pane, paneWidth } from './openings.js';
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
const STEP = rgb('#d9c8a2');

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
                this.parts.set(id + '/' + part, f.w);
                if (!f.g || !this.source.has(id)) this.source.set(id, f.g ? 'front copied from a similar house nearby' : 'front read from its photo');
                this.walls.set(`${id}/${part}/${wall}`, { front: f, at });
            }
        });
    }

    // For the editor: is this house like the real one?
    origin(id) {
        const doubt = this.world.facades.doubtful.find(d => d[0] === id);
        if (doubt) return 'doubtful photo, not used: ' + doubt[4];
        return this.world.overrides[id]?.face ? 'modelled from street photos' : this.source.get(id) || 'front invented';
    }

    // Wall, shutters and base of a house, or of one part of it.
    style(id, part) {
        const code = this.parts.get(id + '/' + part) || this.houses[id];
        if (!code) return null;
        const walls = WALL[code[0]];
        const st = { wall: walls[Math.floor(rng(id + 'w')() * walls.length)], shutters: SHUTTER[code[1]] };
        if (BASE[code[2]]) st.base = BASE[code[2]];
        const [tone, paint] = this.tones[id] || [];
        if (tone && code === this.houses[id]) st.tone = '#' + tone;
        if (paint && code[1] === this.houses[id][1]) st.paint = '#' + paint;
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
        const rows = front.r.length, low = rows > 1 && !/[^wnO.]/.test(front.r[rows - 1]);
        front.step = Math.min(3.4, Math.max(2.5, top / (rows - (low ? 0.35 : 0))));
        front.low = low;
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

    // The openings of the wall `F`, which is a piece of `front` starting `at` metres from its left end.
    openings({ front, at }, F, st, door, isFront, out) {
        if (front.step === undefined) this.measure(front);
        const r = rng('front' + front.n + '/' + at), list = [], runs = [];
        const doors = front.d ? front.d.split(' ') : [];        // one for each door of the ground floor
        const shutters = { code: front.w[1], colour: rgb(st.paint || PAINT[st.shutters] || st.shutters || PAINT.green) };
        const panes = front.x === undefined ? null : front.x.split('/').map(k => k.match(/\d[a-z]?/g) || []);      // one for each window
        front.r.forEach((row, floor) => {
            const marks = [...row].map(c => panes && 'Wwn'.includes(c) ? panes[floor].shift() : null);
            const share = [...row].map((c, i) => marks[i] ? 0.45 + 0.55 * paneWidth(marks[i]) : WIDE.includes(c) ? 1.5 : c === '.' ? 0.8 : 1);
            const total = share.reduce((a, b) => a + b, 0), unit = front.l / total;
            let x = 0, run = null;
            [...row].forEach((c, i) => {
                const mid = (x + share[i] / 2) * unit - at;
                // an empty place beside it leaves more room
                const room = unit * (share[i] + (row[i - 1] === '.' ? 0.5 : 0) + (row[i + 1] === '.' ? 0.5 : 0)) - 0.3;
                x += share[i];
                const code = !floor && 'DRPAaGMS'.includes(c) ? doors.shift() : null;
                if (c !== 'L') run = null;
                if (c === '.' || mid < 0 || mid > F.l) return;
                let kind = KIND[floor ? 1 : 0][c], own = false;
                if (!floor && isFront && door && /[DRPAaGMS]/.test(c)) { kind = door; door = null; own = true; }
                if (kind === 'window' && r() < 0.2) kind = 'pane';
                const y = front.ground + floor * front.step + 0.1, low = front.low && floor === front.r.length - 1;
                const place = Math.max(0.5, Math.min(room, F.l - 0.3)), real = code && code !== '~' && !own && !(c === 'S' && code[0] === 'v');
                const mark = marks[i];
                const h = mark ? pane(c, mark, shutters, place, r) : real ? realDoor(c, code, shutters, place, r) : opening(kind, 0, 0, st.paint || st.shutters, place);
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
                h.y1 += h.y0;
                if (!real && (kind === 'door' || kind === 'portalWood')) { const v = 0.75 + r() * 0.5; h.tint = [v, v * (0.92 + r() * 0.1), v * 0.95]; }
                if (kind === 'open' && !low && (front.n % 2) && w > 0.7) h.rise = Math.min(0.5, w);
                if (floor && 'BL'.includes(c)) {
                    h.balcony = c;
                    if (c === 'L') { if (!run) runs.push(run = { a: h, b: h, y: h.y0, unit }); run.b = h; }
                }
                list.push(h);
            });
        });
        const holes = F.fit(list);
        for (const h of holes) {
            const s = (h.a + h.b) / 2;
            if (h.balcony === 'B') {
                const w = Math.min(h.b - h.a + 1.1, 2 * s - 0.1, 2 * (F.l - s) - 0.1);
                if (w > 1) F.balcony(out.sills, out.leaves, s, h.y0, w, 0.8);
            } else if (['door', 'persiana', 'glassDoor'].includes(h.kind) && !h.balcony && h.y0 < front.ground + 1.8) {
                F.block(out.sills, h.a - 0.08, h.b + 0.08, h.y0 - 0.5, h.y0, 0.28, STEP);
            }
        }
        if (front.p) this.pots(F, holes, r, out);
        for (const { a, b, y, unit } of runs) {
            if (!holes.includes(a) && !holes.includes(b)) continue;
            const s0 = Math.max(0.05, a.a - unit * 0.3), s1 = Math.min(F.l - 0.05, b.b + unit * 0.3);
            if (s1 - s0 > 1) F.balcony(out.sills, out.leaves, (s0 + s1) / 2, y, s1 - s0, 1.0);
        }
        return holes;
    }
}
