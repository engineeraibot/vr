# Hotel Bytra, the church and the houses next to it (VR)

A small, separate piece of the model of Petra in `../vrpetra`: the hotel, the parish church and the houses round them. What is
new here is that one can walk into the hotel. The common rooms are modelled: entrance hall, lobby, marble stairs, lift, first floor, the
corridor in the wing, the stairs to the attic, the lounge beside the pool and the small lobby of rooms 103 and 104. The courtyard and the
terrace with the pool follow the same films. The guest rooms are left out on purpose: their doors stay closed.

## Run

```
python serve.py          (in the repository's main folder, then open /vrbytra/)
```

W A S D to walk, mouse to look, Shift to run, F to fly, M for the places, T for the light. On a phone there are two sticks, and VR for
a viewer or a headset. The lift works: stand in it for a moment.

## What is measured and what is not

- Outlines, heights and roofs of the buildings, streets and terrain: from official maps and the laser survey, as in `vrpetra`.
- Front, courtyard walls and openings of the hotel: after photos and films, on the surveyed outline.
- Inside: **estimated from films, not surveyed.** Order of the rooms, doors, materials and furniture follow the films; widths and heights
  are fitted between the outer walls and may be off by some tens of centimetres. The steps of the attic stairs are steeper than the real
  ones, because the space that the estimate leaves for them is short.
- Guessed: the lift cabin inside, the private door on the first floor, what stands in corners that no film shows, and the dining room behind the arches of
  the courtyard, which is only seen through dark glass.
- Paintings are free inventions in the colours of the real ones. No photo or film frame is part of this folder.

## Files

- `src/hotel.js` outside of the hotel, courtyard and pool. Started as a copy of `vrpetra/src/hotel.js`; changes there do not arrive here.
- `src/lobby.js`, `src/upstairs.js`, `src/stairs.js` the rooms; `src/furniture.js` the things in them; `src/finishes.js` the surfaces.
- `src/inside.js` where the feet stand and what stops them, storey by storey. `src/frame.js` the axes and the levels.
- `src/setting.js` trees, churchyard wall and the land beyond the edge. `src/places.js` the places to jump to.
- Everything else is loaded from `../vrpetra/src`, so that folder has to stay beside this one.
- `tools/crop.py` cuts the piece out of the data of `vrpetra`. `tools/stamp.py` writes the marks into `index.html`: run it after every
  change; `--check` tells whether that was forgotten.

## Sources

PNOA, laser survey and terrain CC BY 4.0 scne.es; OpenStreetMap and Overture Maps (ODbL); Catastro; Govern de les Illes Balears. The films were used
only to look and measure.
