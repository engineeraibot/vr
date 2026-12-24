// Small living and moving things: golden crumbs, ants, rolling peas, steam and dust.
import * as THREE from 'three';
import { Builder, ball, tube } from './kit.js';
import { MAT, paint, range } from './textures.js';
import { CRUMBS, MUG, PEA_LANE, TABLE } from './world.js';

const PICKUP = 2;

export class Crumbs {
    constructor(scene) {
        const beamTex = paint(4, 128, g => {
            const s = g.createLinearGradient(0, 0, 0, 128);
            s.addColorStop(0, 'rgba(255,205,90,0)');
            s.addColorStop(1, 'rgba(255,205,90,0.75)');
            g.fillStyle = s;
            g.fillRect(0, 0, 4, 128);
        }, false);
        const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
        const geo = new THREE.IcosahedronGeometry(0.75, 1), p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
            // Same bump for the same corner, so the faceted surface stays closed.
            const k = 1 + 0.2 * Math.sin(p.getX(i) * 9.1 + p.getY(i) * 13.7 + p.getZ(i) * 5.3);
            p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
        }
        geo.computeVertexNormals();
        this.list = CRUMBS.map(([x, y, z]) => {
            const g = new THREE.Group();
            const m = new THREE.Mesh(geo, MAT.gold);
            m.castShadow = true;
            const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.35, 26, 12, 1, true), beamMat);
            beam.position.y = 12.5;
            g.add(m, beam);
            g.position.set(x, y + 1.2, z);
            scene.add(g);
            return { g, m, x, y, z, taken: false, t: 0 };
        });
    }

    get found() { return this.list.filter(c => c.taken).length; }

    reset() { for (const c of this.list) { c.taken = false; c.t = 0; c.g.visible = true; c.g.scale.setScalar(1); } }

    update(dt, time, P, onTake) {
        for (const c of this.list) {
            if (c.taken) {
                if (!c.g.visible) continue;
                c.t += dt * 3;
                c.g.scale.setScalar(Math.max(0.01, 1 - c.t));
                c.g.position.y += dt * 4;
                if (c.t >= 1) c.g.visible = false;
                continue;
            }
            c.m.rotation.y = time * 1.4;
            c.g.position.y = c.y + 1.2 + Math.sin(time * 2 + c.x) * 0.18;
            if (Math.hypot(P.x - c.x, P.z - c.z) < PICKUP && P.y < c.y + 2.4 && P.y + 2.2 > c.y) {
                c.taken = true;
                onTake(c);
            }
        }
    }
}

// A column of ants walks the easiest way across the table: follow them if you are lost.
export class Ants {
    constructor(scene, n = 10) {
        this.curve = new THREE.CatmullRomCurve3([
            [-117, 66], [-100, 33], [-88, 54], [-70, 50], [-54, 44], [-38, 46], [-25, 51.5], [0, 49], [22, 46],
            [31, 30], [39, 23], [40, 6], [60, 1], [76, 6], [88, 16], [97, 14], [105, 14],
        ].map(([x, z]) => new THREE.Vector3(x, 0, z)));
        this.len = this.curve.getLength();
        const legs = k => {
            const b = new Builder();
            b.add('ant', ball(0.42, 14, 10), 0, 0.72, 0.95, { sz: 1.1 });
            b.add('ant', ball(0.36, 14, 10), 0, 0.68, 0.2, { sz: 1.35 });
            b.add('ant', ball(0.56, 16, 12), 0, 0.78, -0.85, { sz: 1.45 });
            for (const s of [-1, 1]) {
                b.add('black', ball(0.1, 8, 6), s * 0.27, 0.86, 1.26);
                b.add('ant', tube([[s * 0.12, 1, 1.25], [s * 0.4, 1.45, 1.6], [s * 0.5, 1.25, 2.05]], 0.045, 8, 5));
                for (let i = -1; i <= 1; i++) {
                    const swing = ((i + 3) % 2 === 0) === (s > 0) ? k : -k;
                    b.add('ant', tube([[s * 0.2, 0.65, 0.2 + i * 0.25], [s * 0.85, 1, 0.2 + i * 0.6 + swing * 0.15], [s * 1.35, 0, 0.2 + i * 0.95 + swing * 0.3]], 0.06, 8, 5));
                }
            }
            return b;
        };
        const frames = [legs(1), legs(-1)];
        const proto = frames.map(f => f.build());
        const load = new Builder();
        load.add('bread', new THREE.IcosahedronGeometry(0.6, 1), 0, 1.35, 1.5, { sy: 0.8 });
        const crumb = load.build();
        this.list = [];
        for (let i = 0; i < n; i++) {
            const g = new THREE.Group();
            const a = proto[0].clone(), b = proto[1].clone();
            g.add(a, b);
            if (i % 2) g.add(crumb.clone());
            scene.add(g);
            this.list.push({ g, a, b, s: i / n * this.len, phase: range(0, 1) });
        }
        this.pos = new THREE.Vector3();
        this.tan = new THREE.Vector3();
    }

    update(dt, P) {
        for (const a of this.list) {
            this.curve.getPointAt(a.s / this.len, this.pos);
            // Wait politely instead of walking through you.
            const near = Math.hypot(P.x - this.pos.x, P.z - this.pos.z) < 2.6 && P.y < 2;
            if (!near) a.s = (a.s + dt * 4.2) % this.len;
            this.curve.getTangentAt(a.s / this.len, this.tan);
            a.g.position.set(this.pos.x, 0, this.pos.z);
            a.g.rotation.y = Math.atan2(this.tan.x, this.tan.z);
            const f = near ? 0 : Math.floor((a.s + a.phase) * 1.8) % 2;
            a.a.visible = f === 0;
            a.b.visible = f === 1;
            const end = Math.min(a.s, this.len - a.s);
            a.g.scale.setScalar(Math.max(0.01, Math.min(1, end / 3)) * 1.15);
        }
    }
}

const PEA_R = 1.5;

export class Peas {
    constructor(scene, sound) {
        this.sound = sound;
        const geo = ball(PEA_R, 20, 14);
        this.list = [0, 1, 2, 3].map(i => {
            const m = new THREE.Mesh(geo, MAT.pea);
            const spot = new THREE.Mesh(ball(0.5, 10, 6).scale(1, 0.3, 1).translate(0, PEA_R * 0.95, 0), MAT.leaf);
            m.add(spot);
            m.castShadow = true;
            scene.add(m);
            return { m, x: 0, y: -999, z: 0, vy: 0, v: 0, wait: 1 + i * 2.3 };
        });
    }

    update(dt, P, onHit) {
        for (const p of this.list) {
            if (p.wait > 0) {
                p.wait -= dt;
                if (p.wait <= 0) {
                    p.x = PEA_LANE.x + range(-3.5, 3.5);
                    p.y = PEA_R + 0.5;
                    p.z = PEA_LANE.z0;
                    p.v = range(12, 16);
                    p.vy = 0;
                    if (Math.hypot(P.x - p.x, P.z - p.z) < 60) this.sound.play('pea');
                }
                p.m.visible = p.wait <= 0;
                continue;
            }
            p.z += p.v * dt;
            if (p.z > TABLE.hz || p.y > PEA_R) p.vy -= 22 * dt;
            p.y += p.vy * dt;
            if (p.z < TABLE.hz && p.y < PEA_R) { p.y = PEA_R; p.vy = 0; }
            p.m.position.set(p.x, p.y, p.z);
            p.m.rotation.x += p.v / PEA_R * dt;
            const d = Math.hypot(P.x - p.x, P.z - p.z);
            if (d < PEA_R + 0.4 && P.y < p.y + PEA_R && P.y + 1.8 > p.y - PEA_R) onHit(p);
            if (p.y < -140) p.wait = range(0.3, 1.6);
        }
    }
}

const puffTexture = () => paint(64, 64, g => {
    const s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    s.addColorStop(0, 'rgba(255,255,255,0.9)');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, 64, 64);
}, false);

export class Steam {
    constructor(scene) {
        const tex = puffTexture();
        this.list = [];
        for (let i = 0; i < 16; i++) {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
            scene.add(s);
            this.list.push({ s, t: i / 16, a: range(0, 6) });
        }
        // Dust drifting in the window light.
        const pos = new Float32Array(260 * 3);
        for (let i = 0; i < pos.length; i += 3) {
            pos[i] = range(-125, 125);
            pos[i + 1] = range(1, 50);
            pos[i + 2] = range(-70, 75);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        this.dust = new THREE.Points(g, new THREE.PointsMaterial({ map: tex, size: 0.28, transparent: true, opacity: 0.6, depthWrite: false, color: 0xfff0c8 }));
        scene.add(this.dust);
    }

    update(dt, time) {
        for (const p of this.list) {
            p.t = (p.t + dt * 0.14) % 1;
            const r = 1 + p.t * 1.4, a = p.a + time * 0.5;
            p.s.position.set(MUG.x + Math.cos(a) * r, MUG.cocoa + 1 + p.t * 24, MUG.z + Math.sin(a) * r);
            p.s.scale.setScalar(3 + p.t * 5);
            p.s.material.opacity = 0.34 * Math.sin(p.t * Math.PI);
        }
        this.dust.position.set(Math.sin(time * 0.1) * 3, Math.sin(time * 0.17) * 1.5, Math.cos(time * 0.08) * 3);
    }
}
