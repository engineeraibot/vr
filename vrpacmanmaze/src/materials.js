// Procedural textures and the underwater material (moving caustic light, swaying plants).
import * as THREE from 'three';
import { makeRng } from './maze.js';

export const TEX = {};
export const uTime = { value: 0 };
const uCaustic = { value: null };
const uCausticAmt = { value: 0.7 };

export function setCaustics(v) { uCausticAmt.value = v; }

function canvas(w, h = w) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
}

function tex(c, srgb = false) {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
}

// Fill a tiling grayscale texture from fn(u, v) -> 0..1.
function fieldTex(n, fn) {
    const c = canvas(n);
    const g = c.getContext('2d');
    const img = g.createImageData(n, n);
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
            const v = Math.max(0, Math.min(255, fn(x / n, y / n) * 255));
            const i = (y * n + x) * 4;
            img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
            img.data[i + 3] = 255;
        }
    }
    g.putImageData(img, 0, 0);
    return tex(c);
}

// Tiling cell noise: distances to the nearest and second nearest points.
function cells(count, seed) {
    const rng = makeRng(seed);
    const pts = Array.from({ length: count }, () => [rng(), rng()]);
    return (u, v) => {
        let a = 9, b = 9;
        for (const [px, py] of pts) {
            let dx = Math.abs(u - px), dy = Math.abs(v - py);
            if (dx > 0.5) dx = 1 - dx;
            if (dy > 0.5) dy = 1 - dy;
            const d = dx * dx + dy * dy;
            if (d < a) { b = a; a = d; } else if (d < b) b = d;
        }
        return [Math.sqrt(a), Math.sqrt(b)];
    };
}

// Tiling value noise with a few octaves.
function valueNoise(seed, base = 4, octaves = 4) {
    const rng = makeRng(seed);
    const grids = [];
    for (let o = 0; o < octaves; o++) {
        const n = base << o;
        grids.push({ n, v: Float32Array.from({ length: n * n }, rng) });
    }
    const s = t => t * t * (3 - 2 * t);
    return (u, v) => {
        let sum = 0, amp = 0.5;
        for (const { n, v: g } of grids) {
            const x = u * n, y = v * n;
            const x0 = Math.floor(x), y0 = Math.floor(y);
            const fx = s(x - x0), fy = s(y - y0);
            const at = (i, j) => g[((j % n + n) % n) * n + ((i % n + n) % n)];
            sum += amp * ((at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy)
                + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy);
            amp *= 0.5;
        }
        return sum;
    };
}

export function initTextures() {
    const web = cells(26, 5);
    TEX.caustic = fieldTex(256, (u, v) => { const [a, b] = web(u, v); return Math.pow(Math.max(0, 1 - (b - a) * 11), 2.2); });
    uCaustic.value = TEX.caustic;

    const n1 = valueNoise(11, 4, 5), pits = cells(60, 8);
    TEX.rock = fieldTex(256, (u, v) => 0.62 + n1(u, v) * 0.5 - Math.max(0, 0.035 - pits(u, v)[0]) * 9);
    const n2 = valueNoise(21, 4, 4);
    TEX.sand = fieldTex(256, (u, v) => 0.8 + 0.09 * Math.sin((v * 9 + n2(u, v) * 1.6) * Math.PI * 2) + (n1(u, v) - 0.5) * 0.18);
    const facets = cells(18, 31);
    TEX.ice = fieldTex(256, (u, v) => { const [a, b] = facets(u, v); return 0.78 + a * 0.9 + (b - a < 0.012 ? 0.25 : 0); });
    TEX.brick = fieldTex(256, (u, v) => {
        const row = Math.floor(v * 4), x = (u * 2 + (row % 2) * 0.5) % 1, y = (v * 4) % 1;
        const edge = Math.min(x * 2, (1 - x) * 2, y, 1 - y);
        return (edge < 0.05 ? 0.5 : 0.78 + 0.05 * ((row * 7 + Math.floor(u * 2 + (row % 2) * 0.5) * 3) % 4)) + (n1(u, v) - 0.5) * 0.3;
    });

    const c = canvas(64), g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    TEX.glow = tex(c, true);

    const b = canvas(64), h = b.getContext('2d');
    h.strokeStyle = 'rgba(255,255,255,0.9)';
    h.lineWidth = 4;
    h.beginPath(); h.arc(32, 32, 26, 0, 7); h.stroke();
    h.fillStyle = 'rgba(255,255,255,0.15)'; h.fill();
    h.fillStyle = '#fff';
    h.beginPath(); h.arc(23, 22, 5, 0, 7); h.fill();
    TEX.bubble = tex(b, true);
}

// A Lambert material that also gets the net of light that ripples under water.
//   detail: grayscale texture projected from the world position (no UVs needed)
//   sway:   how far the top of a plant moves, in metres
export function seaMaterial({ detail = null, detailScale = 0.4, sway = 0, ...params } = {}) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...params });
    m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { uTime, uCaustic, uCausticAmt, uDetail: { value: detail } });
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vSea;\nvarying float vUpness;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                ${sway ? `{
                    float phase = 0.0;
                    #ifdef USE_INSTANCING
                        phase = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.9;
                    #endif
                    float k = position.y * position.y * ${sway.toFixed(3)};
                    transformed.x += sin(uTime * 1.1 + phase + position.y * 1.4) * k;
                    transformed.z += cos(uTime * 0.8 + phase * 1.3 + position.y) * k * 0.7;
                }` : ''}`)
            .replace('#include <project_vertex>', `#include <project_vertex>
                vec4 seaPos = vec4(transformed, 1.0);
                vec3 seaN = objectNormal;
                #ifdef USE_INSTANCING
                    seaPos = instanceMatrix * seaPos;
                    seaN = mat3(instanceMatrix) * seaN;
                #endif
                vSea = (modelMatrix * seaPos).xyz;
                vUpness = normalize(mat3(modelMatrix) * seaN).y;`);
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', `#include <common>
                uniform float uTime;
                uniform sampler2D uCaustic;
                uniform sampler2D uDetail;
                uniform float uCausticAmt;
                varying vec3 vSea;
                varying float vUpness;`)
            .replace('#include <color_fragment>', `#include <color_fragment>
                ${detail ? `float dTop = texture2D(uDetail, vSea.xz * ${detailScale.toFixed(3)}).g;
                float dSide = texture2D(uDetail, vec2(vSea.x + vSea.z, vSea.y) * ${detailScale.toFixed(3)}).g;
                diffuseColor.rgb *= mix(dSide, dTop, smoothstep(0.55, 0.8, abs(vUpness))) * 1.15;` : ''}`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                vec2 cp = vSea.xz * 0.23 + vSea.y * 0.09;
                float ca = min(texture2D(uCaustic, cp + vec2(uTime * 0.017, uTime * 0.011)).g,
                               texture2D(uCaustic, cp * 1.13 - vec2(uTime * 0.013, uTime * 0.019)).g);
                totalEmissiveRadiance += diffuseColor.rgb * ca * uCausticAmt * (0.45 + 0.75 * max(vUpness, 0.0)) * 1.5;`);
    };
    m.customProgramCacheKey = () => `sea|${!!detail}|${detailScale}|${sway}`;
    return m;
}
