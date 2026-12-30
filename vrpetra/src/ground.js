// Terrain, streets and sky. Streets are not separate meshes: data/ground.webp stores the distance
// to the edge of streets, paving and houses, and the shader uses it to mix the surfaces.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { evenly } from './textures.js';
import { KERB, fromBed, onBed, setts, toPoints } from './world.js';

export function buildGround(world, tex, photo, shade) {
    const { columns: n, rows, cell, h } = world;
    const pos = [], index = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i;
        pos[k * 3] = world.west + i * cell;
        pos[k * 3 + 1] = h[k];
        pos[k * 3 + 2] = -world.south - j * cell;
        if (i < n - 1 && j < rows - 1) index.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const bed = world.bed.length ? railbed(world) : null;
    if (bed) leaveOut(bed.outline, g);
    if (world.cuts.length) leaveOut(world.cuts, g);
    skirt(g, world, n, rows, h);

    const mask = new THREE.Texture(world.groundImage);
    mask.colorSpace = THREE.NoColorSpace;
    mask.generateMipmaps = false;
    mask.minFilter = THREE.LinearFilter;
    mask.needsUpdate = true;

    const kerb = new THREE.Texture(world.kerbImage);
    kerb.generateMipmaps = false;
    kerb.minFilter = THREE.LinearFilter;
    kerb.needsUpdate = true;

    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, {
            tMask: { value: mask }, tAsphalt: { value: tex.asphalt }, tPaving: { value: tex.paving }, tSoil: { value: tex.soil }, tKerb: { value: kerb }, tPhoto: { value: photo }, uEdge: { value: new THREE.Vector4(world.west, world.south, world.wide, world.deep) }, uAsphalt: { value: evenly('asphalt') }, uPaving: { value: evenly('paving') },
        });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
            varying vec3 vW;
            uniform sampler2D tMask, tAsphalt, tPaving, tSoil, tKerb, tPhoto;
            uniform vec4 uEdge;
            uniform vec3 uAsphalt, uPaving;`)
            .replace('#include <map_fragment>', `
            vec3 m = texture2D(tMask, (vec2(vW.x, -vW.z) - uEdge.xy) / uEdge.zw).rgb * 8.0 - 4.0;
            vec3 asphalt = texture2D(tAsphalt, vW.xz / 4.5).rgb * uAsphalt;
            // the streets are laid out about 17 degrees off north, and so is the paving
            vec2 q = vec2(vW.x * 0.954 - vW.z * 0.301, vW.x * 0.301 + vW.z * 0.954);
            vec3 paving = texture2D(tPaving, q / 4.0).rgb * uPaving;
            float w = clamp(fwidth(m.r) * 0.7, 0.05, 2.0);
            // everything takes its colour from the aerial photo; yards and fields get the grain of the soil texture
            vec2 at = (vec2(vW.x, -vW.z) - uEdge.xy) / uEdge.zw;
            vec3 soil = texture2D(tSoil, vW.xz / 3.7).rgb, photo = texture2D(tPhoto, at).rgb;
            // pale grey or pink ground is a paved patio or terrace: smoother than earth and grass
            float patio = smoothstep(0.24, 0.36, photo.g) * smoothstep(0.55, 0.75, photo.b / max(photo.r, 0.01)) * smoothstep(0.02, -0.03, photo.g - photo.r);
            // but only next to a house; pale fields are fields
            float house = m.b;
            for (int i = 0; i < 6; i++) {
                float t = float(i) * 1.0472;
                house = max(house, texture2D(tMask, at + vec2(cos(t), sin(t)) * 9.0 / uEdge.zw).b * 8.0 - 4.0);
            }
            patio *= smoothstep(-3.9, -1.0, house);
            patio *= smoothstep(-4.0, 4.0, distance(vW.xz, vec2(-150.0, -398.0)) - 76.0);      // bare earth around the station
            vec3 yard = photo * mix(0.2 + 2.6 * dot(soil, vec3(0.33)), dot(paving, vec3(0.33)), patio);
            asphalt *= photo;
            // the shadows of the trees that the aerial photo still has on the squares
            float bright = dot(photo, vec3(0.33)), around = dot(texture2D(tPhoto, at, 6.5).rgb, vec3(0.33));
            vec3 clear = photo * max(1.0, 0.97 * around / max(bright, 0.01));
            // the two squares have grey slabs, the churchyard pale sandstone
            vec3 slabs = vW.x > -60.0 && vW.z < 100.0 ? vec3(dot(paving, vec3(0.33))) * clear : paving * clear;
            vec3 col = yard;
            col = mix(col, asphalt, smoothstep(-w, w, m.r));
            // pavements between the houses and the surveyed kerb line
            float block = texture2D(tKerb, at).r * 8.0 - 4.0;
            float side = smoothstep(-w, w, block - 0.12) * smoothstep(-0.6, 0.0, m.r);
            float kerb = smoothstep(-w, w, block + 0.05) * smoothstep(-0.6, 0.0, m.r);
            col = mix(col, asphalt * 0.62, kerb * (1.0 - side));
            col = mix(col, paving * photo, side);
            col = mix(col, slabs, smoothstep(-w, w, m.g));
            // less light reaches the foot of the walls
            diffuseColor.rgb *= col * mix(0.7, 1.0, smoothstep(-0.2, 1.3, -m.b));`);
    };
    const mesh = new THREE.Mesh(g, shade(mat));
    mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.add(mesh, ...pavements(world, tex, shade));
    if (bed) { const own = new THREE.Mesh(bed.geometry, mesh.material); own.receiveShadow = own.castShadow = true; group.add(own); }
    return group;
}

// The bed of the old railway as a piece of ground of its own, and the four-sided places that it leaves out of the terrain
function railbed(world) {
    const R = world.bed, n = R[0].d.length, pos = [], M = [], outline = [];
    const at = (i, k) => { const [x, z] = onBed(R[i].s, R[i].d[k]); return [x, R[i].y[k], z]; };
    for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k + 1 < n; k++) {
        const [a, b, c, d] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
        pos.push(...a, ...b, ...c, ...a, ...c, ...d);
        if (!k || k === n - 2) {                                              // a skirt under its edges, where it meets the terrain
            const [p, q] = k ? [c, d] : [a, b], low = v => [v[0], v[1] - 0.6, v[2]];
            M.push(...p, ...low(p), ...low(q), ...p, ...low(q), ...q);
        }
    }
    const jump = R.map((r, i) => i).filter(i => i && Math.abs(R[i].d[0] - R[i - 1].d[0]) > 1), stops = [...new Set([0, ...jump.flatMap(i => [i - 1, i]), R.length - 1])];
    for (let i = 0; i + 1 < stops.length; i++) {
        const [a, b] = [R[stops[i]], R[stops[i + 1]]];
        outline.push([onBed(a.s, a.d[0]), onBed(b.s, b.d[0]), onBed(b.s, b.d[n - 1]), onBed(a.s, a.d[n - 1])]);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...pos, ...M], 3));
    geometry.computeVertexNormals();
    return { geometry, outline };
}

// Takes the four-sided places in `cuts` out of the terrain: a triangle that reaches into one is cut along its sides.
function leaveOut(cuts, g) {
    const pos = [...g.attributes.position.array], nor = [...g.attributes.normal.array], old = g.index.array;
    let tris = [];
    for (let i = 0; i < old.length; i += 3) tris.push([old[i], old[i + 1], old[i + 2]]);
    const point = (a, b, t) => {
        for (const l of [pos, nor]) for (let i = 0; i < 3; i++) l.push(l[a * 3 + i] + (l[b * 3 + i] - l[a * 3 + i]) * t);
        return pos.length / 3 - 1;
    };
    for (const cut of cuts) {
        const x = cut.map(p => p[0]), z = cut.map(p => p[1]), box = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)];
        const turn = Math.sign((cut[1][0] - cut[0][0]) * (cut[2][1] - cut[1][1]) - (cut[1][1] - cut[0][1]) * (cut[2][0] - cut[1][0]));
        const next = [];
        for (const t of tris) {
            const a = pos[t[0] * 3], b = pos[t[1] * 3], c = pos[t[2] * 3], d = pos[t[0] * 3 + 2], e = pos[t[1] * 3 + 2], f = pos[t[2] * 3 + 2];
            if (Math.max(a, b, c) < box[0] || Math.min(a, b, c) > box[1] || Math.max(d, e, f) < box[2] || Math.min(d, e, f) > box[3]) { next.push(t); continue; }
            let poly = t;
            for (let e = 0; e < 4 && poly.length > 2; e++) {          // what lies outside a side stays, the rest goes on to the next side
                const [p, q] = [cut[e], cut[(e + 1) % 4]], side = poly.map(i => turn * ((q[0] - p[0]) * (pos[i * 3 + 2] - p[1]) - (q[1] - p[1]) * (pos[i * 3] - p[0])));
                const out = [], inner = [];
                poly.forEach((v, i) => {
                    const j = (i + 1) % poly.length, a = side[i], b = side[j];
                    (a < 0 ? out : inner).push(v);
                    if (a < 0 !== b < 0) { const m = point(v, poly[j], a / (a - b)); out.push(m); inner.push(m); }
                });
                for (let i = 1; i + 1 < out.length; i++) next.push([out[0], out[i], out[i + 1]]);
                poly = inner;
            }
        }
        tris = next;
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(tris.flat());
}

// Cuts a polygon in two where `f` is zero: [the part below, the part above]
function halves(poly, f) {
    const low = [], high = [];
    poly.forEach((p, i) => {
        const q = poly[(i + 1) % poly.length], a = f(p), b = f(q);
        if (a <= 0) low.push(p);
        if (a >= 0) high.push(p);
        if (a * b < 0) { const t = a / (a - b), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; low.push(m); high.push(m); }
    });
    return [low.length > 2 ? low : null, high.length > 2 ? high : null];
}

// The ground outside the model has points further apart: a strip below the edge closes the gaps between the two
function skirt(g, world, n, rows, h) {
    const pos = [...g.attributes.position.array], nor = [...g.attributes.normal.array], index = [...g.index.array], rim = [];
    for (let i = 0; i < n - 1; i++) rim.push(i);
    for (let j = 0; j < rows - 1; j++) rim.push(j * n + n - 1);
    for (let i = n - 1; i > 0; i--) rim.push((rows - 1) * n + i);
    for (let j = rows - 1; j > 0; j--) rim.push(j * n);
    const first = pos.length / 3, m = rim.length;
    for (const k of rim) for (const y of [h[k], h[k] - 2.5]) { pos.push(world.west + k % n * world.cell, y, -world.south - Math.floor(k / n) * world.cell); nor.push(0, 1, 0); }
    for (let i = 0; i < m; i++) { const a = first + i * 2, b = first + (i + 1) % m * 2; index.push(a, b, a + 1, b, b + 1, a + 1, a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(index);
}

// Cuts a triangle along the edges of the terrain triangles, so that it can follow the ground exactly; on the bed of the old
// railway along the rows there.
export function drape(world, tri, draw) {
    const R = world.bed, S = R.length ? tri.map(p => fromBed(...p)) : [], n = R[0]?.d.length - 1;
    if (!S.length || S.every(p => p[0] <= R[0].s) || S.every(p => p[0] >= R[R.length - 1].s) || S.every(p => p[1] < -9.6) || S.every(p => p[1] > 9.2)) return follow(world, tri, draw);
    const out = poly => { for (let i = 1; i + 1 < poly.length; i++) follow(world, [poly[0], poly[i], poly[i + 1]].map(p => onBed(...p)), draw); };
    let [before, rest] = halves(S, p => p[0] - R[0].s);
    if (before) out(before);
    for (let i = 0; i + 1 < R.length && rest; i++) {
        const [A, B] = [R[i], R[i + 1]];
        let strip;
        [strip, rest] = halves(rest, p => p[0] - B.s);
        for (let k = 0; k <= n && strip; k++) {
            let part;
            [part, strip] = halves(strip, p => p[1] - A.d[k] - (B.d[k] - A.d[k]) * (p[0] - A.s) / (B.s - A.s));
            if (part && !k) out(part);
            else if (part) for (let j = 1; j + 1 < part.length; j++) draw(onBed(...part[0]), onBed(...part[j]), onBed(...part[j + 1]));
        }
        if (strip) out(strip);
    }
    if (rest) out(rest);
}

function follow(world, tri, draw) {
    const c = world.cell, w = world.west, h = -world.south;
    let parts = [tri];
    for (const f of [p => (p[0] - w) / c, p => (h - p[1]) / c, p => (p[0] - w) / c + (h - p[1]) / c]) {
        const next = [];
        for (let poly of parts) {
            const v = poly.map(f), last = Math.ceil(Math.max(...v) - 1e-6);
            for (let k = Math.floor(Math.min(...v) + 1e-6) + 1; k < last; k++) {
                const low = [], high = [];
                poly.forEach((p, i) => {
                    const q = poly[(i + 1) % poly.length], a = f(p) - k, b = f(q) - k;
                    if (a <= 0) low.push(p);
                    if (a >= 0) high.push(p);
                    if (a * b < 0) {
                        const t = a / (a - b), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
                        low.push(m); high.push(m);
                    }
                });
                if (low.length > 2) next.push(low);
                poly = high;
                if (poly.length < 3) break;
            }
            if (poly.length > 2) next.push(poly);
        }
        parts = next;
    }
    for (const p of parts) for (let i = 1; i + 1 < p.length; i++) draw(p[0], p[i], p[i + 1]);
}

const median = list => [0, 1, 2].map(i => list.map(c => c[i]).sort((a, b) => a - b)[list.length >> 1] || 1);

// Pavements stand a step above the roadway, edged with kerb stones.
function pavements(world, tex, shade) {
    const blocks = new Map(), S = 160;
    const at = (x, z) => {
        const k = Math.floor(x / S) + ',' + Math.floor(z / S);
        if (!blocks.has(k)) blocks.set(k, [new Mesher(), new Mesher()]);
        return blocks.get(k);
    };
    // paving in the colour seen from the air, where the pavement is wide enough
    const usual = median(world.data.paving.filter(Boolean).map(c => rgb('#' + c)));
    const even = evenly('paving').toArray();
    const tint = c => (c ? rgb('#' + c) : usual).map((v, i) => v * even[i]);
    const stone = [0.62, 0.6, 0.56];
    const uv = p => [(p[0] * 0.954 - p[1] * 0.301) / 4, (p[0] * 0.301 + p[1] * 0.954) / 4];
    const up = (p, h = KERB) => [p[0], world.height(p[0], p[1]) + h, p[1]];
    world.data.pavement.forEach((rings, n) => {
        const color = tint(world.data.paving[n]);
        const R = rings.map(r => toPoints(r).map(p => new THREE.Vector2(p[0], p[1])));
        const all = R.flat().map(p => [p.x, p.y]);
        for (const t of THREE.ShapeUtils.triangulateShape(R[0], R.slice(1))) {
            const [a, b, c] = t.map(i => all[i]);
            const flip = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
            const [M] = at(a[0], a[1]);
            drape(world, flip ? [a, c, b] : [a, b, c], (p, q, r) => {
                if (!setts((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3)) M.tri(up(p), up(q), up(r), uv(p), uv(q), uv(r), color);
            });
        }
    });
    for (const line of world.data.kerbs) {
        const p = toPoints(line);
        for (let i = 0; i + 1 < p.length; i++) {
            const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), n = Math.ceil(l / 2.5);
            if (l < 0.02) continue;
            const nx = -(p[i + 1][1] - p[i][1]) / l, nz = (p[i + 1][0] - p[i][0]) / l;      // towards the roadway
            for (let k = 0; k < n; k++) {
                const P = t => [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t];
                if (setts(...P((k + 0.5) / n))) continue;
                const a = P(k / n), b = P((k + 1) / n), [, K] = at(a[0], a[1]);
                const out = (q, h, o) => [q[0] + nx * o, world.height(q[0], q[1]) + h, q[1] + nz * o];
                const w = l / n, u = (q, d) => [q === a ? 0 : w / 3, d];
                K.quad(out(a, -0.15, 0.02), out(b, -0.15, 0.02), out(b, KERB + 0.006, 0.02), out(a, KERB + 0.006, 0.02), u(a, 0), u(b, 0), u(b, 0.09), u(a, 0.09), stone);
                K.quad(out(a, KERB + 0.006, 0.02), out(b, KERB + 0.006, 0.02), out(b, KERB + 0.006, -0.14), out(a, KERB + 0.006, -0.14), u(a, 0), u(b, 0), u(b, 0.05), u(a, 0.05), stone);
            }
        }
    }
    const [top, edge] = [tex.paving, tex.plaster].map(map => shade(new THREE.MeshLambertMaterial({ map, vertexColors: true })));
    return [...blocks.values()].flatMap(([M, K]) => [[M, top], [K, edge]]).filter(([m]) => !m.empty).map(([m, mat]) => m.mesh(mat, false));
}

export const HOURS = [
    { name: 'Morning', sun: [70, 34], light: '#fff0d8', power: 3.5, sky: '#4f8fd0', haze: '#dfe6e2', fill: 2.0 },
    { name: 'Midday', sun: [165, 62], light: '#fff6e2', power: 3.6, sky: '#3f86d2', haze: '#d5e4ee', fill: 2.0 },
    { name: 'Late afternoon', sun: [262, 24], light: '#ffc987', power: 3.6, sky: '#5b8fc4', haze: '#f0d9b4', fill: 1.8 },
];

const MIDDLE = new THREE.Vector3(-25, 0, -20);       // middle of the detailed part
const NEAR = 65, STEP = 22;          // metres around the viewer with sharp shadows, and how far one walks before they are drawn again

export class Sky {
    constructor(scene, renderer, phone) {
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
        this.hemi = new THREE.HemisphereLight(0xffffff, 0xb8aa95, 1);
        // one lamp for the sharp shadows around the viewer and one for those of the whole village, see light.js
        const lamp = (reach, size, bias, normal) => {
            const l = new THREE.DirectionalLight(0xffffff, 1), s = l.shadow;
            l.castShadow = true;
            s.mapSize.set(size, size);
            Object.assign(s.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 50, far: 1500 });
            s.bias = bias;
            s.normalBias = normal;
            s.autoUpdate = false;
            scene.add(l, l.target);
            return l;
        };
        this.sun = lamp(NEAR, phone ? 3072 : 4096, -0.0001, 0.05);
        this.wide = lamp(300, phone ? 2048 : 4096, -0.0006, 0.25);
        this.wide.color.set(0);
        this.wide.target.position.copy(MIDDLE);
        this.at = new THREE.Vector3(1e6, 0, 0);
        scene.add(this.hemi);
        scene.fog = new THREE.FogExp2(0xffffff, 1 / 24000)          // the mountains 30 km away are pale, the next village is not;
        this.set(1);
    }

    set(i) {
        this.index = (i + HOURS.length) % HOURS.length;
        const h = HOURS[this.index];
        const az = h.sun[0] * Math.PI / 180, el = h.sun[1] * Math.PI / 180;
        const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
        this.wide.position.copy(this.wide.target.position).addScaledVector(dir, 800);
        this.dir = dir;
        this.at.x = 1e6;
        this.sun.color.set(h.light);
        this.sun.intensity = h.power;
        this.hemi.color.set(h.haze);
        this.hemi.intensity = h.fill;
        this.uniforms.top.value.set(h.sky);
        this.uniforms.haze.value.set(h.haze);
        this.uniforms.sun.value.copy(dir);
        this.uniforms.glow.value.set(h.light);
        this.scene.fog.color.set(h.haze);
        this.redraw();
        return h.name;
    }

    // Draws the shadows again: something changed. wide: also those of the whole village
    redraw(wide = true) {
        this.sun.shadow.needsUpdate = this.renderer.shadowMap.needsUpdate = true;
        if (wide) this.wide.shadow.needsUpdate = true;
    }

    follow(p) {
        this.dome.position.copy(p);
        if (Math.hypot(p.x - this.at.x, p.z - this.at.z) < STEP) return;
        const away = Math.hypot(p.x, p.z) > 1200;
        this.at.set(p.x, away ? p.y : Math.min(p.y, 40), p.z);
        if (away !== this.away) {                       // the wide shadows go along to Bonany
            this.away = away;
            this.wide.target.position.copy(away ? p : MIDDLE);
            this.wide.position.copy(this.wide.target.position).addScaledVector(this.dir, 800);
            this.wide.shadow.needsUpdate = true;
        }
        this.sun.target.position.copy(this.at);
        this.sun.position.copy(this.at).addScaledVector(this.dir, 800);
        this.sun.shadow.needsUpdate = this.renderer.shadowMap.needsUpdate = true;
    }
}

// Plan of the village, used for the small map.
// `view`: { cx, cz, half } for a part of it
export function drawMap(world, size, { cx, cz, half } = world.plan) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const k = size / (2 * half);
    const X = x => (x - cx + half) * k, Y = z => (z - cz + half) * k;
    const path = p => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)))); };
    g.fillStyle = '#dde4d1';
    g.fillRect(0, 0, size, size);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#ffffff';
    for (const s of world.streets) {
        path(s.pts);
        g.lineWidth = (/track|path|foot/.test(s.kind) ? 3 : 8) * k;
        g.stroke();
    }
    g.fillStyle = '#f2e8d3';
    for (const p of [...world.data.plazas, world.data.churchyard]) { path(toPoints(p)); g.fill(); }
    for (const b of world.data.buildings) {
        g.fillStyle = b.k ? '#a5502f' : b.c ? '#d9b893' : '#cfc3b2';
        for (const v of b.v) if (Math.abs(v.pts[0][0] - cx) < half + 60 && Math.abs(v.pts[0][1] - cz) < half + 60) { path(v.pts); g.fill(); }
    }
    return c;
}
