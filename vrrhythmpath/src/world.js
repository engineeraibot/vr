// Everything you see: sky, scenery, the bridge, the steps coming towards you and the effects.
import * as THREE from 'three';

export const SPACING = 1.9;     // metres of bridge per beat
export const REACH = 3;         // the frame where steps are due floats this far ahead of your feet
const HALF = SPACING / 2;       // one plank per eighth-note
const WIDTH = 2.3;
const PLANKS = 52, NOTES = 20, SCENERY = 44, SCENERY_LEN = 96, SPARKS = 260;

export const THEMES = {
    dawn: { top: 0x1a2456, horizon: 0xf0886a, abyss: 0x261a44, plank: 0xf6c49c, left: 0x58e6d2, right: 0xff86ac, stars: 0.35, aurora: 0, prop: 'rocks', tint: [0x8a6aa8, 0xc88098, 0x6a5a98] },
    lanterns: { top: 0x0b0f30, horizon: 0x84324c, abyss: 0x140b28, plank: 0xffa24e, left: 0x6fe3ff, right: 0xff7a9c, stars: 0.8, aurora: 0, prop: 'lanterns', tint: [0xff8a3c, 0xffb74e, 0xff5e4a] },
    neon: { top: 0x05040f, horizon: 0x6a1890, abyss: 0x080418, plank: 0x36b8ff, left: 0x2cffe0, right: 0xff3cae, stars: 0.3, aurora: 0, prop: 'towers', tint: [0x40c8ff, 0xff4cc0, 0x9a6cff] },
    clockwork: { top: 0x08191f, horizon: 0x357a58, abyss: 0x071512, plank: 0xe6bd55, left: 0x7cf0a6, right: 0xffa35c, stars: 0.4, aurora: 0.15, prop: 'gears', tint: [0xd9a441, 0xb87333, 0x8fb06a] },
    aurora: { top: 0x030818, horizon: 0x11505e, abyss: 0x040f1e, plank: 0x93dcff, left: 0x62ffc8, right: 0xc48cff, stars: 1, aurora: 1, prop: 'crystals', tint: [0x7fe8ff, 0x9d8cff, 0x6affc4] },
};
const GOLD = 0xffcf3f;
export const GRADE_COLOR = { perfect: '#fff2a8', great: '#8affd2', ok: '#a9c7ff', miss: '#ff6a6a', stray: '#c9a0a0' };

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const _e = new THREE.Euler(), _c = new THREE.Color(), _c2 = new THREE.Color();
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
const clamp = THREE.MathUtils.clamp;

// A small repeatable random generator, so the scenery is the same every time.
function random(seed) {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export function texture(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

// A shoe print: the sole and, separately, the heel.
function footPath(c) {
    c.beginPath();
    c.moveTo(34, 150);
    c.bezierCurveTo(30, 118, 10, 96, 16, 56);
    c.bezierCurveTo(22, 14, 62, 4, 88, 22);
    c.bezierCurveTo(118, 44, 116, 92, 100, 120);
    c.bezierCurveTo(94, 132, 92, 140, 92, 150);
    c.closePath();
    c.moveTo(34, 172);
    c.lineTo(92, 172);
    c.bezierCurveTo(98, 214, 90, 246, 63, 246);
    c.bezierCurveTo(36, 246, 28, 214, 34, 172);
    c.closePath();
}

const basic = o => new THREE.MeshBasicMaterial(o);
const glow = o => basic({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });

function instanced(geo, mat, n) {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) { m.setMatrixAt(i, HIDDEN); m.setColorAt(i, _c.set(0xffffff)); }
    return m;
}

export class World {
    constructor(scene) {
        this.scene = scene;
        this.stage = new THREE.Group();     // moves along the bridge with you
        scene.add(this.stage);
        scene.fog = new THREE.Fog(0, 14, 62);
        this.time = 0;
        this.pulse = 0;
        this.glowUp = 0;                    // aurora bonus, eased 0..1
        this.built = null;
        this.run = null;
        this.fallT = -1;
        this.makeSky();
        this.makeBridge();
        this.makeNotes();
        this.makeEffects();
        this.props = null;
        this.setTheme('dawn');
    }

    makeSky() {
        const U = this.sky = {
            top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, abyss: { value: new THREE.Color() },
            stars: { value: 0 }, aurora: { value: 0 }, time: { value: 0 }, pulse: { value: 0 },
        };
        const mat = new THREE.ShaderMaterial({
            uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
            vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `
                uniform vec3 top, horizon, abyss;
                uniform float stars, aurora, time, pulse;
                varying vec3 d;
                float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
                void main() {
                    vec3 n = normalize(d);
                    vec3 col = n.y > 0.0 ? mix(horizon, top, pow(clamp(n.y * 1.7, 0.0, 1.0), 0.55)) : mix(horizon, abyss, pow(clamp(-n.y * 4.0, 0.0, 1.0), 0.5));
                    vec3 g = n * 90.0;
                    vec3 cell = floor(g);
                    float h = hash(cell);
                    if (h > 0.985) {
                        float r = length(fract(g) - 0.5);
                        col += smoothstep(0.28, 0.0, r) * stars * smoothstep(-0.05, 0.35, n.y) * (0.6 + 0.4 * sin(time * 2.0 + h * 900.0));
                    }
                    if (aurora > 0.01 && n.y > 0.0) {
                        float a = atan(n.x, -n.z);
                        for (int i = 0; i < 3; i++) {
                            float f = float(i);
                            float base = 0.2 + f * 0.15 + 0.07 * sin(a * (2.0 + f) + time * (0.22 + f * 0.07)) + 0.03 * sin(a * 7.0 - time * 0.5);
                            float y = n.y - base;
                            float band = smoothstep(0.0, 0.025, y) * exp(-y * 7.5) * (0.6 + 0.4 * sin(a * 34.0 + time * 0.8 + f * 2.0));
                            col += band * aurora * (0.5 + 0.5 * pulse) * mix(vec3(0.15, 1.0, 0.6), vec3(0.65, 0.25, 1.0), clamp(y * 3.5 + f * 0.25, 0.0, 1.0));
                        }
                    }
                    gl_FragColor = vec4(col, 1.0);
                    #include <colorspace_fragment>
                }`,
        });
        this.dome = new THREE.Mesh(new THREE.SphereGeometry(90, 40, 28), mat);
        this.dome.renderOrder = -10;
        this.dome.frustumCulled = false;
        this.stage.add(this.dome);
    }

    makeBridge() {
        const top = texture(256, 128, (c, w, h) => {
            c.fillStyle = '#8d8d8d'; c.fillRect(0, 0, w, h);
            const g = c.createLinearGradient(0, 0, w, 0);
            g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.55)');
            c.fillStyle = g; c.fillRect(0, 0, w, h);
            c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(4, 4, w - 8, h - 8);
        });
        const geo = new THREE.BoxGeometry(WIDTH, 0.14, HALF * 0.93);
        // Darker sides and underside give the planks some depth without any lights.
        const shade = [0.5, 0.5, 1, 0.25, 0.65, 0.4], col = new Float32Array(72);
        for (let i = 0; i < 24; i++) col.fill(shade[Math.floor(i / 4)], i * 3, i * 3 + 3);
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        this.solid = instanced(geo, basic({ map: top, vertexColors: true }), PLANKS);
        this.ghost = instanced(geo, glow({ map: top, opacity: 0.2 }), PLANKS);
        this.scene.add(this.solid, this.ghost);

        this.railMat = basic({ color: 0xffffff });
        const rail = new THREE.BoxGeometry(0.05, 0.05, 80);
        for (const x of [-1, 1]) {
            const r = new THREE.Mesh(rail, this.railMat);
            r.position.set(x * (WIDTH / 2 + 0.1), 0.06, -34);
            this.stage.add(r);
        }
        this.rails = this.stage.children.slice(-2);
    }

    makeNotes() {
        const foot = texture(128, 256, c => { c.fillStyle = '#fff'; footPath(c); c.fill(); });
        const outline = texture(128, 256, c => { c.strokeStyle = '#fff'; c.lineWidth = 6; footPath(c); c.stroke(); });
        const beam = texture(64, 128, (c, w, h) => {
            const img = c.createImageData(w, h);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4, fall = Math.max(0, 1 - Math.abs(x / (w - 1) * 2 - 1));
                img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
                img.data[i + 3] = 255 * fall * fall * Math.pow(y / h, 2.2);
            }
            c.putImageData(img, 0, 0);
        });
        const flat = new THREE.PlaneGeometry(0.78, 1.4);
        this.feet = instanced(flat, basic({ map: foot, transparent: true, depthWrite: false, side: THREE.DoubleSide }), NOTES);
        this.beams = instanced(new THREE.PlaneGeometry(0.7, 1.3).translate(0, 0.65, 0), glow({ map: beam, opacity: 0.8 }), NOTES);
        this.bars = instanced(new THREE.BoxGeometry(WIDTH * 0.94, 0.2, 0.2), basic({ color: 0xffffff }), 6);
        this.barGlow = instanced(new THREE.PlaneGeometry(WIDTH * 1.3, 1.5).translate(0, 0.75, 0), glow({ map: beam, opacity: 0.7 }), 6);
        this.scene.add(this.feet, this.beams, this.bars, this.barGlow);

        // The frame where each step is due.
        const F = this.frame = new THREE.Group();
        F.position.set(0, 0.1, -REACH);
        this.frameMat = glow({ color: 0xffffff, opacity: 0.9 });
        const long = new THREE.BoxGeometry(WIDTH + 0.1, 0.03, 0.05), short = new THREE.BoxGeometry(0.05, 0.03, 1.5);
        for (const [g, x, z] of [[long, 0, -0.75], [long, 0, 0.75], [short, -WIDTH / 2 - 0.05, 0], [short, WIDTH / 2 + 0.05, 0]]) {
            const b = new THREE.Mesh(g, this.frameMat);
            b.position.set(x, 0, z);
            F.add(b);
        }
        this.targets = [0, 1].map(i => {
            const m = new THREE.Mesh(flat, basic({ map: outline, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
            m.quaternion.copy(FLAT);
            m.position.set(i ? 0.5 : -0.5, 0.01, 0);
            m.scale.x = i ? 1 : -1;
            F.add(m);
            return m;
        });
        this.stage.add(F);

        const orbTex = texture(128, 128, c => {
            const g = c.createRadialGradient(64, 64, 4, 64, 64, 62);
            g.addColorStop(0, '#fff'); g.addColorStop(0.28, 'rgba(255,255,255,.85)'); g.addColorStop(0.4, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g; c.fillRect(0, 0, 128, 128);
        });
        this.glowTex = orbTex;
        this.orbMeshes = [...Array(4)].map(() => {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: orbTex, color: 0x8dffcf, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
            s.visible = false;
            this.scene.add(s);
            return s;
        });

        const G = this.gate = new THREE.Group();
        this.gateMat = basic({ color: 0xffffff });
        const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.12, 10, 48, Math.PI), this.gateMat);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.05, 8, 48, Math.PI), this.gateMat);
        const veil = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40, 0, Math.PI), glow({ color: 0xffffff, opacity: 0.22, side: THREE.DoubleSide }));
        G.add(arch, halo, veil);
        this.scene.add(G);
    }

    makeEffects() {
        const ringGeo = new THREE.RingGeometry(0.82, 1, 40);
        this.rings = [...Array(8)].map(() => {
            const m = new THREE.Mesh(ringGeo, glow({ color: 0xffffff }));
            m.quaternion.copy(FLAT);
            m.visible = false;
            m.t = 9;
            this.scene.add(m);
            return m;
        });
        this.labelTex = {};
        for (const [id, text] of [['perfect', 'Perfect'], ['great', 'Great'], ['ok', 'OK'], ['miss', 'Miss'], ['stray', 'Off beat']]) {
            this.labelTex[id] = texture(512, 128, c => {
                c.font = '800 84px Outfit, system-ui, sans-serif';
                c.textAlign = 'center'; c.textBaseline = 'middle';
                c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = 'rgba(8,6,24,.8)';
                c.strokeText(text, 256, 66);
                c.fillStyle = GRADE_COLOR[id];
                c.fillText(text, 256, 66);
            });
        }
        this.labels = [...Array(4)].map(() => {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false }));
            s.visible = false;
            s.t = 9;
            s.renderOrder = 20;
            this.stage.add(s);
            return s;
        });
        const geo = new THREE.BufferGeometry();
        this.sparkPos = new Float32Array(SPARKS * 3).fill(-999);
        this.sparkCol = new Float32Array(SPARKS * 3);
        this.sparkVel = new Float32Array(SPARKS * 3);
        this.sparkLife = new Float32Array(SPARKS);
        geo.setAttribute('position', new THREE.BufferAttribute(this.sparkPos, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(this.sparkCol, 3));
        this.sparks = new THREE.Points(geo, new THREE.PointsMaterial({
            size: 0.13, map: this.glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
        this.sparks.frustumCulled = false;
        this.scene.add(this.sparks);
        this.sparkI = 0;
    }

    // ------------------------------------------------------------------ themes and scenery

    setTheme(id) {
        const T = this.theme = THEMES[id];
        this.sky.top.value.set(T.top);
        this.sky.horizon.value.set(T.horizon);
        this.sky.abyss.value.set(T.abyss);
        this.sky.stars.value = T.stars;
        // Fog matches the sky low on the horizon, where the bridge disappears.
        this.scene.fog.color.set(T.horizon).lerp(_c.set(T.abyss), 0.55);
        this.targets[0].material.color.set(T.left);
        this.targets[1].material.color.set(T.right);
        if (this.props) { this.scene.remove(this.props); this.props.geometry.dispose(); this.props.dispose(); }
        this.makeProps(T);
    }

    makeProps(T) {
        const r = random(41);
        let geo, mat = new THREE.MeshLambertMaterial({ flatShading: true });
        if (T.prop === 'rocks') {
            geo = new THREE.IcosahedronGeometry(1, 1);
            const p = geo.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const k = 1 + 0.18 * Math.sin(p.getX(i) * 5 + p.getZ(i) * 7);
                p.setXYZ(i, p.getX(i) * k, p.getY(i) * (p.getY(i) < 0 ? 1.5 : 0.35) * k, p.getZ(i) * k);
            }
            geo.computeVertexNormals();
        } else if (T.prop === 'lanterns') {
            geo = new THREE.LatheGeometry([[0.28, -0.75], [0.34, -0.62], [0.62, -0.35], [0.7, 0], [0.62, 0.35], [0.34, 0.62], [0.28, 0.75]].map(a => new THREE.Vector2(...a)), 12);
            mat = basic({ map: texture(64, 128, (c, w, h) => {
                const g = c.createLinearGradient(0, 0, 0, h);
                g.addColorStop(0, '#6b4a40'); g.addColorStop(0.35, '#ffe9c8'); g.addColorStop(0.7, '#fff6e0'); g.addColorStop(1, '#8a5a44');
                c.fillStyle = g; c.fillRect(0, 0, w, h);
                c.fillStyle = 'rgba(90,30,20,.35)';
                for (let y = 8; y < h; y += 15) c.fillRect(0, y, w, 3);
            }) });
        } else if (T.prop === 'towers') {
            geo = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
            mat = basic({ map: texture(64, 256, (c, w, h) => {
                c.fillStyle = '#151226'; c.fillRect(0, 0, w, h);
                for (let y = 6; y < h; y += 10) for (let x = 5; x < w - 6; x += 11) {
                    c.fillStyle = r() > 0.55 ? '#fff' : r() > 0.5 ? '#777' : '#221d3a';
                    c.fillRect(x, y, 6, 5);
                }
                c.fillStyle = '#fff'; c.fillRect(0, 0, w, 3);
            }) });
        } else if (T.prop === 'gears') {
            const s = new THREE.Shape();
            const pts = [];
            for (let i = 0; i < 12; i++) {
                const a = i / 12 * Math.PI * 2, w = Math.PI / 12;
                for (const [da, rad] of [[-w * 0.95, 0.8], [-w * 0.5, 1], [w * 0.5, 1], [w * 0.95, 0.8]]) pts.push(new THREE.Vector2(Math.cos(a + da) * rad, Math.sin(a + da) * rad));
            }
            s.setFromPoints(pts);
            const hole = new THREE.Path();
            hole.absarc(0, 0, 0.45, 0, Math.PI * 2, true);
            s.holes.push(hole);
            geo = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false, curveSegments: 8 });
        } else {
            geo = new THREE.OctahedronGeometry(1, 0).scale(0.42, 1.5, 0.42);
            mat = new THREE.MeshLambertMaterial({ flatShading: true, emissive: 0x1c5a70, emissiveIntensity: 0.6 });
        }
        this.props = instanced(geo, mat, SCENERY);
        this.propData = [...Array(SCENERY)].map((_, i) => {
            const side = i % 2 ? 1 : -1, far = r();
            const d = { x: side * (5 + far * 20), y: -5 + r() * 13, z: (i + r()) / SCENERY * SCENERY_LEN, s: 0.6 + r() * 1.3 + far, rot: r() * 6.28, spin: (r() - 0.5) * 0.7, ph: r() * 6.28, sy: 1 };
            if (T.prop === 'towers') { d.x = side * (7 + far * 22); d.y = -3 + r() * 13; d.s = 2.4 + r() * 2.4; d.sy = 9; d.spin = 0; d.rot = 0; }
            if (T.prop === 'rocks') { d.y = -7 + r() * 9; d.s *= 1.1; }
            this.props.setColorAt(i, _c.set(T.tint[i % 3]).multiplyScalar(0.75 + r() * 0.4));
            return d;
        });
        this.props.instanceColor.needsUpdate = true;
        this.scene.add(this.props);
    }

    // ------------------------------------------------------------------ a run

    // run = null shows an empty, solid bridge (menus).
    setRun(built, run) {
        this.built = built;
        this.run = run;
        this.fallT = -1;
        this.owner = new Map();
        for (const m of [...this.orbMeshes, ...this.rings, ...this.labels]) { m.visible = false; m.t = 9; }
        if (!run) return;
        const at = new Map(run.notes.map(n => [Math.round(n.beat * 2), n]));
        for (const [k, n] of at) {
            this.owner.set(k, n);
            if (!at.has(k + 1)) this.owner.set(k + 1, n);
        }
        this.orbs = built.orbs.map(o => ({ ...o, z: -(o.beat * SPACING + REACH), x: o.side * 2.7, taken: false }));
    }

    noteZ(beat) { return -(beat * SPACING + REACH); }

    // A step landed on the frame.
    burst(note, grade) {
        const T = this.theme;
        const col = _c2.set(note.kind === 'hop' ? GOLD : note.foot ? T.right : T.left);
        const x = note.kind === 'hop' ? 0 : note.foot ? 0.5 : -0.5, z = this.noteZ(note.beat);
        const n = grade === 'perfect' ? 22 : grade === 'great' ? 12 : 5;
        this.ring(x, 0.13, z, col, note.kind === 'hop' ? 1.5 : grade === 'perfect' ? 0.95 : 0.7);
        for (let i = 0; i < (note.kind === 'hop' ? n * 2 : n); i++) {
            const a = Math.random() * 6.28, v = 0.6 + Math.random() * 1.6;
            this.spark(x + (note.kind === 'hop' ? (Math.random() - 0.5) * 2 : 0), 0.15, z, Math.cos(a) * v, 1.6 + Math.random() * 2.6, Math.sin(a) * v - 1.5, col);
        }
        this.label(grade, x);
    }

    ring(x, y, z, col, size) {
        const m = this.rings.reduce((a, b) => (b.t > a.t ? b : a));
        m.t = 0;
        m.size = size;
        m.position.set(x, y, z);
        m.material.color.copy(col);
        m.visible = true;
    }

    label(id, x = 0) {
        const s = this.labels.reduce((a, b) => (b.t > a.t ? b : a));
        s.material.map = this.labelTex[id];
        s.material.needsUpdate = true;
        s.t = 0;
        s.x = x;
        s.visible = true;
    }

    spark(x, y, z, vx, vy, vz, col) {
        const i = this.sparkI = (this.sparkI + 1) % SPARKS;
        this.sparkPos.set([x, y, z], i * 3);
        this.sparkVel.set([vx, vy, vz], i * 3);
        this.sparkLife[i] = 0.9;
        this.sparkCol.set([col.r, col.g, col.b], i * 3);
        this.sparks.geometry.attributes.color.needsUpdate = true;
    }

    takeOrb(o) {
        o.taken = true;
        for (let i = 0; i < 24; i++) {
            const a = Math.random() * 6.28, b = Math.random() * 3.14;
            this.spark(o.x, o.y, o.z, Math.cos(a) * Math.sin(b) * 2.4, Math.cos(b) * 2.4 + 0.8, Math.sin(a) * Math.sin(b) * 2.4 - 2, _c2.set(0x8dffcf));
        }
    }

    collapse() { this.fallT = 0; }

    // beat: position along the song, t: the same in seconds.
    update(dt, beat, t) {
        this.time += dt;
        const { run, theme: T } = this;
        const frac = beat - Math.floor(beat);
        this.pulse = Math.exp(-frac * 4);
        const aurora = run && run.aurora(t) ? 1 : 0;
        this.glowUp += (aurora - this.glowUp) * (1 - Math.exp(-dt * 3));
        this.sky.time.value = this.time;
        this.sky.pulse.value = this.pulse;
        this.sky.aurora.value = Math.max(T.aurora * 0.75, this.glowUp);
        this.stage.position.z = -beat * SPACING;
        if (this.fallT >= 0) this.fallT += dt;

        this.updatePlanks(beat, t);
        this.updateNotes(beat);
        this.updateProps();
        this.updateEffects(dt);

        const e = run ? run.energy / 100 : 1;
        _c.set(e > 0.5 ? T.plank : 0xff4a3a);
        if (e <= 0.5 && e > 0.25) _c.lerp(_c2.set(0xffa53a), (e - 0.25) * 4);
        // The rails flicker when the bridge is about to give way.
        const flick = e < 0.3 ? 0.55 + 0.45 * Math.sin(this.time * 22) : 1;
        this.railMat.color.copy(_c).multiplyScalar((0.55 + 0.45 * this.pulse) * flick);
        if (this.glowUp > 0.02) this.railMat.color.lerp(_c2.set(0x8dffcf), this.glowUp);
        const up = this.fallT < 0;
        for (const r of this.rails) r.visible = up;
        this.frame.visible = !!run && up;
        const s = 1 + 0.05 * this.pulse;
        this.frame.scale.set(s, 1, s);
        this.frameMat.opacity = 0.35 + 0.65 * this.pulse;
    }

    updatePlanks(beat, t) {
        const T = this.theme, run = this.run;
        const k0 = Math.floor((beat - REACH / SPACING) * 2) - 8;
        const spb = this.built ? this.built.spb : 0.6;
        for (let i = 0; i < PLANKS; i++) {
            const k = k0 + i, z = this.noteZ(k / 2);
            const n = this.owner && this.owner.get(k);
            const due = k / 2 - beat;       // beats until this plank reaches the frame
            let age = -1, fall = -1;        // seconds since it became solid / broke
            if (this.fallT >= 0) {
                const wait = Math.abs(due + 0.8) * 0.05;
                fall = this.fallT - wait;
                if (fall < 0) age = 9;
            } else if (!run || k < 0) age = 9;
            else if (!n) age = due > 0 ? -1 : -due * spb;
            else if (n.grade === 'miss') fall = t - n.at;
            else if (n.grade) age = Math.min(t - n.at, 9);
            const solid = age >= 0 || fall >= 0;
            if (fall >= 0) {
                _p.set(Math.sin(k * 7) * fall * 0.6, -4.9 * fall * fall, z);
                _q.setFromEuler(_e.set(fall * (1.5 + Math.sin(k * 3)), fall * 0.6, fall * Math.sin(k * 5) * 2));
                _s.setScalar(fall > 2 ? 0 : 1);
                _c.set(0xff5a4a).multiplyScalar(Math.max(0.25, 0.8 - fall * 0.5));
            } else {
                const pop = solid ? Math.exp(-age * 7) : 0;
                _p.set(0, solid ? -0.1 * Math.sin(age * 16) * Math.exp(-age * 6) : -0.02, z);
                _q.identity();
                _s.set(1 + pop * 0.1, 1, 1);
                const wave = 0.12 * this.pulse;
                _c.set(T.plank).multiplyScalar(solid ? 0.5 + wave + (k % 2 ? 0 : 0.06) : 1);
                if (this.glowUp > 0.02) _c.lerp(_c2.setHSL((0.42 + 0.2 * Math.sin(k * 0.35 + this.time * 2) + 1) % 1, 0.9, 0.6), this.glowUp * 0.75);
                if (pop > 0.01) _c.lerp(_c2.set(0xffffff), pop * 0.85);
            }
            _m.compose(_p, _q, _s);
            this.solid.setMatrixAt(i, solid ? _m : HIDDEN);
            this.ghost.setMatrixAt(i, solid ? HIDDEN : _m);
            (solid ? this.solid : this.ghost).setColorAt(i, _c);
        }
        for (const m of [this.solid, this.ghost]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    }

    updateNotes(beat) {
        const T = this.theme;
        let f = 0, h = 0;
        if (this.run && this.fallT < 0) {
            for (let i = Math.max(0, this.run.next - 2); i < this.run.notes.length; i++) {
                const n = this.run.notes[i], due = n.beat - beat;
                if (due > 15) break;
                if (n.grade) continue;
                const z = this.noteZ(n.beat);
                const near = clamp(1 - Math.abs(due) * 1.4, 0, 1), fade = clamp((15 - due) / 3, 0, 1);
                if (n.kind === 'hop') {
                    if (h >= 6) continue;
                    _m.compose(_p.set(0, 0.22 + 0.05 * this.pulse, z), _q.identity(), _s.setScalar(fade));
                    this.bars.setMatrixAt(h, _m);
                    this.bars.setColorAt(h, _c.set(GOLD).lerp(_c2.set(0xffffff), near * 0.6));
                    this.barGlow.setMatrixAt(h, _m.compose(_p.set(0, 0.1, z), _q, _s.set(fade, fade * (1 + near * 0.6), 1)));
                    this.barGlow.setColorAt(h++, _c.set(GOLD));
                } else {
                    if (f >= NOTES) continue;
                    const x = n.foot ? 0.5 : -0.5, s = fade * (1 + near * 0.18);
                    _c.set(n.foot ? T.right : T.left);
                    this.beams.setMatrixAt(f, _m.compose(_p.set(x, 0.1, z), _q.identity(), _s.set(fade, fade * (0.8 + near * 0.7), 1)));
                    this.beams.setColorAt(f, _c);
                    this.feet.setMatrixAt(f, _m.compose(_p.set(x, 0.115, z), FLAT, _s.set(n.foot ? s : -s, s, 1)));
                    this.feet.setColorAt(f++, _c.lerp(_c2.set(0xffffff), 0.15 + near * 0.6));
                }
            }
        }
        for (; f < NOTES; f++) { this.feet.setMatrixAt(f, HIDDEN); this.beams.setMatrixAt(f, HIDDEN); }
        for (; h < 6; h++) { this.bars.setMatrixAt(h, HIDDEN); this.barGlow.setMatrixAt(h, HIDDEN); }
        for (const m of [this.feet, this.beams, this.bars, this.barGlow]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }

        let o = 0;
        if (this.run && this.orbs) {
            for (const orb of this.orbs) {
                const d = orb.beat - beat;
                if (orb.taken || d < -2.5 || d > 13 || o >= 4) continue;
                const s = this.orbMeshes[o++];
                s.visible = this.fallT < 0;
                s.position.set(orb.x, orb.y + 0.1 * Math.sin(this.time * 2 + orb.beat), orb.z);
                s.scale.setScalar((1.05 + 0.2 * this.pulse + (orb.gaze || 0) * 2.5) * clamp((13 - d) / 2, 0, 1));
            }
            this.gate.visible = this.built.endBeat - beat < 34 && !this.built.song.tuning;
            this.gate.position.z = -this.built.endBeat * SPACING;
            this.gateMat.color.set(T.left).lerp(_c2.set(0xffffff), 0.3 + 0.5 * this.pulse);
        } else this.gate.visible = false;
        for (; o < 4; o++) this.orbMeshes[o].visible = false;
    }

    updateProps() {
        const T = this.theme, z0 = this.stage.position.z;
        const bob = T.prop === 'towers' ? 0 : 0.35;
        this.propData.forEach((d, i) => {
            // Each piece jumps ahead again once you have passed it.
            const ahead = (((d.z + z0) % SCENERY_LEN) + SCENERY_LEN) % SCENERY_LEN;
            _p.set(d.x, d.y + Math.sin(this.time * 0.7 + d.ph) * bob, z0 - ahead + 18);
            const a = d.rot + this.time * d.spin;
            if (T.prop === 'gears') _q.setFromEuler(_e.set(0, d.x > 0 ? -0.6 : 0.6, a * 2));
            else _q.setFromEuler(_e.set(0, a, T.prop === 'crystals' ? 0.25 * Math.sin(d.ph) : 0));
            // Shrink at the far end so pieces grow into view instead of popping in.
            const s = d.s * clamp((SCENERY_LEN - ahead) / 14, 0, 1) * (1 + 0.05 * this.pulse);
            _s.set(s, s * d.sy, s);
            this.props.setMatrixAt(i, _m.compose(_p, _q, _s));
        });
        this.props.instanceMatrix.needsUpdate = true;
    }

    updateEffects(dt) {
        for (const r of this.rings) {
            if (r.t > 0.6) { r.visible = false; continue; }
            r.t += dt;
            const k = r.t / 0.6;
            r.scale.setScalar(r.size * (0.25 + 0.9 * (1 - (1 - k) * (1 - k))));
            r.material.opacity = Math.max(0, 1 - k);
        }
        for (const s of this.labels) {
            if (s.t > 0.65) { s.visible = false; continue; }
            s.t += dt;
            const k = s.t / 0.65;
            s.position.set(s.x * 0.9, 0.75 + k * 0.4, -REACH - 0.5);
            const w = 0.95 * (1 + 0.35 * Math.exp(-k * 9));
            s.scale.set(w, w / 4, 1);
            s.material.opacity = Math.min(1, (1 - k) * 2.5);
        }
        for (let i = 0; i < SPARKS; i++) {
            if (this.sparkLife[i] <= 0) continue;
            this.sparkLife[i] -= dt;
            const j = i * 3;
            if (this.sparkLife[i] <= 0) { this.sparkPos[j + 1] = -999; continue; }
            this.sparkVel[j + 1] -= 5 * dt;
            for (let a = 0; a < 3; a++) this.sparkPos[j + a] += this.sparkVel[j + a] * dt;
        }
        this.sparks.geometry.attributes.position.needsUpdate = true;
    }
}
