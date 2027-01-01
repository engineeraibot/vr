# Petra, Mallorca (VR)

A walkable model of Petra in Three.js, for the computer and for VR. Nearly every building stands on its surveyed
outline at its measured height, with the roof colour seen in the 2024 aerial photo. Streets, pavements, slopes,
garden walls, trees, palms, pools, lamp posts and fields come from the same official maps.

Doors and windows are cut into the walls, with frames, sills and solid shutters. Roofs have tiled eaves and ridges, and
pavements stand above the street behind a kerb.

Fronts are modelled from photographs: which doors, windows, balconies and garages stand on each floor, and the wall
and shutter colours, measured in the photo of each house. The width, height and place of about 3,800 doors and windows are measured in the
photos too; the others have the usual size of their kind. Older houses are more worn, with damp at the foot of the wall. Most come from the
photo the Catastro publishes of each property, some from the videos of Televisió de Petra, and some from aerial photos that
show walls from the side. About 84% of the length of the street fronts follows such a photo or video. The rest copies a similar house nearby, because there is no photo, the photo
shows another side, or it does not fit the house. That neighbour has a similar wall height, width and age. The church,
the convent and the monument were modelled one by one.

The hermitage of Bonany stands at its real place and height on its hill, almost 3 km south-west. The button **Go to Bonany**, under the name of the street, goes there and
back, and so do the signposts (in VR, look at the green line beside one), the map of both places and the fourth tour; the road in between is not modelled.

## Run

Online: <https://engineeraibot.github.io/vr/vrpetra/>. GitHub Pages publishes the main branch, a minute or two after every
merge. After the first visit it also opens without signal. To work on it, run it on the computer:

```
python serve.py          (in the repository's main folder)
ngrok http 8000          (only needed for the phone or headset)
```

- Computer: open `http://localhost:8000/vrpetra/` and press **Walk on screen**.
- Phone or headset: open the ngrok https address, go to `/vrpetra/` and press **Enter VR**.

## Controls

| Computer | |
|---|---|
| W A S D + mouse | walk and look |
| Shift | run |
| 1 to 7 | jump to a place |
| M | map, click it to go there |
| F | fly (Space up, C down, wheel changes speed) |
| T | morning, midday, late afternoon |
| N | guide me: the way to a place, street by street |
| V | guided tours with the mayor; Enter goes on to the next stop |
| P | in the theatre: the next film on the screen |
| E | edit houses |
| G | which fronts are real and which are guessed |

The address bar keeps your position, so reloading after a change brings you back to the same spot.

On the screen the picture comes first and the controls stay at its edges: where you are at the top left, the map and how you look at
it (**Where I am**, **Light**, **Fly**) at the top right, and what there is to discover (**Map**, **Guided tours**, **Traditions**,
**More**, and **Guide me** beside the map) at the bottom. On a computer a click on the picture lets the mouse steer the view, and the buttons then show their
keys; Esc brings the mouse back. Without that, drag to look around.

Phone on screen: the left joystick walks and the right one turns the view. Slide your thumb past the edge of the left
one to run. Dragging on the picture also turns the view.

**Guide me** leads to the squares, the church, the theatre and every bar, hotel or shop of the map. In the real Petra, allow the position: the view
follows the phone along the street, turns with its compass, green arrows show the way and the panel says where to turn. Whoever takes another street
gets a new way from there. Away from Petra, or without a position, **Watch the walk** plays the same way as a film. The position stays on the phone.

To correct the village while you walk through the real one with the phone. All but **Where I am**, the arrow beside the small map, are under **More**:

- **Real or guessed** colours the fronts, also on the map: green follows a photo, orange is guessed, blue is one you reported
- **Where I am** moves you to the position of the phone and follows it until you use the left joystick. A phone is easily
  5 to 10 m off, so check the house. A blue dot on the map shows the position
- **Fix a house** takes the house in the middle of the screen, or the one you tap, with photos and a note
- **Send** packs them into `petra-fixes-<date>.zip`: `fixes.json`, with the id of each house, and the photos

The photos stay in the browser of the phone until they are sent and deleted there. They never go into the repository.

Phone headset: look around with your head, walk in place to move (jog to run) or hold the button. Press the
button twice quickly to jump to the next place. If the two images don't line up, change **Lenses** on the first screen.

VR controllers: left stick moves, right stick turns, A or X jumps to the next place.

## Working on it

**Change the interface.** `index.html` has the parts of the page and the icons, `style.css` how they look, with the colours and
sizes as variables at the top. `src/ui.js` runs the dock, what opens from it and the time of day, `src/mapview.js` the large map,
and `src/journey.js` moves the camera from one place to another. Texts are in `src/words.js`. The font is Instrument Sans (`data/font`,
SIL Open Font License) and the icons come from Lucide (ISC). `tools/plan.py` draws `data/plan.svg`, the plan on the first screen.
Phones get plain surfaces and a short fade instead of the flight over the roofs, to save memory and battery.

**Before publishing**, run `python tools/stamp.py`. It marks each script and data file in `index.html` with a version, so that a browser with
the old files does not mix them with the new ones; a mixed page cannot start.

**Correct a house.** Press E, click the house, and set its floors, wall, shutters, door and roof. Changes stay in
your browser. **Download changes** saves `overrides.json`; put it in `vrpetra/data/` to make them part of the project.

**Check the doubtful photos.** Some photos of the Catastro show another house. A photo is left out when its floors
do not fit the measured height, its doors and windows do not fit the length of the wall, or its shutters have another
colour than on Mapillary. In the editor, **Next doubtful house** walks you from one to the next. The panel also says where
the look of any house comes from. The list is in `tools/doubtful.json`.

**Correct a front.** `tools/readings.txt` has one line per property: cadastral reference, wall, shutters, base of the
wall, and the floors from the ground up, each from left to right. `/` separates floors and `|` the two sides of a corner:

- Openings: `W` window with shutters, `w` glazed window, `n` small opening, `D` wooden door, `R` shuttered door,
  `P` arched door, `A` arched garage, `a` iron gate, `G` painted garage, `M` metal garage, `S` shop, `B` balcony,
  `L` doors on a long balcony, `O` open porch, `.` plain wall
- Walls: `s` sandstone, `r` rubble, `c` cream, `w` white, `y` yellow, `o` ochre, `t` tan, `p` pink, `g` grey cement
- Shutters: `g` green, `b` brown, `u` blue, `d` black, `w` white, `y` natural wood, `l` turquoise, `r` red, `e` grey
- Base: `-` none, `a` or `g` grey, `d` dark, `s` or `S` stone, `r` or `R` rubble, `t` tan, `c` cream, `w` white,
  `y` yellow, `p` pink

The doors themselves are in `tools/doors.txt`: for each door letter of the ground floor, from left to right, its style,
colour and size, such as `kb+` for a wide door of brown boards. The letters are explained at the top of that file.
The pictures are drawn in `doors()` of `src/textures.js`, and the sizes are in `src/openings.js`.

The windows are in `tools/windows.txt`: one mark for each `W`, `w` and `n`, with its size and state, such as `3o` for a tall
window with open shutters, and whether the openings of the house have a frame. When the letters of a front change, its line
there has to change too, or its windows go back to the usual size. Sizes are in `PANE` of `src/openings.js`.

Balconies, terraces and porches are in `tools/balconies.txt`: one word for each `B`, each row of `L` and each row of `O`,
such as `sr` for a terrace set into the house with stone balusters.

The place of each opening along the front, the height of the band at the foot of the wall and the edge of the roof are in
`tools/places.txt`, measured on the photo and corrected for its perspective. A front without a line there gets its openings
evenly spread. Where a front goes on along a lower wall, the openings go to the high part that is in the photo.

`tools/sizes.json` has the exact place, width, height and foot of the openings with clear edges. `tools/measure.py` makes it from the
photos: it turns each one into a straight view of the wall and looks for the edges near the place that was noted. Run it, and
then `tools/facades.py`, after changing the notes of a house. The photos are not in the project.

`tools/checked.txt` holds the fronts that were compared with their photo opening by opening, on the photo straightened with the
position of its camera: the place and size of each door and window in metres, `@` with a direction for a photo that shows another
wall of a corner house than the longest one, and `?` for a photo that does not show the front well enough, which is then guessed.
Its lines replace what the other files say about that front.

Then run `python tools/facades.py`, which writes `data/facades.json`.

`tools/videos.txt` holds the fronts read from videos, in the same letters, with the direction each front faces after the
reference (`n`, `ne`, `e` and so on). They go before the photo of the Catastro. A line with only a reference and `ok`
keeps a photo of the Catastro that a video confirms, although it does not fit the measured height or the colours.

`tools/edges.txt` holds the houses on the southern and eastern edge of the town, read from the photos of the Catastro, in the
same way, with their doors and balconies on the same line. `tools/sheds.json` lists workshops and farm buildings of one floor, which
do not get the front of a house. The parts from number 911000 in `tools/lidar.json` are buildings of the current map of the Catastro
that the older map lacked; only those with a roof in the laser survey of 2024 were added.

The map of 2004 draws neighbouring houses of the same height as one. `tools/build_data.py` cuts such a wall where one property
ends and the next begins, so that each house gets its own front. A single house that stands on two plots is listed under
`one_house` in `tools/streets.json`, as a point on its front, and stays whole.

`tools/cables.txt` has the electricity cables and rain pipes of each front, found in its straightened photo. Fronts without a
photo get the usual ones.

`tools/railway.json` holds the centre line of the railway and its height, measured on the aerial photo and the laser survey of 2024.
`src/casino.js` adds the round corner of Es Casino. `src/railway.js` builds the tracks, wires, level crossing and station from it. `src/mills.js` draws the round towers of the windmills.

`tools/frames.txt` lists the houses whose doors and windows are framed with dark stones, and the colour of those stones.

`tools/walls.txt` has the material and colour of walls whose colour was a guess, read in the photo of another house that shows them.

`tools/neighbours.txt` holds fronts without a photo of their own, read at the edge of the photo of another house. The camera of
each photo was worked out from its house, which tells what other walls it shows and where. The places are in metres. The
letters are explained at the top of the file. Its second part was read from the IDEIB aerial photo of 2023, 15 cm per pixel. High
things lean to the south and east in that photo, by 0.2 to 0.5 m per metre of height, so walls that face north or west show. It
gives the doors and windows, but the colours of those walls are still guessed. The third part comes from the photo of the
town of October 2004, 6.6 cm per pixel, and the fourth from three original photos of the PNOA flight of March 2019, 18 cm per
pixel. Those three were straightened wall by wall with the position of the camera, and corrected some walls of 2004.
The fifth part comes from photos of the Catastro of plots without a home and of the sides of corner houses, straightened with the
lines of the wall. There the style can be followed by a colon and the colour of that wall, as `sg-:d5b084`. `src/plans.js` gives
each wall of a corner house its own material, colour and shutters when its front says so.
The last part comes from five photos of that flight, two of them new: 64 walls that had been guessed until then. A wall that is still
guessed keeps its guess when `facades.py` runs again, so only what was learned changes.

Some houses are missing from the plots of the map. `tools/numbers.json` gives the reference of 80 of them, worked out
from the numbers of the houses on both sides (between 07 and 09 stands 08). If one of them looks wrong, delete its line.
`tools/plots.json` holds the outline and reference of 98 more plots, traced from the town plan and numbered in the same way.

`tools/colours.json` holds the colour of the wall and the shutters of each property, measured in its photo by
`tools/colours.py`. Photos differ in light, so each colour is drawn towards what is usual for that kind of wall.

`tools/streets.json` holds what was read by hand off the 2024 aerial photo for the streets: car parks, street trees, hedges,
and green or dark spots that are not trees (the football pitch, parked cars). It also lists the lamps and poles that the photos of the
fronts show differently from the 2004 survey. Parking bays and widenings are found
automatically: ground that the survey leaves outside every block and that the photo shows as grey as a street.

`tools/added.json` holds the houses built since the 2004 survey, traced from the 2024 aerial photo. `tools/lidar.json`,
`lidar.png`, `lidar-trees.png` and `lidar-low.png` (which garden walls stand, and how high) hold what the 2024 LiDAR flight measured: the ridge, slopes and height of every roof, parts
built or demolished since 2004, the ground every 5 m and the height of the trees. `tools/lidar.py` makes them and says which
four files to download first; it is only needed again for a newer flight. After changing it, run `build_data.py` and `facades.py`.

`tools/enclose.py` closes the yards and gardens. The walls and fences come from the survey of 2018 and are joined to the houses beside
them; the edge of each yard comes from the survey of 2004, because the map only knows the middle line of a street. The laser of 2024
tells which walls stand and how high. Where a wall along a street has an opening there is a gate: its place is known, its look is a guess
(`src/enclosures.js`). A long side without any wall in the surveys stays open.

**Shops and bars.** `data/fronts.json` lists the awnings and signs: which house, which side of it (N, E, S, W),
the text and the colours. The photographs are from November 2018, so some businesses may have changed.
`data/overrides.json` also takes a few things the editor does not show: `base` (colour of the painted band at the
foot of the wall), `face` (side with the main door), `balcony` and `attic` (true or false).

**Rebuild the map data.** Only needed after changing `tools/`:

```
pip install pyarrow requests numpy scipy pillow shapely pyproj
cd vrpetra/tools
python fetch_data.py       (streets and names, to tools/cache)
python fetch_official.py   (building heights, aerial photo, terrain, walls, trees, building years)
python build_data.py       (writes petra.json, ground.webp, kerb.webp and aerial.jpg in data/)
python facades.py          (writes facades.json from readings.txt and videos.txt)
python routes.py           (writes routes.json and leaves the streets of the map in tools/cache)
python setts.py            (adds the streets paved with setts to petra.json)
python railbed.py          (adds the measured ground of the old railway bed and its ramps to petra.json)
python corrections.py      (last: takes away or adds what a check against the aerial photo and the laser survey showed, see corrections.json)
```

**Code**

- The model covers the land from 420 m west to 700 m east and from 900 m south to 640 m north of the monument in the main square (`LIMITS` in
  `tools/build_data.py`): the whole town with the streets beyond the medical centre, and all of Na Capitana. Everything further out comes from `around.json`
- `tools/around.py` the land outside the village: run it after `build_data.py`; it writes `around.json`, `around.jpg` and `hills.jpg`
- `tools/aerial.py` colours of roofs, yards and streets, without the shadows, trees and cars of the photo
- `src/world.js` map data, terrain height, collisions, street names, places to jump to
- `src/files.js` addresses of the data files with the mark of their content; `tools/stamp.py` writes the marks, and the list of files to ask for at once, into `index.html`; `sw.js` uses a kept copy only when it fits its mark
- `src/canvas.js` keeps a compressed copy of every drawn picture and paints it back when a phone has taken its graphics memory away
- `src/houses.js` houses from their measured parts: walls, roofs, doors, windows, cables
- `src/touches.js` pedestrian crossings, stop lines and the planting of the islands in the roads
- `src/cables.js` the electricity cables along the fronts, running on from house to house
- `src/plans.js` fronts read from photos: what stands where on each wall
- `src/openings.js` walls cut around doors and windows, shutters, balconies
- `src/church.js` Sant Pere church, measured from photos of its front, south side and tower and from the laser survey
- `src/convent.js` convent church of Sant Bernadí, with its front, bell tower and wings after photos and the laser survey
- `src/offices.js` ses Escoles Velles, the municipal offices: arcades, courtyard and well
- `src/townhall.js` Casa de la Vila, the old town hall: pink front, stone doorway, balconies and clock tower
- `src/barstop.js` Bar Stop on the corner of Carrer del Pare Antoni Perelló: corner door on its steps, awnings, window grilles, the upper floor that steps out over the streets, terrace on the roof, and the pedestrian crossing; measured in the laser survey and the photo of the Catastro, the back only roughly; no rooms inside
- `src/shops.js`, `data/shops.json` hotels, bars, banks, shops and services on the map: by kind, with zoom, a card for each and a way to go there; from the council's directory, the mallorca.com directory, Overture Maps and OpenStreetMap, checked against the street of each address on 26 December 2026; `about` marks the ones where only the street is certain
- `src/festivals.js`, `data/festivals.json` festivals and traditions through the year, in the four languages of the tours: the next one first, each day worked out from its custom, with a way to where it happens; from the list of the town council (ajpetra.net), checked against news of 2024 to 2026 (Última Hora, Tot Pla, Fundación Casa Serra) and the timetables of the bishopric
- `src/dimoni.js`, `data/dimoni.json` the Dimoni of Petra, the devil of its festivals, in front of the old town hall where his runs begin: costume and horned mask modelled by hand after press photos (not part of this repository); he stands still until a visitor comes close, then wakes up, jumps at them, hops around them, kneels to beat his stick on the ground, strikes at the shins without touching and goes back to his place, all in silence and after the films of Televisió de Petra; and his story is a tab beside the festivals, in four languages, with the pages it comes from in `source`
- `src/life.js`, `data/life.json`, `data/life/` traditional Mallorcan life beside the festivals: farming, crafts, clothing, food and the everyday, in four languages. Facts from ajpetra.net, visitpetramallorca.com, illesbalears.travel, Ara Balears, mallorcaweb.com, Wikipedia and a study of the work songs. The photos are from Wikimedia Commons, cropped and with faces in the background blurred, under the licence named beside each of them; the two patterns are drawn and the mill and the house are views of this model
- `src/hotel.js` Hotel Bytra opposite the church: front with three stone balconies, attic, terraces on the roof, the gate in the side street, courtyard and pool, after photos that the hotel provided for this model (they are not part of this repository); its rooms are not modelled
- `src/landmarks.js` the front of the theatre and the old station with its outhouse
- `src/serra.js` the garden wall of the Juníper Serra museum, the doorway of his birthplace and the monument in Placeta des Convent
- `src/serra_inside.js` the rooms of the birthplace and of the museum, after descriptions and photos; the sizes of the rooms are estimated
- `src/theatre_inside.js` the foyer and the hall of the theatre, after a film of its opening night by Televisió de Petra; the slope and the rows of the seats are estimated
- `src/bonany.js` the hermitage of Bonany: church, forecourt with the well, avenue, gate and the stone cross; `src/bonany_inside.js` the inside of the church. Shapes after published photos; the backs of the houses are estimated, and so are the heights inside
- `src/site.js` the ground of that hill, from `data/bonany.json`, which `tools/bonany.py` makes from the terrain model, the aerial photo and the 1:5000 base map
- `src/finish.js` bands of stone, cement and other colours on the walls, and garden walls that are not of dry stone, from photos taken in the street
- `src/corners.js` houses that need more than doors and windows: the porch and gallery of Ca na Mulineta, the top floor of the yellow house opposite Es Casino
- `src/loggia.js` the modern house in Carrer d'en Font: wooden garage, double door, open loggia with a glass railing, roof on pairs of columns
- `src/monterrey.js` Carrer de Monterrey from the theatre southwards (east side) and Camí de Son Fogó past the school (north side) after a video of January 2027: openings, balconies, eaves, garden fences, hedges, the tall pine
- `src/solfont.js` the stone house on the corner of Carrer des Sol and Carrer d'en Font with its traffic mirror, the blue shutters next to it, and further along the narrow stone house and the grey house with the arch, after photos of January 2027
- `src/fora.js` corners in and around Carrer Forà after photos of December 2026: openings, slabs at the foot, a yard wall, a garden wall of big blocks with its gate, an unfinished brick wall and a terrace
- `src/bellavista.js` the start of Carrer de Bellavista after a video of December 2026: the health centre, the bar with its arcade and awning, their garden with railings and slide, the hall and its fenced yard, the walls at Plaça de sa Creu and at Carrer de na Pelada
- `src/escine.js` the supermarket on the corner of Carrer de Ciutat: narrow front with an iron balcony and a panel in the old doorway, the open door round the corner under its sign
- `src/pots.js` plants in pots along Carrer des Sol and Carrer del Sol
- `src/sports.js` the sports ground Na Capitana: pitches, tennis and padel courts, pool, mini field, hall, changing rooms, playground and bar, from the survey and the aerial photos; the playground and the front of the bar follow photos, the other doors, windows and the cladding are a guess; the walls of the padel hall as seen in a news film of IB3 of March 2024
- `src/station_square.js` the square of the old station with its sculpture, the bank of blocks and the beds, the exercise park, the bed of the old railway to the end of the village with its retaining walls and the four ramps up to the street (heights from the PNOA-LiDAR survey of 2024), and the setts of the paved streets
- `src/villa.js` the house with the tower opposite the theatre
- `src/about.js`, `data/about.json` the page about Petra itself, the first tab of the traditions, in four languages, with the source of every section
- `src/routes.js`, `data/routes.json` walks and rides from Petra on the aerial photo, with a GPX file for each; `tools/routes.py` finds the lines on the paths of OpenStreetMap
- `src/finder.js` **Guide me**: the list of places, the walk that follows the position of the phone or plays as a film, arrows, panel and line on the map. Sights are in `SIGHTS` there, all others come from `data/shops.json`
- `src/way.js` the shortest way along the streets of OpenStreetMap, its turns, and where a position belongs on it; no drawing, so it also runs in Node. The ways were tried with simulated positions, not yet in the streets
- `src/crossing.js` the way between Petra and Bonany: button, signposts, the map of both, and Petra as simple blocks for the view from the hill
- `src/lang.js`, `src/words.js` the language of the page (English, German, Spanish, Catalan), chosen on the first screen and shared with the tours and the traditions; the English text is the key, `data-t` marks the elements of `index.html` that follow it
- `src/tours.js` five guided tours in English, German, Spanish and Catalan, with `src/mayor.js` (an invented mayor who sits in the main square) and `src/speaker.js` (voice and subtitles). Places, texts and the pages each fact comes from are in `data/tours.json`; `tools/voices.py` records `data/voice` again after a text has changed
- `src/screen.js` the screen on the stage: Petra from the air in 1956 and 2024, and old films in the player of YouTube. In VR there are only the photos, because a film from YouTube cannot be drawn inside the model
- `src/schoolyard.js` walls, fences and gates around the two school buildings: lines and heights from the laser survey
- `src/shapes.js` walls with openings and roofs for these buildings
- `src/fronts.js` awnings and signs
- `src/props.js` monument, trees, pools, cafés, garden walls, name plates, lamps
- `src/ground.js` terrain, street surfaces, raised pavements, sky and light, map drawing
- `src/light.js` sharp shadows around the viewer, and less light of the sky in narrow streets
- `src/textures.js` every texture, painted in code
- `src/editor.js` house editor
- `src/survey.js` real or guessed, GPS position, photos of houses to correct; `src/zip.js` packs them
- `sw.js` keeps a copy of the page on the phone, for streets without signal
- `src/main.js` movement, VR, screen; opens with the streets within 100 m and builds all the rest straight after it, the nearest first, in `prepare()`
- `src/cardboard.js`, `src/motion.js` phone headset view and step detection, from `vrsupermariobros`

## Copyright

© 2027 Joan Llodrà Riera. All rights reserved, under the terms of [LICENSE](LICENSE), which covers only this folder. It does not cover
the maps, photos, films, fonts, icons and libraries from other sources, which keep their owners and licences as listed here. The data
derived from OpenStreetMap stays under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).

## Sources

- Building parts, heights, floors, pavements, lamps and palms: 1:1000 city map, © Govern de les Illes Balears
  (ICGIB, www.icgib.org), 2004. Garden walls: BTIB 2021. Building years: its copy of the Catastro
- Ground, roofs and tree heights: PNOA-LiDAR 2024, CC BY 4.0 scne.es.
- Land around the village: terrain models of 5, 25 and 200 m and aerial photo PNOA 2024, CC BY 4.0 scne.es; field walls and farms from
  the base map 1:5000 of 2018, IDEIB. Trees there are read from the photo; their heights are estimated from the size of the crown.
- Walls seen from the air: orthophoto 2023 of the Balearic Islands, and orthophoto of the
  towns 2004, ICGIB / IDEIB (www.icgib.org), and photos of the 2019 flight, PNOA CC BY 4.0 scne.es. No part of them is in the project.
- Aerial photo (colours of roofs, yards and streets, trees, fields; `data/aerial.jpg` is made from it): PNOA 2024,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) scne.es
- Terrain: MDT05, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) scne.es
- Outlines of missing plots: plan PI-04 of the draft special plan for the historic centre, Ajuntament de Petra, 2024
- Streets, names and the remaining buildings: © OpenStreetMap contributors (ODbL), through Overture Maps Foundation,
  with some buildings from © Instituto Geográfico Nacional de España and Microsoft
- Guided tours: Ajuntament de Petra (ajpetra.net), visitpetramallorca.com, Maiorica Sacra, Fundació Casa Serra, Wikipedia and others,
  listed for each stop in `data/tours.json`. Recorded voices: Ona of FestCat (Universitat Politècnica de Catalunya, LGPL 2.1) and SVOX Pico (Apache 2.0)
- Hermitage of Bonany: ground from the terrain model of 5 m, trees and colours from the aerial photo PNOA 2024, CC BY 4.0 scne.es; outlines from the base map 1:5000,
  IDEIB. Shapes after photos on Wikimedia Commons, viagallica.com, visitpetramallorca.com and other pages; none are included
- Screen of the theatre: aerial photos of 1956 and 2024 in `data/screen`, PNOA, CC BY 4.0 scne.es. The films (NO-DO, Filmoteca Española, and others)
  are not part of the project; they play from the YouTube channel of Televisió de Petra
- Photographs were used only as a visual reference; none are included. House fronts: facade photos of the Dirección
  General del Catastro (Sede Electrónica del Catastro). Some fronts and the colours: videos of Televisió de Petra
  (TVPetra), with permission. Square and squares: Mapillary, photos by elgaard, 30 November 2018 ([CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/)). Town hall, theatre, station, fountain, back of the offices, Juníper Serra museum, birthplace and monument by the convent: after photos published by the town council, visitpetramallorca.com, idealpropertymallorca.com, Última Hora and Wikimedia Commons, looked at but not included. Convent, church, arches, offices and monument: photos sent for the project. Church and monument:
  Wikimedia Commons
