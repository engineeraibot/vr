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

// Walls of every texture get the same average brightness: the colour laid on top decides what they look like.
export const AVERAGE = 0.83;
const MEAN = { stone: [0.646, 0.566, 0.467], rubble: [0.541, 0.434, 0.316], plaster: [0.869, 0.861, 0.845], tiles: [0.303, 0.219, 0.151], asphalt: [0.239, 0.224, 0.199], paving: [0.458, 0.379, 0.261] };
export const evenly = name => new THREE.Color(...MEAN[name].map(v => AVERAGE / v));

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

const MORTAR = [0.97, 0.88, 0.76];
const under = (row, x) => { for (let i = 0; i < row.length; i++) if (x < row[i].x1) return row[i]; return row[0]; };

// Mares sandstone blocks (4 m x 4 m), 40 cm high as measured on the photos: soft greyish stone with small holes, set in
// broad joints of paler, warmer mortar that runs over the edges.
function stone(g, w, h, r) {
    const rows = 10, rh = h / rows, blocks = [];
    for (let j = 0; j < rows; j++) {
        const row = [];
        for (let x = 0; x < w - w / 11;) {
            const bw = Math.min(w / 5.6 * (0.7 + r() * 0.6), w - x), v = 0.8 + r() * 0.17, warm = r();
            const wide = w - x - bw < w / 11 ? w - x : bw;
            row.push({ x0: x, x1: x + wide, c: [v, v * (0.97 - warm * 0.045), v * (0.925 - warm * 0.1)], worn: r() ** 3, off: r() * w });
            x += wide;
        }
        blocks.push(row);
    }
    const wide = noise(16, r), mid = noise(64, r), fine = noise(256, r), holes = noise(128, r);
    paint(g, w, h, (x, y, out) => {
        const n1 = wide(x / 64, y / 64), n2 = mid(x / 16, y / 16), n3 = fine(x / 4, y / 4);
        const Y = y + n2 * 2.2, j = ((Math.floor(Y / rh) % rows) + rows) % rows, row = blocks[j], fy = Y - Math.floor(Y / rh) * rh;
        const X = (x + n2 * 2 + (j % 2) * w / 11 + w) % w, k = under(row, X);
        const edge = Math.min(X - k.x0, k.x1 - X, fy, rh - fy) + n3 * 1.2 - k.worn * 5 * (0.5 + n2);
        const joint = Math.min(1, Math.max(0, (3.6 + 2.6 * n1 + 1.5 * n2 - edge) / 3.2)) * 0.9;
        const pit = Math.max(0, holes(x / 8 + k.off, y / 8) * 0.8 + n3 * 0.25 - 0.62 + k.worn * 0.2) * 1.1;
        const lit = 1 + n1 * 0.05 + n2 * 0.045 + n3 * 0.06 - Math.min(0.2, pit) - 0.07 * Math.max(0, 1 - Math.abs(edge - 5.5) / 2.5);
        for (let i = 0; i < 3; i++) out[i] = 236 * (k.c[i] * lit * (1 - joint) + joint * MORTAR[i] * (1 + n3 * 0.07 + n2 * 0.03));
    });
    blotches(g, w, h, r, 22, 90, 'rgba(90,75,60,0.06)');
}

// Calls `colour(x, y, out)` for every pixel.
function paint(g, w, h, colour) {
    const img = g.createImageData(w, h), d = img.data, out = [0, 0, 0];
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
        colour(x, y, out);
        d[o] = out[0]; d[o + 1] = out[1]; d[o + 2] = out[2]; d[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
}

// Smooth random values that repeat after `n` cells.
function noise(n, r) {
    const v = Float32Array.from({ length: n * n }, () => r() * 2 - 1);
    return (x, y) => {
        const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
        const p = (i % n + n) % n, q = (j % n + n) % n * n, p1 = p + 1 === n ? 0 : p + 1, q1 = q + n === n * n ? 0 : q + n;
        return (v[q + p] * (1 - u) + v[q + p1] * u) * (1 - t) + (v[q1 + p] * (1 - u) + v[q1 + p1] * u) * t;
    };
}

// Rough stones of many shapes set in pale mortar (3.4 m x 3.4 m), as on the oldest houses. Every stone is the
// area nearest to one of a set of scattered points; where the two nearest are as far away there is mortar.
function rubble(g, w, h, r) {
    const nx = 15, ny = 26, seeds = [];
    for (let i = 0; i < nx * ny; i++) {
        const v = 176 + r() * 40, warm = r() ** 1.3 * 0.75;
        seeds.push({ x: 0.08 + r() * 0.84, y: 0.12 + r() * 0.76, k: r() ** 2 * 0.5, tilt: r() - 0.5, r: v, g: v * (0.94 - warm * 0.13), b: v * (0.87 - warm * 0.27) });
    }
    const wide = noise(24, r), fine = noise(128, r), grit = noise(256, r), smear = noise(7, r);
    paint(g, w, h, (x, y, out) => {
        const n1 = fine(x / 8, y / 8), n2 = grit(x / 4, y / 4), n0 = wide(x / w * 24, y / h * 24);
        const px = x / w * nx + n0 * 0.3 + n1 * 0.06, py = y / h * ny + wide(y / h * 24, x / w * 24) * 0.26 + n1 * 0.07;
        const cx = Math.floor(px), cy = Math.floor(py);
        let f1 = 9, f2 = 9, s = null, dx1 = 0, dy1 = 0;
        for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
            const k = seeds[((j + ny) % ny) * nx + (i + nx) % nx], dx = px - i - k.x, dy = py - j - k.y;
            const q = Math.sqrt(dx * dx * 0.8 + dy * dy * 1.15) * 0.75 + Math.max(Math.abs(dx + dy * k.tilt) * 0.8, Math.abs(dy)) * 0.3 - k.k * 0.6;
            if (q < f1) { f2 = f1; f1 = q; s = k; dx1 = dx; dy1 = dy; } else if (q < f2) f2 = q;
        }
        // mortar of uneven width: here and there it covers most of the stones
        const e = f2 - f1 + n2 * 0.05 + n1 * 0.05, cover = 0.17 + Math.max(0, smear(x / w * 7, y / h * 7) + 0.32 + n0 * 0.5) * 0.55;
        const m = Math.min(1, Math.max(0, (cover - e) / 0.1 + 0.5)) * 0.88;
        const round = Math.min(1, e / 0.3), light = 1 - dy1 * 0.17 - dx1 * 0.05;
        const lit = (0.86 + 0.16 * round) * light * (1 + n1 * 0.08 + n2 * 0.07), rough = Math.max(0, 1 - Math.max(0, cover - e) / 0.16), joint = (0.95 + n0 * 0.05 + rough * Math.max(-0.12, Math.min(0.05, dy1 * 0.4))) * (1 + n2 * 0.08 + n1 * 0.08);
        out[0] = s.r * lit * (1 - m) + 204 * m * joint;
        out[1] = s.g * lit * (1 - m) + 186 * m * joint;
        out[2] = s.b * lit * (1 - m) + 160 * m * joint;
    });
    blotches(g, w, h, r, 20, 90, 'rgba(80,65,45,0.07)');
}

// Lime plaster (3 m x 3 m): marks of the trowel, fine grain and a few hair cracks.
function plaster(g, w, h, r) {
    const wide = noise(12, r), mid = noise(48, r), fine = noise(256, r), k = 1024 / w;
    paint(g, w, h, (x, y, out) => {
        const X = x * k, Y = y * k, m = mid(X / 1024 * 48, Y / 1024 * 48 + wide(X / 1024 * 12, Y / 1024 * 12) * 0.7);
        const v = 238 + wide(X / 1024 * 12, Y / 1024 * 12) * 6 + m * 5 + Math.abs(m) * 4 + fine(X / 4, Y / 4) * 5;
        out[0] = v; out[1] = v - 1 - m; out[2] = v - 3 - m * 2;
    });
    g.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
        let x = r() * w, y = r() * h, a = r() * 6.3;
        g.strokeStyle = `rgba(90,80,70,${0.12 + r() * 0.16})`;
        g.beginPath(); g.moveTo(x, y);
        for (let j = 0; j < 12; j++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * w / 70; y += Math.sin(a) * w / 70; g.lineTo(x, y); }
        g.stroke();
    }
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

// Adds the stains to a material: two small picture reads per pixel, so a phone can afford it.
// House walls also carry `wear` (height above the street, and how worn the house is): damp climbs from the
// ground with a ragged edge, dirt gathers there, and on plaster (`peel`) pieces have come off.
// Roofs take their colour, stains, patches and solar panels from the aerial photo. The last argument says what it shows, in metres.
export function fromAbove(material, photo, { west, south, wide, deep }) {
    const first = material.onBeforeCompile;
    material.onBeforeCompile = s => {
        first(s);
        s.uniforms.tAbove = { value: photo };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAbove;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAbove = vec2(position.x - ${west.toFixed(1)}, ${(-south).toFixed(1)} - position.z) / vec2(${wide.toFixed(1)}, ${deep.toFixed(1)});`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAbove;\nuniform sampler2D tAbove;')
            .replace('#include <map_fragment>', `vec3 above = texture2D(tAbove, vAbove).rgb;\n#include <map_fragment>
                diffuseColor.rgb = mix(vec3(${AVERAGE}), diffuseColor.rgb, 0.7) * above;`);
    };
    material.customProgramCacheKey = () => 'above';
    return material;
}

export function weathered(material, picture, dark, peel = 0) {
    material.onBeforeCompile = s => {
        s.uniforms.stains = { value: picture };
        s.uniforms.stainColor = { value: new THREE.Color(dark) };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 wear;\nvarying vec2 vStain;\nvarying vec2 vWear;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                vec3 sp = (modelMatrix * vec4(position, 1.0)).xyz;
                vWear = vec2(wear.x, wear.y * step(abs(normal.y), 0.5));
                vStain = vec2(sp.x * 0.06 - sp.z * 0.07, sp.y * 0.09 + (sp.x * 0.07 + sp.z * 0.06) * abs(normal.y));`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vStain;\nvarying vec2 vWear;\nuniform sampler2D stains;\nuniform vec3 stainColor;')
            .replace('#include <map_fragment>', `#include <map_fragment>
                float n1 = texture2D(stains, vStain).r, n2 = texture2D(stains, vStain * vec2(5.3, 4.1) + 0.37).r, old = vWear.y;
                diffuseColor.rgb *= mix(stainColor, vec3(1.07), smoothstep(-0.12, 0.6, n1 * 0.7 + n2 * 0.3));
                float mould = smoothstep(0.62, 0.3, n1 * 0.62 + n2 * 0.38) * old * smoothstep(0.6, 2.6, vWear.x);
                diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.51, 0.52), min(0.55, mould));
                float climb = (0.2 + 1.5 * n1) * (0.45 + 0.7 * n2);
                float damp = 1.0 - smoothstep(climb * 0.55, climb + 0.22, vWear.x);
                diffuseColor.rgb *= mix(vec3(1.0), vec3(0.70, 0.69, 0.68), damp * min(1.0, old * 1.3));
                diffuseColor.rgb *= 1.0 - 0.2 * step(0.001, old) * exp(-max(vWear.x, 0.0) * 6.0);
                ${peel ? `float off = smoothstep(0.0, 0.035, old * 0.42 - 0.06 * vWear.x - (n1 * 0.55 + n2 * 0.45) + 0.12);
                float rim = smoothstep(-0.03, 0.0, old * 0.42 - 0.06 * vWear.x - (n1 * 0.55 + n2 * 0.45) + 0.12) - off;
                diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.63, 0.53) * (0.7 + 0.6 * n2), off) * (1.0 - 0.12 * rim);` : ''}`);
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
    blotches(g, w, h, r, 18, 90, 'rgba(40,38,34,0.04)');
    blotches(g, w, h, r, 14, 80, 'rgba(230,220,200,0.04)');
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

// Setts of cement in rows, 20 by 13 cm; the tile is 1.6 m
function setts(g, w, h, r) {
    g.fillStyle = '#6f6a62';
    g.fillRect(0, 0, w, h);
    const rows = 12, s = h / rows, l = w / 8;
    for (let j = 0; j < rows; j++) for (let i = -1; i < 8; i++) {
        const v = 188 + r() * 40, x = i * l + (j % 2) * l / 2;
        g.fillStyle = `rgb(${v},${v * (0.96 + r() * 0.03)},${v * (0.91 + r() * 0.05)})`;
        g.beginPath(); g.roundRect(x + 1.6, j * s + 1.6, l - 3.2, s - 3.2, 5); g.fill();
        if (i < 0) { g.beginPath(); g.roundRect(x + w + 1.6, j * s + 1.6, l - 3.2, s - 3.2, 5); g.fill(); }
    }
    speckle(g, w, h, r, 2500, 2.2, 90, 235, 0.2);
}

// Setts of the streets: rows 13 cm wide of stones of 14 to 27 cm, grey and brownish; the tile is 1.6 m
function rows(g, w, h, r) {
    g.fillStyle = '#5d5850';
    g.fillRect(0, 0, w, h);
    const n = 12, s = h / n;
    for (let j = 0; j < n; j++) {
        const cut = [];
        for (let x = 0; x < w - 45;) { cut.push(x); x += 45 + r() * 42; }
        const shift = r() * w, gap = [...cut.slice(1), w];
        cut.forEach((x, i) => {
            const v = 176 + r() * 46, warm = r(), b = warm > 0.86 ? 0.8 : warm < 0.16 ? 1.0 : 0.88 + r() * 0.06, l = gap[i] - x;
            g.fillStyle = `rgb(${v},${v * (0.5 + b * 0.5)},${v * b})`;
            for (const q of [(x + shift) % w, (x + shift) % w - w]) { g.beginPath(); g.roundRect(q + 1.8, j * s + 1.8 + r(), l - 3.6, s - 4, 6); g.fill(); }
        });
    }
    blotches(g, w, h, r, 12, 70, 'rgba(90,78,60,0.10)');
    speckle(g, w, h, r, 3500, 2.2, 90, 235, 0.22);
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
const ATLAS_ROWS = 7;
export const TILE = {
    window: [0, 0], windowOpen: [1, 0], roller: [2, 0], grille: [3, 0],
    door: [0, 1], persiana: [1, 1], planks: [2, 1], blank: [3, 1],
    attic: [0, 2], shop: [1, 2], glassDoor: [2, 2], glazed: [3, 2],
    railing: [0, 3], portalWood: [1, 3], eave: [2, 3], ironwork: [3, 3],
    // doors of two leaves that fill their tile, painted pale like the shutters
    boards: [0, 4], panelled: [1, 4], halfShutter: [2, 4], modern: [3, 4],
    sheet: [0, 5], ribbed: [1, 5], sectional: [2, 5], footplate: [3, 5],
    // railings: pale bars, stone balusters, glass
    paleRailing: [0, 6], balusters: [1, 6], glassRailing: [2, 6],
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
    // slats between a frame of solid wood, each lit from above
    const rail = Math.min(11, w * 0.14), step = 6.5;
    for (let j = y + rail; j < y + h - rail - 2; j += step) {
        const s = g.createLinearGradient(0, j, 0, j + step);
        s.addColorStop(0, 'rgba(0,0,0,0.62)');
        s.addColorStop(0.35, 'rgba(0,0,0,0.12)');
        s.addColorStop(0.6, 'rgba(255,255,255,0.22)');
        s.addColorStop(1, 'rgba(0,0,0,0.25)');
        g.fillStyle = s;
        g.fillRect(x + rail, j, w - 2 * rail, step);
    }
    g.fillStyle = color;
    g.fillRect(x, y + h * 0.52 - rail * 0.6, w, rail * 1.2);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x + rail, y + h * 0.52 + rail * 0.6, w - 2 * rail, 1.5);
    g.fillRect(x + rail - 1, y + rail, 1, h - 2 * rail);
    g.strokeStyle = 'rgba(0,0,0,0.6)';
    g.lineWidth = 2;
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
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

// Old wooden door: grain, and three panels on each leaf
function panels(g, x, y, w, h, color, r) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < w; i += 1.5) {
        g.fillStyle = r() < 0.5 ? `rgba(20,8,0,${r() * 0.22})` : `rgba(255,215,165,${r() * 0.12})`;
        g.fillRect(x + i, y, 1.5, h);
    }
    for (const c of [0, 1]) for (const [t, b] of [[0.05, 0.36], [0.41, 0.6], [0.65, 0.94]]) {
        const X = x + w * (0.07 + c * 0.5), Y = y + h * t, W = w * 0.36, H = h * (b - t);
        g.fillStyle = 'rgba(0,0,0,0.5)';
        g.fillRect(X, Y, W, 3); g.fillRect(X, Y, 3, H);
        g.fillStyle = 'rgba(255,225,185,0.25)';
        g.fillRect(X, Y + H - 2.5, W, 2.5); g.fillRect(X + W - 2.5, Y, 2.5, H);
        g.fillStyle = 'rgba(0,0,0,0.1)';
        g.fillRect(X + 9, Y + 9, W - 18, H - 18);
    }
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
    // Left half: two glazed leaves in a pale frame. Right half: glass behind iron bars.
    const glazed = () => {
        for (const x of [0, 129]) {
            const gl = g.createLinearGradient(x, 0, x + 60, S);
            gl.addColorStop(0, '#2c363c');
            gl.addColorStop(0.35, '#5d6b72');
            gl.addColorStop(0.5, '#343f45');
            gl.addColorStop(1, '#171b1d');
            g.fillStyle = gl;
            g.fillRect(x, 0, 127, S);
        }
        g.fillStyle = 'rgba(225,222,210,0.3)';                      // a curtain behind one leaf
        g.fillRect(12, 12, 24, S - 24);
        g.fillStyle = '#efece4';
        for (const [x, w] of [[0, 11], [57, 13], [116, 11], [129, 7], [249, 7]]) g.fillRect(x, 0, w, S);
        for (const [y, h] of [[0, 12], [S - 14, 14]]) g.fillRect(0, y, S, h);
        g.fillStyle = 'rgba(0,0,0,0.55)';
        g.fillRect(63, 0, 1.6, S);
        for (const x of [11, 70]) { g.fillRect(x, 12, 2, S - 26); g.fillRect(x, 12, 46, 3); }
        for (let x = 143; x < 250; x += 19) {
            g.fillStyle = '#17181a'; g.fillRect(x, 0, 5, S);
            g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, 0, 1.4, S);
        }
        g.fillStyle = '#17181a';
        for (const y of [44, 124, 206]) g.fillRect(129, y, 127, 5);
    };
    const persiana = color => () => {
        surround(g, 44, 26, 168, 240);
        louvres(g, 44, 26, 84, 240, color);
        louvres(g, 128, 26, 84, 240, color);
        g.restore();
    };
    at(TILE.window, shut(PALE));
    at(TILE.windowOpen, glazed);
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
        panels(g, 50, 26, 156, 240, '#74492b', r);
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
    const bars = (color, light) => () => {
        g.fillStyle = color;
        g.fillRect(0, 0, S, 14);
        g.fillRect(0, S - 22, S, 10);
        for (let x = 0; x < S; x += 25.6) {
            g.fillStyle = color; g.fillRect(x, 0, 7, S - 12);
            g.fillStyle = light; g.fillRect(x, 0, 2, S - 12);
        }
    };
    at(TILE.railing, bars('#17191a', 'rgba(255,255,255,0.12)'));
    at(TILE.paleRailing, bars('#d9d8d2', 'rgba(255,255,255,0.6)'));
    // Turned stone balusters, five across
    at(TILE.balusters, () => {
        const n = 5, w = S / n, shape = [[0, 0.3], [0.05, 0.3], [0.06, 0.2], [0.2, 0.16], [0.42, 0.2], [0.62, 0.36], [0.76, 0.37], [0.88, 0.22], [0.93, 0.31], [1, 0.31]];
        for (let i = 0; i < n; i++) {
            const m = (i + 0.5) * w, gr = g.createLinearGradient(m - w * 0.37, 0, m + w * 0.37, 0);
            for (const [t, c] of [[0, '#8f8877'], [0.35, '#fffaf0'], [0.6, '#e6dfcf'], [1, '#7f7868']]) gr.addColorStop(t, c);
            g.fillStyle = gr;
            g.beginPath();
            shape.forEach(([t, k], j) => g[j ? 'lineTo' : 'moveTo'](m - k * w, t * S));
            [...shape].reverse().forEach(([t, k]) => g.lineTo(m + k * w, t * S));
            g.fill();
        }
    });
    at(TILE.glassRailing, () => {
        const gl = g.createLinearGradient(0, 0, S, S);
        for (const [t, c] of [[0, '#b9cdd0'], [0.4, '#dfeaea'], [0.55, '#a9c0c4'], [1, '#8ea7ab']]) gl.addColorStop(t, c);
        g.fillStyle = gl;
        g.fillRect(3, 0, S - 6, S);
        g.fillStyle = '#c9ced0';
        g.fillRect(0, 0, S, 9);
        g.fillRect(0, S - 12, S, 12);
    });
    doors(g, S, r, at);
}

// The doors of the photos. Each is a pair of leaves with the gap in the middle, so that half of it is a single door.
function doors(g, S, r, at) {
    const M = S / 2;
    const line = (x, y, w, h, a, c = '0,0,0') => { g.fillStyle = `rgba(${c},${a})`; g.fillRect(x, y, w, h); };
    const fill = (c = PALE) => { g.fillStyle = c; g.fillRect(0, 0, S, S); };
    // gap between the leaves, shade under the lintel and dust at the foot
    const finish = (iron = true) => {
        line(M - 1.5, 0, 3, S, 0.6);
        for (const x of [0, M + 1.5]) { line(x, 0, 2, S, 0.3); line(x + M - 5, 0, 2, S, 0.12); }
        const top = g.createLinearGradient(0, 0, 0, 26), foot = g.createLinearGradient(0, S - 46, 0, S);
        top.addColorStop(0, 'rgba(0,0,0,0.5)'); top.addColorStop(1, 'rgba(0,0,0,0)');
        foot.addColorStop(0, 'rgba(90,75,55,0)'); foot.addColorStop(1, 'rgba(90,75,55,0.35)');
        g.fillStyle = top; g.fillRect(0, 0, S, 26);
        g.fillStyle = foot; g.fillRect(0, S - 46, S, 46);
        if (!iron) return;
        for (const x of [M - 14, M + 9]) { g.fillStyle = '#1c1a18'; g.fillRect(x, 124, 5, 18); g.fillStyle = '#8a8478'; g.fillRect(x + 1, 130, 3, 4); }
    };
    const grain = (x, y, w, h, k = 1) => {
        for (let i = 0; i < w; i += 1) line(x + i, y, 1, h, r() * 0.14 * k, r() < 0.55 ? '0,0,0' : '255,255,255');
    };
    // a raised or sunk panel, lit from above
    const panel = (x, y, w, h, sunk = true) => {
        line(x, y, w, 3, sunk ? 0.5 : 0.1); line(x, y, 2.5, h, sunk ? 0.38 : 0.1);
        line(x, y + h - 2.5, w, 2.5, sunk ? 0.35 : 0.5, sunk ? '255,255,255' : '0,0,0');
        line(x + w - 2, y, 2, h, 0.2, '255,255,255');
        line(x + 7, y + 8, w - 14, h - 16, 0.07);
        line(x + 7, y + 8, w - 14, 1.5, 0.3, '255,255,255'); line(x + 7, y + h - 9, w - 14, 1.5, 0.3);
    };
    const boards = k => {
        fill();
        for (let x = 0; x < S; x += 16) {
            const v = r() * 0.16;
            line(x, 0, 16, S, v);
            line(x, 0, 1.6, S, 0.6);
            line(x + 1.6, 0, 1, S, 0.28, '255,255,255');
        }
        grain(0, 0, S, S, k);
        for (let i = 0; i < 9; i++) { const x = r() * S, y = r() * S; g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y, 1.4, 2.6, 0, 0, 7); g.fill(); }
        for (const y of [34, 118, 214]) for (let x = 8; x < S; x += 16) { line(x - 1.5, y, 3.4, 3.4, 0.6); line(x - 1.5, y, 1.5, 1.5, 0.25, '255,255,255'); }
    };
    at(TILE.boards, () => { boards(1); finish(); });
    at(TILE.footplate, () => {
        boards(1.7);
        g.fillStyle = '#c4c8ca'; g.fillRect(0, 172, S, S - 172);
        for (let i = 0; i < 260; i++) line(r() * S, 172 + r() * 84, 3 + r() * 8, 2 + r() * 5, r() * 0.09, r() < 0.5 ? '0,0,0' : '255,255,255');
        line(0, 171, S, 2, 0.5);
        for (let x = 10; x < S; x += 24) line(x, 177, 3, 3, 0.45);
        finish();
    });
    at(TILE.panelled, () => {
        fill(); grain(0, 0, S, S);
        for (const x of [0, M]) for (const [y, h] of [[14, 74], [98, 40], [150, 92]]) panel(x + 17, y, M - 34, h);
        finish();
    });
    at(TILE.modern, () => {
        fill(); grain(0, 0, S, S, 0.7);
        for (let y = 24; y < S; y += 26) { line(0, y, S, 1.6, 0.42); line(0, y + 1.6, S, 1, 0.25, '255,255,255'); }
        finish(false);
        for (const x of [M - 17, M + 11]) { g.fillStyle = '#f4f4f2'; g.fillRect(x, 84, 5, 92); line(x + 5, 86, 2, 92, 0.4); }
    });
    at(TILE.halfShutter, () => {
        fill();
        for (const x of [0, M]) {
            louvres(g, x + 1, 0, M - 2, 178, PALE);
            line(x + 1, 178, M - 2, 78, 0.04);
            panel(x + 18, 190, M - 36, 54);
        }
        finish();
    });
    const glass = (x, y, w, h) => {
        const k = g.createLinearGradient(x, y, x + w, y + h);
        k.addColorStop(0, '#39444a'); k.addColorStop(0.42, '#8d9aa0'); k.addColorStop(0.5, '#4a565b'); k.addColorStop(1, '#23292c');
        g.fillStyle = k; g.fillRect(x, y, w, h);
        line(x, y, w, 3, 0.55); line(x, y, 3, h, 0.4);
    };
    at(TILE.glazed, () => {
        fill(); grain(0, 0, S, S, 0.5);
        for (const x of [0, M]) {
            glass(x + 17, 14, M - 34, 164);
            for (const y of [66, 120]) { g.fillStyle = PALE; g.fillRect(x + 17, y, M - 34, 5); line(x + 17, y + 5, M - 34, 1.5, 0.4); }
            panel(x + 17, 190, M - 34, 52);
        }
        finish();
    });
    at(TILE.ironwork, () => {
        fill();
        for (const x of [0, M]) {
            glass(x + 10, 10, M - 20, S - 34);
            g.strokeStyle = PALE; g.lineWidth = 4;
            g.beginPath();
            for (let i = 1; i < 6; i++) { g.moveTo(x + 10 + i * 18, 10); g.lineTo(x + 10 + i * 18, S - 24); }
            for (const y of [70, 170]) { g.moveTo(x + 10, y); g.lineTo(x + M - 10, y); }
            g.stroke();
            g.lineWidth = 3;
            for (const y of [102, 138]) for (const c of [38, 90]) { g.beginPath(); g.arc(x + c, y, 13, 0, 7); g.stroke(); }
        }
        finish();
    });
    at(TILE.sheet, () => {
        fill();
        for (let i = 0; i < 1100; i++) line(r() * S, r() * S, 2 + r() * 9, 2 + r() * 9, r() * 0.07, r() < 0.5 ? '0,0,0' : '255,255,255');
        for (let i = 0; i < 22; i++) { const x = r() * S, h = 12 + r() * 46; line(x, S - h, 1.5 + r() * 4, h, 0.13, '120,75,40'); }
        for (const x of [5, M + 6]) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.6; g.strokeRect(x, 6, M - 11, S - 14); }
        line(0, 122, S, 1.4, 0.3); line(0, 123.4, S, 1, 0.3, '255,255,255');
        finish();
    });
    at(TILE.ribbed, () => {
        fill();
        for (let x = 0; x < S; x += 10.67) {
            line(x, 0, 2.2, S, 0.5); line(x + 2.2, 0, 2.2, S, 0.16); line(x + 6, 0, 2.6, S, 0.45, '255,255,255');
        }
        for (let i = 0; i < 160; i++) line(r() * S, r() * S, 3 + r() * 8, 6 + r() * 22, r() * 0.06);
        line(0, 84, S, 2, 0.35);
        finish();
    });
    at(TILE.sectional, () => {
        fill(); grain(0, 0, S, S, 0.4);
        for (let y = 0; y < S; y += 12.8) { line(0, y, S, 1.5, 0.3); line(0, y + 1.5, S, 1, 0.22, '255,255,255'); }
        for (let y = 0; y < S; y += 51.2) { line(0, y - 1, S, 3, 0.55); line(0, y + 2, S, 1.6, 0.35, '255,255,255'); }
        const top = g.createLinearGradient(0, 0, 0, 30);
        top.addColorStop(0, 'rgba(0,0,0,0.55)'); top.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = top; g.fillRect(0, 0, S, 30);
        g.fillStyle = '#2a2826'; g.beginPath(); g.arc(M, 158, 4, 0, 7); g.fill();
        line(0, S - 5, S, 5, 0.6);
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
        plaster: texture(canvas(1024, 1024, plaster, 'plaster')),
        rubble: texture(canvas(1024, 1024, rubble, 'rubble')),
        weather: texture(canvas(256, 256, weather, 'weather')),
        tiles: texture(canvas(512, 512, tiles, 'tiles')),
        asphalt: texture(canvas(512, 512, asphalt, 'asphalt')),
        paving: texture(canvas(512, 512, paving, 'paving')),
        setts: texture(canvas(512, 512, setts, 'setts')),
        rows: texture(canvas(512, 512, rows, 'rows')),
        soil: texture(canvas(512, 512, soil, 'soil')),
        openings: texture(canvas(2048, 512 * ATLAS_ROWS, (g, w, h, r) => { g.scale(2, 2); openings(g, w / 2, h / 2, r); }, 'openings'), false),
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
