// Procedural textures and materials, all painted on canvases: no image files needed.
import * as THREE from 'three';

let seed = 7;
export function rnd() { // repeatable random numbers, so the table always looks the same
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
}
export const range = (a, b) => a + rnd() * (b - a);

export function paint(w, h, draw, repeat = true) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
}

// Soft blots that wrap around the edges, so the texture tiles.
function blots(g, w, h, n, rMin, rMax, colors, alpha = 1) {
    for (let i = 0; i < n; i++) {
        const x = rnd() * w, y = rnd() * h, r = range(rMin, rMax), sq = range(0.6, 1);
        g.fillStyle = colors[Math.floor(rnd() * colors.length)];
        g.globalAlpha = alpha * range(0.4, 1);
        for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
            if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
            g.beginPath();
            g.ellipse(x + ox, y + oy, r, r * sq, 0, 0, Math.PI * 2);
            g.fill();
        }
    }
    g.globalAlpha = 1;
}

function speckled(base, layers, size = 512) {
    return paint(size, size, (g, w, h) => {
        g.fillStyle = base;
        g.fillRect(0, 0, w, h);
        for (const [n, a, b, cols, alpha] of layers) blots(g, w, h, n, a, b, cols, alpha);
    });
}

function wood() {
    return paint(2048, 2048, (g, w, h) => {
        const planks = 4, ph = h / planks;
        const tones = ['#b9814b', '#c18a53', '#b07742', '#bb8550'];
        for (let p = 0; p < planks; p++) {
            g.save();
            g.beginPath();
            g.rect(0, p * ph, w, ph);
            g.clip();
            g.fillStyle = tones[p];
            g.fillRect(0, p * ph, w, ph);
            for (let i = 0; i < 170; i++) {
                const y = p * ph + rnd() * ph;
                const a = range(2, 12), f = Math.floor(range(1, 4)), ph0 = rnd() * 6.28;
                g.strokeStyle = rnd() < 0.7 ? '#7d4a22' : '#e0b27c';
                g.globalAlpha = range(0.06, 0.32);
                g.lineWidth = range(0.8, 4);
                g.beginPath();
                for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 * f + ph0) * a);
                g.stroke();
            }
            for (let k = 0; k < 2; k++) {
                const x = range(200, w - 200), y = p * ph + range(120, ph - 120);
                for (let r = 46; r > 3; r -= 6) {
                    g.globalAlpha = 0.28;
                    g.strokeStyle = '#5b3113';
                    g.lineWidth = 3;
                    g.beginPath();
                    g.ellipse(x, y, r * 1.9, r, 0, 0, Math.PI * 2);
                    g.stroke();
                }
            }
            g.globalAlpha = 1;
            g.fillStyle = '#3d2310';
            g.fillRect(0, p * ph, w, 5);
            g.fillStyle = 'rgba(255,225,180,0.35)';
            g.fillRect(0, p * ph + 5, w, 4);
            g.restore();
        }
    });
}

const gingham = color => paint(256, 256, g => {
    g.fillStyle = '#fbf7ee';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = color;
    g.globalAlpha = 0.5;
    g.fillRect(0, 0, 128, 256);
    g.fillRect(0, 0, 256, 128);
    g.globalAlpha = 0.09;
    g.fillStyle = '#000';
    for (let i = 0; i < 256; i += 4) { g.fillRect(i, 0, 1, 256); g.fillRect(0, i, 256, 1); }
});

const tiles = () => paint(512, 512, g => {
    g.fillStyle = '#cfd8d2';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        g.fillStyle = (i * 3 + j * 5) % 7 === 0 ? '#8fc0b4' : ['#f6f3e9', '#f1eee2', '#faf7ef'][(i + j) % 3];
        g.fillRect(i * 128 + 4, j * 128 + 4, 120, 120);
    }
});

const checker = () => paint(256, 256, g => {
    for (let i = 0; i < 4; i++) {
        g.fillStyle = i === 0 || i === 3 ? '#e9dcc4' : '#a5533b';
        g.fillRect((i % 2) * 128, (i >> 1) * 128, 128, 128);
    }
});

const stripes = (a, b) => paint(64, 256, g => {
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * 64, 64, 64); }
});

export const MAT = {};

export function initMaterials() {
    const std = (name, o) => { MAT[name] = new THREE.MeshStandardMaterial({ roughness: 0.75, envMapIntensity: 0.55, ...o }); MAT[name].name = name; };
    // `tile` is how many units one repeat of the texture covers (used by kit.js to make UVs).
    const tex = (name, tile, map, o = {}) => { std(name, { map, ...o }); MAT[name].userData.tile = tile; };

    tex('wood', 72, wood(), { roughness: 0.62 });
    tex('board', 40, MAT.wood.map, { color: 0xffe2b8, roughness: 0.8 });
    tex('gingham', 6, gingham('#c8322b'), { roughness: 0.95 });
    tex('ginghamBlue', 20, gingham('#2c62a8'), { roughness: 0.95 });
    tex('pancake', 14, speckled('#c07a31', [[60, 20, 60, ['#a9611f', '#d1914a'], 0.35], [500, 1, 6, ['#8a4a14', '#dba764'], 0.4]]));
    tex('batter', 8, speckled('#f0d08c', [[260, 2, 9, ['#dcb163', '#f8e3b0'], 0.6]]), { roughness: 0.9 });
    tex('bread', 10, speckled('#f1ddb4', [[380, 2, 11, ['#d9bc85', '#c9a86c', '#fbf0d6'], 0.75]]), { roughness: 1 });
    tex('crust', 12, speckled('#a5642a', [[300, 3, 14, ['#8a4d1b', '#bd7c3c'], 0.5]]), { roughness: 0.85 });
    tex('cheese', 16, speckled('#f5b92f', [[60, 14, 50, ['#fbca4d', '#eaa81c'], 0.35]]), { roughness: 0.5 });
    tex('cracker', 9, speckled('#dca659', [[140, 3, 14, ['#c4873a', '#ebc07c'], 0.5], [60, 2, 4, ['#fff6e0'], 1]]), { roughness: 0.95 });
    tex('muffin', 9, speckled('#8a4f2a', [[300, 3, 12, ['#6d3a1b', '#a1633a'], 0.6]]), { roughness: 0.95 });
    tex('sugar', 3, speckled('#fbfaf6', [[1500, 1, 4, ['#ffffff', '#dfe3e6'], 0.7]]), { roughness: 0.45 });
    tex('berry', 5, speckled('#d8232f', [[80, 2.5, 4.5, ['#f7d774'], 1]], 256), { roughness: 0.35 });
    tex('tiles', 90, tiles(), { roughness: 0.35 });
    tex('floor', 110, checker(), { roughness: 0.6 });
    tex('stripes', 16, stripes('#f4e6c8', '#3b6e8f'), { roughness: 0.95 });
    MAT.stripes.userData.bands = true; // always level stripes, also on shoulders
    tex('knit', 6, speckled('#4d7a4f', [[400, 3, 9, ['#416a44', '#5c8b5d'], 0.6]]), { roughness: 1 });

    std('china', { color: 0xf8f6ef, roughness: 0.18 });
    std('chinaBlue', { color: 0x2f6fae, roughness: 0.22 });
    std('bowl', { color: 0x2f9c95, roughness: 0.22 });
    std('mug', { color: 0xe8743b, roughness: 0.25 });
    std('milk', { color: 0xfffdf6, roughness: 0.22 });
    std('cocoa', { color: 0x5a2f17, roughness: 0.2 });
    std('syrup', { color: 0xa14d08, roughness: 0.05, transparent: true, opacity: 0.86 });
    std('butter', { color: 0xffe27a, roughness: 0.4 });
    std('cereal', { color: 0xd99a45, roughness: 0.85 });
    std('marsh', { color: 0xfff6f2, roughness: 0.9 });
    std('blueberry', { color: 0x33437f, roughness: 0.5 });
    std('leaf', { color: 0x3f8d3a, roughness: 0.6 });
    std('pea', { color: 0x6fbe36, roughness: 0.35 });
    std('metal', { color: 0xe4e9ee, roughness: 0.28, metalness: 0.75, envMapIntensity: 1.5 });
    std('frosting', { color: 0xf7a8c4, roughness: 0.45 });
    std('jelly', { color: 0xe0245e, roughness: 0.06, transparent: true, opacity: 0.78 });
    std('cherry', { color: 0xc20f2b, roughness: 0.12 });
    std('apple', { color: 0x9cc93c, roughness: 0.25 });
    std('stem', { color: 0x5b3a1c });
    std('egg', { color: 0xf0c9a0, roughness: 0.6 });
    std('tomato', { color: 0xdf3b26, roughness: 0.3 });
    std('tomatoFlesh', { color: 0xf2705a, roughness: 0.35 });
    std('wrapper', { color: 0x69b7c9, roughness: 0.9, side: THREE.DoubleSide });
    std('match', { color: 0xe9d3a4, roughness: 0.9 });
    std('matchHead', { color: 0xc33424, roughness: 0.9 });
    std('card', { color: 0x31507e, roughness: 0.9 });
    std('dark', { color: 0x2a1a10, roughness: 1 });
    std('glow', { color: 0xffd98a, emissive: 0xffb545, emissiveIntensity: 1.3 });
    std('wall', { color: 0xf3dfb7, roughness: 1, emissive: 0x4a3c26 });
    std('ceiling', { color: 0xf6ead0, roughness: 1, emissive: 0x9c8a6a });
    std('cupboard', { color: 0x5d8f86, roughness: 0.7 });
    std('counter', { color: 0xe6d6bd, roughness: 0.5 });
    std('enamel', { color: 0xf5efe2, roughness: 0.3 });
    std('oven', { color: 0x32363b, roughness: 0.35 });
    std('brass', { color: 0xd9a441, roughness: 0.3, metalness: 0.6, envMapIntensity: 1.2 });
    std('skin', { color: 0xe9a883, roughness: 0.75 });
    std('blush', { color: 0xe08468, roughness: 0.75 });
    std('beard', { color: 0xa8481c, roughness: 1 });
    std('white', { color: 0xffffff, roughness: 0.25 });
    std('iris', { color: 0x3f8a6d, roughness: 0.2 });
    std('black', { color: 0x120d0a, roughness: 0.2 });
    std('nail', { color: 0xf6cdb4, roughness: 0.4 });
    std('strap', { color: 0x6b3d1f, roughness: 0.8 });
    std('ant', { color: 0x5a2415, roughness: 0.35 });
    std('gold', { color: 0xffc933, roughness: 0.25, metalness: 0.45, emissive: 0xff9a00, emissiveIntensity: 0.55 });
}
