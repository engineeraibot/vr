// Compresses pictures beside the page, see canvas.js
onmessage = async ({ data }) => {
    try {
        const c = new OffscreenCanvas(data.width, data.height);
        c.getContext('2d', { willReadFrequently: true }).drawImage(data, 0, 0);
        data.close();
        postMessage(await c.convertToBlob());
    } catch { postMessage(null); }
};
