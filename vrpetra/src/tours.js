// The guided tours: the mayor in the main square offers five of them, in four languages. data/tours.json holds the text and
// the places, with the page every fact comes from. He goes ahead with his chair to each stop, and the visitor is taken there.
// On the screen the subtitles and buttons are part of the page; in VR they hang in the air, and looking at a line picks it.
import { json } from './files.js';
import * as THREE from 'three';
import { label, language, onLanguage, setLanguage } from './lang.js';
import { Mayor } from './mayor.js';
import { Speaker } from './speaker.js';

const NEAR = 7, DWELL = 1.5;
const $ = id => document.getElementById(id);
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion();

function panel(w, h, metres) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(metres, metres * h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, fog: false }));
    m.renderOrder = 19;
    m.visible = false;
    return m;
}

function wrap(g, text, width) {
    const lines = [''];
    for (const word of text.split(' ')) {
        const longer = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
        if (g.measureText(longer).width > width) lines.push(word); else lines[lines.length - 1] = longer;
    }
    return lines;
}

// A list that hangs beside the view in VR. Looking at a line for a moment picks it.
class Board {
    constructor() {
        this.mesh = panel(720, 600, 0.95);
        this.rows = [];
        this.held = 0;
        this.over = -1;
        this.key = '';
    }

    set(rows) {
        const key = JSON.stringify(rows.map(r => r.label));
        if (key === this.key) { this.rows = rows; return; }
        this.key = key;
        this.rows = rows;
        this.over = -1;
        this.held = 0;
        this.draw();
    }

    draw() {
        const t = this.mesh.material.map, g = t.image.getContext('2d'), n = this.rows.length;
        this.high = Math.min(120, 600 / n);
        g.clearRect(0, 0, 720, 600);
        this.rows.forEach((r, i) => {
            const y = i * this.high;
            g.fillStyle = r.strong ? 'rgba(44,107,72,0.95)' : 'rgba(251,243,224,0.94)';
            g.beginPath(); g.roundRect(6, y + 6, 708, this.high - 12, 22); g.fill();
            if (i === this.over && this.held) { g.save(); g.clip(); g.fillStyle = 'rgba(224,150,60,0.75)'; g.fillRect(6, y + 6, 708 * this.held / DWELL, this.high - 12); g.restore(); }
            g.fillStyle = r.strong ? '#fff' : '#33261a';
            g.textAlign = 'center'; g.textBaseline = 'middle';
            let s = 44;
            do { g.font = `600 ${s}px Georgia, serif`; s -= 2; } while (g.measureText(r.label).width > 660);
            g.fillText(r.label, 360, y + this.high / 2 + 2);
        });
        t.needsUpdate = true;
        this.shown = Math.floor(this.held / DWELL * 12);
    }

    // from: the eye, along: where it looks
    look(dt, from, along) {
        const m = this.mesh;
        m.updateMatrixWorld();
        m.getWorldPosition(_p);
        _d.set(0, 0, 1).applyQuaternion(m.quaternion);
        const down = along.dot(_d), t = Math.abs(down) > 1e-3 ? _p.clone().sub(from).dot(_d) / down : -1;
        let over = -1;
        if (t > 0) {
            const hit = m.worldToLocal(from.clone().addScaledVector(along, t)), h = 0.95 * 600 / 720;
            const row = Math.floor((h / 2 - hit.y) / h * 600 / this.high);
            if (Math.abs(hit.x) < 0.475 && row >= 0 && row < this.rows.length) over = row;
        }
        if (over !== this.over) { this.over = over; this.held = 0; this.draw(); }
        if (over < 0) return;
        this.held += dt;
        if (this.held >= DWELL) { this.held = -0.8; this.draw(); this.rows[over].act(); } else if (this.held > 0 && Math.floor(this.held / DWELL * 12) !== this.shown) this.draw();
    }
}

export class Tours {
    constructor(app, base) {
        this.app = app;
        this.tour = null;
        this.stop = 0;
        this.open = false;
        this.ready = json(`${base}tours.json`).then(data => this.build(data, base)).catch(e => console.warn('no tours', e));
    }

    build(data, base) {
        const { world, scene, camera } = this.app;
        this.data = data;
        this.lang = language();
        this.speaker = new Speaker(`${base}voice/`);

        this.mayor = new Mayor(data);
        const { seat, look, sign } = data.home;
        this.mayor.sign.position.set(sign[0], world.floor(sign[0], sign[1]), sign[1]);
        this.mayor.sign.rotation.y = Math.atan2(look[0] - sign[0], look[1] - sign[1]);
        world.addCircle(seat[0], seat[1], 0.42);
        world.addCircle(sign[0], sign[1], 0.36);
        scene.add(this.mayor.group, this.mayor.sign);
        this.home();

        this.subtitle = panel(1024, 300, 1.35);
        this.subtitle.position.set(0, -0.52, -1.7);
        camera.add(this.subtitle);
        this.board = new Board();
        scene.add(this.board.mesh);

        $('b-tour').hidden = false;
        $('b-tour').onclick = () => (this.open ? this.shut() : this.menu());
        $('g-talk').onclick = () => this.menu();
        $('t-close').onclick = () => this.shut();
        $('t-langs').innerHTML = Object.entries(data.languages).map(([k, v]) => `<button data-lang="${k}" lang="${k}">${v}</button>`).join('');
        $('t-langs').onclick = e => { const l = e.target.closest('button')?.dataset.lang; if (l) { this.setLang(l); this.greet(); } };
        $('t-list').onclick = e => { const i = e.target.closest('button')?.dataset.i; if (i !== undefined) { this.start(+i); this.app.lock(); } };
        $('g-next').onclick = () => { this.go(1); this.app.lock(); };
        $('g-back').onclick = () => { this.go(-1); this.app.lock(); };
        $('g-again').onclick = () => { this.tell(); this.app.lock(); };
        $('g-end').onclick = () => { this.end(); this.app.lock(); };
        $('t-voice').onclick = $('g-voice').onclick = () => this.sound();
        this.words(this.lang);
        onLanguage(l => this.words(l));
        addEventListener('pagehide', () => this.speaker.stop());
        document.addEventListener('visibilitychange', () => { if (document.hidden) this.speaker.stop(); });
    }

    word(k) { return this.data.words[k][this.lang]; }
    get touring() { return !!this.tour; }

    setLang(lang) { setLanguage(lang); }

    words(lang) {
        this.lang = lang;
        for (const b of $('t-langs').children) b.classList.toggle('on', b.dataset.lang === lang);
        $('tours').lang = $('guide').lang = lang;
        this.mayor.sign.userData.write(lang);
        $('t-title').textContent = this.word('tours');
        $('t-hello').textContent = this.word('hello');
        label($('t-close'), this.word('close'));
        $('t-list').innerHTML = this.data.tours.map((t, i) => `<button data-i="${i}"><b>${i + 1}</b><span>${t.title[lang]}<small>${t.stops.length} ${this.word('stops')}</small></span></button>`).join('');
        $('g-talk').querySelector('span').textContent = this.word('talk');
        label($('b-tour'), this.word('tours'));
        for (const k of ['back', 'again', 'end']) { label($(`g-${k}`), this.word(k)); $(`g-${k}`).title = this.word(k); }
        this.sound(this.speaker.on);
        this.app.cinema?.setLang(lang, this.data);
        this.app.festivals?.words();
    }

    sound(on = !this.speaker.on) {
        const changed = on !== this.speaker.on;
        this.speaker.setOn(on);
        for (const id of ['t-voice', 'g-voice']) {
            label($(id), this.word('voice'));
            $(id).title = this.word('voice');
            $(id).querySelector('use').setAttribute('href', on ? '#i-voice' : '#i-mute');
            $(id).setAttribute('aria-pressed', on);
        }
        if (changed && this.speaker.talking) { if (this.tour) this.tell(); else this.speaker.stop(); }
    }

    home() {
        const { seat, look } = this.data.home;
        this.seat(seat, look);
    }

    seat([x, z], to) {
        this.mayor.sit(x, this.app.world.floor(x, z, this.app.feet ?? 0), z, to);
        this.app.renderer.shadowMap.needsUpdate = true;
    }

    // ------------------------------------------------------------ choosing
    menu() {
        if (!this.data) return;
        this.end(false);
        this.app.finder.stop();
        this.app.finder.show(false);
        this.app.festivals.show(false);
        if (this.app.bigMap) this.app.toggleMap(false);
        this.open = true;
        $('tours').hidden = false;
        this.app.ui.sync();
        document.exitPointerLock?.();
        this.greet();
    }

    greet() { this.speaker.say(this.word('hello'), this.lang, 'hello', s => this.show(s, true)); }

    shut() {
        if (!this.open) return;
        this.open = false;
        $('tours').hidden = true;
        this.app.ui.sync();
        this.speaker?.stop();
        this.show('');
    }

    // ------------------------------------------------------------ on the way
    start(i) {
        this.shut();
        this.tour = this.data.tours[i];
        this.stop = 0;
        document.body.classList.add('touring');
        $('guide').hidden = false;
        this.arrive();
    }

    go(step) {
        if (!this.tour) return;
        const next = this.stop + step;
        if (next >= this.tour.stops.length) { this.end(); return; }
        if (next < 0) { this.tell(); return; }
        this.stop = next;
        this.arrive();
    }

    arrive() {
        this.speaker.stop();
        const s = this.tour.stops[this.stop], { app } = this, { tour } = this;
        const move = () => {
            if (this.tour !== tour || tour.stops[this.stop] !== s) return;
            const [x, z] = s.at;
            app.moveTo(x, z, Math.atan2(-(s.look[0] - x), -(s.look[1] - z)));
            app.pitch = (s.pitch || 0) * Math.PI / 180;
            this.seat(s.mayor, s.at);
            this.tell();
        };
        $('g-count').textContent = `${this.stop + 1} / ${tour.stops.length}`;
        $('g-steps').innerHTML = tour.stops.map((_, i) => `<i class="${i <= this.stop ? 'on' : ''}"></i>`).join('');
        $('g-back').disabled = !this.stop;
        const last = this.stop === tour.stops.length - 1;
        $('g-next').querySelector('span').textContent = this.word(last ? 'finish' : 'next');
        app.showLabel(tour.title[this.lang]);
        this.show('');
        if (app.inVR) { move(); return; }
        $('veil').classList.add('on');
        setTimeout(() => { move(); $('veil').classList.remove('on'); }, 260);
    }

    tell() {
        const text = this.tour.stops[this.stop].text[this.lang];
        $('g-next').classList.remove('go');
        this.speaker.say(text, this.lang, `${this.tour.id}-${this.stop + 1}`, s => this.show(s), () => $('g-next').classList.add('go'));
    }

    end(back = true) {
        if (!this.tour) return;
        const all = this.stop === this.tour.stops.length - 1;
        this.tour = null;
        this.speaker.stop();
        document.body.classList.remove('touring');
        $('guide').hidden = true;
        this.show('');
        this.home();
        if (!back) return;
        this.app.goTo(0);
        if (all) this.app.toast(this.word('thanks'), 4000);
    }

    // The film on the theatre's screen has the word now
    hush() { if (this.speaker?.talking) { this.speaker.stop(); $('g-next').classList.add('go'); } }

    show(text, vrOnly = false) {
        if (!vrOnly) $('g-text').textContent = text;
        this.said = text;
        const t = this.subtitle.material.map, g = t.image.getContext('2d');
        g.clearRect(0, 0, 1024, 300);
        if (!text) { t.needsUpdate = true; return; }
        let size = 50, lines;
        do { size -= 2; g.font = `500 ${size}px system-ui, sans-serif`; lines = wrap(g, text, 940); } while (lines.length * size * 1.25 > 250);
        const h = lines.length * size * 1.25 + 36;
        g.fillStyle = 'rgba(28,24,19,0.8)';
        g.beginPath(); g.roundRect(8, 300 - h - 4, 1008, h, 26); g.fill();
        g.fillStyle = '#fff6e0'; g.textAlign = 'center'; g.textBaseline = 'middle';
        lines.forEach((l, i) => g.fillText(l, 512, 300 - h - 4 + 18 + (i + 0.5) * size * 1.25));
        t.needsUpdate = true;
    }

    // ------------------------------------------------------------ input
    get beside() {
        const { pos, fly } = this.app, p = this.mayor?.group.position;
        return !!p && !fly && !this.tour && Math.hypot(pos.x - p.x, pos.z - p.z) < NEAR;
    }

    // A click or tap at x, y from -1 to 1: was it on him?
    pick(x, y) {
        if (!this.mayor || this.open || this.tour) return false;
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(x, y), this.app.camera);
        const p = this.mayor.group.position, hit = ray.ray.distanceToPoint(_p.set(p.x, p.y + 0.8, p.z)) < 0.65, sign = this.mayor.sign.position;
        if (_p.distanceTo(ray.ray.origin) > 14 || !(hit || ray.ray.distanceToPoint(_p.set(sign.x, sign.y + 0.7, sign.z)) < 0.5)) return false;
        this.menu();
        return true;
    }

    key(code) {
        if (code === 'Escape' && this.open) { this.shut(); return true; }
        if (this.open && /^Digit[1-5]$/.test(code)) { this.start(+code[5] - 1); this.app.lock(); return true; }
        if (code === 'KeyV') { if (this.open) this.shut(); else this.menu(); return true; }
        if (code !== 'Enter') return false;
        if (this.tour) this.go(1);
        else if (this.beside && !this.open) this.menu();
        else return false;
        return true;
    }

    update(dt, vr) {
        if (!this.mayor) return;
        const { app } = this, { camera } = app;
        camera.updateMatrixWorld();
        camera.getWorldPosition(_p);
        const eye = _p.clone();
        this.mayor.update(dt, eye, this.speaker.talking);
        this.mayor.sign.visible = Math.hypot(eye.x - this.mayor.sign.position.x, eye.z - this.mayor.sign.position.z) < 90;
        const near = this.beside, { crossing } = app, post = vr && !this.tour && !near && !app.fly && crossing.beside(app.pos), over = { label: crossing.text, act: () => crossing.go() };
        if (near !== this.wasNear) { this.wasNear = near; if (!near && vr) this.speaker.stop(); }
        $('g-talk').hidden = !near || this.open || vr;
        this.subtitle.visible = vr && !!this.said;
        const board = vr && app.started && (this.tour || near || post);
        this.board.mesh.visible = !!board;
        if (!board) return;
        const act = f => () => f();
        if (this.tour) {
            const last = this.stop === this.tour.stops.length - 1;
            this.board.set([{ label: this.word(last ? 'finish' : 'next'), strong: true, act: act(() => this.go(1)) }, { label: this.word('again'), act: act(() => this.tell()) }, { label: this.word('end'), act: act(() => this.end()) }]);
        } else if (post) this.board.set([{ ...over, strong: true }]);
        else {
            const all = Object.keys(this.data.languages), next = all[(all.indexOf(this.lang) + 1) % all.length];
            this.board.set([...this.data.tours.map((t, i) => ({ label: `${i + 1}. ${t.title[this.lang]}`, strong: true, act: act(() => this.start(i)) })),
                { label: `${this.data.languages[this.lang]} → ${this.data.languages[next]}`, act: act(() => { this.setLang(next); this.greet(); }) }, over]);
        }
        // over the mayor's shoulder, always at the same distance from the visitor
        const m = post ? post.position : this.mayor.group.position, a = Math.atan2(m.x - eye.x, m.z - eye.z), side = post ? -0.3 : this.tour ? this.tour.stops[this.stop].side || 0.5 : 0.42;
        this.board.mesh.position.set(eye.x + Math.sin(a - side) * 1.9, eye.y + 0.12, eye.z + Math.cos(a - side) * 1.9);
        this.board.mesh.rotation.y = a - side + Math.PI;
        camera.getWorldQuaternion(_q);
        this.board.look(dt, eye, _d.set(0, 0, -1).applyQuaternion(_q).clone());
    }
}
