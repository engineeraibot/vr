// What stands in the open air: under the arches, in the courtyard and round the pool, and the pool itself. After the photos of the
// hotel's website.
import * as THREE from 'three';
import { rgb } from '../../vrpetra/src/build.js';
import { WHITE } from './finishes.js';
import { BASIN, F1, G, LOGGIA, PATIO, POOL, RIM, YARD, at } from './frame.js';
import { LINEN, REDIRON, banana, bigPalm, bistro, cafeChair, cushion, gardenChair, lion, pot, potted, rattanChair, rounded, spider, tableLamp, tucked, umbrella } from './furniture.js';

const W = [1, 1, 1], OLDWOOD = rgb('#b59468'), P = Math.PI;
const spiderPot = (R, r = 0.42) => potted(R, 0.15, 0.2, y => spider(R, y, r));

export function furnish(H, group) {
    arcade(H); yard(H); round(H, group);
}

function arcade(H) {
    const { Y } = H, [,, z1, z0] = LOGGIA, hi = F1 - 1;
    Y.frame();
    // three lamps of ribbed glass on ropes
    for (const x of [6.1, 9.2, 12.35]) Y.put(x, G + 2.45, -12.3, 0, () => { Y.rod('plain', 0, 0.42, 0, 0.02, 0.02, 0.85, rgb('#c2a368'), 8); Y.ball(0, 0.52, 0, 0.05, rgb('#c2a368'), 1, 1.6, 1); Y.lathe('plain', 0, 0, 0, [[0.2, 0], [0.17, 0.05], [0.14, 0.2], [0.12, 0.34], [0.07, 0.42], [0.02, 0.45]], rgb('#e9dfc4'), 18); Y.ball(0, 0.12, 0, 0.06, [1, 0.92, 0.7], 1, 1, 1, 'glowplain'); });
    // plants on the low walls
    for (const x of [5.15, 6.05, 6.95, 11.6, 12.5, 13.3]) Y.put(x, G + 0.5, z1 + 0.22, x, () => tucked(Y, [-0.42, 0.42, -0.42, 0.42], () => spiderPot(Y, 0.42)));
    // south end: a bench along the wall with small marble tables and their lamps
    Y.box('wall', 12.2, G, z0 - 0.24, 3.2, 0.42, 0.46, WHITE); rounded(Y, 'cloth', 12.2, G + 0.42, z0 - 0.25, 3.15, 0.09, 0.44, LINEN, 0.03); H.block(12.2, z0 - 0.24, 3.2, 0.5, undefined, hi);
    for (const x of [11.3, 12.55]) { Y.put(x, G, z0 - 0.88, 0, () => { bistro(Y, 0.31); tableLamp(Y, 0.75); }); Y.put(x, G, z0 - 1.55, P, () => cafeChair(Y)); H.block(x, z0 - 1.1, 0.6, 1.2, undefined, hi); }
    for (const x of [5.4, 6.9]) { Y.put(x, G, -11.6, 0, () => { bistro(Y, 0.33); tableLamp(Y, 0.75); }); Y.put(x - 0.1, G, -10.98, 0, () => cafeChair(Y)); Y.put(x + 0.1, G, -12.25, P, () => cafeChair(Y)); H.block(x, -11.6, 0.7, 1.5, undefined, hi); }
    Y.put(7.75, G, -12.75, P / 2 + 2.4, () => gardenChair(Y)); H.block(7.75, -12.75, 0.7, 0.7, undefined, hi);
    Y.put(8.05, G, z0 - 0.32, 0, () => potted(Y, 0.18, 0.26, y => banana(Y, y, 1.25, 8))); H.block(8.05, z0 - 0.32, 0.4, 0.4, undefined, hi);
}

function yard(H) {
    const { Y } = H, x1 = PATIO[1], y = YARD;
    Y.frame();
    for (const [x, z] of [[5.95, -15.75], [9.25, -16.35], [12.35, -15.75]]) { Y.put(x, y, z, 0.02, () => umbrella(Y, 3.05)); H.block(x, z, 0.55, 0.55); }
    // the well against the south wall: a block of worn stone with a plant on it, and a long trough beside it
    const z = -19.75; Y.box('aged', x1 - 0.42, y, z - 0.35, 0.84, 0.98, 0.95, W, 0, 5); Y.box('sand', x1 - 0.43, y + 0.98, z - 0.35, 0.9, 0.12, 1.02, W, 0, 1.6);
    Y.box('aged', x1 - 0.34, y, z + 0.98, 0.68, 0.72, 1.7, [0.95, 0.94, 0.92], 0, 5); Y.box('sand', x1 - 0.36, y + 0.72, z + 0.98, 0.74, 0.07, 1.76, W, 0, 1.6); Y.put(x1 - 0.4, y + 1.1, z - 0.35, 0, () => tucked(Y, [-0.5, 0.36, -0.5, 0.5], () => spiderPot(Y, 0.5))); H.block(x1 - 0.42, z + 0.45, 0.9, 2.8);
    // tall plants like bananas beside the doors to the old kitchen
    for (const [x, q, h, room] of [[x1 - 0.42, -18.4, 1.9, [-0.9, 0.36, -0.35, 0.5]], [x1 - 0.42, -21.3, 1.8, [-0.9, 0.36, -0.4, 0.6]], [x1 - 0.42, -23.35, 1.7, [-0.9, 0.36, -0.5, 0.45]]]) { Y.put(x, y, q, 0, () => tucked(Y, room, () => potted(Y, 0.24, 0.34, t => banana(Y, t, h, 9)))); H.block(x, q, 0.5, 0.5); }
    // armchairs of grey cords in small groups
    const seat = (x, q, t, two) => { Y.put(x, y, q, t, () => gardenChair(Y, two)); H.block(x, q, two ? 1 : 0.8, two ? 1 : 0.8); };
    for (const [x, q, t] of [[13.0, -16.0, -P / 2 - 0.3], [11.5, -21.0, -P / 2 + 0.2], [11.3, -22.4, -P / 2 - 0.2], [10.3, -21.9, P * 0.9], [9.1, -21.95, P * 1.06], [7.8, -21.9, P * 0.95], [5.25, -16.6, P / 2 + 0.2], [5.2, -17.75, P / 2 - 0.1], [10.8, -17.9, -2.4], [7.5, -17.9, 2.5]]) seat(x, q, t + (q < -21.8 ? P : 0));
    for (const [x, q] of [[11.6, -18.6], [6.4, -17.4]]) { Y.put(x, y, q, 0, () => { Y.rod('plain', 0, 0, 0, 0.24, 0.24, 0.02, rgb('#8f877a'), 18); Y.rod('plain', 0, 0, 0, 0.03, 0.03, 0.42, rgb('#8f877a'), 8); Y.rod('plain', 0, 0.42, 0, 0.3, 0.3, 0.025, rgb('#a9a294'), 22); }); H.block(x, q, 0.4, 0.4); }
}

function round(H, group) {
    const { Y } = H, [x0, x1, z1, z0] = POOL, [a, b, c, d] = BASIN, R = RIM, o = 20.52;
    Y.frame();
    // edge of terracotta round the water
    for (const [p, q, r, s] of [[20.95, x1, d, z0], [20.95, x1, z1, c], [b, x1, c, d], [20.95, a, c, d]]) Y.level('clay', p, q, r, s, R, W, 1.2);
    Y.frame(); for (const [x, z, w, h] of [[(a + b) / 2, d + 0.06, b - a + 0.24, 0.13], [(a + b) / 2, c - 0.06, b - a + 0.24, 0.13], [a - 0.06, (c + d) / 2, 0.13, d - c], [b + 0.06, (c + d) / 2, 0.13, d - c]]) Y.box('plain', x, R - 0.03, z, w, 0.045, h, rgb('#d8a583'));
    Y.wall('clay', [20.95, z1], [20.95, z0], G, R, W, { k: 1.2 }); Y.frame(); Y.box('clay', 20.82, G, z0 - 0.62, 0.27, 0.22, 1.24, W, 0, 1.2);
    // the bench between the strip and the water, long white cushions, blue striped rolls
    Y.box('wall', (o + a) / 2, G, (z1 + d) / 2 + 0.1, a - o - 0.02, R - G + 0.02, d - z1 - 0.2, WHITE);
    for (const z of [-12.3, -13.75, -15.1]) rounded(Y, 'cloth', (o + a) / 2 - 0.03, R + 0.02, z, a - o - 0.12, 0.1, 1.38, rgb('#f3efe6'), 0.03);
    for (const [z, col] of [[-12.0, '#e9ece8'], [-13.0, '#eceae4'], [-14.6, '#dfe5e6']]) cushion(Y, 20.95, R - 0.03, z, 0.5, rgb(col), -1.25, 0.6 + z);
    Y.put(20.95, R + 0.13, -13.75, 0.3, () => { Y.lathe('weave', 0, 0, 0, [[0.2, 0], [0.32, 0.08], [0.3, 0.08], [0.18, 0.02], [0, 0.02]], rgb('#c9a166'), 18); for (const e of [-1, 0, 1]) { const g = new THREE.CylinderGeometry(0.075, 0.075, 0.55, 12).rotateX(P / 2).translate(e * 0.13, 0.14 + (e ? 0 : 0.09), 0); Y.add('plain', g, rgb('#2f6da8')); for (let i = 0; i < 4; i++) Y.add('plain', new THREE.CylinderGeometry(0.077, 0.077, 0.06, 12).rotateX(P / 2).translate(e * 0.13, 0.14 + (e ? 0 : 0.09), -0.2 + i * 0.135), rgb('#f1f2ee')); } });
    Y.put(20.9, R + 0.1, -15.62, 0, () => cushion(Y, 0, 0, 0, 0.44, rgb('#d7dde0'), -0.2));
    H.block((o + 20.95) / 2 + 0.1, (z1 - 11.35) / 2, 0.6, -11.35 - z1);
    // the corner bench with its old table and lamps
    Y.box('wall', 19.85, G, z1 + 0.25, 1.3, 0.44, 0.5, WHITE); rounded(Y, 'cloth', 19.85, G + 0.44, z1 + 0.26, 1.28, 0.08, 0.46, LINEN, 0.02); Y.box('wall', x0 + 0.22, G, -14.85, 0.44, 0.44, 1.7, WHITE); rounded(Y, 'cloth', x0 + 0.23, G + 0.44, -14.85, 0.42, 0.08, 1.68, LINEN, 0.02);
    Y.put(19.98, G, -14.95, P / 2, () => { bistro(Y, 0.3, { square: 1.05, top: OLDWOOD, iron: REDIRON }); Y.put(0.22, 0, 0.1, 0, () => tableLamp(Y, 0.765, 0.38)); }); H.block(19.75, -14.95, 1.1, 1.9);
    Y.put(19.54, G, -11.2, P / 2, () => { bistro(Y, 0.3, { top: OLDWOOD, iron: REDIRON }); tableLamp(Y, 0.75, 0.36); }); H.block(19.5, -11.2, 0.5, 0.5);
    // the basin: tiles in cream and blue
    const deep = R - 1.35; Y.level('chequer', a, b, c, d, deep, [0.9, 1, 1.05], 1.2);
    for (const [p, q] of [[[a, d], [a, c]], [[b, c], [b, d]], [[a, c], [b, c]], [[b, d], [a, d]]]) Y.wall('chequer', p, q, deep, R, W, { k: 1.2 });
    // the fountain on the rubble wall: a block of the same tiles, water falls from its edge, two lions lie on top
    const f0 = 22.0, f1 = 24.1, m = (f0 + f1) / 2, top = R + 0.92; Y.frame(); Y.box('wall', m, R - 0.02, (z1 + c) / 2, f1 - f0, top - R + 0.02, c - z1 - 0.01, rgb('#dcc3a3')); Y.wall('chequer', [f0, c + 0.004], [f1, c + 0.004], R - 0.3, top, W, { k: 1.2 });
    Y.frame(); Y.box('clay', m, top, (z1 + c) / 2 + 0.03, f1 - f0 + 0.14, 0.06, c - z1 + 0.1, W, 0, 1.2);
    Y.put(m - 0.35, top + 0.06, -15.58, P / 2 - 0.35, () => lion(Y, true)); Y.put(m + 0.4, top + 0.06, -15.58, 0.35, () => lion(Y));
    const fall = new THREE.MeshPhongMaterial({ color: '#dff1f3', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, shininess: 60 }), water = new THREE.MeshPhongMaterial({ color: '#2f9fbd', transparent: true, opacity: 0.42, shininess: 110, specular: '#cfe6ea' });
    const w = new THREE.Mesh(new THREE.PlaneGeometry(b - a, d - c).rotateX(-P / 2).translate((a + b) / 2, R - 0.09, (c + d) / 2), water), s = new THREE.PlaneGeometry(1.35, 1, 40, 8), q = s.attributes.position;
    for (let i = 0; i < q.count; i++) { const v = 0.5 - q.getY(i), x = q.getX(i); q.setXYZ(i, m + x * (1 - 0.06 * v) + 0.01 * Math.sin(v * 30 + x * 9), top + 0.02 - v * v * (top - R + 0.1), c + 0.03 + 0.42 * v + 0.012 * Math.sin(x * 55)); }
    s.computeVertexNormals(); group.add(w, new THREE.Mesh(s, fall));
    H.block((a + b) / 2, (c + d) / 2, b - a, d - c, G - 1);
    // palms in the two corners towards the bank, a low green sofa on the deck
    Y.put(26.72, R, -15.62, 0, () => tucked(Y, [-1.7, 0.2, -0.2, 1.6], () => bigPalm(Y, 2.0, 1.25, 0.2))); Y.put(26.6, R, -10.4, 0, () => tucked(Y, [-1.4, 0.42, -1.2, 0.4], () => bigPalm(Y, 1.9, 1.0, 0.24))); H.block(26.6, -10.4, 0.55, 0.55);
    Y.put(23.8, R, -10.5, P, () => { const g = rgb('#7f8468'); rounded(Y, 'cloth', 0, 0.02, 0, 2.3, 0.3, 0.85, g, 0.05); rounded(Y, 'cloth', 0, 0.3, -0.33, 2.3, 0.3, 0.2, g, 0.05); for (const e of [-0.7, 0.7]) cushion(Y, e, 0.32, -0.1, 0.44, LINEN, -0.4, e * 0.3); }); H.block(23.8, -10.45, 2.35, 0.8);
    for (const [x, t] of [[22.2, P + 0.3]]) { Y.put(x, R, -10.42, t, () => rattanChair(Y, true)); H.block(x, -10.4, 0.5, 0.5); }
    // two pots with tall leaves beside the main door
    const [p, r] = [[6.15, 0.36], [9.6, 0.36]]; for (const [x, z] of [p, r]) { const y = H.world.height(...at(x, z)) + 0.1; Y.put(x, y, z, x, () => { pot(Y, 0.2, 0.46, rgb('#c89a6a')); banana(Y, 0.42, 1.15, 8); }); H.block(x, z, 0.42, 0.42); }
}
