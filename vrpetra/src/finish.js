// What photos taken in the street show on the walls besides doors and windows: bands of stone, cement or other colours,
// cornices, and garden walls that are not of dry stone.

// 'house/part/wall': bands of [material, colour, from, to, foot, top, thickness]: metres from the left end of the wall as
// seen from the street and metres above the street; without a top it reaches the roof. Openings stay open.
const ROCK = '#f2d0ae', BLOCKS = '#9a9da0', CEMENT = '#a9a59c';
const GOLD = '#fccb98', PALE = '#ffe8cd', DUST = '#e2ccb8', QUOIN = '#c9b7a3', WARM = '#fcc586', LIGHT = '#ffdcae', CREAM = '#ffe8bd', CLEAN = '#ffffff', IVORY = '#fff6dc';
const full = (m, c, more = []) => [[m, c, 0, 99, -0.5, null], ...more];
export const BANDS = {
    // Corners along Carrer Forà, see fora.js
    '3bed327e-6a98/0/2': [['rubble', GOLD, 0, 10.6, -0.5, 3.9], ['stone', PALE, 0, 10.6, 3.9, null], ['stone', GOLD, 0, 0.5, -0.5, 3.9, 0.01], ['stone', GOLD, 10.1, 10.6, -0.5, 3.9, 0.01]],
    '3bed327e-6a98/0/1': full('stone', PALE), '3bed327e-6a98/0/0': full('stone', PALE), '3bed327e-6a98/0/3': full('rubble', GOLD), '3bed327e-6a98/2/0': full('rubble', '#efbb86'), '3bed327e-6a98/2/1': full('rubble', '#efbb86'),
    '73f1e473-f44b/0/4': full('rubble', DUST, [['stone', QUOIN, 3.7, 4.43, -0.5, null, 0.02], ['stone', QUOIN, 0, 0.35, -0.5, null, 0.01]]),
    'aa09e1d9-f68f/0/1': full('plaster', '#ffd08e', [['plaster', '#d6c5b2', 0, 8.79, -0.5, 1.05, 0.02]]),
    '3c15ab91-0321/1/4': full('plaster', WARM, [['plaster', LIGHT, 0, 99, 4.7, null, 0.004]]), '3c15ab91-0321/1/5': full('plaster', WARM, [['plaster', LIGHT, 0, 99, 5.0, null, 0.004]]),
    '3c15ab91-0321/0/5': full('plaster', WARM), '3c15ab91-0321/2/4': full('plaster', CLEAN), 'be407174-d2da/1/1': full('plaster', CLEAN), 'be407174-d2da/1/2': full('plaster', WARM), 'be407174-d2da/1/3': full('plaster', WARM), 'v582473/0/4': full('plaster', WARM),
    '04c9ffac-89bb/0/1': full('rubble', DUST, [['stone', QUOIN, 8.35, 99, -0.5, null, 0.015]]), '04c9ffac-89bb/1/1': full('rubble', DUST, [['plaster', '#8f8678', 4.95, 99, -0.5, null, 0.02]]),
    '04c9ffac-89bb/0/2': full('plaster', '#a39c92'),
    'b9e29569-cb3f/0/5': full('plaster', CREAM), 'b9e29569-cb3f/0/4': full('plaster', '#d5d0c8'), 'b9e29569-cb3f/0/3': full('plaster', '#d5d0c8'),
    ...Object.fromEntries(['0/6', '1/0', '1/1', '1/2', '1/3', '3/0', '3/2'].map(k => ['b9e29569-cb3f/' + k, full('plaster', '#d5d0c8')])),
    '587167b3-83d2/0/1': full('stone', '#8f7d62'), '5119a8c8-ce89/4/1': full('plaster', CLEAN), '5119a8c8-ce89/1/1': full('plaster', CLEAN),
    'c1b7f0b5-198d/0/3': full('plaster', CREAM), 'c1b7f0b5-198d/0/2': full('plaster', CREAM), 'e09a1b88-3692/0/3': full('plaster', CREAM), 'e09a1b88-3692/0/4': full('plaster', CREAM),
    'v582296/0/5': [['plaster', '#f3d9ae', 0, 9, -0.5, 2.35], ['stone', '#efe0c4', 0, 9, 2.35, null]], 'v582296/0/0': full('stone', '#efe0c4', [['plaster', '#f3d9ae', 0, 0.75, -0.5, 4.2, 0.012]]),
    'v585321/0/0': full('plaster', '#f0e6d2', [['plaster', '#d3d3cd', 0, 9, -0.5, 1.8, 0.006]]), 'v585321/0/1': full('plaster', '#e6d9bf'),
    ...Object.fromEntries(['1/3', '2/3', '3/5', '3/6', '4/0', '4/3'].map(k => ['22072d4b-7435/' + k, full('plaster', '#f7ecda')])),
    '9c4e4497-8030/0/0': [['rubble', '#f3cf9c', 0, 9, -0.5, 5.9], ['plaster', '#f7e0b6', 0, 9, 5.9, null], ['rubble', '#d8b98e', 3.3, 9, -0.5, 1.1, 0.02]], '9c4e4497-8030/3/0': [['rubble', '#f3cf9c', 0, 9, -0.5, 5.9], ['plaster', '#f7e0b6', 0, 9, 5.9, null], ['rubble', '#d8b98e', 0, 9, -0.5, 0.9, 0.02]],
    '9c4e4497-8030/0/5': full('rubble', '#f3cf9c'), '9c4e4497-8030/3/1': full('rubble', '#f3cf9c'),
    ...Object.fromEntries(['1/0', '1/1'].map(k => ['a4ef13b2-ac70/' + k, full('plaster', '#fbe6bf', [['plaster', '#c9b08a', 0, 99, -0.5, 1.2, 0.012]])])),
    'dc39a1a7-a4dc/0/6': full('plaster', '#cfcabc', [['plaster', '#a39e90', 0, 99, -0.5, 0.8, 0.004]]),
    '81b0c178-afcf/0/0': full('stone', '#ffe0ae'), 'f800f6cf-118f/0/0': full('stone', '#ffe0ae'), '62a22d18-1364/0/0': full('stone', '#ffe0ae'),
    '81b0c178-afcf/0/5': full('rubble', '#fbdcae', [['stone', '#ffe0ae', 4.75, 9, -0.5, null, 0.012]]),
    '5c318e47-6839/0/3': full('plaster', IVORY), '5c318e47-6839/3/3': full('plaster', IVORY), '5c318e47-6839/3/0': full('plaster', IVORY), '5c318e47-6839/0/0': full('plaster', IVORY), '5c318e47-6839/0/2': full('plaster', IVORY),
    '749781a4-d225/0/4': full('rubble', '#f7dcba', [['stone', '#f7dcba', 0, 99, -0.5, 1.0, 0.01], ['stone', '#f7dcba', 0, 99, 3.2, 3.6, 0.03]]),
    // The corner of Carrer des Sol and Carrer d'en Font, see solfont.js: rough stones, dressed ones round the openings
    '544f8a57-8928/0/1': full('rubble', '#f0cf9e', [[0, 5.3, 2.71, 4.5], [0.78, 1.04, -0.5, 2.71], [2.34, 2.62, -0.5, 2.71], [2.9, 3.24, -0.5, 2.71], [3.24, 4.37, -0.5, 0.72], [4.36, 5.3, -0.5, 2.71], [1.0, 1.3, 4.5, 5.9], [1.9, 2.2, 4.5, 5.9], [3.2, 3.58, 4.5, 5.9], [4.18, 4.5, 4.5, 5.9], [1.3, 1.9, 5.64, 5.9], [3.58, 4.18, 5.66, 5.9]].map(([a, b, y0, y1]) => ['stone', '#f3d5a6', a, b, y0, y1, 0.008])),
    '544f8a57-8928/0/2': full('rubble', '#efcf9f'), '544f8a57-8928/0/0': full('plaster', '#d6bd97'),
    // The stone house and the grey one with the arch in Carrer des Sol: bare stones between two renders
    '1cc1c0af-8832/1/0': [['plaster', '#b9a083', 0, 4.99, -0.5, 2.35, 0.012], ['stone', '#d9b995', 0, 4.99, 2.35, 5.45], ['plaster', '#ecd3a6', 0, 4.99, 5.45, null, 0.012]],
    '3e9d65aa-0655/1/0': full('plaster', '#c6bfb5'),
    // Carrer de Monterrey and Camí de Son Fogó after the video, see monterrey.js: [house/part, number of walls, material, colour]
    ...Object.fromEntries([['af595353-b1c0/0', 5, 'plaster', '#f6f4ee'], ['e29f32e0-688a/0', 4, 'plaster', '#e6d9c4'], ['a9d6dfdf-0e27/0', 6, 'plaster', '#efebe1'], ['a9d6dfdf-0e27/1', 4, 'plaster', '#efebe1'], ['e6a2a9cb-0415/0', 10, 'plaster', '#f4f1ea'],
        ['v583232/0', 4, 'plaster', '#f4f1ea'], ['e6a2a9cb-0415/1', 4, 'plaster', '#f4f1ea'], ['3208ea19-d9a4/0', 8, 'plain', '#f1efe9'], ['c482c36e-8a9a/0', 4, 'plaster', '#f0d5b0'], ['a96140fd-b4ff/0', 4, 'plaster', '#f0d5b0'], ['5da9fc23-8b4c/0', 5, 'plaster', '#8f877b'], ['900051-garatge/0', 4, 'plaster', '#bdb19e'],
        ['d15e5ed7-8b02/0', 4, 'plaster', '#b9ad9a'], ['v910112/0', 4, 'plaster', '#c5baa8'], ['c57c2838-7a4d/0', 5, 'plaster', '#b9b0a1'], ['ac189ad7-1ff2/0', 5, 'plaster', '#dfd2ba'], ['ac189ad7-1ff2/1', 4, 'plaster', '#ecdcb6'], ['e033911e-9e65/0', 4, 'plaster', '#a59c90'],
        ['649a6fb9-0cd5/0', 6, 'plaster', '#d0c4ae'], ['v911038/0', 4, 'plaster', '#c9ab90'], ['1abe2bab-a9ad/0', 4, 'plaster', '#f3e4bc'], ['1abe2bab-a9ad/1', 8, 'plaster', '#f3e4bc'], ['32ae6cee-5e12/0', 10, 'plaster', '#f3e4bc'], ['v910110/0', 10, 'plaster', '#f6f4f0'],
        ...[0, 1, 2, 3].map(i => ['3a74f229-3c6b/' + i, 5, 'plaster', '#f5dfac']), ['58e449c9-de70/0', 4, 'plaster', '#9a8370'], ['58e449c9-de70/1', 9, 'plaster', '#9a8370'], ['834827cd-6ddb/0', 5, 'plaster', '#f1c49b'],
        ...Array.from({ length: 10 }, (_, i) => ['687e95f0-9510/' + i, 7, 'plaster', '#f0cf8c'])].flatMap(([k, n, mat, c]) => Array.from({ length: n }, (_, i) => [`${k}/${i}`, full(mat, c)]))),
    '5da9fc23-8b4c/0/4': full('plaster', '#c4b7a2'), 'e033911e-9e65/0/0': full('plaster', '#f6ead2'), '58e449c9-de70/1/4': full('plaster', '#e3d6bb'), '687e95f0-9510/5/0': full('plaster', '#ecdcb9'), '687e95f0-9510/5/1': full('plaster', '#ecdcb9'),
    'v911038/0/1': [['plaster', '#d8cdb8', 0, 9, -0.5, 3.56], ['plaster', '#b9ab9c', 0, 9, 3.56, 7.15], ['plaster', '#efe3c6', 0, 9, 7.15, null]],
    // The health centre and its bar, the hall after them, the houses at both ends, see bellavista.js
    ...Object.fromEntries([['275e156c-5678/0', 6], ['275e156c-5678/1', 12], ['275e156c-5678/2', 4], ['275e156c-5678/3', 5], ['275e156c-5678/4', 15], ['9280e025-0aaa/0', 4], ['9280e025-0aaa/1', 6]].flatMap(([k, n]) => Array.from({ length: n }, (_, i) => [`${k}/${i}`, full('plain', '#faecd6')]))),
    ...Object.fromEntries([['5f327a43-9568/0', 6], ['v910226/0', 4]].flatMap(([k, n]) => Array.from({ length: n }, (_, i) => [`${k}/${i}`, full('plain', '#e9e0d0')]))),
    ...Object.fromEntries([['6e18b5db-c8af/0', 16], ['v910229/0', 4], ['v911054/0', 5]].flatMap(([k, n]) => Array.from({ length: n }, (_, i) => [`${k}/${i}`, full('plain', '#eeeeec')]))),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => ['cb1ad39b-39cd/0/' + i, full('plain', '#e9a88c')])), ...Object.fromEntries([0, 1, 2, 3].map(i => ['v588329/0/' + i, full('plain', '#e9a88c')])),
    // The supermarket on the corner of Carrer de Ciutat: rough stone as high as the chest
    '441adc3b-f33a/9/0': [['rubble', '#c4b8a6', 0, 3.37, -0.5, 1.35]], '441adc3b-f33a/9/1': [['rubble', '#c4b8a6', 0, 3.24, -0.5, 1.35]], '441adc3b-f33a/10/0': [['rubble', '#c4b8a6', 0, 4.86, -0.5, 1.35]],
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
    // The house at the corner of the station square, with two mouldings on its blind gable, and the vet beside Bar Stop
    'c3f8534d-a276/1/1': [['sills', '#c9a081', 0, 9.85, 3.75, 3.95, 0.07], ['sills', '#c9a081', 0, 9.85, 7.0, 7.2, 0.07], ['plaster', '#7f7568', 0, 9.85, 7.2, null], ['rubble', '#c79f84', 0, 9.85, -0.5, 0.5]],
    '6eff30b5-5482/0/1': [['plaster', '#d0a07a', 4.3, 9.17, -0.5, 1.1], ['sills', '#e8e4da', 1.1, 4.1, 2.5, 2.62, 0.7]],
    // The windows of the bay of the house opposite the promenade
    '991c965a-50bf/2/3': [['sills', '#4a5058', 0.2, 1.68, 0.8, 2.6, 0.02], ['sills', '#e8dfca', 0, 1.88, 3.2, 3.4, 0.25]], '991c965a-50bf/2/2': [['sills', '#4a5058', 0.15, 1.1, 0.8, 2.6, 0.02], ['sills', '#e8dfca', 0, 1.27, 3.2, 3.4, 0.25]],
    // South side of the promenade: a dark red foot and a moulding on the yellow house, a pink foot on the long low row
    ...Object.fromEntries([['60319ce3-eb43/2/2', 5.01, 1], ['60319ce3-eb43/0/2', 1.53], ['60319ce3-eb43/2/1', 9.82, 1], ['v582119/0/2', 3.2], ['66af9739-9435/1/3', 3.1]].map(([k, l, tall]) =>
        [k, [['plaster', '#94594a', 0, l, -0.5, 1.05], ...tall ? [['sills', '#8a4a3c', 0, l, 3.95, 4.15, 0.08]] : []]])),
    ...Object.fromEntries([['d9c10fb5-776e/1/1', 2.95], ['d9c10fb5-776e/0/1', 2.46], ['b978c5a8-cd6f/4/2', 4.81], ['b978c5a8-cd6f/0/3', 2.78]].map(([k, l]) => [k, [['plaster', '#cf9c93', 0, l, -0.5, 1.1]]])),
    // Photos taken in the street on 1 January 2027, see january.js: [house/part, number of walls, material, colour, colour of the foot, its height]
    ...Object.fromEntries([['275f74c7-ac03/0', 11, 'plaster', '#ffdba6', '#b9bbbe', 0.95], ['275f74c7-ac03/2', 4, 'plaster', '#ffe5ab'], ['85b8e0af-ca75/0', 6, 'plaster', '#ffe6c6', '#8a8783', 1.1], ['3f8faba7-36cc/0', 4, 'plaster', '#fff0dd', '#cfa48c', 1.05], ['82576cf7-8b2b/0', 8, 'plaster', '#fff1e0', '#cfa48c', 1.0], ['82576cf7-8b2b/2', 4, 'plaster', '#fff1e0', '#cfa48c', 1.0],
        ['52667b52-118c/0', 7, 'plaster', '#fff3e6', '#c9aa97', 0.9], ['3e34e573-d24a/0', 5, 'plaster', '#fff1e0', '#d69f80', 1.15], ['39998668-7cc6/0', 5, 'plaster', '#fff2e4', '#d2a283', 0.9], ['d57ae34a-8ef3/1', 7, 'plaster', '#faeadb'], ['b00fdd00-9a91/0', 6, 'plaster', '#fff2e2', '#ebaa88', 1.1], ['b00fdd00-9a91/1', 11, 'plaster', '#fff2e2', '#ebaa88', 1.1],
        ['5c9fe944-9fbd/0', 4, 'plaster', '#fef4e8'], ['5c9fe944-9fbd/2', 9, 'plaster', '#fff1de'], ['b834b0dd-7cc9/0', 9, 'plaster', '#f2d4b3'], ['521029f3-d4c1/0', 4, 'plaster', '#fff0da', '#b3a89a', 0.9], ['fb5618e7-7698/0', 5, 'plaster', '#fff3e2', '#a9abb0', 1.05], ['3323e470-a284/1', 7, 'plaster', '#fff4e4', '#a9abb0', 1.0], ['3323e470-a284/3', 10, 'plaster', '#fff4e4', '#a9abb0', 1.0],
        ['c210e048-71db/0', 6, 'plaster', '#ffefda', '#b59c84', 0.95], ['be7cb677-c156/0', 5, 'plaster', '#eec8ae', '#99928a', 1.1], ['911c2a04-149a/0', 6, 'plaster', '#e8c2a8', '#a39a90', 1.05], ['911c2a04-149a/1', 5, 'plaster', '#e6c0aa', '#a39a90', 1.0], ['f2fb4931-98ce/0', 4, 'plaster', '#ffdcae', '#e7cba9', 1.0], ['374fda20-a0c8/0', 4, 'plaster', '#fef4e8'],
        ['db567516-69cd/1', 10, 'plaster', '#e8c4a6'], ['f832646f-84d2/2', 10, 'plaster', '#fef4e8', '#a98f76', 1.15], ['9de85282-7702/0', 9, 'plaster', '#f6d6b4'], ['605bffca-bad7/0', 5, 'plaster', '#ffebcc'], ['605bffca-bad7/1', 7, 'plaster', '#ffebcc'], ['605bffca-bad7/3', 4, 'plaster', '#ffebcc'],
        ['af58da0c-42c9/0', 5, 'plaster', '#fef4e8', '#f3d4b3', 0.5], ['b33ba14d-ea00/0', 6, 'plaster', '#fef4e8', '#f3d4b3', 0.5]].flatMap(([k, n, mat, c, foot, high]) => Array.from({ length: n }, (_, i) => [`${k}/${i}`, full(mat, c, foot ? [['plaster', foot, 0, 99, -0.5, high, 0.008]] : [])]))),
    '8928444e-de3f/0/2': full('stone', '#ebb88f'), 'd57ae34a-8ef3/1/1': full('plaster', '#ffecdc'), 'd57ae34a-8ef3/1/6': full('plaster', '#ffecdc'),
    'b834b0dd-7cc9/0/6': full('plaster', '#c9ccc0'), 'b834b0dd-7cc9/0/5': full('plaster', '#c9ccc0'), 'b834b0dd-7cc9/0/7': full('plaster', '#fdd7b0', [['plaster', '#c9bfaf', 0, 99, 5.3, null, 0.002], ['rubble', '#a79d91', 0, 99, -0.5, 1.0, 0.012]]),
    '528013b4-a72a/0/3': full('rubble', '#d6ac88'), '528013b4-a72a/0/4': full('rubble', '#d6ac88'),
    '5c9fe944-9fbd/1/1': full('rubble', PALE), '5c9fe944-9fbd/1/2': full('rubble', PALE), '5c9fe944-9fbd/1/3': full('plaster', '#fff1de'),
    '73f1e473-f44b/0/5': full('plaster', '#ffe1b6', [['plaster', '#b3aca2', 0, 99, -0.5, 0.75, 0.008]]),
    'c210e048-71db/0/0': full('plaster', '#ffeed7', [['plaster', '#fff3e5', 0, 99, 0.95, 1.95, 0.004], ['plaster', '#b59c84', 0, 99, -0.5, 0.95, 0.01]]), 'c210e048-71db/0/5': full('plaster', '#ffeed7', [['plaster', '#fff3e5', 0, 99, 0.95, 2.4, 0.004], ['plaster', '#b59c84', 0, 99, -0.5, 0.95, 0.01]]),
    'f2fb4931-98ce/0/3': full('plaster', '#ffdcae', [['stone', '#f0d4b4', 0, 99, -0.5, 1.0, 0.012]]),
    'db567516-69cd/1/8': full('plaster', '#e8c4a6', [['plaster', '#cfb698', 0, 6.5, -0.5, 3.2, 0.003], ['plaster', '#9a948c', 6.7, 99, -0.5, 1.3, 0.005]]),
    '9de85282-7702/0/0': full('plaster', '#f6d6b4', [['stone', '#efdcba', 0, 99, -0.5, 1.15, 0.03], ['plaster', '#fdf2e2', 0, 99, 7.75, null, 0.006]]), '9de85282-7702/0/8': full('plaster', '#f6d6b4', [['stone', '#efdcba', 0, 99, -0.5, 1.15, 0.03]]), '9de85282-7702/0/7': full('plaster', '#f6d6b4', [['stone', '#efdcba', 0, 99, -0.5, 1.15, 0.03]]),
    ...Object.fromEntries(['0/4', '1/6', '3/3'].map(k => ['605bffca-bad7/' + k, full('plaster', '#ffebcc', [['stone', '#dcd0bc', 0, 99, -0.5, 0.95, 0.02]])])),
    '13d7bd00-0dd1/1/2': full('rubble', '#f9cb9d', [['plaster', '#e8aa80', 0, 99, -0.5, 1.15, 0.02]]), '13d7bd00-0dd1/1/3': full('rubble', '#f9cb9d', [['plaster', '#e8aa80', 0, 99, -0.5, 1.0, 0.02]]), '7609a994-a4d2/0/1': full('rubble', '#f6c999'), '7609a994-a4d2/1/1': full('rubble', '#f6c999'),
};

// High walls between houses along a street: ends [x, z] from left to right, heights of the top [metres along it, height], colour,
// colour of the foot, and doors [middle, width, height, colour]
export const YARDS = [
    { a: [151.3, -252.7], b: [141.2, -255.6], top: [[0, 5.6], [5.3, 3], [10.51, 3]], colour: '#e6bf74', foot: '#94594a', doors: [[1.9, 0.95, 1.95, '#1f5a45'], [8.9, 0.8, 2, '#1f5a45']] },
    { a: [128.8, -259.1], b: [119.5, -261.8], top: [[0, 3.9], [9.68, 3.6]], colour: '#d8cfcb', foot: '#cf9c93', doors: [[4.0, 0.9, 2.1, '#6d7278']] },
    // the white wall of the garden and house opposite the promenade, higher towards the west
    { a: [206.8, -227.75], b: [198.9, -232.0], top: [[0, 1.75], [0.45, 1.75], [0.46, 1.1], [8.97, 1.05]], colour: '#e9e6e6', foot: '#e9e6e6', doors: [] },
    { a: [198.9, -232.0], b: [190.9, -236.6], top: [[0, 1.05], [2.9, 1.05], [2.91, 1.5], [9.23, 1.5]], colour: '#e9e6e6', foot: '#e9e6e6', doors: [] },
    { a: [190.95, -236.58], b: [176.9, -243.1], top: [[0, 1.55], [15.48, 1.5]], colour: '#e9e6e6', foot: '#e9e6e6', doors: [] },
    // the stairs to its terrace, with a door under them
    { a: [196.4, -232.5], b: [191.7, -235.0], top: [[0, 1.2], [3.9, 3.2], [5.32, 3.2]], colour: '#e0cda9', foot: '#e0cda9', doors: [[4.1, 1.1, 2.05, '#3d2e26']] },
];
// Fences of the map that are such a wall: a point near one of their ends
// The fence of the offices' yard goes on without wire round the playground, see kids.js: what is left of it, in cm
export const YARD_FENCES = [[10701, 23560, 10681, 23658, 10095, 25870]];
export const NO_FENCE = [
    // after the photos and the video of 1 January 2027, see january.js
    [89.08, -133.77], [94.79, -130.71], [116.76, -59.66], [111.87, -25.69], [109.8, -33.45], [113.29, -20.36], [163.05, -22.45], [162.46, -24.89], [107.73, -41.21],
    // along Carrer de Monterrey, see monterrey.js
    [260.39, 58.27], [263.9, 69.87], [265.66, 75.7], [279.69, 121.69], [295.43, 173.7], [296.81, 178.46], [293.11, 94.42], [341.03, 207.4],
    [204.48, 139.61], [63.23, -247.15], [107.01, -235.6], [141.21, -255.58], [128.77, -259.13], [206.92, -227.81], [199.01, -231.91], [185.25, -239.03], [186.42, -238.44], [191.59, -236.0], [479.0, 91.89],
    [567.20, -146.05], [571.48, -78.92], [580.37, -45.95], [497.97, -77.44], [490.68, -132.21], [503.68, -135.89], [576.48, -147.89], [604.15, -131.08], [598.80, -149.81], [620.26, -154.54], [623.37, -143.53], [584.94, -102.36], [596.45, -151.82], [624.98, -157.40], [667.33, -167.12], [667.33, -167.12], [676.47, -143.87], [639.51, -142.24],
    [468.05, -137.0], [511.37, -18.74], [502.3, -50.46], [481.63, -93.64], [473.56, -131.03], [471.8, -130.55], [487.7, -148.14], [656.45, -76.58],
    // round the health centre, at Plaça de sa Creu and at the corner of Carrer de na Pelada, see bellavista.js
    [-13.58, 580.48], [-29.41, 594.92], [-26.41, 592.51], [-34.36, 611.89], [-32.98, 625.77], [-32.21, 623.45], [-33.3, 626.72], [-41.28, 647.53], [-46.6, 660.73], [-46.68, 661.88], [-49.03, 658.77], [-58.21, 674.42], [-57.84, 691.56], [-70.57, 724.57], [-62.61, 682.38]];          // these at the sports ground, see sports.js

// Garden walls: a point of the wall [x, z], material, colour, height
export const GARDENS = [
    // see january.js: Carrer Ample, and two stretches of Carrer des Pou
    [88.43, -184.06, 'plaster', '#f4ecdc', 2.35], [92.58, -185.54, 'plaster', '#f4ecdc', 2.35], [163.1, 72.22, 'stone', '#b59678', 2.05], [159.97, 73.25, 'stone', '#dcb68e', 1.9],
    [291.9, -38.5, 'plaster', '#c2b490', 0.8],        // under the railing of the house with the tower, see villa.js
    [271.1, -58.8, 'plaster', '#a5a29a', 2.3],
    // along Carrer de Monterrey and Camí de Son Fogó, see monterrey.js
    [250.7, 26.47, 'plaster', '#e8dfce', 2.65], [269.05, 43.38, 'rubble', '#d3c09c', 0.95], [257.03, 46.87, 'rubble', '#d3c09c', 0.95], [261.82, 62.96, 'rubble', '#d3c09c', 0.95], [262.86, 66.43, 'rubble', '#d3c09c', 0.95],
    [263.9, 69.87, 'rubble', '#d3c09c', 0.95], [270.08, 90.32, 'rubble', '#d9c29a', 1.0], [283.92, 136.53, 'plaster', '#e6cba4', 1.0], [286.9, 146.3, 'stone', '#d9c6a2', 1.75], [430.4, 182.92, 'stone', '#dcdad3', 2.1],
    // round the sports ground, see sports.js
    [514.39, -8.17, 'plaster', '#d3c8b2', 2.6], [511.37, -18.74, 'plaster', '#d3c8b2', 2.6], [502.3, -50.46, 'plaster', '#d3c8b2', 2.4], [487.7, -148.14, 'plaster', '#d3c8b2', 2.4],
];
