// The hill of Bonany, a place of its own 3 km from the village, from data/bonany.json: the ground around the hermitage in
// steps of 2 m, the hill in steps of 25 m, and the edge of what one can walk on. Visitors jump there; the way is left out.
import * as THREE from 'three';
import { marked } from './files.js';
import { rng } from './world.js';

export class Site {
    constructor(data) {
        Object.assign(this, { name: 'Ermita de Bonany', near: data.near, wide: data.wide, trees: data.trees });
        this.x = data.mid[0];
        this.z = -data.mid[1];
        this.fine = { half: data.near, cell: data.cell, n: 2 * data.near / data.cell + 1, h: Float32Array.from(data.height, v => v / 100) };
        this.rough = { half: data.wide, cell: data.step, n: 2 * data.wide / data.step + 1, h: Float32Array.from(data.far, v => v / 10) };
        this.walk = data.walk.map(r => Array.from({ length: r.length / 2 }, (_, i) => [this.x + r[2 * i] / 100, this.z - r[2 * i + 1] / 100]));
    }

    covers(x, z) { return Math.max(Math.abs(x - this.x), Math.abs(z - this.z)) <= this.near; }

    // Height of a grid of points over the middle of the place; the same triangles as its mesh
    read({ half, cell, n, h }, x, z) {
        const fx = Math.min(Math.max((x - this.x + half) / cell, 0), n - 1.001), fy = Math.min(Math.max((half + this.z - z) / cell, 0), n - 1.001);
        const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
        const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
        return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
    }

    height(x, z) { return this.read(this.fine, x, z); }

    // The land around the village runs under the hill and meets it at its edge. land: height by metres east and north
    join(land) {
        const { half, cell, n, h } = this.rough;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
            const x = i * cell - half, y = j * cell - half, away = Math.max(Math.abs(x), Math.abs(y)) / half, k = j * n + i;
            if (away < 0.7) continue;
            const t = THREE.MathUtils.smoothstep(away, 0.7, 0.97), low = land(this.x + x, y - this.z) + 0.3;
            h[k] = Math.max(low, h[k] + (low - h[k]) * t);
        }
    }

    // How far the rings of the land have to go down at this point so that they stay below the hill
    sink(x, y) { return Math.max(Math.abs(x - this.x), Math.abs(y + this.z)) < this.wide * 0.8 ? 60 : 0; }

    over(x, y) {
        const z = -y, away = Math.max(Math.abs(x - this.x), Math.abs(z - this.z));
        return away > this.wide ? null : away <= this.near ? this.height(x, z) : this.read(this.rough, x, z);
    }

    net(grid, hole) {
        const { half, cell, n, h } = grid, pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), index = [];
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
            const k = j * n + i, x = i * cell - half, y = j * cell - half;
            pos.set([this.x + x, h[k], this.z - y], k * 3);
            uv.set([i / (n - 1), j / (n - 1)], k * 2);
            const inside = Math.max(Math.abs(x + cell / 2), Math.abs(y + cell / 2)) < hole;
            if (i < n - 1 && j < n - 1 && !inside) index.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.setIndex(index);
        g.computeVertexNormals();
        return g;
    }

    // The hill as two meshes: the wide one with the aerial photo, the near one with paving, asphalt and earth
    async meshes(tex, base) {
        const load = async (name, colour = true) => {
            const t = await new THREE.TextureLoader().loadAsync(marked(base + name));
            if (colour) t.colorSpace = THREE.SRGBColorSpace;
            t.anisotropy = 4;
            return t;
        };
        const [near, wide, mask] = await Promise.all([load('bonany.jpg'), load('bonany_wide.jpg'), load('bonany_paving.webp', false)]);
        const far = new THREE.Mesh(this.net(this.rough, this.near), new THREE.MeshLambertMaterial({ map: wide }));
        const mat = new THREE.MeshLambertMaterial({ map: near });
        mat.onBeforeCompile = s => {
            Object.assign(s.uniforms, { tMask: { value: mask }, tSlabs: { value: slabs() }, tAsphalt: { value: tex.asphalt }, tSoil: { value: tex.soil } });
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position.xz;');
            s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform sampler2D tMask, tSlabs, tAsphalt, tSoil;')
                .replace('#include <map_fragment>', `
                vec3 m = texture2D(tMask, vMapUv).rgb * 8.0 - 4.0, photo = texture2D(map, vMapUv).rgb;
                float w = clamp(fwidth(m.r) * 0.7, 0.05, 2.0);
                vec3 soil = texture2D(tSoil, vW / 3.7).rgb, tar = texture2D(tAsphalt, vW / 4.5).rgb;
                float grain = 0.2 + 2.6 * dot(soil, vec3(0.33)), dust = 0.25 + 3.0 * dot(tar, vec3(0.33));
                float k = mix(grain, dust, max(smoothstep(-w, w, m.b), smoothstep(-w, w, m.g)));
                vec3 col = photo * mix(vec3(k), texture2D(tSlabs, vW / 4.0).rgb * 1.55, smoothstep(-w, w, m.r));
                diffuseColor.rgb *= col;`);
        };
        const close = new THREE.Mesh(this.net(this.fine, 0), mat);
        far.receiveShadow = close.receiveShadow = true;
        this.photo = near.image;
        return [far, close];
    }

    inside(x, z) {
        let odd = false;
        for (const r of this.walk) r.forEach(([a, b], i) => { const [c, d] = r[(i + 1) % r.length]; if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) odd = !odd; });
        return odd;
    }

    // The nearest place outdoors where one can stand
    spot(x, z) {
        const free = (p, q) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => this.inside(p + a, q + b));
        for (let r = 0; r < 2 * this.near; r++) for (let i = 0, n = Math.max(1, r * 4); i < n; i++) {
            const a = i / n * 2 * Math.PI, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r;
            if (free(p, q)) return [p, q];
        }
        return [x, z];
    }

    // Plan for the small map
    plan(g, X, Y, S) {
        if (this.photo) g.drawImage(this.photo, X(this.x - this.near), Y(this.z - this.near), 2 * this.near * S, 2 * this.near * S);
    }
}

// Rough paving of flat stones of all shapes set in mortar: 4 by 4 metres that repeat
function slabs() {
    const n = 512, N = 11, c = document.createElement('canvas'), r = rng('slabs'), pts = [];
    c.width = c.height = n;
    const g = c.getContext('2d'), img = g.createImageData(n, n), s = n / N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([(i + 0.1 + r() * 0.8) * s, (j + 0.1 + r() * 0.8) * s, 0.8 + r() * 0.26, r() * 0.06]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const ci = Math.floor(x / s), cj = Math.floor(y / s);
        let a = 1e9, b = 1e9, best = pts[0];
        for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
            const p = pts[((cj + dj + N) % N) * N + (ci + di + N) % N], ox = Math.floor((ci + di) / N) * n, oy = Math.floor((cj + dj) / N) * n;
            const d = Math.hypot(x - p[0] - ox, y - p[1] - oy);
            if (d < a) { b = a; a = d; best = p; } else if (d < b) b = d;
        }
        const joint = Math.min(1, Math.max(0, (b - a - 1.5) / 4)), k = (best[2] * joint + 0.52 * (1 - joint)) * (0.93 + r() * 0.14) * 200;
        img.data.set([k * 0.97, k * (0.96 - best[3]), k * (0.92 - best[3] * 1.6), 255], (y * n + x) * 4);
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}
