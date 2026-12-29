// Plants in pots beside the houses of Carrer des Sol, each where it stands in photos and videos taken there in December 2026,
// and in Carrer del Sol (the last six) from photos of the Catastro.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { rng } from './world.js';

// x, north, plant, its size, colour of the pot, radius and height of the pot
const POTS = [
    [87.56, -26.10, 'aloe', 1.35, 'clay', 0.24, 0.42],
    [94.80, -23.57, 'leaves', 1, 'clay', 0.2, 0.3],
    [96.60, -22.94, 'leaves', 0.95, 'clay', 0.19, 0.28],
    [101.15, -21.26, 'fern', 1.1, 'box', 0.24, 0.36],
    [102.74, -20.70, 'fern', 1.1, 'box', 0.24, 0.36],
    [112.78, -17.31, 'leaves', 0.7, 'clay', 0.16, 0.24],
    [92.02, -19.80, 'aloe', 1.1, 'clay', 0.2, 0.3],
    [93.92, -19.18, 'yucca', 1.2, 'clay', 0.22, 0.3],
    [96.33, -18.34, 'yucca', 1, 'clay', 0.21, 0.28],
    [98.40, -17.61, 'yucca', 0.9, 'clay', 0.2, 0.27],
    [100.53, -16.86, 'yucca', 0.8, 'clay', 0.18, 0.25],
    [103.98, -15.72, 'leaves', 0.9, 'clay', 0.22, 0.3],
    [105.35, -15.25, 'yucca', 0.9, 'clay', 0.22, 0.32],
    [112.86, -12.64, 'aloe', 1.1, 'clay', 0.2, 0.3],
    [196.61, 15.45, 'bush', 1, 'grey', 0.2, 0.36],
    [199.08, 16.24, 'aloe', 1.15, 'grey', 0.2, 0.34],
    [209.79, 19.63, 'aloe', 0.8, 'clay', 0.19, 0.24],
    [212.21, 20.43, 'aloe', 0.8, 'clay', 0.17, 0.24],
    [217.31, 22.03, 'leaves', 0.9, 'dark', 0.19, 0.26],
    [217.98, 22.23, 'stone', 1, 'clay', 0.2, 0.3],
    [221.93, 23.50, 'fern', 0.8, 'dark', 0.18, 0.24],
    [10.94, -51.02, 'bush', 1, 'clay', 0.2, 0.3],
    [-24.11, -60.92, 'bush', 1.1, 'dark', 0.24, 0.34],
    [-26.45, -61.63, 'bush', 1.1, 'dark', 0.24, 0.34],
    [-28.36, -62.21, 'bush', 1.2, 'dark', 0.24, 0.34],
    [-18.51, -59.29, 'bush', 1.1, 'clay', 0.24, 0.32],
    [-19.76, -59.67, 'yucca', 1.1, 'clay', 0.22, 0.3],
];
const COLOURS = { clay: '#b0603c', grey: '#77777a', dark: '#4a4c4a', box: '#8b6d5a' };
// Blades: how many, length, width, how steep the inner and the outer ones rise, how much they droop, colour
const PLANTS = {
    aloe: [15, 0.5, 0.05, 1.45, 0.5, 0.12, '#6d8a62'],
    yucca: [34, 0.42, 0.028, 1.4, 0.1, 0.4, '#5f7f3c'],
    leaves: [15, 0.4, 0.085, 1.35, 0.35, 0.45, '#4d7038'],
    fern: [40, 0.5, 0.05, 1.35, 0.2, 0.7, '#5b8040'],
    bush: [70, 0.55, 0.06, 1.5, 0.0, 0.25, '#5d7a38'],
};

export function buildPots(world, materials) {
    const group = new THREE.Group(), P = new Mesher(), r = rng('pots');
    for (const [x, n, plant, size, colour, rad, h] of POTS) {
        const z = -n, y = world.height(x, z) + 0.02, col = rgb(COLOURS[colour]);
        world.addCircle(x, z, rad + 0.04);
        if (plant === 'stone') { P.prism(x, y, z, rad * 0.8, rad * 1.1, h * 0.5, 7, 1, rgb('#b39a72')); P.prism(x, y + h * 0.5, z, rad * 1.1, rad * 0.7, h * 0.4, 7, 1, rgb('#b39a72')); continue; }
        const sides = colour === 'box' ? 4 : 14, wide = colour === 'box' ? 1.3 : 1;
        P.prism(x, y, z, rad * 0.72 * wide, rad * 0.96 * wide, h - 0.05, sides, 1, col);
        P.prism(x, y + h - 0.06, z, rad * 1.04 * wide, rad * 1.04 * wide, 0.06, sides, 1, col.map(v => v * 1.08));
        P.prism(x, y + h - 0.005, z, rad * 0.9 * wide, rad * 0.9 * wide, 0.012, sides, 1, rgb('#4a3626'));
        if (colour === 'clay') P.prism(x, y - 0.01, z, rad * 0.95, rad * 1.02, 0.04, 14, 1, col.map(v => v * 0.9));
        const [count, long, broad, inner, outer, droop, green] = PLANTS[plant], g = rgb(green), t = [0, 0];
        for (let i = 0; i < count; i++) {
            const k = i / (count - 1), a = i * 2.4 + r() * 0.5, up = inner + (outer - inner) * k + (r() - 0.5) * 0.25, l = long * size * (0.75 + r() * 0.4), w = broad * size;
            // the leaves of a bush sit along its twigs, the others rise from the earth
            const start = plant === 'bush' ? r() * 0.75 : 0, c = Math.cos(a), s = Math.sin(a), tone = g.map(v => v * (0.7 + r() * 0.55));
            const at = (u, e) => { const v = u * l, b = 0.02 + v * Math.cos(up); return [x + c * b - s * e, y + h + Math.max(0.01 - h * u, v * Math.sin(up) - droop * u * u * l), z + s * b + c * e]; };
            const parts = plant === 'bush' ? [[start, start + 0.12, 0.006, w], [start + 0.12, start + 0.28, w, 0.004]] : [[0, 0.4, w * 0.6, w], [0.4, 0.75, w, w * 0.6], [0.75, 1, w * 0.6, 0.002]];
            for (const [p, q, e, f] of parts) {
                P.quad(at(p, -e), at(p, e), at(q, f), at(q, -f), t, t, t, t, tone);
                P.quad(at(p, e), at(p, -e), at(q, -f), at(q, f), t, t, t, t, tone.map(v => v * 0.75));
            }
            if (plant === 'bush') { P.quad(at(0, -0.004), at(0, 0.004), at(start + 0.1, 0.004), at(start + 0.1, -0.004), t, t, t, t, rgb('#6b5a40')); P.quad(at(0, 0.004), at(0, -0.004), at(start + 0.1, -0.004), at(start + 0.1, 0.004), t, t, t, t, rgb('#6b5a40')); }
        }
    }
    group.add(P.mesh(materials.plain));
    return group;
}
