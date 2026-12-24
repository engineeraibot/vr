// Particles, floating score numbers and the bubble the player blows.
import * as THREE from 'three';
import { TEX } from './materials.js';

const MAX = 220;
const _v = new THREE.Vector3();

class Pool {
    constructor(scene, map, size, blending) {
        this.pos = new Float32Array(MAX * 3).fill(-99);
        this.col = new Float32Array(MAX * 3);
        this.p = Array.from({ length: MAX }, () => ({ life: 0 }));
        this.next = 0;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
        g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
        this.points = new THREE.Points(g, new THREE.PointsMaterial({ map, size, vertexColors: true, transparent: true, depthWrite: false, blending }));
        this.points.frustumCulled = false;
        scene.add(this.points);
    }

    add(x, y, z, vx, vy, vz, life, color, buoy) {
        const i = this.next;
        this.next = (i + 1) % MAX;
        Object.assign(this.p[i], { x, y, z, vx, vy, vz, life, max: life, buoy, r: color.r, g: color.g, b: color.b });
    }

    update(dt) {
        for (let i = 0; i < MAX; i++) {
            const p = this.p[i];
            if (p.life <= 0) continue;
            p.life -= dt;
            const drag = Math.exp(-2.5 * dt);
            p.vx *= drag;
            p.vz *= drag;
            p.vy = p.vy * drag + p.buoy * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            const k = Math.max(0, p.life / p.max);
            this.pos.set(p.life > 0 ? [p.x, p.y, p.z] : [0, -99, 0], i * 3);
            this.col.set([p.r * k, p.g * k, p.b * k], i * 3);
        }
        this.points.geometry.attributes.position.needsUpdate = true;
        this.points.geometry.attributes.color.needsUpdate = true;
    }
}

export class Fx {
    constructor(game) {
        this.game = game;
        this.sparks = new Pool(game.scene, TEX.glow, 0.16, THREE.AdditiveBlending);
        this.bubbles = new Pool(game.scene, TEX.bubble, 0.13, THREE.AdditiveBlending);
        this.c = new THREE.Color();
        this.popups = Array.from({ length: 6 }, () => {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 64;
            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false }));
            s.scale.set(1.2, 0.3, 1);
            s.renderOrder = 50;
            s.visible = false;
            game.scene.add(s);
            return { s, canvas, tex, t: 0 };
        });
        this.nextPopup = 0;
        // The bubble shot
        this.shot = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.bubble, transparent: true, depthWrite: false, fog: false }));
        this.shot.visible = false;
        game.scene.add(this.shot);
        this.shotTarget = null;
    }

    burst(x, y, z, color, n = 10, speed = 1.5) {
        this.c.set(color);
        for (let i = 0; i < n; i++) {
            const a = Math.random() * 6.3, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u) * speed * (0.5 + Math.random() * 0.5);
            this.sparks.add(x, y, z, Math.cos(a) * r, u * speed, Math.sin(a) * r, 0.5 + Math.random() * 0.4, this.c, 0.3);
        }
    }

    fizz(x, y, z, n = 6, spread = 0.3) {
        this.c.set(0xcff6ff);
        const r = () => (Math.random() - 0.5) * spread * 2;
        for (let i = 0; i < n; i++) this.bubbles.add(x + r(), y + r(), z + r(), r(), Math.random() * 0.5, r(), 1.2 + Math.random(), this.c, 1.8);
    }

    popup(x, y, z, text, color = '#fff') {
        const p = this.popups[this.nextPopup];
        this.nextPopup = (this.nextPopup + 1) % this.popups.length;
        const c = p.canvas.getContext('2d');
        c.clearRect(0, 0, 256, 64);
        c.font = '600 44px Fredoka, "Trebuchet MS", sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineWidth = 8;
        c.strokeStyle = 'rgba(0,20,40,0.8)';
        c.strokeText(text, 128, 34);
        c.fillStyle = color;
        c.fillText(text, 128, 34);
        p.tex.needsUpdate = true;
        p.s.position.set(x, y, z);
        p.s.visible = true;
        p.t = 1.4;
    }

    blow(from, target) {
        this.shot.position.copy(from);
        this.shot.visible = true;
        this.shotTarget = target;
        this.shotT = 0;
    }

    clear() {
        this.shot.visible = false;
        this.shotTarget = null;
        for (const p of this.popups) p.s.visible = false;
    }

    update(dt) {
        this.sparks.update(dt);
        this.bubbles.update(dt);
        for (const p of this.popups) {
            if (!p.s.visible) continue;
            p.t -= dt;
            p.s.position.y += dt * 0.5;
            p.s.material.opacity = Math.min(1, p.t * 2);
            if (p.t <= 0) p.s.visible = false;
        }
        if (this.shotTarget) {
            const c = this.shotTarget;
            this.shotT += dt;
            _v.set(c.x, 1, c.z).sub(this.shot.position);
            const d = _v.length(), step = 13 * dt;
            this.shot.scale.setScalar(Math.min(1.1, 0.3 + this.shotT * 2.5));
            if (d <= step + 0.3) {
                this.shotTarget = null;
                this.shot.visible = false;
                this.game.bubbleHit(c);
            } else this.shot.position.addScaledVector(_v, step / d);
        }
    }
}
