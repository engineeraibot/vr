# Hotel Can Rey and the streets next to it (demo)

A small, separate piece of the model of Petra in `../vrpetra`, made like `../vrbytra`: the hotel Can Rey on the corner of Carrer Major and
Carrer des Sol, and the houses round it. One can walk into the entrance hall, the lobby, the stairs, the dining room, the old kitchen, the
courtyard with its arches, the pool and the yoga room. The guest rooms are left out on purpose: their doors stay closed.
A guest can choose a room and watch the way from the street to its door.

**This is a demo and not the official page of the hotel.** The first page says so, search engines are asked to stay away (`noindex`) and
the word DEMO lies over the whole picture (`#watermark` in `index.html` and `style.css`).

## Run

```
python serve.py          (in the repository's main folder, then open /vrcanrey/)
```

W A S D to walk, mouse to look, Shift to run, F to fly, 1 to 9 for a place, R for a room, M for the map and the floor plans, T for the light. On a phone
there are two sticks. This scene is for computers and phones only, not for VR.

## My room

A guest chooses one of the four kinds of rooms of the hotel's website, and a film inside the model shows the way to a door. An address that ends in
`#room=standard`, `superior`, `deluxe` or `suite` starts with that way, for a link or a code to scan. The website gives neither a plan nor the
number of rooms, so **there is one example for each kind, and its door is an estimate**; the page says so too:

- Suite, in the wing on Carrer des Sol: the photos show three windows in a row, one opposite beside the bed and a sloping ceiling, and its 55 m² fit. Quite likely.
- Standard, beside the stairs: a photo looks through the open door at a handrail like that of the stairs. Fairly likely.
- Superior, above the main door: a photo shows a balcony and the first floor of a house opposite. There are two such balconies in Carrer Major.
- Deluxe, on the corner: the only other space of about 50 m² with several large windows. A guess.

To put in the real rooms, change the list in `src/rooms.js`. The film is in `src/guide.js`.

## What is measured and what is not

- Outlines, heights and roofs of the buildings, streets and terrain: from official maps and the laser survey, as in `vrpetra`.
- Which building it is: found by comparing the photos with the maps (corner, arch in Carrer des Sol, courtyard, tall wall beside the pool).
- Fronts, courtyard, pool, rooms and furniture: after the photos on the hotel's website, **estimated, not surveyed.** Widths and heights are
  fitted between the outer walls. No plan of the hotel was available.
- Guessed, because no photo shows it: how some rooms connect, above all the way from the arches to the dining room and from the pantry to the
  pool; that the yoga room lies in the wing behind the courtyard; the first floor beyond the last step (a hall with closed doors, and a gallery behind the five windows above the arches); the
  door at the top of the stairs in the courtyard; the room on Carrer des Sol in part.
- Left out: the gym, which may be in another building, and a lift, which no photo shows.
- Paintings are free inventions in the colours of the real ones. No photo of the hotel is part of this folder.

## Files

- `src/hotel.js` outside of the hotel, courtyard and pool; `src/outdoors.js` the furniture and plants there.
- `src/inside.js` the rooms, where the feet stand and what stops them. `src/stairs.js` parts of stairs, `src/furniture.js` the things in the
  rooms, `src/finishes.js` the surfaces. `src/frame.js` the axes, the levels and the plan of the rooms.
- `src/setting.js` trees, street furniture, the plain blocks of the village and the horizon. `src/places.js` the places to jump to.
- `src/rooms.js` the guest rooms and the ways to them, `src/guide.js` the film of the way.
- `src/ui.js`, `src/plan.js` the controls and the map; `src/words.js` the texts in German, Spanish and Catalan. The page loads
  `../vrpetra/style.css` too, so both look the same; `style.css` holds only what is special here.
- Everything else is loaded from `../vrpetra/src`, so that folder has to stay beside this one.
- `data/canrey.json` the streets and houses near by; `data/village.json` and `data/village.jpg` the rest of the village.
- `tools/crop.py` cuts all of them out of the data of `vrpetra`. `tools/stamp.py` writes the marks into `index.html`: run it after every
  change; `--check` tells whether that was forgotten.

## Brand

`brand/logo-white.svg` is the logo from canreypetra.com in white, and `brand/icon.png` the icon of that page. Both belong to the hotel, are used
here for a demo only, **without its permission so far**, and are not free to reuse. The font of the headings is Cormorant Garamond (SIL Open Font License).

## Sources

PNOA, laser survey and terrain CC BY 4.0 scne.es; OpenStreetMap and Overture Maps (ODbL); Catastro; Govern de les Illes Balears. The photos of
the website were used only to look and measure.
