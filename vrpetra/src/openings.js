// Doors and windows with real depth: a wall is cut around its openings, and each opening gets a
// recessed door or pane, the thickness of the wall, a stone frame, a sill and solid shutters.
import { rgb } from './build.js';
import { AVERAGE, tileRect } from './textures.js';

const SANDSTONE = rgb('#e8dac2'), STONE = SANDSTONE;
const WHITE = [1, 1, 1];
const PLAIN = tileRect('blank', 100, 100, 110, 110);
const GLASS = tileRect('windowOpen', 1, 1, 126, 255), BARS = tileRect('windowOpen', 130, 1, 255, 255), HOLE = tileRect('attic', 74, 74, 182, 182);
const METAL = rgb('#8d9297'), IRON = rgb('#c9ccd0');

// Paint of the shutters, shuttered doors and garage doors
export const PAINT = {
    green: '#2f7a50', brown: '#6b452a', blue: '#8fa3bd', black: '#2e2d2b', white: '#eeebe2', natural: '#b0713c',
    turquoise: '#5fa890', red: '#6f3029', grey: '#8d8b86', cream: '#d9c9a0',
};
const paint = Object.fromEntries(Object.entries(PAINT).map(([k, v]) => [k, rgb(v)]));

// What stands in each opening: width, height, depth in the wall, picture on the atlas, rise of the arch
const KIND = {
    window: { w: 1.05, h: 1.4, d: 0.07 },
    pane: { w: 1.05, h: 1.4, d: 0.22 },
    attic: { w: 0.6, h: 0.6, d: 0.3, rect: tileRect('attic', 74, 74, 182, 182) },
    loggia: { w: 1.1, h: 0.95, d: 0.3, rect: tileRect('attic', 74, 74, 182, 182) },
    persiana: { w: 1.25, h: 2.3, d: 0.1 },
    door: { w: 1.2, h: 2.3, d: 0.25, rect: tileRect('door', 50, 26, 206, 256) },
    glassDoor: { w: 1.25, h: 2.3, d: 0.22, rect: tileRect('glassDoor', 50, 26, 206, 256) },
    portal: { w: 2.3, h: 2.75, d: 0.34, rect: tileRect('planks', 2, 2, 254, 254), rise: 1.1, painted: true },
    portalWood: { w: 1.6, h: 2.6, d: 0.34, rect: tileRect('door', 50, 26, 206, 256), rise: 0.8 },
    gate: { w: 1.6, h: 2.6, d: 0.3, rect: tileRect('grille', 2, 2, 254, 254), rise: 0.8, tint: IRON },
    garage: { w: 2.6, h: 2.5, d: 0.16, rect: tileRect('planks', 2, 2, 254, 254), painted: true },
    roller: { w: 2.6, h: 2.5, d: 0.16, rect: tileRect('roller', 2, 2, 254, 254), tint: METAL },
    glass: { w: 0.95, h: 1.15, d: 0.18, rect: GLASS },
    open: { w: 2.3, h: 1.5, d: 0.9, rect: PLAIN, shaded: true },
    porch: { w: 2.4, h: 2.45, d: 1.2, rect: PLAIN, shaded: true },
    terrace: { w: 3, h: 2.4, d: 1.3, rect: PLAIN },
    shop: { w: 2.7, h: 2.4, d: 0.2, rect: tileRect('shop', 22, 30, 234, 256) },
    shopArch: { w: 2.7, h: 2.6, d: 0.3, rect: tileRect('shop', 22, 30, 234, 256), rise: 0.65 },
};
const ARC = 12;
const TAN = rgb('#d8bf8e').map(v => v / 0.83);          // colour of the plain tile

// An opening of `kind` centred `s` metres along the wall with its foot at height `y`.
export function opening(kind, s, y, shutters, room, real) {
    const k = KIND[kind], w = Math.min(real ? real.w : k.w, room);
    let rect = k.rect;
    if (kind === 'window') rect = tileRect('window', 36, 34, 220, 224);
    if (kind === 'pane') rect = GLASS;
    if (kind === 'persiana') rect = tileRect('persiana', 44, 26, 212, 256);
    const colour = paint[shutters] || (paint[shutters] = rgb(shutters || PAINT.green));
    const tint = k.tint || (k.painted || kind === 'window' || kind === 'persiana' ? colour : WHITE);
    return { kind, a: s - w / 2, b: s + w / 2, y0: y, y1: y + (real ? real.h : k.h), d: k.d, rect, rise: Math.min(k.rise || 0, w / 2), colour, tint };
}

// The doors read from the photos (tools/doors.txt): the style gives the picture, the letter of readings.txt the size
const STYLE = {
    k: ['boards', 0.22], p: ['panelled', 0.25], s: ['modern', 0.3], t: ['footplate', 0.2], h: ['halfShutter', 0.1], l: ['persiana', 0.1],
    v: ['glazed', 0.24], g: ['ironwork', 0.2], i: ['grille', 0.3], m: ['sheet', 0.12], c: ['ribbed', 0.14], r: ['roller', 0.16], x: ['sectional', 0.24], o: [null, 1.6],
};
const DYE = {
    b: '#7a4b2b', k: '#3d332b', y: '#b8854a', q: '#948b7e', r: '#7a2d25', g: '#24734a', l: '#5a9c88', u: '#8299b3', c: '#cdbb95', w: '#e8e5dc',
    i: '#b4b9bc', e: '#868c90', d: '#45494c', v: '#ad2b36',
};
const SIZE = { D: [1.15, 2.25], R: [1.25, 2.3], P: [1.45, 2.55, 0.72], A: [2.5, 2.8, 1.05], a: [1.35, 2.35], G: [2.45, 2.5], M: [2.6, 2.6], S: [2.4, 2.45] };
const SAME = { b: 'byd', k: 'bd', g: 'gl', l: 'lg', y: 'yb', e: 'eud', u: 'ue', d: 'de' };      // shutters that this colour may stand for

export const isShutter = code => 'hl'.includes(code[0]);

// `letter` of the front, `code` of the door (style, colour, size), `house` { code, colour } of the shutters,
// width of the place it stands in, a random generator, and { w, h } when they were measured in the photo.
export function door(letter, code, house, room, r, real) {
    const [style, colour, size] = code, [w0, h0, rise = 0] = SIZE[letter], big = 'AGMS'.includes(letter);
    const w = Math.min(real ? real.w : w0 * (size === '+' ? big ? 1.3 : 1.4 : size === '-' ? big ? 0.76 : 0.8 : 1), room);
    const h = real ? real.h : h0 + (size === '+' ? 0.25 : 0) - (size === '-' && !big ? 0.1 : 0);
    const [tile, d] = STYLE[style], single = w < 1.02 && !'rxi'.includes(style);
    const full = style === 'l' ? [44, 26, 212, 256] : [1, 1, 255, 255];
    const rect = tile ? tileRect(tile, full[0], full[1], single ? 128 : full[2], full[3]) : PLAIN;
    let tint = isShutter(code) && (colour === '.' || (SAME[colour] || colour).includes(house.code)) ? house.colour : null;
    if (!tint) {
        const v = 0.88 + r() * 0.24, k = (r() - 0.5) * 0.07;
        tint = rgb(DYE[colour] || DYE.b).map((c, i) => c * v * (1 + k * (1 - i)));
        // pale tiles carry their own shade, so the wood of a painted colour is lifted a little
        tint = tint.map(c => Math.min(1, c * 1.15));
    }
    return {
        kind: isShutter(code) ? 'persiana' : style === 'o' ? 'porch' : big ? 'garage' : 'door',
        a: -w / 2, b: w / 2, y0: 0, y1: h, d, rect, rise: rise && Math.min(real ? w * rise / w0 : rise, w / 2), colour: tint, tint,
    };
}

// The windows read from the photos (tools/windows.txt): width and height of each size, and how high it stands over the floor
const PANE = { 0: [0.62, 0.62, 1.25], 1: [0.72, 1.3, 0.92], 2: [0.98, 1.42, 0.82], 3: [1.05, 2.05, 0.2], 4: [1.2, 1.15, 1.02], 5: [1.75, 1.1, 1.05], 6: [0.52, 0.85, 1.2], 7: [0.5, 0.48, 1.3], 9: [2.6, 1.55, 0.7] };
export const paneWidth = mark => PANE[mark[0]][0];
const BEHIND = { s: ['window', 0.07], a: ['window', 0.1], o: ['pane', 0.22], g: ['glass', 0.16], h: ['glass', 0.35], i: ['glass', 0.14], b: ['window', 0.05], x: ['glass', 0.05], r: ['glass', 0.1] };

// `letter` of the front, `mark` of the window (size and state), and the rest as in door(). Upper windows are smaller: the
// median of those that were measured.
export function pane(letter, mark, house, room, r, real, upper) {
    const size = mark[0], k = upper ? 0.88 : 1, [w0, h0, sill] = [PANE[size][0] * k, PANE[size][1] * k, PANE[size][2]], own = /[A-Z]$/.exec(mark)?.[0], state = own !== mark[1] && mark[1] || { W: 's', w: 'g', n: 'h' }[letter];
    const w = Math.min(real ? real.w : w0 * (0.95 + r() * 0.1), room), h = real ? real.h : h0 * (0.96 + r() * 0.08), small = w < 0.6;
    const [kind, d] = state === 'a' && letter !== 'W' ? BEHIND.g : BEHIND[state];
    const shut = small ? tileRect('window', 36, 34, 128, 224) : tileRect('window', 36, 34, 220, 224);
    const rect = kind === 'window' ? state === 'b' ? tileRect('boards', 1, 1, small ? 128 : 255, 160) : shut
        : state === 'h' ? HOLE : state === 'i' ? BARS : state === 'x' ? PLAIN : state === 'r' ? tileRect('roller', 2, 2, 254, 254) : GLASS;
    // frames of the glass: wood on houses with wooden shutters, dark metal or white on the others
    const wood = 'by'.includes(house.code) ? 0.75 : 0.25, t = r();
    const frame = t < wood ? [0.42, 0.24, 0.13] : t < wood + 0.12 ? [0.2, 0.21, 0.22] : [0.92, 0.92, 0.9];
    const colour = own ? rgb(DYE[own.toLowerCase()]) : house.colour;            // shutters in another colour than the rest
    const tint = kind === 'window' ? colour : state === 'g' || state === 'o' || state === 'a' ? frame : state === 'x' ? [0.8, 0.95, 1.5] : state === 'r' ? [0.75, 0.74, 0.7] : WHITE;
    return { kind, a: -w / 2, b: w / 2, y0: 0, y1: h, d, rect, rise: state === 'a' || size === '0' ? w / 2 : 0, round: size === '0', sill, colour, tint };
}

// A terrace, porch or open gallery set into the house, from s0 to s1 along the wall. `doors` are the places of the
// shuttered doors on its back wall.
export function terrace(s0, s1, h, d, arch, doors, colour) {
    return {
        kind: 'terrace', a: s0, b: s1, y0: 0, y1: h, d, rect: PLAIN, rise: arch ? Math.min(0.75, (s1 - s0) * 0.32) : 0,
        shade: 0.28 + 0.34 / Math.max(1, d), doors, colour, tint: WHITE,
    };
}

// One outside wall seen as a plane: s metres along it, y up, o metres outwards.
export class Facade {
    constructor(p, q, ground, foot, top, ridge) {
        const l = this.l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        this.p = p;
        this.ux = (q[0] - p[0]) / l; this.uz = (q[1] - p[1]) / l;
        this.nx = -this.uz; this.nz = this.ux;
        this.angle = Math.atan2(-this.uz, this.ux);
        const g0 = ground(p[0], p[1]), g1 = ground(q[0], q[1]);
        this.foot = s => g0 + (g1 - g0) * s / l + foot;
        this.top = s => top([p[0] + this.ux * s, p[1] + this.uz * s]);
        this.ground = s => ground(p[0] + this.ux * s, p[1] + this.uz * s);
        this.ridge = ridge;
        this.at = (s, y, o) => [p[0] + this.ux * s + this.nx * o, y, p[1] + this.uz * s + this.nz * o];
    }

    // Keeps the openings that fit under the roof, apart from each other.
    fit(list) {
        const kept = [];
        for (const h of list) {
            const top = Math.min(this.top(h.a), this.top(h.b)) - 0.14;
            if (h.y1 > top) {
                // from a photo: the window is there, so it is moved down or cut shorter
                const low = h.floor === undefined ? h.y0 : Math.max(h.floor, Math.min(h.y0, top - (h.y1 - h.y0)));
                if (h.floor === undefined ? h.y0 + 1.85 > top || h.kind === 'window' || h.kind === 'pane' : top - low < 0.45) continue;
                h.y0 = low;
                h.y1 = top;
                h.rise = Math.min(h.rise, 0.6);
            }
            if (h.a < 0.12 || h.b > this.l - 0.12) continue;
            // measured in the photo: a tall door may reach up to the window over it, so both give way a little
            for (const k of kept) {
                const over = k.y1 + 0.15 - h.y0;
                if (over <= 0 || over > 0.8 || k.y0 >= h.y0 || k.a > h.b || k.b < h.a) continue;
                const up = h.balcony || h.kind === 'terrace' ? 0 : Math.min(over / 2, (h.y1 - h.y0) * 0.15);
                h.y0 += up;
                k.y1 -= over - up;
                k.rise = Math.min(k.rise, (k.y1 - k.y0) / 3);
            }
            // narrow fronts: what touches its neighbour is made narrower, as long as it still looks like a window
            const near = kept.filter(k => k.a < h.b + 0.05 && k.b > h.a - 0.05 && k.y0 < h.y1 + 0.1 && k.y1 > h.y0 - 0.1);
            for (const k of near) if (k.a + k.b < h.a + h.b) h.a = Math.max(h.a, k.b + 0.14); else h.b = Math.min(h.b, k.a - 0.14);
            if (near.length && h.b - h.a < 0.5) continue;
            h.rise = Math.min(h.rise, (h.b - h.a) / 2);
            kept.push(h);
        }
        return kept;
    }

    // The wall itself, with holes. The lower band up to `foot` has its own colour.
    wall(body, band, low, scale, bandScale, col, bandCol, holes) {
        const cuts = [0, this.l, ...holes.flatMap(h => [h.a, h.b])];
        if (this.ridge > 0.02 && this.ridge < this.l - 0.02) cuts.push(this.ridge);
        cuts.sort((a, b) => a - b);
        const part = (m, a, b, y0, z0, y1, z1, k, c) => {
            if (y1 - y0 < 0.002 && z1 - z0 < 0.002) return;
            m.quad(this.at(a, y0, 0), this.at(b, z0, 0), this.at(b, z1, 0), this.at(a, y1, 0),
                [a / k, y0 / k], [b / k, z0 / k], [b / k, z1 / k], [a / k, y1 / k], c);
        };
        for (let i = 0; i + 1 < cuts.length; i++) {
            const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
            if (b - a < 0.001) continue;
            const stack = holes.filter(h => h.a < m && h.b > m).sort((g, h) => g.y0 - h.y0);
            let y = low, z = low;
            for (const h of [...stack, null]) {
                const y1 = h ? h.y0 : this.top(a), z1 = h ? h.y0 : this.top(b);
                if (bandCol) {
                    const f = Math.min(Math.max(this.foot(a), y), y1), g = Math.min(Math.max(this.foot(b), z), z1);
                    part(band, a, b, y, z, f, g, bandScale, bandCol);
                    part(body, a, b, f, g, y1, z1, scale, col);
                } else part(body, a, b, y, z, y1, z1, scale, col);
                if (h) y = z = h.y1;
            }
        }
        for (const h of holes) if (h.rise) this.arc(h, (a, ya, b, yb) => {
            part(body, a, b, ya, yb, h.y1, h.y1, scale, col);
            if (h.round) part(body, a, b, h.y0, h.y0, h.y0 + h.y1 - ya, h.y0 + h.y1 - yb, scale, col);
        });
    }

    // A band on the wall from a to b, between two heights, `d` metres thick, with the openings left free
    band(M, a, b, y0, y1, d, scale, col, holes) {
        const cuts = [a, b, ...[this.ridge, ...holes.flatMap(h => [h.a, h.b])].filter(s => s > a && s < b)].sort((p, q) => p - q), o = 0.012 + d;
        const face = (s, t, p, q, r, u) => M.quad(this.at(s, p, o), this.at(t, q, o), this.at(t, r, o), this.at(s, u, o), [s / scale, p / scale], [t / scale, q / scale], [t / scale, r / scale], [s / scale, u / scale], col);
        const side = (...p) => M.quad(...p.map(k => this.at(...k)), [0, 0], [d / scale, 0], [d / scale, 1], [0, 1], col);
        for (let i = 0; i + 1 < cuts.length; i++) {
            const s = cuts[i], t = cuts[i + 1], m = (s + t) / 2;
            if (t - s < 0.01) continue;
            let y = y0;
            const free = holes.filter(h => h.a < m && h.b > m).sort((g, h) => g.y0 - h.y0);
            for (const h of [...free, null]) {
                const e = Math.min(h ? h.y0 : Infinity, y1 ?? Infinity), p = e < Infinity ? e : this.top(s), q = e < Infinity ? e : this.top(t);
                if (p - y > 0.01) {
                    face(s, t, y, y, q, p);
                    if (d > 0.015) {
                        side([s, p, 0], [s, p, o], [t, q, o], [t, q, 0]);
                        side([t, y, 0], [t, y, o], [s, y, o], [s, y, 0]);
                        side([s, y, 0], [s, y, o], [s, p, o], [s, p, 0]);
                        side([t, y, o], [t, y, 0], [t, q, 0], [t, q, o]);
                    }
                }
                if (h) y = Math.max(y, h.y1);
            }
        }
    }

    arc(h, draw, grow = 0) {
        const m = (h.a + h.b) / 2, w = (h.b - h.a) / 2 + grow, r = h.rise + grow, y = h.y1 - h.rise;
        for (let i = 0; i < ARC; i++) {
            const t = i / ARC * Math.PI, u = (i + 1) / ARC * Math.PI;
            draw(m - Math.cos(t) * w, y + Math.sin(t) * r, m - Math.cos(u) * w, y + Math.sin(u) * r, i);
        }
    }

    // The door or pane at the back of the opening: always drawn, it closes the hole.
    back(M, h, col) {
        const [u0, u1, v0, v1] = h.rect, tint = h.kind === 'terrace' ? col.map((k, i) => k * h.shade / TAN[i]) : KIND[h.kind].shaded ? col.map(k => k * (h.kind === 'open' ? 0.16 : 0.3)) : h.tint;
        M.quad(this.at(h.a, h.y0, -h.d), this.at(h.b, h.y0, -h.d), this.at(h.b, h.y1, -h.d), this.at(h.a, h.y1, -h.d),
            [u0, v0], [u1, v0], [u1, v1], [u0, v1], tint);
    }

    // Everything that is only worth drawing from nearby. S = plastered or stone parts, M = the atlas.
    detail(S, M, h, col, r, STONE = SANDSTONE, toothed = false, dark = null) {
        const { a, b, y0, y1, d } = h, at = this.at, O = [0, 0], q = (p, o) => [p / 3, o / 3];
        const inner = (h.inner || col).map(v => v * 0.94), arched = h.rise > 0, spring = y1 - h.rise;
        const face = (A, B, C, D, w, t, c = inner) => S.quad(A, B, C, D, O, q(w, 0), q(w, t), q(0, t), c);
        if (!h.round) face(at(a, y0, -d), at(a, spring, -d), at(a, spring, 0), at(a, y0, 0), spring - y0, d);
        if (!h.round) face(at(b, y0, -d), at(b, y0, 0), at(b, spring, 0), at(b, spring, -d), d, spring - y0);
        if (h.round) this.arc(h, (s, y, t, z) => face(at(s, y0 + y1 - y, -d), at(s, y0 + y1 - y, 0), at(t, y0 + y1 - z, 0), at(t, y0 + y1 - z, -d), d, 0.2));
        else face(at(a, y0, -d), at(a, y0, 0), at(b, y0, 0), at(b, y0, -d), d, b - a, h.plain ? inner : STONE);
        if (arched) this.arc(h, (s, y, t, z) => face(at(s, y, -d), at(t, z, -d), at(t, z, 0), at(s, y, 0), 0.4, d));
        else face(at(a, y1, -d), at(b, y1, -d), at(b, y1, 0), at(a, y1, 0), b - a, d);

        if (h.kind === 'terrace') {
            const t = tileRect('persiana', 44, 26, 212, 256), top = Math.min(y1 - 0.12, y0 + 2.15), o = -d + 0.03;
            if (top - y0 > 1.7) for (const s of h.doors) {
                M.quad(at(s - 0.6, y0 + 0.02, o), at(s + 0.6, y0 + 0.02, o), at(s + 0.6, top, o), at(s - 0.6, top, o),
                    [t[0], t[2]], [t[1], t[2]], [t[1], t[3]], [t[0], t[3]], h.colour.map(c => c * 0.8));
            }
            const n = arched ? 1 : Math.max(1, Math.round((b - a) / (y1 - y0 < 1.3 ? 1.7 : 2.9)));
            for (let i = 1; i < n; i++) {
                const s = a + (b - a) * i / n;
                this.block(S, s - 0.12, s + 0.12, y0, y1, -0.03, inner, -0.27);
            }
        }
        if (h.round) return;
        const window = ['window', 'pane', 'glass'].includes(h.kind);
        if (window && !(h.plain && b - a < 0.6)) this.block(S, a - 0.1, b + 0.1, y0 - 0.07, y0, h.plain ? 0.06 : 0.12, h.plain ? inner : STONE);
        if (h.kind === 'pane') {
            const w = (b - a) / 2 - 0.01;
            // folded back against the wall, or left half open
            const ajar = () => r() < 0.82 ? 0.04 : 0.4 + r() * 1.1;
            this.leaf(M, a, 0.035, w, Math.PI - ajar(), y0 + 0.02, y1 - 0.02, tileRect('window', 36, 34, 128, 224), 1, h.colour);
            this.leaf(M, b, 0.035, w, ajar(), y0 + 0.02, y1 - 0.02, tileRect('window', 128, 34, 220, 224), -1, h.colour);
        }
        if (h.plain && (!arched || h.bare)) return;                        // no frame in the photo

        // Frame of cut stone, slightly proud of the wall
        const f = arched ? 0.24 : h.y1 - h.y0 < 1 || h.kind === 'open' ? 0.08 : 0.13, o = 0.022;
        const strip = (s0, s1, z0, z1) => {
            face(at(s0, z0, o), at(s1, z0, o), at(s1, z1, o), at(s0, z1, o), s1 - s0, z1 - z0, STONE);
        };
        const high = arched ? spring : y1;
        if (dark && y1 - y0 > 1) {
            // dark stones between the pale ones of the wall, and a fan of them over the opening, see tools/frames.txt
            const c = rgb('#' + dark, 1 / AVERAGE), n = Math.max(2, Math.round((high - y0) / 0.62)), k = (high - y0) / (2 * n - 1), up = 0.75, m = 5;
            for (let i = 0; i < n; i++) for (const [s0, s1] of [[a - 0.42, a], [b, b + 0.42]]) face(at(s0, y0 + 2 * i * k, o), at(s1, y0 + 2 * i * k, o), at(s1, y0 + (2 * i + 1) * k, o), at(s0, y0 + (2 * i + 1) * k, o), 0.42, k, c.map(v => v * (0.9 + r() * 0.2)));
            const w = b - a;
            for (let i = 0; i < m; i += 2) {
                const p = i / m, q = (i + 1) / m, lean = t => (t - 0.5) * 0.5;
                face(at(a + w * p, y1, o), at(a + w * q, y1, o), at(a + w * q + lean(q), y1 + up, o), at(a + w * p + lean(p), y1 + up, o), w / m, up, c.map(v => v * (0.9 + r() * 0.2)));
            }
            return;
        }
        if (toothed && high - y0 > 1) {
            // cut stones, one long and one short in turn, as on the old stone houses
            const n = Math.max(3, Math.round((high - y0) / 0.32));
            for (let i = 0; i < n; i++) {
                const k = f + (i % 2 ? 0.13 : 0), z0 = y0 + (high - y0) * i / n, z1 = y0 + (high - y0) * (i + 1) / n, v = 0.92 + r() * 0.12;
                const c = STONE.map(x => x * v);
                for (const [s0, s1] of [[a - k, a], [b, b + k]]) face(at(s0, z0, o), at(s1, z0, o), at(s1, z1, o), at(s0, z1, o), k, z1 - z0, c);
            }
            if (!arched) strip(a - f - 0.1, b + f + 0.1, y1, y1 + 0.24);
        } else {
            strip(a - f, a, y0, arched ? spring : y1 + f);
            strip(b, b + f, y0, arched ? spring : y1 + f);
            if (!arched) strip(a, b, y1, y1 + f);
        }
        if (arched) {
            const outer = [];
            this.arc(h, (...k) => outer.push(k), f);
            this.arc(h, (s, y, t, z, i) => {
                const [S0, Y0, S1, Y1] = outer[i], c = STONE.map(v => v * (i % 2 ? 1 : 0.9));
                face(at(s, y, o), at(t, z, o), at(S1, Y1, o), at(S0, Y0, o), 0.4, f, c);
            });
        }
    }

    // A block of stone standing out of the wall: sill, step, balcony floor.
    block(S, s0, s1, y0, y1, o, col, back = 0) {
        const at = this.at, k = v => v / 3, w = s1 - s0, h = y1 - y0, O = [0, 0];
        const f = (A, B, C, D, u, v) => S.quad(A, B, C, D, O, [k(u), 0], [k(u), k(v)], [0, k(v)], col);
        f(at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o), w, h);
        f(at(s0, y1, o), at(s1, y1, o), at(s1, y1, back), at(s0, y1, back), w, o);
        f(at(s0, y0, back), at(s1, y0, back), at(s1, y0, o), at(s0, y0, o), w, o);
        f(at(s0, y0, back), at(s0, y0, o), at(s0, y1, o), at(s0, y1, back), o, h);
        f(at(s1, y0, o), at(s1, y0, back), at(s1, y1, back), at(s1, y1, o), o, h);
    }

    // A shutter hinged at s, turned by `angle` from the direction of the wall.
    leaf(M, s, o, w, angle, y0, y1, rect, side, colour) {
        const c = Math.cos(angle), n = Math.sin(angle), t = 0.035 * side;
        const P = (d, e) => [s + c * d - n * e, o + n * d + c * e];
        const ring = [P(0, t), P(w, t), P(w, 0), P(0, 0)];
        if (side < 0) ring.reverse();
        const edge = rect.map((v, i) => i === 1 ? rect[0] + 0.004 : i === 3 ? rect[2] + 0.004 : v);
        for (let i = 0; i < 4; i++) {
            const [a, b] = [ring[i], ring[(i + 1) % 4]], [u0, u1, v0, v1] = i % 2 ? edge : rect;
            M.quad(this.at(a[0], y0, a[1]), this.at(b[0], y0, b[1]), this.at(b[0], y1, b[1]), this.at(a[0], y1, a[1]),
                [u0, v0], [u1, v0], [u1, v1], [u0, v1], colour);
        }
        const [u0, u1, v0, v1] = edge, T = ring.map(k => this.at(k[0], y1, k[1]));
        M.quad(T[0], T[1], T[2], T[3], [u0, v0], [u1, v0], [u1, v1], [u0, v1], colour);
    }

    // Balcony: stone floor and a railing around it.
    balcony(S, M, s, y, w, d, style = 'i', col = STONE) {
        this.block(S, s - w / 2 - 0.06, s + w / 2 + 0.06, y - 0.15, y, d + 0.06, STONE);
        const corbels = Math.max(1, Math.round(w * 0.72 / 1.6));
        if (style !== 'm' && style !== 'g') for (let i = 0; i <= corbels; i++) {
            const k = s + (i / corbels - 0.5) * w * 0.72;
            this.block(S, k - 0.07, k + 0.07, y - 0.42, y - 0.15, d * 0.55, STONE);
        }
        this.railing(S, M, s - w / 2, s + w / 2, y, d, 0, 0.98, style, col);
    }

    // Railing at `d` metres from the wall, with its two sides back to `back` when that is another place.
    railing(S, M, a, b, y, d, back, h, style, col) {
        const at = this.at, w = b - a, sides = back !== d;
        if (style === 'n') return;
        if (style === 'm') {
            const c = col.map(v => v * 0.97);
            this.block(S, a, b, y, y + h, d, c, d - 0.12);
            if (sides) for (const s of [a, b - 0.12]) this.block(S, s, s + 0.12, y, y + h, d - 0.12, c, back);
            return;
        }
        const stone = style === 's', low = stone ? 0.12 : 0, high = stone ? h - 0.12 : h;
        const [u0, u1, v0, v1] = tileRect({ i: 'railing', w: 'paleRailing', s: 'balusters', g: 'glassRailing' }[style], 1, 1, 255, 255);
        const side = (A, B, f, c = WHITE) => {
            const up = (v, k) => [v[0], v[1] + k, v[2]], U = u0 + (u1 - u0) * f;
            M.quad(up(A, low), up(B, low), up(B, high), up(A, high), [u0, v0], [U, v0], [U, v1], [u0, v1], c);
            M.quad(up(B, low), up(A, low), up(A, high), up(B, high), [U, v0], [u0, v0], [u0, v1], [U, v1], c);
        };
        if (stone) {
            const n = Math.max(1, Math.round(w / 1.0)), pale = STONE.map(v => Math.min(1, v * 1.12));
            for (const [z0, z1] of [[0, low], [high, h]]) {
                this.block(S, a - 0.02, b + 0.02, y + z0, y + z1, d + 0.02, STONE, d - 0.18);
                if (sides) for (const s of [a - 0.02, b - 0.16]) this.block(S, s, s + 0.18, y + z0, y + z1, d - 0.18, STONE, back);
            }
            for (let i = 0; i < n; i++) for (const o of [d - 0.04, d - 0.12]) side(at(a + w * i / n, y, o), at(a + w * (i + 1) / n, y, o), 1, pale);
            for (const s of [a, b - 0.16]) this.block(S, s, s + 0.16, y + low, y + high, d, STONE, d - 0.16);
            if (sides) for (const s of [a + 0.07, b - 0.07]) side(at(s, y, back), at(s, y, d - 0.16), Math.min(1, Math.max(0.2, Math.round((d - 0.16 - back) * 5) / 5)), pale);
            return;
        }
        const n = Math.max(1, Math.round(w / 1.05));
        for (let i = 0; i < n; i++) side(at(a + w * i / n, y, d), at(a + w * (i + 1) / n, y, d), style === 'g' ? 1 : 0.6);
        if (sides) {
            side(at(a, y, back), at(a, y, d), 0.4);
            side(at(b, y, d), at(b, y, back), 0.4);
        }
        const metal = style === 'i' ? [0.08, 0.08, 0.085] : [0.75, 0.75, 0.73];
        const rail = (s0, s1, o0, o1) => {
            const y0 = y + h, y1 = y + h + 0.04, p = PLAIN, t = [p[0], p[2]];
            const f = (A, B, C, D) => M.quad(A, B, C, D, t, t, t, t, metal);
            f(at(s0, y1, o1), at(s1, y1, o1), at(s1, y1, o0), at(s0, y1, o0));
            f(at(s0, y0, o1), at(s1, y0, o1), at(s1, y1, o1), at(s0, y1, o1));
            f(at(s1, y0, o0), at(s0, y0, o0), at(s0, y1, o0), at(s1, y1, o0));
            f(at(s0, y0, o0), at(s0, y0, o1), at(s0, y1, o1), at(s0, y1, o0));
            f(at(s1, y0, o1), at(s1, y0, o0), at(s1, y1, o0), at(s1, y1, o1));
        };
        rail(a - 0.02, b + 0.02, d - 0.025, d + 0.025);
        if (sides) {
            rail(a - 0.025, a + 0.025, back, d);
            rail(b - 0.025, b + 0.025, back, d);
        }
    }

    // A closed balcony: a parapet or balusters below, windows all around and a small roof.
    gallery(S, M, a, b, y, d, h, style, col) {
        const at = this.at, sill = 0.95, [u0, u1, v0, v1] = GLASS, dark = [0.3, 0.2, 0.14], c = style === 's' ? STONE : [0.75, 0.75, 0.73];
        this.block(S, a - 0.06, b + 0.06, y - 0.16, y, d + 0.06, STONE);
        this.block(S, a, b, y, y + sill, d - 0.13, col.map(v => v * 0.9));
        this.railing(S, M, a, b, y, d, 0, sill, style === 's' ? 's' : 'm', col);
        const pane = (A, B) => {
            const up = (v, k) => [v[0], v[1] + k, v[2]];
            M.quad(up(A, sill), up(B, sill), up(B, h - 0.14), up(A, h - 0.14), [u0, v0], [u1, v0], [u1, v1], [u0, v1], style === 's' ? c : dark);
        };
        const n = Math.max(2, Math.round((b - a) / 0.95));
        for (let i = 0; i < n; i++) pane(at(a + (b - a) * i / n, y, d - 0.05), at(a + (b - a) * (i + 1) / n, y, d - 0.05));
        pane(at(a, y, 0), at(a, y, d - 0.05));
        pane(at(b, y, d - 0.05), at(b, y, 0));
        this.block(S, a - 0.08, b + 0.08, y + h - 0.14, y + h, d + 0.08, STONE);
    }
}
