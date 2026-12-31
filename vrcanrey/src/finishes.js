// What the rooms are made of, painted here in the browser after the photos of the hotel's website: no picture is copied. And the class that
// builds them: an Interior (../vrpetra/src/inside.js, where the light is worked out once for every corner) with walls, doors and
// openings that a house needs and a church does not.
import * as THREE from 'three';
import { Mesher, rgb } from '../../vrpetra/src/build.js';
import { Interior } from '../../vrpetra/src/inside.js';
import { rng } from '../../vrpetra/src/world.js';
import { facing, far } from './frame.js';

const V = (x, y) => new THREE.Vector2(x, y);
export const WHITE = rgb('#f0ece4'), CREAM = rgb('#e9dfcb'), GREIGE = rgb('#cfc8b8'), TAUPE = rgb('#6d6250'), DARK = rgb('#4b4336'), RED = rgb('#c22a26');
export const IRON = rgb('#2b2826'), BLACK = rgb('#1c1b1b'), STEEL = rgb('#a9aaa8'), OAK = rgb('#c79d6b'), WALNUT = rgb('#5b3423'), SAGE = rgb('#8d9188'), GREEN = rgb('#4c7a3a');

// A picture of n by n points that repeats without a seam
function paint(n, seed, draw) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), r = rng(seed);
    c.width = c.height = n;
    const wrap = (x, y, m, f) => { for (const a of [0, n, -n]) for (const b of [0, n, -n]) if (x + a > -m && x + a < n + m && y + b > -m && y + b < n + m) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
    draw(g, r, wrap, n);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.min(255, Math.max(0, v)))).join()},${a})`;
const clouds = (g, r, wrap, n, count, size, dark, light, a) => { for (let i = 0; i < count; i++) { const s = size * (0.4 + r()), t = r() * 3; wrap(r() * n, r() * n, s * 1.5, () => { g.rotate(t); const q = g.createRadialGradient(0, 0, 0, 0, 0, s), k = r() < 0.5 ? dark : light; q.addColorStop(0, css(k, a * (0.4 + r()))); q.addColorStop(1, css(k, 0)); g.fillStyle = q; g.scale(1, 0.6); g.fillRect(-s, -s, 2 * s, 2 * s); }); } };
const grain = (g, r, x, y, w, h, base, dark, lines) => {               // boards seen along the grain, upright
    g.fillStyle = css(base); g.fillRect(x, y, w, h);
    for (let i = 0; i < lines; i++) { const u = x + r() * w, a = 0.6 + r() * 1.8, p = r() * 6; g.strokeStyle = css(dark, 0.05 + r() * 0.13); g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); for (let k = 0; k <= 16; k++) g.lineTo(Math.min(x + w, Math.max(x, u + Math.sin(k / 16 * Math.PI * 2 + p) * a)), y + k / 16 * h); g.stroke(); }
};

// The size of each on the wall or floor is given where it is used (k = metres for one picture)
const PAINT = {
    // a rubble wall pointed with pale mortar: stones of all sizes, each apart from the next
    rough: n => paint(n, 'rough', (g, r, wrap) => {
        g.fillStyle = '#d8c6a8'; g.fillRect(0, 0, n, n);
        clouds(g, r, wrap, n, 130, n / 8, [184, 160, 126], [240, 228, 204], 0.3);
        const put = [], tone = [[150, 130, 104], [168, 145, 114], [128, 114, 98], [186, 158, 122], [158, 126, 98], [138, 130, 118]];
        for (let i = 0; i < 9000 && put.length < 620; i++) {
            const x = r() * n, y = r() * n, a = n * (0.006 + r() ** 3 * 0.04) * (i < 500 ? 1.25 : 0.7), near = (p, q) => { const d = Math.abs(p - q); return Math.min(d, n - d); };
            if (put.some(p => Math.hypot(near(p[0], x), near(p[1], y) * 1.45) < (p[2] + a) * 0.98)) continue;
            put.push([x, y, a]);
            const t = (r() - 0.5) * 0.7, m = 5 + r() * 4 | 0, e = Array.from({ length: m }, () => 0.62 + r() * 0.5), flat = 0.5 + r() * 0.32, c = tone[r() * 6 | 0], f = 0.86 + r() * 0.24, soft = r() < 0.35 ? 0.12 + r() * 0.2 : 0.35 + r() * 0.45;
            const P = (s, i) => { const q = (i + m) % m; return [Math.cos(q / m * 6.283) * a * e[q] * s, Math.sin(q / m * 6.283) * a * e[q] * s * flat]; };
            // corners only a little rounded
            const shape = (s, dx, dy) => { g.beginPath(); for (let k = 0; k < m; k++) { const o = P(s, k - 1), p = P(s, k), q = P(s, k + 1), h = (u, v, w) => [u[0] + (v[0] - u[0]) * w + dx, u[1] + (v[1] - u[1]) * w + dy], u = h(p, o, 0.22), v = h(p, q, 0.22); k ? g.lineTo(...u) : g.moveTo(...u); g.quadraticCurveTo(p[0] + dx, p[1] + dy, ...v); } g.closePath(); };
            wrap(x, y, a * 1.5, () => { g.rotate(t); g.fillStyle = `rgba(96,74,48,${0.32 * soft})`; shape(1.1, 0.6, 1.4); g.fill(); g.fillStyle = css(c.map(v => v * f), soft); shape(1, 0, 0); g.fill(); g.clip(); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,54,38' : '250,236,208'},${0.05 + r() * 0.12})`; g.beginPath(); g.ellipse((r() - 0.5) * a * 1.6, (r() - 0.5) * a, a * (0.1 + r() * 0.45), a * (0.06 + r() * 0.2), r() * 3, 0, 7); g.fill(); } });
        }
        clouds(g, r, wrap, n, 60, n / 10, [205, 180, 142], [244, 233, 211], 0.3);
        for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,248,230' : '105,82,55'},${0.05 + r() * 0.13})`; g.fillRect(r() * n, r() * n, 1 + r() * 3, 1 + r() * 2); }
    }),
    // the pale polished floor of the lobby, with a few fine joints
    floor: n => paint(n, 'floor', (g, r, wrap) => {
        g.fillStyle = '#e2d8c6'; g.fillRect(0, 0, n, n);
        clouds(g, r, wrap, n, 150, n / 5, [200, 186, 164], [244, 238, 226], 0.22);
        g.fillStyle = 'rgba(150,136,114,0.35)'; g.fillRect(0, 0, n, 1.5); g.fillRect(0, 0, 1.5, n);
    }),
    // wide flags of the courtyard: rows of uneven stones with sandy joints, on 3 m
    flags: n => paint(n, 'flags', (g, r, wrap) => {
        g.fillStyle = '#a8977c'; g.fillRect(0, 0, n, n);
        const rows = 9;
        for (let j = 0; j < rows; j++) { let x = r() * n; const end = x + n; while (x < end - 4) {
            const w = Math.min(end - x, n * (0.06 + r() * 0.11)), h = n / rows, f = 0.9 + r() * 0.2, c = [[214, 199, 172], [202, 186, 160], [222, 209, 186], [193, 180, 158]][r() * 4 | 0], y = (j + 0.5) * h + (r() - 0.5) * 8, m = 9, e = Array.from({ length: m }, () => 0.9 + r() * 0.16);
            wrap(x + w / 2, y, w, () => { for (const [s, d, col] of [[1, 2, 'rgba(90,74,52,0.5)'], [0.97, 0, css(c.map(v => v * f))]]) { g.beginPath(); for (let k = 0; k <= m; k++) { const a = k / m * 6.2832, q = 0.55, C = Math.cos(a), S = Math.sin(a), k0 = e[k % m] * s; g.lineTo(Math.sign(C) * Math.abs(C) ** q * w * 0.47 * k0, Math.sign(S) * Math.abs(S) ** q * h * 0.45 * k0 + d); } g.closePath(); g.fillStyle = col; g.fill(); } });
            x += w; } }
        clouds(g, r, wrap, n, 90, n / 10, [150, 130, 100], [240, 228, 205], 0.16);
        for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,248,230' : '96,80,56'},${r() * 0.16})`; g.fillRect(r() * n, r() * n, 1 + r() * 3, 1 + r() * 2); }
    }),
    // small round pebbles under the arches, on 1.2 m
    pebble: n => paint(n, 'pebble', (g, r, wrap) => { g.fillStyle = '#ab987a'; g.fillRect(0, 0, n, n); for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) { const f = 0.84 + r() * 0.3, c = [[214, 198, 170], [190, 172, 144], [226, 213, 190], [178, 164, 142]][r() * 4 | 0]; wrap((i + (j % 2) / 2 + r() * 0.3) * n / 26, (j + r() * 0.3) * n / 26, n / 20, () => { g.rotate(r() * 3); g.fillStyle = css(c.map(v => v * f)); g.beginPath(); g.ellipse(0, 0, n / 26 * (0.42 + r() * 0.12), n / 26 * (0.32 + r() * 0.1), 0, 0, 7); g.fill(); }); } }),
    // old lime plaster of the courtyard, brown and rose, worn to the sand in places, on 5 m
    aged: n => paint(n, 'aged', (g, r, wrap) => {
        g.fillStyle = '#d3b697'; g.fillRect(0, 0, n, n);
        clouds(g, r, wrap, n, 190, n / 5, [170, 138, 108], [232, 208, 182], 0.24); clouds(g, r, wrap, n, 60, n / 9, [150, 134, 120], [226, 190, 168], 0.22);
        for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '248,232,208' : '110,84,60'},${r() * 0.2})`; g.fillRect(r() * n, r() * n, 1 + r() * 2.5, 1 + r() * 2); }
    }),
    // hand-made tiles of the pool, cream and blue by turns, 8 on 1.2 m
    chequer: n => paint(n, 'chequer', (g, r, wrap) => { const w = n / 8; g.fillStyle = '#d9d2c0'; g.fillRect(0, 0, n, n); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const f = 0.88 + r() * 0.2, c = (i + j) % 2 ? [226, 222, 204] : [92, 140, 170]; g.fillStyle = css(c.map(v => v * f)); g.fillRect(i * w + 1.5, j * w + 1.5, w - 3, w - 3); } clouds(g, r, wrap, n, 50, n / 9, [70, 110, 140], [250, 250, 244], 0.1); }),
    // terracotta squares, 4 on 1.2 m
    clay: n => paint(n, 'clay', (g, r, wrap) => { const w = n / 4; g.fillStyle = '#d3b496'; g.fillRect(0, 0, n, n); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const f = 0.93 + r() * 0.13; g.fillStyle = css([205 * f, 146 * f, 110 * f]); g.fillRect(i * w + 1.5, j * w + 1.5, w - 3, w - 3); } clouds(g, r, wrap, n, 70, n / 8, [170, 104, 74], [232, 184, 152], 0.16); }),
    // octagons with small dark squares between them, 6 on 1 m
    octagon: n => paint(n, 'octagon', (g, r, wrap) => { const w = n / 6; g.fillStyle = '#cfc2a6'; g.fillRect(0, 0, n, n); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const f = 0.93 + r() * 0.12; g.fillStyle = css([213 * f, 200 * f, 172 * f]); g.fillRect(i * w + 1, j * w + 1, w - 2, w - 2); wrap(i * w, j * w, w, () => { g.rotate(Math.PI / 4); g.fillStyle = css([70 * f, 74 * f, 80 * f]); g.fillRect(-w * 0.2, -w * 0.2, w * 0.4, w * 0.4); }); } clouds(g, r, wrap, n, 40, n / 7, [150, 130, 100], [240, 232, 214], 0.14); }),
    // blue and white glazed tiles of the old kitchen, 4 on 0.8 m
    azulejo: n => paint(n, 'azulejo', (g, r, wrap) => { const w = n / 4; g.fillStyle = '#e9e6da'; g.fillRect(0, 0, n, n); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.save(); g.translate((i + 0.5) * w, (j + 0.5) * w); g.strokeStyle = '#4a6fa0'; g.fillStyle = '#4a6fa0'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.arc(w / 2, w / 2, w * 0.3, 3.14, 4.71); g.stroke(); g.beginPath(); g.ellipse(w * 0.17, w * 0.17, w * 0.13, w * 0.05, 0.78, 0, 7); g.fill(); } g.restore(); g.strokeStyle = 'rgba(140,135,120,0.7)'; g.lineWidth = 1.5; g.strokeRect(i * w, j * w, w, w); } }),
    // rug of jute
    jute: n => paint(n, 'jute', (g, r) => { g.fillStyle = '#b08d68'; g.fillRect(0, 0, n, n); const m = 40, w = n / m; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const f = 0.8 + r() * 0.36; g.fillStyle = css([190 * f, 156 * f, 118 * f]); g.save(); g.translate((i + 0.5) * w, (j + 0.5) * w); g.rotate(i % 2 ? 0.6 : -0.6); g.fillRect(-w * 0.55, -w * 0.28, w * 1.1, w * 0.56); g.restore(); } }),
    // smooth blocks of the local sandstone
    sand: n => paint(n, 'sand', (g, r, wrap) => {
        g.fillStyle = '#d6bd93'; g.fillRect(0, 0, n, n);
        for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const f = 0.94 + r() * 0.12; wrap((i + (j % 2) * 0.5 + 0.5) * n / 2, (j + 0.5) * n / 4, n / 2, () => { g.fillStyle = css([214 * f, 189 * f, 147 * f * (0.97 + r() * 0.05)]); g.fillRect(-n / 4, -n / 8, n / 2, n / 4); g.strokeStyle = 'rgba(245,232,205,0.55)'; g.lineWidth = 2; g.strokeRect(-n / 4, -n / 8, n / 2, n / 4); }); }
        clouds(g, r, wrap, n, 110, n / 10, [182, 148, 104], [240, 224, 192], 0.2);
        for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,90,55,${r() * 0.18})`; g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r()); }
    }),
    // red-brown wood of the old doors, and lighter for frames, beams and tables by the colour
    wood: n => paint(n, 'wood', (g, r) => grain(g, r, 0, 0, n, n, [206, 198, 190], [110, 90, 76], 210)),
    // pale cord, woven
    weave: n => paint(n, 'weave', (g, r) => { const m = 16, w = n / m; g.fillStyle = '#a08a68'; g.fillRect(0, 0, n, n); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const f = 0.92 + r() * 0.14, a = (i + j) % 2; g.fillStyle = css([222 * f, 206 * f, 178 * f]); a ? g.fillRect(i * w, j * w + 2, w, w - 4) : g.fillRect(i * w + 2, j * w, w - 4, w); } }),
    // linen of the curtains and cushions
    cloth: n => paint(n, 'cloth', (g, r) => { g.fillStyle = '#f2ede2'; g.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 2) { g.fillStyle = `rgba(120,105,85,${r() * 0.16})`; g.fillRect(i, 0, 1, n); g.fillStyle = `rgba(120,105,85,${r() * 0.12})`; g.fillRect(0, i, n, 1); } }),
};

// Pictures and small signs on one sheet: name: [x, y, w, h, how to draw it]
const SHEET = 1024, SIGNS = {};
function sheet() {
    const c = document.createElement('canvas'), g = c.getContext('2d'), r = rng('signs');
    c.width = c.height = SHEET;
    const cell = (name, x, y, w, h, draw) => { SIGNS[name] = [(x + 1) / SHEET, 1 - (y + h - 1) / SHEET, (x + w - 1) / SHEET, 1 - (y + 1) / SHEET]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore(); };
    const blots = (w, h, n, cols, s) => { for (let i = 0; i < n; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate((r() - 0.5) * 0.5); g.fillStyle = css(cols[r() * cols.length | 0], 0.05 + r() * 0.13); g.fillRect(-s * r(), -s * r() * 0.4, s * 2 * r(), s * r()); g.restore(); } };
    // the picture beside the door: a field of poppies, only its colours and its mood
    cell('field', 0, 0, 420, 300, (w, h) => { g.fillStyle = '#d9c98f'; g.fillRect(0, 0, w, h); blots(w, h * 0.4, 80, [[196, 178, 120], [232, 214, 158], [120, 132, 84]], 80); g.fillStyle = '#a8752f'; g.fillRect(0, h * 0.4, w, h); blots(w, h, 120, [[176, 128, 48], [130, 112, 50]], 70); for (let i = 0; i < 900; i++) { const y = r() ** 0.6; g.fillStyle = css([[204, 74, 34], [222, 104, 40], [150, 120, 44]][r() * 3 | 0], 0.5 + r() * 0.5); g.fillRect(r() * w, h * (0.42 + 0.58 * y), 2 + y * 6, 2 + y * 5); } });
    cell('sea', 430, 0, 200, 160, (w, h) => { g.fillStyle = '#6fa3b5'; g.fillRect(0, 0, w, h); blots(w, h, 90, [[52, 110, 134], [160, 200, 206], [220, 214, 190]], 50); });
    cell('stripes', 640, 0, 128, 128, (w, h) => { g.fillStyle = '#2f6da8'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef0ec'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 14, h); });
    cell('exit', 780, 0, 130, 130, (w, h) => { g.fillStyle = '#b3211e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(30, 34, 24, 72); g.fillRect(36, 20, 12, 12); g.fillRect(70, 30, 30, 8); for (const y of [54, 74, 94]) g.fillRect(70, y, 30, 7); });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
}

// Splits triangles until no side is longer than `max`
function fine(m, max) {
    const { pos, nor, uv, col } = m, out = { pos: [], nor: [], uv: [], col: [], wear: [] }, stack = [];
    for (let t = 0; t < pos.length / 9; t++) {
        stack.push([0, 1, 2].map(k => { const a = t * 3 + k; return [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], uv[a * 2], uv[a * 2 + 1]]; }));
        while (stack.length) {
            const T = stack.pop(), l = [0, 1, 2].map(k => Math.hypot(...[0, 1, 2].map(i => T[k][i] - T[(k + 1) % 3][i]))), k = l.indexOf(Math.max(...l));
            if (l[k] > max) { const a = T[k], b = T[(k + 1) % 3], o = T[(k + 2) % 3], h = a.map((v, i) => (v + b[i]) / 2); stack.push([a, h, o], [h, b, o]); continue; }
            for (const q of T) { out.pos.push(q[0], q[1], q[2]); out.uv.push(q[3], q[4]); out.nor.push(nor[t * 9], nor[t * 9 + 1], nor[t * 9 + 2]); out.col.push(col[t * 9], col[t * 9 + 1], col[t * 9 + 2]); out.wear.push(0); }
        }
    }
    Object.assign(m, out);
}

const SHELL = new Set(['stone', 'plaster', 'wall', 'rough', 'sand', 'floor', 'clay', 'octagon', 'aged']);       // these keep the light of a lamp out of the next room
let made;

export class Rooms extends Interior {
    constructor(outside, cell) {
        super(outside, cell);
        if (!made) {
            const basic = o => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, ...o });
            made = { signs: basic({ map: sheet(), transparent: true }), leaf: basic({ side: THREE.DoubleSide }),
                glowbeam: basic({ transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), glowglass: basic({ transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }), glowribs: basic({ map: paint(128, 'ribs', (g, r, w, n) => { for (let i = 0; i < n; i += 2) { const v = 190 + r() * 65 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i, 0, 2, n); } }), transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }) };
            for (const k of ['wall', 'plain']) made[k] = basic({ side: THREE.DoubleSide });
            for (const [k, f] of Object.entries(PAINT)) made[k] = basic({ map: f(k === 'weave' || k === 'cloth' ? 256 : k === 'rough' || k === 'aged' || k === 'flags' ? 1024 : 512), side: THREE.DoubleSide });
        }
        Object.assign(this.mats, made);
        for (const k in made) this.M[k] = new Mesher();
        this.solid = [];
    }

    // curved pieces too stand in the frame that is set now
    patch(m, f, nu, nv, col, to, k, shift) { const v = new THREE.Vector3(), w = p => v.set(...p).applyMatrix4(this.at).toArray(); super.patch(m, (a, b) => w(f(a, b)), nu, nv, col, w(to), k, shift); }
    sweep(m, pts, section, to, col, k) { const v = new THREE.Vector3(), w = p => v.set(...p).applyMatrix4(this.at).toArray(); super.sweep(m, pts.map(w), section, w(to), col, k); }

    // The sides and the head of an arch: `pts` in the plane of the wall from foot to foot, d: how deep
    soffit(m, pts, d, col, k = 2.4) { const n = pts.length - 1, c = [(pts[0][0] + pts[n][0]) / 2, pts[0][1] + 0.5, -d / 2]; this.patch(m, (u, v) => { const p = pts[Math.round(u * n)]; return [p[0], p[1], -d * v]; }, n, 1, col, c, k); }

    // Pool of light on the wall, drawn on it: x, y of its middle, half width and height
    shine(x, y, z, w, h, col = [1, 0.8, 0.45]) { this.lamps.push([...new THREE.Vector3(x, y, z + 0.1).applyMatrix4(this.at).toArray(), ...col.map(v => v * 0.55), (w + h) * 0.5]); }

    finish(ambient, power = 0.62) { for (const l of this.lamps) for (const i of [3, 4, 5]) l[i] *= power; return super.finish(ambient); }

    * meshes(ambient) {
        for (const k of SHELL) if (!this.M[k].empty) { fine(this.M[k], 0.6); yield; }        // small triangles, so that the pools of light show
        const keys = Object.entries(this.M).filter(([k, m]) => !m.empty && !k.startsWith('glow')).map(([k]) => k);
        for (const _ of super.meshes(ambient)) { if (this.made) this.parts.forEach((p, i) => { p.shell = SHELL.has(keys[i]); }); yield; }
    }

    // What `draw` makes stands at (x, y, z), turned by `turn`, in the frame that is set now
    put(x, y, z, turn, draw) {
        const was = this.at;
        this.at = was.clone().multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
        draw(this);
        this.at = was;
    }

    // From here on x runs along the wall from a to b, seen from the room, and z out of it
    on(a, b, y = 0) { this.at = facing(a, b).multiply(new THREE.Matrix4().makeTranslation(0, y, 0)); return far(a, b); }

    // The face of a wall. holes: [middle, foot, width, height] or a list of points; top: height at its right end, if it slopes
    wall(m, a, b, y0, y1, col = [1, 1, 1], { holes = [], k = 2.4, top = y1, skirt } = {}) {
        const l = this.on(a, b), s = new THREE.Shape([V(0, y0), V(l, y0), V(l, top), V(0, y1)]);
        // a doorway starts a millimetre above the foot of its wall: a hole that touches the edge can come out filled
        for (const h of holes.map(h => (!Array.isArray(h[0]) && !h[0].isVector2 && h[1] <= y0 ? [h[0], y0 + 0.001, h[2], h[1] + h[3] - y0 - 0.001] : h))) s.holes.push(new THREE.Path(Array.isArray(h[0]) || h[0].isVector2 ? h.map(p => p.isVector2 ? p : V(...p)) : [V(h[0] - h[2] / 2, h[1]), V(h[0] - h[2] / 2, h[1] + h[3]), V(h[0] + h[2] / 2, h[1] + h[3]), V(h[0] + h[2] / 2, h[1])]));
        this.add(m, new THREE.ShapeGeometry(s), col, k);
        if (skirt) {
            let x = 0;
            for (const h of [...holes.filter(h => !Array.isArray(h[0]) && !h[0].isVector2 && h[1] < y0 + 0.1).sort((p, q) => p[0] - q[0]), [l + 0.001, 0, 0, 0]]) { const e = h[0] - h[2] / 2; if (e - x > 0.03) this.box('wall', (x + e) / 2, y0, 0.006, e - x, 0.09, 0.012, skirt); x = h[0] + h[2] / 2; }
        }
        return l;
    }

    // Level surface between two corners, seen from above, or from below with `down`
    level(m, x0, x1, z0, z1, y, col = [1, 1, 1], k = 2, down = false) {
        const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(down ? Math.PI / 2 : -Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), p = g.attributes.position, uv = g.attributes.uv;
        for (let i = 0; i < 4; i++) uv.setXY(i, p.getX(i), p.getZ(i));
        this.at = new THREE.Matrix4();
        this.add(m, g, col, k);
    }

    // The sides of an opening from the wall back to depth d: foot too, unless `open`
    reveal(m, x, y, w, h, d, col = [1, 1, 1], { foot = true, k = 2.4, m2 = m, col2 = col } = {}) {
        const face = (W, H, turn, X, Y, mm, c) => this.add(mm, turn(new THREE.PlaneGeometry(W, H)).translate(X, Y, -d / 2), c, k / Math.max(W, H));
        face(d, h, g => g.rotateY(Math.PI / 2), x - w / 2, y + h / 2, m, col); face(d, h, g => g.rotateY(-Math.PI / 2), x + w / 2, y + h / 2, m, col);
        face(w, d, g => g.rotateX(Math.PI / 2), x, y + h, m, col);
        if (foot) face(w, d, g => g.rotateX(-Math.PI / 2), x, y, m2, col2);
    }

    sign(name, x, y, z, w, h) {
        const g = new THREE.PlaneGeometry(w, h), [u0, v0, u1, v1] = SIGNS[name], uv = g.attributes.uv;
        for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
        this.add('signs', g.translate(x, y + h / 2, z), [1, 1, 1]);
    }


    // A thin rod from p to q
    bar(p, q, r, col, m = 'plain', n = 6) {
        const a = new THREE.Vector3(...p), d = new THREE.Vector3(...q).sub(a), l = d.length();
        this.add(m, new THREE.CylinderGeometry(r, r, l, n).applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))), col);
    }

    lathe(m, x, y, z, profile, col, n = 18, k = 1) { this.add(m, new THREE.LatheGeometry(profile.map(p => V(...p)), n).translate(x, y, z), col, k); }

    // Light of a lamp: place, colour, metres to half its strength
    lamp(x, y, z, [r, g, b], reach, k = 1) { this.lamps.push([x, y, z, r * k, g * k, b * k, reach]); }

    // A spot in the ceiling, with the light it throws down
    spot(x, y, z, k = 1) { this.frame(); this.add('glowplain', new THREE.CircleGeometry(0.045, 12).rotateX(Math.PI / 2).translate(x, y - 0.008, z), [1, 0.93, 0.76]); this.add('plain', new THREE.RingGeometry(0.045, 0.065, 14).rotateX(Math.PI / 2).translate(x, y - 0.006, z), WHITE); this.lamp(x, y - 0.8, z, [0.62, 0.48, 0.3], 1.1, k); }

    // The same things in the open air: lit by the sun of the page, with shadows, instead of the light worked out for a room
    outdoors() {
        const g = new THREE.Group();
        for (const [k, m] of Object.entries(this.M)) {
            if (m.empty) continue;
            if (k.startsWith('glow')) { g.add(new THREE.Mesh(m.geometry(true), this.mats[k === 'glow' ? 'paint' : k === 'glowplain' ? 'plain' : k])); continue; }
            const mesh = m.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, map: this.mats[k].map || null, side: THREE.DoubleSide, transparent: k === 'signs' }), true);
            g.add(mesh);
        }
        this.M = null;
        return g;
    }
}
