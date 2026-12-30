// Change a house while standing in front of it: floors, wall, shutters, door and roof.
// Changes are kept in this browser; "Download" gives the file to put in data/overrides.json.
import * as THREE from 'three';
import { DOORS, SHUTTERS, WALLS } from './houses.js';
import { onLanguage, t } from './lang.js';

const KEY = 'petra.overrides';
const LABELS = {
    door: 'Wooden door', persiana: 'Shuttered door', portal: 'Painted arched doorway', portalWood: 'Wooden arched doorway', garage: 'Garage', shop: 'Shop window',
    glassDoor: 'Glazed door', shopArch: 'Shop in a stone arch',
};

export class Editor {
    constructor(app) {
        this.app = app;
        this.active = false;
        this.house = null;
        this.saved = { ...app.world.overrides };       // what the file in the project says
        // The browser keeps only the houses that differ from that file.
        try {
            for (const [id, o] of Object.entries(JSON.parse(localStorage.getItem(KEY)) || {})) {
                if (o) app.world.overrides[id] = o; else delete app.world.overrides[id];
            }
        } catch { /* start clean */ }
        this.panel = document.getElementById('editor');
        this.outline = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff5a1f, depthTest: false, transparent: true }));
        this.outline.renderOrder = 10;
        this.outline.frustumCulled = false;
        this.outline.visible = false;
        app.scene.add(this.outline);
        this.ray = new THREE.Raycaster();

        const opts = (id, list) => { document.getElementById(id).innerHTML = list.map(([v, name]) => `<option value="${v}">${name}</option>`).join(''); };
        const words = () => {
            opts('ed-floors', [1, 2, 3, 4].map(v => [v, v]));
            opts('ed-wall', Object.keys(WALLS).map(v => [v, t(v)]));
            opts('ed-shutters', SHUTTERS.map(v => [v, t(v[0].toUpperCase() + v.slice(1))]));
            opts('ed-door', DOORS.map(v => [v, t(LABELS[v])]));
            opts('ed-roof', [['tiled', t('Tiled')], ['flat', t('Flat terrace')]]);
        };
        words();
        onLanguage(() => { words(); this.select(this.house); });
        for (const f of ['floors', 'wall', 'shutters', 'door', 'roof']) {
            document.getElementById('ed-' + f).onchange = e => this.change(f, f === 'floors' ? +e.target.value : e.target.value);
        }
        document.getElementById('ed-reset').onclick = () => {
            if (!this.house) return;
            const { id } = this.house, all = this.app.world.overrides;
            if (this.saved[id]) all[id] = this.saved[id]; else delete all[id];
            this.apply();
        };
        // Houses whose published photo does not fit: walk from one to the next to check them
        const doubtful = app.world.facades.doubtful;
        let next = 0;
        const doubt = document.getElementById('ed-doubt');
        doubt.hidden = !doubtful.length;
        doubt.onclick = () => {
            const [id, x, north, heading] = doubtful[next++ % doubtful.length];
            location.hash = `${x},${north},${heading},0,6`;
            this.select(app.houses.byId.get(id));
        };
        document.getElementById('ed-close').onclick = () => this.toggle(false);
        document.getElementById('ed-save').onclick = () => this.download();
    }

    toggle(on = !this.active) {
        this.active = on;
        if (on) { this.app.clear(); this.app.finish(true); }
        if (on && document.pointerLockElement) document.exitPointerLock();
        this.panel.hidden = !on;
        document.body.classList.toggle('editing', on);
        this.select(null);
        if (on) this.pick(0, 0);
    }

    // x, y: position on the screen from -1 to 1
    pick(x, y) { this.select(this.hit(x, y)); }

    hit(x, y) {
        const app = this.app;
        app.camera.updateWorldMatrix(true, false);
        this.ray.setFromCamera(new THREE.Vector2(x, y), app.camera);
        this.ray.far = 200;
        const hit = this.ray.intersectObject(app.houses.group, true)[0];
        return hit ? app.houses.at(hit.point.x, hit.point.z) : null;
    }

    // Draws a line around the roof of a house.
    mark(b) {
        this.outline.visible = !!b;
        if (!b) return;
        this.outline.geometry.dispose();
        this.outline.geometry = new THREE.BufferGeometry().setFromPoints(b.pts.map(p => new THREE.Vector3(p[0], b.top + 0.1, p[1])));
    }

    select(b) {
        this.house = b;
        document.getElementById('ed-form').hidden = !b;
        document.getElementById('ed-none').hidden = !!b;
        this.mark(b);
        if (!b) return;
        const st = this.app.houses.style(b);
        for (const f of ['floors', 'wall', 'shutters', 'door', 'roof']) document.getElementById('ed-' + f).value = st[f];
        const street = this.app.world.streetAt((b.front.a[0] + b.front.b[0]) / 2, (b.front.a[1] + b.front.b[1]) / 2);
        document.getElementById('ed-name').textContent = b.n || street || t('House');
        document.getElementById('ed-info').textContent = `${t('{n} m² on the ground', { n: Math.round(b.area) })} · ${b.y ? t('built {y}', { y: b.y }) : t('year unknown')} · ${t(b.main.t === undefined ? 'height estimated' : 'height measured')} · ${this.app.houses.plans.origin(b.id)}`;
        document.getElementById('ed-id').textContent = b.id;
    }

    change(field, value) {
        const b = this.house, all = this.app.world.overrides;
        if (!b) return;
        const o = { ...(all[b.id] || {}), [field]: value };
        if (this.app.houses.defaults(b)[field] === value) delete o[field];
        if (Object.keys(o).length) all[b.id] = o; else delete all[b.id];
        this.apply();
    }

    apply() {
        this.app.houses.rebuild(this.house);
        this.app.sky.redraw();
        const all = this.app.world.overrides, mine = {};
        for (const id of new Set([...Object.keys(all), ...Object.keys(this.saved)])) {
            if (JSON.stringify(all[id]) !== JSON.stringify(this.saved[id])) mine[id] = all[id] || null;
        }
        try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* storage is full or blocked */ }
        this.select(this.house);
    }

    download() {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(this.app.world.overrides, null, 1)], { type: 'application/json' }));
        a.download = 'overrides.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
}
