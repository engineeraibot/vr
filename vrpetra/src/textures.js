// All textures are painted here in canvases: sandstone, plaster, roof tiles, doors, paving...
import * as THREE from 'three';
import { rng } from './world.js';

function canvas(w, h, draw, seed) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h, rng(seed || 'petra'));
    return c;
}

function texture(c, repeat = true) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
}

const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

function speckle(g, w, h, r, n, size, dark, light, alpha) {
    for (let i = 0; i < n; i++) {
        g.fillStyle = grey(r() < 0.5 ? dark : light, alpha * r());
        const s = size * (0.3 + r());
        g.fillRect(r() * w, r() * h, s, s * (0.5 + r()));
    }
}

// Soft blotches that wrap around the edges, so the texture still repeats.
function blotches(g, w, h, r, n, size, color) {
    for (let i = 0; i < n; i++) {
        const x = r() * w, y = r() * h, s = size * (0.4 + r());
        for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
            if (x + ox + s < 0 || x + ox - s > w || y + oy + s < 0 || y + oy - s > h) continue;
            const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s);
            gr.addColorStop(0, color);
            gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
            g.fillStyle = gr;
            g.fillRect(x + ox - s, y + oy - s, s * 2, s * 2);
        }
    }
}

// Mares sandstone blocks (4 m x 4 m). Nearly white: the wall colour is multiplied on top.
function stone(g, w, h, r) {
    g.fillStyle = grey(214);
    g.fillRect(0, 0, w, h);
    const rows = 14, rh = h / rows;
    for (let j = 0; j < rows; j++) {
        let x = (j % 2) * -w / 12;
        const first = x;
        while (x < w + first) {
            const bw = Math.min(w / 6 * (0.75 + r() * 0.5), w + first - x);
            const v = 222 + r() * 30;
            for (const o of [0, w]) {
                g.fillStyle = `rgb(${v},${v - 3 - r() * 8},${v - 8 - r() * 16})`;
                g.fillRect(x + o + 1, j * rh + 1, bw - 2, rh - 2);
                g.fillStyle = grey(130, 0.28);
                g.fillRect(x + o + 1, (j + 1) * rh - 2, bw - 1, 1.5);
                g.fillStyle = grey(255, 0.35);
                g.fillRect(x + o + 1, j * rh + 1, bw - 2, 1.5);
            }
            x += bw;
        }
    }
    speckle(g, w, h, r, 5000, 3, 110, 255, 0.28);
    blotches(g, w, h, r, 22, 90, 'rgba(90,70,45,0.06)');
}

// Smooth random values that repeat after `n` cells.
function noise(n, r) {
    const v = Float32Array.from({ length: n * n }, () => r() * 2 - 1);
    return (x, y) => {
        const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
        const at = (p, q) => v[(q % n + n) % n * n + (p % n + n) % n];
        return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - t) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * t;
    };
}

// Rough stones of many shapes set in pale mortar (4 m x 4 m), as on the oldest houses. Every stone is the
// area nearest to one of a set of scattered points; where the two nearest are as far away there is mortar.
function rubble(g, w, h, r) {
    const nx = 12, ny = 27, seeds = [];
    for (let i = 0; i < nx * ny; i++) {
        const v = 178 + r() * 62, warm = 6 + r() * 30;
        seeds.push({ x: 0.05 + r() * 0.9, y: 0.1 + r() * 0.8, k: r() * 0.4, r: v, g: v - warm * 0.45, b: v - warm * 1.1 - 6 });
    }
    const wide = noise(24, r), fine = noise(128, r), grit = noise(256, r);
    const img = g.createImageData(w, h), d = img.data;
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
        const n1 = fine(x / 8, y / 8), n2 = grit(x / 4, y / 4);
        const px = x / w * nx + wide(x / w * 24, y / h * 24) * 0.16 + n1 * 0.07, py = y / h * ny + wide(y / h * 24, x / w * 24) * 0.2 + n1 * 0.13;
        const cx = Math.floor(px), cy = Math.floor(py);
        let f1 = 9, f2 = 9, s = null, below = 0;
        for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
            const k = seeds[((j + ny) % ny) * nx + (i + nx) % nx], dx = px - i - k.x, dy = py - j - k.y;
            const q = Math.max(Math.abs(dx) * 0.9, Math.sqrt(dx * dx + dy * dy) * 0.92, Math.abs(dy) * 0.95) - k.k * 0.6;
            if (q < f1) { f2 = f1; f1 = q; s = k; below = dy; } else if (q < f2) f2 = q;
        }
        const e = f2 - f1 + n2 * 0.03, m = Math.min(1, Math.max(0, (0.12 - e) / 0.05)), grain = 1 + n1 * 0.05 + n2 * 0.06;
        // the upper edge of a stone catches the light, the joint below it is in shadow
        const lit = grain * (e < 0.22 ? 1 - Math.sign(below) * 0.07 : 1), joint = grain * (below < 0 ? 0.8 : 0.95);
        d[o] = s.r * lit * (1 - m) + 206 * m * joint;
        d[o + 1] = s.g * lit * (1 - m) + 196 * m * joint;
        d[o + 2] = s.b * lit * (1 - m) + 174 * m * joint;
        d[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    speckle(g, w, h, r, 5000, 3, 90, 255, 0.22);
    blotches(g, w, h, r, 20, 90, 'rgba(80,60,35,0.07)');
}

function plaster(g, w, h, r) {
    g.fillStyle = grey(236);
    g.fillRect(0, 0, w, h);
    blotches(g, w, h, r, 40, 80, 'rgba(255,255,255,0.10)');
    blotches(g, w, h, r, 20, 60, 'rgba(120,95,60,0.035)');
    speckle(g, w, h, r, 7000, 2.4, 120, 255, 0.18);
}

// Damp, dust and rain streaks, from dark to light. Laid over walls and roofs in metres of
// the village, so that no two houses are stained alike and the wall texture does not repeat.
function weather(g, w, h, r) {
    g.fillStyle = grey(150);
    g.fillRect(0, 0, w, h);
    const spot = (x, y, a, b, v, o) => {
        for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
            if (x + ox + a < 0 || x + ox - a > w || y + oy + b < 0 || y + oy - b > h) continue;
            g.save();
            g.translate(x + ox, y + oy);
            g.scale(a, b);
            const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
            gr.addColorStop(0, `rgba(${v},${v},${v},${o})`);
            gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
            g.fillStyle = gr;
            g.fillRect(-1, -1, 2, 2);
            g.restore();
        }
    };
    for (let i = 0; i < 90; i++) spot(r() * w, r() * h, 20 + r() * 60, 20 + r() * 60, r() < 0.5 ? 30 : 250, 0.35);
    for (let i = 0; i < 160; i++) spot(r() * w, r() * h, 2 + r() * 4, 16 + r() * 40, r() < 0.6 ? 40 : 250, 0.2);
    for (let i = 0; i < 260; i++) spot(r() * w, r() * h, 3 + r() * 12, 3 + r() * 12, r() < 0.6 ? 20 : 250, 0.3);
}

// Adds the stains to a material. One small picture read per pixel, so a phone can afford it.
export function weathered(material, picture, dark) {
    material.onBeforeCompile = s => {
        s.uniforms.stains = { value: picture };
        s.uniforms.stainColor = { value: new THREE.Color(dark) };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vStain;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                vec3 sp = (modelMatrix * vec4(position, 1.0)).xyz;
                vStain = vec2(sp.x * 0.06 - sp.z * 0.07, sp.y * 0.09 + (sp.x * 0.07 + sp.z * 0.06) * abs(normal.y));`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vStain;\nuniform sampler2D stains;\nuniform vec3 stainColor;')
            .replace('#include <map_fragment>', `#include <map_fragment>
                diffuseColor.rgb *= mix(stainColor, vec3(1.07), smoothstep(-0.12, 0.6, texture2D(stains, vStain).r));`);
    };
    return material;
}

// Arab tiles: 8 columns across 1.8 m, courses every 0.36 m.
function tiles(g, w, h, r) {
    const cols = 8, rows = 5, cw = w / cols, rh = h / rows;
    for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
            const hue = 22 + r() * 14, sat = 16 + r() * 18, li = 54 + r() * 18;
            const x = i * cw, y = j * rh;
            const gr = g.createLinearGradient(x, 0, x + cw, 0);
            const c = l => `hsl(${hue},${sat}%,${l}%)`;
            gr.addColorStop(0, c(li * 0.35));
            gr.addColorStop(0.18, c(li * 0.75));
            gr.addColorStop(0.45, c(li * 1.18));
            gr.addColorStop(0.75, c(li * 0.85));
            gr.addColorStop(1, c(li * 0.35));
            g.fillStyle = gr;
            g.fillRect(x, y, cw + 0.5, rh + 0.5);
            const sh = g.createLinearGradient(0, y, 0, y + rh);
            sh.addColorStop(0, 'rgba(20,8,0,0.55)');
            sh.addColorStop(0.16, 'rgba(20,8,0,0)');
            g.fillStyle = sh;
            g.fillRect(x, y, cw, rh);
        }
    }
    blotches(g, w, h, r, 14, 60, 'rgba(70,75,40,0.20)');
    speckle(g, w, h, r, 1500, 3, 60, 230, 0.2);
}

function asphalt(g, w, h, r) {
    g.fillStyle = '#87837c';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, r, 9000, 2.2, 60, 215, 0.3);
    blotches(g, w, h, r, 18, 90, 'rgba(40,38,34,0.12)');
    blotches(g, w, h, r, 14, 80, 'rgba(230,220,200,0.12)');
}

function paving(g, w, h, r) {
    g.fillStyle = '#8f8268';
    g.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const v = 172 + r() * 36;
        g.fillStyle = `rgb(${v},${v * 0.92},${v * 0.78})`;
        g.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
    }
    speckle(g, w, h, r, 4500, 2.6, 80, 250, 0.22);
    blotches(g, w, h, r, 14, 90, 'rgba(70,55,35,0.12)');
}

function soil(g, w, h, r) {
    g.fillStyle = '#a2925f';
    g.fillRect(0, 0, w, h);
    blotches(g, w, h, r, 60, 34, 'rgba(98,112,48,0.16)');
    blotches(g, w, h, r, 60, 30, 'rgba(172,136,88,0.16)');
    for (let i = 0; i < 6000; i++) {
        g.fillStyle = r() < 0.5 ? `rgba(80,96,38,${0.5 * r()})` : `rgba(196,176,112,${0.45 * r()})`;
        g.fillRect(r() * w, r() * h, 1.5, 3 + r() * 5);
    }
}

// ------------------------------------------------------------ doors and windows
// Tiles of the openings atlas: [column, row] in a grid of 4 columns and ATLAS_ROWS rows.
const ATLAS_ROWS = 4;
export const TILE = {
    window: [0, 0], windowOpen: [1, 0], roller: [2, 0], grille: [3, 0],
    door: [0, 1], persiana: [1, 1], planks: [2, 1], blank: [3, 1],
    attic: [0, 2], shop: [1, 2], glassDoor: [2, 2], shopArch: [3, 2],
    railing: [0, 3], portalWood: [1, 3], eave: [2, 3],
};

// Corners of an atlas tile, slightly inside its edges: [u0, u1, v0, v1]
export function tileUV(name) {
    const [c, k] = TILE[name], e = 0.004;
    return [c / 4 + e, (c + 1) / 4 - e, 1 - (k + 1) / ATLAS_ROWS + e, 1 - k / ATLAS_ROWS - e];
}

// The same for a part of a tile, in pixels from its top left corner (a tile is 256 pixels wide).
export function tileRect(name, x0, y0, x1, y1) {
    const [c, k] = TILE[name];
    return [(c * 256 + x0) / 1024, (c * 256 + x1) / 1024, 1 - (k * 256 + y1) / (256 * ATLAS_ROWS), 1 - (k * 256 + y0) / (256 * ATLAS_ROWS)];
}

// Shutters, garage doors and roller blinds are painted almost white; the colour of each house is laid on top.
const PALE = '#ececec';

function surround(g, x, y, w, h, arch) {
    const path = o => {
        g.beginPath();
        if (arch) {
            const rad = w / 2 + o;
            g.moveTo(x - o, y + h);
            g.lineTo(x - o, y + w / 2);
            g.arc(x + w / 2, y + w / 2, rad, Math.PI, 0);
            g.lineTo(x + w + o, y + h);
        } else {
            g.rect(x - o, y - o * 1.3, w + 2 * o, h + 2.3 * o);
        }
        g.closePath();
    };
    path(arch ? 30 : 17);
    g.fillStyle = '#d8bf8e';
    g.fill();
    if (arch) {
        g.strokeStyle = 'rgba(110,85,50,0.55)';
        g.lineWidth = 2;
        for (let i = 1; i < 12; i++) {
            const a = Math.PI + i * Math.PI / 12, c = [x + w / 2, y + w / 2];
            g.beginPath();
            g.moveTo(c[0] + Math.cos(a) * w / 2, c[1] + Math.sin(a) * w / 2);
            g.lineTo(c[0] + Math.cos(a) * (w / 2 + 30), c[1] + Math.sin(a) * (w / 2 + 30));
            g.stroke();
        }
    }
    path(0);
    g.fillStyle = '#1b1712';
    g.fill();
    g.save();
    g.clip();
}

function louvres(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,0.38)';
    for (let j = y + 9; j < y + h - 8; j += 7) g.fillRect(x + 7, j, w - 14, 3);
    g.fillStyle = 'rgba(255,255,255,0.13)';
    for (let j = y + 12; j < y + h - 8; j += 7) g.fillRect(x + 7, j, w - 14, 1.5);
    g.strokeStyle = 'rgba(0,0,0,0.45)';
    g.lineWidth = 2;
    g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    g.fillRect(x, y + h / 2 - 4, w, 8);
}

function planks(g, x, y, w, h, color, r) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
    for (let i = 0; i <= w; i += 15) {
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.fillRect(x + i, y, 2, h);
        g.fillStyle = `rgba(255,220,170,${0.12 * r()})`;
        g.fillRect(x + i + 2, y, 13, h);
    }
    g.fillStyle = '#1a1512';
    for (let j = y + 26; j < y + h; j += 62) for (let i = x + 9; i < x + w; i += 15) g.fillRect(i, j, 4, 4);
}

function openings(g, W, H, r) {
    const S = W / 4;
    const at = ([c, j], draw) => { g.save(); g.translate(c * S, j * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); draw(); g.restore(); };
    const shut = color => () => {
        surround(g, 36, 34, 184, 190);
        louvres(g, 36, 34, 92, 190, color);
        louvres(g, 128, 34, 92, 190, color);
        g.restore();
    };
    const open = color => () => {
        g.fillStyle = '#d8bf8e';
        g.fillRect(64, 18, 128, 220);
        const gl = g.createLinearGradient(0, 34, 0, 224);
        gl.addColorStop(0, '#0f1418');
        gl.addColorStop(1, '#3a464c');
        g.fillStyle = gl;
        g.fillRect(76, 34, 104, 190);
        g.fillStyle = '#e8e2d2';
        for (const x of [76, 125, 175]) g.fillRect(x, 34, 5, 190);
        for (const y of [34, 96, 158, 219]) g.fillRect(76, y, 104, 5);
        g.fillStyle = 'rgba(240,235,220,0.35)';
        g.fillRect(81, 39, 44, 180);
        louvres(g, 4, 30, 68, 198, color);
        louvres(g, 184, 30, 68, 198, color);
    };
    const persiana = color => () => {
        surround(g, 44, 26, 168, 240);
        louvres(g, 44, 26, 84, 240, color);
        louvres(g, 128, 26, 84, 240, color);
        g.restore();
    };
    at(TILE.window, shut(PALE));
    at(TILE.windowOpen, open(PALE));
    at(TILE.persiana, persiana(PALE));
    at(TILE.planks, () => {
        planks(g, 0, 0, S, S, PALE, r);
        g.fillStyle = 'rgba(0,0,0,0.5)';
        g.fillRect(126, 0, 4, S);
    });
    at(TILE.roller, () => {
        g.fillStyle = PALE;
        g.fillRect(0, 0, S, S);
        for (let y = 0; y < S; y += 11) {
            g.fillStyle = 'rgba(0,0,0,0.32)';
            g.fillRect(0, y, S, 2.5);
            g.fillStyle = 'rgba(255,255,255,0.4)';
            g.fillRect(0, y + 3, S, 2);
        }
        g.fillStyle = 'rgba(0,0,0,0.45)';
        g.fillRect(0, S - 9, S, 9);
    });
    // Iron bars in front of a dark passage
    at(TILE.grille, () => {
        g.fillStyle = '#1b1a18';
        g.fillRect(0, 0, S, S);
        g.fillStyle = '#5b5e61';
        for (let x = 0; x < S; x += 23) g.fillRect(x, 0, 6, S);
        for (const y of [60, 150, 236]) g.fillRect(0, y, S, 8);
        g.fillRect(124, 0, 8, S);
    });
    at(TILE.door, () => {
        surround(g, 50, 26, 156, 240);
        planks(g, 50, 26, 156, 240, '#7a4d2a', r);
        g.fillStyle = '#20180f';
        g.fillRect(127, 26, 3, 240);
        g.fillStyle = '#c9a24a';
        g.beginPath(); g.arc(142, 150, 5, 0, 7); g.fill();
        g.restore();
    });
    const portal = color => () => {
        surround(g, 38, 40, 180, 230, true);
        planks(g, 38, 40, 180, 230, color, r);
        g.fillStyle = 'rgba(0,0,0,0.5)';
        g.fillRect(126, 40, 4, 230);
        g.fillRect(38, 128, 180, 4);
        g.restore();
    };
    at(TILE.portalWood, portal('#744a2a'));
    at(TILE.attic, () => {
        surround(g, 70, 70, 116, 116);
        const gl = g.createLinearGradient(0, 70, 0, 186);
        gl.addColorStop(0, '#0c0d0e');
        gl.addColorStop(1, '#2b2a26');
        g.fillStyle = gl;
        g.fillRect(70, 70, 116, 116);
        g.restore();
    });
    at(TILE.shop, () => {
        surround(g, 22, 30, 212, 240);
        const gl = g.createLinearGradient(0, 30, 200, 256);
        gl.addColorStop(0, '#26343a');
        gl.addColorStop(0.5, '#6a7f86');
        gl.addColorStop(1, '#2a2f2c');
        g.fillStyle = gl;
        g.fillRect(22, 30, 212, 240);
        g.fillStyle = '#4c3522';
        for (const x of [22, 90, 158, 226]) g.fillRect(x, 30, 8, 240);
        g.fillRect(22, 30, 212, 8);
        g.fillRect(22, 76, 212, 6);
        g.restore();
    });
    // Bar door: two glazed wooden leaves
    at(TILE.glassDoor, () => {
        surround(g, 50, 26, 156, 240);
        for (const x of [50, 130]) {
            g.fillStyle = '#9a6a3a';
            g.fillRect(x, 26, 76, 240);
            const gl = g.createLinearGradient(x, 40, x + 76, 200);
            gl.addColorStop(0, '#2b3338');
            gl.addColorStop(0.5, '#66757a');
            gl.addColorStop(1, '#23282a');
            g.fillStyle = gl;
            g.fillRect(x + 12, 40, 52, 150);
        }
        g.restore();
    });
    // Bank or shop behind a wide low arch of cut stone
    at(TILE.shopArch, () => {
        const arch = o => {
            g.beginPath();
            g.moveTo(22 - o, S);
            g.lineTo(22 - o, 96);
            g.quadraticCurveTo(128, 20 - o * 1.6, 234 + o, 96);
            g.lineTo(234 + o, S);
            g.closePath();
        };
        arch(18);
        g.fillStyle = '#e2cfa6';
        g.fill();
        arch(0);
        g.save();
        g.clip();
        const gl = g.createLinearGradient(0, 60, 180, 256);
        gl.addColorStop(0, '#20272a');
        gl.addColorStop(0.5, '#5e6d70');
        gl.addColorStop(1, '#262a29');
        g.fillStyle = gl;
        g.fillRect(0, 0, S, S);
        g.fillStyle = '#5a3a22';
        for (const x of [22, 88, 124, 160, 226]) g.fillRect(x, 0, 8, S);
        g.fillRect(0, 104, S, 7);
        g.restore();
    });
    at(TILE.blank, () => { g.fillStyle = '#d8bf8e'; g.fillRect(0, 0, S, S); });
    // Ends of the roof tiles along the eaves: 8 across, open below
    at(TILE.eave, () => {
        for (let i = 0; i < 8; i++) {
            const v = 0.85 + r() * 0.3;
            g.fillStyle = `rgb(${165 * v},${128 * v},${98 * v})`;
            g.beginPath(); g.ellipse(i * 32 + 16, 200, 16.5, 200, 0, Math.PI, 0); g.fill();
            g.fillStyle = '#1d1712';
            g.beginPath(); g.ellipse(i * 32 + 16, 200, 11, 140, 0, Math.PI, 0); g.fill();
        }
    });
    at(TILE.railing, () => {
        g.fillStyle = '#17191a';
        g.fillRect(0, 0, S, 16);
        g.fillRect(0, S - 16, S, 16);
        for (let x = 0; x < S; x += 25.6) g.fillRect(x, 0, 7, S);
    });
}

function leaves(g, w, h, r) {
    g.fillStyle = grey(190);
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
        const v = 110 + r() * 145;
        g.fillStyle = `rgba(${v},${v},${v * 0.8},0.75)`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, 5, 2.4, r() * 3.14, 0, 7);
        g.fill();
    }
}

// A cluster of leaves with gaps, for the outside of the tree crowns
function foliage(g, w, h, r) {
    for (let i = 0; i < 330; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * w * 0.43, v = 120 + r() * 135;
        g.save();
        g.translate(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d);
        g.rotate(r() * 6.283);
        g.fillStyle = `rgb(${v * 0.96},${v},${v * 0.78})`;
        g.beginPath();
        g.moveTo(-13, 0);
        g.quadraticCurveTo(0, -8, 13, 0);
        g.quadraticCurveTo(0, 8, -13, 0);
        g.fill();
        g.restore();
    }
}

function frond(g, w, h, r) {
    g.strokeStyle = '#8d8a4c';
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    for (let x = 8; x < w - 4; x += 5) {
        const l = h / 2 * Math.sin(Math.PI * Math.min(0.97, x / w * 0.8 + 0.17)) * (0.85 + r() * 0.15);
        for (const s of [-1, 1]) {
            const v = 70 + r() * 50;
            g.strokeStyle = `rgb(${v * 0.75},${v * 1.15},${v * 0.42})`;
            g.lineWidth = 3.4;
            g.beginPath();
            g.moveTo(x, h / 2);
            g.lineTo(x + 26, h / 2 + s * l);
            g.stroke();
        }
    }
}

export function makeTextures() {
    return {
        stone: texture(canvas(1024, 1024, stone, 'stone')),
        plaster: texture(canvas(512, 512, plaster, 'plaster')),
        rubble: texture(canvas(1024, 1024, rubble, 'rubble')),
        weather: texture(canvas(256, 256, weather, 'weather')),
        tiles: texture(canvas(512, 512, tiles, 'tiles')),
        asphalt: texture(canvas(512, 512, asphalt, 'asphalt')),
        paving: texture(canvas(512, 512, paving, 'paving')),
        soil: texture(canvas(512, 512, soil, 'soil')),
        openings: texture(canvas(1024, 256 * ATLAS_ROWS, openings, 'openings'), false),
        leaves: texture(canvas(256, 256, leaves, 'leaves')),
        foliage: texture(canvas(256, 256, foliage, 'foliage'), false),
        frond: texture(canvas(256, 128, frond, 'frond'), false),
    };
}

// One line of lettering per entry: { text, color, ink }. Used for awnings and shop signs.
export function textAtlas(list) {
    const w = 1024, h = 96, n = list.length;
    const c = canvas(w, h * n, g => list.forEach(({ text, color, ink = '#f6f2e6' }, i) => {
        g.fillStyle = color;
        g.fillRect(0, i * h, w, h);
        g.fillStyle = ink;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        fit(g, text, w / 2, (i + 0.52) * h, w - 60, 66);
    }));
    return { texture: texture(c, false), v: i => [1 - (i + 1) / n, 1 - i / n] };
}

// White street plates with the green zigzag border used in the village.
export function signAtlas(names) {
    const cols = 4, rows = Math.ceil(names.length / cols), w = 512, h = 160;
    const c = canvas(cols * w, rows * h, g => {
        names.forEach((name, i) => {
            const x = i % cols * w, y = Math.floor(i / cols) * h;
            g.fillStyle = '#f1ecdc';
            g.fillRect(x, y, w, h);
            g.fillStyle = '#1f6b4a';
            for (let k = 0; k < w; k += 32) {
                for (const [y0, d] of [[y, 1], [y + h, -1]]) {
                    g.beginPath(); g.moveTo(x + k, y0); g.lineTo(x + k + 32, y0); g.lineTo(x + k + 16, y0 + d * 20); g.fill();
                }
            }
            for (let k = 0; k < h; k += 32) {
                for (const [x0, d] of [[x, 1], [x + w, -1]]) {
                    g.beginPath(); g.moveTo(x0, y + k); g.lineTo(x0, y + k + 32); g.lineTo(x0 + d * 20, y + k + 16); g.fill();
                }
            }
            g.fillStyle = '#23211e';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            const [first, ...rest] = splitName(name);
            fit(g, first, x + w / 2, y + (rest.length ? 52 : h / 2), w - 80, 40);
            if (rest.length) fit(g, rest.join(' '), x + w / 2, y + 102, w - 70, 48);
        });
    });
    return { texture: texture(c, false), uv: i => [i % cols / cols, 1 - (Math.floor(i / cols) + 1) / rows, 1 / cols, 1 / rows] };
}

function splitName(name) {
    const m = name.match(/^(Carrer|carrer|Plaça|plaça|Passeig|Carreró|Camí|camí)\s+(.*)$/);
    return m ? [m[1][0].toUpperCase() + m[1].slice(1), m[2]] : [name];
}

function fit(g, text, x, y, width, size) {
    do { g.font = `600 ${size}px Georgia, 'Times New Roman', serif`; size -= 2; } while (g.measureText(text).width > width && size > 14);
    g.fillText(text, x, y);
}
