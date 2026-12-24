// Terrain, streets and sky. Streets are not separate meshes: data/ground.png stores the distance
// to the edge of streets, paving and houses, and the shader uses it to mix the surfaces.
import * as THREE from 'three';
import { toPoints } from './world.js';

export function buildGround(world, tex) {
    const { n, cell, half, h } = world;
    const pos = new Float32Array(n * n * 3), index = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i;
        pos[k * 3] = -half + i * cell;
        pos[k * 3 + 1] = h[k];
        pos[k * 3 + 2] = half - j * cell;
        if (i < n - 1 && j < n - 1) index.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();

    const mask = new THREE.Texture(world.groundImage);
    mask.colorSpace = THREE.NoColorSpace;
    mask.generateMipmaps = false;
    mask.minFilter = THREE.LinearFilter;
    mask.needsUpdate = true;

    const kerb = new THREE.Texture(world.kerbImage);
    kerb.generateMipmaps = false;
    kerb.minFilter = THREE.LinearFilter;
    kerb.needsUpdate = true;
    const photo = new THREE.Texture(world.fieldImage);
    photo.colorSpace = THREE.SRGBColorSpace;
    photo.anisotropy = 4;
    photo.needsUpdate = true;

    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, {
            tMask: { value: mask }, tAsphalt: { value: tex.asphalt }, tPaving: { value: tex.paving }, tSoil: { value: tex.soil }, tKerb: { value: kerb }, tPhoto: { value: photo }, uHalf: { value: half },
        });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
            varying vec3 vW;
            uniform sampler2D tMask, tAsphalt, tPaving, tSoil, tKerb, tPhoto;
            uniform float uHalf;`)
            .replace('#include <map_fragment>', `
            vec3 m = texture2D(tMask, vec2(vW.x + uHalf, uHalf - vW.z) / (2.0 * uHalf)).rgb * 8.0 - 4.0;
            vec3 asphalt = texture2D(tAsphalt, vW.xz / 4.5).rgb;
            // the streets are laid out about 17 degrees off north, and so is the paving
            vec2 q = vec2(vW.x * 0.954 - vW.z * 0.301, vW.x * 0.301 + vW.z * 0.954);
            vec3 paving = texture2D(tPaving, q / 4.0).rgb;
            // the two squares have dark grey slabs, the churchyard pale sandstone
            vec3 slabs = vW.x > -60.0 && vW.z < 100.0 ? vec3(dot(paving, vec3(0.3, 0.5, 0.2))) * vec3(0.70, 0.69, 0.67) : paving;
            float w = clamp(fwidth(m.r) * 0.7, 0.05, 2.0);
            // yards and fields take their colour from the aerial photo and their grain from the soil texture
            vec2 at = vec2(vW.x + uHalf, uHalf - vW.z) / (2.0 * uHalf);
            vec3 yard = texture2D(tPhoto, at).rgb * (0.45 + 1.9 * dot(texture2D(tSoil, vW.xz / 5.0).rgb, vec3(0.33)));
            vec3 col = yard;
            col = mix(col, asphalt, smoothstep(-w, w, m.r));
            // pavements between the houses and the surveyed kerb line
            float block = texture2D(tKerb, at).r * 8.0 - 4.0;
            float side = smoothstep(-w, w, block - 0.12) * smoothstep(-0.6, 0.0, m.r);
            float kerb = smoothstep(-w, w, block + 0.05) * smoothstep(-0.6, 0.0, m.r);
            col = mix(col, asphalt * 0.62, kerb * (1.0 - side));
            col = mix(col, paving * 0.94, side);
            col = mix(col, slabs, smoothstep(-w, w, m.g));
            diffuseColor.rgb *= col;`);
    };
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.add(mesh, distance(world));
    return group;
}

// Countryside beyond the mapped square: a skirt rising to low hills.
function distance(world) {
    const { n, half } = world;
    const pos = [], col = [], index = [];
    const border = [];
    const step = 4;
    for (let i = 0; i < n - 1; i += step) border.push([i, 0]);
    for (let j = 0; j < n - 1; j += step) border.push([n - 1, j]);
    for (let i = n - 1; i > 0; i -= step) border.push([i, n - 1]);
    for (let j = n - 1; j > 0; j -= step) border.push([0, j]);
    const rings = [1, 1.35, 2, 3.2, 5, 7];
    const a = new THREE.Color('#8f8a52'), b = new THREE.Color('#6f7f49'), c = new THREE.Color();
    for (let r = 0; r < rings.length; r++) {
        for (const [i, j] of border) {
            const x = -half + i * world.cell, z = half - j * world.cell;
            const h = world.h[j * n + i];
            const t = Math.atan2(z, x);
            // Puig de Bonany stands to the south-west
            const bonany = Math.exp(-(((t - 2.45) / 0.33) ** 2)) * 170;
            const hills = Math.max(0, 14 * Math.sin(t * 3 + 1) + 10 * Math.sin(t * 7 + 2) + 8) + bonany;
            const f = Math.max(0, (rings[r] - 1.35) / 5.65);
            pos.push(x * rings[r], h * Math.max(0, 1 - (rings[r] - 1) / 1.5) - (r ? 1 : 0.3) + hills * Math.pow(f, 1.4), z * rings[r]);
            c.lerpColors(a, b, 0.5 + 0.5 * Math.sin(t * 23 + r * 2.1));
            col.push(c.r, c.g, c.b);
        }
    }
    const m = border.length;
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < m; i++) {
        const p = r * m + i, q = r * m + (i + 1) % m;
        index.push(p, p + m, q, q, p + m, q + m);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

export const HOURS = [
    { name: 'Morning', sun: [70, 34], light: '#ffe6bd', power: 2.7, sky: '#4f8fd0', haze: '#dfe6e2', fill: 1.7 },
    { name: 'Midday', sun: [165, 62], light: '#fff6e2', power: 3.0, sky: '#3f86d2', haze: '#d5e4ee', fill: 1.7 },
    { name: 'Late afternoon', sun: [262, 24], light: '#ffc987', power: 2.9, sky: '#5b8fc4', haze: '#f0d9b4', fill: 1.55 },
];

export class Sky {
    constructor(scene, renderer) {
        this.scene = scene;
        this.renderer = renderer;
        this.uniforms = { top: { value: new THREE.Color() }, haze: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, glow: { value: new THREE.Color() } };
        this.dome = new THREE.Mesh(new THREE.SphereGeometry(5200, 32, 16), new THREE.ShaderMaterial({
            uniforms: this.uniforms,
            side: THREE.BackSide,
            depthWrite: false,
            vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `
                varying vec3 d; uniform vec3 top, haze, sun, glow;
                void main() {
                    vec3 v = normalize(d);
                    vec3 c = mix(haze, top, pow(clamp(v.y * 1.25, 0.0, 1.0), 0.55));
                    float s = max(dot(v, sun), 0.0);
                    c += glow * (smoothstep(0.99955, 0.9998, s) * 3.0 + pow(s, 220.0) * 0.35 + pow(s, 10.0) * 0.14);
                    gl_FragColor = vec4(c, 1.0);
                    #include <colorspace_fragment>
                }`,
        }));
        this.dome.renderOrder = -1;
        this.dome.frustumCulled = false;
        scene.add(this.dome);
        this.hemi = new THREE.HemisphereLight(0xffffff, 0xb39a72, 1);
        this.sun = new THREE.DirectionalLight(0xffffff, 1);
        this.sun.castShadow = true;
        const s = this.sun.shadow;
        s.mapSize.set(4096, 4096);
        const reach = 300;
        Object.assign(s.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 50, far: 1500 });
        s.bias = -0.0006;
        s.normalBias = 0.25;
        scene.add(this.hemi, this.sun, this.sun.target);
        scene.fog = new THREE.Fog(0xffffff, 250, 4200);
        this.set(0);
    }

    set(i) {
        this.index = (i + HOURS.length) % HOURS.length;
        const h = HOURS[this.index];
        const az = h.sun[0] * Math.PI / 180, el = h.sun[1] * Math.PI / 180;
        const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
        const c = new THREE.Vector3(-25, 0, -20);       // middle of the detailed part
        this.sun.target.position.copy(c);
        this.sun.position.copy(c).addScaledVector(dir, 800);
        this.sun.color.set(h.light);
        this.sun.intensity = h.power;
        this.hemi.color.set(h.haze);
        this.hemi.intensity = h.fill;
        this.uniforms.top.value.set(h.sky);
        this.uniforms.haze.value.set(h.haze);
        this.uniforms.sun.value.copy(dir);
        this.uniforms.glow.value.set(h.light);
        this.scene.fog.color.set(h.haze);
        this.renderer.shadowMap.needsUpdate = true;
        return h.name;
    }

    follow(p) { this.dome.position.copy(p); }
}

// Plan of the village, used for the small map.
export function drawMap(world, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const k = size / (2 * world.half);
    const X = x => (x + world.half) * k, Y = z => (z + world.half) * k;
    const path = p => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)))); };
    g.fillStyle = '#c9cfa0';
    g.fillRect(0, 0, size, size);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#fffaf0';
    for (const s of world.streets) {
        path(s.pts);
        g.lineWidth = (/track|path|foot/.test(s.kind) ? 3 : 8) * k;
        g.stroke();
    }
    g.fillStyle = '#f3e3bd';
    for (const p of [...world.data.plazas, world.data.churchyard]) { path(toPoints(p)); g.fill(); }
    for (const b of world.data.buildings) {
        g.fillStyle = b.k ? '#a5502f' : b.c ? '#cf9a66' : '#c3a688';
        for (const v of b.v) { path(v.pts); g.fill(); }
    }
    return c;
}
