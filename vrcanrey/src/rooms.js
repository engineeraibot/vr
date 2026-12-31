// The guest rooms and the way from the street to each door. The hotel's website shows four kinds of rooms and neither names nor a plan, so there
// is one door for each kind, where the photos fit the building best. **These positions are estimates.** To put in the real rooms, change the
// list ROOMS. Points are in the frame of the hotel (frame.js), `area` is where the room is drawn on the plan of the first floor.
import { F1, sol } from './frame.js';

// A leg: what the guide says, and where one walks meanwhile
const leg = (says, ...path) => ({ says, path });
const UP = [
    leg('Go in through the front door.', [4.6, 4.6], [6.6, 3.2], [7.85, 1.4], [7.85, -1.6]),
    leg('Go straight on into the lobby and turn right to the stairs.', [7.85, -5.2], [8.6, -7.1], [10.2, -7.4], [12.2, -7.1]),
    leg('Take the stairs up to the first floor.', [12.75, -6.2], [13.1, -5.9], [15.9, -5.9], [16.0, -6.4], [16.0, -9.2], [15.6, -9.52], [13.0, -9.52]),
];
const GALLERY = [[10.4, -9.4], [9.1, -9.6], [8.6, -10.2], [8.6, -11.2], [8.0, -12.0]];

// face: the middle of the door; out: which way it looks
const room = (short, name, size, where, last, face, out, area, pin) => ({ short, name, size, where, legs: [...UP, last], face, out, area, pin, y: F1, floor: 1 });
const x = z => sol(z) + 0.45;
export const ROOMS = {
    // a photo looks from the bed through the open door at the rail of the stairs
    standard: room('Standard', 'Standard room', 30, 'Beside the stairs', leg('At the top, go straight on. Your room is the first door on the left.', [12.3, -9.3], [11.4, -8.4], [11.15, -6.9]),
        [11.15, -5.3], [0, -1], [[10.5, -4.9], [17.2, -4.9], [17.2, -0.45], [10.5, -0.45]], [14.0, -2.7]),
    // photo with a balcony and, across the street, the first floor of another house
    superior: room('Superior', 'Superior double room', 38, 'Balcony above the main door', leg('At the top, go straight on. Your room is the second door on the left.', [12.3, -9.3], [10.2, -8.6], [8.6, -7.4], [8.45, -6.9]),
        [8.45, -5.3], [0, -1], [[4.6, -4.9], [10.1, -4.9], [10.1, -0.45], [4.6, -0.45]], [7.3, -2.7]),
    // the largest space on the corner, with windows to both streets
    deluxe: room('Deluxe', 'Deluxe room', 50, 'Corner of the two streets', leg('At the top, go straight on. Your room is at the end of the hall.', [11.2, -9.2], [9.6, -7.9], [8.9, -7.7]),
        [7.2, -7.7], [1, 0], [[0.45, -0.45], [4.2, -0.45], [4.2, -5.3], [6.8, -5.3], [6.8, -10.1], [x(-10.1), -10.1]], [2.6, -7.2]),
    // three windows in a row, one opposite beside the bed, and a sloping ceiling: the wing on Carrer des Sol
    suite: room('Suite', 'Suite', 55, 'Wing on Carrer des Sol', leg('At the top, go straight on and turn right through the opening into the gallery, then left. Your room is at the end.', ...GALLERY, [6.45, -12.0]),
        [4.7, -12.0], [1, 0], [[x(-10.5), -10.5], [4.0, -10.5], [4.0, -26.6], [x(-26.6), -26.6]], [1.7, -20.3]),
};
