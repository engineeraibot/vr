// The way from the street to the door of every guest room, by the stairs or by the elevator, which goes to the first floor only. Points are in the frame of the hotel (frame.js).
import { G, F1, DECK, WING, wing } from './frame.js';

const W = (along, out) => wing(along, out);
// A leg: what the guide says, and where one walks meanwhile
const leg = (says, ...path) => ({ says, path });

const IN = leg('Go in through the front door.', [5.2, 5.6], [6.6, 3.6], [7.25, 1.6], [7.25, -1.6]);
const LOBBY = [[7.25, -3.2], [7.3, -4.3], [7.75, -5.3]];
const UP = [
    leg('Go straight on into the lobby. The stairs are on your right.', ...LOBBY, [8.8, -5.3]),
    leg('Take the marble stairs up to the first floor.', [11.3, -5.3], [11.92, -5.6], [11.95, -8.3], [11.3, -8.65], [9.3, -8.65]),
];
// by the elevator: into the cabin, up, and out again. The two halves are joined in guide.js
const LIFT = [
    leg('Go into the lobby and pass behind the desk, under the stairs. The elevator is through the opening.', ...LOBBY.slice(0, 2), [8.2, -6.6], [8.7, -8.1], [9.4, -8.5], [12.6, -8.62], [13.2, -8.45], [13.55, -8.1], [14.8, -8.1]),
    { ride: 'Take the elevator to the first floor.' },
];
const OUT = [[14.8, -8.1], [13.6, -8.1], [13.25, -7.6], [13.2, -6.3]], ALONG = [...OUT, [12.9, -5.45], [12.2, -5.25], [9.3, -5.27]];
const YARD = leg('Go straight on through the lobby, out into the courtyard.', ...LOBBY.slice(0, 2), [7.85, -5.6], [7.85, -7.8], [7.2, -8.8], [7.2, -10.2]);
const WEST = [[8.5, -8.35], [7.5, -7.8], [6.7, -8.05], [6.0, -8.48]], ROUND = [[8.5, -5.35], [8.1, -6.0], [7.9, -7.3], [7.3, -7.85], [6.6, -8.08], [6.0, -8.48]], TURN = [[8.55, -8.4], [8.15, -7.8], [8.15, -6.0], [8.6, -5.25]];
const ATTIC = [
    leg('At the top, turn left round the stairwell. The opening straight ahead leads to the stairs to the second floor.', [8.55, -8.4], [8.15, -7.8], [8.2, -6.0], [8.6, -5.0]),
    leg('Take these stairs up to the second floor.', [8.6, -1.75], [8.85, -1.42], [9.45, -1.42], [9.7, -1.75], [9.7, -3.5]),
];

const FROM_LIFT = [leg('Leaving the elevator, turn left, then right along the stairwell. The stairs to the second floor are on the left.', ...ALONG, [8.75, -5.2], [8.6, -4.6]), ATTIC[1]];

// lift: the legs after the elevator. face: the middle of the door; out: which way it looks; y: the floor in front of it
const room = (floor, legs, last, face, out, y, lift) => ({ floor, ways: { stairs: [IN, ...legs, last], ...lift && { elevator: [IN, ...LIFT, ...lift] } }, face, out, y });
const R301 = leg('Your room is on the right.', [9.6, -3.75], [8.95, -3.93]), R302 = leg('Your room is on the left.', [9.65, -3.75], [9.4, -3.93]);
export const FLOORS = ['Ground floor', 'First floor', 'Second floor'];
export const ROOMS = {
    101: room(0, [], leg('Your room is here in the entrance hall, on the right.', [7.25, -2.6], [7.3, -3.35]), [9.2, -3.4], [-1, 0], G),
    102: room(0, [], leg('Your room is here in the entrance hall, on the left.', [7.25, -2.8], [7.2, -3.55]), [5.3, -3.605], [1, 0], G),
    103: room(0, [YARD], leg('Your room is behind the open doorway on the left. Inside, it is the door on the left.', [6.2, -10.9], W(1.35, 0.7), W(1.35, -0.7), W(1.6, -1.4)), W(0.3, -1.605), turned(1, 0), G),
    104: room(0, [YARD], leg('Your room is behind the open doorway on the left. Inside, it is the door on the right.', [6.2, -10.9], W(1.35, 0.7), W(1.35, -0.7), W(1.05, -1.4)), W(2.4, -1.6), turned(-1, 0), G),
    105: room(0, [YARD], leg('Your room has its own glazed door in the courtyard, on the right.', [7.0, -11.6], [6.9, -13.0]), [8.6, -13.1], [-1, 0], G),
    201: room(1, UP, leg('At the top, turn left and left again. Your room is at the end, on the right.', ...TURN, [9.4, -5.24], [11.8, -5.24], [12.45, -5.4]), [13.2, -4.75], [0, -1], F1, [leg('Leaving the elevator, turn left. Your room is straight ahead.', ...OUT)]),
    202: room(1, UP, leg('At the top, turn left. Your room is straight ahead, a little to the right.', [8.55, -8.4], [8.1, -7.8], [7.6, -6.6], [7.1, -5.9]), [6.2, -4.75], [0, -1], F1, [leg('Leaving the elevator, turn left, then right along the stairwell. Your room is past it, on the left.', ...ALONG, [8.2, -5.35], [7.15, -5.75])]),
    203: room(1, UP, leg('At the top, go straight on. Your room is at the end.', ...WEST, [5, -8.52], [3.1, -8.5]), [1.5, -8.45], [1, 0], F1, [leg('Leaving the elevator, turn left and go round the stairwell. Then go straight on to the end.', ...ALONG, ...ROUND, [5, -8.52], [3.1, -8.5])]),
    204: room(1, UP, leg('At the top, go straight on and turn right into the corridor over the courtyard. Your room is on the left.', ...WEST, [3.6, -8.55], [2.8, -8.8], W(0.2, -1.47), W(1.8, -1.47), W(7.9, -1.38)), W(8.68, -2.1), turned(0, 1), WING, [leg('Leaving the elevator, turn left and go round the stairwell to the corridor over the courtyard. Your room is on the left.', ...ALONG, ...ROUND, [3.6, -8.55], [2.8, -8.8], W(0.2, -1.47), W(1.8, -1.47), W(7.9, -1.38))]),
    205: room(1, UP, leg('At the top, go straight on and turn right into the corridor over the courtyard. Your room is at its end.', ...WEST, [3.6, -8.55], [2.8, -8.8], W(0.2, -1.47), W(1.8, -1.47), W(10.6, -1.47)), W(12.1, -1.48), turned(-1, 0), WING, [leg('Leaving the elevator, turn left and go round the stairwell to the corridor over the courtyard. Your room is at its end.', ...ALONG, ...ROUND, [3.6, -8.55], [2.8, -8.8], W(0.2, -1.47), W(1.8, -1.47), W(10.6, -1.47))]),
    301: room(2, [...UP, ...ATTIC], R301, [10.2, -3.915], [-1, 0], DECK, [...FROM_LIFT, R301]),
    302: room(2, [...UP, ...ATTIC], R302, [8.1, -3.915], [1, 0], DECK, [...FROM_LIFT, R302]),
};

// A direction given along the wing and out of it, in the frame of the hotel
function turned(a, o) { const [x, z] = W(0, 0), [X, Z] = W(a, o); return [X - x, Z - z]; }
