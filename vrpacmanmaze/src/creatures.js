// The five hunters. Each one thinks differently:
//   Grumble (angler)   smells you when you are near and takes the shortest way, then needs a rest
//   Bristle (puffer)   wanders about; swells up and blocks the corridor when you come close
//   Clamper (crab)     guards the sun pearl (or the pearls) closest to you, dashes when it sees you
//   Voltra  (eel)      patrols far and wide; if you are in the same straight corridor it charges
//   Mimsy   (octopus)  creeps up on you, but only while you are not looking at it
import * as THREE from 'three';
import { DIRS, TILE } from './maze.js';
import { TEX } from './materials.js';
import * as M from './models.js';

export const KINDS = {
    angler: { name: 'Grumble', color: '#6f8bff', speed: 2.35, y: 1.0, r: 0.55 },
    puffer: { name: 'Bristle', color: '#ffb52e', speed: 1.7, y: 1.05, r: 0.5 },
    crab: { name: 'Clamper', color: '#ff4f5e', speed: 2.1, y: 0, r: 0.55 },
    eel: { name: 'Voltra', color: '#23f0b4', speed: 2.5, y: 0.95, r: 0.4 },
    octopus: { name: 'Mimsy', color: '#ff6fc0', speed: 2.7, y: 0.95, r: 0.5 },
};
const EEL_SEGS = 8;
const BUBBLE_TIME = 5;     // seconds stuck in one of your bubbles
const GONE_TIME = 7;       // after being sent away by a sun pearl

let parts = null;
const SUN = new THREE.Color(0xffc04a);
const clamp = THREE.MathUtils.clamp;

export class Creature {
    constructor(game, kind, i) {
        this.game = game;
        this.kind = kind;
        this.i = i;
        this.def = KINDS[kind];
        this.r = this.def.r;
        parts = parts || { angler: M.anglerParts(), puffer: M.pufferParts(), crab: M.crabParts(), eel: M.eelParts(), octopus: M.octopusParts() };
        this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 });
        this.group = new THREE.Group();
        this.body = new THREE.Group();
        this.group.add(this.body);
        const P = parts[kind];
        const add = (geo, parent = this.body) => { const m = new THREE.Mesh(geo, this.mat); parent.add(m); return m; };
        if (kind === 'angler') {
            add(P.body);
            this.jaw = add(P.jaw);
            this.jaw.position.y = -0.22;
            this.tail = add(P.tail);
            this.tail.position.z = -0.5;
        } else if (kind === 'puffer') {
            add(P.body);
            this.spikes = add(P.spikes);
        } else if (kind === 'crab') {
            add(P.body);
            this.claws = [-1, 1].map(s => { const c = add(P.claw); c.position.set(s * 0.45, 0.4, 0.15); c.scale.x = s; return c; });
            this.legs = [-1, 1].map(s => { const c = add(P.legs); c.position.set(s * 0.42, 0.38, 0); c.scale.x = s; return c; });
            this.mat.side = THREE.DoubleSide; // mirrored parts
        } else if (kind === 'eel') {
            add(P.head);
            this.segs = [];
            for (let k = 0; k < EEL_SEGS; k++) { const s = add(P.seg, this.group); s.scale.setScalar(1 - k * 0.09); this.segs.push(s); }
            this.trail = [];
        } else {
            add(P.body);
            this.arms = [];
            for (let k = 0; k < 6; k++) { const a = add(P.arm); a.rotation.y = k * Math.PI / 3 + 0.5; this.arms.push(a); }
        }
        const sprite = (map, color, size, blending) => {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, blending, depthWrite: false }));
            s.scale.setScalar(size);
            this.group.add(s);
            return s;
        };
        this.glow = sprite(TEX.glow, this.def.color, 2.2, THREE.AdditiveBlending);
        this.glow.position.y = 0.1;
        if (kind === 'angler') { this.glow.position.set(0, 0.88, 0.68); this.glow.material.color.set(0xeaffa0); this.glow.scale.setScalar(1); this.body.add(this.glow); }
        this.bubble = sprite(TEX.bubble, 0xd8fbff, 2.4, THREE.NormalBlending);
        this.bubble.position.y = kind === 'crab' ? 0.55 : 0.1;
        this.group.position.y = this.def.y;
        this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false }));
        this.shadow.rotation.x = -Math.PI / 2;
        this.wrap = new THREE.Group();
        this.wrap.add(this.group, this.shadow);
        this.yaw = 0;
        this.goHome();
    }

    dispose() {
        this.mat.dispose();
        this.glow.material.dispose();
        this.bubble.material.dispose();
        this.shadow.geometry.dispose();
        this.shadow.material.dispose();
    }

    goHome(wait = 1.5 + this.i * 2.5) {
        const dens = this.game.reef.maze.dens;
        const c = dens[this.i % dens.length];
        this.cx = this.nx = c.x;
        this.cz = this.nz = c.z;
        this.p = 0;
        this.dir = -1;
        this.state = 'den';
        this.t = wait;
        this.mood = 'roam';    // roam, hunt, rest, puff, windup, charge, frozen
        this.moodT = 0;
        this.goal = null;
        this.seenT = 0;
        this.rise = 0;
        this.locate();
        if (this.trail) this.trail = Array.from({ length: 90 }, () => [this.x, this.z]);
    }

    locate() {
        const mz = this.game.reef.maze;
        this.x = mz.worldX(this.cx + (this.nx - this.cx) * this.p);
        this.z = mz.worldZ(this.cz + (this.nz - this.cz) * this.p);
    }

    get harmful() { return this.state === 'active' && this.game.sunT <= 0; }
    get catchable() { return this.state === 'active' && this.game.sunT > 0; }
    get hunting() { return this.harmful && (this.mood === 'hunt' || this.mood === 'charge' || this.mood === 'windup'); }
    get hitRadius() { return this.mood === 'puff' ? 1.0 : this.r; }

    // Trapped in a bubble the player blew.
    trap() {
        this.state = 'bubbled';
        this.t = BUBBLE_TIME;
        this.mood = 'roam';
    }

    // Caught while a sun pearl is shining: floats away and comes back later.
    sendAway() {
        this.state = 'gone';
        this.t = GONE_TIME;
        this.rise = 0;
    }

    turnBack() {
        if (this.state !== 'active' || this.p === 0) return;
        [this.cx, this.cz, this.nx, this.nz] = [this.nx, this.nz, this.cx, this.cz];
        this.p = 1 - this.p;
        this.dir = this.dir < 0 ? -1 : (this.dir + 2) % 4;
        this.mood = 'roam';
    }

    update(dt) {
        const g = this.game;
        this.moodT += dt;
        if (this.state !== 'active') {
            this.t -= dt;
            if (this.state === 'gone') {
                this.rise += dt * (1.2 + this.rise * 0.6);
                if (this.t <= 0) this.goHome(1.5);
            } else if (this.t <= 0) {
                this.state = 'active';
                this.setMood('roam');
            }
            return;
        }
        const v = this.think(dt) * g.level.speed * (g.sunT > 0 ? 0.55 : g.reef.home ? 1.12 : 1);
        if (v <= 0) return;
        if (this.nx === this.cx && this.nz === this.cz && !this.choose()) return;
        this.p += v * dt / TILE;
        while (this.p >= 1) {
            this.p -= 1;
            this.cx = this.nx;
            this.cz = this.nz;
            if (!this.choose()) { this.p = 0; break; }
        }
        this.locate();
    }

    setMood(m) { if (this.mood !== m) { this.mood = m; this.moodT = 0; } }

    // Updates the mood and returns the speed.
    think(dt) {
        const g = this.game, P = g.player, mz = g.reef.maze;
        const base = this.def.speed;
        if (g.sunT > 0) { this.setMood('roam'); return base; }
        const dist = g.playerField[mz.index(this.cx, this.cz)];
        const near = Math.hypot(P.x - this.x, P.z - this.z);
        const safe = P.inv > 0;
        switch (this.kind) {
            case 'angler':
                if (this.mood === 'roam' && dist <= 12 && this.moodT > 2 && !safe) { this.setMood('hunt'); g.spotted(this); }
                else if (this.mood === 'hunt' && this.moodT > 13) this.setMood('rest');
                else if (this.mood === 'rest' && this.moodT > 5) this.setMood('roam');
                return this.mood === 'rest' ? base * 0.6 : this.mood === 'hunt' ? base * 1.12 : base * 0.9;
            case 'puffer':
                if (this.mood === 'roam' && near < 4.2 && this.moodT > 4 && mz.visible(this.x, this.z, P.x, P.z)) { this.setMood('puff'); g.sound.play('puff', this); }
                else if (this.mood === 'puff' && this.moodT > 2.6) this.setMood('roam');
                return this.mood === 'puff' ? 0 : base;
            case 'crab': {
                const sees = !safe && near < TILE * 5 && mz.visible(this.x, this.z, P.x, P.z);
                if (this.mood === 'roam' && sees && this.moodT > 2.5) { this.setMood('hunt'); g.spotted(this); }
                else if (this.mood === 'hunt' && this.moodT > 3.5) this.setMood('roam');
                return this.mood === 'hunt' ? base * 1.5 : base;
            }
            case 'eel':
                if (this.mood === 'windup') { if (this.moodT > 0.75) this.setMood('charge'); return 0; }
                if (this.mood === 'rest') { if (this.moodT > 1.4) this.setMood('roam'); return 0; }
                return this.mood === 'charge' ? base * 2.3 : base;
            default: {
                // Mimsy: is the player looking this way with nothing in between?
                const dx = this.x - P.x, dz = this.z - P.z, d = Math.hypot(dx, dz) || 1;
                const seen = d < 16 && (dx * g.fwd.x + dz * g.fwd.z) / d > 0.72 && mz.visible(P.x, P.z, this.x, this.z);
                this.seenT = seen ? this.seenT + dt : Math.max(0, this.seenT - dt * 0.5);
                if (this.mood === 'shy') { if (this.moodT > 5) { this.setMood('roam'); this.seenT = 0; } return base * 0.9; }
                if (this.seenT > 3.5) { this.setMood('shy'); this.turnBack(); this.mood = 'shy'; return base; }
                if (seen) { this.setMood('frozen'); return 0; }
                this.setMood(dist <= 14 && !safe ? 'hunt' : 'roam');
                return base;
            }
        }
    }

    // At the centre of a cell: pick the next one.
    choose() {
        const g = this.game, mz = g.reef.maze;
        const here = mz.index(this.cx, this.cz);
        const options = [];
        for (let d = 0; d < 4; d++) if (mz.open(this.cx + DIRS[d][0], this.cz + DIRS[d][1])) options.push(d);
        if (!options.length) return false;
        const back = this.dir < 0 ? -1 : (this.dir + 2) % 4;
        const forward = options.filter(d => d !== back);
        const score = (list, field, sign) => {
            let best = -1, bv = Infinity;
            for (const d of list) {
                const v = field[mz.index(this.cx + DIRS[d][0], this.cz + DIRS[d][1])] * sign + Math.random() * 0.5;
                if (v < bv) { bv = v; best = d; }
            }
            return best;
        };
        const roam = () => {
            // Head for a far-off pearl cell; pick a new one on arrival.
            if (!this.goal || (this.goal.x === this.cx && this.goal.z === this.cz)) {
                this.goal = mz.openCells[Math.floor(Math.random() * mz.openCells.length)];
                this.goalField = mz.field(this.goal.x, this.goal.z);
            }
            return score(forward.length ? forward : options, this.goalField, 1);
        };
        let d;
        if (g.sunT > 0 || this.mood === 'shy') d = score(options, g.playerField, -1);
        else if (this.kind === 'puffer') { const l = forward.length ? forward : options; d = l[Math.floor(Math.random() * l.length)]; }
        else if (this.kind === 'eel') {
            if (this.mood === 'charge') {
                if (options.includes(this.dir)) d = this.dir;
                else { this.setMood('rest'); this.nx = this.cx; this.nz = this.cz; g.sound.play('thud', this); return false; }
            } else {
                const s = g.player.inv > 0 ? -1 : mz.straight(this.cx, this.cz, g.playerCX, g.playerCZ, 9);
                if (s >= 0 && this.moodT > 2) {
                    this.setMood('windup');
                    this.dir = s;
                    this.nx = this.cx;
                    this.nz = this.cz;
                    this.yawTo = Math.atan2(DIRS[s][0], DIRS[s][1]);
                    g.sound.play('zap', this);
                    g.spotted(this);
                    return false;
                }
                d = roam();
            }
        } else if (this.mood === 'hunt') {
            d = g.playerField[here] === 0 ? (forward.includes(this.dir) ? this.dir : options[0]) : score(options, g.playerField, 1);
        } else if (this.kind === 'crab') {
            const goal = this.guardPost();
            if (goal && (!this.goal || this.goal !== goal)) { this.goal = goal; this.goalField = mz.field(goal.x, goal.z); }
            // Paces around its post rather than sitting on it.
            d = goal && this.goalField[here] > 2 ? score(forward.length ? forward : options, this.goalField, 1)
                : (forward.length ? forward : options)[Math.floor(Math.random() * (forward.length || options.length))];
        } else d = roam();
        this.dir = d;
        this.nx = this.cx + DIRS[d][0];
        this.nz = this.cz + DIRS[d][1];
        this.yawTo = Math.atan2(DIRS[d][0], DIRS[d][1]);
        return true;
    }

    guardPost() {
        const { reef, playerField } = this.game;
        let best = null, bd = Infinity;
        const look = list => {
            for (const s of list) {
                if (s.taken) continue;
                const d = playerField[s.cell.i];
                if (d >= 0 && d < bd) { bd = d; best = s.cell; }
            }
        };
        look(reef.suns);
        if (!best) look(reef.pearls);
        return best;
    }

    // ------------------------------------------------------------------ looks

    animate(dt, t) {
        const g = this.game, b = this.body;
        const scared = g.sunT > 0 && this.state === 'active';
        const caged = this.state === 'bubbled' || this.state === 'gone';
        this.wrap.visible = !(this.state === 'gone' && this.rise > 9);
        this.wrap.position.set(this.x, 0, this.z);
        this.group.position.y = this.def.y + (this.kind === 'crab' ? 0 : Math.sin(t * 2 + this.i) * 0.07)
            + (this.state === 'gone' ? this.rise : this.state === 'bubbled' ? 0.35 + Math.sin(t * 3) * 0.08 : 0);
        this.shadow.position.y = 0.03;
        this.shadow.visible = this.state !== 'gone';

        // Turn towards the direction of travel. The crab goes sideways, of course.
        let want = this.yawTo || 0;
        if (this.kind === 'crab' && this.mood !== 'hunt') want += Math.PI / 2;
        if (this.mood === 'puff' || caged) want = Math.atan2(g.player.x - this.x, g.player.z - this.z);
        let dy = (want - this.yaw) % (Math.PI * 2);
        if (dy > Math.PI) dy -= Math.PI * 2;
        if (dy < -Math.PI) dy += Math.PI * 2;
        this.yaw += dy * (1 - Math.exp(-9 * dt));
        b.rotation.set(0, this.yaw + (caged ? t * 1.5 : 0), scared ? Math.sin(t * 22 + this.i) * 0.09 : 0);

        // Golden shimmer while the sun pearl makes them harmless; blinks before it ends.
        const blink = g.sunT < 2.5 && Math.sin(t * 16) > 0;
        this.mat.emissive.copy(SUN).multiplyScalar(scared && !blink ? 0.55 + Math.sin(t * 8) * 0.12 : 0);
        this.bubble.visible = caged;
        this.bubble.material.opacity = this.state === 'bubbled' && this.t < 1.2 && Math.sin(t * 25) > 0 ? 0.3 : 0.95;
        const G = this.glow.material;
        G.opacity = 0.35;
        const moving = this.state === 'active' ? 1 : 0.3;

        if (this.kind === 'angler') {
            const h = this.mood === 'hunt';
            this.jaw.rotation.x = 0.12 + (Math.sin(t * (h ? 11 : 3)) * 0.5 + 0.5) * (h ? 0.42 : 0.15);
            this.tail.rotation.y = Math.sin(t * (h ? 12 : 6)) * 0.5;
            G.opacity = this.mood === 'rest' ? 0.25 : 0.9;
            G.color.set(h && !scared ? 0xff5a3a : 0xeaffa0);
            this.glow.scale.setScalar(h ? 1.5 + Math.sin(t * 12) * 0.2 : 1);
        } else if (this.kind === 'puffer') {
            const k = this.mood === 'puff' ? Math.min(1, this.moodT * 3) : 0;
            const s = (this.size = (this.size || 1) + ((1 + k * 1.05) - (this.size || 1)) * (1 - Math.exp(-10 * dt)));
            b.scale.setScalar(s);
            this.spikes.scale.setScalar(0.72 + (s - 1) * 0.3);
            this.shadow.scale.setScalar(s);
        } else if (this.kind === 'crab') {
            const h = this.mood === 'hunt';
            this.claws.forEach((c, k) => { c.rotation.x = -0.4 - Math.max(0, Math.sin(t * (h ? 14 : 4) + k * Math.PI)) * 0.6; c.rotation.y = (k ? 1 : -1) * 0.25; });
            this.legs.forEach((l, k) => { l.rotation.z = Math.sin(t * 15 * moving + k * 2) * 0.16; l.rotation.y = Math.cos(t * 15 * moving + k * 2) * 0.15; });
        } else if (this.kind === 'eel') {
            const tr = this.trail, last = tr[0];
            if (Math.hypot(last[0] - this.x, last[1] - this.z) > 0.04) {
                const n = Math.min(8, Math.floor(Math.hypot(last[0] - this.x, last[1] - this.z) / 0.04));
                const [lx, lz] = last;
                for (let k = 1; k <= n; k++) { tr.unshift([lx + (this.x - lx) * k / n, lz + (this.z - lz) * k / n]); tr.pop(); }
            }
            this.segs.forEach((s, k) => {
                const [x, z] = tr[Math.min(tr.length - 1, (k + 1) * 7)];
                const wave = Math.sin(t * 7 - k * 0.8) * 0.07 * (1 + k * 0.15);
                s.position.set(x - this.x, wave, z - this.z);
                const [ax, az] = tr[k * 7];
                if (Math.hypot(ax - x, az - z) > 0.01) s.rotation.y = Math.atan2(ax - x, az - z);
            });
            const zap = this.mood === 'windup' || this.mood === 'charge';
            G.opacity = zap ? 0.7 + Math.random() * 0.3 : 0.3;
            G.color.set(zap ? 0xfff27a : this.def.color);
            this.glow.scale.setScalar(zap ? 3.2 : 2);
            if (zap) this.mat.emissive.setRGB(0.5, 0.5, 0.1).multiplyScalar(0.4 + Math.random() * 0.6);
        } else {
            const still = this.mood === 'frozen';
            this.hide = clamp((this.hide || 0) + (still && !scared ? dt * 3 : -dt * 4), 0, 1);
            // Pretends to be a rock while watched.
            this.mat.color.setRGB(1 - this.hide * 0.55, 1 - this.hide * 0.25, 1 - this.hide * 0.45);
            G.opacity = 0.35 * (1 - this.hide);
            this.arms.forEach((a, k) => { a.rotation.x = still ? 0.1 : Math.sin(t * 6 + k * 1.9) * 0.35; a.rotation.z = still ? 0 : Math.cos(t * 5 + k) * 0.15; });
            b.scale.y = still ? 0.92 : 1 + Math.sin(t * 6) * 0.06;
        }
    }
}
