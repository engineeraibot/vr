// Builds the 3D world of one level from its text map: walls, sand, plants, pearls and
// everything in the corridors that moves by itself (whirlpools, gates, vents, the bell).
import * as THREE from 'three';
import { Maze, TILE, DIRS, makeRng } from './maze.js';
import { THEMES } from './levels.js';
import { TEX, uTime, seaMaterial, setCaustics } from './materials.js';
import * as M from './models.js';

export const WALL_H = 2.7;
export const PEARL_Y = 0.52;
const GATE_PERIOD = 9, GATE_SHUT = 3;      // seconds
const VENT_PERIOD = 6.5, VENT_WARN = 1.2, VENT_ON = 1.8;

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _a = new THREE.Color();
const _b = new THREE.Color();
const _c = new THREE.Color();

// Smooth pseudo-random bump at a point; neighbours that share a point share its bump,
// so displaced wall pieces always fit together.
const bump = (x, y, z, k) => Math.sin(x * 1.9 + k * 1.7 + y * 1.3) * 0.5 + Math.sin(z * 2.3 + k * 2.9 - y * 1.7 + x * 0.6) * 0.5;

const KELP = [0x7fc247, 0x4f9c3c, 0xb0b83e];

let shared = null; // geometries used by every level
function assets() {
    if (shared) return shared;
    shared = {
        plants: M.plantGeometries(), scallop: M.scallop(), clam: M.clamHalf(), fish: M.fish(), bell: M.divingBell(),
        chest: M.chest(), gate: M.gateBars(), vent: M.ventCone(), landmarks: M.landmarks(),
        pearl: new THREE.SphereGeometry(0.105, 12, 9),
    };
    return shared;
}

// A shaft of light with soft edges, fading out at the bottom (less so with a higher base).
function softBeam(color, amt, base = 0) {
    return new THREE.ShaderMaterial({
        uniforms: { color: { value: new THREE.Color(color) }, amt: { value: amt }, base: { value: base } },
        vertexShader: `varying float vEdge; varying float vY;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vEdge = abs(dot(normalize(normalMatrix * normal), normalize(mv.xyz)));
                vY = uv.y;
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `uniform vec3 color; uniform float amt; uniform float base; varying float vEdge; varying float vY;
            void main() {
                gl_FragColor = vec4(color * amt * vEdge * vEdge * smoothstep(0.0, 0.7, vY + base), 1.0);
                #include <colorspace_fragment>
            }`,
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
}

export class Reef {
    constructor(level) {
        this.level = level;
        this.theme = THEMES[level.theme];
        this.maze = new Maze(level.rows);
        this.group = new THREE.Group();
        this.own = []; // things to dispose with the level
        this.rng = makeRng(level.n * 97 + 13);
        const A = assets();
        const t = this.theme;
        setCaustics(t.caustic);

        this.buildSky();
        this.buildWalls();
        this.buildPlants(A);
        this.buildPearls(A);
        this.buildSuns(A);
        this.buildBell(A);
        this.buildWhirlpools();
        this.buildGates(A);
        this.buildVents(A);
        this.buildFish(A);
        this.buildSnow();
        this.chest = this.mesh(A.chest, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2400 }));
        this.chest.visible = false;
        this.chestCell = null;
    }

    keep(o) { this.own.push(o); return o; }

    mesh(geo, mat, parent = this.group) {
        const m = new THREE.Mesh(geo, this.keep(mat));
        parent.add(m);
        return m;
    }

    instanced(geo, mat, n, parent = this.group) {
        const m = new THREE.InstancedMesh(geo, this.keep(mat), n);
        m.frustumCulled = false;
        this.keep(m);
        parent.add(m);
        return m;
    }

    dispose() {
        for (const o of this.own) o.dispose();
    }

    // ------------------------------------------------------------------ building

    buildSky() {
        const t = this.theme;
        const g = this.keep(new THREE.SphereGeometry(70, 20, 12));
        const col = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < col.length / 3; i++) {
            const y = g.attributes.position.getY(i) / 70;
            _c.set(t.water).lerp(_a.set(t.waterTop), Math.pow(Math.max(0, y), 1.1) * 0.95);
            col.set([_c.r, _c.g, _c.b], i * 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        this.mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })).renderOrder = -10;

        // The rippling surface far above.
        const s = this.mesh(this.keep(new THREE.CircleGeometry(48, 32)), new THREE.ShaderMaterial({
            uniforms: { uTime, map: { value: TEX.caustic }, tint: { value: new THREE.Color(t.waterTop) }, amt: { value: t.lamp ? 0.08 : 0.2 } },
            vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `uniform float uTime; uniform sampler2D map; uniform vec3 tint; uniform float amt; varying vec2 v;
                void main() {
                    float a = texture2D(map, v * 0.05 + uTime * 0.012).g + texture2D(map, v * 0.037 - uTime * 0.009).g;
                    float fade = 1.0 - smoothstep(12.0, 46.0, length(v));
                    gl_FragColor = vec4(tint * a * amt * fade, 1.0);
                    #include <colorspace_fragment>
                }`,
            blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
        }));
        s.rotation.x = Math.PI / 2;
        s.position.y = 15;

        // Shafts of light.
        const beam = this.keep(new THREE.CylinderGeometry(0.5, 1.7, 16, 18, 1, true));
        const mat = this.keep(softBeam(t.waterTop, t.lamp ? 0.03 : 0.075));
        this.shafts = [];
        for (let i = 0; i < 9; i++) {
            const m = new THREE.Mesh(beam, mat);
            m.position.set((this.rng() - 0.5) * this.maze.w * TILE, 9, (this.rng() - 0.5) * this.maze.h * TILE);
            m.rotation.set(0.16, 0, 0.2);
            this.shafts.push(m);
            this.group.add(m);
        }
    }

    // Theme rock colour at a place in the maze.
    rockColor(x, z, out) {
        const [r0, r1, r2] = this.theme.rock;
        const u = THREE.MathUtils.clamp(x / (this.maze.w * TILE) + 0.5, 0, 1);
        const v = THREE.MathUtils.clamp(z / (this.maze.h * TILE) + 0.5, 0, 1);
        return out.set(r0).lerp(_a.set(r1), u).lerp(_b.set(r2), v * v * 0.8);
    }

    // Displace a point of the wall; y = 0 stays on the floor.
    warp(x, y, z, out) {
        const r = this.theme.rough;
        const bulge = Math.sin(Math.min(1, y / WALL_H) * Math.PI) * 0.6 + 0.4;
        return out.set(
            x + bump(x, y, z, 1) * r * bulge,
            y + (y > 0.01 ? bump(x, y * 0.5, z, 2) * r * 1.4 * (y / WALL_H) : 0),
            z + bump(z, y, x, 3) * r * bulge,
        );
    }

    buildWalls() {
        const t = this.theme, mz = this.maze, N = 4;
        const pos = [], idx = [], seen = new Map();
        const vert = (x, y, z) => {
            const key = `${Math.round(x * 50)},${Math.round(y * 50)},${Math.round(z * 50)}`;
            let i = seen.get(key);
            if (i === undefined) {
                i = pos.length / 3;
                this.warp(x, y, z, _p);
                pos.push(_p.x, _p.y, _p.z);
                seen.set(key, i);
            }
            return i;
        };
        const patch = f => {
            for (let i = 0; i < N; i++) {
                for (let j = 0; j < N; j++) {
                    const a = f(i / N, j / N), b = f((i + 1) / N, j / N), c = f((i + 1) / N, (j + 1) / N), d = f(i / N, (j + 1) / N);
                    idx.push(a, b, c, a, c, d);
                }
            }
        };
        const H = TILE / 2;
        for (let cz = 0; cz < mz.h; cz++) {
            for (let cx = 0; cx < mz.w; cx++) {
                if (mz.open(cx, cz)) continue;
                const x = mz.worldX(cx), z = mz.worldZ(cz);
                patch((u, v) => vert(x - H + u * TILE, WALL_H, z + H - v * TILE));
                for (const [dx, dz] of DIRS) {
                    if (!mz.open(cx + dx, cz + dz)) continue;
                    // Left to right as seen from the corridor.
                    patch((u, v) => vert(x + dx * H + dz * (u - 0.5) * TILE, v * WALL_H, z + dz * H - dx * (u - 0.5) * TILE));
                }
            }
        }
        const g = this.keep(new THREE.BufferGeometry());
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        const col = new Float32Array(pos.length);
        for (let i = 0; i < pos.length; i += 3) {
            const x = pos[i], y = pos[i + 1], z = pos[i + 2];
            this.rockColor(x, z, _c);
            const n = Math.sin(x * 1.1 + y * 2) * Math.sin(z * 1.3 - y) * 0.5 + 0.5;
            _c.offsetHSL((n - 0.5) * 0.05, 0.06, (n - 0.5) * 0.09);
            _c.multiplyScalar(0.55 + 0.6 * Math.min(1, y / WALL_H)); // darker near the floor
            col.set([_c.r, _c.g, _c.b], i);
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        this.mesh(g, seaMaterial({ detail: TEX[t.detail], detailScale: t.detail === 'brick' ? 0.385 : 0.3, flatShading: !!t.flat }));

        const f = this.keep(new THREE.PlaneGeometry(mz.w * TILE + 30, mz.h * TILE + 30));
        f.rotateX(-Math.PI / 2);
        f.setAttribute('color', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 3).fill(1), 3));
        this.mesh(f, seaMaterial({ detail: TEX.sand, detailScale: 0.22, color: t.sand }));
    }

    buildPlants(A) {
        const t = this.theme, mz = this.maze, rng = this.rng;
        const spots = Object.fromEntries(Object.keys(t.plants).map(k => [k, []]));
        const names = Object.keys(t.plants);
        const total = names.reduce((s, k) => s + t.plants[k], 0);
        const pick = () => { let r = rng() * total; for (const k of names) { r -= t.plants[k]; if (r <= 0) return k; } return names[0]; };
        for (let cz = 0; cz < mz.h; cz++) {
            for (let cx = 0; cx < mz.w; cx++) {
                if (mz.open(cx, cz)) continue;
                const x = mz.worldX(cx), z = mz.worldZ(cz);
                for (const [dx, dz] of DIRS) {
                    if (!mz.open(cx + dx, cz + dz)) continue;
                    const along = (rng() - 0.5) * TILE * 0.8;
                    if (rng() < 0.5) { // on the rim of the wall
                        const k = pick();
                        const out = 0.75 + rng() * 0.3;
                        spots[k].push([x + dx * out + dz * along, k === 'kelp' ? 1.2 : WALL_H - 0.12, z + dz * out + dx * along, 0.9 + rng() * 0.8]);
                    } else if (rng() < 0.5) { // at its foot
                        const k = pick();
                        const out = TILE / 2 + (k === 'column' ? 0.12 : 0.06);
                        spots[k].push([x + dx * out + dz * along, 0, z + dz * out + dx * along, k === 'kelp' || k === 'column' ? 0.75 + rng() * 0.2 : 0.5 + rng() * 0.35]);
                    }
                }
            }
        }
        // Growths on the face of the wall, leaning into the corridor.
        const wallKinds = names.filter(k => k === 'brain' || k === 'fan' || k === 'tube' || k === 'crystal');
        for (const o of mz.openCells) {
            for (const [dx, dz] of DIRS) {
                if (mz.open(o.x + dx, o.z + dz) || rng() > 0.3) continue;
                const along = (rng() - 0.5) * TILE * 0.7, k = wallKinds[Math.floor(rng() * wallKinds.length)];
                spots[k].push([mz.worldX(o.x) + dx * 1.27 + dz * along, 0.9 + rng() * 1.2, mz.worldZ(o.z) + dz * 1.27 + dx * along,
                    0.3 + rng() * 0.3, -dz * 1.1, dx * 1.1]);
            }
        }
        for (const k of names) {
            if (!spots[k].length) continue;
            const mat = seaMaterial({
                sway: k === 'kelp' ? 0.035 : k === 'fan' ? 0.08 : 0, side: k === 'kelp' ? THREE.DoubleSide : THREE.FrontSide,
                flatShading: k === 'crystal',
            });
            const im = this.instanced(A.plants[k], mat, spots[k].length);
            spots[k].forEach(([x, y, z, s, leanX = 0, leanZ = 0], i) => {
                _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(leanX + (rng() - 0.5) * 0.25, leanX || leanZ ? 0 : rng() * 6.3, leanZ + (rng() - 0.5) * 0.25)), _s.setScalar(s));
                im.setMatrixAt(i, _m);
                _c.set(k === 'kelp' ? KELP[Math.floor(rng() * 3)] : k === 'column' ? 0xeadcb8 : t.decor[Math.floor(rng() * t.decor.length)]).offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.08);
                if (t.glow) _c.multiplyScalar(1 + t.glow * 1.6); // things glow in the trench
                im.setColorAt(i, _c);
            });
        }
        // Landmarks on wall blocks near the four corners.
        this.landmarks = A.landmarks.map(({ geo, color }, i) => {
            const tx = i % 2 ? mz.w - 3 : 2, tz = i < 2 ? 2 : mz.h - 3;
            let best = null;
            for (let cz = 1; cz < mz.h - 1; cz++) {
                for (let cx = 1; cx < mz.w - 1; cx++) {
                    if (mz.open(cx, cz)) continue;
                    const d = Math.hypot(cx - tx, cz - tz);
                    if (!best || d < best.d) best = { d, cx, cz };
                }
            }
            const m = this.mesh(geo, seaMaterial({ emissive: color, emissiveIntensity: t.lamp ? 0.5 : 0.12, side: THREE.DoubleSide }));
            m.position.set(mz.worldX(best.cx), 0.6, mz.worldZ(best.cz));
            return { x: m.position.x, z: m.position.z, color };
        });
    }

    buildPearls(A) {
        const mz = this.maze, n = mz.pearls.length;
        this.pearlAt = new Int16Array(mz.w * mz.h).fill(-1);
        this.pearls = mz.pearls.map((c, i) => {
            this.pearlAt[c.i] = i;
            return { x: mz.worldX(c.x), z: mz.worldZ(c.z), cell: c, taken: false, t: 0 };
        });
        this.pearlsLeft = n;
        this.flying = [];
        this.shellMesh = this.instanced(A.scallop, seaMaterial({ side: THREE.DoubleSide }), n);
        this.pearlMesh = this.instanced(A.pearl, new THREE.MeshPhongMaterial({ color: 0xfff6f0, emissive: 0x8a7a88, specular: 0xffffff, shininess: 60 }), n);
        this.pearls.forEach((p, i) => {
            _m.compose(_p.set(p.x, 0.05, p.z), _q.setFromEuler(_e.set(-0.45, i * 1.7, 0)), _s.setScalar(1.7));
            this.shellMesh.setMatrixAt(i, _m);
            _m.makeTranslation(p.x, PEARL_Y, p.z);
            this.pearlMesh.setMatrixAt(i, _m);
        });
        const g = this.keep(new THREE.BufferGeometry());
        this.glowPos = new Float32Array(n * 3);
        this.pearls.forEach((p, i) => this.glowPos.set([p.x, PEARL_Y, p.z], i * 3));
        g.setAttribute('position', new THREE.BufferAttribute(this.glowPos, 3));
        this.glow = new THREE.Points(g, this.keep(new THREE.PointsMaterial({
            map: TEX.glow, color: 0xfff0d8, size: 0.75, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false,
        })));
        this.glow.frustumCulled = false;
        this.group.add(this.glow);
    }

    buildSuns(A) {
        const mz = this.maze;
        this.suns = mz.suns.map((c, i) => {
            const g = new THREE.Group();
            g.position.set(mz.worldX(c.x), 0.08, mz.worldZ(c.z));
            const mat = this.keep(seaMaterial({ side: THREE.DoubleSide }));
            const low = new THREE.Mesh(A.clam, mat), top = new THREE.Mesh(A.clam, mat);
            low.position.z = top.position.z = -0.45;
            top.position.y = 0.1;
            g.rotation.y = i * 1.9;
            const ball = this.mesh(A.pearl, new THREE.MeshBasicMaterial({ color: 0xffd24a }), g);
            ball.scale.setScalar(2.1);
            ball.position.y = 0.75;
            const halo = this.sprite(0xffb52e, 1.9, 0.8, g);
            halo.position.y = 0.75;
            g.add(low, top);
            this.group.add(g);
            return { x: g.position.x, z: g.position.z, cell: c, g, top, ball, halo, taken: false, open: 1 };
        });
    }

    sprite(color, size, opacity, parent, map = TEX.glow) {
        const s = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
        s.scale.setScalar(size);
        parent.add(s);
        return s;
    }

    buildBell(A) {
        const mz = this.maze;
        this.start = { x: mz.worldX(mz.start.x), z: mz.worldZ(mz.start.z), cell: mz.start };
        this.bell = this.mesh(A.bell, seaMaterial({ side: THREE.DoubleSide }));
        this.bell.position.set(this.start.x, 3.3, this.start.z);
        this.beacon = this.mesh(this.keep(new THREE.CylinderGeometry(0.35, 1.25, 22, 16, 1, true)), softBeam(0xffd970, 0, 0.35));
        this.beacon.position.set(this.start.x, 11, this.start.z);
        this.home = false;
    }

    buildWhirlpools() {
        const mz = this.maze;
        const geo = this.keep(new THREE.ConeGeometry(0.95, 2.1, 24, 8, true));
        const mat = this.keep(new THREE.ShaderMaterial({
            uniforms: { uTime },
            vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `uniform float uTime; varying vec2 vUv;
                void main() {
                    float s = sin(vUv.x * 18.85 + vUv.y * 9.0 - uTime * 7.0) * 0.5 + 0.5;
                    gl_FragColor = vec4(mix(vec3(0.1, 0.5, 0.9), vec3(0.8, 1.0, 1.0), s), (0.15 + s * s * 0.6) * smoothstep(0.0, 0.25, 1.0 - vUv.y));
                }`,
            transparent: true, depthWrite: false, side: THREE.DoubleSide,
        }));
        this.whirlpools = mz.whirlpools.map(c => {
            const m = new THREE.Mesh(geo, mat);
            m.rotation.x = Math.PI;
            m.position.set(mz.worldX(c.x), 1.05, mz.worldZ(c.z));
            this.group.add(m);
            return { x: m.position.x, z: m.position.z, cell: c };
        });
    }

    buildGates(A) {
        const mz = this.maze;
        const mat = this.keep(seaMaterial({ transparent: true, opacity: 0.85 }));
        this.gates = mz.gates.map((c, i) => {
            const m = new THREE.Mesh(A.gate, mat);
            m.position.set(mz.worldX(c.x), -2.8, mz.worldZ(c.z));
            if (mz.open(c.x, c.z - 1) && mz.open(c.x, c.z + 1)) m.rotation.y = 0; else m.rotation.y = Math.PI / 2;
            this.group.add(m);
            return { x: m.position.x, z: m.position.z, cell: c, m, t: i * 2.3, up: 0, shut: false };
        });
    }

    buildVents(A) {
        const mz = this.maze;
        const mat = this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x401000 }));
        this.vents = mz.vents.map((c, i) => {
            const g = new THREE.Group();
            g.position.set(mz.worldX(c.x), 0, mz.worldZ(c.z));
            g.add(new THREE.Mesh(A.vent, mat));
            const halo = this.sprite(0xff6a20, 1.6, 0.4, g);
            halo.position.y = 0.35;
            const puffs = [];
            for (let k = 0; k < 7; k++) puffs.push(this.sprite(0xffc49a, 1, 0, g, TEX.glow));
            this.group.add(g);
            return { x: g.position.x, z: g.position.z, cell: c, halo, puffs, t: i * 1.4, on: false, warn: false };
        });
    }

    buildFish(A) {
        const n = this.theme.lamp ? 30 : 60;
        const mat = seaMaterial(this.theme.glow ? { emissive: 0x3060a0 } : {});
        this.fishMesh = this.instanced(A.fish, mat, n);
        this.fishes = [];
        for (let i = 0; i < n; i++) {
            const school = i % 5;
            this.fishes.push({ school, r: 5 + school * 2.4 + this.rng() * 1.3, y: 3.9 + school * 0.6 + this.rng() * 0.8, a: school * 1.3 + this.rng() * 0.8, v: (school % 2 ? -1 : 1) * (0.1 + school * 0.012) });
            this.fishMesh.setColorAt(i, _c.set(this.theme.decor[school % this.theme.decor.length]));
        }
    }

    buildSnow() {
        const n = 260;
        const p = new Float32Array(n * 3);
        for (let i = 0; i < n * 3; i++) p[i] = this.rng() * 16;
        const g = this.keep(new THREE.BufferGeometry());
        g.setAttribute('position', new THREE.BufferAttribute(p, 3));
        const mat = this.keep(new THREE.PointsMaterial({ map: TEX.glow, color: 0xffffff, size: 0.055, transparent: true, opacity: 0.55, depthWrite: false }));
        // Drifting specks that wrap around the viewer.
        mat.onBeforeCompile = sh => {
            sh.uniforms.uTime = uTime;
            sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
                vec3 cam = (inverse(viewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
                vec3 drift = position + vec3(sin(uTime * 0.2 + position.y), -uTime * 0.09, cos(uTime * 0.17 + position.x));
                vec3 transformed = mod(drift - cam, 16.0) - 8.0 + cam;`);
        };
        this.snow = new THREE.Points(g, mat);
        this.snow.frustumCulled = false;
        this.group.add(this.snow);
    }

    // ------------------------------------------------------------------ rules

    gateShut(cx, cz) {
        for (const g of this.gates) if (g.cell.x === cx && g.cell.z === cz) return g.shut;
        return false;
    }

    // Can the player walk here?
    walkable(cx, cz) { return this.maze.open(cx, cz) && !this.gateShut(cx, cz); }

    takePearl(i) {
        const p = this.pearls[i];
        if (p.taken) return false;
        p.taken = true;
        this.pearlsLeft--;
        this.flying.push(p);
        p.i = i;
        this.glowPos[i * 3 + 1] = -50;
        this.glow.geometry.attributes.position.needsUpdate = true;
        return true;
    }

    showChest(cell) {
        this.chestCell = cell;
        this.chest.visible = !!cell;
        if (cell) this.chest.position.set(this.maze.worldX(cell.x), 0, this.maze.worldZ(cell.z));
    }

    // Runs with the game clock (stops while paused).
    update(dt, player, onEvent) {
        for (const g of this.gates) {
            g.t = (g.t + dt) % GATE_PERIOD;
            const want = g.t > GATE_PERIOD - GATE_SHUT;
            const near = Math.hypot(player.x - g.x, player.z - g.z) < TILE * 0.5 + player.r + 0.1;
            if (want && !g.shut && !near) { g.shut = true; onEvent('gate', g); }
            if (!want && g.shut) { g.shut = false; onEvent('gate', g); }
            g.up += THREE.MathUtils.clamp((g.shut ? 1 : 0) - g.up, -2.5 * dt, 4 * dt);
            g.m.position.y = -2.8 + g.up * 2.8 + (g.shut ? 0 : want ? Math.sin(g.t * 40) * 0.02 : 0);
            g.m.visible = g.up > 0.01;
        }
        for (const v of this.vents) {
            v.t = (v.t + dt) % VENT_PERIOD;
            const on = v.t > VENT_PERIOD - VENT_ON;
            v.warn = !on && v.t > VENT_PERIOD - VENT_ON - VENT_WARN;
            if (on && !v.on) onEvent('vent', v);
            v.on = on;
            v.halo.material.opacity = v.on ? 1 : v.warn ? 0.6 + Math.sin(v.t * 30) * 0.4 : 0.3;
            v.puffs.forEach((s, k) => {
                const a = (v.t * (v.on ? 1.5 : 0.4) + k / v.puffs.length) % 1;
                s.position.set(Math.sin(k * 2.4 + v.t) * 0.3 * a, 0.3 + a * (v.on ? 3 : 0.9), Math.cos(k * 2.4) * 0.3 * a);
                s.scale.setScalar(v.on ? 0.7 + a * 1.5 : 0.2 + a * 0.3);
                s.material.opacity = (1 - a) * (v.on ? 0.75 : 0.3);
            });
        }
    }

    // Pure decoration, runs all the time. eye: where the viewer's head is.
    animate(dt, t, eye) {
        // Collected pearls fly to your bag.
        if (this.flying.length) {
            for (const p of this.flying) {
                p.t += dt / 0.22;
                const k = Math.min(1, p.t);
                _m.makeScale(1 - k * 0.8, 1 - k * 0.8, 1 - k * 0.8);
                _m.setPosition(p.x + (eye.x - p.x) * k, PEARL_Y + (eye.y - 0.45 - PEARL_Y) * k, p.z + (eye.z - p.z) * k);
                if (k >= 1) _m.makeScale(0, 0, 0);
                this.pearlMesh.setMatrixAt(p.i, _m);
            }
            this.flying = this.flying.filter(p => p.t < 1);
            this.pearlMesh.instanceMatrix.needsUpdate = true;
        }
        for (const s of this.suns) {
            s.open += ((s.taken ? 0 : 1) - s.open) * (1 - Math.exp(-6 * dt));
            s.top.rotation.x = -s.open * (1.05 + Math.sin(t * 1.5 + s.x) * 0.08);
            s.ball.visible = s.halo.visible = !s.taken;
            s.ball.position.y = s.halo.position.y = 0.75 + Math.sin(t * 2 + s.z) * 0.06;
            s.halo.scale.setScalar(1.9 + Math.sin(t * 5 + s.x) * 0.25);
        }
        for (const w of this.shafts) w.rotation.z = 0.2 + Math.sin(t * 0.2 + w.position.x) * 0.06;
        this.bell.position.y = 3.3 + Math.sin(t * 0.7) * 0.08;
        const b = this.beacon.material.uniforms.amt;
        b.value += ((this.home ? 0.6 + Math.sin(t * 5) * 0.12 : 0) - b.value) * (1 - Math.exp(-3 * dt));
        this.beacon.visible = b.value > 0.01;
        if (this.chest.visible) this.chest.rotation.y = Math.sin(t * 1.4) * 0.35;
        this.fishes.forEach((f, i) => {
            const a = f.a + t * f.v;
            _p.set(Math.cos(a) * f.r, f.y + Math.sin(t * 0.8 + i) * 0.15, Math.sin(a) * f.r * 0.8);
            _e.set(0, -a + (f.v > 0 ? 0 : Math.PI) + Math.sin(t * 9 + i) * 0.12, 0);
            this.fishMesh.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _s.setScalar(1)));
        });
        this.fishMesh.instanceMatrix.needsUpdate = true;
    }
}
