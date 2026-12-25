// Puts files into one zip without squeezing them: photos are small enough as they are.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
});

function crc32(bytes) {
    let c = ~0;
    for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8);
    return ~c >>> 0;
}

// Little-endian numbers: [value, bytes] pairs in a row.
function record(...fields) {
    const v = new DataView(new ArrayBuffer(fields.reduce((n, f) => n + f[1], 0)));
    let at = 0;
    for (const [value, size] of fields) {
        if (size === 2) v.setUint16(at, value, true); else v.setUint32(at, value, true);
        at += size;
    }
    return v.buffer;
}

// files: [{ name, blob }]
export async function zip(files) {
    const now = new Date(), body = [], index = [];
    const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
    const date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
    let at = 0, listed = 0;
    for (const { name, blob } of files) {
        const n = new TextEncoder().encode(name), data = new Uint8Array(await blob.arrayBuffer());
        const about = [[20, 2], [0x800, 2], [0, 2], [time, 2], [date, 2], [crc32(data), 4], [data.length, 4], [data.length, 4], [n.length, 2], [0, 2]];
        body.push(record([0x04034b50, 4], ...about), n, blob);
        index.push(record([0x02014b50, 4], [20, 2], ...about, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), n);
        at += 30 + n.length + data.length;
        listed += 46 + n.length;
    }
    const end = record([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [listed, 4], [at, 4], [0, 2]);
    return new Blob([...body, ...index, end], { type: 'application/zip' });
}
