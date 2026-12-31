// The controls round the picture, after ../vrpetra/src/ui.js: the dock, what opens from it, the time of day, short hints, and the
// sheet that asks for the number of a room.
import * as THREE from 'three';
import { HOURS } from '../../vrpetra/src/ground.js';
import { onLanguage, t } from '../../vrpetra/src/lang.js';
import { FLOORS, ROOMS } from './rooms.js';

const $ = id => document.getElementById(id), HINT = 'bytra-hint', PANELS = [['b-more', 'more'], ['b-light', 'hours']];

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
        // the number of a room
        $('b-room').onclick = () => this.room($('room').hidden);
        $('find').onclick = () => { app.start(false); this.room(true); };
        $('room-back').onclick = () => { this.ask(0); if (!app.isTouch) $('room-number').select(); };
        $('room-ways').onclick = e => { const by = e.target.closest('button')?.dataset.by; if (by) this.go(this.wanted, by); };
        $('room-close').onclick = () => this.room(false);
        $('room-form').onsubmit = e => { e.preventDefault(); this.find($('room-number').value); };
        $('room-number').oninput = e => { e.target.value = e.target.value.replace(/\D/g, ''); $('room-error').textContent = ''; };
        $('room-list').onclick = e => { const n = e.target.closest('button')?.dataset.room; if (n) this.find(n); };
        $('room').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); this.room(false); $('b-room').focus(); } });
        this.words();
        onLanguage(() => this.words());
        if (app.isTouch) for (const [id, close] of [['more', () => this.open(null)], ['room', () => this.room(false)]]) this.pull($(id), close);
    }

    words() {
        $('hour-list').innerHTML = HOURS.map((h, i) => `<button data-i="${i}">${t(h.name)}</button>`).join('');
        $('room-list').innerHTML = FLOORS.map((f, i) => `<h3>${t(f)}</h3><div>${Object.entries(ROOMS).filter(([, r]) => r.floor === i).map(([n]) => `<button data-room="${n}" aria-label="${t('Room {n}', { n })}">${n}</button>`).join('')}</div>`).join('');
        $('room-error').textContent = '';
        this.ask(this.wanted);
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
        if (id) { $('toast').classList.remove('on'); this.room(false); }
        if (id === 'hours') this.hours();
    }

    get opened() { return PANELS.some(([, p]) => !$(p).hidden); }

    // The help on the first page
    how(on) { $('how').hidden = !on; $('b-how').setAttribute('aria-expanded', on); }

    // ------------------------------------------------------------ the sheet of the rooms
    room(on) {
        if (on === !$('room').hidden) return;
        if (on) { this.app.plan.show(false); this.app.guide.stop(); this.open(null); $('toast').classList.remove('on'); document.exitPointerLock?.(); $('room-error').textContent = ''; this.ask(0); }
        $('room').hidden = !on;
        $('b-room').classList.toggle('on', on);
        $('b-room').setAttribute('aria-expanded', on);
        document.body.classList.toggle('reading', on);
        if (!on) $('room-number').blur();
        else if (!this.app.isTouch) setTimeout(() => $('room-number').select(), 60);      // on a phone the keyboard would hide the list
    }

    find(text) {
        const n = parseInt(text, 10);
        if (!ROOMS[n]) { $('room-error').textContent = t(text ? 'There is no room {n}. Please check the number.' : 'Please type the number of your room.', { n: text }); $('room-number').focus(); return false; }
        $('room-number').value = n;
        if (!ROOMS[n].ways.elevator) this.go(n, 'stairs'); else { this.room(true); this.ask(n); if (!this.app.isTouch) setTimeout(() => $('room-ways').querySelector('button').focus(), 80); }
        return true;
    }

    // The second page of the sheet: up by the elevator or by the stairs? 0 is the first page
    ask(n = 0) {
        this.wanted = n;
        $('room-ask').hidden = !!n; $('room-up').hidden = !n;
        if (!n) return;
        $('room-name').textContent = t('Room {n}', { n });
        $('room-note').textContent = t(ROOMS[n].floor > 1 ? 'The elevator goes to the first floor. From there to the second floor there are only stairs.' : 'Your room is on the first floor.');
    }

    go(n, by) { this.room(false); this.app.guide.start(n, by); }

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
        const walks = app.started && !app.guide.on && Math.hypot(app.vel.x, app.vel.z) > 0.8;
        this.moved = walks ? this.moved + dt : 0;
        const away = this.moved > 1.2;
        if (away !== this.away) { this.away = away; document.body.classList.toggle('walking', away); }
    }
}
