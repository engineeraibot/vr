// White paint on the roads and the planting of two islands in them, as they lie in the aerial photo of 2024 (PNOA, CC-BY 4.0 scne.es).
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { evenly } from './textures.js';
import { lay } from './station_square.js';
import { rng } from './world.js';

// Pedestrian crossings: middle [x, north], the way people walk in degrees from east, stripes, metres from the first to the last
// stripe, length of a stripe
const CROSSINGS = [
    [248.1, 110.8, 107, 7, 6, 4.4], [264, 116.1, 107, 8, 6.4, 4.2], [260.1, 105, 17, 6, 5.3, 4], [323.4, -74.6, 15, 9, 7, 2.8], [332.2, -78.6, 105, 8, 7.1, 3.8],
    [264.7, -90, 15, 10, 7.7, 3.5], [292, 16.5, 17, 12, 9, 3.6], [-142.7, 101.5, 118, 9, 8.7, 5], [-152.95, -616.1, 150, 4, 3.6, 3.7], [-151.1, -620.7, 150, 4, 3.6, 3.7],
    [-37.2, -650.9, 156, 8, 7.2, 5], [-104, 122, 118, 8, 6.6, 4.2], [-97.9, -809.2, 156, 6, 5, 5], [-152, -663.6, 115, 7, 5.8, 3.8], [365.2, -199, 15, 8, 6.2, 3.5],
    [255.5, 33, 107, 6, 4.4, 3.6], [304.3, -214.8, 15, 7, 5.2, 4.5], [410.7, -188.5, 15, 11, 7.5, 2.4], [414, -192.2, 105, 9, 6, 3], [422.4, -189.3, 105, 5, 4, 3],
    [336.9, -118, 15, 10, 7, 3.2], [-93.4, 62.1, 107, 6, 4.4, 3], [-104.4, 58.4, 107, 7, 5.5, 3], [154.8, 265.4, 15, 2, 1.2, 3], [160.6, 262.7, 15, 3, 2, 2.6]];
// Lines where cars stop: middle, direction, length
const STOPS = [[-36.9, -645.6, 156, 2.6], [-37.9, -656.6, 156, 2.6], [-98.2, -803.2, 156, 2.6], [-98.8, -814.3, 156, 2.2], [-19.8, 140.8, 111, 3.2], [-23.6, 130.2, 111, 4]];

const shaded = (col, k) => rgb(col).map(v => v * k);

export function buildTouches(world, materials, tex, shade) {
    const group = new THREE.Group(), P = new Mesher(), E = new Mesher(), L = new Mesher(), white = rgb('#e6e4dc');
    if (!world.data.streets.length) return group;
    const bar = (x, n, deg, l, w, k = 0) => {            // a painted bar: middle, direction, length, width, and a shift across it
        const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        const p = (u, v) => [x + u * c - (v + k) * s, -(n + u * s + (v + k) * c)];
        lay(world, P, [p(-l / 2, -w / 2), p(l / 2, -w / 2), p(l / 2, w / 2), p(-l / 2, w / 2)], white, 3, 0.3, 0.03);
    };
    for (const [x, n, walk, count, span, long] of CROSSINGS)
        for (let i = 0; i < count; i++) bar(x, n, walk + 90, long, 0.5, -(i / (count - 1) - 0.5) * (span - 0.5));
    for (const [x, n, deg, l] of STOPS) bar(x, n, deg, l, 0.4);

    // Plaça de sa Creu: hatching before both ends of the island, earth and bushes on it
    for (const [x, n, count] of [[-4.6, -589.2, 6], [-19.6, -606.6, 6]]) {
        const s = n > -600 ? 1 : -1;
        for (let i = 0; i < count; i++) bar(x + s * i * 1.05, n + s * i * 1.1, 92, 1.7, 0.4);
    }
    const isle = [];
    for (let i = 0; i < 24; i++) {
        const t = i / 24 * 2 * Math.PI, u = 6.6 * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.6, v = 1.05 * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.6;
        isle.push([-11.2 + u * 0.69 - v * 0.724, 596.6 - u * 0.724 - v * 0.69]);
    }
    lay(world, E, isle, rgb('#8d7a5c'), 3, 0.4, 0.17);
    const r = rng('islands'), bush = (x, n, w, h, col) => {      // a clipped or a loose bush from a few round lumps
        const y = world.height(x, -n);
        for (let i = 0; i < 7; i++) {
            const a = i * 2.4, d = i ? w * 0.42 : 0, q = new THREE.IcosahedronGeometry(1, 2), at = q.attributes.position;
            for (let k = 0; k < at.count; k++) { const f = 0.93 + 0.14 * Math.abs(Math.sin(at.getX(k) * 9 + at.getY(k) * 7 + at.getZ(k) * 8)); at.setXYZ(k, at.getX(k) * f, at.getY(k) * f, at.getZ(k) * f); }
            q.computeVertexNormals();
            L.add(q, new THREE.Matrix4().compose(new THREE.Vector3(x + d * Math.cos(a), y + 0.1 + h * (i ? 0.42 : 0.52), -n + d * Math.sin(a)), new THREE.Quaternion(), new THREE.Vector3(w * 0.6, h * 0.48, w * 0.6)), shaded(col, 0.85 + r() * 0.3));
        }
        world.addCircle(x, -n, w * 0.8);
    };
    bush(-14.9, -600, 0.95, 1.3, '#5c6e35'); bush(-13.4, -598.6, 0.8, 1, '#66783c'); bush(-8.9, -594.9, 0.8, 0.9, '#5f7038');
    bush(-0.7, 142.8, 1.1, 1.7, '#4d5a33'); bush(5.3, 145.2, 1.15, 1.8, '#566438');         // the middle of Carrer Ample

    const layer = (map, k) => shade(new THREE.MeshLambertMaterial({ map, color: evenly('asphalt'), vertexColors: true, polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k }));
    group.add(P.mesh(layer(tex.asphalt, -4), false), E.mesh(layer(tex.asphalt, -3), false), L.mesh(materials.plain, true));
    return group;
}
