// The frame of the hotel: x along the front in Carrer Major from the corner with Carrer des Sol, z out towards Carrer Major, y as in
// the world. All of the building lies at z < 0; Carrer des Sol is at x < 0. Levels are heights in the world.
import * as THREE from 'three';

export const FROM = [-64.07, 72.97], TURN = Math.atan2(-0.9752, 0.2215), LEN = 27.28;
const c = Math.cos(TURN), s = Math.sin(TURN);
export const at = (x, z) => [FROM[0] + x * c + z * s, FROM[1] - x * s + z * c];
export const back = (X, Z) => { const x = X - FROM[0], z = Z - FROM[1]; return [x * c - z * s, x * s + z * c]; };

// ground floor, courtyard, edge of the pool, first floor, eaves towards the streets, ridge along Carrer Major
export const G = 3.38, YARD = 3.2, RIM = G + 0.44, F1 = G + 4.05, EAVE = 10.65, RIDGE = 11.95;

// The wall that runs from a to b, [x, z], from its left to its right end as seen by who looks at it
export const facing = (a, b) => new THREE.Matrix4().makeRotationY(Math.atan2(a[1] - b[1], b[0] - a[0])).setPosition(a[0], 0, a[1]);
export const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// The front in Carrer des Sol is not quite straight and not quite square to the other one
const SOL = [[0, 0], [15.24, -0.88], [24.47, -1.42], [31.3, -1.81]];
export const sol = z => { const d = -z; for (let i = 1; i < SOL.length; i++) if (d <= SOL[i][0] || i === SOL.length - 1) { const [a, p] = SOL[i - 1], [b, q] = SOL[i]; return p + (q - p) * (d - a) / (b - a); } };

// Plan of the ground floor: [x0, x1, z0, z1], z0 is the deeper end. Read from the photos of the hotel's website between the measured walls
export const HALL = [5.4, 10.4, -4.72, -0.45], LOBBY = [4.6, 12.2, -10.1, -5.3], STAIRS = [12.55, 16.6, -10.1, -5.3], LOGGIA = [4.3, 14.05, -13.9, -10.5], PATIO = [4.3, 14.05, -23.9, -13.9];
export const DINING = [14.5, 18.75, -15.95, -10.55], KITCHEN = [14.5, 17.95, -23.4, -16.4], PANTRY = [17.05, 21.2, -9.55, -6.6], SALON = [0, 4.15, -12, -5.7], YOGA = [4.7, 17.95, -31.1, -24.35], POOL = [19.2, 27, -15.95, -10], BASIN = [21.35, 26.55, -15.25, -11.5];
export const GALLERY = [4.7, 13.7, -13.42, -10.5];               // first floor, above the arches: an estimate
export const PORTAL = -19.8;                                        // the arch in Carrer des Sol
