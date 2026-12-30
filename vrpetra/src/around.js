// The land around the village, from data/around.json: the real terrain up to the mountains on the horizon, and the trees,
// dry-stone walls and houses of the fields nearby. Nobody can walk there, so it is simpler than the village.
// It is cut in eight sectors, because only two or three of them are in view. light: fewer trees, for phones.
// It loads after the village and does not hold it up.
import * as THREE from 'three';
import { json, marked } from './files.js';
import { Mesher, rgb } from './build.js';
import { evenly, fromAbove } from './textures.js';

// `hill`: kept when the hermitage of Bonany is there, whose wood is drawn here.
export async function buildAround(world, tex, base, light, hill) {
    const texture = async name => {
        const t = await new THREE.TextureLoader().loadAsync(marked(base + name));
        t.anisotropy = 4;
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    };
    const [data, near, hills] = await Promise.all([json(base + 'around.json'), texture('around.jpg'), texture('hills.jpg'), hill]);
    hills.generateMipmaps = false;                   // two photos side by side
    hills.minFilter = THREE.LinearFilter;
    const lam = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
    const land = terrain(world, data), { site } = world;
    site.join(land.height);
    const height = (x, y) => site.over(x, y) ?? land.height(x, y);
    const group = new THREE.Group();
    group.name = 'around';
    group.add(...land.meshes(near, hills, data), ...trees(data.trees, height, light && 12000), ...walls(data, height, lam({ map: tex.rubble, color: evenly('rubble') })));
    const wood = new THREE.Group();                  // drawn only from up there
    wood.name = 'wood';
    wood.add(...trees(site.wood, height));
    group.add(...await site.meshes(tex, base), wood);
    group.add(...houses(data, height, lam({ map: tex.plaster, color: evenly('plaster') }), fromAbove(lam({}), near, { west: -data.near, south: -data.near, wide: 2 * data.near, deep: 2 * data.near })));
    group.traverse(o => { o.matrixAutoUpdate = false; });
    return group;
}

const SECTORS = 8;
const sector = (x, y) => Math.floor((Math.atan2(y, x) / Math.PI + 1) * SECTORS / 2) % SECTORS;
const each = make => Array.from({ length: SECTORS }, make);

// Rings of points around the village, each a scaled copy of its edge.
function terrain(world, { step, scales, height }) {
    const { west: W, south: S, east: E, north: N, wide, deep } = world, m = 2 * (wide + deep) / step;
    const edge = i => {                              // point i of the first ring: x and y (north)
        const s = i * step;
        return s < wide ? [W + s, S] : s < wide + deep ? [E, S + s - wide] : s < 2 * wide + deep ? [E - (s - wide - deep), N] : [W, N - (s - 2 * wide - deep)];
    };
    return {
        height(x, y) {
            const s = Math.max(1, x / E, x / W, y / N, y / S), u = x / s, v = y / s;
            const f = (v <= S + 1e-6 ? u - W : u >= E - 1e-6 ? wide + v - S : v >= N - 1e-6 ? wide + deep + E - u : 2 * wide + deep + N - v) / step;
            let k = 0;
            while (k < scales.length - 2 && scales[k + 1] < s) k++;
            const i = Math.floor(f), a = f - i, b = Math.min(1, (s - scales[k]) / (scales[k + 1] - scales[k]));
            const h = (ring, j) => height[ring * m + j % m] / 10;
            return (h(k, i) * (1 - a) + h(k, i + 1) * a) * (1 - b) + (h(k + 1, i) * (1 - a) + h(k + 1, i + 1) * a) * b;
        },
        meshes(near, hills, { near: R, mid, far }) {
            const pos = new Float32Array((scales.length + 1) * m * 3), part = each(() => []);
            scales.forEach((s, r) => {
                for (let i = 0; i < m; i++) {
                    const k = r * m + i, [x, y] = edge(i), q = r * m + (i + 1) % m;
                    pos.set([x * s, height[k] / 10 - (r ? world.site.sink(x * s, y * s) : 0.1), -y * s], k * 3);
                    const index = part[Math.floor(i / m * SECTORS)];
                    if (r + 1 < scales.length) index.push(k, k + m, q, q, k + m, q + m);
                }
            });
            // a strip below the first ring, whose points are further apart than those of the ground of the village
            const low = scales.length * m;
            for (let i = 0; i < m; i++) {
                const j = (i + 1) % m;
                pos.set([pos[i * 3], pos[i * 3 + 1] - 2.5, pos[i * 3 + 2]], (low + i) * 3);
                part[Math.floor(i / m * SECTORS)].push(i, j, low + i, j, low + j, low + i, i, low + i, j, j, low + i, low + j);
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            g.setIndex(part.flat());
            g.computeVertexNormals();
            // up at the first ring, where it meets the ground of the village
            for (let i = 0; i < m; i++) for (const k of [i, low + i]) g.attributes.normal.setXYZ(k, 0, 1, 0);
            const mat = new THREE.MeshLambertMaterial();
            mat.onBeforeCompile = s => {
                Object.assign(s.uniforms, { tNear: { value: near }, tHills: { value: hills }, uReach: { value: new THREE.Vector3(R, mid, far) } });
                s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;')
                    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = vec2(position.x, -position.z);');
                s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
                    varying vec2 vAt; uniform sampler2D tNear, tHills; uniform vec3 uReach;`)
                    .replace('#include <map_fragment>', `
                    float away = max(abs(vAt.x), abs(vAt.y));
                    vec3 a = texture2D(tNear, clamp(vAt / uReach.x * 0.5 + 0.5, 0.0, 1.0)).rgb;
                    vec2 q = clamp(vAt / uReach.y * 0.5 + 0.5, 0.001, 0.999);
                    vec3 b = texture2D(tHills, vec2(q.x * 0.5, q.y)).rgb;
                    q = clamp(vAt / uReach.z * 0.5 + 0.5, 0.001, 0.999);
                    vec3 c = texture2D(tHills, vec2(0.5 + q.x * 0.5, q.y)).rgb;
                    c *= vec3(0.55, 0.62, 0.68);        // slopes with bushes, seen from the side and not from above
                    diffuseColor.rgb *= mix(a, mix(b, c, smoothstep(0.8, 0.99, away / uReach.y)), smoothstep(0.85, 0.99, away / uReach.x));`);
            };
            return part.map(index => {
                const piece = new THREE.BufferGeometry(), ball = new THREE.Box3(), v = new THREE.Vector3();
                piece.setAttribute('position', g.attributes.position);
                piece.setAttribute('normal', g.attributes.normal);
                piece.setIndex(index);
                for (const k of index) ball.expandByPoint(v.fromArray(pos, k * 3));
                piece.boundingSphere = ball.getBoundingSphere(new THREE.Sphere());
                return new THREE.Mesh(piece, mat);
            });
        },
    };
}

// Trees as two crossed pictures of a crown; they are seen from far.
// trees: east, north and radius of each in decimetres; reach: leaves out those further from the village
function trees(trees, height, reach = 0) {
    const g = new THREE.BufferGeometry(), pos = [], uv = [], nor = [], index = [];
    for (const [cx, cz] of [[1, 0], [0, 1], [0.71, 0.71]]) {
        const k = pos.length / 3;
        for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
            pos.push((u * 2 - 1) * cx, v, (u * 2 - 1) * cz);
            uv.push(u, v);
            nor.push(0, 1, 0);
        }
        index.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    const mat = new THREE.MeshLambertMaterial({ map: crown(), alphaTest: 0.4, side: THREE.DoubleSide });
    // both sides get the light from above
    mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), lists = each(() => []);
    for (let i = 0; i < trees.length; i += 3) {
        if (!reach || Math.max(Math.abs(trees[i]), Math.abs(trees[i + 1])) < reach) lists[sector(trees[i], trees[i + 1])].push(i);
    }
    return lists.map(list => {
        const mesh = new THREE.InstancedMesh(g, mat, list.length);
        list.forEach((k, i) => {
            const x = trees[k] / 10, y = trees[k + 1] / 10, r = trees[k + 2] / 10, a = Math.abs(Math.sin(k * 12.9898) * 43758.5) % 1;
            // about as tall as the measured trees of the village with that crown
            m.compose(new THREE.Vector3(x, height(x, y) - 0.2, -y), q.setFromAxisAngle(up, a * 6.28), new THREE.Vector3(r * 1.1, 2.9 + r * 0.95 + a, r * 1.1));
            mesh.setMatrixAt(i, m);
            mesh.setColorAt(i, c.set('#7f9355').offsetHSL((a - 0.5) * 0.05, (a * 7 % 1 - 0.6) * 0.12, (a * 13 % 1 - 0.5) * 0.09));
        });
        mesh.computeBoundingSphere();
        return mesh;
    });
}

function crown() {
    const c = document.createElement('canvas'), S = c.width = c.height = 128, g = c.getContext('2d');
    let k = 7;
    const r = () => (k = k * 16807 % 2147483647) / 2147483647;
    g.fillStyle = '#6a5b48';
    g.fillRect(S * 0.475, S * 0.6, S * 0.05, S * 0.4);
    for (let i = 0; i < 620; i++) {                  // dark leaves inside and below, light ones on top
        const f = i / 620, a = r() * 6.283, d = Math.sqrt(r()) * (0.72 + 0.28 * r());
        const x = 0.5 + Math.cos(a) * d * 0.46, y = 0.4 + Math.sin(a) * d * 0.36, l = 70 + 105 * f * (1.05 - y) + r() * 34;
        g.fillStyle = `rgb(${l * 1.02},${l * 1.08},${l * 0.8})`;
        g.beginPath();
        g.ellipse(x * S, y * S, S * (0.02 + r() * 0.022), S * 0.017, r() * 3, 0, 7);
        g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function walls({ walls }, height, material) {
    const parts = each(() => new Mesher()), color = rgb('#c8b395'), H = 1.1, W = 0.25;
    for (const w of walls) for (let i = 0; i + 3 < w.length; i += 2) {
        const a = [w[i] / 10, w[i + 1] / 10], b = [w[i + 2] / 10, w[i + 3] / 10], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.5) continue;
        const M = parts[sector(...a)];
        const nx = -(b[1] - a[1]) / l * W, ny = (b[0] - a[0]) / l * W, n = Math.max(1, Math.round(l / 25));
        for (let k = 0; k < n; k++) {                // follows the slopes
            const at = (t, side, up) => {
                const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
                return [x + nx * side, height(x, y) + up, -(y + ny * side)];
            };
            const s = k / n, e = (k + 1) / n, u0 = s * l / 3, u1 = e * l / 3, v = H / 3;
            M.quad(at(s, -1, -0.4), at(e, -1, -0.4), at(e, -1, H), at(s, -1, H), [u0, 0], [u1, 0], [u1, v], [u0, v], color);
            M.quad(at(e, 1, -0.4), at(s, 1, -0.4), at(s, 1, H), at(e, 1, H), [u1, 0], [u0, 0], [u0, v], [u1, v], color);
            M.quad(at(s, -1, H), at(e, -1, H), at(e, 1, H), at(s, 1, H), [u0, 0], [u1, 0], [u1, 0.15], [u0, 0.15], color);
        }
    }
    return parts.filter(M => !M.empty).map(M => M.mesh(material, false));
}

// Farms, sheds and the last houses of the town as simple blocks with the roof of the aerial photo.
function houses({ houses }, height, plaster, roof) {
    const W = new Mesher(), R = new Mesher(), tones = ['#dccdb0', '#e6dccb', '#cdb896', '#d9c4a2'].map(c => rgb(c));
    houses.forEach(([h, light, ...p], i) => {
        const pts = [];
        for (let k = 0; k < p.length; k += 2) pts.push(new THREE.Vector2(p[k] / 10, p[k + 1] / 10));
        if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
        const ground = pts.map(q => height(q.x, q.y)), low = Math.min(...ground), top = low + h / 10;
        const c = light ? rgb('#c9c4ba') : tones[i % 4];
        pts.forEach((a, k) => {
            const b = pts[(k + 1) % pts.length], l = a.distanceTo(b) / 3;
            W.quad([a.x, low - 0.5, -a.y], [b.x, low - 0.5, -b.y], [b.x, top, -b.y], [a.x, top, -a.y], [0, 0], [l, 0], [l, h / 30], [0, h / 30], c);
        });
        for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) R.tri(...t.map(k => [pts[k].x, top, -pts[k].y]), ...t.map(k => [pts[k].x / 3, pts[k].y / 3]), [1, 1, 1]);
    });
    return [W.mesh(plaster, false), R.mesh(roof, false)];
}
