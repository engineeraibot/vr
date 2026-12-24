// HUD: HTML overlay on a normal screen, head-locked canvas panels inside VR.
import * as THREE from 'three';

const FONT = '"Baloo 2", "Trebuchet MS", sans-serif';
const $ = id => document.getElementById(id);
const EYE_TEXT = { calm: 'Busy', warn: 'Freeze!', look: 'Looking', hidden: 'Hidden', seen: 'Run!' };
const EYE_COLOR = { calm: '#9be08a', warn: '#ffd257', look: '#ff7a5c', hidden: '#8fd3ff', seen: '#ff4a3d' };

function canvasPanel(w, h, width, height, y, z) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }),
    );
    mesh.position.set(0, y, z);
    mesh.renderOrder = 1001;
    return { ctx: canvas.getContext('2d'), tex, mesh, key: '' };
}

export const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Hud {
    constructor(game) {
        this.g = game;
        this.el = {
            hud: $('hud'), crumbs: $('h-crumbs'), time: $('h-time'), eye: $('h-eye'), motion: $('h-motion'),
            msg: $('message'), msgTitle: $('msg-title'), msgSub: $('msg-sub'), fade: $('fade'), hint: $('hint'),
        };
        this.text = {};
        this.msg = null;
        this.hintText = '';
        this.hintUntil = 0;
        this.stepFlash = 0;
        this.jumpFlash = 0;

        // VR panels are children of the camera so they follow your head.
        this.vr = new THREE.Group();
        this.vr.visible = false;
        game.camera.add(this.vr);
        this.bar = canvasPanel(1024, 128, 0.88, 0.11, 0.26, -0.95);
        this.box = canvasPanel(1024, 512, 0.96, 0.48, -0.06, -1);
        this.vr.add(this.bar.mesh, this.box.mesh);
        this.veil = new THREE.Mesh(
            new THREE.SphereGeometry(0.25, 16, 12),
            new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false }),
        );
        this.veil.renderOrder = 1000;
        game.camera.add(this.veil);
    }

    message(title, sub = '') { this.msg = { title, sub }; }
    clearMessage() { this.msg = null; }

    hint(text, seconds = 4) {
        this.hintText = text;
        this.hintUntil = this.g.gameTime + seconds;
    }

    set(key, el, value) {
        if (this.text[key] === value) return;
        this.text[key] = value;
        el.textContent = value;
    }

    get eyeState() {
        const G = this.g.giant;
        if (G.state === 'idle') return 'calm';
        if (G.state === 'reach') return G.t < 2.9 ? 'seen' : 'calm';
        return G.playerHidden ? 'hidden' : G.state;
    }

    update(dt) {
        const g = this.g;
        const vr = g.inVR;
        const show = g.state !== 'title';
        const crumbs = `${g.crumbs.found} / ${g.needed}`;
        const time = clockText(g.time);
        const eye = this.eyeState;
        this.stepFlash = Math.max(0, this.stepFlash - dt);
        this.jumpFlash = Math.max(0, this.jumpFlash - dt);
        const body = this.jumpFlash > 0 ? '#ffd257' : this.stepFlash > 0 ? '#9be08a' : g.sensorStale ? '#ff4a3d' : 'rgba(255,255,255,0.25)';
        const hint = g.gameTime < this.hintUntil && !this.msg ? this.hintText : '';
        const msgKey = this.msg ? this.msg.title + '|' + this.msg.sub : '';

        // HTML
        this.el.hud.classList.toggle('hidden', !show || vr);
        this.set('crumbs', this.el.crumbs, crumbs);
        this.set('time', this.el.time, time);
        this.set('eye', this.el.eye, EYE_TEXT[eye]);
        this.el.eye.style.color = EYE_COLOR[eye];
        this.el.motion.style.background = body;
        if (this.msg) {
            this.set('msgTitle', this.el.msgTitle, this.msg.title);
            this.set('msgSub', this.el.msgSub, this.msg.sub);
        }
        this.el.msg.classList.toggle('hidden', !this.msg || vr);
        this.set('hint', this.el.hint, hint);
        this.el.hint.classList.toggle('hidden', !hint || vr);
        this.el.fade.style.opacity = vr ? '0' : String(g.fade);

        // VR
        this.vr.visible = this.veil.visible = vr;
        if (!vr) return;
        this.veil.material.opacity = g.fade;
        const barKey = [crumbs, time, eye, body, show].join('|');
        if (barKey !== this.bar.key) {
            this.bar.key = barKey;
            const c = this.bar.ctx;
            c.clearRect(0, 0, 1024, 128);
            if (show) {
                c.fillStyle = 'rgba(50,28,14,0.6)';
                roundRect(c, 4, 4, 1016, 120, 40);
                c.textBaseline = 'middle';
                c.textAlign = 'center';
                [['Crumbs', crumbs, '#ffd257'], ['Giant', EYE_TEXT[eye], EYE_COLOR[eye]], ['Time', time, '#fff']].forEach(([a, b, col], i) => {
                    const x = 170 + i * 310;
                    c.font = `500 30px ${FONT}`;
                    c.fillStyle = '#f3dfc2';
                    c.fillText(a, x, 34);
                    c.font = `700 56px ${FONT}`;
                    c.fillStyle = col;
                    c.fillText(b, x, 84);
                });
                // Body motion: green = step, yellow = hop, red = sensor not reporting.
                c.fillStyle = body;
                c.beginPath(); c.arc(970, 64, 14, 0, Math.PI * 2); c.fill();
            }
            this.bar.tex.needsUpdate = true;
        }
        const boxKey = msgKey + '|' + hint;
        if (boxKey !== this.box.key) {
            this.box.key = boxKey;
            const c = this.box.ctx;
            c.clearRect(0, 0, 1024, 512);
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            if (this.msg) {
                c.fillStyle = 'rgba(50,28,14,0.72)';
                roundRect(c, 40, 90, 944, 300, 44);
                c.fillStyle = '#ffd257';
                c.font = `700 74px ${FONT}`;
                c.fillText(this.msg.title, 512, 170);
                c.fillStyle = '#fff';
                c.font = `500 40px ${FONT}`;
                wrap(c, this.msg.sub, 512, 295, 860, 48);
            } else if (hint) {
                c.font = `500 38px ${FONT}`;
                c.fillStyle = 'rgba(50,28,14,0.66)';
                roundRect(c, 60, 390, 904, 116, 36);
                c.fillStyle = '#fff0cf';
                wrap(c, hint, 512, 450, 850, 44);
            }
            this.box.tex.needsUpdate = true;
        }
    }
}

function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    c.fill();
}

function wrap(c, text, x, y, maxW, lineH) {
    const lines = [];
    for (const para of String(text).split('\n')) {
        let line = '';
        for (const word of para.split(' ')) {
            const t = line ? line + ' ' + word : word;
            if (c.measureText(t).width > maxW && line) { lines.push(line); line = word; } else line = t;
        }
        lines.push(line);
    }
    const y0 = y - (lines.length - 1) * lineH / 2;
    lines.forEach((l, i) => c.fillText(l, x, y0 + i * lineH));
}
