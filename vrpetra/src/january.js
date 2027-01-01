// Fronts and garden walls after photos taken in the street on 1 January 2027, and the west side of Carrer d'en Font after a video of
// the same day. Walls and roofs come from houses.js, their colours from finish.js; here are the openings with their frames, the
// balconies, mouldings, pipes and gates.
import * as THREE from 'three';
import { Mesher, rgb } from './build.js';
import { details, openTable, rail, wall } from './monterrey.js';
import { gardenWall, shrubs } from './props.js';
import { between, box, leaf, roof } from './shapes.js';
import { tileRect } from './textures.js';
import { rng } from './world.js';

const DARK = '#4a3027', WINE = '#6b3038', PINE = '#24543c', NIGHT = '#33403c', BLACK = '#2e2f31', SAGE = '#8fa39a', TEAK = '#a8643c', RUST = '#4a2f2a', GRASS = '#2f6b46', SKY = '#8fb0d0', KHAKI = '#9a8f60', STEEL = '#8d9498', GREYGREEN = '#5d6d66', OCHRE = '#c9a968', LATTE = '#c9a678', WALNUT = '#6a3b28';
const SMOOTH = { rect: tileRect('sheet', 1, 1, 255, 255) }, RIBBED = { rect: tileRect('ribbed', 1, 1, 255, 255) };
const ARCH = ['portal', 'portalWood'];

// 'house/part/wall': openings as in monterrey.js, [kind, middle, height over the street, width, height, colour, depth, more]
const OPEN = {
    // Carrer de Ciutat: garage of dressed stone, and the yellow house beside it
    '8928444e-de3f/0/2': [['garage', 2.45, 0.05, 2.9, 2.4, DARK, 0.3, RIBBED]],
    '275f74c7-ac03/0/9': [['window', 2.35, 1.1, 1.15, 1.15, WALNUT, 0.1], ['window', 5.05, 1.1, 1.15, 1.15, WALNUT, 0.1], ['portalWood', 7.75, 0.05, 1.1, 2.3, null, 0.35], ['garage', 10.55, 0.05, 1.85, 2.25, DARK, 0.25, RIBBED],
        ['window', 2.65, 4.05, 1.15, 1.1, WALNUT, 0.1], ['window', 5.25, 4.05, 1.15, 1.1, WALNUT, 0.1], ['glass', 7.9, 4.55, 0.52, 0.52, null, 0.2, { rise: 0.26, round: true }], ['window', 10.6, 4.1, 1.15, 1.1, WALNUT, 0.1]],
    // corner of Carrer Ample and Carrer de n'Ordines, and the tall house with dark red shutters
    '85b8e0af-ca75/0/0': [['persiana', 2.2, 0.15, 1.15, 2.55, GREYGREEN], ['window', 0.55, 1.45, 0.3, 0.35, GREYGREEN]], '85b8e0af-ca75/0/1': [['window', 0.78, 1.1, 0.92, 2.05, GREYGREEN]],
    '85b8e0af-ca75/0/2': [['garage', 2.2, 0.03, 2.1, 2.9, RUST, 0.32, RIBBED], ['garage', 5.5, 0.03, 1.9, 2.8, RUST, 0.32, RIBBED]],
    '3f8faba7-36cc/0/1': [['glass', 1.75, 0.7, 2.1, 1.75, null, 0.15], ['glass', 5.55, 0.1, 2.1, 2.3, null, 0.15], ['window', 2.2, 4.4, 1.0, 1.05, WINE], ['window', 6.45, 4.4, 1.0, 1.05, WINE], ['window', 2.55, 7.0, 0.95, 0.95, WINE], ['window', 6.5, 7.0, 0.95, 0.95, WINE]],
    '3f8faba7-36cc/0/2': [['glass', 1.3, 0.6, 1.6, 1.75, null, 0.15], ['door', 3.45, 0.15, 0.78, 2.5, null, 0.2], ['roller', 5.3, 0.03, 1.9, 2.6, RUST, 0.35], ['window', 1.3, 4.35, 0.98, 1.05, WINE], ['persiana', 5.2, 3.4, 0.9, 1.95, WINE], ['window', 1.25, 7.0, 0.95, 0.95, WINE], ['window', 5.0, 6.9, 0.95, 0.95, WINE]],
    '82576cf7-8b2b/0/6': [['glass', 2.1, 0.7, 2.2, 1.75, null, 0.15], ['persiana', 2.3, 3.35, 1.3, 2.2, WINE]], '82576cf7-8b2b/2/2': [['garage', 1.9, 0.05, 1.9, 2.45, WALNUT, 0.2], ['pane', 4.1, 0.95, 0.9, 1.35, WINE]],
    '52667b52-118c/0/6': [['window', 1.75, 3.6, 1.05, 0.85, WINE], ['window', 1.75, 1.45, 0.5, 0.55, WINE], ['persiana', 3.05, 0.05, 0.95, 2.05, WINE]],
    // Carrer Ample, north side
    '3e34e573-d24a/0/0': [['pane', 6.65, 1.1, 1.3, 1.2, WALNUT], ['window', 6.9, 4.7, 1.0, 1.25, '#7d5f3c'], ['window', 2.6, 4.7, 1.0, 1.25, '#7d5f3c']],
    '39998668-7cc6/0/0': [['garage', 2.1, 0.05, 2.0, 3.0, KHAKI, 0.2, RIBBED], ['window', 2.2, 3.85, 0.85, 0.85, '#7d5f3c']],
    'd57ae34a-8ef3/1/0': [['garage', 2.0, 0.03, 2.7, 2.75, '#5d6e7c', 0.15, RIBBED]], 'd57ae34a-8ef3/1/1': [['glass', 0.55, 1.1, 0.4, 0.5, null, 0.1], ['persiana', 2.5, 0.05, 1.5, 2.3, RUST]],
    // the corner house in Carrer Forà
    'b00fdd00-9a91/1/3': [['glass', 2.7, 4.45, 0.9, 1.2, null, 0.28], ['glass', 3.95, 4.45, 0.9, 1.2, null, 0.28], ['glass', 7.1, 4.4, 1.45, 1.3, null, 0.5], ['glass', 2.7, 1.4, 0.95, 1.35, null, 0.28], ['glass', 3.95, 1.4, 0.95, 1.35, null, 0.28]],
    'b00fdd00-9a91/1/4': [], 'b00fdd00-9a91/1/6': [], 'b00fdd00-9a91/1/8': [], 'b00fdd00-9a91/1/7': [['garage', 0.78, 0.3, 1.36, 2.6, '#5c2f20', 0.1]],
    'b00fdd00-9a91/1/5': [['glass', 2.0, 4.4, 0.98, 1.3, null, 0.28], ['glass', 3.35, 4.4, 0.98, 1.3, null, 0.28], ['glass', 6.7, 3.15, 0.95, 1.4, null, 0.12], ['glass', 1.38, 1.35, 1.0, 1.35, null, 0.28], ['glass', 2.73, 1.35, 1.0, 1.35, null, 0.28], ['glass', 4.1, 1.35, 1.0, 1.35, null, 0.28]],
    'b00fdd00-9a91/1/9': [['window', 1.3, 1.4, 0.62, 1.4, RUST, 0.16], ['window', 1.3, 4.5, 0.62, 1.25, RUST, 0.16]],
    // three floors of rubble and the yard with a terrace
    '5c9fe944-9fbd/1/2': [['glass', 2.35, 8.0, 1.25, 0.72, null, 0.35], ['glass', 4.55, 8.0, 0.8, 0.72, null, 0.35], ['window', 6.3, 1.2, 0.85, 1.45, INK()]],
    '5c9fe944-9fbd/1/3': [['glass', 3.2, 7.0, 2.6, 2.3, null, 0.9], ['glass', 1.7, 4.9, 0.8, 1.0, null, 0.2], ['glass', 4.3, 4.0, 1.5, 2.1, null, 0.2]], '5c9fe944-9fbd/0/1': [],
    // Carrer des Pou
    'b834b0dd-7cc9/0/7': [['garage', 1.8, 0.05, 2.0, 2.4, RUST, 0.04, SMOOTH], ['window', 6.75, 1.0, 0.65, 1.15, BLACK, 0.12], ['persiana', 10.05, 0.1, 0.6, 2.05, BLACK, 0.1], ['pane', 1.45, 3.05, 1.05, 1.7, TEAK], ['window', 4.25, 4.35, 0.48, 1.05, WALNUT, 0.14], ['window', 6.55, 4.4, 0.92, 1.0, TEAK, 0.08], ['persiana', 9.35, 3.65, 1.1, 1.95, RUST, 0.12]],
    'b834b0dd-7cc9/0/6': [], '521029f3-d4c1/0/2': [['window', 3.9, 7.0, 0.85, 0.85, WALNUT]],
    '528013b4-a72a/0/3': [['portal', 1.45, 0.03, 2.0, 2.45, '#1f4a3c', 0.25]],
    '73f1e473-f44b/0/5': [['persiana', 2.1, 0.75, 1.45, 1.35, BLACK, 0.06], ['persiana', 8.1, 0.05, 1.6, 2.4, BLACK, 0.06], ['persiana', 14.1, 0.9, 1.5, 1.65, BLACK, 0.06], ['window', 3.2, 3.65, 0.95, 0.98, SKY], ['window', 9.0, 3.65, 0.95, 0.98, SKY], ['window', 14.4, 3.65, 0.95, 0.98, SKY]],
    'fb5618e7-7698/0/3': [['persiana', 1.05, 0.2, 0.72, 2.15, NIGHT, 0.04], ['window', 2.1, 1.2, 1.05, 1.1, NIGHT, 0.04], ['window', 5.75, 3.6, 0.65, 0.75, NIGHT, 0.06]],
    '3323e470-a284/3/8': [['persiana', 2.05, 0.08, 1.15, 3.0, NIGHT, 0.05], ['persiana', 2.05, 4.9, 0.82, 1.55, NIGHT, 0.05], ['window', 2.05, 7.75, 0.82, 0.88, NIGHT, 0.05]],
    '3323e470-a284/1/5': [['persiana', 2.35, 0.08, 1.15, 3.0, NIGHT, 0.05], ['persiana', 6.5, 0.08, 1.15, 3.0, NIGHT, 0.05], ['persiana', 2.35, 4.9, 0.82, 1.55, NIGHT, 0.05], ['persiana', 6.5, 4.9, 0.82, 1.55, NIGHT, 0.05], ['window', 2.35, 7.75, 0.78, 0.85, NIGHT, 0.05]],
    '3323e470-a284/3/7': [['glass', 7.7, 7.4, 0.85, 0.42, null, 0.12]],
    'c210e048-71db/0/5': [['window', 1.75, 1.0, 1.4, 1.15, PINE, 0.04], ['persiana', 4.35, 0.05, 1.45, 2.85, PINE, 0.04], ['persiana', 4.25, 3.7, 1.05, 2.3, GRASS, 0.05], ['glass', 1.75, 7.3, 0.7, 0.42, null, 0.3], ['glass', 4.2, 7.35, 0.7, 0.42, null, 0.3]],
    'c210e048-71db/0/0': [['persiana', 1.45, 3.25, 0.48, 2.2, OCHRE, 0.05], ['persiana', 1.94, 3.25, 0.48, 2.2, SKY, 0.05], ['persiana', 5.55, 3.25, 1.0, 2.2, OCHRE, 0.05], ['persiana', 8.9, 3.25, 1.0, 2.2, OCHRE, 0.05], ['persiana', 5.5, 0.05, 1.0, 2.35, OCHRE, 0.05], ['persiana', 8.8, 0.1, 1.0, 2.0, OCHRE, 0.05],
        ['glass', 1.7, 6.95, 0.75, 0.52, null, 0.3], ['glass', 5.8, 6.95, 0.7, 0.5, null, 0.3]],
    'be7cb677-c156/0/0': [['garage', 1.35, 0.03, 2.6, 2.5, '#6a3a3c', 0.06, SMOOTH], ['window', 2.65, 4.0, 0.82, 1.35, GRASS, 0.05], ['garage', 6.5, 4.6, 1.3, 1.35, '#3c3d44', 0.06]],
    '911c2a04-149a/1/0': [['persiana', 1.25, 0.1, 1.2, 2.2, GRASS, 0.06], ['window', 0.35, 4.0, 0.62, 0.8, NIGHT, 0.14], ['window', 3.0, 3.75, 0.62, 0.8, NIGHT, 0.14]],
    '911c2a04-149a/0/0': [['persiana', 6.35, 0.05, 1.0, 2.45, GRASS, 0.06], ['window', 9.45, 0.8, 0.8, 1.6, GRASS, 0.05], ['window', 4.92, 1.45, 0.34, 0.36, GRASS, 0.05], ['glass', 4.0, 3.2, 0.88, 1.95, null, 0.3], ['window', 7.45, 4.0, 0.52, 0.9, GRASS, 0.06], ['window', 10.45, 3.95, 0.75, 1.0, '#3a4048', 0.05]],
    // Carrer de l'Hospital: the ochre house with long balconies, and the one with black stones round its openings
    'f2fb4931-98ce/0/3': [['persiana', 0.95, 0.05, 1.4, 2.6, PINE, 0.1], ['window', 3.5, 1.05, 1.0, 1.55, GRASS, 0.05], ['persiana', 1.6, 3.4, 2.4, 2.25, GRASS, 0.06], ['persiana', 1.9, 6.55, 1.6, 2.2, '#cfc6b4', 0.15]],
    '374fda20-a0c8/0/3': [...[2.5, 6.9, 11.2].flatMap(s => [['persiana', s, 0.1, 1.25, 3.0, '#4d565c', 0.08], ['persiana', s, 4.2, 1.15, 2.4, '#6f8ba0', 0.08], ['window', s, 7.65, 0.62, 0.8, '#6e6f70', 0.1]])],
    'db567516-69cd/1/8': [['glass', 2.7, 0.9, 0.95, 1.75, null, 0.2], ['garage', 7.55, 0.2, 1.1, 2.45, '#5b3527', 0.18], ['window', 8.85, 1.15, 0.45, 0.66, SAGE, 0.05], ['persiana', 10.78, 0.5, 1.05, 2.15, SAGE, 0.1], ['pane', 3.0, 4.55, 0.7, 1.15, SAGE], ['persiana', 7.58, 3.6, 1.0, 2.1, SAGE, 0.06], ['window', 10.8, 4.45, 0.72, 1.25, SAGE, 0.06]],
    'f832646f-84d2/2/0': [['window', 1.75, 1.25, 1.1, 1.4, WALNUT, 0.06], ['persiana', 4.75, 0.15, 1.25, 2.8, WALNUT, 0.06], ['window', 8.3, 1.05, 1.15, 1.4, WALNUT, 0.06], ['window', 11.85, 1.0, 1.15, 1.4, WALNUT, 0.06], ['garage', 14.45, 0.2, 0.95, 2.65, '#2b2d30', 0.35], ['garage', 16.95, 0.03, 2.75, 2.75, '#b87a4c', 0.4, { rect: tileRect('sectional', 1, 1, 255, 255) }],
        ['pane', 5.35, 4.05, 0.85, 1.65, WALNUT], ['pane', 11.95, 3.95, 1.0, 1.85, WALNUT], ['glass', 14.45, 4.55, 0.98, 1.25, null, 0.16, { rise: 0.49 }], ['glass', 17.0, 4.35, 1.55, 1.9, null, 0.16, { rise: 0.77 }]],
    // the corner of the square with an open room under the roof
    '9de85282-7702/0/0': [['glass', 2.4, 0.15, 1.3, 3.0, null, 0.25], ['glass', 8.95, 0.15, 1.25, 3.0, null, 0.25], ['portalWood', 12.0, 0.1, 0.9, 2.5, null, 0.3], ['persiana', 14.45, 0.1, 1.6, 2.45, '#c9b890', 0.25], ['window', 2.35, 5.15, 1.2, 1.2, LATTE, 0.08], ['persiana', 8.65, 4.45, 1.25, 2.15, LATTE, 0.08], ['window', 13.25, 5.1, 1.15, 1.15, LATTE, 0.08],
        ['gallery', 1.75, 7.8, 2.7, 1.4, '#b9a68a', 3], ['gallery', 5.0, 7.8, 2.9, 1.4, '#b9a68a', 3], ['gallery', 8.45, 7.8, 2.7, 1.4, '#b9a68a', 3], ['window', 11.85, 8.35, 0.65, 0.6, DARK, 0.1], ['window', 14.3, 8.35, 0.65, 0.6, DARK, 0.1]],
    '9de85282-7702/0/8': [['garage', 1.4, 0.25, 1.15, 2.0, '#3b3432', 0.35], ['persiana', 1.4, 2.35, 1.15, 0.85, '#4b5054', 0.1], ['window', 3.6, 5.1, 1.15, 1.15, '#8a6446', 0.08], ['gallery', 1.55, 7.8, 1.7, 1.45, '#b9a68a', 2.5], ['gallery', 4.1, 7.8, 2.0, 1.4, '#b9a68a', 2.5]],
    '9de85282-7702/0/7': [['window', 0.65, 5.1, 0.95, 1.1, '#8a6446', 0.08], ['window', 2.75, 5.1, 1.05, 1.15, '#8a6446', 0.08], ['window', 1.1, 7.5, 0.95, 1.0, '#8a6446', 0.08]],
    // the long cream house on the east side of the square
    '605bffca-bad7/3/3': [['garage', 1.5, 0.05, 2.2, 2.75, GRASS, 0.2], ['glass', 7.9, 0.95, 1.2, 1.85, null, 0.2], ['window', 13.5, 0.6, 1.1, 2.3, GRASS, 0.06], ['window', 2.1, 3.85, 1.15, 2.1, GRASS, 0.06], ['persiana', 8.2, 3.7, 1.2, 2.25, GRASS, 0.06], ['window', 13.7, 3.8, 1.15, 2.15, GRASS, 0.06]],
    '605bffca-bad7/0/4': [['glassDoor', 1.55, 0.1, 1.15, 2.85, null, 0.2], ['window', 5.5, 0.35, 1.05, 2.5, GRASS, 0.06], ['window', 1.75, 4.7, 0.95, 1.4, GRASS, 0.06], ['persiana', 5.55, 3.7, 1.1, 2.4, GRASS, 0.06], ['glass', 5.65, 7.65, 0.72, 0.5, null, 0.2, { rise: 0.36 }]],
    '605bffca-bad7/1/6': [['glassDoor', 3.4, 0.05, 0.95, 2.6, null, 0.25], ['window', 2.25, 4.45, 1.0, 1.45, GRASS, 0.06], ['glass', 2.25, 7.65, 0.72, 0.5, null, 0.2, { rise: 0.36 }]],
    // Carrer d'en Font 50: one white house over two outlines
    'af58da0c-42c9/0/1': [['portalWood', 1.25, 0.2, 1.12, 2.45, null, 0.4, { tint: rgb('#4f4540') }], ['glass', 3.4, 2.1, 0.5, 0.5, null, 0.3], ['window', 6.0, 0.8, 1.0, 1.95, WALNUT, 0.28], ['window', 8.6, 1.35, 0.6, 1.15, WALNUT, 0.3], ['window', 1.45, 4.35, 0.85, 1.05, WALNUT, 0.3], ['window', 6.05, 4.4, 0.72, 1.0, WALNUT, 0.3], ['glass', 8.55, 4.9, 0.62, 0.45, null, 0.3]],
    'b33ba14d-ea00/0/3': [['window', 2.2, 0.95, 1.0, 1.85, WALNUT, 0.28], ['garage', 6.15, 0.03, 2.55, 2.85, '#8a5b38', 0.3, RIBBED], ['glass', 4.0, 0.55, 0.42, 0.42, null, 0.03], ['window', 2.0, 4.4, 0.75, 1.0, WALNUT, 0.3], ['window', 5.9, 4.4, 0.8, 1.1, WALNUT, 0.3]],
    // the empty house at the crossing with Carrer de Ciutat
    '13d7bd00-0dd1/1/2': [['glass', 3.0, 4.2, 1.0, 1.15, null, 0.4, { tint: [0.12, 0.1, 0.09] }], ['glass', 8.6, 4.1, 0.72, 1.45, null, 0.3], ['glass', 2.9, 2.15, 0.9, 0.9, null, 0.4], ['glass', 7.9, 2.05, 0.38, 0.72, null, 0.3], ['glass', 8.75, 2.05, 0.6, 0.72, null, 0.3]], '13d7bd00-0dd1/1/3': [['glass', 2.2, 2.05, 0.6, 0.8, null, 0.3]],
    '7609a994-a4d2/0/1': [], '7609a994-a4d2/1/1': [],
};
function INK() { return '#3a4750'; }

// 'house/part/wall': [colour of the reveals, width of the frames, their colour, 'tooth' for cut stones of two lengths]
const TAN = '#dcc39a', GREY = '#a3a5a8', PEARL = '#e6e2d8';
const TRIM = {
    '8928444e-de3f/0/2': ['#c2ab8c', 0], '275f74c7-ac03/0/9': ['#b3b5b8', 0.2, '#b3b5b8'], '85b8e0af-ca75/0/0': ['#efe2c4', 0], '85b8e0af-ca75/0/1': ['#f3e0b6', 0], '85b8e0af-ca75/0/2': ['#f3e0b6', 0],
    '3f8faba7-36cc/0/1': ['#efe3cc', 0], '3f8faba7-36cc/0/2': ['#efe3cc', 0], '82576cf7-8b2b/0/6': ['#e6ddcc', 0], '82576cf7-8b2b/2/2': ['#e6ddcc', 0], '52667b52-118c/0/6': ['#eeece4', 0],
    '3e34e573-d24a/0/0': ['#efe6d4', 0], '39998668-7cc6/0/0': ['#efe6d4', 0], 'd57ae34a-8ef3/1/0': ['#d2cdbf', 0], 'd57ae34a-8ef3/1/1': ['#ead0bd', 0],
    'b00fdd00-9a91/1/3': ['#d9c3a2', 0.07, '#d9c9ac'], 'b00fdd00-9a91/1/5': ['#d9c3a2', 0.07, '#d9c9ac'], 'b00fdd00-9a91/1/9': ['#e6d6b8', 0.07, '#e0d0b4'], 'b00fdd00-9a91/1/7': ['#cdb99a', 0],
    '5c9fe944-9fbd/1/2': ['#e6d5b4', 0], '5c9fe944-9fbd/1/3': ['#e6d5b4', 0], 'b834b0dd-7cc9/0/7': ['#c9bda6', 0], '521029f3-d4c1/0/2': ['#efe0c0', 0], '528013b4-a72a/0/3': ['#a99680', 0.24, '#b3a08a', 'arch'],
    '73f1e473-f44b/0/5': ['#e6cfae', 0], 'fb5618e7-7698/0/3': ['#f4ebd4', 0], '3323e470-a284/3/8': ['#f4ecd9', 0], '3323e470-a284/1/5': ['#f4ecd9', 0], '3323e470-a284/3/7': ['#f4ecd9', 0], 'c210e048-71db/0/5': ['#efdcba', 0], 'c210e048-71db/0/0': ['#efdcba', 0],
    'be7cb677-c156/0/0': ['#dcc0a0', 0], '911c2a04-149a/1/0': ['#d9bfa0', 0], '911c2a04-149a/0/0': ['#d6bc9c', 0], 'f2fb4931-98ce/0/3': ['#ecd3a0', 0], '374fda20-a0c8/0/3': ['#e6c6a2', 0], 'db567516-69cd/1/8': ['#d9bb94', 0.16, '#e6cfae'],
    'f832646f-84d2/2/0': ['#a3a5a8', 0.2, GREY], '9de85282-7702/0/0': ['#dccbaa', 0.2, '#e3d6bb', 'tooth'], '9de85282-7702/0/8': ['#dccbaa', 0.2, '#e3d6bb', 'tooth'], '9de85282-7702/0/7': ['#dccbaa', 0.2, '#e3d6bb', 'tooth'],
    '605bffca-bad7/3/3': [PEARL, 0.2, PEARL], '605bffca-bad7/0/4': [PEARL, 0.2, PEARL], '605bffca-bad7/1/6': [PEARL, 0.2, PEARL], 'af58da0c-42c9/0/1': [TAN, 0.22, TAN, 'tooth'], 'b33ba14d-ea00/0/3': [TAN, 0.22, TAN, 'tooth'], '13d7bd00-0dd1/1/2': ['#d2b995', 0.16, '#d9c09a', 'tooth'],
};

// wall, from, to, height of the floor, depth, colour of the slab, railing: 'bars' or 'balusters'
const BALCONIES = [
    ['82576cf7-8b2b/0/6', 0.85, 3.85, 3.3, 0.85, '#c9b9a2', 'bars'], ['b834b0dd-7cc9/0/7', 8.45, 10.5, 3.6, 0.75, '#b3a894', 'bars'], ['f2fb4931-98ce/0/3', 0.15, 4.75, 3.35, 1.05, '#e0c490', 'bars'], ['f2fb4931-98ce/0/3', 0.15, 4.75, 6.5, 1.05, '#e0c490', 'bars'],
    ['374fda20-a0c8/0/3', 5.75, 8.05, 4.15, 0.75, '#b98d78', 'bars'], ['9de85282-7702/0/0', 6.9, 10.6, 4.4, 0.95, '#efece4', 'bars'], ['605bffca-bad7/3/3', 4.4, 10.9, 3.65, 0.95, '#d2c6b0', 'balusters'],
];
// Rails in or on a wall: from, to, foot, height, distance from the wall, colour, kind
const RAILS = [
    ...[[0.45, 3.05], [3.6, 6.4], [7.15, 9.75]].map(([a, b]) => ['9de85282-7702/0/0', a, b, 7.8, 0.68, -0.12, '#e6d9bd', 'balusters']), ['9de85282-7702/0/8', 0.75, 2.35, 7.8, 0.68, -0.12, '#e6d9bd', 'balusters'], ['9de85282-7702/0/8', 3.15, 5.05, 7.8, 0.68, -0.12, '#e6d9bd', 'balusters'],
    ['911c2a04-149a/0/0', 3.58, 4.42, 3.25, 0.9, -0.1, BLACK], ['5c9fe944-9fbd/1/3', 1.95, 4.45, 7.02, 1.0, -0.1, BLACK], ['b834b0dd-7cc9/0/7', 0.95, 1.95, 3.1, 0.85, 0.03, BLACK],
];
// Bands that stand out: wall, from, to, foot, height, how far out, colour
const BLOCKS = [
    ['275f74c7-ac03/0/9', 0, 12.25, 5.95, 0.12, 0.12, '#f3dcae'], ['275f74c7-ac03/0/9', 0, 12.25, 6.07, 0.14, 0.26, '#f3dcae'], ['8928444e-de3f/0/2', 0.75, 4.2, 2.45, 0.35, 0.03, '#b09a7e'],
    ['3f8faba7-36cc/0/1', 0, 8.62, 8.55, 0.14, 0.1, '#c99a62'], ['3f8faba7-36cc/0/1', 0, 8.72, 8.69, 0.16, 0.24, '#cf9f66'], ['3f8faba7-36cc/0/1', 0, 8.85, 8.85, 0.12, 0.36, '#cf9f66'],
    ['3f8faba7-36cc/0/2', -0.1, 7.04, 8.55, 0.14, 0.1, '#d9aa6c'], ['82576cf7-8b2b/0/6', 0, 4.25, 5.9, 0.14, 0.14, '#cbbfa9'],
    ['b834b0dd-7cc9/0/7', 0, 10.69, 6.15, 0.1, 0.07, '#b3aa98'], ['b834b0dd-7cc9/0/7', 0, 10.69, 7.02, 0.1, 0.08, '#aaa192'], ...[0.05, 1.5, 3.1, 4.9, 6.7, 8.6, 10.5].map(s => ['b834b0dd-7cc9/0/7', s, s + 0.14, 6.25, 0.77, 0.05, '#b3aa98']),
    ['3323e470-a284/3/8', 0, 3.64, 3.55, 0.12, 0.06, '#f4ecd9'], ['3323e470-a284/1/5', 0, 8.56, 3.55, 0.12, 0.06, '#f4ecd9'], ['374fda20-a0c8/0/3', 0, 13.78, 3.8, 0.1, 0.06, '#d9ab88'], ['374fda20-a0c8/0/3', 0, 13.78, 3.9, 0.14, 0.12, '#e2b692'], ['374fda20-a0c8/0/3', 0, 13.78, 7.0, 0.22, 0.09, '#e2b692'],
    ['9de85282-7702/0/0', 0, 15.81, 7.55, 0.2, 0.12, '#ead9b6'], ['9de85282-7702/0/8', 0, 5.84, 7.55, 0.2, 0.12, '#ead9b6'], ['605bffca-bad7/3/3', 0, 16.3, 6.75, 0.14, 0.1, '#e0d2b4'], ['605bffca-bad7/3/3', 0, 16.3, 6.89, 0.14, 0.22, '#e0d2b4'],
    ['db567516-69cd/1/8', 0, 12.74, 3.2, 0.13, 0.015, '#ecd6b6'], ...[1.5, 4.4, 6.3, 9.0, 12.1].map(s => ['db567516-69cd/1/8', s, s + 0.16, 3.33, 2.95, 0.012, '#ecd6b6']),
    ['5c9fe944-9fbd/1/2', 0, 9.28, 6.3, 0.35, 0.012, '#ddc9a8'], ['5c9fe944-9fbd/1/2', 4.25, 4.6, 0, 9.5, 0.012, '#ddc9a8'],
];
// Rain pipes: wall, place, foot, top, colour
const PIPES = [
    ['275f74c7-ac03/0/9', 0.1, 2.5, 5.5, '#8d8a86'], ['8928444e-de3f/0/2', 4.8, 0.1, 2.6, STEEL], ['85b8e0af-ca75/0/2', 7.78, 0.1, 3.7, '#5b5d60'], ['3f8faba7-36cc/0/2', 6.95, 0.1, 8.7, '#2f3a36'], ['b834b0dd-7cc9/0/7', 0.4, 0.1, 6.0, '#8f8674'], ['73f1e473-f44b/0/5', 17.3, 0.15, 4.7, STEEL],
    ['fb5618e7-7698/0/3', 0.45, 0.1, 4.6, STEEL], ['c210e048-71db/0/0', 0.12, 0.1, 3.6, STEEL], ['911c2a04-149a/0/0', 8.1, 2.7, 6.9, STEEL], ['db567516-69cd/1/8', 4.15, 0.1, 6.5, '#7d858a'], ['374fda20-a0c8/0/3', 13.66, 0.1, 9.2, '#8a8784'], ['b33ba14d-ea00/0/3', 4.3, 3.2, 6.4, '#6f6a63'], ['605bffca-bad7/0/4', 0.1, 0.9, 9.0, '#d9ccb0'],
];
const RIMS = {
    'b00fdd00-9a91/1/3': 'c', 'b00fdd00-9a91/1/4': 'c', 'b00fdd00-9a91/1/5': 'c', 'b00fdd00-9a91/1/7': 'c', 'b00fdd00-9a91/1/9': 'c', 'c210e048-71db/0/0': 'c', 'c210e048-71db/0/5': 'c', 'c210e048-71db/0/1': 'c', '3f8faba7-36cc/0/2': 'c', '5c9fe944-9fbd/1/2': '', '5c9fe944-9fbd/1/3': '', '5c9fe944-9fbd/1/1': '',
    '275f74c7-ac03/0/9': 'n', '82576cf7-8b2b/0/6': 'r', '82576cf7-8b2b/2/2': 'r', 'b834b0dd-7cc9/0/7': 'p', '911c2a04-149a/1/0': 'r', '911c2a04-149a/0/0': '', 'be7cb677-c156/0/0': '', 'f832646f-84d2/2/0': 'b', '9de85282-7702/0/0': 'b', '605bffca-bad7/3/3': 'r', '605bffca-bad7/0/4': 'c', '605bffca-bad7/1/6': 'c',
    'db567516-69cd/1/8': 'c', '374fda20-a0c8/0/3': 'c', 'af58da0c-42c9/0/1': 'c', 'b33ba14d-ea00/0/3': 'c', '73f1e473-f44b/0/5': 'c', '3323e470-a284/3/8': 'c', '3323e470-a284/1/5': 'c', 'fb5618e7-7698/0/3': '', '85b8e0af-ca75/0/2': '', '85b8e0af-ca75/0/1': '', '13d7bd00-0dd1/1/2': 'n', '521029f3-d4c1/0/2': 'c',
};
const BARE = ['275f74c7-ac03/0/9', '13d7bd00-0dd1/1/2', '3f8faba7-36cc/0/1'];

export function openJanuary(world) {
    openTable(world, OPEN, TRIM);
    for (const k in RIMS) world.rims.set(k, RIMS[k]);
    for (const k of BARE) world.bare.add(k);
}

export function* buildJanuary(world, materials) {
    const group = new THREE.Group(), M = {}, r = rng('january'), at = {};
    for (const k of ['plaster', 'stone', 'rubble', 'plain', 'roofs', 'openings']) M[k] = new Mesher();
    const on = key => at[key] ||= wall(world, key), shade = (c, much = 0.14) => { const k = 1 + (r() - 0.5) * much; return (Array.isArray(c) ? c : rgb(c)).map(v => v * k); };
    const put = (key, mat, s, y, z, w, h, d, c) => { const f = on(key); if (f) box(M[mat], f.m, s, y, z, w, h, d, Array.isArray(c) ? c : rgb(c)); };
    for (const key in OPEN) {
        const f = on(key);
        if (f) for (const o of OPEN[key]) { details(M, f, o[0] === 'glass' && o[3] > 1.9 ? ['', ...o.slice(1)] : o, [TRIM[key]?.[0] || '#e4dccd', 0]); frame(M, f.m, o, TRIM[key], shade); }
    }
    yield;
    for (const [key, a, b, y, d, c, kind] of BALCONIES) { const f = on(key); if (f) balcony(M, f.m, a, b, y, d, rgb(c), kind); }
    for (const [key, a, b, y, h, z, c, kind] of RAILS) { const f = on(key); if (f) rail(M, f.m, a, b, y, h, z, rgb(c), kind); }
    for (const [key, a, b, y, h, d, c] of BLOCKS) put(key, 'plaster', (a + b) / 2, y, d / 2, b - a, h, d, c);
    for (const [key, s, y0, y1, c] of PIPES) put(key, 'plain', s, y0, 0.07, 0.09, y1 - y0, 0.09, c);
    yield;
    fronts(M, on, put, shade);
    yield;
    yards(world, M, shade, r);
    for (const k in M) if (!M[k].empty) group.add(M[k].mesh(materials[k]));
    yield;
    plants(world, group, materials, on);
    return group;
}

// Stones round an opening, and the sill of a window
function frame(M, m, [kind, s, y, w, h, , , also], trim, shade) {
    const [, t, colour, style] = trim || [];
    if (!t || kind === 'gallery' || w < 0.45) return;
    const c = rgb(colour), rise = also?.rise || (ARCH.includes(kind) ? w / 2 : 0), top = y + h, spring = top - rise, sides = [[s - w / 2, -1], [s + w / 2, 1]];
    if (also?.round) { M.plain.add(new THREE.TorusGeometry(w / 2 + 0.05, 0.05, 6, 22).translate(s, y + h / 2, 0.02), m, c); return; }
    const wide = rise && style ? t + 0.28 : t;
    if (style && !rise && h > 0.7) {
        const n = Math.max(2, Math.round(h / 0.34));
        for (const [x, e] of sides) for (let i = 0; i < n; i++) { const k = t + (i % 2 ? 0.16 : 0); box(M.stone, m, x + e * k / 2, y + h * i / n, 0.012, k, h / n - 0.008, 0.03, shade(c, 0.1)); }
        box(M.stone, m, s, top, 0.012, w + 2 * t + 0.3, 0.28, 0.032, c);
    } else if (rise) {
        for (const [x, e] of sides) for (let i = 0, n = style ? Math.max(1, Math.round((spring - y) / 0.5)) : 1; i < n; i++) box(M.stone, m, x + e * wide / 2, y + (spring - y) * i / n, 0.012, wide, (spring - y) / n - (style ? 0.008 : 0), 0.03, style ? shade(c, 0.1) : c);
        const N = 13;
        for (let i = 0; i < N; i++) {
            const p = (a, k) => new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k * (rise / (w / 2) * (w / 2 / k) + (1 - w / 2 / k))), a = Math.PI * i / N, b = Math.PI * (i + 1) / N - (style ? 0.012 : 0), q = new THREE.Shape([p(a, w / 2), p(a, w / 2 + wide), p(b, w / 2 + wide), p(b, w / 2)]);
            M.stone.add(new THREE.ExtrudeGeometry(q, { depth: 0.03, bevelEnabled: false }).translate(s, spring, -0.003), m, style ? shade(c, 0.1) : c, 4);
        }
    } else {
        for (const [x, e] of sides) box(M.stone, m, x + e * t / 2, y, 0.01, t, h, 0.03, c);
        box(M.stone, m, s, top, 0.01, w + 2 * t, t, 0.03, c);
    }
    if (y > 0.3) box(M.stone, m, s, y - 0.1, 0.06, w + 2 * t + 0.1, 0.1, 0.16, c.map(v => v * 0.93));
}

function balcony(M, m, a, b, y, d, c, kind) {
    const s = (a + b) / 2, k = rgb(BLACK);
    box(M.plaster, m, s, y - 0.1, d / 2, b - a, 0.1, d, c); box(M.plaster, m, s, y - 0.2, d / 2 - 0.05, b - a - 0.12, 0.1, d - 0.1, c); box(M.plaster, m, s, y - 0.32, d / 3, b - a - 0.5, 0.12, d * 0.66, c);
    const turned = (x, turn) => m.clone().multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, 0));
    if (kind === 'balusters') {
        rail(M, m, a, b, y, 0.95, d - 0.12, rgb('#dccfb6'), kind);
        for (const x of [a + 0.1, b - 0.1]) rail(M, turned(x, -Math.PI / 2), 0, d - 0.25, y, 0.95, 0, rgb('#dccfb6'), kind);
    } else {
        rail(M, m, a + 0.04, b - 0.04, y, 1.0, d - 0.05, k);
        for (const x of [a + 0.05, b - 0.05]) rail(M, turned(x, -Math.PI / 2), 0, d - 0.05, y, 1.0, 0, k);
    }
}

// What belongs to one front only
function fronts(M, on, put, shade) {
    // folding grilles of iron, little roofs over them
    const lattice = (key, s, y, w, h) => {
        const f = on(key);
        if (!f) return;
        const n = Math.round(w / 0.16), k = rgb('#2c2e2f');
        for (let i = 0; i <= n; i++) box(M.plain, f.m, s - w / 2 + i * w / n, y, 0.0, 0.03, h, 0.03, k);
        for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) for (const e of [-1, 1]) M.plain.add(new THREE.BoxGeometry(0.018, 0.34, 0.012).rotateZ(e * 0.5).translate(s - w / 2 + (i + 0.5) * w / n, y + h * (0.2 + j * 0.3), 0.01), f.m, k);
    };
    const tiles = (key, a, b, y, out, fall) => {
        const f = on(key);
        if (!f) return;
        const p = (x, h, z) => new THREE.Vector3(x, h, z).applyMatrix4(f.m).toArray();
        roof(M.roofs, p(a, y, out), p(b, y, out), p(b, y + fall, 0), p(a, y + fall, 0));
        const n = Math.round((b - a) / 0.2);
        for (let i = 0; i <= n; i++) M.plain.add(new THREE.CylinderGeometry(0.06, 0.06, Math.hypot(out, fall), 7).rotateX(Math.PI / 2 + Math.atan2(fall, out)).translate(a + (b - a) * i / n, y + fall / 2 + 0.02, out / 2), f.m, shade('#a88468', 0.3));
    };
    const N = '3f8faba7-36cc/0/1', W = '3f8faba7-36cc/0/2', B = '82576cf7-8b2b/0/6';
    for (const [key, s, y, w, h] of [[N, 1.75, 0.7, 2.1, 1.75], [N, 5.55, 0.1, 2.1, 2.3], [W, 1.3, 0.6, 1.6, 1.75], [B, 2.1, 0.7, 2.2, 1.75]]) put(key, 'plain', s, y, -0.1, w, h, 0.02, '#3b4043');
    lattice(N, 1.75, 0.7, 2.1, 1.75); lattice(N, 5.55, 0.1, 2.1, 2.3); lattice(W, 1.3, 0.6, 1.6, 1.75); lattice(B, 2.1, 0.7, 2.2, 1.75);
    tiles(N, 0.35, 3.15, 2.62, 0.35, 0.12); tiles(N, 4.15, 6.95, 2.58, 0.35, 0.12); tiles(N, -0.1, 8.98, 8.98, 0.46, 0.14);
    // thin lines round the windows of the same house, the sills of the yellow shutters
    for (const [key, list] of [[N, [[2.2, 4.4], [6.45, 4.4], [2.55, 7], [6.5, 7]]], [W, [[1.3, 4.35], [1.25, 7], [5, 6.9]]]]) for (const [s, y] of list) put(key, 'stone', s, y - 0.06, 0.05, 1.15, 0.06, 0.14, '#efe6d4');
    // panes: two leaves of wood in the window with open shutters, leaded glass in Carrer Forà and in the white house
    const lead = (key, s, y, w, h, z, wood) => {
        const f = on(key);
        if (!f) return;
        for (const e of [-1, 0, 1]) box(M.plain, f.m, s + e * (w / 2 - 0.04), y, z, e ? 0.08 : 0.1, h, 0.05, rgb(wood));
        for (const k of [0, h - 0.07]) box(M.plain, f.m, s, y + k, z, w, 0.07, 0.05, rgb(wood));
        for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 0.03 + (i * 0.37 % 1) * (w / 2 - 0.25); box(M.plain, f.m, s + e * (a + 0.08), y + h * (i + 0.5) / 9, z - 0.01, w / 5, 0.012, 0.02, rgb('#b9a777')); box(M.plain, f.m, s + e * (a + 0.08), y + h * i / 9 + 0.03, z - 0.01, 0.012, h / 7, 0.02, rgb('#b9a777')); }
    };
    lead('b00fdd00-9a91/1/5', 6.7, 3.15, 0.95, 1.4, -0.08, '#8f5a34'); lead('f832646f-84d2/2/0', 14.45, 4.55, 0.98, 1.15, -0.12, '#8f5232'); lead('f832646f-84d2/2/0', 17.0, 4.35, 1.55, 1.75, -0.12, '#8f5232');
    const A = '3e34e573-d24a/0/0';
    for (const e of [-1, 1]) put(A, 'plain', 6.65 + e * 0.31, 1.12, -0.2, 0.5, 1.15, 0.02, '#dfe2e6');
    for (const e of [-1, 0, 1]) put(A, 'plain', 6.65 + e * 0.6, 1.1, -0.18, 0.1, 1.2, 0.05, '#7a4a30');
    // railing of the roof terrace in Carrer de Ciutat, between pillars
    const R = '275f74c7-ac03/0/9', Y = on(R);
    if (Y) for (let i = 0; i <= 4; i++) { const s = 0.15 + i * 2.985; box(M.plaster, Y.m, s, 6.2, -0.15, 0.3, 1.15, 0.3, rgb('#f6d79c')); if (i < 4) rail(M, Y.m, s + 0.15, s + 2.83, 6.3, 0.95, -0.15, rgb(BLACK)); }
    lead('605bffca-bad7/3/3', 7.9, 0.95, 1.2, 1.85, -0.17, '#6a4028');
    // Carrer Forà: dark louvres in the deep windows, door in the recess with steps and a little roof, plaque of a friar
    for (const [key, list] of [['b00fdd00-9a91/1/3', [[2.7, 4.45, 0.9, 1.2], [3.95, 4.45, 0.9, 1.2], [2.7, 1.4, 0.95, 1.35], [3.95, 1.4, 0.95, 1.35]]], ['b00fdd00-9a91/1/5', [[2, 4.4, 0.98, 1.3], [3.35, 4.4, 0.98, 1.3], [1.38, 1.35, 1, 1.35], [2.73, 1.35, 1, 1.35], [4.1, 1.35, 1, 1.35]]]])
        for (const [s, y, w, h] of list) { const f = on(key); if (f) leaf(M.openings, f.m, 'window', s, y, w - 0.06, h - 0.04, -0.26, rgb('#4a302a')); }
    const Q = 'b00fdd00-9a91/1/7';
    put(Q, 'plain', 0.78, -0.1, 0.42, 1.54, 0.3, 0.86, '#6d7074'); put(Q, 'plain', 0.78, 0.15, 0.4, 1.54, 0.13, 0.8, '#7a7d81'); tiles(Q, 0.02, 1.54, 3.05, 0.95, 0.3); put(Q, 'plain', 0.78, 2.92, 0.85, 1.5, 0.16, 0.12, '#5a3a2c');
    for (const e of [-1, 1]) { const f = on(Q); if (!f) break; for (const [y, h] of [[0.45, 0.65], [1.25, 1.35]]) box(M.plain, f.m, 0.78 + e * 0.34, y, -0.06, 0.44, h, 0.05, rgb('#6b3a28')); M.plain.add(new THREE.TorusGeometry(0.05, 0.012, 5, 14).translate(0.78 + e * 0.2, 1.18, -0.02), f.m, rgb('#b9a066')); }
    put('b00fdd00-9a91/1/5', 'plain', 6.75, 1.95, 0.03, 0.34, 0.7, 0.06, '#a9a49a'); put('b00fdd00-9a91/1/5', 'plain', 6.75, 2.03, 0.07, 0.12, 0.42, 0.06, '#beb8ac');
    // Carrer des Pou: niche of a fountain at the corner, iron handles beside the doors
    const H = on('b834b0dd-7cc9/0/7');
    if (H) {
        const k = rgb('#a9a294');
        box(M.plaster, H.m, 0.05, -0.2, 0.17, 0.62, 1.15, 0.34, k); box(M.plaster, H.m, -0.19, 0.85, 0.17, 0.14, 0.5, 0.34, k); box(M.plaster, H.m, 0.29, 0.85, 0.17, 0.14, 0.5, 0.34, k); box(M.plaster, H.m, 0.05, 0.85, 0.02, 0.5, 0.6, 0.04, rgb('#6f6a60'));
const half = (r, d, z, c) => M.plaster.add(new THREE.CylinderGeometry(r, r, d, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0.05, 1.33, z), H.m, c);
        half(0.31, 0.32, 0.17, k); half(0.18, 0.02, 0.335, rgb('#6f6a60')); box(M.plaster, H.m, 0.05, 0.8, 0.24, 0.5, 0.06, 0.3, k.map(v => v * 1.1));
    }
    const handle = (key, s) => { for (const [x, y, w, h, z] of [[0, 0.4, 0.035, 0.5, 0.14], [-0.05, 0.4, 0.13, 0.035, 0.14], [-0.05, 0.87, 0.13, 0.035, 0.14]]) put(key, 'plain', s + x, y, z / 2 + 0.05, w, h, z, '#26282a'); };
    for (const s of [3.3, 6.55]) handle('fb5618e7-7698/0/3', s);
    for (const s of [1.15, 3.0]) handle('3323e470-a284/3/8', s);
    for (const s of [1.4, 3.3, 5.55, 7.45]) handle('3323e470-a284/1/5', s);
    put('3323e470-a284/3/8', 'plaster', 2.05, 6.65, 0.1, 1.15, 0.09, 0.22, '#e0cfae');
    // the arched yard door: coping of tiles that falls to the right
    const G = on('528013b4-a72a/0/3');
    if (G) for (let i = 0; i < 9; i++) M.plain.add(new THREE.BoxGeometry(0.34, 0.07, 0.34).rotateZ(-0.05).translate(0.17 + i * 0.33, 3.17 - i * 0.03, 0.02), G.m, shade('#c79f80'));
    // beam over the boarded window, vents under the roof
    put('be7cb677-c156/0/0', 'plain', 6.6, 6.25, 0.3, 0.1, 0.1, 0.65, '#4a3a33');
    for (const s of [3.6, 7.55]) put('911c2a04-149a/0/0', 'plain', s, 6.3, 0.012, 0.32, 0.24, 0.02, '#3b332e');
    put('911c2a04-149a/0/0', 'plain', 8.0, 0.1, 0.012, 0.45, 0.25, 0.02, '#35322f');
    blackStones(M, on('374fda20-a0c8/0/3'), shade);
    // opposite the town hall: pale frames are in TRIM; green frame round the large door, vent
    const T = 'db567516-69cd/1/8';
    for (const [x, y, w, h] of [[10.2, 0.45, 0.1, 2.3], [11.36, 0.45, 0.1, 2.3], [10.78, 2.66, 1.26, 0.12]]) put(T, 'plain', x, y, 0.05, w, h, 0.1, '#5f7f70');
    put(T, 'plain', 10.78, 0.5, -0.04, 1.02, 0.62, 0.05, '#33373a'); put(T, 'plain', 9.1, 0.2, 0.012, 0.5, 0.4, 0.02, '#4a4644'); put(T, 'plain', 2.7, 0.15, 0.0, 0.95, 0.72, 0.05, '#a9714e');
    for (let i = 0; i < 8; i++) put(T, 'plain', 2.28 + i * 0.12, 0.9, -0.03, 0.02, 1.75, 0.02, '#3d4042');
    // the white house with arched windows: grey frame round garage and door, slats, beams of the boards
    const V = 'f832646f-84d2/2/0', grey = '#a3a5a8';
    for (const [a, b, y, h] of [[13.62, 13.97, 0, 2.95], [14.93, 15.57, 0, 2.95], [18.33, 18.47, 0, 2.95], [13.62, 18.47, 2.85, 0.34]]) put(V, 'stone', (a + b) / 2, y, 0.03, b - a, h, 0.07, grey);
    for (let i = 0; i < 7; i++) put(V, 'plain', 8.1 + i * 0.16, 3.85, 0.05, 0.09, 2.0, 0.09, '#a9a7a2');
    for (let i = 1; i < 19; i++) put(V, 'plain', 16.95, 0.03 + i * 0.145, -0.385, 2.75, 0.014, 0.02, '#6f4024');
    put(V, 'plain', 13.2, 1.85, 0.03, 0.38, 0.38, 0.05, '#c9ccca');
    for (const [s, y, w, h] of [[14.45, 4.45, 1.9, 0.12], [17.0, 4.25, 2.5, 0.12]]) put(V, 'stone', s, y, 0.09, w, h, 0.2, '#8b8d90');
    // the corner of the square: dark frames of the glass doors, lamp-like boxes, slab under the loggia posts
    const K = '9de85282-7702/0/0';
    for (const s of [2.4, 8.95]) for (const x of [-0.6, 0.6]) put(K, 'plain', s + x, 0.15, -0.2, 0.07, 3.0, 0.06, '#2e3236');
    for (const [s, w] of [[0.2, 0.5], [3.33, 0.55], [6.78, 0.6], [9.95, 0.35]]) put(K, 'plaster', s, 9.1, 0.02, w + 0.1, 0.1, 0.14, '#efe2c4');
    put(K, 'plain', 3.75, 1.45, 0.08, 0.3, 0.5, 0.14, '#3b3e40');
    // the long house on the square: open shutters beside its glazed doors, lamp, pale boards over the last door
    for (const [key, s, h] of [['605bffca-bad7/0/4', 1.55, 2.85], ['605bffca-bad7/1/6', 3.4, 2.65]]) { const f = on(key); if (f) for (const e of [-1, 1]) leaf(M.openings, f.m, 'persiana', s + e * 0.9, 0.08, 0.58, h - 0.15, 0.06, rgb(GRASS)); }
    put('605bffca-bad7/1/6', 'plain', 3.4, 2.15, -0.1, 0.95, 0.45, 0.06, '#eef0ee');
    const L = '605bffca-bad7/3/3';
    put(L, 'plain', 15.5, 4.5, 0.12, 0.06, 0.06, 0.5, BLACK); put(L, 'plain', 15.5, 4.62, 0.36, 0.24, 0.42, 0.24, '#d9d4bd'); put(L, 'plain', 15.5, 5.04, 0.36, 0.3, 0.1, 0.3, BLACK); put(L, 'plain', 15.5, 4.56, 0.36, 0.16, 0.06, 0.16, BLACK);
    for (const s of [6.5, 15.2]) { put(L, 'plaster', s, 7.0, -1.3, 0.75, 2.4, 0.6, '#f0e2b8'); put(L, 'plain', s, 9.4, -1.3, 0.95, 0.1, 0.78, '#5d5148'); }
    // Carrer d'en Font 50: step of the door, rings on its leaves, number
    put('af58da0c-42c9/0/1', 'stone', 1.25, 0, 0.1, 1.35, 0.2, 0.55, '#a9a69c'); put('b33ba14d-ea00/0/3', 'plain', 6.15, 0.03, -0.26, 0.03, 2.8, 0.03, '#5f3c24');
    put('b33ba14d-ea00/0/3', 'stone', 6.15, 2.88, 0.02, 3.3, 0.34, 0.05, TAN); for (const s of [4.72, 7.58]) put('b33ba14d-ea00/0/3', 'stone', s, 0, 0.02, 0.32, 2.9, 0.05, TAN);
    // the empty house: dressed stones on its corner, tan render at the foot, ragged top
    const E = on('13d7bd00-0dd1/1/2');
    if (E) {
        for (let i = 0; i < 13; i++) box(M.stone, E.m, (i % 2 ? 0.62 : 0.4) / 2, 0.9 + i * 0.4, 0.02, i % 2 ? 0.62 : 0.4, 0.38, 0.07, shade('#cdb088'));
        for (let i = 0; i < 24; i++) { const s = 0.3 + i * 0.48; box(M.rubble, E.m, s, 6.0, -0.14, 0.5, 0.25 + (i * 0.37 % 1) * 0.35 + Math.max(0, 1 - i / 8) * 0.3, 0.3, shade('#cbb08c')); }
    }
}

// Carrer de l'Hospital: black stones in turn with pink plaster round every opening and up the corners, panels of them at the foot
function blackStones(M, f, shade) {
    if (!f) return;
    const pink = rgb('#e6bf9c'), stone = () => shade('#4a4846', 0.25);
    const column = (x, y0, y1, w) => { box(M.plaster, f.m, x, y0, 0.008, w * 0.62, y1 - y0, 0.02, pink); for (let y = y0 + 0.1; y + 0.24 < y1; y += 0.52) box(M.stone, f.m, x, y, 0.018, w, 0.25, 0.04, stone()); };
    for (const s of [2.5, 6.9, 11.2]) for (const [y, w, h, lo] of [[0.1, 1.25, 3.0, 1.6], [4.2, 1.15, 2.4, 4.15], [7.65, 0.62, 0.8, 7.4]]) {
        for (const e of [-1, 1]) column(s + e * (w / 2 + 0.21), lo, y + h + 0.08, 0.42);
        const up = y > 7 ? 0.28 : 0.55;
        box(M.plaster, f.m, s, y + h, 0.008, w + 0.3, up, 0.02, pink);
        for (const e of [-1, 0, 1]) M.stone.add(new THREE.BoxGeometry(0.2, up, 0.04).rotateZ(-e * 0.28).translate(s + e * w * 0.34, y + h + up / 2, 0.02), f.m, stone());
    }
    for (const x of [0.24, f.l - 0.24]) for (const [a, b] of [[1.6, 3.8], [4.05, 7.0], [7.25, 8.9]]) column(x, a, b, 0.48);
    for (const [a, b] of [[0, 1.85], [3.15, 6.25], [7.55, 10.55], [11.85, f.l]]) {
        box(M.plaster, f.m, (a + b) / 2, 0, 0.01, b - a, 1.62, 0.02, pink);
        for (let i = 0, n = Math.max(2, Math.round((b - a) / 0.72)); i < n; i++) { const w = (b - a) / n; box(M.stone, f.m, a + w * (i + 0.5), 0.02, 0.025, w - 0.06, 1.1, 0.05, stone()); box(M.stone, f.m, a + w * (i + 0.5), 1.22, 0.025, w - 0.1, 0.3, 0.05, stone()); }
    }
}

// Garden walls and gates along the streets; points [x, north] from left to right as seen from the street
const flat = p => [p[0], -p[1]];
function yards(world, M, shade, r) {
    const line = (a, b) => { const p = flat(a), q = flat(b), y = Math.min(world.height(...p), world.height(...q)); world.addLine(...p, ...q); return between(p, q, y); };
    // Carrer Ample: balusters on the white garden wall, its narrow door, terracotta foot
    let f = line([88.43, 184.06], [95.06, 186.45]);
    rail(M, f.m, 0, f.l, 2.35, 0.62, 0, rgb('#c9b9a0'), 'balusters'); box(M.plaster, f.m, f.l / 2, 0, 0, f.l, 1.1, 0.56, rgb('#d69f80')); leaf(M.openings, f.m, 'persiana', 0.75, 0.1, 0.62, 2.1, 0.3, rgb('#7a5238'));
    // Carrer Forà: white wall of the terrace, wide gate with glass over its boards, pillar, second gate
    const A = [164.89, 15.1], B = [164.24, 17.77], C = [163.12, 22.18], D = [162.9, 23.1], E = [162.46, 24.89], white = rgb('#f1ebde');
    f = line(A, B);
    box(M.plaster, f.m, f.l / 2, -0.4, -0.15, f.l, 4.9, 0.3, white); box(M.plaster, f.m, f.l - 0.15, -0.4, -1.3, 0.3, 4.9, 2.3, white); box(M.plain, f.m, 2.1, 0.5, 0.01, 0.4, 0.55, 0.03, rgb('#8f979b'));
    box(M.plaster, f.m, 1.4, 3.3, -2.4, 2.8, 0.25, 4.2, rgb('#e6ddca')); box(M.plaster, f.m, 4.6, 3.3, -3.7, 4.4, 0.25, 1.9, rgb('#e6ddca'));
    rail(M, f.m, 2.7, 6.8, 3.55, 1.0, -2.8, rgb(BLACK)); rail(M, f.m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(2.72, 0, 0)), 0.3, 2.8, 3.55, 1.0, 0, rgb(BLACK));
    f = line(B, C);
    const board = ['#5a2f25', '#532a22', '#613428'], top = 2.45, k = rgb(BLACK);
    for (let i = 0, n = 34; i < n; i++) box(M.plain, f.m, 0.1 + (f.l - 0.2) * (i + 0.5) / n, 0.08, -0.08, (f.l - 0.2) / n - 0.008, top - 0.1, 0.05, shade(board[i % 3], 0.1));
    for (const [y, h] of [[0, 0.09], [1.4, 0.04], [top, 0.08], [3.02, 0.13]]) box(M.plain, f.m, f.l / 2, y, -0.07, f.l, h, 0.09, k);
    for (let i = 0; i <= 4; i++) { box(M.plain, f.m, 0.05 + (f.l - 0.1) * i / 4, i % 4 ? top : 0, -0.07, 0.1, i % 4 ? 0.6 : 3.1, 0.1, k); if (i < 4) for (const e of [-1, 1]) M.plain.add(new THREE.BoxGeometry(Math.hypot(1.05, 0.5), 0.035, 0.03).rotateZ(e * Math.atan2(0.5, 1.05)).translate((f.l) * (i + 0.5) / 4, top + 0.33, -0.07), f.m, k); }
    f = line(C, D); box(M.plaster, f.m, f.l / 2, -0.4, -0.25, f.l, 3.95, 0.5, white); box(M.plain, f.m, f.l / 2 - 0.1, 1.55, 0.03, 0.24, 0.24, 0.06, rgb('#c3c7c6'));
    f = line(D, E); leaf(M.openings, f.m, 'boards', f.l / 2, 0.02, f.l, 2.25, 0.03, rgb('#6b4438')); box(M.plain, f.m, f.l / 2, 0, -0.03, f.l, 2.3, 0.06, rgb('#4a2f28'));
    // Carrer des Pou: wire on the wall beside the arched door, a white shed behind it
    f = line([164.71, -71.67], [163.1, -72.22]);
    for (let i = 0; i <= 2; i++) box(M.plain, f.m, 0.05 + i * (f.l - 0.1) / 2, 2.0, 0, 0.05, 1.5, 0.05, rgb('#33413b'));
    for (let i = 0; i <= 30; i++) box(M.plain, f.m, f.l * i / 30, 2.05, 0, 0.008, 1.45, 0.008, rgb('#4d5a54')); for (let i = 0; i <= 7; i++) box(M.plain, f.m, f.l / 2, 2.05 + i * 0.2, 0, f.l, 0.012, 0.012, rgb('#4d5a54'));
    font(world, M, shade, line, r);
}

// Carrer d'en Font, west side from south to north. Photos of it see its left end in the south.
const HIGH = [[115.36, 12.6], [113.29, 20.36]], GATE = [[113.05, 21.2], [111.95, 25.45]], LONG = [[111.87, 25.69], [109.8, 33.45]], DOOR = [[108.79, 37.29], [108.1, 39.85]], PIER = [[108.1, 39.85], [107.73, 41.21]];
function font(world, M, shade, line, r) {
    const rough = rgb('#d6ba92'), pale = rgb('#e3cfae');
    for (const [[a, b], h] of [[HIGH, 2.75], [LONG, 2.35]]) { gardenWall(world, M.rubble, flat(a), flat(b), h, 0.5, rough); line(a, b); }
    const pier = (at, h, w = 0.62) => { const [x, z] = flat(at), y = world.height(x, z); M.rubble.box(x, y - 0.3, z, w, h + 0.3, w, 4, pale, 0.25); M.plaster.box(x, y + h, z, w + 0.04, 0.1, w + 0.04, 4, rgb('#d9d2c2'), 0.25); };
    pier([113.2, 20.7], 2.75); pier([111.85, 25.75], 2.4);
    // corrugated sheet set back a little, with louvres
    const back = p => [p[0] - 0.95, p[1] - 0.25], f = line(back(GATE[0]), back(GATE[1])), zinc = rgb('#a9b0b0');
    box(M.plain, f.m, f.l / 2, 0.1, -0.04, f.l, 2.75, 0.03, zinc.map(v => v * 0.8));
    for (let i = 0, n = Math.round(f.l / 0.11); i < n; i++) box(M.plain, f.m, f.l * (i + 0.5) / n, 0.1, -0.01, 0.06, 2.75, 0.04, shade(zinc, 0.06));
    for (const s of [0.28, 0.72]) { box(M.plain, f.m, f.l * s, 0.2, 0.03, 1.35, 0.95, 0.05, rgb('#6f7676')); for (let i = 0; i < 13; i++) box(M.plain, f.m, f.l * s, 0.24 + i * 0.07, 0.07, 1.25, 0.03, 0.03, rgb('#8f9696')); }
    for (const y of [0.1, 2.83]) box(M.plain, f.m, f.l / 2, y, 0.01, f.l, 0.05, 0.08, zinc);
    // the niche in the last stretch of the wall
    const N = wall(world, '7609a994-a4d2/0/1'), dark = rgb('#4b4038');
    if (N) { box(M.stone, N.m, 2.2, 0.5, 0.015, 0.62, 1.15, 0.04, pale); M.stone.add(new THREE.CylinderGeometry(0.31, 0.31, 0.04, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(2.2, 1.65, 0.015), N.m, pale); box(M.plain, N.m, 2.2, 0.68, 0.03, 0.38, 0.9, 0.03, dark); M.plain.add(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(2.2, 1.58, 0.03), N.m, dark); }
    // the dark gate with a pier of dressed stone beside it
    const g = line(...DOOR);
    leaf(M.openings, g.m, 'sheet', g.l / 2, 0.03, g.l - 0.1, 2.15, 0.0, rgb('#4a3029')); box(M.plain, g.m, g.l / 2, 0.03, -0.06, g.l, 2.15, 0.06, rgb('#3a2722')); box(M.plaster, g.m, g.l / 2, 2.2, -0.1, g.l + 0.1, 0.14, 0.35, rgb('#b9ab94'));
    const p = line(...PIER);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) { const w = p.l / 2.5, s = (i + (j % 2 ? 0 : 0.5)) * w, a = Math.max(0, s - w / 2), b = Math.min(p.l, s + w / 2); if (b > a) box(M.stone, p.m, (a + b) / 2, j * 0.42 - 0.02, -0.15, b - a - 0.01, 0.41, 0.4, shade('#dcc4a0')); }
    box(M.plain, p.m, 0.85, 0.75, 0.06, 0.36, 0.48, 0.05, rgb('#9aa0a2'));
}

function plants(world, group, materials, on) {
    const spot = (key, s, z) => { const f = on(key); if (!f) return null; const v = new THREE.Vector3(s, 0, z).applyMatrix4(f.m); return [v.x, v.z]; }, pots = new Mesher(), bushes = [], sago = [];
    const pot = (key, s, z, w, h, d) => { const f = on(key); if (f) { box(pots, f.m, s, 0, z, w, h, d, rgb('#efeeea')); return spot(key, s, z); } };
    for (const s of [0.55, 7.6, 11.35]) { const p = pot('f832646f-84d2/2/0', s, 0.55, 1.1, 0.5, 0.5); if (p) bushes.push([...p, 0.42]); }
    for (const [key, s] of [['605bffca-bad7/0/4', 3.9], ['605bffca-bad7/0/4', 7.0], ['605bffca-bad7/0/4', 8.5], ['605bffca-bad7/1/6', 1.75], ['605bffca-bad7/3/3', 4.6]]) { const p = pot(key, s, 0.55, 0.6, 0.48, 0.6); if (p) sago.push(p); }
    group.add(pots.mesh(materials.plain));
    const lifted = { height: (x, z) => world.height(x, z) + 0.28 };
    group.add(shrubs(lifted, bushes, materials));
    // sago palms: a rosette of stiff fronds
    const S = new Mesher(), g = new THREE.Group();
    for (const [x, z] of sago) for (let i = 0; i < 22; i++) {
        const a = i * 2.4, up = 1.1 - i / 22 * 0.95, y = world.height(x, z) + 0.5, l = 0.72;
        for (let j = 0; j < 3; j++) { const e = up - j * 0.35, d = l / 3 * (j + 0.5) * Math.cos(up); S.add(new THREE.BoxGeometry(l / 3 + 0.02, 0.012, 0.13 - j * 0.03).rotateZ(e).rotateY(-a).translate(x + Math.cos(a) * d, y + l / 3 * (j + 0.5) * Math.sin(up) * (1 - j * 0.12) + 0.05, z + Math.sin(a) * d), new THREE.Matrix4(), rgb(i % 2 ? '#47683a' : '#3b5a32')); }
    }
    g.add(S.mesh(materials.plain)); group.add(g);
    // the terrace in Carrer Forà: yuccas in clay pots; the shrub over the wall in Carrer d'en Font, and the hedge behind the high one
    const high = { height: () => 2.4 }, over = { height: (x, z) => world.height(x, z) + 1.7 };
    group.add(shrubs(high, [[161.9, -17.4, 0.75], [163.3, -17.6, 0.6], [161.2, -19.0, 0.5]], materials));
    group.add(shrubs(over, [[108.9, -34.6, 1.5], [108.5, -36.2, 1.3], [109.1, -33.1, 1.1], [110.6, -22.6, 1.3], [106.6, -40.9, 0.6]], materials));
}
