// Places to jump to, and the names of the rooms
import { DINING, F1, G, GALLERY, HALL, KITCHEN, LOBBY, LOGGIA, PANTRY, PATIO, POOL, PORTAL, RIM, SALON, STAIRS, YARD, YOGA, at, back } from './frame.js';

const spot = (name, x, z, lx, lz, y, more) => { const [X, Z] = at(x, z); return { name, x: X, z: Z, look: at(lx, lz), y, ...more }; };
export const PLACES = [
    spot('In front of the hotel', 1.2, 5.2, 8.4, 0, undefined, { pitch: 0.16 }),
    spot('Lobby', 9.6, -9.1, 5.2, -6.6, G),
    spot('Stairs', 10.9, -7.4, 15.4, -6.6, G, { pitch: 0.08 }),
    spot('Dining room', 15.1, -11.0, 17.3, -16, G),
    spot('Old kitchen', 15.3, -21.4, 17.6, -17.6, G),
    spot('Courtyard', 5.3, -19.6, 14, -18.6, YARD, { pitch: 0.06 }),
    spot('Arches', 13.4, -13.0, 6.5, -12.0, G),
    spot('Pool', 25.4, -11.1, 20.8, -14.9, RIM, { pitch: -0.08 }),
    spot('Yoga room', 6.2, -25.6, 17.4, -28.2, G),
];

const box = ([x0, x1, z0, z1], e = 0.3) => (x, z) => x > x0 - e && x < x1 + e && z > z0 - e && z < z1 + e;
// [name, lowest and highest height of the feet, where]
const ZONES = [
    ['First floor', F1 - 0.3, F1 + 1, box([7, 16.6, -10.1, -5.3])],
    ['Gallery', F1 - 0.3, F1 + 1, box(GALLERY, 0.4)],
    ['Entrance hall', G - 0.3, G + 2, box(HALL, 0.28)],
    ['Lobby', G - 0.3, G + 2, box(LOBBY, 0.28)],
    ['Stairs', G - 0.3, F1 + 1, box(STAIRS)],
    ['Room on Carrer des Sol', G - 0.3, G + 2, box(SALON)],
    ['Pantry', G - 0.3, G + 2, box(PANTRY, 0.4)],
    ['Dining room', G - 0.3, G + 2, box(DINING, 0.6)],
    ['Old kitchen', G - 0.3, G + 2, box(KITCHEN, 0.4)],
    ['Arches', G - 0.3, G + 2, box(LOGGIA, 0.1)],
    ['Yoga room', G - 0.3, G + 2, box(YOGA, 0.4)],
    ['Pool', G - 0.3, RIM + 1, box(POOL, 0.1)],
    ['Gate passage', 1, YARD + 1, (x, z) => x > -1.2 && x < PATIO[0] && Math.abs(z - PORTAL) < 1.2],
    ['Courtyard', YARD - 0.5, YARD + 5, box(PATIO, 0.05)],
];

export function zone(X, Z, y) {
    const [x, z] = back(X, Z);
    return ZONES.find(([, lo, hi, inside]) => y > lo && y < hi && inside(x, z))?.[0] || null;
}
