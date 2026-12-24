// The five hand-picked dives, then endless generated ones. See maze.js for the map legend.
import { generateMaze } from './maze.js';

// Look of each place. rock/coral colours go from one side of the maze to the other, so
// the colour around you tells you roughly where you are.
export const THEMES = {
    coral: {
        water: 0x1b8fb8, waterTop: 0x8fe9f2, sand: 0xf0d9a4, fog: [6, 34],
        rock: [0x7d5a8c, 0xb5606a, 0x3f7f8c], decor: [0xff6f91, 0xffb14a, 0xc77dff, 0x52e0c4, 0xff8f5a],
        rough: 0.26, detail: 'rock', sun: 2.0, ambient: 1.5, caustic: 0.75,
        plants: { branch: 1, tube: 0.7, fan: 0.7, brain: 0.6, kelp: 0.1 },
    },
    kelp: {
        water: 0x1f7a5c, waterTop: 0xc6f59a, sand: 0xc9c98a, fog: [5, 30],
        rock: [0x4a6b4a, 0x6b6440, 0x3b6670], decor: [0x7ed957, 0xc6e04a, 0x3fae5a, 0xffc857, 0xe0785a],
        rough: 0.26, detail: 'rock', sun: 1.8, ambient: 1.4, caustic: 0.7,
        plants: { kelp: 2.4, brain: 0.3, tube: 0.25, fan: 0.2 },
    },
    city: {
        water: 0x2a6fa0, waterTop: 0xf6dfa0, sand: 0xe6cfa0, fog: [6, 36],
        rock: [0xd8b98a, 0xc79a86, 0x9fb0a0], decor: [0xe8d3a6, 0x4fc3b0, 0xff8a70, 0xe8d3a6, 0x9a7be0],
        rough: 0.035, detail: 'brick', sun: 2.0, ambient: 1.4, caustic: 0.75,
        plants: { column: 0.8, fan: 0.4, branch: 0.35, kelp: 0.3 },
    },
    ice: {
        water: 0x5fb4dc, waterTop: 0xf4feff, sand: 0xdff2fa, fog: [5, 32],
        rock: [0x9fd8f0, 0xb9b8f2, 0x8fe6dc], decor: [0xd6f6ff, 0xbfa8ff, 0x8ff0ff, 0xffb3e0, 0xeafcff],
        rough: 0.22, flat: true, detail: 'ice', sun: 1.7, ambient: 1.5, caustic: 0.5,
        plants: { crystal: 1.5, fan: 0.25, brain: 0.2 },
    },
    trench: {
        water: 0x0a1030, waterTop: 0x27306a, sand: 0x4a4560, fog: [3, 24],
        rock: [0x3c3358, 0x5a3040, 0x2c4460], decor: [0x35f0ff, 0xff5ad2, 0xa6ff4d, 0xff9a3d, 0x8a7dff],
        rough: 0.3, detail: 'rock', sun: 0.5, ambient: 0.75, caustic: 0.15, glow: 0.85, lamp: 1,
        plants: { tube: 1, branch: 0.6, crystal: 0.4, brain: 0.4 },
    },
};

export const LEVELS = [
    {
        name: 'Coral Garden', theme: 'coral', speed: 0.8,
        creatures: ['angler', 'puffer'],
        tip: 'Collect every pearl, then get back to your diving bell',
        rows: [
            '#############',
            '#.O...#.....#',
            '#.###.#.###O#',
            '#D....#.....#',
            '#.#.#.   .#.#',
            '#..... S ...#',
            '#.###.   ####',
            '#.....#.....#',
            '#O#.#.#####.#',
            '#....D....O.#',
            '#############',
        ],
    },
    {
        name: 'Kelp Forest', theme: 'kelp', speed: 0.88,
        creatures: ['angler', 'puffer', 'crab'],
        tip: 'New: Clamper the crab guards the sun pearls',
        rows: [
            '###############',
            '#.O......D....#',
            '#.###.#.#.###O#',
            '#.....D...#...#',
            '#.#.#######.###',
            '#.#.#.....#...#',
            '#.#.#.   .#.#.#',
            '#...#. S .#...#',
            '#.#.#.   .###.#',
            '#.#.....#.....#',
            '#O#########.#.#',
            '#...........O.#',
            '###############',
        ],
    },
    {
        name: 'Sunken City', theme: 'city', speed: 0.94,
        creatures: ['angler', 'eel', 'crab'],
        tip: 'New: Voltra the eel charges down straight streets. Whirlpools carry you across',
        rows: [
            '#################',
            '#.O.............#',
            '#.#####.#.###.#O#',
            '#....D#.....#...#',
            '#.###.#####.#.#.#',
            '#D....#...#.#...#',
            '#####.#.   .#.###',
            '#.W...#. S .#..W#',
            '#.###.#.   .#.#.#',
            '#.....#.#...#...#',
            '#O#####.#####.#.#',
            '#.............O.#',
            '#################',
        ],
    },
    {
        name: 'Under the Ice', theme: 'ice', speed: 1,
        creatures: ['angler', 'octopus', 'puffer', 'eel'],
        tip: 'New: Mimsy the octopus only moves when you look away. Ice gates open and close',
        rows: [
            '#################',
            '#.O.............#',
            '#.#.###.#.#.#.#O#',
            '#.#.#...#...#.#.#',
            '#.#.#G#.#.#.#.#.#',
            '#D....#...#.#.G.#',
            '#.###.##   .###.#',
            '#...G... S ...#D#',
            '#.#.#.#.   .#.#.#',
            '#.....#...#.#.#.#',
            '#####.#.#.#.#.#.#',
            '#.....#...#.#.#.#',
            '#O###.###.#.#.#.#',
            '#.........G...O.#',
            '#################',
        ],
    },
    {
        name: 'Midnight Trench', theme: 'trench', speed: 1.06,
        creatures: ['angler', 'eel', 'octopus', 'crab', 'puffer'],
        tip: 'All five hunt here. Wait for steam vents to calm down before you cross',
        rows: [
            '###################',
            '#.O.......#...#...#',
            '#.#.#####.#.#.#.#O#',
            '#...V...........#.#',
            '#V###############.#',
            '#.....#.......V...#',
            '###.#D#.   ######.#',
            '#D....#. S .#....W#',
            '#.#.#.#.   .#.#####',
            '#.W...#.....#.V...#',
            '#.#########.#.###.#',
            '#.#.......#.....#.#',
            '#O#.#.###.#####.#.#',
            '#...#.....V.....O.#',
            '###################',
        ],
    },
];

const ENDLESS_CREW = [
    ['angler', 'puffer', 'eel', 'crab'],
    ['angler', 'octopus', 'crab', 'eel'],
    ['angler', 'puffer', 'octopus', 'crab', 'eel'],
];

// Level n (from 0). After the last hand-picked dive they are generated, faster each time.
export function getLevel(n) {
    if (n < LEVELS.length) return { ...LEVELS[n], n };
    const k = n - LEVELS.length;
    const themes = Object.keys(THEMES);
    const theme = themes[k % themes.length];
    const w = 17 + 2 * (k % 3), h = 13 + 2 * (k % 2);
    return {
        n,
        name: `Endless Deep ${k + 1}`,
        theme,
        speed: Math.min(1.35, 1.08 + k * 0.03),
        creatures: ENDLESS_CREW[k % ENDLESS_CREW.length],
        tip: 'A new reef every dive. How deep can you go?',
        rows: generateMaze(w, h, 1000 + k * 37, {
            loops: 7, whirlpools: k % 2 === 0, gates: k % 3 === 0 ? 0 : 3, vents: k % 3 === 0 ? 3 : 0,
        }),
    };
}
