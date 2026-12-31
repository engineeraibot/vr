// The frame of the hotel: x along the front from the corner with the street of the church, z out towards the street in front, y as in
// the world. All of the building lies at z < 0. Levels are heights in the world.
import * as THREE from 'three';

export const FROM = [-94.94, -58.12], TURN = Math.atan2(-0.9752, 0.2215), LEN = 16.39;
const c = Math.cos(TURN), s = Math.sin(TURN);
export const at = (x, z) => [FROM[0] + x * c + z * s, FROM[1] - x * s + z * c];
export const back = (X, Z) => { const x = X - FROM[0], z = Z - FROM[1]; return [x * c - z * s, x * s + z * c]; };

// ground floor and courtyard, corridor in the wing, terrace of the pool, lounge, first floor, landing in the attic, terraces on the roof
export const G = 0.66, WING = 3.5, POOL = 3.9, LOUNGE = 3.95, F1 = 4.35, DECK = 8.5;

// The wall that runs from a to b, [x, z], from its left to its right end as seen by who looks at it
export const facing = (a, b) => new THREE.Matrix4().makeRotationY(Math.atan2(a[1] - b[1], b[0] - a[0])).setPosition(a[0], 0, a[1]);
export const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// The low wing: its wall to the courtyard runs from S0 to S1. Along that wall, and out of it towards the courtyard
export const S0 = [4.2, -9.7], S1 = [2.63, -24.78];
const wl = far(S0, S1), ux = (S1[0] - S0[0]) / wl, uz = (S1[1] - S0[1]) / wl;
export const wing = (along, out) => [S0[0] + ux * along - uz * out, S0[1] + uz * along + ux * out];
export const inWing = (x, z) => [(x - S0[0]) * ux + (z - S0[1]) * uz, (x - S0[0]) * -uz + (z - S0[1]) * ux];
