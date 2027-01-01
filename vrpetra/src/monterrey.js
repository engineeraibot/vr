// Carrer de Monterrey from the theatre southwards and Camí de Son Fogó past the school, after a video taken from a car in January
// 2027: what stands on the left-hand side of both streets. Walls and roofs come from houses.js, their colours from finish.js and
// facades.json; here are the openings, the balconies, the eaves and boxes that stick out, and the fences and plants of the gardens.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { opening, terrace } from './openings.js';
import { araucaria, crowns, cypresses, gardenWall, palmTrees, shrubs } from './props.js';
import { between, box } from './shapes.js';
import { rng } from './world.js';

const INK = '#3d474a', SLATE = '#56646c', TAUPE = '#8d8071', SAGE = '#a9b9a4', PINE = '#2f4440', CHOC = '#7a5243', WOOD = '#b9803f', OLD = '#a86d42', ZINC = '#9fabab', BOARD = '#5d6f74';
const DARK = rgb('#2b3034'), STEEL = rgb('#8f9698'), BLACK = rgb('#26292b'), PALE = rgb('#f3efe6'), STONE = rgb('#ddd0b8'), CREAM = rgb('#f0e4cb'), GLASS = rgb('#39444c');

// 'house/part/wall': openings [kind, middle, height over the street, width, height, colour, depth], metres from the left end as seen
// from outside. Kinds as in openings.js; 'bars' is a window behind a grating, 'alu' one with a light frame, 'gallery' an open room
// behind the wall and 'arcade' the same under an arch.
const OPEN = {
    // right beside the theatre: garage, two long balconies
    'af595353-b1c0/0/4': [['window', 0.55, 1.35, 0.4, 0.95, INK], ['window', 0.55, 0.5, 0.45, 0.55, INK], ['window', 2.1, 1.25, 1.15, 1.4, INK], ['garage', 4.55, 0.03, 2.5, 2.65, INK, 0.3], ['garage', 7.25, 0.05, 1.0, 2.3, '#4a555a', 0.3],
        ['persiana', 2.2, 3.35, 1.1, 2.2, INK], ['glass', 5.1, 3.4, 2.3, 2.15], ['glass', 8.55, 4.1, 0.7, 1.1], ['persiana', 2.2, 6.45, 1.1, 2.2, INK], ['glass', 5.1, 6.5, 2.3, 2.1], ['glass', 8.55, 7.2, 0.7, 1.1]],
    'e29f32e0-688a/0/3': [['garage', 2.0, 0.03, 2.7, 2.65, SLATE, 0.06]],
    'a9d6dfdf-0e27/0/5': [['window', 1.75, 1.1, 1.15, 1.35, INK], ['window', 4.5, 0.95, 0.85, 1.1, INK], ['persiana', 3.9, 3.35, 1.9, 2.15, INK], ['glass', 7.28, 1.55, 0.34, 1.05], ['glass', 7.72, 1.55, 0.34, 1.05]],
    // the villa with the tall pine
    'e6a2a9cb-0415/0/9': [['window', 1.9, 1.0, 1.9, 1.5, TAUPE], ['glass', 1.5, 7.9, 0.7, 0.9]],
    'v583232/0/3': [['garage', 1.9, 1.05, 1.35, 2.3, '#8a5a3a', 0.35], ['glass', 1.3, 4.35, 0.75, 1.75], ['glass', 2.5, 4.35, 0.75, 1.75], ['glass', 1.9, 7.6, 0.8, 0.95]],
    'e6a2a9cb-0415/0/3': [['window', 2.7, 1.2, 1.1, 1.6, TAUPE], ['glass', 2.7, 6.9, 0.55, 0.95]],
    'e6a2a9cb-0415/0/8': [['window', 2.5, 1.2, 1.1, 1.4, TAUPE], ['window', 6.4, 1.2, 1.1, 1.4, TAUPE], ['window', 2.5, 4.4, 1.0, 1.4, TAUPE], ['window', 6.4, 4.4, 1.0, 1.4, TAUPE]],
    'e6a2a9cb-0415/0/5': [['glass', 6.1, 7.2, 0.6, 0.9]],
    'e6a2a9cb-0415/1/3': [['window', 1.45, 1.2, 1.2, 1.5, TAUPE], ['arcade', 1.47, 4.3, 2.2, 2.35, '#f2e3cf', 2.2]],
    'e6a2a9cb-0415/1/0': [['window', 2.0, 1.0, 1.1, 1.4, TAUPE], ['window', 5.9, 1.0, 1.1, 1.4, TAUPE], ['arcade', 1.6, 4.0, 2.4, 2.35, '#f2e3cf', 2.2]],
    // two white boxes with wide windows
    '3208ea19-d9a4/0/0': [['glass', 5.3, 3.9, 9.3, 3.0, null, 0.35], ['glass', 5.3, 0.3, 9.0, 2.6, null, 1.3]],
    '3208ea19-d9a4/0/7': [['glass', 2.3, 0.3, 3.0, 2.3, null, 0.8]], '3208ea19-d9a4/0/5': [['glass', 2.2, 3.9, 3.6, 3.0, null, 0.3]], '3208ea19-d9a4/0/3': [], '3208ea19-d9a4/0/4': [],
    '3208ea19-d9a4/0/6': [], '3208ea19-d9a4/0/2': [['glass', 5.4, 3.9, 6.0, 2.4, null, 0.3]], '3208ea19-d9a4/0/1': [['glass', 4.2, 3.9, 4.4, 2.2, null, 0.3], ['glass', 7.3, 0.2, 9.0, 2.5, null, 1.0]],
    // the sand-coloured house with a porch
    'c482c36e-8a9a/0/3': [['window', 3.2, 4.1, 1.7, 1.35, PINE], ['window', 6.9, 4.1, 0.9, 1.35, PINE]],
    'c482c36e-8a9a/0/2': [['glass', 8.0, 4.6, 0.4, 0.95], ['glass', 8.65, 4.6, 0.4, 0.95], ['glass', 9.3, 4.6, 0.4, 0.95], ['window', 3.0, 1.1, 1.2, 1.3, PINE]],
    'a96140fd-b4ff/0/3': [['gallery', 5.0, 0.2, 8.6, 2.35, '#b99e7d', 2.4]], 'a96140fd-b4ff/0/2': [], 'a96140fd-b4ff/0/0': [],
    // unfinished house, garage, carport, hall, workshop
    '5da9fc23-8b4c/0/4': [['garage', 2.35, 0.03, 3.5, 3.35, BOARD, 0.06], ['gallery', 1.55, 4.1, 2.3, 1.75, '#aa9f90', 1.2], ['glass', 4.55, 4.85, 0.55, 1.0]], '5da9fc23-8b4c/0/3': [],
    '900051-garatge/0/3': [['garage', 4.1, 0.05, 3.6, 2.9, '#77797a', 0.9]], '900051-garatge/0/0': [],
    'v910112/0/0': [['garage', 3.45, 0.03, 2.9, 2.2, ZINC, 0.08]],
    'c57c2838-7a4d/0/4': [['garage', 7.1, 0.03, 3.5, 3.7, '#84929a', 0.25]],
    'ac189ad7-1ff2/0/4': [['bars', 1.55, 1.6, 1.25, 1.2], ['bars', 4.3, 1.45, 0.95, 1.15], ['garage', 7.7, 0.03, 3.3, 3.5, '#87948f', 0.3], ['bars', 11.9, 1.5, 1.3, 1.25], ['bars', 15.7, 1.5, 1.2, 1.25]],
    'ac189ad7-1ff2/1/3': [], 'ac189ad7-1ff2/1/0': [['window', 1.9, 1.3, 1.1, 1.3, '#9da5a5'], ['garage', 5.1, 0.03, 2.7, 2.6, '#c3cccb', 0.2]],
    // Camí de Son Fogó
    'e033911e-9e65/0/0': [['window', 0.95, 1.4, 0.55, 0.85, TAUPE], ['roller', 4.0, 0.03, 3.9, 2.75, '#8f7c68', 0.3], ['gallery', 9.0, 0.05, 1.5, 2.4, '#dccfb8', 1.1], ['window', 12.5, 0.95, 1.3, 1.45, TAUPE],
        ['persiana', 2.95, 3.65, 1.15, 1.95, TAUPE], ['persiana', 6.15, 3.65, 0.95, 1.95, TAUPE], ['gallery', 9.0, 3.6, 1.4, 1.95, '#dccfb8', 1.0], ['persiana', 12.5, 3.65, 1.3, 1.95, TAUPE]],
    '649a6fb9-0cd5/0/5': [['gallery', 1.35, 0.03, 1.9, 2.9, '#6e6860', 3], ['garage', 5.9, 0.03, 3.3, 3.1, '#34495c', 0.06]],
    'v911038/0/1': [['garage', 2.45, 0.03, 3.1, 2.75, OLD, 0.25], ['gallery', 2.7, 3.65, 3.2, 2.3, '#c79b74', 2.4], ['gallery', 2.6, 7.15, 3.6, 2.3, '#d9cdb4', 1.6]],
    '687e95f0-9510/3/0': [['glass', 1.55, 0.05, 1.35, 2.75, null, 0.3], ['garage', 6.3, 0.03, 2.9, 2.75, OLD, 0.12], ['gallery', 1.9, 3.75, 3.1, 2.35, '#e9d2a6', 1.3], ['alu', 5.35, 4.3, 1.75, 1.6], ['gallery', 8.55, 3.75, 2.6, 2.35, '#e9d2a6', 1.3]],
    '687e95f0-9510/5/0': [['garage', 0.85, 0.1, 1.05, 2.15, '#93aaa8', 0.04], ['garage', 2.5, 0.1, 1.25, 2.0, '#93aaa8', 0.04], ['window', 1.67, 0.95, 0.4, 0.9, '#93aaa8']], '687e95f0-9510/5/1': [],
    // the corner house with a gallery on posts
    '1abe2bab-a9ad/1/0': [['persiana', 4.3, 3.55, 0.75, 2.2, SAGE], ['window', 3.3, 0.95, 0.8, 1.15, PINE], ['gallery', 10.9, 0.15, 7.9, 2.75, '#dcd3bd', 1.7], ['gallery', 10.9, 3.45, 7.9, 2.65, '#dcd3bd', 1.7]],
    '1abe2bab-a9ad/1/7': [['persiana', 9.3, 3.5, 0.95, 2.15, PINE], ['persiana', 12.4, 3.5, 0.95, 2.15, PINE], ['window', 9.3, 1.05, 0.95, 1.15, PINE], ['window', 12.4, 1.05, 0.95, 1.15, PINE], ['persiana', 3.3, 3.5, 0.95, 2.15, PINE], ['window', 3.3, 1.05, 0.95, 1.15, PINE], ['garage', 6.3, 0.05, 1.1, 2.3, PINE, 0.25]],
    // the long white house with two garages
    'v910110/0/0': [['window', 3.0, 1.3, 0.8, 1.1, INK]],
    'v910110/0/1': [['window', 2.2, 1.15, 1.1, 1.35, SAGE], ['window', 5.0, 1.15, 1.05, 1.35, SAGE], ['window', 7.7, 1.15, 1.05, 1.35, SAGE], ['garage', 12.5, 0.03, 2.9, 2.6, WOOD, 0.2], ['garage', 17.1, 0.03, 2.9, 2.6, WOOD, 0.2]], 'v910110/0/2': [],
    '3a74f229-3c6b/1/0': [['gallery', 1.75, 0.15, 2.7, 2.75, '#e6cf9a', 2.6], ['gallery', 4.75, 0.15, 2.3, 2.75, '#e6cf9a', 2.6], ['arcade', 8.0, 0.75, 2.3, 2.15, '#e6cf9a', 2.0]],
    '3a74f229-3c6b/0/0': [['window', 1.4, 4.45, 0.9, 1.15, CHOC], ['arcade', 5.9, 4.3, 2.3, 1.6, '#e6cf9a', 1.4]],
    '58e449c9-de70/1/4': [['garage', 1.55, 0.1, 1.05, 2.2, '#55677a', 0.2], ['window', 4.7, 1.3, 1.3, 1.35, '#5c6c80'], ['window', 5.25, 0.55, 0.5, 0.4, '#5c6c80'], ['garage', 7.75, 0.03, 2.4, 3.3, ZINC, 0.3],
        ['glass', 2.5, 4.9, 1.2, 1.25], ['glass', 5.35, 4.95, 0.45, 1.2], ['glass', 8.1, 4.9, 1.2, 1.25]],
    '834827cd-6ddb/0/0': [['window', 2.0, 1.1, 1.25, 1.5, CHOC], ['window', 4.5, 1.1, 1.1, 1.5, CHOC], ['window', 2.0, 4.05, 1.25, 1.45, CHOC], ['window', 4.5, 4.05, 1.1, 1.45, CHOC], ['gallery', 8.1, 0.25, 1.6, 2.9, '#dca77c', 1.3], ['gallery', 8.1, 3.75, 1.6, 2.1, '#e2b083', 0.35]],
};

// 'house/part/wall': [colour of the reveals, frame of pale stone round windows and doors (width) or 0]
const TRIM = {
    'af595353-b1c0/0/4': ['#f4f1ea', 0], 'a9d6dfdf-0e27/0/5': ['#c2b8a8', 0.16], 'c482c36e-8a9a/0/3': ['#f6ecdb', 0.14], 'c482c36e-8a9a/0/2': ['#f6ecdb', 0.14], 'e033911e-9e65/0/0': ['#eadcc0', 0.16],
    'e6a2a9cb-0415/0/9': ['#b9b4a8', 0.18], 'e6a2a9cb-0415/0/3': ['#b9b4a8', 0.18], 'v583232/0/3': ['#b9b4a8', 0.18], 'e6a2a9cb-0415/1/3': ['#b9b4a8', 0.15], '687e95f0-9510/3/0': ['#f7f3ea', 0.1], '834827cd-6ddb/0/0': ['#f3dcae', 0.2],
};

// Balconies: wall, from, to, height of the floor, depth, way of the bars, colour
const BALCONIES = [
    ['af595353-b1c0/0/4', 1.2, 8.15, 3.3, 1.15, 'lines', INK], ['af595353-b1c0/0/4', 1.2, 8.15, 6.4, 1.15, 'lines', INK], ['a9d6dfdf-0e27/0/5', 2.3, 5.75, 3.3, 1.1, 'lines', INK],
];
// Rails across open rooms: wall, from, to, height of the floor, height, colour, bars or balusters
const RAILS = [
    ['687e95f0-9510/3/0', 0.35, 3.45, 3.75, 0.85, '#efece4'], ['687e95f0-9510/3/0', 7.25, 9.85, 3.75, 0.85, '#efece4'], ['1abe2bab-a9ad/1/0', 6.95, 14.85, 3.45, 0.95, '#a9a8a0'],
    ['e6a2a9cb-0415/1/3', 0.37, 2.57, 4.3, 0.9, '#efe2c8', 'balusters'], ['e6a2a9cb-0415/1/0', 0.4, 2.8, 4.0, 0.9, '#efe2c8', 'balusters'], ['3a74f229-3c6b/1/0', 6.85, 9.15, 0.75, 0.75, '#f0e2c0', 'balusters'], ['3a74f229-3c6b/0/0', 4.75, 7.05, 4.3, 0.6, '#f0e2c0', 'balusters'],
    ['3a74f229-3c6b/1/0', 0.45, 3.05, 0.15, 1.2, '#3c3f42'],
];
// Thickenings of a wall: wall, from, to, foot, height, how far out, colour
const BLOCKS = [
    ['ac189ad7-1ff2/0/4', 3.3, 6.0, 4.0, 0.85, 0.75, '#d5cbb6'], ['ac189ad7-1ff2/0/4', 9.6, 17.8, 4.0, 0.85, 0.75, '#d5cbb6'], ['ac189ad7-1ff2/1/3', 0, 5.3, 3.75, 0.8, 0.75, '#d5cbb6'], ['ac189ad7-1ff2/1/0', -0.75, 8.9, 3.45, 0.85, 0.6, '#ecdcb6'],
    ['v911038/0/1', -0.1, 4.95, 3.3, 0.22, 0.85, '#aaa497'], ['v911038/0/1', 0, 4.89, 6.0, 0.25, 0.8, '#b3aca0'],
    ['687e95f0-9510/3/0', 0, 10.34, 3.15, 0.6, 0.45, '#f2d796'],
    ['a9d6dfdf-0e27/0/5', 0, 8.96, -0.3, 0.95, 0.04, '#cdc2b0'], ['5da9fc23-8b4c/0/4', 0, 5.67, 3.95, 0.12, 0.05, '#a89f91'],
    ['1abe2bab-a9ad/1/0', 6.95, 14.85, 3.0, 0.4, 0.06, '#d8c9a4'], ['3a74f229-3c6b/1/0', 6.7, 9.3, 0.0, 0.7, 0.03, '#f3dfae'],
];

// The fence along the gardens: points from north to south along Carrer de Monterrey
const VILLA = [[268.9, -43.4], [261.38, -45.61], [257.03, -46.87], [259.85, -56.4], [260.39, -58.27], [261.82, -62.96], [262.58, -65.47], [263.5, -68.55], [263.9, -69.87]];
const MILL = [[265.66, -75.7], [270.08, -90.32]], WHITE = [[292.9, -94.5], [278.66, -98.59], [272.95, -100.2], [277.3, -114.6]], SAND = [[279.69, -121.69], [283.92, -136.53], [308.14, -129.31]];
const FIELD = [[315.44, -137.94], [286.9, -146.3], [293.16, -166.19]];

const flat = p => [p[0], -p[1]], GALLERY = { gallery: 0, arcade: 1 };

export function wall(world, key) {
    const [id, part, edge] = key.split('/'), P = world.data.buildings.find(b => b.id === id)?.v[part]?.pts;
    if (!P) return null;
    const p = P[edge], q = P[(+edge + 1) % P.length], y = world.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    return { ...between(p, q, y), y };
}

// Before the houses are built: the openings of a table like OPEN
export const openMonterrey = world => openTable(world, OPEN, TRIM);
export function openTable(world, OPEN, TRIM) {
    for (const key in OPEN) {
        const f = wall(world, key);
        if (!f) continue;
        const inner = rgb(TRIM[key]?.[0] || '#e4dccd');
        world.cutouts.set(key, () => OPEN[key].map(([kind, s, h, w, high, colour, deep, also]) => {
            const y0 = f.y + h, more = { plain: true, bare: true, inner };
            if (kind in GALLERY) return { ...terrace(s - w / 2, s + w / 2, high, deep, kind === 'arcade', [], rgb(colour)), y0, y1: y0 + high, ...more, inner: rgb(colour), rise: kind === 'arcade' ? Math.min(w * 0.4, high * 0.5) : 0 };
            return { ...opening(kind === 'bars' || kind === 'alu' ? 'glass' : kind, s, y0, colour || '#ffffff', 99, { w, h: high }), ...more, ...deep && { d: deep }, ...kind === 'roller' && { tint: rgb(colour) }, ...also };
        }));
        world.handmade.add(key); world.exact.add(key); world.piped.add(key);
    }
}

export function* buildMonterrey(world, materials) {
    const group = new THREE.Group(), M = {}, r = rng('monterrey'), at = {};
    for (const k of ['plaster', 'stone', 'rubble', 'plain', 'roofs']) M[k] = new Mesher();
    const on = key => at[key] ||= wall(world, key), shade = (c, much = 0.12) => { const k = 1 + (r() - 0.5) * much; return c.map(v => v * k); };
    for (const key in OPEN) { const f = on(key); if (f) for (const o of OPEN[key]) details(M, f, o, TRIM[key]); }
    for (const [key, a, b, y, d, , c] of BALCONIES) { const f = on(key); if (f) balcony(M, f.m, a, b, y, d, rgb(c)); }
    for (const [key, a, b, y, h, c, kind] of RAILS) { const f = on(key); if (f) rail(M, f.m, a, b, y, h, -0.1, rgb(c), kind); }
    for (const [key, a, b, y, h, d, c] of BLOCKS) { const f = on(key); if (f) box(M.plaster, f.m, (a + b) / 2, y, d / 2, b - a, h, d, rgb(c)); }
    yield;
    houses(M, on, shade, world);
    yield;
    gardens(world, M, shade, r); coping(world, M, shade);
    for (const k in M) if (!M[k].empty) group.add(M[k].mesh(materials[k]));
    yield;
    plants(world, group, materials, r);
    return group;
}

// Frames, gratings and the small things that belong to one opening
export function details(M, { m }, [kind, s, y, w, h, , d = 0.18], trim) {
    const line = (x, y0, a, b, z, c, t = 0.05) => box(M.plain, m, x, y0, z, a, b, t, c);
    if (trim?.[1] && !(kind in GALLERY) && y > 0.3 && h > 0.5 && w > 0.38) {
        const t = trim[1], c = rgb(trim[0]);
        for (const x of [s - w / 2 - t / 2, s + w / 2 + t / 2]) box(M.stone, m, x, y, 0.008, t, h, 0.03, c);
        box(M.stone, m, s, y + h, 0.008, w + 2 * t, t, 0.03, c); box(M.stone, m, s, y - 0.1, 0.03, w + 2 * t + 0.08, 0.1, 0.12, c);
    } else if (trim?.[1] && y < 0.3 && kind !== 'arcade') {
        const t = trim[1], c = rgb(trim[0]);
        for (const x of [s - w / 2 - t / 2, s + w / 2 + t / 2]) box(M.stone, m, x, y, 0.008, t, h, 0.03, c);
        box(M.stone, m, s, y + h, 0.008, w + 2 * t, t, 0.03, c);
    }
    if (kind === 'bars') {
        for (let i = 0, n = Math.round(w / 0.13); i <= n; i++) line(s - w / 2 + i * w / n, y, 0.018, h, -0.05, rgb('#7d8b94'), 0.018);
        for (const k of [0.05, 0.5, 0.95]) line(s, y + h * k - 0.01, w, 0.03, -0.05, rgb('#7d8b94'), 0.02);
    }
    if (kind === 'alu') {
        const c = rgb('#eef0ef');
        for (let i = 0; i <= 3; i++) line(s - w / 2 + 0.03 + i * (w - 0.06) / 3, y, 0.06, h, -0.1, c);
        for (const k of [0, 0.33, 0.97]) line(s, y + (h - 0.05) * k, w, 0.06, -0.1, c);
    }
    // wide windows get a dark frame, a louvred blind when they are as wide as a room
    if (kind === 'glass' && w > 1) {
        const n = Math.max(2, Math.round(w / 1.25)), z = -d + 0.03;
        box(M.plain, m, s, y, -d + 0.005, w, h, 0.01, GLASS);
        for (let i = 0; i <= n; i++) line(s - w / 2 + 0.03 + i * (w - 0.06) / n, y, 0.06, h, z, BLACK);
        for (const k of [0, h - 0.06]) line(s, y + k, w, 0.06, z, BLACK);
    }
}

export function rail(M, m, a, b, y, h, z, c, kind) {
    if (kind === 'balusters') {
        box(M.stone, m, (a + b) / 2, y, z, b - a, 0.12, 0.26, c); box(M.stone, m, (a + b) / 2, y + h - 0.12, z, b - a, 0.12, 0.28, c);
        for (let i = 0, n = Math.round((b - a) / 0.24); i < n; i++) {
            const s = a + (b - a) * (i + 0.5) / n, g = new THREE.LatheGeometry([[0.045, 0], [0.085, 0.25], [0.04, 0.72], [0.06, 1]].map(([u, v]) => new THREE.Vector2(u, v * (h - 0.24))), 7);
            M.stone.add(g.translate(s, y + 0.12, z), m, c);
        }
        return;
    }
    for (const k of [0.06, h - 0.05]) box(M.plain, m, (a + b) / 2, y + k, z, b - a, 0.05, 0.05, c);
    for (let i = 0, n = Math.round((b - a) / 0.14); i <= n; i++) box(M.plain, m, a + (b - a) * i / n, y + 0.06, z, 0.022, h - 0.1, 0.022, c);
}

// A slab with a railing of lying bars on its three sides
function balcony(M, m, a, b, y, d, c) {
    const c0 = (a + b) / 2;
    box(M.plaster, m, c0, y - 0.32, d / 2, b - a, 0.3, d, PALE); box(M.stone, m, c0, y - 0.03, d / 2, b - a + 0.06, 0.05, d + 0.03, STONE);
    for (let i = 0; i < 7; i++) {
        const h = 0.14 + i * 0.145, t = i === 6 ? 0.05 : 0.022;
        box(M.plain, m, c0, y + h, d - 0.07, b - a - 0.1, t, t, c);
        for (const s of [a + 0.05, b - 0.05]) box(M.plain, m, s, y + h, d / 2 - 0.035, t, t, d - 0.07, c);
    }
    for (let i = 0, n = Math.round((b - a) / 1.2); i <= n; i++) box(M.plain, m, a + 0.05 + (b - a - 0.1) * i / n, y, d - 0.07, 0.04, 1.05, 0.04, c);
}

function houses(M, on, shade, world) {
    const pipe = (key, s, h, c = STEEL, from = 0.1, z = 0.07) => { const f = on(key); if (f) box(M.plain, f.m, s, from, z, 0.09, h - from, 0.09, rgb(c)); };
    const put = (key, mat, s, y, z, w, h, d, c) => { const f = on(key); if (f) box(M[mat], f.m, s, y, z, w, h, d, Array.isArray(c) ? c : rgb(c)); };
    // folded shutters beside the glass doors of the house by the theatre, its letter box and number
    const first = 'af595353-b1c0/0/4';
    for (const y of [3.38, 6.48]) for (const s of [3.6, 6.6]) put(first, 'plain', s, y, 0.06, 0.62, 2.15, 0.05, INK);
    put(first, 'plain', 6.45, 1.35, 0.06, 0.26, 0.4, 0.1, '#3b4145'); put(first, 'plain', 6.45, 1.95, 0.02, 0.3, 0.16, 0.03, '#3b4145');
    pipe(first, 0.1, 10, '#6b7478'); pipe('a9d6dfdf-0e27/0/5', 0.12, 6.6, '#ecebe6');
    // twin arched window in a stone frame, and the eaves of pale boards
    const twin = on('a9d6dfdf-0e27/0/5');
    if (twin) for (const s of [7.28, 7.72]) M.stone.add(new THREE.TorusGeometry(0.22, 0.06, 6, 14, Math.PI).translate(s, 2.6, 0.03), twin.m, rgb('#c2b8a8'));
    // the villa: balcony with balusters over the arched door, its little roof on a beam, lamps and stairs
    const V = on('v583232/0/3');
    if (V) {
        const m = V.m, k = rgb('#c3beb2'), c = 1.9;
        box(M.stone, m, c, 3.75, 0.65, 3.7, 0.4, 1.3, k); box(M.stone, m, c, 0.0, 0.8, 2.6, 1.0, 1.6, k);
        rail(M, m, c - 1.8, c + 1.8, 4.15, 0.95, 1.15, rgb('#efe2c8'), 'balusters');
        for (const s of [c - 1.75, c + 1.75]) { const t = m.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(s, 0, 0)); rail(M, t, 0.05, 1.15, 4.15, 0.95, 0, rgb('#efe2c8'), 'balusters'); }
        for (const s of [c - 1.7, c + 1.7]) { box(M.stone, m, s, 4.15, 1.15, 0.22, 2.3, 0.22, k); box(M.stone, m, s, 1.0, 1.15, 0.26, 2.75, 0.26, k); }
        M.stone.add(new THREE.TorusGeometry(1.35, 0.2, 6, 18, Math.PI).translate(c, 2.25, 1.15), m, k);
        const slope = new THREE.BoxGeometry(4.3, 0.12, 1.9).rotateX(0.32).translate(c, 6.75, 0.75); M.plain.add(slope, m, rgb('#9a7a62'));
        for (let i = 0; i < 12; i++) M.plain.add(new THREE.CylinderGeometry(0.09, 0.09, 1.95, 7).rotateX(Math.PI / 2 + 0.32).translate(c - 2.05 + i * 0.37, 6.84, 0.75), m, shade(rgb('#b98f70'), 0.2));
        for (let i = 0; i < 6; i++) box(M.stone, m, c, 0.83 - i * 0.17, 1.75 + i * 0.3, 2.2, 0.17, 0.3, k);
        for (const s of [c - 2.1, c + 2.15]) { box(M.plain, m, s, 2.55, 0.16, 0.18, 0.32, 0.18, BLACK); box(M.plain, m, s, 2.9, 0.1, 0.05, 0.05, 0.25, BLACK); }
    }
    // the white boxes: a dark louvred blind over the whole width upstairs, posts below
    for (const [key, s, w] of [['3208ea19-d9a4/0/0', 5.3, 9.3]]) {
        const f = on(key);
        if (f) for (let i = 0; i < 27; i++) box(M.plain, f.m, s, 3.95 + i * 0.11, -0.12, w, 0.035, 0.09, rgb('#3a3f42'));
        if (f) for (const x of [0.65, 3.8, 5.35, 6.9, 9.95]) box(M.plain, f.m, x, 3.9, -0.1, 0.07, 3.0, 0.1, rgb('#2e3234'));
    }
    for (const s of [0.5, 5.3, 10.1]) put('3208ea19-d9a4/0/0', 'plaster', s, 0, -0.2, 0.4, 3.0, 0.4, '#f3f2ee');
    // the sand-coloured house: moulding under the eaves, chimneys
    for (const [key, l] of [['c482c36e-8a9a/0/3', 10.14], ['c482c36e-8a9a/0/2', 12.42]]) for (const [y, d] of [[6.15, 0.1], [6.32, 0.22], [6.48, 0.36]]) put(key, 'plaster', l / 2, y, d / 2, l, 0.15, d, '#f2dfc2');
    for (const [s, h] of [[2.2, 1.0], [6.0, 1.0]]) { put('c482c36e-8a9a/0/2', 'plaster', s, 7.0, -1.5, 0.5, h, 0.5, '#d9c7ab'); put('c482c36e-8a9a/0/2', 'plain', s, 7.95, -1.5, 0.62, 0.12, 0.62, '#5b5450'); }
    put('a96140fd-b4ff/0/3', 'plaster', 5.0, 0.2, -0.12, 0.35, 2.4, 0.35, '#efdcbd');
    // unfinished house: grey blocks that close half of the opening upstairs, rafters under the eaves
    const five = '5da9fc23-8b4c/0/4';
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const s = 3.0 + i * 0.4 + (j % 2) * 0.2 - 0.1; if (s + 0.2 < 4.25) put(five, 'plaster', s, 4.1 + j * 0.21, 0.012, 0.385, 0.2, 0.03, shade(rgb('#bdb9b0'), 0.14)); }
    for (let i = 0; i < 8; i++) put(five, 'plain', 0.3 + i * 0.72, 5.95, 0.35, 0.13, 0.2, 0.75, '#c8b394');
    pipe(five, 0.12, 6.3, '#9ba09f');
    // garage: a grating of two leaves set back; pipes at both ends
    const gar = on('900051-garatge/0/3');
    if (gar) {
        for (let i = 0; i < 24; i++) box(M.plain, gar.m, 4.1, 0.1 + i * 0.12, -0.72, 3.5, 0.025, 0.02, rgb('#7e8485'));
        for (const s of [2.35, 4.1, 5.85]) box(M.plain, gar.m, s, 0.05, -0.7, 0.07, 2.9, 0.05, rgb('#8f9596'));
        box(M.plain, gar.m, 4.1, 1.75, -0.7, 3.5, 0.06, 0.05, rgb('#8f9596'));
    }
    pipe('900051-garatge/0/3', 6.8, 3.9, '#b4b9ba'); pipe('v910112/0/0', 0.3, 3.0, '#b4b9ba');
    // the open shelter beside it: grating over a low wall, wooden beam under corrugated sheets, metal gate between pillars
    const car = on('v910112/0/0');
    if (car) {
        box(M.plain, car.m, 1.05, 1.5, 0.03, 1.5, 1.25, 0.05, rgb('#3b3d3e'));
        for (let i = 0; i <= 12; i++) box(M.plain, car.m, 0.3 + i * 0.125, 1.5, 0.07, 0.02, 1.25, 0.02, rgb('#9aa3a5'));
        for (let i = 0; i <= 10; i++) box(M.plain, car.m, 1.05, 1.5 + i * 0.125, 0.07, 1.5, 0.02, 0.02, rgb('#9aa3a5'));
        box(M.plain, car.m, 2.9, 2.35, 0.03, 4.9, 0.55, 0.05, rgb('#4a4643')); box(M.plain, car.m, 2.9, 2.9, 0.06, 5.2, 0.16, 0.14, rgb('#8f6244'));
        for (const s of [1.95, 5.05]) box(M.plaster, car.m, s, 0, 0.08, 0.3, 2.45, 0.34, rgb('#c5baa8'));
        for (const s of [2.95, 3.95]) box(M.plain, car.m, s, 0.05, 0.03, 0.06, 2.15, 0.06, rgb('#c3cbcb'));
    }
    pipe('c57c2838-7a4d/0/4', 0.15, 3.4, '#b4b9ba'); pipe('c57c2838-7a4d/0/4', 10.75, 4.6, '#9aa0a2');
    for (const s of [5.9, 6.5, 7.1, 7.7, 8.3]) put('c57c2838-7a4d/0/4', 'plain', s, 0.05, -0.22, 0.03, 3.6, 0.02, '#6d7b82');
    // the workshop: grooves in the boxes under its eaves, a grey gutter and a pipe
    for (const [a, b] of [[3.5, 5.9], [9.8, 17.6]]) for (let s = a; s < b; s += 0.42) put('ac189ad7-1ff2/0/4', 'plain', s, 4.05, 0.755, 0.14, 0.72, 0.02, shade(rgb('#a79c89'), 0.3));
    pipe('ac189ad7-1ff2/0/4', 13.9, 4.1, '#a6abac');
    put('ac189ad7-1ff2/0/4', 'plain', 7.7, 2.3, -0.22, 3.3, 0.07, 0.04, '#7a5f4d'); put('ac189ad7-1ff2/1/0', 'plain', 7.75, 0.3, 0.02, 0.8, 1.15, 0.04, '#dde0dd');
    // the long cream house: arched doors inside the two recesses, house number, clay pipe
    const E = on('e033911e-9e65/0/0');
    if (E) {
        for (const [y, h, z] of [[0.05, 1.9, -1.07], [3.62, 1.5, -0.97]]) {
            box(M.plain, E.m, 8.85, y, z, 0.85, h, 0.05, rgb('#8a5138')); M.plain.add(new THREE.CylinderGeometry(0.425, 0.425, 0.05, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(8.85, y + h, z), E.m, rgb('#8a5138'));
        }
        box(M.plain, E.m, 9.0, 3.02, 0.02, 0.3, 0.3, 0.03, rgb('#7b4a38'));
        for (const [s, w] of [[2.95, 1.6], [6.15, 1.4], [9.0, 1.85], [12.5, 1.75]]) box(M.stone, E.m, s, 3.5, 0.06, w, 0.11, 0.18, rgb('#eadcc0'));
        for (let i = 0; i < 9; i++) M.plain.add(new THREE.CylinderGeometry(0.07, 0.085, 0.48, 9).translate(0.15, 2.5 + i * 0.46, 0.1), E.m, shade(rgb('#d9a66c')));
        box(M.plaster, E.m, E.l / 2, 6.35, 0.3, E.l, 0.22, 0.6, rgb('#e3b070'));
    }
    // the yard with the blue-black door, its rusty beam
    put('649a6fb9-0cd5/0/5', 'plain', 1.35, 3.0, 0.03, 2.5, 0.14, 0.1, '#8a6248');
    for (let i = 0; i < 16; i++) put('649a6fb9-0cd5/0/5', 'plain', 4.33 + i * 0.21, 0.05, 0.012, 0.035, 3.0, 0.03, '#223242');
    bricks(M, on('v911038/0/1'), OPEN['v911038/0/1'], shade);
    // the yellow house: white rails are in RAILS; panes of the street door, gutter, pipe
    const Y = on('687e95f0-9510/3/0');
    if (Y) {
        for (const s of [0.95, 1.75, 2.15]) box(M.plain, Y.m, s, 0.05, -0.2, 0.07, 2.75, 0.05, rgb('#a39a88'));
        for (const y of [0.05, 0.9, 2.1, 2.72]) box(M.plain, Y.m, 1.55, y, -0.2, 1.35, 0.08, 0.05, rgb('#a39a88'));
        for (const s of [1.2, 7.9]) box(M.plain, Y.m, s, 3.8, -1.26, 0.95, 2.1, 0.04, rgb('#8d5c3a'));
        box(M.plaster, Y.m, 8.9, 0, 0.012, 2.1, 1.1, 0.024, rgb('#efe2c6')); box(M.plaster, Y.m, 3.5, 0, 0.012, 2.3, 1.1, 0.024, rgb('#efe2c6'));
        box(M.plain, Y.m, Y.l - 0.1, 0.1, 0.08, 0.09, 3.0, 0.09, rgb('#c9a468'));
    }
    // iron frame on the corner for the cables of the transformer
    const T = on('687e95f0-9510/5/0');
    if (T) { for (const s of [2.1, 2.9]) box(M.plain, T.m, s, 4.9, 0.3, 0.05, 1.7, 0.05, rgb('#7c6a58')); for (const y of [5.0, 5.7, 6.5]) box(M.plain, T.m, 2.5, y, 0.3, 0.85, 0.05, 0.05, rgb('#7c6a58')); box(M.plain, T.m, 0.3, 3.9, 0.08, 0.3, 0.45, 0.16, rgb('#c8ccc8')); }
    // the gallery of the corner house: brown posts, doors with green louvres
    const G = on('1abe2bab-a9ad/1/0');
    if (G) {
        for (const s of [7.05, 10.9, 14.75]) for (const [y, h] of [[0.1, 2.85], [3.45, 2.7]]) M.plain.add(new THREE.CylinderGeometry(0.11, 0.11, h, 12).translate(s, y + h / 2, -0.05), G.m, rgb('#5f4a40'));
        for (const y of [0.2, 3.5]) for (const s of [8.6, 12.9]) { box(M.plain, G.m, s, y, -1.66, 1.05, 2.15, 0.05, rgb(SAGE)); for (let i = 1; i < 16; i++) box(M.plain, G.m, s, y + i * 0.13, -1.63, 0.95, 0.03, 0.02, rgb('#8d9f88')); }
        box(M.plaster, G.m, 3.4, 0, 0.01, 6.9, 0.85, 0.03, rgb('#b5b3ad')); box(M.plaster, G.m, 10.9, 0, 0.35, 8, 0.15, 0.9, rgb('#c9c6bd'));
        put('1abe2bab-a9ad/1/7', 'plaster', 7.77, 0, 0.01, 15.5, 0.85, 0.03, '#b5b3ad');
    }
    for (const s of [12.5, 17.1]) for (let i = 1; i < 9; i++) put('v910110/0/1', 'plain', s, 0.05 + i * 0.29, -0.17, 2.85, 0.02, 0.03, '#8f5f2c');
    // yellow porch: shutters behind the arch, clay pipe
    put('3a74f229-3c6b/1/0', 'plain', 8.0, 0.9, -1.95, 1.3, 1.7, 0.04, CHOC); put('3a74f229-3c6b/1/0', 'plain', 1.3, 0.2, -2.55, 1.1, 2.2, 0.04, CHOC);
    put('3a74f229-3c6b/0/0', 'plain', 5.6, 4.35, -1.35, 0.9, 1.3, 0.04, CHOC);
    const clay = on('3a74f229-3c6b/1/0');
    if (clay) for (let i = 0; i < 7; i++) M.plain.add(new THREE.CylinderGeometry(0.065, 0.08, 0.5, 9).translate(9.65, 0.3 + i * 0.47, 0.1), clay.m, shade(rgb('#c07a4c')));
    // grey house: dark shutters folded back beside the windows, small vents of brick
    const D = '58e449c9-de70/1/4';
    for (const s of [2.5, 8.1]) for (const e of [-1, 1]) { put(D, 'plain', s + e * 0.93, 4.9, 0.05, 0.6, 1.25, 0.05, '#4a4e56'); for (let i = 1; i < 10; i++) put(D, 'plain', s + e * 0.93, 4.9 + i * 0.12, 0.08, 0.52, 0.03, 0.015, '#363a41'); }
    for (const s of [4.2, 6.5]) put(D, 'plain', s, 6.7, 0.005, 0.18, 0.25, 0.02, '#c98a62');
    for (let i = 0; i < 9; i++) put(D, 'plain', 6.63 + i * 0.28, 0.05, -0.27, 0.025, 3.2, 0.02, '#838f8f');
    pipe(D, 0.12, 7.4, '#9da3a3');
    // the last house: wooden window over the recessed door, a foot of stone
    const L = on('834827cd-6ddb/0/0');
    if (L) {
        box(M.plain, L.m, 8.1, 3.78, -0.33, 1.55, 2.05, 0.02, GLASS);
        for (const s of [7.37, 8.1, 8.83]) box(M.plain, L.m, s, 3.75, -0.28, 0.1, 2.1, 0.08, rgb('#c99347')); for (const y of [3.75, 4.55, 5.75]) box(M.plain, L.m, 8.1, y, -0.28, 1.55, 0.1, 0.08, rgb('#c99347'));
        box(M.plain, L.m, 8.1, 0.3, -1.26, 1.0, 2.2, 0.05, rgb('#b88346')); box(M.stone, L.m, 3.6, 0, 0.015, 7.2, 0.75, 0.03, rgb('#dfb78e')); box(M.stone, L.m, 10.35, 0, 0.015, 2.8, 0.75, 0.03, rgb('#dfb78e'));
        for (let i = 0; i < 2; i++) box(M.stone, L.m, 8.1, 0.12 - i * 0.14, 0.15 + i * 0.3, 1.6, 0.15, 0.3, rgb('#bfa888')); box(M.plain, L.m, 6.5, 0.1, 0.08, 0.09, 6.4, 0.09, rgb('#d8d2c4'));
    }
}

// Hollow bricks, pale and pink, on the two upper floors of the unfinished house
function bricks(M, f, holes, shade) {
    if (!f) return;
    const W = 0.33, H = 0.2, tones = ['#dbb091', '#d2a486', '#e4c2a2', '#cd9c80'].map(c => rgb(c));
    for (const [lo, hi] of [[3.56, 5.98], [6.27, 7.15], [7.15, 9.6]]) for (let y = lo, j = 0; y < hi - 0.05; y += H, j++) for (let s = (j % 2) * W / 2 - W / 2; s < f.l; s += W) {
        const a = Math.max(0, s), b = Math.min(f.l, s + W), c = y + H / 2;
        if (b - a < 0.05 || holes.some(([, m, h, w, k]) => b > m - w / 2 && a < m + w / 2 && c > h && c < h + k)) continue;
        box(M.plain, f.m, (a + b) / 2, y, 0.014, b - a - 0.018, Math.min(H, hi - y) - 0.018, 0.03, shade(tones[Math.floor(Math.abs(Math.sin(j * 37.7 + s * 91.3)) * 3.99)], 0.14));
    }
}

// Pieces of a line of points, each about `step` long, as the matrix of a wall with its foot on the ground
function* pieces(world, line, step) {
    for (let i = 0; i + 1 < line.length; i++) {
        const a = flat(line[i]), b = flat(line[i + 1]), n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), on = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        for (let k = 0; k < n; k++) { const p = on(k / n), q = on((k + 1) / n); yield { ...between(p, q, world.height((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)), p, q, k, n }; }
    }
}

function gardens(world, M, shade, r) {
    const iron = (line, base, high, c = BLACK) => {
        for (const { m, l } of pieces(world, line, 2.4)) {
            for (const y of [base + 0.1, base + high - 0.15]) box(M.plain, m, l / 2, y, 0, l, 0.04, 0.04, c);
            for (let i = 0, n = Math.round(l / 0.15); i < n; i++) box(M.plain, m, l * (i + 0.5) / n, base, 0, 0.022, high, 0.022, c);
        }
    };
    const pillar = (x, n, w, h, mat, c, turn = 0.28) => {
        const m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, world.height(x, -n), -n);
        box(M[mat], m, 0, -0.3, 0, w, h + 0.3, w, c); box(M.stone, m, 0, h, 0, w + 0.16, 0.12, w + 0.16, shade(rgb('#d8c6a4')));
    };
    // the low stone walls of the villa and of the garden of the mill with their black railings, and the gates between stone pillars
    for (const line of [VILLA, MILL]) iron(line, 0.95, 0.95);
    for (const [a, b] of [[[263.9, -69.87], [265.66, -75.7]], [[260.39, -58.27], [259.85, -56.4]]]) gardenWall(world, M.rubble, flat(a), flat(b), 0.05, 0.3, rgb('#cdb898'));
    for (const [x, n] of [[263.9, -69.87], [264.75, -72.7], [265.66, -75.7], [267.1, -80.5], [268.55, -85.3], [269.9, -89.8]]) pillar(x, n, 0.55, 2.1, 'rubble', rgb('#d9c29a'));
    iron([[263.9, -69.87], [264.75, -72.7], [265.66, -75.7]], 0.05, 1.85, rgb('#2f3330'));
    // the white house: upright white fins, a smooth gate, a low wall
    for (const { m, l } of pieces(world, WHITE, 3)) {
        for (let i = 0, n = Math.round(l / 0.3); i < n; i++) { const s = l * (i + 0.5) / n; M.plain.add(new THREE.BoxGeometry(0.07, 2.0, 0.28).rotateY(0.5).translate(s, 1.02, 0), m, shade(rgb('#f4f2ec'), 0.05)); }
        box(M.plaster, m, l / 2, -0.3, 0, l, 0.36, 0.3, rgb('#dcd9d1'));
    }
    for (const { m, l } of pieces(world, [[277.3, -114.6], [278.35, -118.1]], 9)) { box(M.plain, m, l / 2, 0.05, 0, l, 1.85, 0.08, rgb('#f1efe9')); box(M.plain, m, l / 2, 0.05, 0.045, 0.015, 1.85, 0.01, rgb('#c9c7c0')); }
    // the sand-coloured house: screens of reeds over a low rendered wall between pillars, a grey sliding gate
    const sand = rgb('#e6cba4');
    for (const { m, l, p, k } of pieces(world, SAND, 3.9)) {
        for (let s = 0.06; s < l; s += 0.11) box(M.plain, m, s, 0.95, -0.06, 0.1, 1.0 + r() * 0.12, 0.03, shade(rgb('#8f7c68'), 0.35));
        pillar(p[0], -p[1], 0.4, 2.15, 'plaster', sand); if (!k) box(M.plain, m, 0.9, 0.3, 0.13, 0.95, 0.65, 0.03, rgb(PINE));
    }
    pillar(278.71, -118.61, 0.45, 2.2, 'plaster', sand);
    for (const { m, l } of pieces(world, [[278.71, -118.61], [279.69, -121.69]], 9)) { box(M.plain, m, l / 2, 0.06, 0, l, 1.75, 0.05, rgb('#a9b0ae')); for (let i = 0; i < 5; i++) box(M.plain, m, l * (i + 0.5) / 5, 0.1, 0.03, 0.03, 1.65, 0.02, rgb('#8b9391')); }
    // the field: wire over a wall of blocks
    for (const { m, l } of pieces(world, FIELD, 3.2)) {
        box(M.plain, m, 0, 1.7, 0, 0.05, 1.2, 0.05, STEEL);
        for (const y of [1.95, 2.3, 2.6, 2.85]) box(M.plain, m, l / 2, y, 0, l, 0.012, 0.012, STEEL);
    }
    // poles at the corners of the street
    for (const [x, n, h, c] of [[271.9, -93.2, 8.2, '#8a7a66'], [273.6, -104.6, 8.6, '#c2b9a8']]) { const y = world.height(x, -n); M.plain.prism(x, y - 0.3, -n, 0.16, 0.1, h, 8, 1, rgb(c)); box(M.plain, new THREE.Matrix4().makeRotationY(0.28).setPosition(x, y, -n), 0, h - 0.9, 0, 0.9, 0.07, 0.07, rgb('#6e6a64')); }
}

function plants(world, group, materials, r) {
    const z = list => list.map(([x, n, ...more]) => [x, -n, ...more]);
    group.add(araucaria(world, [260.3, 50.4, 3.6, 14.5], materials));
    group.add(crowns(world, z([[277.5, -87.6, 2.0, 5.2], [280.5, -84.5, 2.1, 5.3]]), '#8c9b7c', materials));
    group.add(palmTrees(world, z([[271.3, -72.8, 8.4], [276.0, -69.2, 4.2]]), materials));
    group.add(shrubs(world, z([[262.3, -58.6, 0.9], [264.0, -64.4, 1.0], [267.0, -71.3, 1.3], [268.6, -74.5, 1.2], [285.5, -131.6, 1.3], [284.4, -128.4, 1.1]]), materials));
    // clipped hedges behind the railing of the mill and beside the sand-coloured house
    const G = new Mesher();
    for (const { p, q } of pieces(world, [[267.0, -76.2], [271.1, -89.6]], 3.4)) gardenWall(world, G, p, q, 2.2 + r() * 0.35, 1.1, rgb('#46603a'));
    for (const { p, q } of pieces(world, [[281.4, -122.2], [282.6, -126.6]], 9)) gardenWall(world, G, p, q, 3.3, 1.5, rgb('#4f6b3c'));
    group.add(G.mesh(materials.leaves));
}

// Two rows of tiles on the yard wall between the garage and the corner house
function coping(world, M, shade) {
    for (const { m, l } of pieces(world, [[249.24, -21.23], [250.66, -26.32]], 9)) for (let i = 0, n = Math.round(l / 0.24); i < n; i++) {
        M.plain.add(new THREE.CylinderGeometry(0.1, 0.12, 0.55, 7, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(-Math.PI / 2).rotateX(0.3).translate(l * (i + 0.5) / n, 2.68, 0.05), m, shade(rgb('#b08a6c'), 0.3));
    }
}
