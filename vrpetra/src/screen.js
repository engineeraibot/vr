// The screen on the stage of the theatre. It shows Petra from the air in 1956 and today, one after the other. On a computer
// or a phone it also plays old films from the YouTube channel of Televisió de Petra: the player of YouTube itself is laid over
// the screen in the right perspective. A film from YouTube cannot be drawn inside the model, so in VR there are only the photos.
import * as THREE from 'three';

const W = 1280, H = 720, REST = 9;                          // seconds for each photo
const $ = id => document.getElementById(id);
const _v = new THREE.Vector4(), _m = new THREE.Matrix4();

// The matrix3d that lays a W x H box on four points of the page: top left, top right, bottom right, bottom left
function warp([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / D, h = (dx1 * sy - sx * dy1) / D;
    return [(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + h * x3) / H, (y3 - y0 + h * y3) / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1];
}

export class Cinema {
    // place: { corners: four points of the world, hall: (x, z) => whether one can see the screen from there, mesh: the screen }
    constructor(app, place, base) {
        this.app = app;
        this.base = `${base}screen/`;
        Object.assign(this, place);
        const c = document.createElement('canvas');
        c.width = W; c.height = H;
        this.picture = new THREE.CanvasTexture(c);
        this.picture.colorSpace = THREE.SRGBColorSpace;
        this.picture.anisotropy = 4;
        this.mesh.material.map = this.picture;
        this.mesh.material.needsUpdate = true;
        this.slide = -1;
        this.film = null;
        this.images = [];
        this.paper();
    }

    paper() {
        const g = this.picture.image.getContext('2d');
        g.fillStyle = '#10100f';
        g.fillRect(0, 0, W, H);
        return g;
    }

    setLang(lang, data) {
        this.lang = lang;
        this.data = data;
        $('c-label').textContent = data.words.films[lang];
        $('c-films').innerHTML = `<button data-f="-1">${data.words.photos[lang]}</button>` + data.films.map((f, i) => `<button data-f="${i}" title="${f.title[lang]}">▶ ${f.year}</button>`).join('');
        $('c-films').onclick = e => { const f = e.target.closest('button')?.dataset.f; if (f !== undefined) this.play(+f); };
        this.mark();
        if (this.slide >= 0) this.draw();
    }

    mark() {
        for (const b of $('c-films').children) b.classList.toggle('on', +b.dataset.f === (this.film ? this.data.films.indexOf(this.film) : -1));
        const f = this.film;
        $('c-now').textContent = f ? `${f.year}: ${f.title[this.lang]}. ${f.credit}${/Televisi/.test(f.credit) ? '' : ' / Televisió de Petra'}, YouTube` : '';
    }

    // Key P: the next film, and after the last one the photos again
    next() { if (this.seated && !this.app.inVR) this.play(this.film ? (this.data.films.indexOf(this.film) + 2) % (this.data.films.length + 1) - 1 : 0); }

    play(i) {
        this.close();
        const f = this.film = this.data.films[i] || null;
        this.mark();
        if (!f) return;
        this.app.tours.hush();
        const e = this.player = document.createElement('iframe');
        e.id = 'film';
        e.title = `${f.year}: ${f.title[this.lang]}`;
        e.allow = 'autoplay; encrypted-media; picture-in-picture';
        e.referrerPolicy = 'strict-origin-when-cross-origin';
        e.src = `https://www.youtube-nocookie.com/embed/${f.video}?autoplay=1&playsinline=1&rel=0&start=${f.from}&end=${f.to}&hl=${this.lang}`;
        document.body.append(e);
        this.lay();
    }

    close() {
        this.player?.remove();
        this.player = null;
        this.film = null;
    }

    async draw() {
        const s = this.data.slides[this.slide], turn = this.turn = (this.turn || 0) + 1;
        const image = await (this.images[this.slide] ||= new THREE.ImageLoader().loadAsync(`${this.base}${s.file}.jpg`).catch(() => null));
        if (turn !== this.turn || !image) return;
        const g = this.paper();
        g.drawImage(image, 0, 80, W, 640);          // the words stand above, the piano hides the lower edge
        g.fillStyle = '#10100f';
        g.fillRect(W / 2 - 3, 80, 6, 640);
        g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#f6eedb';
        const vr = this.app.inVR && this.slide % 2 === 1;
        let size = 38;
        const text = vr ? this.data.words.flat[this.lang] : s.title[this.lang], room = vr ? W - 60 : W - 420;
        do { g.font = `600 ${size}px Georgia, serif`; size -= 2; } while (g.measureText(text).width > room);
        g.fillText(text, W / 2, 42);
        if (!vr) { g.font = '600 40px Georgia, serif'; g.fillStyle = '#e4b95a'; g.fillText('1956', 110, 42); g.fillText('2024', W - 110, 42); }
        g.font = '15px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.75)'; g.textAlign = 'right';
        g.fillText('PNOA CC-BY 4.0 scne.es', W - 12, 98);
        this.picture.needsUpdate = true;
    }

    // Lays the player over the screen as it is seen now
    lay() {
        const { camera } = this.app, style = this.player.style;
        camera.updateMatrixWorld();
        _m.multiplyMatrices(camera.projectionMatrix, _m.copy(camera.matrixWorld).invert());
        const p = this.corners.map(c => { _v.set(c.x, c.y, c.z, 1).applyMatrix4(_m); return _v.w > 0.2 ? [(_v.x / _v.w + 1) / 2 * innerWidth, (1 - _v.y / _v.w) / 2 * innerHeight] : null; });
        const seen = p.every(Boolean);
        style.visibility = seen ? 'visible' : 'hidden';
        if (seen) style.transform = `matrix3d(${warp(p).map(v => v.toFixed(8)).join()})`;
    }

    update(dt, vr) {
        if (!this.data) return;
        const { pos, started } = this.app, seated = started && this.hall(pos.x, pos.z);
        if (seated !== this.seated) {
            this.seated = seated;
            if (!seated && this.player && started) { this.close(); this.mark(); }
            document.body.classList.toggle('cinema', seated);
        }
        $('cinema').hidden = !seated || vr;
        if (this.player && vr) { this.close(); this.mark(); }
        if (this.player) { this.lay(); return; }
        if (!seated) return;
        this.wait = (this.wait || 0) - dt;
        if (this.wait > 0) return;
        this.wait = REST;
        this.slide = (this.slide + 1) % this.data.slides.length;
        this.draw();
    }
}
