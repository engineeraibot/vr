// Awnings and lettering of the bars, shops and banks, listed in data/fronts.json:
// { "house": id, "face": "N|E|S|W", "kind": "awning|sign", "text", "color", "ink", "at": 0..1, "y": metres }
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { textAtlas } from './textures.js';

export function buildFronts(world, houses, materials) {
    const group = new THREE.Group();
    const list = world.fronts.filter(f => houses.byId.has(f.house));
    if (!list.length) return group;
    const atlas = textAtlas(list);
    const A = new Mesher(), T = new Mesher(), P = new Mesher();
    const white = [1, 1, 1], iron = [0.6, 0.6, 0.58];
    list.forEach((f, i) => {
        const b = houses.byId.get(f.house);
        const [v, e] = houses.doorEdge(b, f.face);
        const p = v.pts[e], q = v.pts[(e + 1) % v.pts.length];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, nx = -uz, nz = ux;
        const [v0, v1] = atlas.v(i);
        const awning = f.kind === 'awning';
        const h = awning ? 0.34 : 0.46, w = Math.min(l - 0.3, f.width || (awning ? 10 : h * 1024 / 96));
        const s = Math.min(Math.max(l * (f.at ?? 0.5), w / 2 + 0.1), l - w / 2 - 0.1);
        const gy = world.height(p[0] + ux * s, p[1] + uz * s);
        const at = (d, y, o) => [p[0] + ux * d + nx * o, gy + y, p[1] + uz * d + nz * o];
        // The lettering keeps its proportions; the rest of a wide board repeats the plain edge colour.
        const text = (y, o) => {
            const tw = Math.min(w, h * 1024 / 96) / 2, u = tw * 96 / h / 1024, col = rgb(f.color);
            T.quad(at(s - tw, y, o), at(s + tw, y, o), at(s + tw, y + h, o), at(s - tw, y + h, o), [0.5 - u, v0], [0.5 + u, v0], [0.5 + u, v1], [0.5 - u, v1], white);
            for (const k of [-1, 1]) {
                const a = k < 0 ? s - w / 2 : s + tw, z = k < 0 ? s - tw : s + w / 2;
                if (z - a > 0.02) A.quad(at(a, y, o), at(z, y, o), at(z, y + h, o), at(a, y + h, o), [0, 0], [0, 0], [0, 0], [0, 0], col);
            }
        };
        if (!awning) { text(f.y ?? 3.0, 0.07); return; }
        const out = f.depth || 2.2, y = f.y ?? 3.0, col = rgb(f.color), a = s - w / 2, z = s + w / 2, O = [0, 0];
        A.quad(at(a, y - 0.55, out), at(z, y - 0.55, out), at(z, y, 0.05), at(a, y, 0.05), O, O, O, O, col);
        A.tri(at(a, y, 0.05), at(a, y - 0.55, 0.05), at(a, y - 0.55, out), O, O, O, col);
        A.tri(at(z, y, 0.05), at(z, y - 0.55, out), at(z, y - 0.55, 0.05), O, O, O, col);
        text(y - 0.55 - h, out);
        for (const d of [a + 0.05, z - 0.05]) {
            const m = at(d, -0.2, out);
            P.prism(m[0], m[1], m[2], 0.03, 0.03, y - 0.35, 6, 1, iron);
            world.addCircle(m[0], m[2], 0.08);
        }
    });
    if (!A.empty) group.add(A.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    if (!P.empty) group.add(P.mesh(materials.plain));
    group.add(T.mesh(new THREE.MeshLambertMaterial({ map: atlas.texture }), false));
    return group;
}
