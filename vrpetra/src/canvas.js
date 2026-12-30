// The drawn pictures (walls, ground, map, signs) and how they come back. A browser keeps them with the graphics card. When a
// phone takes that memory back while the page is in the background, the pictures are blank for good and the village returns
// black. So a compressed copy of each one, exact to the last dot, stays in the ordinary memory. This file has to be loaded
// before anything draws.
const drawn = new Set(), copies = new Map(), get = HTMLCanvasElement.prototype.getContext;
let ready = false;

HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
    if (kind === '2d' && !ready) drawn.add(new WeakRef(this));
    return get.call(this, kind, ...options);
};

// Compresses in a worker, so that walking stays smooth; in the page itself where that does not work
function compressor() {
    let worker = null;
    try { worker = new Worker(new URL('./copier.js', import.meta.url)); } catch { /* the page does it */ }
    const plain = canvas => new Promise(ok => canvas.toBlob(ok));
    const pack = async canvas => {
        if (!worker) return plain(canvas);
        const image = await createImageBitmap(canvas).catch(() => null);
        const blob = image && await new Promise(ok => {
            worker.onmessage = e => ok(e.data);
            worker.onerror = () => ok(null);
            worker.postMessage(image, [image]);
        });
        if (!blob) { worker.terminate(); worker = null; }
        return blob || plain(canvas);
    };
    return { pack, end: () => worker?.terminate() };
}

// Copies all pictures that are in use, one after the other
export async function copyPictures() {
    ready = true;                                                   // what is drawn from now on is drawn again when needed
    const { pack, end } = compressor();
    for (const canvas of new Set([...drawn].map(r => r.deref()))) {
        if (!canvas || !canvas.width || !canvas.height) continue;
        const blob = await pack(canvas);
        if (!blob) { end(); return; }
        copies.set(canvas, blob);
    }
    end();
    drawn.clear();
    copies.done = true;
    copyPictures.size = [...copies.values()].reduce((a, b) => a + b.size, 0);
}

// Paints the copies back. False when they were not all made yet or cannot be read.
export async function restorePictures() {
    if (!copies.done) return false;
    try {
        await Promise.all([...copies].map(async ([canvas, blob]) => {
            const image = await createImageBitmap(blob), g = canvas.getContext('2d');
            if (canvas.width !== image.width || canvas.height !== image.height) { image.close(); return; }       // drawn anew in another size
            g.save();
            g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'copy';
            g.drawImage(image, 0, 0);
            g.restore();
            image.close();
        }));
        return true;
    } catch { return false; }
}

// Is what was drawn on this picture gone? Only for pictures that are filled in the middle.
export const wiped = canvas => canvas.getContext('2d').getImageData(canvas.width >> 1, canvas.height >> 1, 1, 1).data[3] === 0;
