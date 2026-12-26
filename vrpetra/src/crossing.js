// Between Petra and Bonany, which are almost 3 km apart with nothing to walk on between them: the button on the screen,
// signposts that one can tap, or look at in VR, the map with both places, and Petra as it is drawn from the hill.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { WALLS } from './houses.js';
import { onLanguage, t } from './lang.js';

const $ = id => document.getElementById(id);
const WOOD = rgb('#6b4426'), NEAR = 8;
// Where the signposts stand, and the place that each one points to
const POSTS = [{ x: -0.6, z: 13.4, up: true }, { x: -2105.2, z: 2172.4 }, { x: -2128.7, z: 2189.1 }];
const _p = new THREE.Vector3();

function plank(text) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 512; c.height = 128;
    g.fillStyle = '#2c6b48'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#f7efdc'; g.lineWidth = 6; g.strokeRect(9, 9, 494, 110);
    g.fillStyle = '#f7efdc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 74px Georgia, serif'; g.fillText(text, 256, 68, 460);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const face = new THREE.MeshLambertMaterial({ map: t }), wood = new THREE.MeshLambertMaterial({ color: '#6b4426' });
    return new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.05), [wood, wood, wood, wood, face, face]);
}

export class Crossing {
    constructor(app, there, back) {
        Object.assign(this, { app, there, back });             // numbers of the two places
        const { world, scene } = app;
        this.posts = POSTS.map(p => {
            const g = new THREE.Group(), pole = new Mesher(), sign = plank(p.up ? 'Bonany →' : '← Petra');
            pole.prism(0, -0.3, 0, 0.05, 0.045, 2.75, 8, 1, WOOD, 0, true);
            sign.position.set(0, 2.1, 0.07);
            g.add(pole.mesh(app.materials.plain), sign);
            g.position.set(p.x, world.floor(p.x, p.z), p.z);
            const from = p.up ? [-7.5, 15] : p === POSTS[1] ? [-2100.5, 2171.2] : [-2122.4, 2187.4];    // where most people see it from
            g.rotation.y = Math.atan2(from[0] - p.x, from[1] - p.z);
            g.traverse(o => { o.castShadow = true; });
            world.addCircle(p.x, p.z, 0.15);
            scene.add(g);
            return g;
        });
        this.town = village(world, app.houses, app.materials);
        scene.add(this.town);
        $('b-cross').onclick = () => { this.go(); app.lock(); };
        $('m-wide').onclick = () => { app.wide = !app.wide; this.words(); app.shops.open(); };
        this.words();
        onLanguage(() => this.words());
    }

    get away() { return this.app.world.site.covers(this.app.pos.x, this.app.pos.z); }
    get text() { return t(this.away ? 'Back to Petra' : 'Go to Bonany'); }

    words() {
        if ($('b-cross').textContent !== this.text) $('b-cross').textContent = this.text;
        const wide = this.app.wide ? t('Only {place}', { place: this.away ? 'Bonany' : 'Petra' }) : t('Petra and Bonany');
        if ($('m-wide').textContent !== wide) $('m-wide').textContent = wide;
    }

    go(place = this.away ? this.back : this.there) {
        const { app } = this, move = () => { app.goTo(place); this.words(); };
        app.toggleMap(false);
        if (app.inVR) { move(); return; }
        $('veil').classList.add('on');
        setTimeout(() => { move(); $('veil').classList.remove('on'); }, 260);
    }

    // The signpost beside the visitor, or nothing
    beside(pos) { return this.posts.find(g => Math.hypot(g.position.x - pos.x, g.position.z - pos.z) < NEAR); }

    // A tap at x, y from -1 to 1: was it on a signpost?
    pick(x, y) {
        const ray = new THREE.Raycaster(), { pos, camera } = this.app;
        ray.setFromCamera(new THREE.Vector2(x, y), camera);
        const hit = this.posts.some(g => Math.hypot(g.position.x - pos.x, g.position.z - pos.z) < 16 && ray.ray.distanceToPoint(_p.copy(g.position).setY(g.position.y + 2.1)) < 0.5);
        if (hit) this.go();
        return hit;
    }

    // ------------------------------------------------------------ the map with both
    get area() { return { cx: -960, cz: 1010, half: 1800 }; }

    // The photos of the surroundings, loaded when the map is opened for the first time
    photos() {
        if (this.images) return this.images;
        const { x, z, wide } = this.app.world.site;
        this.images = [['hills', 0, 0, 5000, 0.5], ['around', 0, 0, 1800, 1], ['bonany_wide', x, z, wide, 1]].map(([name, cx, cz, half, part]) => {
            const image = new Image();
            image.src = `./data/${name}.jpg`;
            return { image, cx, cz, half, part };
        });
        return this.images;
    }

    marks() {
        const { cx, cz, half } = this.area, s = this.app.world.site;
        return [['Petra', 0, 40, this.back], ['Bonany', s.x, s.z, this.there]].map(([name, x, z, place]) => ({ name, place, u: ((x - cx) / half + 1) / 2, v: ((z - cz) / half + 1) / 2 }));
    }

    draw(g, size) {
        const { cx, cz, half } = this.area, S = size / (2 * half);
        for (const { image: i, cx: a, cz: b, half: h, part } of this.photos()) {
            if (i.complete && i.naturalWidth) g.drawImage(i, 0, 0, i.naturalWidth * part, i.naturalHeight, (a - h - cx + half) * S, (b - h - cz + half) * S, 2 * h * S, 2 * h * S);
        }
        const f = Math.max(size / 22, 15);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${f}px Georgia, serif`;
        for (const m of this.marks()) {
            const x = m.u * size, y = m.v * size, w = g.measureText(m.name).width + f * 1.4, top = y - f * 2.9, mid = Math.min(x, size * 0.735);        // clear of the cross that closes the map
            g.strokeStyle = '#fff6e0'; g.lineWidth = f * 0.14;
            g.beginPath(); g.arc(x, y, f * 0.42, 0, 7); g.fillStyle = '#b5532f'; g.fill(); g.stroke();
            g.beginPath(); g.moveTo(x, y - f * 0.45); g.lineTo(x, top + f * 1.8); g.stroke();
            g.beginPath(); g.roundRect(mid - w / 2, top, w, f * 1.8, f * 0.4); g.fillStyle = '#2c6b48'; g.fill(); g.stroke();
            g.fillStyle = '#fff'; g.fillText(m.name, mid, top + f * 0.95);
        }
    }

    // A tap on that map goes to the nearer of the two places. The one where the visitor is already just closes it.
    choose(u, v) {
        const [m] = this.marks().sort((a, b) => Math.hypot(a.u - u, a.v - v) - Math.hypot(b.u - u, b.v - v));
        if ((m.place === this.there) === this.away) this.app.toggleMap(false); else this.go(m.place);
    }
}

// All houses of Petra as plain blocks with the measured heights and roof colours, in one piece: enough from 3 km away
function village(world, houses, materials) {
    const M = new Mesher(), grey = rgb('#b0a294');
    for (const b of world.data.buildings) {
        const wall = b.k ? '#d8be9e' : WALLS[houses.style(b).wall]?.color || '#d9c4a2', c = rgb(wall);
        for (const v of b.v) {
            const pts = v.pts.map(([x, z]) => new THREE.Vector2(x, -z));
            if (pts.length < 3) continue;
            if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
            const g = Math.min(...pts.map(p => world.height(p.x, -p.y))), top = v.t === undefined ? g + (v.tall || 6) : v.t / 100;
            pts.forEach((a, i) => { const d = pts[(i + 1) % pts.length]; M.quad([a.x, g - 0.5, -a.y], [d.x, g - 0.5, -d.y], [d.x, top, -d.y], [a.x, top, -a.y], [0, 0], [1, 0], [1, 1], [0, 1], c); });
            const roof = v.q ? rgb(`#${v.q}`) : grey;
            for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) M.tri(...t.map(k => [pts[k].x, top, -pts[k].y]), [0, 0], [1, 0], [0, 1], roof);
        }
    }
    const m = M.mesh(materials.far, false);
    m.receiveShadow = false;
    m.visible = false;
    return m;
}
