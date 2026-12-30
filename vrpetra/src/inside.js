// What the interiors of the two churches share: vaults, arches, altarpieces, statues, benches, and the light, which is
// worked out once for every corner of the room and kept in its colours, so that a phone or a headset has nothing to
// calculate while walking. No picture is copied: the paintings, the glass and the tiles are drawn here in a simple way.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { rng } from './world.js';

const V = (...p) => new THREE.Vector2(...p);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const GOLD = rgb('#c79a45'), OLD = rgb('#96702f'), WOOD = rgb('#5d3a26'), CLOTH = rgb('#f3efe4'), SKIN = rgb('#d9a883');

// Height over its springing of an arch with half width `a` and rise `r`, at the share `s` (0 to 1) of the way from its
// foot to the middle: a half circle where r equals a, pointed where it is higher, flat where it is lower.
export function rise(a, r, s) {
    if (r < a) return r * Math.sqrt(Math.max(0, 1 - (1 - s) ** 2));
    const R = (a * a + r * r) / (2 * a), d = R - s * a;
    return Math.sqrt(Math.max(0, R * R - d * d));
}

// Outline of an arched opening from its left foot over the top to its right foot
export function arched(x, w, foot, spring, r, n = 10) {
    const p = [[x - w, foot]];
    for (let i = 0; i <= 2 * n; i++) { const t = i / n - 1; p.push([x + w * t, spring + rise(w, r, 1 - Math.abs(t))]); }
    p.push([x + w, foot]);
    return p.map(q => V(...q));
}

// ------------------------------------------------------------ pictures
const SIZE = 2048, RECT = {};
function atlas() {
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const g = c.getContext('2d'), r = rng('inside');
    const cell = (name, x, y, w, h, draw) => {
        RECT[name] = [(x + 2) / SIZE, 1 - (y + h - 2) / SIZE, (x + w - 2) / SIZE, 1 - (y + 2) / SIZE];
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore();
    };
    const blob = (x, y, rx, ry, col, turn = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); g.fill(); };
    const age = (w, h, n, dark) => { for (let i = 0; i < n; i++) blob(r() * w, r() * h, 4 + r() * 26, 3 + r() * 16, `rgba(${dark},${0.03 + r() * 0.07})`, r() * 3); };
    // A dark old painting: one or more robed figures against clouds or a landscape
    const saints = (back, list, sky) => (w, h) => {
        const bg = g.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, sky || '#5b4630'); bg.addColorStop(0.45, back); bg.addColorStop(1, '#1c130c');
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 26; i++) blob(r() * w, r() * h * 0.45, 12 + r() * w * 0.14, 6 + r() * h * 0.04, `rgba(214,180,120,${0.05 + r() * 0.09})`);
        for (const [cx, foot, size, robe, mantle] of list) {
            const u = size * h, X = cx * w, Y = foot * h, Q = (...p) => { g.beginPath(); g.moveTo(X + p[0] * u, Y - p[1] * u); for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(X + p[i] * u, Y - p[i + 1] * u, X + p[i + 2] * u, Y - p[i + 3] * u); g.closePath(); g.fill(); };
            g.fillStyle = robe; Q(-0.19, 0, -0.16, 0.5, -0.12, 0.8, 0, 0.9, 0.12, 0.8, 0.17, 0.45, 0.2, 0, 0, -0.03, -0.19, 0);
            g.fillStyle = mantle; Q(0.02, 0.8, 0.2, 0.86, 0.17, 0.62, 0.3, 0.3, 0.23, 0.02, 0.1, 0.1, 0.05, 0.4, 0, 0.6, 0.02, 0.8);
            for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? 'rgba(0,0,0,0.28)' : 'rgba(255,235,190,0.16)'; g.lineWidth = u * 0.018; g.beginPath(); g.moveTo(X + (i - 4) * u * 0.028, Y - u * 0.7); g.quadraticCurveTo(X + (i - 4) * u * 0.034, Y - u * 0.35, X + (i - 4) * u * 0.045, Y); g.stroke(); }
            g.strokeStyle = 'rgba(240,205,120,0.75)'; g.lineWidth = u * 0.012; g.beginPath(); g.arc(X, Y - u * 0.94, u * 0.1, 0, 7); g.stroke();
            blob(X, Y - u * 0.95, u * 0.062, u * 0.055, '#3a2416'); blob(X, Y - u * 0.93, u * 0.048, u * 0.064, '#d2a077'); blob(X + u * 0.012, Y - u * 0.9, u * 0.03, u * 0.032, 'rgba(70,40,24,0.5)');
            g.strokeStyle = robe; g.lineWidth = u * 0.07; g.beginPath(); g.moveTo(X - u * 0.1, Y - u * 0.76); g.quadraticCurveTo(X - u * 0.2, Y - u * 0.55, X - u * 0.04, Y - u * 0.56); g.stroke();
            blob(X - u * 0.02, Y - u * 0.56, u * 0.03, u * 0.024, '#d2a077');
        }
        age(w, h, 60, '20,12,6');
        const v = g.createRadialGradient(w / 2, h * 0.45, h * 0.2, w / 2, h * 0.5, h * 0.75);
        v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,6,3,0.62)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    };
    const S = [
        ['p0', saints('#4a3a2a', [[0.5, 0.95, 0.82, '#7b2f22', '#c79a3a']])], ['p1', saints('#3a4148', [[0.5, 0.95, 0.8, '#5a4636', '#8f7a58']], '#6c7680')],
        ['p2', saints('#4b3b22', [[0.5, 0.96, 0.8, '#d8cdb4', '#3c4a6c']])], ['p3', saints('#31291f', [[0.5, 0.95, 0.82, '#3d4a3a', '#a5462e']])],
        ['p4', saints('#54412a', [[0.32, 0.95, 0.66, '#8e3325', '#d3b06a'], [0.7, 0.97, 0.7, '#3f5170', '#b9a77f']])], ['p5', saints('#403424', [[0.5, 0.8, 0.6, '#e2d8c4', '#33507c'], [0.2, 0.98, 0.42, '#6d4a2d', '#8b2f25'], [0.8, 0.98, 0.42, '#5b5b3a', '#b08a44']], '#c4a05a')],
        ['p6', saints('#2d2620', [[0.5, 0.95, 0.84, '#2e2a28', '#59483a']])], ['p7', saints('#4d4030', [[0.5, 0.96, 0.8, '#b38f56', '#5e2a22']])],
    ];
    S.forEach(([n, d], i) => cell(n, i * 256, 0, 256, 512, d));
    // Wide paintings with several people
    const crowd = (back, sky, k) => saints(back, Array.from({ length: 7 }, (_, i) => [0.12 + i * 0.128, 0.9 + (i % 3) * 0.04, 0.5 + ((i * k) % 4) * 0.06, ['#7b2f22', '#40506a', '#8a7a55', '#c9bd9f', '#3f4636', '#9a6a34', '#5a3a4a'][i * k % 7], ['#c79a3a', '#8b3a2a', '#3f5b7a', '#6b5a3c'][(i + k) % 4]]), sky);
    cell('w0', 0, 512, 512, 384, crowd('#4c3b28', '#8d7a55', 3));
    cell('w1', 512, 512, 512, 384, crowd('#3b3a36', '#69707a', 5));

    // Carved and gilded wood: leaves and scrolls, the same on both sides of the middle
    const carved = (ground, gold, light, n) => (w, h) => {
        g.fillStyle = ground; g.fillRect(0, 0, w, h);
        for (let i = 0; i < n; i++) {
            const y = (i + 0.5) / n * h, s = h / n;
            for (const d of [-1, 1]) {
                for (const [off, col, lw] of [[s * 0.03, 'rgba(40,20,5,0.7)', 0.13], [0, gold, 0.11], [-s * 0.02, light, 0.035]]) {
                    g.strokeStyle = col; g.lineWidth = s * lw; g.lineCap = 'round';
                    g.beginPath(); g.moveTo(w / 2, y + s * 0.45 + off); g.bezierCurveTo(w / 2 + d * w * 0.1, y + s * 0.2 + off, w / 2 + d * w * 0.44, y + s * 0.32 + off, w / 2 + d * w * 0.4, y - s * 0.05 + off); g.stroke();
                    g.beginPath(); g.arc(w / 2 + d * w * 0.28, y - s * 0.08 + off, s * 0.16, 0, 5); g.stroke();
                    g.beginPath(); g.ellipse(w / 2 + d * w * 0.1, y - s * 0.15 + off, w * 0.06, s * 0.16, d * 0.5, 0, 7); g.stroke();
                }
            }
            blob(w / 2, y, w * 0.05, s * 0.09, gold); blob(w / 2 - 2, y - s * 0.02, w * 0.025, s * 0.045, light);
        }
        age(w, h, 30, '50,25,5');
    };
    cell('gold', 1024, 512, 256, 512, carved('#8c6526', '#c9983f', '#f2d48a', 5));
    cell('goldred', 1280, 512, 256, 512, carved('#74261c', '#c9983f', '#f2d48a', 5));
    cell('goldblue', 1536, 512, 256, 512, carved('#2d4a63', '#c9983f', '#f2d48a', 5));
    cell('carve', 1792, 512, 256, 512, carved('#5b3420', '#7c4a2d', '#a86f45', 5));

    // Stained glass: two pointed lights with tracery, and the rose
    const HUES = ['#2f62b8', '#c23a2c', '#e0b03c', '#3f8f5a', '#7f4aa0', '#e8d9a8', '#2f8fb0'];
    const panes = (w, h, n) => { for (let i = 0; i < n; i++) { g.fillStyle = HUES[Math.floor(r() * HUES.length)]; g.globalAlpha = 0.55 + r() * 0.45; g.beginPath(); const x = r() * w, y = r() * h, a = 14 + r() * 26; g.moveTo(x, y - a); g.lineTo(x + a * 0.7, y); g.lineTo(x, y + a); g.lineTo(x - a * 0.7, y); g.closePath(); g.fill(); } g.globalAlpha = 1; };
    const light = (cols, robe) => (w, h) => {
        g.fillStyle = '#4a7bd0'; g.fillRect(0, 0, w, h); panes(w, h, 120);
        for (const x of [0.25, 0.75]) {
            g.fillStyle = '#e9d9a4'; g.fillRect((x - 0.17) * w, h * 0.32, w * 0.34, h * 0.56);
            g.fillStyle = cols; g.fillRect((x - 0.14) * w, h * 0.34, w * 0.28, h * 0.52);
            g.fillStyle = robe[x < 0.5 ? 0 : 1]; g.beginPath(); g.moveTo(x * w, h * 0.43); g.lineTo((x + 0.09) * w, h * 0.52); g.lineTo((x + 0.11) * w, h * 0.84); g.lineTo((x - 0.11) * w, h * 0.84); g.lineTo((x - 0.09) * w, h * 0.52); g.closePath(); g.fill();
            blob(x * w, h * 0.41, w * 0.075, w * 0.075, '#f0cf62'); blob(x * w, h * 0.415, w * 0.042, w * 0.05, '#efc9a2');
        }
        g.strokeStyle = '#1c1a1a'; g.lineWidth = 2;
        for (let y = 0; y < h; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    };
    cell('glass0', 0, 1024, 256, 512, light('#2b4f9a', ['#c0392b', '#e8e2d0']));
    cell('glass1', 256, 1024, 256, 512, light('#7a2f2a', ['#2f7d55', '#345fae']));
    cell('rose', 512, 1024, 512, 512, (w, h) => {
        g.fillStyle = '#16161c'; g.fillRect(0, 0, w, h);
        g.translate(w / 2, h / 2);
        for (let i = 0; i < 12; i++) {
            g.save(); g.rotate(i * Math.PI / 6);
            blob(0, -165, 38, 62, HUES[i % 3]); blob(0, -178, 20, 30, HUES[(i + 3) % 7]);
            g.rotate(Math.PI / 12); blob(0, -222, 24, 24, HUES[(i + 4) % 7]); blob(0, -95, 15, 28, HUES[(i + 2) % 7]); g.restore();
        }
        blob(0, 0, 56, 56, '#e0b03c'); blob(0, 0, 38, 38, '#c23a2c'); blob(0, 0, 18, 18, '#e8e2d0');
    });
    cell('plainrose', 1024, 1024, 512, 512, (w, h) => {
        g.fillStyle = '#cfe0e4'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#4b4a48'; g.lineWidth = 16; g.translate(w / 2, h / 2);
        g.beginPath(); g.arc(0, 0, 90, 0, 7); g.stroke();
        for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 90); g.lineTo(0, 256); g.stroke(); }
    });
    // Painted plaster and marbling
    const marble = (base, veins, n = 40) => (w, h) => {
        g.fillStyle = base; g.fillRect(0, 0, w, h);
        for (let i = 0; i < n; i++) {
            g.strokeStyle = veins[i % veins.length]; g.globalAlpha = 0.25 + r() * 0.4; g.lineWidth = 1 + r() * 7;
            let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y);
            for (let k = 0; k < 4; k++) { const a = x + (r() - 0.5) * 90, b = y + (r() - 0.3) * 90; g.quadraticCurveTo(a, y, x = a + 8, y = b); }
            g.stroke();
        }
        g.globalAlpha = 1;
    };
    cell('redmarble', 1536, 1024, 256, 256, marble('#8d4a38', ['#c98a6c', '#5d271c', '#e0b89c']));
    cell('bluemarble', 1792, 1024, 256, 256, marble('#8fa6b4', ['#e9eef0', '#4d6b80', '#c3d0d6']));
    cell('darkmarble', 1536, 1280, 256, 256, marble('#3c3230', ['#7d6a62', '#1b1514', '#a58a7d']));
    cell('orange', 1792, 1280, 256, 256, marble('#b9713a', ['#e0a468', '#7f4218', '#d98d4d']));
    // Tiles for the foot of the walls: green and white zigzag, blue and white stars
    cell('zigzag', 0, 1536, 256, 256, (w, h) => { g.fillStyle = '#ece8da'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f7359'; const s = 64; for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.moveTo(x * s, y * s); g.lineTo(x * s + s, y * s); g.lineTo(x * s + (y % 2 ? 0 : s), y * s + s); g.closePath(); g.fill(); } g.strokeStyle = 'rgba(80,80,70,0.5)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.strokeRect(i * s, 0, 0.1, h); g.strokeRect(0, i * s, w, 0.1); } });
    cell('bluetile', 256, 1536, 256, 256, (w, h) => { g.fillStyle = '#e8eaea'; g.fillRect(0, 0, w, h); const s = 64; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.save(); g.translate(x * s + s / 2, y * s + s / 2); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); blob(0, -15, 5, 12, i % 2 ? '#2c5a9a' : '#c79a3a'); } blob(0, 0, 6, 6, '#2c5a9a'); g.restore(); g.strokeStyle = '#2c5a9a'; g.lineWidth = 3; g.strokeRect(x * s, y * s, s, s); } });
    cell('coffer', 512, 1536, 256, 256, (w, h) => { g.fillStyle = '#7a5233'; g.fillRect(0, 0, w, h); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { g.fillStyle = '#3f2817'; g.fillRect(x * 85 + 12, y * 85 + 12, 62, 62); g.fillStyle = '#9a6b42'; g.fillRect(x * 85 + 22, y * 85 + 22, 44, 44); blob(x * 85 + 44, y * 85 + 44, 14, 14, '#c99a55'); } });
    cell('lattice', 768, 1536, 256, 256, (w, h) => { g.fillStyle = '#23170f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a3744a'; g.lineWidth = 5; for (let i = -8; i < 17; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 256, 256); g.moveTo(i * 32, 256); g.lineTo(i * 32 + 256, 0); g.stroke(); } });
    cell('pipes', 1024, 1536, 512, 256, (w, h) => { g.fillStyle = '#241912'; g.fillRect(0, 0, w, h); const n = 17; for (let i = 0; i < n; i++) { const t = Math.abs(i - 8) / 8, x = (i + 0.5) * w / n, b = w / n * 0.43, top = 12 + t * 70, q = g.createLinearGradient(x - b, 0, x + b, 0); q.addColorStop(0, '#6f6d66'); q.addColorStop(0.35, '#e7e4d8'); q.addColorStop(1, '#5a5750'); g.fillStyle = q; g.fillRect(x - b, top, b * 2, h); blob(x, h - 46 - t * 22, b * 0.75, 7, '#141210'); } });
    cell('altarcloth', 1536, 1536, 512, 256, (w, h) => { g.fillStyle = '#3f6a63'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { blob(i * 60 + 16, j * 56 + 16, 11, 17, '#5e90a0'); blob(i * 60 + 46, j * 56 + 42, 8, 13, '#a9803f'); } g.strokeStyle = '#d9b566'; g.lineWidth = 14; g.strokeRect(8, 8, w - 16, h - 16); g.beginPath(); g.moveTo(w / 2, 86); g.lineTo(w / 2, 190); g.moveTo(w / 2 - 44, 90); g.lineTo(w / 2 + 44, 90); g.stroke(); });
    // Doors of the presbytery: three by five square panels with stars and lozenges
    cell('panels', 0, 1792, 256, 256, (w, h) => { g.fillStyle = '#9a5a2c'; g.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { const X = x * 85 + 43, Y = y * 51 + 26; g.strokeStyle = '#5c2f14'; g.lineWidth = 4; g.strokeRect(X - 36, Y - 20, 72, 40); g.beginPath(); const n = [8, 6, 4][(x + y) % 3]; for (let i = 0; i <= n; i++) g.lineTo(X + Math.cos(i / n * 6.283) * 28, Y + Math.sin(i / n * 6.283) * 17); g.stroke(); } });
    cell('plank', 256, 1792, 256, 256, (w, h) => { for (let i = 0; i < 8; i++) { const k = 200 + r() * 40; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(i * 32, 0, 31, h); } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(70,50,40,${r() * 0.2})`; g.fillRect(r() * w, r() * h, 1.5, 30 + r() * 120); } });
    cell('frieze', 512, 1792, 512, 128, (w, h) => { marble('#5e5a58', ['#a9a29a', '#2c2928', '#8d5a48'])(w, h); });
    // The museum: white mission churches under the sky of California, a portrait, a map, a bedspread, papers in a showcase
    for (const [i, name] of ['mission0', 'mission1'].entries()) cell(name, 1024 + i * 256, 1792, 256, 256, (w, h) => {
        g.fillStyle = i ? '#a9c6d8' : '#d8cfae'; g.fillRect(0, 0, w, h); for (let k = 0; k < 9; k++) blob(r() * w, r() * 90, 30, 9, 'rgba(255,255,255,0.35)');
        g.fillStyle = '#a98a5c'; g.fillRect(0, 190, w, 66); blob(200, 188, 90, 34, '#8f9a74');
        g.fillStyle = '#e8dcc0'; g.fillRect(40, 110, 150, 90); g.fillStyle = '#f3ead4'; g.fillRect(i ? 40 : 128, 62, 62, 138);
        g.fillStyle = '#a4583a'; g.fillRect(36, 102, 158, 12); g.beginPath(); g.moveTo(i ? 34 : 122, 64); g.lineTo(i ? 71 : 159, 34); g.lineTo(i ? 108 : 196, 64); g.fill();
        for (let k = 0; k < 5; k++) { g.fillStyle = '#6b5138'; g.beginPath(); g.arc((i ? 118 : 54) + k * 15, 170, 6, Math.PI, 0); g.lineTo((i ? 124 : 60) + k * 15, 200); g.lineTo((i ? 112 : 48) + k * 15, 200); g.fill(); }
        blob(i ? 71 : 159, 88, 9, 12, '#5a4632'); g.fillStyle = '#5a4632'; g.fillRect(i ? 62 : 150, 160, 18, 40); age(w, h, 14, '90,60,30');
    });
    cell('friar', 1536, 1792, 160, 256, (w, h) => {
        const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#8aa3b8'); sky.addColorStop(0.7, '#c9b08a'); sky.addColorStop(1, '#6b5a3e'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
        blob(80, 250, 58, 120, '#6b4d34'); blob(80, 118, 40, 26, '#5b402b'); blob(80, 72, 24, 25, '#4a3222'); blob(80, 82, 18, 25, '#c99a76'); blob(80, 57, 14, 8, '#c99a76'); blob(72, 80, 2.5, 2, '#33221a'); blob(88, 80, 2.5, 2, '#33221a'); blob(80, 95, 6, 1.6, '#8c5a48');
        g.strokeStyle = '#e6d9b8'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 212); g.lineTo(122, 212); g.moveTo(98, 212); g.lineTo(98, 252); g.stroke();
        g.strokeStyle = '#2c1c10'; g.lineWidth = 5; g.beginPath(); g.moveTo(80, 140); g.lineTo(80, 178); g.moveTo(68, 152); g.lineTo(92, 152); g.stroke(); age(w, h, 14, '40,25,10');
    });
    cell('map', 1696, 1792, 160, 256, (w, h) => {
        g.fillStyle = '#e6dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8b27c'; g.beginPath(); g.moveTo(30, 10); g.lineTo(150, 10); g.lineTo(150, 240); g.lineTo(128, 232); g.lineTo(96, 170); g.lineTo(58, 130); g.lineTo(44, 80); g.closePath(); g.fill();
        g.strokeStyle = '#8c3a28'; g.lineWidth = 2; g.beginPath(); g.moveTo(52, 60); g.lineTo(66, 124); g.lineTo(104, 166); g.lineTo(130, 222); g.stroke(); for (let k = 0; k < 9; k++) blob([52, 56, 60, 66, 78, 92, 104, 117, 130][k], [60, 80, 100, 124, 137, 152, 166, 194, 222][k], 4, 4, '#8c3a28');
    });
    cell('quilt', 1856, 1792, 192, 256, (w, h) => {
        g.fillStyle = '#e9e2d4'; g.fillRect(0, 0, w, h);
        for (let y = 12; y < h; y += 34) for (let x = 0; x < w; x += 24) { g.strokeStyle = y % 68 < 34 ? '#c98a86' : '#7c86a0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + 12, y - 4); g.lineTo(x + 24, y + 8); g.stroke(); if (y % 68 < 34) { g.beginPath(); g.moveTo(x + 12, y + 12); g.lineTo(x + 18, y + 19); g.lineTo(x + 12, y + 26); g.lineTo(x + 6, y + 19); g.closePath(); g.stroke(); } }
    });
    cell('papers', 512, 1920, 512, 128, (w, h) => {
        g.fillStyle = '#a8282c'; g.fillRect(0, 0, w, h);
        for (let k = 0; k < 13; k++) { const x = 8 + k * 39 + r() * 6, y = 10 + (k % 2) * 48, a = 28 + r() * 8, b = 38 + r() * 14; g.fillStyle = ['#e9dfc6', '#d9c9a2', '#f1ecdf', '#2b2a2a'][k % 4]; g.fillRect(x, y, a, b); g.fillStyle = 'rgba(60,45,30,0.55)'; if (k % 4 < 3) for (let j = 5; j < b - 4; j += 5) g.fillRect(x + 4, y + j, a - 8 - r() * 6, 1.4); else blob(x + a / 2, y + b / 2, 9, 12, '#8a7650'); }
    });
    // The theatre: a wooden panel with a lamp above it, the earth-coloured reliefs in the foyer, bills of plays
    cell('lit', 0, 896, 256, 128, (w, h) => {
        g.fillStyle = '#a9713f'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(80,42,18,${r() * 0.12})`; g.fillRect(r() * w, 0, 1 + r() * 3, h); }
        for (const [k, a] of [[1, 0.3], [0.7, 0.35], [0.4, 0.5]]) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(255,232,170,${a})`); q.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(w / 2, -10); g.quadraticCurveTo(w / 2 + k * w * 0.42, h * 0.3, w / 2 + k * w * 0.46, h); g.lineTo(w / 2 - k * w * 0.46, h); g.quadraticCurveTo(w / 2 - k * w * 0.42, h * 0.3, w / 2, -10); g.fill(); }
        g.fillStyle = 'rgba(50,25,10,0.5)'; g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
    });
    cell('relief', 256, 896, 128, 128, (w, h) => { g.fillStyle = '#9a5f3e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 520; i++) blob(r() * w, r() * h, 2 + r() * 7, 1 + r() * 4, ['rgba(70,36,20,0.35)', 'rgba(214,150,104,0.35)', 'rgba(140,80,50,0.4)'][i % 3], r() * 3); });
    cell('bills', 384, 896, 256, 128, (w, h) => { g.fillStyle = '#d9cbb2'; g.fillRect(0, 0, w, h); ['#c8468a', '#e0b03c', '#3f7f9a', '#8fae4a', '#b8402e', '#5b4a8a'].forEach((col, i) => { const x = 8 + (i % 3) * 82, y = 6 + (i / 3 | 0) * 61; g.fillStyle = col; g.fillRect(x, y, 74, 55); g.fillStyle = 'rgba(255,255,255,0.75)'; for (let k = 0; k < 4; k++) g.fillRect(x + 8, y + 10 + k * 9, 30 + r() * 28, 3); }); });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

// Floors and ceilings of the old houses, two metres of them: pebbles set in mortar, six-sided red tiles, reeds
function underfoot(kind) {
    const c = document.createElement('canvas'), n = 512, g = c.getContext('2d'), r = rng(kind);
    c.width = c.height = n;
    const wrap = (x, y, m, f) => { for (const a of [0, n, -n]) for (const b of [0, n, -n]) if (x + a > -m && x + a < n + m && y + b > -m && y + b < n + m) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
    if (kind === 'cobble') {
        g.fillStyle = '#8f7a58'; g.fillRect(0, 0, n, n);
        for (let j = 0; j < 34; j++) for (let i = 0; i < 26; i++) {
            const a = 6.5 + r() * 4, b = 4.5 + r() * 2.5, t = r() * 3, k = 165 + r() * 75, w = r() * 26;
            wrap((i + (j % 2) / 2 + r() * 0.5) * n / 26, (j + r() * 0.5) * n / 34, 14, () => { g.rotate(t); g.fillStyle = 'rgba(50,38,24,0.5)'; g.beginPath(); g.ellipse(1, 1.6, a + 1, b + 1, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${k},${k - 8 - w / 2},${k - 22 - w})`; g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, 7); g.fill(); });
        }
    } else if (kind === 'hex') {
        g.fillStyle = '#6e3a24'; g.fillRect(0, 0, n, n);
        const w = n / 8, h = n / 8;          // 8 across, 8 rows: close to regular, and it repeats
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
            const k = 0.86 + r() * 0.24;
            wrap((i + (j % 2) / 2) * w, j * h, w, () => { g.fillStyle = `rgb(${[186, 92, 52].map(v => v * k | 0)})`; g.beginPath(); for (const [x, y] of [[0, -0.66], [0.49, -0.34], [0.49, 0.34], [0, 0.66], [-0.49, 0.34], [-0.49, -0.34]]) g.lineTo(x * w, y * h); g.closePath(); g.fill(); g.strokeStyle = '#7d4228'; g.lineWidth = 1.5; g.stroke(); });
        }
    } else {
        for (let x = 0; x < n; x += 4) { const k = 90 + r() * 80; g.fillStyle = `rgb(${k},${k * 0.72 | 0},${k * 0.46 | 0})`; g.fillRect(x, 0, 4, n); }
        for (let y = 0; y < 4; y++) { g.fillStyle = 'rgba(50,30,14,0.55)'; g.fillRect(0, y * 128 + 20, n, 4); }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

// Square floor tiles that repeat: 4 by 4 of them on two metres
function tiles(base, spread, joint, seed) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d'), r = rng(seed);
    g.fillStyle = joint; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const k = 1 + (r() - 0.5) * spread;
        g.save(); g.beginPath(); g.rect(x * 128 + 1.5, y * 128 + 1.5, 125, 125); g.clip();
        g.fillStyle = `rgb(${base.map(v => v * k | 0)})`; g.fillRect(x * 128, y * 128, 128, 128);
        for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,240,215' : '40,25,15'},${0.02 + r() * 0.06})`; g.beginPath(); g.ellipse(x * 128 + r() * 128, y * 128 + r() * 128, 6 + r() * 30, 3 + r() * 12, r() * 3, 0, 7); g.fill(); }
        g.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

let shared;
function materials(outside) {
    if (shared) return shared;
    const basic = o => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, ...o });
    return shared = {
        stone: basic({ map: outside.stone.map, color: outside.stone.color }), plaster: basic({ map: outside.plaster.map, color: outside.plaster.color }),
        marble: basic({ map: tiles([150, 122, 92], 0.2, '#3d3026', 'a') }), ochre: basic({ map: tiles([188, 146, 92], 0.16, '#5b452d', 'b') }),
        cobble: basic({ map: underfoot('cobble') }), hex: basic({ map: underfoot('hex') }), reed: basic({ map: underfoot('reed') }),
        paint: basic({ map: atlas(), side: THREE.DoubleSide }), plain: basic({}),
    };
}

// ------------------------------------------------------------ building
// One room. Geometry goes into a mesher per material; what is in `glow` shines by itself (glass, flames, the open air).
export class Interior {
    constructor(outside, cell = 0.4) {
        this.cell = cell;              // size of the cubes that the light is worked out with
        this.mats = materials(outside);
        this.M = {};
        for (const k of ['stone', 'plaster', 'marble', 'ochre', 'cobble', 'hex', 'reed', 'paint', 'plain', 'glow', 'glowplain']) this.M[k] = new Mesher();
        this.lamps = [];
        this.frame();
    }

    // Everything that comes next is placed from here: x to the right, y up, z out of the wall towards the room.
    frame(x = 0, y = 0, z = 0, turn = 0) { this.at = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z); return this; }

    add(m, g, col, k = 1) { this.M[m].add(g, this.at, col, k); }

    // Box with the middle of its foot at (x, y, z)
    box(m, x, y, z, w, h, d, col, turn = 0, k = 2.5) {
        const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
        for (let i = 0; i < uv.count; i++) {
            const a = Math.abs(n.getX(i)) > 0.5 ? 0 : Math.abs(n.getY(i)) > 0.5 ? 1 : 2;
            uv.setXY(i, a === 0 ? p.getZ(i) : p.getX(i), a === 1 ? p.getZ(i) : p.getY(i) + y);
        }
        if (turn) g.rotateY(turn);
        this.add(m, g.translate(x, y + h / 2, z), col, k);
    }

    ball(x, y, z, r, col, sx = 1, sy = 1, sz = 1, m = 'plain') { this.add(m, new THREE.SphereGeometry(r, r > 0.12 ? 9 : 6, r > 0.12 ? 6 : 4).scale(sx, sy, sz).translate(x, y, z), col); }

    rod(m, x, y, z, r0, r1, h, col, n = 10) { this.add(m, new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), col); }

    // A flat piece with an outline [[x, y], ...] and holes, facing the room at depth z; with `d` it is that thick.
    plate(m, pts, z, col, { d = 0, holes = [], k = 2.5 } = {}) {
        const s = new THREE.Shape(pts.map(p => p.isVector2 ? p : V(...p)));
        for (const h of holes) s.holes.push(new THREE.Path(h.map(p => p.isVector2 ? p : V(...p))));
        this.add(m, (d ? new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }) : new THREE.ShapeGeometry(s)).translate(0, 0, z), col, k);
    }

    // A picture of the atlas, w by h with the middle of its foot at (x, y, z)
    pic(name, x, y, z, w, h, col = [1, 1, 1], { m = 'paint', outline, part = [0, 0, 1, 1], tilt = 0 } = {}) {
        const [u0, v0, u1, v1] = RECT[name], g = outline ? new THREE.ShapeGeometry(new THREE.Shape(outline)) : new THREE.PlaneGeometry(w, h), p = g.attributes.position, uv = g.attributes.uv;
        if (!outline) g.translate(0, h / 2, 0);
        for (let i = 0; i < uv.count; i++) {
            const s = part[0] + (p.getX(i) / w + 0.5) * (part[2] - part[0]), t = part[1] + p.getY(i) / h * (part[3] - part[1]);
            uv.setXY(i, u0 + (u1 - u0) * s, v0 + (v1 - v0) * t);
        }
        if (tilt) g.rotateX(tilt);
        this.add(m, g.translate(x, y, z), col);
    }

    // A block with a picture on its front and sides, repeated across
    clad(name, x, y, z, w, h, d, col, n = 1, side = [0.4, 0.4, 0.4]) {
        for (let i = 0; i < n; i++) this.pic(name, x + (i + 0.5) * w / n - w / 2, y, z + d / 2 + 0.003, w / n, h, col);
        this.box('plain', x, y, z, w, h, d, mix(side, col, 0.2));
    }

    framed(name, x, y, z, w, h, frame = GOLD, b = 0.12) {
        this.pic(name, x, y, z + 0.03, w, h);
        for (const s of [-1, 1]) { this.box('plain', x + s * (w / 2 + b / 2), y - b, z + 0.04, b, h + 2 * b, 0.09, frame); this.box('plain', x, s < 0 ? y - b : y + h, z + 0.05, w + 2 * b, b, 0.1, frame); }
    }

    // Curved surface f(u, v) that faces the point `to`
    patch(m, f, nu, nv, col, to, k = 2.5, shift = [0, 0]) {
        const P = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => f(i / nu, j / nv)));
        const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mj = nv >> 1, mi = nu >> 1;
        const U = [shift[0]], W = [shift[1]];
        for (let i = 0; i < nu; i++) U.push(U[i] + dist(P[i][mj], P[i + 1][mj]) / k);
        for (let j = 0; j < nv; j++) W.push(W[j] + dist(P[mi][j], P[mi][j + 1]) / k);
        const M = this.M[m];
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
            const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], t = [[U[i], W[j]], [U[i + 1], W[j]], [U[i + 1], W[j + 1]], [U[i], W[j + 1]]];
            const e1 = q[2].map((v, a) => v - q[0][a]), e2 = q[3].map((v, a) => v - q[1][a]), c = q[0].map((v, a) => (v + q[2][a]) / 2);
            const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
            if (n[0] * (to[0] - c[0]) + n[1] * (to[1] - c[1]) + n[2] * (to[2] - c[2]) < 0) { q.reverse(); t.reverse(); }
            M.quad(...q, ...t, col);
        }
    }

    // A moulding along a line of points. The section is a list of [sideways, towards `to`].
    sweep(m, pts, section, to, col, k = 2.5) {
        const v = pts.map(p => new THREE.Vector3(...p)), T = new THREE.Vector3(...to), rows = v.map((p, i) => {
            const t = v[Math.min(i + 1, v.length - 1)].clone().sub(v[Math.max(i - 1, 0)]).normalize();
            const n = T.clone().sub(p); n.addScaledVector(t, -n.dot(t)).normalize();
            const s = t.clone().cross(n);
            return section.map(([a, b]) => p.clone().addScaledVector(s, a).addScaledVector(n, b).toArray());
        });
        const M = this.M[m];
        let run = 0;
        for (let i = 0; i + 1 < rows.length; i++) {
            const l = v[i].distanceTo(v[i + 1]);
            for (let j = 0; j + 1 < section.length; j++) M.quad(rows[i][j + 1], rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], [j / 5, run / k], [(j + 0.5) / 5, run / k], [(j + 0.5) / 5, (run + l) / k], [j / 5, (run + l) / k], col);
            run += l;
        }
    }

    // Ribbed cross vault over a plan of corner points, from the height `spring` to the boss at `key`; `rises` gives the
    // rise of the arch over each side.
    vault(m, corners, spring, key, rises, col, rib, { n = 9, ribs = true, k = 2.5 } = {}) {
        const c = key.map((v, i) => i === 1 ? spring + 2 : v), N = corners.length;
        corners.forEach((A, i) => {
            const B = corners[(i + 1) % N], a = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2;
            for (const [P, Q] of [[A, B], [B, A]]) {
                const edge = t => [P[0] + (Q[0] - P[0]) * t / 2, spring + rise(a, rises[i], t), P[1] + (Q[1] - P[1]) * t / 2];
                const groin = t => [P[0] + (key[0] - P[0]) * t, spring + rise(1, 1, t) * (key[1] - spring), P[1] + (key[2] - P[1]) * t];
                this.patch(m, (u, v) => { const t = u * u * 0.35 + u * 0.65, e = edge(t), g = groin(t), w = Math.sin(v * Math.PI) * 0.1 * t; return [e[0] + (g[0] - e[0]) * v, e[1] + (g[1] - e[1]) * v + w, e[2] + (g[2] - e[2]) * v]; }, n, 4, col, c, k);
            }
        });
        if (!ribs) return;
        for (const A of corners) this.sweep(m, Array.from({ length: 13 }, (_, i) => { const u = i / 12, t = u * u * 0.35 + u * 0.65; return [A[0] + (key[0] - A[0]) * t, spring + rise(1, 1, t) * (key[1] - spring), A[1] + (key[2] - A[1]) * t]; }), [[-0.2, -0.05], [-0.2, 0.12], [-0.1, 0.18], [-0.07, 0.3], [0.07, 0.3], [0.1, 0.18], [0.2, 0.12], [0.2, -0.05]], c, rib);
        this.add('plain', new THREE.CylinderGeometry(0.5, 0.42, 0.42, 14).translate(key[0], key[1] - 0.2, key[2]), [0.09, 0.07, 0.055]);
    }

    // Moulded arch along x or along z, in world directions: points from foot to foot
    arch(m, from, to, spring, r, section, col, towards, n = 14) {
        const a = Math.hypot(to[0] - from[0], to[1] - from[1]) / 2, p = [];
        for (let i = 0; i <= 2 * n; i++) { const t = i / (2 * n); p.push([from[0] + (to[0] - from[0]) * t, spring + rise(a, r, 1 - Math.abs(2 * t - 1)), from[1] + (to[1] - from[1]) * t]); }
        this.sweep(m, p, section, towards, col);
    }

    // Standing figure of `h` metres in robe and mantle
    saint(x, y, z, h, robe, mantle, { halo = true, arm = 1, gold = 0 } = {}) {
        const s = h / 1.75, g = (geo, col) => this.add('plain', geo.scale(s, s, s).translate(x, y, z), col), skin = gold ? mix(SKIN, GOLD, gold) : SKIN;
        g(new THREE.CylinderGeometry(0.17, 0.27, 0.95, 9).scale(1, 1, 0.8).translate(0, 0.48, 0), robe);
        g(new THREE.CylinderGeometry(0.13, 0.2, 0.52, 9).scale(1.2, 1, 0.8).translate(0, 1.2, 0), robe);
        g(new THREE.CylinderGeometry(0.21, 0.31, 1.05, 12, 1, true, 0.4, 4).scale(1, 1, 0.85).translate(0, 0.72, -0.03), mantle);
        g(new THREE.CylinderGeometry(0.17, 0.27, 0.35, 12, 1, true, -0.2, 5.2).scale(1.2, 1, 0.85).translate(0, 1.33, -0.02), mantle);
        for (const d of [-1, 1]) {
            g(new THREE.CapsuleGeometry(0.062, 0.26, 2, 6).rotateZ(d * 0.35).translate(d * 0.25, 1.22, 0.02), mantle);
            g(new THREE.CapsuleGeometry(0.05, 0.24, 2, 6).rotateX(-1.2).rotateY(-d * 0.7 * arm).rotateZ(0).translate(d * 0.2, 1.08 + (d > 0 ? 0.1 * arm : 0), 0.16), robe);
            g(new THREE.SphereGeometry(0.045, 8, 6).translate(d * 0.12, 1.14 + (d > 0 ? 0.12 * arm : 0), 0.3), skin);
        }
        g(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 8).translate(0, 1.5, 0), skin);
        g(new THREE.SphereGeometry(0.1, 10, 7).scale(0.88, 1.15, 0.95).translate(0, 1.63, 0.01), skin);
        g(new THREE.SphereGeometry(0.108, 9, 5, 0, Math.PI * 2, 0, 1.9).scale(0.92, 1.15, 1).rotateX(-0.6).translate(0, 1.645, -0.015), mix([0.09, 0.055, 0.035], GOLD, gold));
        if (halo) g(new THREE.TorusGeometry(0.19, 0.013, 3, 14).translate(0, 1.67, -0.09), GOLD);
    }

    column(x, y, z, r, h, col, cap = GOLD, { twist = 0, wrap = 0 } = {}) {
        this.box('plain', x, y, z, r * 3, r * 0.7, r * 3, cap);
        this.rod('plain', x, y + r * 0.7, z, r * 1.4, r * 1.1, r * 0.6, cap);
        const a = y + r * 1.3, l = h - r * 5;
        if (twist) {
            const n = Math.max(12, Math.round(twist * 9)), M = this.M.plain, at = (i, j) => { const t = i / n, w = t * twist * Math.PI * 2, q = j / 8 * Math.PI * 2; return new THREE.Vector3(x + Math.cos(w) * r * 0.32 + Math.cos(q) * r * 0.85, a + t * l, z + Math.sin(w) * r * 0.32 + Math.sin(q) * r * 0.85).applyMatrix4(this.at).toArray(); };
            for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) M.quad(at(i, j + 1), at(i, j), at(i + 1, j), at(i + 1, j + 1), [0, 0], [0, 0], [0, 0], [0, 0], (i + j) % 5 === 0 ? cap : col);
        } else this.rod('plain', x, a, z, r, r * 0.86, l, col, 12);
        if (wrap) this.rod('plain', x, a, z, r * 1.12, r * 1.08, l * wrap, cap, 12);
        this.rod('plain', x, a + l, z, r * 0.85, r * 1.6, r * 2.4, cap, 8);
        for (let i = 0; i < 6; i++) this.ball(x + Math.cos(i) * r * 1.25, a + l + r * 1.3, z + Math.sin(i) * r * 1.25, r * 0.42, cap);
        this.box('plain', x, y + h - r * 1.3, z, r * 3.4, r * 1.3, r * 3.4, cap);
    }

    candle(x, y, z, h, col = GOLD) {
        this.rod('plain', x, y, z, h * 0.16, h * 0.05, h * 0.12, col, 8);
        this.rod('plain', x, y + h * 0.1, z, h * 0.035, h * 0.05, h * 0.5, col, 6);
        this.rod('plain', x, y + h * 0.6, z, h * 0.1, h * 0.03, 0.02, col, 8);
        this.rod('plain', x, y + h * 0.6, z, h * 0.03, h * 0.028, h * 0.4, CLOTH, 6);
    }

    // Altar table with its white cloth and candlesticks, the front at depth z + d
    altar(z, w, front, { d = 0.75, h = 0.95, y = 0, candles = 4, cross = true } = {}) {
        this.box('stone', 0, y, z + d / 2, w * 0.96, h, d * 0.94, rgb('#cdb9a0'));
        if (front) this.pic(front, 0, y + 0.06, z + d * 0.97 + 0.012, w * 0.93, h - 0.1);
        this.box('plain', 0, y + h, z + d / 2, w, 0.05, d, CLOTH);
        this.box('plain', 0, y + h - 0.2, z + d + 0.005, w * 0.98, 0.22, 0.015, CLOTH);
        for (const s of [-1, 1]) this.box('plain', s * (w / 2 + 0.004), y + h - 0.45, z + d / 2, 0.015, 0.48, d * 0.96, CLOTH);
        for (let i = 0; i < candles; i++) this.candle((i - (candles - 1) / 2) * w * 0.8 / Math.max(1, candles - 1) + (cross && candles % 2 ? 0.12 : 0), y + h + 0.05, z + d * 0.3, 0.62);
        if (cross) this.cross(0, y + h + 0.05, z + d * 0.3, 0.7);
    }

    cross(x, y, z, h, wood = [0.05, 0.035, 0.025], body = SKIN) {
        this.box('plain', x, y, z, h * 0.07, h, h * 0.045, wood);
        this.box('plain', x, y + h * 0.7, z, h * 0.56, h * 0.07, h * 0.045, wood);
        const g = (geo, col) => this.add('plain', geo.scale(h, h, h).translate(x, y, z + h * 0.04), col);
        g(new THREE.CapsuleGeometry(0.032, 0.2, 2, 6).translate(0, 0.56, 0), body);
        g(new THREE.CapsuleGeometry(0.022, 0.26, 2, 6).translate(0, 0.3, 0.01), body);
        g(new THREE.BoxGeometry(0.095, 0.06, 0.07).translate(0, 0.46, 0), CLOTH);
        g(new THREE.SphereGeometry(0.034, 8, 6).translate(0.012, 0.76, 0.02), mix(body, [0.05, 0.03, 0.02], 0.4));
        for (const d of [-1, 1]) g(new THREE.CapsuleGeometry(0.013, 0.21, 2, 6).rotateZ(-d * 1.32).translate(d * 0.14, 0.7, 0), body);
    }

    // An altarpiece against the wall at z = 0, facing the room. Widths of the lanes, columns between them, an
    // entablature, an upper storey and what crowns it.
    retable({ y = 0, base = 1.3, h = 3.4, d = 0.35, lanes, main = GOLD, field = 'gold', col = GOLD, cap = GOLD, r = 0.13, twist = 0, wrap = 0, plinth, attic, crown, altar, statue = {} }) {
        const W = lanes.reduce((s, l) => s + l.w, 0), dim = mix(main, [0.05, 0.03, 0.01], 0.45), top = y + base + h;
        if (altar) this.altar(d * 0.9, altar.w, altar.front, { y: 0, ...altar });
        this.clad(plinth || field, 0, y, d / 2, W + r * 3.4, base, d + r, [1, 1, 1], Math.max(1, Math.round((W + 0.3) / (base * 1.4))), dim);
        this.box('plain', 0, y + base - 0.1, d / 2 + 0.03, W + r * 4.4, 0.1, d + r + 0.1, main);
        this.box('plain', 0, y + base, d * 0.3, W, h, d * 0.6, dim);
        let x = -W / 2;
        const post = q => { this.column(q, y + base, d + r * 0.4, r, h, col, cap, { twist, wrap }); this.box('plain', q, y + base, d * 0.55, r * 2.6, h, d * 0.5, main); };
        lanes.forEach((l, i) => {
            const m = x + l.w / 2, w = l.w - r * 3, z = d * 0.6 + 0.01;
            post(x);
            const foot = y + base + (l.foot ?? 0.1), hh = l.h ?? h - 0.35;
            if (l.niche) {                                     // a round-headed niche with a figure in it
                const a = Math.min(w / 2, 0.8) * 0.92, sp = foot + hh - a - 0.12, o = arched(m, a, foot, sp, a, 8);
                this.pic(field, m, y + base, z, l.w - r * 2, h, [1, 1, 1]);
                this.plate('plain', o, z + 0.012, l.niche);
                this.plate('plain', arched(m, a + 0.1, foot, sp, a + 0.1, 8), z + 0.006, main, { holes: [o], d: 0.09 });
                this.box('plain', m, foot, z + 0.18, a * 1.9, 0.12, 0.42, main);
                this.saint(m, foot + 0.12, z + 0.2, Math.min(hh * 0.8, statue.max || 1.7), ...(l.robe || [rgb('#6b4a30'), rgb('#8f6a3c')]), l.pose);
            } else if (l.picture) {
                this.pic(field, m, y + base, z, l.w - r * 2, h, [1, 1, 1]);
                this.framed(l.picture, m, foot + 0.12, z, w * 0.92, hh - 0.2, main, Math.min(0.1, w * 0.1));
            } else this.pic(l.field || field, m, y + base, z, l.w - r * 2, h, [1, 1, 1]);
            x += l.w;
        });
        post(x);
        for (const [dy, hh, o] of [[0, 0.14, 0.05], [0.14, 0.2, 0], [0.34, 0.1, 0.14], [0.44, 0.08, 0.24]]) this.box('plain', 0, top + dy, d / 2 + 0.03, W + r * 3 + o, hh, d + r * 2 + o, dy === 0.14 ? dim : main);
        this.pic(field, 0, top + 0.14, d + r + 0.035, W + r * 3, 0.2, [1, 1, 1], { part: [0, 0.4, 1, 0.5] });
        let up = top + 0.52;
        if (attic) {
            const { w, h: ah, picture, niche, robe, sides = true, col: c2 = col } = attic;
            this.box('plain', 0, up, d * 0.3, w + r * 2, ah, d * 0.6, dim);
            this.pic(field, 0, up, d * 0.6 + 0.01, w, ah);
            if (picture) this.framed(picture, 0, up + 0.14, d * 0.6 + 0.02, w * 0.72, ah - 0.28, main, 0.08);
            if (niche) {
                const a = w * 0.32, o = arched(0, a, up + 0.1, up + ah - a - 0.12, a, 8);
                this.plate('plain', o, d * 0.6 + 0.02, niche);
                this.saint(0, up + 0.12, d * 0.6 + 0.18, ah * 0.72, ...(robe || [rgb('#7c5a34'), rgb('#4a3a4c')]));
            }
            for (const s of [-1, 1]) this.column(s * w / 2, up, d * 0.75, r * 0.75, ah, c2, cap, { twist: twist * 0.6 });
            if (sides) for (const s of [-1, 1]) {              // scrolls that lead from the wide storey to the narrow one
                const e = (W - w) / 2, o = [];
                for (let i = 0; i <= 10; i++) { const t = i / 10; o.push([s * (w / 2 + r + (e - r) * t), up + ah * 0.86 * (1 - t) ** 1.8 + 0.12]); }
                this.plate('plain', [[s * (w / 2 + r), up], ...o, [s * (W / 2), up]][s > 0 ? 'slice' : 'reverse'](), d * 0.25, main, { d: 0.12 });
                this.add('plain', new THREE.TorusGeometry(0.17, 0.05, 6, 14).translate(s * (W / 2 - 0.12), up + 0.24, d * 0.4), main);
                this.rod('plain', s * W / 2, up, d * 0.7, 0.07, 0.03, 0.5, main, 6); this.ball(s * W / 2, up + 0.56, d * 0.7, 0.09, main);
            }
            up += ah;
            this.box('plain', 0, up, d / 2, w + r * 4, 0.1, d + r, main);
            this.box('plain', 0, up + 0.1, d / 2, w + r * 5, 0.07, d + r * 1.6, main);
            up += 0.17;
            if (crown) this.crown(crown, up, w, d, main, field);
        } else if (crown) this.crown(crown, up, W * 0.8, d, main, field);
        return up;
    }

    crown(kind, y, w, d, main, field) {
        if (kind === 'arc' || kind === 'oval') {
            this.plate('plain', arched(0, w / 2, y, y + 0.02, w * 0.3, 8), d * 0.2, main, { d: d * 0.5 });
            this.ball(0, y + w * 0.12, d * 0.72, w * 0.1, mix(main, [1, 1, 1], 0.2), 1, 1, 0.4);
            if (kind === 'oval') { this.pic('p2', 0, y + w * 0.3, d * 0.5, w * 0.5, w * 0.62, [1, 1, 1]); this.add('plain', new THREE.TorusGeometry(w * 0.3, 0.06, 6, 20).scale(1, 1.2, 1).translate(0, y + w * 0.6, d * 0.5), main); y += w * 0.7; }
        } else if (kind === 'triangle') this.plate('plain', [[-w * 0.62, y], [w * 0.62, y], [0, y + w * 0.34]], d * 0.2, main, { d: d * 0.6 });
        else if (kind === 'shell') { for (let i = 0; i < 9; i++) this.add('plain', new THREE.CapsuleGeometry(0.05, w * 0.32, 3, 6).translate(0, w * 0.2, 0).rotateZ((i - 4) * 0.33).translate(0, y, d * 0.5), i % 2 ? main : mix(main, [0.2, 0.1, 0.02], 0.4)); }
        this.rod('plain', 0, y + w * 0.3, d * 0.4, 0.06, 0.02, 0.45, main, 6);
        this.ball(0, y + w * 0.3 + 0.48, d * 0.4, 0.07, main);
    }

    // A neo-Gothic altarpiece: pointed gables over the lanes with crockets and pinnacles
    gothic({ y = 0, base = 1.2, h = 3.2, d = 0.4, lanes, main, second, altar }) {
        const W = lanes.reduce((s, l) => s + l.w, 0), dim = mix(main, [0.03, 0.02, 0.01], 0.5);
        if (altar) this.altar(d * 0.9, altar.w, altar.front, altar);
        this.box('plain', 0, y, d / 2, W + 0.3, base, d, dim);
        for (let i = 0, n = Math.round(W / 0.55); i < n; i++) this.plate('plain', arched((i + 0.5) * W / n - W / 2, W / n * 0.36, y + base * 0.2, y + base * 0.62, W / n * 0.5, 6), d + 0.02, second, { d: 0.02 });
        this.box('plain', 0, y + base - 0.08, d / 2 + 0.03, W + 0.4, 0.1, d + 0.1, main);
        let x = -W / 2;
        const pin = (q, hh) => { this.box('plain', q, y + base, d * 0.6, 0.15, hh, 0.2, main); this.rod('plain', q, y + base + hh, d * 0.6, 0.13, 0.01, 0.75, main, 4); this.ball(q, y + base + hh + 0.78, d * 0.6, 0.05, main); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) this.ball(q + s * (0.12 - i * 0.025), y + base + hh + i * 0.17, d * 0.6, 0.03, main); };
        pin(x, h * lanes[0].k + 0.3);
        lanes.forEach((l, i) => {
            const m = x + l.w / 2, hh = h * l.k, a = l.w / 2 - 0.12, sp = y + base + hh - a * 1.5, o = arched(m, a, y + base + 0.02, sp, a * 1.45, 9), g = arched(m, l.w / 2, y + base, sp, a * 1.6 + 0.2, 9);
            this.plate('plain', o, d * 0.35, l.back || dim);
            this.plate('plain', g, d * 0.4, main, { holes: [o.slice().reverse()], d: 0.12 });
            const tip = sp + a * 1.6 + 0.2 + l.w * 0.45;
            for (const s of [-1, 1]) for (let q = 0; q <= 6; q++) { const t = q / 6; this.ball(m + s * l.w / 2 * (1 - t), sp + (tip - sp) * t ** 0.85 + 0.12, d * 0.55, 0.06, main); }
            this.plate('plain', [[m - l.w / 2, sp + 0.1], [m, tip - 0.2], [m + l.w / 2, sp + 0.1], [m, tip]], d * 0.45, main, { d: 0.1 });
            this.rod('plain', m, tip, d * 0.5, 0.05, 0.02, 0.35, main, 6); this.ball(m, tip + 0.4, d * 0.5, 0.08, main);
            this.box('plain', m, y + base, d * 0.6, a * 1.3, 0.3, 0.45, second);
            this.saint(m, y + base + 0.3, d * 0.62, Math.min(1.75, hh * 0.52), ...l.robe);
            x += l.w;
            pin(x, h * Math.max(l.k, lanes[i + 1]?.k || 0) + 0.3);
        });
    }

    // Wooden bench along x' (the row runs across), backs towards the door
    pew(x, y, z, w, col = WOOD) {
        this.box('plain', x, y + 0.42, z, 0.4, 0.045, w, col);
        this.box('plain', x - 0.23, y + 0.5, z, 0.045, 0.42, w, col);
        this.box('plain', x - 0.24, y + 0.9, z, 0.09, 0.05, w, col);
        this.box('plain', x - 0.3, y + 0.62, z, 0.16, 0.03, w, col);
        this.box('plain', x - 0.42, y + 0.12, z, 0.16, 0.05, w - 0.1, col);
        for (const s of [-1, 1]) { this.box('plain', x - 0.05, y, z + s * (w / 2 - 0.02), 0.46, 0.44, 0.05, col); this.box('plain', x - 0.25, y + 0.4, z + s * (w / 2 - 0.02), 0.12, 0.56, 0.055, col); }
    }

    // Iron ring with rows of small lamps, on a chain
    chandelier(x, y, z, r, top, n = 20) {
        const iron = [0.03, 0.026, 0.022];
        for (const [q, h] of [[r, 0], [r * 0.62, 0.55], [r * 0.3, 1.0]]) {
            this.add('plain', new THREE.TorusGeometry(q, 0.035, 5, 28).rotateX(Math.PI / 2).translate(x, y + h, z), iron);
            const k = Math.max(5, Math.round(n * q / r));
            for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; this.rod('plain', X, y + h, Z, 0.02, 0.02, 0.16, CLOTH, 5); this.add('glowplain', new THREE.SphereGeometry(0.045, 5, 3).scale(1, 1.6, 1).translate(X, y + h + 0.22, Z), [1, 0.86, 0.55]); }
        }
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, v = new THREE.Vector3(Math.cos(a) * r, -1.5, Math.sin(a) * r), l = v.length(); this.add('plain', new THREE.CylinderGeometry(0.012, 0.012, l, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(x + Math.cos(a) * r / 2, y + 0.75, z + Math.sin(a) * r / 2), iron); }
        this.rod('plain', x, y + 1.5, z, 0.014, 0.014, top - y - 1.5, iron, 4);
        this.lamp(x, y + 0.6, z, [1, 0.74, 0.44], 5, 2.2);
    }

    lamp(x, y, z, col, reach, power = 1) { this.lamps.push([x, y, z, ...col.map(v => v * power), reach]); }

    // ------------------------------------------------------------ finishing
    // An empty group at first: `work` fills it a little at a time, or `make` at once when somebody comes near. The meshes begin
    // with an even light; then the real one is worked out.
    finish(ambient) {
        this.group = new THREE.Group();
        this.made = false;
        this.baking = this.bake(ambient);
        return this.group;
    }

    make() { while (!this.made) this.baking.next(); }

    * meshes(ambient) {
        this.parts = [];
        for (const [k, m] of Object.entries(this.M)) {
            if (m.empty) continue;
            const glow = k.startsWith('glow');
            if (!glow) yield* refine(m, k === 'plain' ? 4.2 : k === 'paint' ? 2 : 1.5);
            const own = new Float32Array(m.col), nor = new Float32Array(m.nor), geo = m.geometry(true), mesh = new THREE.Mesh(geo, this.mats[k === 'glow' ? 'paint' : k === 'glowplain' ? 'plain' : k]);
            mesh.matrixAutoUpdate = false;
            geo.deleteAttribute('normal');
            if (!glow) {
                const c = geo.attributes.color.array;
                for (let i = 0; i < c.length; i++) c[i] *= ambient[i % 3] * 0.8;
                this.parts.push({ own, nor, geo, shell: k === 'stone' || k === 'plaster' });
            }
            this.group.add(mesh);
            yield;
        }
        this.M = null;
        this.made = true;
        yield;
    }

    // Goes on with the light for `ms` milliseconds; false when it is done.
    work(ms) {
        if (!this.baking) return false;
        const end = performance.now() + ms;
        while (performance.now() < end) if (this.baking.next().done) { this.baking = null; return false; }
        return true;
    }

    * bake(ambient) {
        yield* this.meshes(ambient);
        // The room as a grid of small cubes: 1 for the building, 2 for the things in it
        const C = this.cell, off = C * 1.1, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        for (const { geo } of this.parts) { const p = geo.attributes.position.array; for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); } }
        const N = lo.map((v, i) => Math.ceil((hi[i] - v) / C) + 1), grid = new Uint8Array(N[0] * N[1] * N[2]);
        const cell = (x, y, z) => { const i = (x - lo[0]) / C | 0, j = (y - lo[1]) / C | 0, k = (z - lo[2]) / C | 0; return i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2] ? -1 : (i * N[1] + j) * N[2] + k; };
        let work = 0;
        for (const { geo, shell } of this.parts) {
            const p = geo.attributes.position.array;
            for (let i = 0; i < p.length; i += 9) {
                const n = Math.ceil(Math.max(Math.hypot(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]), Math.hypot(p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]), 0.1) / 0.3);
                for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) {
                    const s = a / n, t = b / n, q = cell(p[i] + (p[i + 3] - p[i]) * s + (p[i + 6] - p[i]) * t, p[i + 1] + (p[i + 4] - p[i + 1]) * s + (p[i + 7] - p[i + 1]) * t, p[i + 2] + (p[i + 5] - p[i + 2]) * s + (p[i + 8] - p[i + 2]) * t);
                    if (q >= 0) grid[q] |= shell ? 1 : 2;
                }
                if (++work % 400 === 0) yield;
            }
        }
        const dirs = [];
        for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, a = i * 2.39996, r = Math.sqrt(1 - y * y); dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
        const REACH = 11, seen = new Map();
        for (const { geo, own, nor } of this.parts) {
            const p = geo.attributes.position.array, c = geo.attributes.color.array;
            for (let i = 0; i < p.length; i += 3) {
                const nx = nor[i], ny = nor[i + 1], nz = nor[i + 2], key = `${Math.round(p[i] * 12)},${Math.round(p[i + 1] * 12)},${Math.round(p[i + 2] * 12)},${Math.round(nx * 3)},${Math.round(ny * 3)},${Math.round(nz * 3)}`;
                let l = seen.get(key);
                if (!l) {
                    const x = p[i] + nx * off, y = p[i + 1] + ny * off, z = p[i + 2] + nz * off;
                    let open = 0, all = 0;
                    for (const d of dirs) {                    // how open the place is
                        const f = d[0] * nx + d[1] * ny + d[2] * nz;
                        if (f < 0.12) continue;
                        all += f;
                        let k = 1;
                        for (; k < REACH; k++) { const q = cell(x + d[0] * k * C, y + d[1] * k * C, z + d[2] * k * C); if (q < 0 || grid[q]) break; }
                        open += f * Math.min(1, (k - 1) / (REACH - 1) * 1.25);
                    }
                    const o = 0.2 + 0.8 * open / (all || 1);
                    l = [ambient[0] * o, ambient[1] * o, ambient[2] * o];
                    for (const [lx, ly, lz, r, g, b, reach] of this.lamps) {
                        const dx = lx - x, dy = ly - y, dz = lz - z, d = Math.hypot(dx, dy, dz);
                        if (d > reach * 4) continue;
                        const face = (dx * nx + dy * ny + dz * nz) / d * 0.75 + 0.25;
                        if (face <= 0) continue;
                        const n = Math.floor(d / C);
                        let shade = 1;
                        for (let k = 1; k < n - 1; k++) { const q = cell(x + dx / n * k, y + dy / n * k, z + dz / n * k); if (q >= 0 && grid[q] & 1 && (shade *= 0.45) < 0.1) break; }
                        const e = face * shade / (1 + (d / reach) ** 2) * (1 - (d / reach / 4) ** 2);
                        l[0] += r * e; l[1] += g * e; l[2] += b * e;
                    }
                    seen.set(key, l);
                    if (++work % 24 === 0) yield;
                }
                c[i] = own[i] * l[0]; c[i + 1] = own[i + 1] * l[1]; c[i + 2] = own[i + 2] * l[2];
            }
            geo.attributes.color.needsUpdate = true;
        }
        this.parts = null;
    }
}

// Cuts big triangles at the middle of their longest side until no side is longer than `max`, so that the light has points
// enough to change along a wall.
function* refine(m, max) {
    const { pos, nor, uv, col } = m, out = { pos: [], nor: [], uv: [], col: [] }, lim = max * max;
    const stack = [];
    for (let t = 0; t < pos.length / 9; t++) {
        if (t % 500 === 499) yield;
        const P = [0, 1, 2].map(k => { const a = (t * 3 + k); return [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], uv[a * 2], uv[a * 2 + 1], nor[a * 3], nor[a * 3 + 1], nor[a * 3 + 2]]; }), c = [col[t * 9], col[t * 9 + 1], col[t * 9 + 2]];
        stack.push(P);
        while (stack.length) {
            const T = stack.pop(), l = [0, 1, 2].map(k => { const a = T[k], b = T[(k + 1) % 3]; return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; });
            const k = l[0] >= l[1] && l[0] >= l[2] ? 0 : l[1] >= l[2] ? 1 : 2;
            if (l[k] > lim) {
                const a = T[k], b = T[(k + 1) % 3], o = T[(k + 2) % 3], h = a.map((v, i) => (v + b[i]) / 2);
                stack.push([a, h, o], [h, b, o]);
                continue;
            }
            for (const q of T) { out.pos.push(q[0], q[1], q[2]); out.uv.push(q[3], q[4]); out.nor.push(q[5], q[6], q[7]); out.col.push(...c); }
        }
    }
    Object.assign(m, out);
}

// Collision lines and floor in the frame of a building
export function ground(world, group) {
    const a = group.rotation.y, C = Math.cos(a), S = Math.sin(a), { x: ox, y: oy, z: oz } = group.position;
    const out = (x, z) => [ox + x * C + z * S, oz - x * S + z * C], back = (x, z) => [(x - ox) * C - (z - oz) * S, (x - ox) * S + (z - oz) * C];
    return {
        out, back,
        line: (...p) => { for (let i = 0; i + 3 < p.length; i += 2) world.addLine(...out(p[i], p[i + 1]), ...out(p[i + 2], p[i + 3])); },
        level(lo, hi, ...p) { for (let i = 0; i + 3 < p.length; i += 2) world.addLine(...out(p[i], p[i + 1]), ...out(p[i + 2], p[i + 3]), oy + lo, oy + hi); },
        rect(x0, x1, z0, z1) { this.line(x0, z0, x1, z0, x1, z1, x0, z1, x0, z0); },
        deck: f => world.rooms.push((x, z, h) => { const [u, v] = back(x, z), y = f(u, v, h - oy); return y === undefined ? -Infinity : oy + y; }),
    };
}
