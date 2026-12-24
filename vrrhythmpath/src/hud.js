// Score panel, messages and menus. All of it lives in the 3D scene, so it looks and works the
// same in a headset and on a normal screen.
import * as THREE from 'three';
import { STREAK_PER_MULT, AURORA_ORBS } from './judge.js';

const FONT = 'Outfit, system-ui, sans-serif';
const INK = 'rgba(12,9,34,.82)';
const _v = new THREE.Vector3();

function rounded(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
}

function star(c, x, y, r, on) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r;
        c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    c.closePath();
    c.fillStyle = on ? '#ffd76a' : 'rgba(255,255,255,.16)';
    c.fill();
}

// A canvas shown on a flat panel. draw() is only called when its key changes.
class Panel {
    constructor(pxW, pxH, width) {
        this.cv = document.createElement('canvas');
        this.cv.width = pxW;
        this.cv.height = pxH;
        this.c = this.cv.getContext('2d');
        this.tex = new THREE.CanvasTexture(this.cv);
        this.tex.colorSpace = THREE.SRGBColorSpace;
        this.tex.anisotropy = 4;
        this.w = width;
        this.h = width * pxH / pxW;
        this.mesh = new THREE.Mesh(
            new THREE.PlaneGeometry(this.w, this.h),
            new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, depthTest: false, fog: false }),
        );
        this.mesh.renderOrder = 30;
        this.key = null;
    }

    paint(key, draw) {
        if (key === this.key) return;
        this.key = key;
        this.c.clearRect(0, 0, this.cv.width, this.cv.height);
        this.c.textBaseline = 'middle';
        draw(this.c, this.cv.width, this.cv.height);
        this.tex.needsUpdate = true;
    }

    dispose() {
        this.tex.dispose();
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
    }
}

// Shrinks the font until the text fits.
function fit(c, text, x, y, max, size, weight = 700) {
    do c.font = `${weight} ${size}px ${FONT}`; while (c.measureText(text).width > max && (size -= 2) > 10);
    c.fillText(text, x, y);
}

export class Hud {
    constructor(stage) {
        this.board = new Panel(1024, 256, 4.8);
        this.board.mesh.position.set(0, 3.35, -9);
        this.note = new Panel(1024, 256, 3.4);
        this.note.mesh.position.set(0, 2.1, -6.5);
        this.note.mesh.renderOrder = 31;
        this.noteUntil = 0;
        this.time = 0;
        stage.add(this.board.mesh, this.note.mesh);
        this.board.mesh.visible = this.note.mesh.visible = false;
    }

    message(title, sub = '', seconds = 3) {
        this.noteUntil = this.time + seconds;
        this.note.paint(title + '|' + sub, (c, w, h) => {
            c.fillStyle = INK;
            rounded(c, 8, 8, w - 16, h - 16, 48);
            c.fill();
            c.textAlign = 'center';
            c.fillStyle = '#fff';
            fit(c, title, w / 2, sub ? h * 0.36 : h / 2, w - 100, 92, 800);
            c.fillStyle = '#ffe3b8';
            if (sub) fit(c, sub, w / 2, h * 0.73, w - 90, 50, 500);
        });
    }

    clear() { this.noteUntil = 0; }

    update(dt, run, t, progress) {
        this.time += dt;
        const left = this.noteUntil - this.time;
        this.note.mesh.visible = left > 0;
        this.note.mesh.material.opacity = Math.min(1, Math.max(0, left) * 4);
        this.board.mesh.visible = !!run;
        if (!run) return;
        const aurora = run.aurora(t), e = Math.round(run.energy), p = Math.round(progress * 100);
        const pips = run.mult === 4 ? STREAK_PER_MULT : run.streak % STREAK_PER_MULT;
        this.board.paint([run.score, run.mult, pips, e, run.charge, aurora, p].join(), (c, w, h) => {
            c.fillStyle = INK;
            rounded(c, 6, 6, w - 12, h - 12, 44);
            c.fill();
            // How far along the bridge you are.
            c.fillStyle = 'rgba(255,255,255,.14)';
            c.fillRect(50, h - 34, w - 100, 8);
            c.fillStyle = '#fff';
            c.fillRect(50, h - 34, (w - 100) * progress, 8);

            c.textAlign = 'left';
            c.fillStyle = '#b9b3dc';
            c.font = `600 34px ${FONT}`;
            c.fillText('Score', 50, 56);
            c.textAlign = 'right';
            c.fillText('Bridge', w - 50, 56);
            c.textAlign = 'left';
            c.fillStyle = '#fff';
            fit(c, run.score.toLocaleString('en-US'), 50, 128, 300, 84, 800);

            c.textAlign = 'center';
            c.fillStyle = aurora ? '#8dffcf' : ['#fff', '#8ad8ff', '#c8a2ff', '#ffd76a'][run.mult - 1];
            c.font = `800 120px ${FONT}`;
            c.fillText('×' + run.mult * (aurora ? 2 : 1), w / 2, 92);
            for (let i = 0; i < STREAK_PER_MULT; i++) {
                c.globalAlpha = i < pips ? 1 : 0.2;
                c.beginPath();
                c.arc(w / 2 + (i - 3.5) * 28, 178, 9, 0, 7);
                c.fill();
            }
            c.globalAlpha = 1;

            c.fillStyle = 'rgba(255,255,255,.14)';
            rounded(c, w - 350, 92, 300, 40, 20);
            c.fill();
            c.fillStyle = e > 50 ? '#7dffb8' : e > 25 ? '#ffb84a' : '#ff5a4a';
            if (e > 0) { rounded(c, w - 350, 92, Math.max(40, 3 * e), 40, 20); c.fill(); }
            for (let i = 0; i < AURORA_ORBS; i++) {
                c.fillStyle = i < run.charge || aurora ? '#8dffcf' : 'rgba(255,255,255,.18)';
                c.beginPath();
                c.arc(w - 66 - i * 44, 176, 14, 0, 7);
                c.fill();
            }
        });
    }
}

// Buttons floating in front of you. Look at one for a moment, or tap / click it.
const DWELL = 1.4;

export class Menu {
    constructor(stage) {
        this.group = new THREE.Group();
        stage.add(this.group);
        this.items = [];
        this.hover = null;
        this.dwell = 0;
        this.ray = new THREE.Raycaster();
        this.group.visible = false;
    }

    // rows: [[{ w, h, draw, action, disabled }, ...], ...] from top to bottom, sizes in metres.
    show(rows, vr, camera) {
        this.clear();
        const wide = vr || camera.aspect > 1.15;
        if (!wide) rows = rows.flatMap(r => { const out = []; for (let i = 0; i < r.length; i += 2) out.push(r.slice(i, i + 2)); return out; });
        const gap = 0.12;
        const total = rows.reduce((a, r) => a + r[0].h + gap, -gap);
        const maxW = Math.max(...rows.map(r => r.reduce((a, b) => a + b.w + gap, -gap)));
        // In a headset the menu curves around you; on a screen it is flat and scaled to fit.
        const R = 3.1;
        let y = total / 2;
        for (const row of rows) {
            const rowW = row.reduce((a, b) => a + b.w + gap, -gap);
            let x = -rowW / 2;
            for (const it of row) {
                const px = 380;
                const p = new Panel(Math.round(it.w * px), Math.round(it.h * px), it.w);
                p.paint('x', (c, w, h) => {
                    if (!it.bare) {
                        c.fillStyle = it.color || INK;
                        rounded(c, 5, 5, w - 10, h - 10, Math.min(38, h * 0.28));
                        c.fill();
                        c.lineWidth = 3;
                        c.strokeStyle = 'rgba(255,255,255,.28)';
                        c.stroke();
                    }
                    it.draw(c, w, h);
                });
                const cx = x + it.w / 2, cy = y - it.h / 2;
                if (vr) {
                    const a = cx / R;
                    p.mesh.position.set(Math.sin(a) * R, cy, -Math.cos(a) * R);
                    p.mesh.rotation.y = -a;
                } else p.mesh.position.set(cx, cy, 0);
                this.group.add(p.mesh);
                this.items.push({ ...it, panel: p });
                x += it.w + gap;
            }
            y -= row[0].h + gap;
        }
        this.group.rotation.x = vr ? 0 : camera.rotation.x;
        if (vr) this.group.position.set(0, 1.65, 0);
        else {
            const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
            const d = Math.max(total / 2 / half, maxW / 2 / half / camera.aspect) * 1.12;
            camera.getWorldDirection(_v);
            this.group.position.set(0, camera.getWorldPosition(new THREE.Vector3()).y + _v.y / -_v.z * d, -d);
        }
        this.group.visible = true;
        this.age = 0;
    }

    clear() {
        for (const i of this.items) { this.group.remove(i.panel.mesh); i.panel.dispose(); }
        this.items = [];
        this.hover = null;
        this.dwell = 0;
        this.group.visible = false;
    }

    // origin/dir: where you look (headset) or point (screen). Returns 0..1, how close a gaze is to clicking.
    update(dt, origin, dir, gaze) {
        if (!this.group.visible) return 0;
        this.age += dt;
        this.ray.set(origin, dir);
        const hits = this.ray.intersectObjects(this.items.filter(i => i.action && !i.disabled).map(i => i.panel.mesh));
        const hit = hits.length ? this.items.find(i => i.panel.mesh === hits[0].object) : null;
        if (hit !== this.hover) { this.hover = hit; this.dwell = 0; }
        for (const i of this.items) {
            const m = i.panel.mesh, s = i === hit ? 1.06 : 1;
            m.scale.setScalar(m.scale.x + (s - m.scale.x) * (1 - Math.exp(-dt * 14)));
            m.renderOrder = i === hit ? 32 : 30;
            m.material.opacity = Math.min(1, this.age * 4) * (i.disabled ? 0.5 : 1);
        }
        if (gaze && hit && this.age > 0.6) {
            this.dwell += dt;
            if (this.dwell > DWELL) { this.click(); return 0; }
        }
        return gaze ? this.dwell / DWELL : 0;
    }

    click() {
        const h = this.hover;
        if (!h || this.age < 0.25) return false;
        this.hover = null;
        this.dwell = 0;
        h.action();
        return true;
    }
}

// ---------------------------------------------------------------- menu pieces

export const button = (label, action, { w = 1.25, h = 0.36, color, sub, disabled } = {}) => ({
    w, h, color, action, disabled,
    draw(c, W, H) {
        c.textAlign = 'center';
        c.fillStyle = '#fff';
        fit(c, label, W / 2, sub ? H * 0.36 : H / 2 + 3, W - 44, sub ? 46 : 56, 700);
        c.fillStyle = '#ffe3b8';
        if (sub) fit(c, sub, W / 2, H * 0.73, W - 40, 32, 500);
    },
});

export const heading = (title, sub, w = 3.6) => ({
    w, h: sub ? 0.62 : 0.4, bare: true,
    draw(c, W, H) {
        c.textAlign = 'center';
        c.shadowColor = 'rgba(8,4,24,.9)';
        c.shadowBlur = 18;
        c.fillStyle = '#fff';
        fit(c, title, W / 2, sub ? H * 0.34 : H / 2, W - 40, 108, 800);
        c.fillStyle = '#ffe3b8';
        if (sub) fit(c, sub, W / 2, H * 0.8, W - 40, 50, 600);
    },
});

export const songCard = (song, n, save, open, action) => ({
    w: 0.98, h: 1.06, action, disabled: !open,
    draw(c, W, H) {
        c.textAlign = 'left';
        c.fillStyle = '#b9b3dc';
        c.font = `600 34px ${FONT}`;
        c.fillText('Bridge ' + n, 34, 52);
        c.textAlign = 'right';
        c.fillText(song.bpm + ' bpm', W - 34, 52);
        c.textAlign = 'left';
        c.fillStyle = '#fff';
        const words = song.title.split(' ');
        const cut = words.length > 1 ? words.length - 1 : 1;
        fit(c, words.slice(0, cut).join(' '), 34, 122, W - 64, 62, 800);
        fit(c, words.slice(cut).join(' '), 34, 186, W - 64, 62, 800);
        c.fillStyle = '#ffe3b8';
        fit(c, open ? song.note : `Cross bridge ${n - 1} first`, 34, 252, W - 64, 32, 500);
        for (let i = 0; i < 5; i++) star(c, 54 + i * 50, 314, 21, save && i < save.stars);
        c.fillStyle = '#fff';
        c.font = `600 32px ${FONT}`;
        if (save) c.fillText(save.score.toLocaleString('en-US'), 34, 366);
    },
});

export const results = r => ({
    w: 3.3, h: 0.98,
    draw(c, W, H) {
        c.textAlign = 'center';
        if (r.stars) for (let i = 0; i < 5; i++) star(c, W / 2 + (i - 2) * 100, 66, 42, i < r.stars);
        c.fillStyle = '#fff';
        fit(c, r.main, W / 2, r.stars ? 168 : 90, W - 80, 88, 800);
        const y = r.stars ? 268 : 210, n = r.facts.length;
        r.facts.forEach(([k, v], i) => {
            const x = W * (i + 0.5) / n;
            c.fillStyle = '#fff';
            fit(c, String(v), x, y, W / n - 20, 54, 700);
            c.fillStyle = '#b9b3dc';
            fit(c, k, x, y + 50, W / n - 20, 34, 500);
        });
    },
});
