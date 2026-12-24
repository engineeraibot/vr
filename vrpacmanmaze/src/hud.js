// Everything that informs the player:
//   Chart  the round sonar chart you hold at your waist (look down), also drawn on the page
//   Hud    page overlay on a normal screen, head-locked panels in VR, danger arrows
import * as THREE from 'three';
import { TILE } from './maze.js';

const FONT = 'Fredoka, "Trebuchet MS", sans-serif';
const $ = id => document.getElementById(id);
const SIZE = 512;

export class Chart {
    constructor(game) {
        this.g = game;
        this.canvas = document.createElement('canvas');
        this.canvas.width = this.canvas.height = SIZE;
        this.tex = new THREE.CanvasTexture(this.canvas);
        this.tex.colorSpace = THREE.SRGBColorSpace;
        this.tex.anisotropy = 4;
        this.dom = $('chart');
        this.dirty = true;

        const R = this.R = 0.27;
        this.group = new THREE.Group();
        const mat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, fog: false, ...o });
        const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.012, 0.016, 8, 40), new THREE.MeshLambertMaterial({ color: 0xd99a3c, emissive: 0x3a2408, fog: false }));
        const back = new THREE.Mesh(new THREE.CircleGeometry(R, 40), mat(0x06283c));
        back.position.z = -0.004;
        this.dial = new THREE.Group(); // turns so that "up" is the way you face
        this.face = new THREE.Mesh(new THREE.CircleGeometry(R, 40), mat(0xffffff, { map: this.tex, transparent: true }));
        this.dial.add(this.face);
        const dot = new THREE.CircleGeometry(0.013, 14);
        this.dots = Array.from({ length: 5 }, (_, i) => {
            const m = new THREE.Mesh(dot, mat(0xffffff));
            const ring = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.0165, 16), mat(0x08283a));
            m.add(ring);
            m.position.z = 0.004 + i * 0.0004;
            this.dial.add(m);
            return m;
        });
        this.bell = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.02, 18), mat(0xc9302c));
        this.bell.position.z = 0.003;
        this.dial.add(this.bell);
        const arrow = new THREE.Shape([[0, 0.02], [0.013, -0.014], [0, -0.007], [-0.013, -0.014]].map(p => new THREE.Vector2(...p)));
        this.me = new THREE.Mesh(new THREE.ShapeGeometry(arrow), mat(0x08283a));
        this.me.position.z = 0.007;
        this.group.add(rim, back, this.dial, this.me);
        game.scene.add(this.group);
        this.yaw = 0;
    }

    setReef(reef) {
        this.reef = reef;
        const mz = reef.maze;
        // The whole maze fits in the round dial at any angle.
        this.cell = SIZE * 0.97 / Math.hypot(mz.w - 1, mz.h - 1);
        this.dirty = true;
    }

    // Grid cell (may be fractional) -> canvas pixel.
    px(cx) { return SIZE / 2 + (cx - (this.reef.maze.w - 1) / 2) * this.cell; }
    pz(cz) { return SIZE / 2 + (cz - (this.reef.maze.h - 1) / 2) * this.cell; }

    paint() {
        this.dirty = false;
        const { reef, cell } = this, mz = reef.maze, c = this.canvas.getContext('2d');
        c.clearRect(0, 0, SIZE, SIZE);
        // Painted like an old sea chart: coloured reef with pale sandy paths through it.
        c.save();
        c.beginPath(); c.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, 7); c.clip();
        c.fillStyle = '#' + new THREE.Color(reef.theme.rock[0]).lerp(new THREE.Color(0x0b2a3c), 0.55).getHexString();
        c.fillRect(0, 0, SIZE, SIZE);
        c.restore();
        c.strokeStyle = '#e9d6a6';
        c.lineCap = 'round';
        c.lineWidth = cell * 0.74;
        c.beginPath();
        for (const o of mz.openCells) {
            for (const [dx, dz] of [[1, 0], [0, 1]]) {
                if (!mz.open(o.x + dx, o.z + dz)) continue;
                c.moveTo(this.px(o.x), this.pz(o.z));
                c.lineTo(this.px(o.x + dx), this.pz(o.z + dz));
            }
            // Open squares (the plaza) have no wall post in the middle.
            if (mz.open(o.x + 1, o.z) && mz.open(o.x, o.z + 1) && mz.open(o.x + 1, o.z + 1)) {
                c.fillStyle = '#e9d6a6';
                c.fillRect(this.px(o.x), this.pz(o.z), cell, cell);
            }
        }
        c.stroke();
        const dot = (o, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(this.px(o.x), this.pz(o.z), cell * r, 0, 7); c.fill(); };
        for (const p of reef.pearls) if (!p.taken) { dot(p.cell, 0.22, '#c2567a'); dot(p.cell, 0.13, '#fff'); }
        for (const s of reef.suns) if (!s.taken) { dot(s.cell, 0.42, '#7a3d00'); dot(s.cell, 0.34, '#ffb52e'); }
        for (const w of reef.whirlpools) {
            c.strokeStyle = '#1f7fc4';
            c.lineWidth = cell * 0.12;
            for (const r of [0.15, 0.34]) { c.beginPath(); c.arc(this.px(w.cell.x), this.pz(w.cell.z), cell * r, 0, 7); c.stroke(); }
        }
        for (const v of reef.vents) dot(v.cell, 0.2, '#ff6a30');
        for (const g of reef.gates) {
            c.fillStyle = g.shut ? '#3f9fe0' : 'rgba(63,159,224,0.3)';
            c.fillRect(this.px(g.cell.x) - cell * 0.4, this.pz(g.cell.z) - cell * 0.4, cell * 0.8, cell * 0.8);
        }
        if (reef.chestCell) {
            c.fillStyle = '#e0309a';
            c.fillRect(this.px(reef.chestCell.x) - cell * 0.32, this.pz(reef.chestCell.z) - cell * 0.26, cell * 0.64, cell * 0.52);
        }
        for (const l of reef.landmarks) { c.fillStyle = l.color; const x = this.px(mz.cellX(l.x)), z = this.pz(mz.cellZ(l.z)), r = cell * 0.36; c.beginPath(); c.moveTo(x, z - r); c.lineTo(x + r, z); c.lineTo(x, z + r); c.lineTo(x - r, z); c.fill(); }
        this.tex.needsUpdate = true;
    }

    update(dt, eye) {
        const g = this.g, mz = this.reef.maze;
        if (this.dirty) this.paint();
        const show = g.state === 'playing' || g.state === 'intro';
        this.group.visible = show;
        this.dom.classList.toggle('hidden', !show || g.inVR);
        if (!show) return;

        const t = g.gameTime;
        const heading = Math.atan2(-g.fwd.x, -g.fwd.z); // 0 = looking to -z, which is "up" on the chart
        // The chart follows your body, a little behind your head.
        let d = (heading - this.yaw) % (Math.PI * 2);
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        this.yaw += d * (1 - Math.exp(-7 * dt));
        this.group.position.set(eye.x - Math.sin(this.yaw) * 0.42, eye.y - 0.64, eye.z - Math.cos(this.yaw) * 0.42);
        this.group.rotation.set(-0.75, this.yaw, 0, 'YXZ');
        const s = this.R * 2 / SIZE;
        const at = (m, x, z) => {
            m.position.x = (this.px(x / TILE + (mz.w - 1) / 2) - SIZE / 2) * s;
            m.position.y = -(this.pz(z / TILE + (mz.h - 1) / 2) - SIZE / 2) * s;
        };
        this.dial.rotation.z = -this.yaw;
        this.me.position.z = 0.007;
        at(this.me, g.player.x, g.player.z);
        // "me" sits outside the dial, so turn its position by hand and its nose by the difference.
        const mx = this.me.position.x, my = this.me.position.y, ca = Math.cos(-this.yaw), sa = Math.sin(-this.yaw);
        this.me.position.x = mx * ca - my * sa;
        this.me.position.y = mx * sa + my * ca;
        this.me.rotation.z = heading - this.yaw;
        at(this.bell, this.reef.start.x, this.reef.start.z);
        this.bell.scale.setScalar(this.reef.home ? 1.3 + Math.sin(t * 8) * 0.4 : 1);
        this.dots.forEach((m, i) => {
            const c = g.creatures[i];
            m.visible = !!c && c.state !== 'gone';
            if (!m.visible) return;
            at(m, c.x, c.z);
            m.material.color.set(this.dotColor(c, t));
            m.scale.setScalar(c.hunting ? 1.25 + Math.sin(t * 12) * 0.25 : 1);
        });
        if (!g.inVR) this.drawDom(t, heading);
    }

    dotColor(c, t) {
        if (c.catchable) return this.g.sunT < 2.5 && Math.sin(t * 16) > 0 ? '#ffffff' : '#ffd24a';
        return c.state === 'bubbled' ? '#bfefff' : c.def.color;
    }

    drawDom(t, heading) {
        const g = this.g, mz = this.reef.maze, c = this.dom.getContext('2d'), n = this.dom.width;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, n, n);
        c.translate(n / 2, n / 2);
        c.rotate(heading);
        c.scale(n / SIZE, n / SIZE);
        c.drawImage(this.canvas, -SIZE / 2, -SIZE / 2);
        const X = x => this.px(x / TILE + (mz.w - 1) / 2) - SIZE / 2, Z = z => this.pz(z / TILE + (mz.h - 1) / 2) - SIZE / 2;
        c.strokeStyle = '#c9302c';
        c.lineWidth = 6;
        c.beginPath(); c.arc(X(this.reef.start.x), Z(this.reef.start.z), this.reef.home ? 18 + Math.sin(t * 8) * 5 : 13, 0, 7); c.stroke();
        for (const k of g.creatures) {
            if (k.state === 'gone') continue;
            c.fillStyle = this.dotColor(k, t);
            c.strokeStyle = '#04202e';
            c.lineWidth = 3;
            c.beginPath(); c.arc(X(k.x), Z(k.z), k.hunting ? 15 + Math.sin(t * 12) * 3 : 12, 0, 7); c.fill(); c.stroke();
        }
        c.translate(X(g.player.x), Z(g.player.z));
        c.rotate(-heading);
        c.fillStyle = '#08283a';
        c.beginPath(); c.moveTo(0, -20); c.lineTo(13, 14); c.lineTo(0, 7); c.lineTo(-13, 14); c.fill();
    }
}

function panel(w, h, width, height, x, y, z) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false }));
    mesh.position.set(x, y, z);
    mesh.renderOrder = 1001;
    return { ctx: canvas.getContext('2d'), tex, mesh, key: '' };
}

const overlay = (color, o) => new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false, ...o });

export class Hud {
    constructor(game) {
        this.g = game;
        this.el = {
            hud: $('hud'), score: $('h-score'), pearls: $('h-pearls'), air: $('h-air'), bubbles: $('h-bubbles'), depth: $('h-dive'),
            msg: $('message'), msgTitle: $('msg-title'), msgSub: $('msg-sub'),
            fade: $('fade'), hint: $('hint'), cross: $('crosshair'), motion: $('h-motion'),
        };
        this.text = {};
        this.msg = null;
        this.hintText = '';
        this.hintUntil = 0;
        this.stepFlash = 0;
        this.jumpFlash = 0;

        // Head-locked things are children of the camera.
        this.vr = new THREE.Group();
        this.vr.visible = false;
        this.bar = panel(1024, 96, 0.78, 0.073, 0, 0.26, -0.95);
        this.box = panel(1024, 512, 0.8, 0.4, 0, -0.02, -0.95);
        this.vr.add(this.bar.mesh, this.box.mesh);
        this.reticle = new THREE.Mesh(new THREE.RingGeometry(0.005, 0.008, 24), overlay(0xffffff, { opacity: 0.55 }));
        this.reticle.position.z = -0.95;
        this.reticle.renderOrder = 1002;
        this.vr.add(this.reticle);
        this.veil = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), overlay(0x000000, { opacity: 0, side: THREE.BackSide }));
        this.veil.renderOrder = 1000;
        // The rim of the diving helmet: a still frame around the view, which also makes walking easier on the stomach.
        this.helmet = new THREE.Group();
        const rim = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 10, 0, Math.PI * 2, 0.93, 1.1), overlay(0x120d08, { opacity: 1, side: THREE.BackSide }));
        const trim = new THREE.Mesh(new THREE.SphereGeometry(0.99, 48, 1, 0, Math.PI * 2, 0.915, 0.03), overlay(0xd99a3c, { opacity: 0.9, side: THREE.BackSide }));
        rim.renderOrder = 900;
        trim.renderOrder = 901;
        this.helmet.add(rim, trim);
        this.helmet.rotation.x = -Math.PI / 2;
        // Arrows around the centre that point to creatures close by.
        const tri = new THREE.Shape([[0, 0.024], [0.02, -0.01], [0, -0.002], [-0.02, -0.01]].map(p => new THREE.Vector2(...p)));
        const triGeo = new THREE.ShapeGeometry(tri);
        this.arrows = Array.from({ length: 5 }, () => {
            const m = new THREE.Mesh(triGeo, overlay(0xffffff));
            m.renderOrder = 1002;
            m.visible = false;
            return m;
        });
        game.camera.add(this.vr, this.veil, this.helmet, ...this.arrows);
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

    updateArrows() {
        const g = this.g, P = g.player;
        this.arrows.forEach((m, i) => {
            const c = g.creatures[i];
            m.visible = false;
            if (!c || g.state !== 'playing' || !c.harmful) return;
            const steps = g.playerField[g.reef.maze.index(c.cx, c.cz)];
            if (steps < 0 || steps > 7) return;
            const dx = c.x - P.x, dz = c.z - P.z;
            const a = Math.atan2(dx * -g.fwd.z + dz * g.fwd.x, dx * g.fwd.x + dz * g.fwd.z); // 0 ahead, + to the right
            if (Math.abs(a) < 0.45 && g.reef.maze.visible(P.x, P.z, c.x, c.z)) return; // you can see it
            m.visible = true;
            m.material.color.set(c.def.color);
            m.material.opacity = (1 - steps / 9) * (c.hunting ? 0.75 + Math.sin(g.gameTime * 12) * 0.25 : 0.6);
            m.position.set(Math.sin(a) * 0.2, Math.cos(a) * 0.2, -0.95);
            m.rotation.z = -a;
            m.scale.setScalar(c.hunting ? 1.35 : 1);
        });
    }

    update(dt) {
        const g = this.g, vr = g.inVR;
        const showHud = g.state !== 'title';
        const score = String(g.score);
        const pearls = g.reef.home ? 'Back to the bell!' : `${g.reef.pearls.length - g.reef.pearlsLeft} / ${g.reef.pearls.length}`;
        const air = '●'.repeat(Math.max(0, g.air)) + '○'.repeat(Math.max(0, 3 - g.air));
        const bubbles = String(g.bubbles);
        const dive = String(g.levelNo + 1);
        this.stepFlash = Math.max(0, this.stepFlash - dt);
        this.jumpFlash = Math.max(0, this.jumpFlash - dt);
        const hint = g.gameTime < this.hintUntil ? this.hintText : '';
        this.updateArrows();
        this.helmet.visible = showHud;

        // Page overlay
        this.el.hud.classList.toggle('hidden', !showHud || vr);
        this.set('score', this.el.score, score);
        this.set('pearls', this.el.pearls, pearls);
        this.set('air', this.el.air, air);
        this.set('bubbles', this.el.bubbles, bubbles);
        this.set('dive', this.el.depth, dive);
        const msgKey = this.msg ? this.msg.title + '|' + this.msg.sub : '';
        if (this.text.msg !== msgKey) {
            this.text.msg = msgKey;
            if (this.msg) {
                this.el.msgTitle.textContent = this.msg.title;
                this.el.msgSub.textContent = this.msg.sub;
            }
        }
        this.el.msg.classList.toggle('hidden', !this.msg || vr);
        this.set('hint', this.el.hint, hint);
        this.el.hint.classList.toggle('hidden', !hint || vr);
        this.el.cross.classList.toggle('hidden', vr || g.state !== 'playing');
        const tint = g.tint, dark = g.fade > 0.01;
        this.el.fade.style.background = dark ? '#02101c' : tint.css;
        this.el.fade.style.opacity = vr ? '0' : String(dark ? g.fade : tint.alpha);
        this.el.motion.className = this.jumpFlash > 0 ? 'jump' : this.stepFlash > 0 ? 'step' : g.sensorStale ? 'stale' : '';

        // VR panels
        this.vr.visible = this.veil.visible = vr;
        if (!vr) return;
        const veil = this.veil.material;
        if (dark) { veil.color.set(0x02101c); veil.opacity = g.fade; } else { veil.color.set(tint.color); veil.opacity = tint.alpha; }
        this.veil.visible = veil.opacity > 0.005;
        // Looking down at the chart: get out of its way.
        const reading = g.state === 'playing' && g.gaze.y < -0.45;
        this.bar.mesh.visible = !reading;
        this.box.mesh.visible = !reading && !!(this.msg || hint);
        this.reticle.visible = g.state === 'playing' && !reading;

        const barKey = [score, pearls, air, bubbles, dive, this.stepFlash > 0, this.jumpFlash > 0, showHud, g.sensorStale].join('|');
        if (barKey !== this.bar.key) {
            this.bar.key = barKey;
            const c = this.bar.ctx;
            c.clearRect(0, 0, 1024, 96);
            if (showHud) {
                c.fillStyle = 'rgba(2,24,38,0.6)';
                roundRect(c, 2, 2, 1020, 92, 46);
                c.textBaseline = 'middle';
                c.textAlign = 'center';
                const cell = (x, label, value, col = '#fff') => {
                    c.font = `500 20px ${FONT}`;
                    c.fillStyle = '#9fdcec';
                    c.fillText(label, x, 26);
                    c.font = `600 34px ${FONT}`;
                    c.fillStyle = col;
                    c.fillText(value, x, 62);
                };
                cell(90, 'DIVE', dive);
                cell(230, 'SCORE', score);
                cell(480, 'PEARLS', pearls, g.reef.home ? '#ffd970' : '#fff');
                cell(720, 'AIR', air, g.air === 1 ? '#ff7a6a' : '#8ff0c8');
                cell(870, 'BUBBLES', bubbles);
                // Body-motion light: green = step, yellow = hop, red = motion sensor not reporting.
                c.fillStyle = this.jumpFlash > 0 ? '#ffd83a' : this.stepFlash > 0 ? '#44e060' : g.sensorStale ? '#ff3030' : 'rgba(255,255,255,0.25)';
                c.beginPath(); c.arc(968, 48, 13, 0, 7); c.fill();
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
                c.fillStyle = 'rgba(2,24,38,0.72)';
                roundRect(c, 60, 50, 904, 320, 40);
                c.fillStyle = '#ffe2a0';
                c.font = `600 72px ${FONT}`;
                c.fillText(this.msg.title, 512, 122);
                c.fillStyle = '#fff';
                c.font = `500 34px ${FONT}`;
                wrap(c, this.msg.sub, 512, 262, 840, 44);
            }
            if (hint) {
                c.fillStyle = 'rgba(2,24,38,0.72)';
                roundRect(c, 60, 400, 904, 104, 40);
                c.fillStyle = '#ffe2a0';
                c.font = `500 32px ${FONT}`;
                wrap(c, hint, 512, 452, 840, 40);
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
    lines.forEach((l, i) => c.fillText(l, x, y + (i - (lines.length - 1) / 2) * lineH));
}

