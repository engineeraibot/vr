# Hotel Bytra, the church and the houses next to it

A small, separate piece of the model of Petra in `../vrpetra`: the hotel, the parish church and the houses round them. What is
new here is that one can walk into the hotel. The common rooms are modelled: entrance hall, lobby, marble stairs, lift, first floor, the
corridor in the wing, the stairs to the attic, the lounge beside the pool and the small lobby of rooms 103 and 104. The courtyard and the
terrace with the pool follow the same films. The guest rooms are left out on purpose: their doors stay closed.

## Run

```
python serve.py          (in the repository's main folder, then open /vrbytra/)
```

W A S D to walk, mouse to look, Shift to run, F to fly, R for a room, M for the map and the floor plans, T for the light. On a phone there
are two sticks. This scene is for computers and phones only, not for VR. The lift works: stand in it for a moment.

## My room

A guest types the number of a room and a film inside the model shows the way from the street to its closed door. Guests of the
upper floors choose between the elevator and the stairs; the elevator ends on the first floor, so 301 and 302 always end with stairs. An
address that ends in `#room=204` starts with that room, for a link or a code to scan. The ways are in `src/rooms.js`, the film is in `src/guide.js`.

## What is measured and what is not

- Outlines, heights and roofs of the buildings, streets and terrain: from official maps and the laser survey, as in `vrpetra`.
- Front, courtyard walls and openings of the hotel: after photos and films, on the surveyed outline.
- Inside: **estimated from films, not surveyed.** Order of the rooms, doors, materials and furniture follow the films; widths and heights
  are fitted between the outer walls and may be off by some tens of centimetres. The steps of the attic stairs are steeper than the real
  ones, because the space that the estimate leaves for them is short.
- Numbers of the rooms (101 to 105, 201 to 205, 301, 302): read from the metal signs in the films. The first door of the wing on the upper floor and
  the two marked private have no number there, so they have none here.
- Outside, the hotel's surroundings are the same as in `vrpetra`, 173 houses with their streets, trees and street furniture. The rest of the village is
  plain blocks with the surveyed outline and height, under the aerial photo; fields and mountains come from `../vrpetra/data`.
- Guessed: the lift cabin inside, the private door on the first floor, what stands in corners that no film shows, and the dining room behind the arches of
  the courtyard, which is only seen through dark glass.
- Paintings are free inventions in the colours of the real ones. No photo or film frame is part of this folder.

## Files

- `src/hotel.js` outside of the hotel, courtyard and pool. Started as a copy of `vrpetra/src/hotel.js`; changes there do not arrive here.
- `src/lobby.js`, `src/upstairs.js`, `src/stairs.js` the rooms; `src/furniture.js` the things in them; `src/finishes.js` the surfaces.
- `src/inside.js` where the feet stand and what stops them, storey by storey. `src/frame.js` the axes and the levels.
- `src/setting.js` trees, street furniture and churchyard wall, cut from what `vrpetra` builds, the plain blocks of the village and the horizon. `src/places.js` the places to jump to.
- Everything else is loaded from `../vrpetra/src`, so that folder has to stay beside this one.
- `data/bytra.json` the streets and houses near by; `data/village.json` and `data/village.jpg` the rest of the village.
- `src/ui.js`, `src/plan.js` the controls and the map. The page loads `../vrpetra/style.css` too, so both look the same; `style.css` holds only what is special here.
- `tools/crop.py` cuts all of them out of the data of `vrpetra`. `tools/stamp.py` writes the marks into `index.html`: run it after every
  change; `--check` tells whether that was forgotten.

## Brand

`brand/logo-white.svg` is the logo of the hotel from bytrahotel.com, with its letters in white for the dark first page. It is used with the owner's
permission, as told by Joan, and is not free to reuse. The font of the headings is Cormorant Garamond (SIL Open Font License).

## Sources

PNOA, laser survey and terrain CC BY 4.0 scne.es; OpenStreetMap and Overture Maps (ODbL); Catastro; Govern de les Illes Balears. The films were used
only to look and measure.
