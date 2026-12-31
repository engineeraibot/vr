// The controls round the picture, after ../vrpetra/src/ui.js: the dock, what opens from it, the time of day and short hints.
import * as THREE from 'three';
import { HOURS } from '../../vrpetra/src/ground.js';
import { onLanguage, t } from '../../vrpetra/src/lang.js';

const $ = id => document.getElementById(id), HINT = 'canrey-hint', PANELS = [['b-more', 'more'], ['b-light', 'hours']];

export class Interface {
    constructor(app) {
        this.app = app;
        this.fade = null;
        this.moved = 0;
        const { body } = document;
        for (const [button, panel] of PANELS) $(button).onclick = () => this.open($(panel).hidden ? panel : null);
        document.addEventListener('pointerdown', e => { if (!e.target.closest('#more, #hours, #b-more, #b-light')) this.open(null); });
        document.addEventListener('pointerlockchange', () => { body.classList.toggle('locked', !!document.pointerLockElement); if (document.pointerLockElement) this.open(null); });
        $('more').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.dataset.lang) this.open(null); });
        $('hour-list').onclick = e => { const i = e.target.closest('button')?.dataset.i; if (i !== undefined) this.light(+i); };
        $('b-how').onclick = () => this.how($('how').hidden);
        $('how-close').onclick = () => this.how(false);
        this.words();
        onLanguage(() => this.words());
        if (app.isTouch) this.pull($('more'), () => this.open(null));
    }

    words() {
        $('hour-list').innerHTML = HOURS.map((h, i) => `<button data-i="${i}">${t(h.name)}</button>`).join('');
        this.hours();
    }

    // One small panel at a time
    open(id) {
        for (const [button, panel] of PANELS) {
            $(panel).hidden = panel !== id;
            $(button).classList.toggle('on', panel === id);
            $(button).setAttribute('aria-expanded', panel === id);
        }
        clearTimeout(this.timer);
        if (id) $('toast').classList.remove('on');
        if (id === 'hours') this.hours();
    }

    get opened() { return PANELS.some(([, p]) => !$(p).hidden); }

    // The help on the first page
    how(on) { $('how').hidden = !on; $('b-how').setAttribute('aria-expanded', on); }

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
        app.sky.set(i);
        const to = this.colours();
        this.fade = { from, to: { parts: to.parts.map(c => c.clone()), powers: to.powers }, t: 0 };
        this.hours();
        if (say) app.toast(t(HOURS[app.sky.index].name));
        else if (app.isTouch) { clearTimeout(this.timer); this.timer = setTimeout(() => this.open(null), 1400); }
    }

    hours() {
        const { index } = this.app.sky;
        $('hours').style.setProperty('--at', `${[17, 50, 83][index]}%`);
        for (const b of $('hour-list').children) { b.classList.toggle('on', +b.dataset.i === index); b.setAttribute('aria-pressed', +b.dataset.i === index); }
    }

    // How to move, the first time only
    hint() {
        try { if (localStorage.getItem(HINT)) return; localStorage.setItem(HINT, 1); } catch { return; }
        this.app.toast(t(this.app.isTouch ? 'Left joystick to walk, drag to look around' : 'W A S D to walk, Esc to use the buttons'), 6000);
    }

    update(dt) {
        const { app } = this;
        if (this.fade) {
            const { from, to } = this.fade, k = this.fade.t = Math.min(1, this.fade.t + dt / 0.9), { sun, hemi } = app.sky;
            this.colours().parts.forEach((c, i) => c.lerpColors(from.parts[i], to.parts[i], k));
            [sun.intensity, hemi.intensity] = from.powers.map((p, i) => THREE.MathUtils.lerp(p, to.powers[i], k));
            if (k === 1) this.fade = null;
        }
        const walks = app.started && Math.hypot(app.vel.x, app.vel.z) > 0.8;
        this.moved = walks ? this.moved + dt : 0;
        const away = this.moved > 1.2;
        if (away !== this.away) { this.away = away; document.body.classList.toggle('walking', away); }
    }
}
