// What stands in the streets, and the village around. Trees, garden walls, the churchyard, lanterns, name plates, crossings and
// pots are built by the modules of ../vrpetra from the same lists; what they put outside this piece of the village is left out.
import * as THREE from 'three';
import { Mesher, rgb } from '../../vrpetra/src/build.js';
import { buildAround } from '../../vrpetra/src/around.js';
import { buildFronts } from '../../vrpetra/src/fronts.js';
import { buildPots } from '../../vrpetra/src/pots.js';
import { buildProps, crowns } from '../../vrpetra/src/props.js';
import { buildTouches } from '../../vrpetra/src/touches.js';

export function buildSetting(world, houses, materials, tex, shade) {
    const group = new THREE.Group(), { west, east } = world, inside = (x, z) => x > west && x < east && z > -world.north && z < -world.south;
    // lists that name places all over the village must not leave anything to bump into out there
    const own = world.addLine;
    world.addLine = function (a, b, c, d, ...h) { if (inside(a, b) || inside(c, d)) own.call(this, a, b, c, d, ...h); };
    group.add(buildProps(world, materials, tex), buildTouches(world, materials, tex, shade), buildFronts(world, houses, materials), buildPots(world, materials));
    delete world.addLine;
    group.updateMatrixWorld(true);
    clip(group, inside);
    return group;
}

// Drops the triangles and the copies of a mesh that lie outside, and then the meshes with nothing left
function clip(group, inside) {
    const gone = [], m = new THREE.Matrix4(), p = new THREE.Vector3();
    group.traverse(o => {
        if (o.isInstancedMesh) {
            let n = 0;
            for (let i = 0; i < o.count; i++) {
                o.getMatrixAt(i, m);
                p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
                if (!inside(p.x, p.z)) continue;
                o.setMatrixAt(n, m);
                if (o.instanceColor) o.instanceColor.array.copyWithin(n * 3, i * 3, i * 3 + 3);
                n++;
            }
            o.count = n; o.instanceMatrix.needsUpdate = true; o.boundingSphere = o.boundingBox = null;
            if (!n) gone.push(o); else o.computeBoundingSphere();
        } else if (o.isMesh) {
            const g = o.geometry, at = g.attributes.position, index = g.index?.array, count = index ? index.length : at.count, keep = [];
            for (let i = 0; i < count; i += 3) {
                const t = [0, 1, 2].map(k => index ? index[i + k] : i + k);
                p.set(0, 0, 0);
                for (const k of t) { p.x += at.getX(k) / 3; p.y += at.getY(k) / 3; p.z += at.getZ(k) / 3; }
                p.applyMatrix4(o.matrixWorld);
                if (inside(p.x, p.z)) keep.push(...t);
            }
            if (!keep.length) { gone.push(o); return; }
            if (keep.length === count) return;
            // only the corners still in use, so that the rest does not go to the graphics card
            const c = new THREE.BufferGeometry(), number = new Map(), used = [];
            const order = keep.map(k => { if (!number.has(k)) { number.set(k, used.length); used.push(k); } return number.get(k); });
            for (const [name, a] of Object.entries(g.attributes)) {
                const from = a.isInterleavedBufferAttribute ? a.data : a, size = from.stride || a.itemSize, v = new from.array.constructor(used.length * size);
                used.forEach((k, i) => { for (let j = 0; j < size; j++) v[i * size + j] = from.array[k * size + j]; });
                const to = from === a ? new THREE.BufferAttribute(v, size, a.normalized) : new THREE.InterleavedBuffer(v, size);
                if (from.isFloat16BufferAttribute) to.isFloat16BufferAttribute = true;
                c.setAttribute(name, from === a ? to : new THREE.InterleavedBufferAttribute(to, a.itemSize, a.offset, a.normalized));
            }
            c.setIndex(order);
            g.dispose();
            o.geometry = c;
        }
    });
    for (const o of gone) o.removeFromParent();
}

// The village beyond the edge: every house as a plain block with its measured height and the colour of its roof, on coarse terrain
// under the aerial photo, and its trees
export function buildVillage(world, village, photo, materials) {
    const group = new THREE.Group(), [w, s, e, n] = village.limits, d = village.step, nx = (e - w) / d + 1, nz = (n - s) / d + 1, h = (i, j) => village.height[j * nx + i] / 100;
    const inside = (x, y) => x >= world.west && x <= world.east && y >= world.south && y <= world.north;
    const pos = [], uv = [], index = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = w + i * d, y = s + j * d;
        pos.push(x, inside(x, y) ? world.height(x, -y) : h(i, j), -y); uv.push(i / (nx - 1), j / (nz - 1));
        if (i && j && !(inside(x, y) && inside(x - d, y - d))) { const a = j * nx + i; index.push(a - nx - 1, a - nx, a, a - nx - 1, a, a - 1); }
    }
    const surface = (pos, index, material, more) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); for (const [k, v, size] of more) g.setAttribute(k, new THREE.Float32BufferAttribute(v, size));
        g.setIndex(index); g.computeVertexNormals();
        const m = new THREE.Mesh(g, material); m.receiveShadow = true; group.add(m);
    };
    photo.colorSpace = THREE.SRGBColorSpace; photo.anisotropy = 4; photo.needsUpdate = true;
    surface(pos, index, new THREE.MeshLambertMaterial({ map: photo }), [['uv', uv, 2]]);

    const M = new Mesher(), O = [0, 0], walls = ['#d9c4a2', '#d2b88f', '#e2d3b8', '#cdb18a', '#dccbb0'].map(c => rgb(c)), earth = rgb('#a89b80');
    // the squares out there are coarser than the ground here: a strip of earth closes the seam
    const step = world.cell, edge = [];
    for (let x = world.west; x < world.east; x += step) for (const y of [world.south, world.north]) edge.push([x, y, x + step, y]);
    for (let y = world.south; y < world.north; y += step) for (const x of [world.west, world.east]) edge.push([x, y, x, y + step]);
    for (const [a, b, c, f] of edge) { const p = world.height(a, -b), q = world.height(c, -f), v = [[a, p, -b], [c, q, -f], [c, q - 2, -f], [a, p - 2, -b]]; M.quad(...v, O, O, O, O, earth); M.quad(...v.reverse(), O, O, O, O, earth); }
    village.blocks.forEach(([flat, foot, top, roof], i) => {
        const pts = [];
        for (let k = 0; k < flat.length; k += 2) pts.push(new THREE.Vector2(flat[k] / 10, flat[k + 1] / 10));
        if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
        const g = foot / 100 - 0.8, t = top / 100, c = walls[(i * 7) % walls.length], r = rgb(`#${roof}`);
        pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length]; M.quad([a.x, g, -a.y], [b.x, g, -b.y], [b.x, t, -b.y], [a.x, t, -a.y], O, O, O, O, c); });
        for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) M.tri(...f.map(k => [pts[k].x, t, -pts[k].y]), O, O, O, r);
    });
    const m = M.mesh(materials.far, false);
    m.receiveShadow = false;
    group.add(m);

    const under = { height: (x, z) => { const a = (x - w) / d, b = (-z - s) / d, i = Math.min(nx - 2, Math.floor(a)), j = Math.min(nz - 2, Math.floor(b)), p = a - i, q = b - j; return (h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q; } };
    group.add(crowns(under, village.trees.map(t => [t[0] / 10, -t[1] / 10, t[2] / 10, t[3] / 10]), '#66803f', materials, true));
    return group;
}

// The fields, the next villages and the mountains on the horizon, as ../vrpetra has them. The hermitage of Bonany is left out.
// It loads after the rest and nobody waits for it
export function buildHorizon(village, tex, light) {
    const [west, south, east, north] = village.limits;
    const all = { west, south, east, north, wide: east - west, deep: north - south, site: { join() {}, over() {}, sink: () => 0, wood: [], meshes: () => [] } };
    return buildAround(all, tex, '../vrpetra/data/', light);
}
