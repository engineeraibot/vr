// What photos taken in the street show on the walls besides doors and windows: bands of stone, cement or other colours,
// cornices, and garden walls that are not of dry stone.

// 'house/part/wall': bands of [material, colour, from, to, foot, top, thickness]: metres from the left end of the wall as
// seen from the street and metres above the street; without a top it reaches the roof. Openings stay open.
const ROCK = '#f2d0ae', BLOCKS = '#9a9da0', CEMENT = '#a9a59c';
export const BANDS = {
    // Carrer del Pare Miquel de Petra, west side
    '18ea23dd-977c/0/4': [['plaster', '#d9cdb8', 0, 7.98, 4.75, 5.0, 0.12], ['sills', '#2b3038', 0.1, 3.4, 2.12, 2.42, 0.45], ['sills', '#2b3038', 0.5, 3.2, 2.98, 3.02, 0.03]],
    'v900010/0/3': [['rubble', ROCK, 0, 9.3, 3.05, 4.35], ['rubble', ROCK, 0, 0.2, -0.5, 3.05], ['rubble', ROCK, 9.0, 9.3, -0.5, 3.05], ['rubble', ROCK, 2.05, 6.9, -0.5, 1.05],
        ['sills', '#e9e2d2', 0, 9.3, 4.35, 4.41, 0.07], ['sills', '#e9e2d2', 2.05, 6.9, 1.05, 1.1, 0.05]],
    '765ece14-5342/3/2': [['stone', BLOCKS, 0, 9.08, 3.05, null], ['sills', '#b7b4ac', 0, 9.08, 2.95, 3.12, 0.1], ['sills', '#b1b1ae', 1.3, 8.2, 5.4, 5.6, 0.02], ['sills', '#b1b1ae', 0, 9.08, 6.1, 6.25, 0.02],
        ['sills', '#eceef0', 5.86, 6.5, 0.95, 1.9, 0.03], ['sills', '#cfc6b4', 3.0, 5.9, 2.4, 2.58, 0.05]],
    // Carrer del Sol, north side: windows that were walled up, bare stones at the foot, a ground floor without plaster
    'e695da53-3f69/0/5': [['plaster', '#d3b48c', 1.85, 3.3, 0.75, 2.75], ['rubble', '#b9a88f', 2.1, 3.05, 0.95, 2.5], ['plaster', '#d3b48c', 7.75, 8.75, 0.9, 2.35], ['rubble', '#b9a88f', 7.98, 8.52, 1.1, 2.15],
        ['rubble', '#cda980', 4.3, 9.76, -0.5, 0.95]],
    'e695da53-3f69/2/0': [['rubble', '#b8b1a4', 0, 10.09, -0.5, 2.75], ['plaster', '#a9a59c', 0, 10.09, 2.75, 3.15], ...[0.3, 1.7, 3.2, 4.6, 5.8].map(x => ['plaster', '#aaa69c', x, x + 0.16, -0.5, 2.75, 0.01])],
};

// Garden walls: a point of the wall [x, z], material, colour, height
export const GARDENS = [
    [271.1, -58.8, 'plaster', '#a5a29a', 2.3],
];
