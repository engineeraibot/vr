// Places to jump to, and the names of the rooms
import { at, back, G, F1, LOUNGE, POOL, WING } from './frame.js';

const spot = (name, x, z, lx, lz, y, more) => { const [X, Z] = at(x, z); return { name, x: X, z: Z, look: at(lx, lz), y, ...more }; };
export const PLACES = [
    spot('In front of the hotel', 4.4, 5.0, 7.6, 0, undefined, { pitch: 0.2 }),
    spot('Entrance hall', 7.25, -3.3, 7.2, -9, G),
    spot('Lobby', 5.3, -5.4, 9.6, -7.6, G),
    spot('First floor', 5.7, -8.6, 10.5, -5.4, F1),
    spot('Lounge', 14.9, -13.3, 11, -10.2, LOUNGE),
    spot('Courtyard', 9.9, -23.4, 6.2, -12, G, { pitch: 0.1 }),
    spot('Terrace with the pool', 12.7, -15.4, 14.4, -22, POOL),
    { name: 'Església de Sant Pere', x: -157, z: -97, look: [-128, -78], pitch: 0.25 },
    { name: 'Inside the church', x: -125.7, z: -79.3, look: [-92, -90], pitch: 0.12 },
    { name: 'Over the roofs', x: -128, z: -22, look: [-98, -78], up: 24, pitch: -0.38 },
];

const box = (x0, x1, z0, z1) => (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
const wing = z => 4.2 + (z + 9.7) * 0.104;                       // the slanted wall between the wing and the courtyard
// [name, lowest and highest height of the feet, where]
const ZONES = [
    ['Lift', G - 1, F1 + 1, box(14, 15.6, -8.9, -7.3)],
    ['Entrance hall', G - 0.2, 1.5, box(5, 9.6, -4.6, 0)],
    ['Lobby', G - 0.2, 3.3, box(4.2, 14.1, -9.5, -4.6)],
    ['First floor', 3.3, F1 + 0.5, box(1, 14.1, -9.3, -4.7)],
    ['Stairs to the attic', F1 - 0.2, 9, box(8, 10.3, -4.75, 0)],
    ['Corridor over the courtyard', WING - 0.2, F1 + 0.1, (x, z) => z < -9.2 && z > -24.8 && x < wing(z) && x > wing(z) - 2],
    ['Lounge', LOUNGE - 0.2, F1 + 0.1, box(8.8, 16, -14.4, -9.2)],
    ['Terrace with the pool', POOL - 0.2, POOL + 0.6, box(12, 16, -25.2, -14.4)],
    ['Rooms 103 and 104', G - 0.2, 1.5, (x, z) => z > -14 && z < -9.5 && x < wing(z) && x > wing(z) - 2.4],
    ['Gate passage', -3, 1.5, (x, z) => z < -20.4 && z > -23.4 && x < wing(z) && x > -3],
    ['Courtyard', G - 0.2, 1.5, (x, z) => z < -9.4 && z > -25.2 && x >= wing(z) && x < 13.2],
];

export function zone(X, Z, y) {
    const [x, z] = back(X, Z);
    return ZONES.find(([, lo, hi, inside]) => y > lo && y < hi && inside(x, z))?.[0] || null;
}
