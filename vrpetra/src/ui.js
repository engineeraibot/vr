// The controls around the picture: the dock, what opens from it, the time of day, short hints, and the sign over a place
// that was chosen on the map. While the mouse steers the view, or the visitor walks, they step back.
import * as THREE from 'three';
import { HOURS } from './ground.js';
import { onLanguage, t } from './lang.js';

const $ = id => document.getElementById(id), { clamp } = THREE.MathUtils;
const _p = new THREE.Vector3(), HINT = 'petra-hint';

export class Interface {
    constructor(app) {
        this.app = app;
        this.fade = null;
        this.moved = 0;
        const { body } = document;
        const toggles = [['b-more', 'more'], ['b-light', 'hours']];
        for (const [button, panel] of toggles) $(button).onclick = () => this.open($(panel).hidden ? panel : null);
        document.addEventListener('pointerdown', e => { if (!e.target.closest('#more, #hours, #b-more, #b-light')) this.open(null); });
        document.addEventListener('pointerlockchange', () => { body.classList.toggle('locked', !!document.pointerLockElement); if (document.pointerLockElement) this.open(null); });
        $('more').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.dataset.lang && (b.id !== 's-real' || app.isTouch)) this.open(null); });
        $('hour-list').onclick = e => { const i = e.target.closest('button')?.dataset.i; if (i !== undefined) this.light(+i); };
        $('b-vr').onclick = () => $('enterVR').click();
        $('b-how').onclick = () => this.how($('how').hidden);
        $('how-close').onclick = () => this.how(false);
        this.words();
        onLanguage(() => this.words());
        if (app.isTouch) for (const [id, close] of [['more', () => this.open(null)], ['tours', () => app.tours.shut()], ['festivals', () => app.festivals.show(false)], ['finder', () => app.finder.show(false)]]) this.pull($(id), close);
    }

    words() { $('hour-list').innerHTML = HOURS.map((h, i) => `<button data-i="${i}">${t(h.name)}</button>`).join(''); this.hours(); }

    // One small panel at a time
    open(id) {
        for (const [button, panel] of [['b-more', 'more'], ['b-light', 'hours']]) {
            $(panel).hidden = panel !== id;
            $(button).classList.toggle('on', panel === id);
            $(button).setAttribute('aria-expanded', panel === id);
        }
        clearTimeout(this.timer);
        if (id === 'hours') this.hours();
        if (id) this.quiet();
        this.sync();
    }

    get opened() { return !$('more').hidden || !$('hours').hidden; }

    // Takes a short message away, before something opens where it stands
    quiet() { $('toast').classList.remove('on'); }

    // The help on the first page
    how(on) { $('how').hidden = !on; $('b-how').setAttribute('aria-expanded', on); }

    // Which of the large panels is open
    sync() {
        const { app } = this, reading = !!(app.tours?.open || app.festivals?.open || app.finder?.open);
        if (reading) this.quiet();
        if (reading && this.opened) return this.open(null);
        for (const [id, on] of [['b-map', app.bigMap], ['b-tour', app.tours?.open], ['b-fest', app.festivals?.open], ['b-find', app.finder?.open]]) { $(id).classList.toggle('on', !!on); $(id).setAttribute('aria-expanded', !!on); }
        document.body.classList.toggle('reading', reading);
    }

    // Pulling a sheet down by its upper part closes it
    pull(sheet, close) {
        let from = null, by = 0;
        const end = () => { sheet.style.transform = sheet.style.transition = ''; if (from !== null && by > 80) close(); from = null; by = 0; };
        sheet.addEventListener('touchstart', e => { const y = e.touches[0].clientY; from = e.touches.length === 1 && sheet.scrollTop <= 0 && y - sheet.getBoundingClientRect().top < 64 ? y : null; by = 0; }, { passive: true });
        sheet.addEventListener('touchmove', e => {
            if (from === null) return;
            by = Math.max(0, e.touches[0].clientY - from);
            sheet.style.transition = 'none';
            sheet.style.transform = `translateY(${by}px)`;
            if (by && e.cancelable) e.preventDefault();
        }, { passive: false });
        sheet.addEventListener('touchend', end);
        sheet.addEventListener('touchcancel', end);
    }

    // ------------------------------------------------------------ the time of day
    colours() {
        const { sun, hemi, uniforms: u, scene } = this.app.sky;
        return { parts: [sun.color, hemi.color, u.top.value, u.haze.value, u.glow.value, scene.fog.color], powers: [sun.intensity, hemi.intensity] };
    }

    // The shadows move at once, the colours follow within a second
    light(i, say = !this.opened) {
        const { app } = this, now = this.colours(), from = { parts: now.parts.map(c => c.clone()), powers: now.powers };
        const name = app.sky.set(i), to = this.colours();
        this.fade = { from, to: { parts: to.parts.map(c => c.clone()), powers: to.powers }, t: 0 };
        this.hours();
        if (say) app.toast(t(name));
        else if (app.isTouch) { clearTimeout(this.timer); this.timer = setTimeout(() => this.open(null), 1400); }
    }

    hours() {
        const { index } = this.app.sky;
        $('hours').style.setProperty('--at', `${[17, 50, 83][index]}%`);
        for (const b of $('hour-list').children) { b.classList.toggle('on', +b.dataset.i === index); b.setAttribute('aria-pressed', +b.dataset.i === index); }
    }

    // ------------------------------------------------------------ hints and signs
    // How to move, the first time only
    hint() {
        try { if (localStorage.getItem(HINT)) return; localStorage.setItem(HINT, 1); } catch { return; }
        this.app.toast(t(this.app.isTouch ? 'Left joystick to walk, drag to look around' : 'W A S D to walk, Esc to use the buttons'), 6000);
    }

    // A sign that hangs over a place for as long as the visitor is near it
    sign(place) {
        this.place = place;
        if (!place) { $('sight').hidden = true; return; }
        const [b, small] = $('sight').querySelectorAll('b, small');
        b.textContent = place.name;
        small.textContent = place.what || '';
        $('sight').style.setProperty('--c', place.colour);
        this.place.y = this.app.world.floor(place.x, place.z) + 3.4;
    }

    update(dt, vr) {
        const { app } = this;
        if (this.fade) {
            const { from, to } = this.fade, k = this.fade.t = Math.min(1, this.fade.t + dt / 0.9), { sun, hemi } = app.sky;
            this.colours().parts.forEach((c, i) => c.lerpColors(from.parts[i], to.parts[i], k));
            [sun.intensity, hemi.intensity] = from.powers.map((p, i) => p + (to.powers[i] - p) * k);
            if (k === 1) this.fade = null;
        }
        if (vr) return;
        const walks = app.started && !app.journey.busy && Math.hypot(app.vel.x, app.vel.z) > 0.8;
        this.moved = walks ? this.moved + dt : 0;
        const away = this.moved > 1.2;
        if (away !== this.away) { this.away = away; document.body.classList.toggle('walking', away); }
        this.hang();
    }

    hang() {
        const { place, app } = this, el = $('sight');
        if (!place) return;
        const far = Math.hypot(place.x - app.pos.x, place.z - app.pos.z);
        if (far > 70 && !app.journey.busy) return this.sign(null);
        app.camera.updateMatrixWorld();
        _p.set(place.x, place.y, place.z).applyMatrix4(app.camera.matrixWorldInverse);
        const seen = _p.z < -0.3 && !app.bigMap && !app.tours.touring && !app.tours.open && !app.festivals.open && !app.finder.open && !app.survey.active && !app.editor.active;
        _p.applyMatrix4(app.camera.projectionMatrix);
        el.hidden = !seen || Math.abs(_p.x) > 1.15;
        if (el.hidden) return;
        const half = el.firstElementChild.offsetWidth / 2 + 10, low = app.isTouch ? 0.62 : 0.8;
        el.style.transform = `translate(${clamp((_p.x + 1) / 2 * innerWidth, half, innerWidth - half).toFixed(1)}px, ${clamp((1 - _p.y) / 2 * innerHeight, innerHeight * 0.3, innerHeight * low).toFixed(1)}px)`;
    }
}
