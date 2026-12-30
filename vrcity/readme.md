# From Petra to any town: what was done, how, and what to do next

This file is for an agent (or a person) who has seen none of the earlier work. It explains how the walkable 3D model of Petra,
Mallorca, in [`../vrpetra`](../vrpetra) was made, what was learned, and how the same method could make other towns in Spain and the land
around them. State of 30 December 2026, after pull request 117. There is no code in `vrcity` yet.

`../vrpetra/readme.md` is the reference for Petra itself: every data file, every notation and every script. Read this file first,
then that one when you change something.

**Contents:** [In short](#in-short) · [What exists](#what-exists) · [How it was built](#how-it-was-built) ·
[From data to village](#from-data-to-village) · [Data model](#data-model) · [The program](#the-program) ·
[Automatic or by hand](#automatic-or-by-hand) · [Lessons](#lessons) · [Rules](#rules-that-must-be-kept) ·
[Another town](#another-town) · [Countryside and coast](#countryside-and-coast) · [Working and publishing](#working-and-publishing) ·
[Open points](#open-points)

## In short

- Petra is a web page in plain JavaScript with three.js 0.160. No framework, no build step, no server: static files on GitHub Pages.
  It runs on a computer, a phone, a phone headset and a VR headset. Live: <https://engineeraibot.github.io/vr/vrpetra/>
- Python scripts turn official maps, a laser survey and an aerial photo into a few data files. The browser builds all the
  3D shapes from those files each time the page opens. There are no 3D model files, and every wall, roof and door texture is painted in code.
- Shapes, heights, roofs, ground, streets and trees come from data and scripts. **House fronts and special buildings do not**: they
  were read from photos one by one, or written by hand. That is most of the work, and the reason it looks like Petra.
- A script can give any Spanish town the first half. The second half would be a believable guess, unless there are photos and
  something that reads them.

## What exists

| | |
|---|---|
| Area | 1,120 × 1,540 m of detailed town (`LIMITS`), then simpler land up to the horizon |
| Buildings | about 4,200, made of about 6,800 parts, each part with its own outline, height and roof |
| Streets | 369 pieces with names, raised pavements, kerbs, setts, crossings, name plates, lamps, cables |
| Fronts | about 85% of the length of the street fronts follows a photo or a film. Of 1,975 buildings with a street front, 1,489 are real on every street side, 281 in part, and 205 are guessed |
| By hand, outside | parish church, convent, town hall, council offices, theatre, station and its square, old railway bed, school, windmills, hotel, bars, health centre, sports ground, playgrounds, Juníper Serra places |
| By hand, inside | church, convent, theatre, and the birthplace and museum of Juníper Serra |
| A second place | the hermitage of Bonany, 3 km away at its true position, reached with a button; the road between is not modelled |
| To discover | map with shops and walking routes, five guided tours in English, German, Spanish and Catalan with recorded voices, festivals, traditional life, films in the theatre |
| Tools for visitors | real or guessed colours, GPS position, "fix a house" with photos, house editor |

## How it was built

In this order, in about a week. Numbers are pull requests of this repository, useful to see what a step changed.

1. **Base village** (9): outlines, heights, streets, ground and trees from open data, with invented fronts. This is roughly
   what a script alone would give for another town.
2. **Real fronts** (10 to 33): photos the Catastro publishes of each property, read one by one: which openings stand on each floor, wall
   and shutter colours, doors, windows, balconies. Later their exact place and size, measured on straightened photos. Then films, neighbours'
   photos and aerial photos that show walls from the side. A check of every front against its photo (28) found many errors.
3. **Laser survey** (13): roofs, ridges, heights, new and demolished buildings, garden walls and trees from PNOA-LiDAR 2024.
4. **Main buildings** (31 to 50): one module of code for each.
5. **Interiors, tours, second place, map, traditions** (43 to 69).
6. **Corrections from someone who lives there** (68 to 105): photos, marked screenshots, short remarks. Small in number, large in effect.
7. **A separate check against reality** (100 to 103): the whole model beside the aerial photo and the laser survey, square by square.
   It found false trees, pools and roads, lamps on the asphalt, missing palms and misspelt streets.
8. **Phone problems, new interface, faster opening** (106 to 117).

## From data to village

```
fetch_data.py ─┐
fetch_official.py ─┤→ tools/cache ─→ lidar.py ─→ build_data.py ─→ petra.json, ground.webp, kerb.webp, aerial.jpg
notes by hand (tools/*.txt, *.json) ───────────→ facades.py ───→ facades.json
                                   routes.py → setts.py → railbed.py → corrections.py (last)
                                   around.py → around.json, around.jpg, hills.jpg
```

The commands and their order are in `../vrpetra/readme.md`, under "Rebuild the map data".

| Script in `../vrpetra/tools` | What it does | Reusable elsewhere? |
|---|---|---|
| `fetch_data.py` | streets, buildings, land use from Overture Maps (mostly OpenStreetMap), by rectangle | yes, change the rectangle |
| `fetch_official.py` | Balearic 1:1000 and 1:5000 maps, plots, aerial photo, 5 m terrain | only the terrain; the rest is a Balearic service |
| `lidar.py` | fits the simplest flat, single-pitch or gabled roof to the laser points of each building part; finds new and vanished buildings; ground, tree heights, garden walls | the method yes; it expects outlines from the Balearic map |
| `aerial.py` | takes shadows, trees and cars out of the aerial photo; colours of roofs, yards and streets | yes |
| `official.py`, `enclose.py` | building parts, plots, pavements, closed yards, gates | depends on Balearic layers |
| `build_data.py` | joins everything and writes the data files | the steps yes; it also holds names and ids of Petra |
| `facades.py` | turns notes about fronts into openings per wall; a wall without notes copies a similar house nearby | yes, and the copying is the seed of a front generator |
| `measure.py`, `colours.py` | exact openings and wall colours from straightened photos | yes, if there are photos that may be used |
| `around.py` | the land outside: terrain in rings of 5, 25 and 200 m up to 50 km, trees, field walls, farms | terrain and trees yes; walls and farms are Balearic |
| `corrections.py`, `.json` | what checks and visitors found, applied last | the idea yes: never edit the generated file by hand |

Petra's own values that must become settings: the origin (`LAT0`, `LON0`, repeated in several scripts), `LIMITS`, the rectangle in
`fetch_data.py`, UTM zone 31 (`25831`), and ids such as `offices`, `townhall` or `school` in `build_data.py`.

## Data model

- **Axes.** The origin is the monument in the main square. Scripts and data use metres (often centimetres) east and **north**. In the browser
  x is east, y is up and **z is minus north**. Mixing up north and z is the most common mistake here.
- **Heights** in the model are metres above sea level minus the height of the origin (97.3 m).
- `petra.json`: `buildings` (id, year, kind `k` if modelled by hand, parts `v`), `streets`, `pavement`, `kerbs`, `walls`, `fences`, `gates`, `trees` with `tall`,
  `palms`, `pools`, `lamps`, `posts`, `signs`, `height` (a grid of 5 m) and more. Numbers are integers to keep the file small (1.9 MB).
- **A building part** has `p` the outline, flat list x, north, counter-clockwise, in cm; `t` its top; `f` floors; `q` roof colour; `o` a pitched roof as
  `[ridge height, x, north, direction, fall before, fall after]`; `r` flat; `s` shed; and `e`, one letter for each wall:
  `s` on a street, `b` at the back, `p` above a lower neighbour, `x` hidden.
- **A wall** is named everywhere `house/part/wall`, for example `275e156c-5678/1/0`. Openings are placed in metres from its left end, seen from outside.
- **Fronts** are written in letters, floor by floor from the ground up, such as `WDW/WBW/nn`: `W` window with shutters, `D` door,
  `B` balcony, `n` small opening. The whole alphabet is in `../vrpetra/readme.md`. It is compact, easy to check by eye and easy for a program to write. Keep it.
- **Real or guessed** is stored for each wall. Keep this from the first day: it shows honestly what is known, and where to work next.

## The program

`../vrpetra/src`, about 70 small modules. The ones to know first:

| Module | |
|---|---|
| `main.js` | starts, moves, draws; `prepare()` decides what is built when |
| `world.js` | loads the data; terrain height, collisions, street names |
| `houses.js`, `plans.js`, `openings.js`, `textures.js` | houses in blocks: walls with real holes, roofs, doors, windows, shutters, painted textures |
| `ground.js`, `light.js` | terrain, streets, pavements, sun and shadows |
| `props.js`, `enclosures.js`, `cables.js` | trees, lamps, walls and gates, cables |
| `around.js`, `site.js` | the land outside, and the separate place on the hill |
| `build.js`, `shapes.js` | helpers that collect triangles into few large meshes |
| `finish.js` | colours of single walls, and lines of the map to leave out |
| `canvas.js` | brings pictures back after a phone has taken its graphics memory |
| `survey.js`, `editor.js` | corrections by visitors |

**A building by hand** is one module with two functions. `openX(world)` runs before the houses are built and says which walls get which
holes and which walls the module finishes itself (`world.cutouts`, `world.handmade`, `world.exact`). `buildX(world, materials)` returns the shapes. Good
short examples: `src/loggia.js` and `src/fora.js`; a larger one: `src/bellavista.js`.

**Opening the page.** Streets within 100 m of the visitor are built first, then the page answers, then everything else in short turns, nearest first.
A place someone jumps to is built before they arrive. New modules far from the start belong in the list in `prepare()`, with their area.

## Automatic or by hand

| | Petra | Another town, by script only |
|---|---|---|
| Outlines, number of floors | data | data |
| Heights and roof shapes | laser survey, fitted by script | the same, where the new survey is published |
| Terrain, streets, names, trees, roof colours | data | data |
| Pavements, kerbs, lamps, garden walls | Balearic 1:1000 and 1:5000 maps | partly from OpenStreetMap, the rest guessed |
| Doors, windows, balconies, wall colours | read from photos | **invented**, in the style of the region |
| Church, town hall, squares, station | by hand | plain blocks with the right roof |
| Interiors, tours, shop fronts | by hand | none |
| Errors in the official data | found by checks and by a resident | remain |

Expect the look of pull request 9 with better roofs: the town is recognisable from above and by its streets, but not house by house.

## Lessons

**Data**
- Surveys have different ages. Petra mixes 2004, 2018, 2021 and 2024, so buildings, trees and pools of one are gone in another. Compare each
  layer with the newest photo and the laser before trusting it.
- Things need a cross-check: a tree without laser points, a pool that is a roof, a road "unknown" in a field and a lamp in the roadway were all wrong.
- Old maps join neighbouring houses of the same height. Cut the wall where one property ends, or two houses share one front.
- Photos linked to a property can show another house. Compare floors with measured height, and openings with the length of the wall.
- A resident's word beats every map. Small remarks ("the wall has no gaps", "these trees stand in the grass") fixed what no data showed.

**Shapes and look**
- Fronts matter more than anything else for "this is my street". After them: the right wall colour, tiled eaves, shutters, pavements and cables.
- Colours taken from photos look wrong in the model's light. Compare on screen, at the same spot and direction as the photo, and adjust.
- To measure from a photo, solve the position of its camera from known corners of the map, then project. Good to a few centimetres nearby.
- Repeated small faults are seen at once: gaps in walls, breaks in paving at junctions, cables that stop at each house, trees in the street.

**Phones**
- Memory is the limit, not speed. Android takes the graphics memory of a page in the background: without a way back, the village is black or
  the page reloads. `canvas.js` and `comeBack()` in `main.js` solve this. Test it with every change to textures or loading.
- Never let a browser mix old and new files. `tools/stamp.py` marks every file with its content. Skipping it once left the page stuck.
- The village is built in the browser, about 3 s on a test computer and several times that on a slow phone. Merging meshes and
  building in turns keep it usable. Test on a real phone when you can; a simulated one does not show the memory problem.

**Method**
- Render the model from the camera of the photo and put both side by side. This found more than any other check.
- Work in small pieces, test, publish, look at the live page.
- When a change should not alter the look (faster loading), compare all finished shapes before and after by hash.

## Rules that must be kept

- **The repository and the site are public.** No photos or film frames unless the licence allows it. Photos people send are private: use them to
  look and measure, never publish them, and do not write in code, commits or pull requests who lives where.
- No faces, number plates or private names in anything published. Leave out graffiti and posters.
- **Google Street View and Google 3D tiles are not used**, not even to look and copy by hand: their terms do not allow it. Some
  photos in other sources are really Google pictures, so check for its mark.
- Films on YouTube: read colours and shapes, never copy frames. Televisió de Petra gave permission for its films, only for Petra.
- Do not get round sign-ins, robot checks or limits of a service. Ask the person instead.
- **Credits** are part of the work. PNOA, laser and terrain: "CC BY 4.0 scne.es". OpenStreetMap and Overture: ODbL, "© OpenStreetMap contributors". Catastro: Dirección General
  del Catastro. ODbL also has share-alike terms for a database made from it; check them before mixing sources in a file.
- Say what is guessed.

## Another town

The goal asked about is a set of scripts that makes any Spanish town without an agent. Nothing of this is built yet. This is a proposal.

**Sources for the whole country.** "Tried" means on 30 December 2026, for Peñíscola (Castellón), outside the Balearic Islands.

| Need | Source | State |
|---|---|---|
| Building parts with floors, plots | Catastro INSPIRE: `ovc.catastro.meh.es/INSPIRE/wfsBU.aspx`, `wfsCP.aspx` | used for Petra. The try for Peñíscola was refused by its hourly limit, so not confirmed there. Ask slowly and keep what you get; for a whole town use the files per municipality |
| The same in the Basque Country and Navarra | their own land registries | not tried; separate readers needed, and floors may be missing |
| Terrain | `servicios.idee.es/wcs-inspire/mdt`, cells of 5 m; also lists 2, 25 and 200 m | tried at 5 m, works |
| Aerial photo | `www.ign.es/wms-inspire/pnoa-ma`, layer `OI.OrthoimageCoverage` | tried, works |
| Roofs and tree heights | PNOA-LiDAR, third coverage, from `centrodedescargas.cnig.es` | used for Petra, with files downloaded by hand in a browser. Published area by area, so check your town; older flights have far fewer points |
| Streets, names, places | Overture Maps, as in `fetch_data.py` | used for Petra; works by rectangle anywhere |
| Pavements, kerbs, lamps, walls | regional or city maps, where they exist | different everywhere: treat as an optional extra |

UTM zones: 29, 30 and 31 on the mainland and the Balearic Islands, 28 for the Canary Islands (`EPSG:4083`). Better still, keep a local projection around the
origin, as Petra does, and convert at the edges.

**Steps, each useful by itself**

1. **One settings file per town**: name, origin, limits, zone, extra sources. Take Petra's constants and ids out of the scripts.
   Proof: Petra comes out the same as now.
2. **National sources only.** Catastro parts take the place of the Balearic map in `lidar.py` and `build_data.py`. Proof: build Petra this way and compare
   with today's model. This measures exactly what is lost, on a town where the truth is known.
3. **A second town**, small and in another region, with no hand work at all. Judge the result before going on.
4. **Fronts by rule**: choose openings, colours and roofs from the region, the year of building, floors, width and use, all known from the Catastro. Petra's 1,266 lines in
   `readings.txt` show how to describe them, but they only fit Mallorca; other regions need their own small set of real examples.
5. **Size.** Petra loads everything, which is fine for 4,200 buildings. A city needs tiles of about 200 to 300 m that load and unload around the visitor,
   simple blocks for far tiles, building in a worker, and an origin per tile to keep numbers exact. This is the largest piece of new
   code. Do not try a city before it exists.
6. **Local truth**: keep "real or guessed", "fix a house" and the editor, so that people who live there can correct their town. An
   image-recognition model could write the front letters from photos that may be used.

**Checks a script can do itself**: lamps, trees and walls in the roadway; trees and pools without support in laser or photo; openings wider than
their wall; floors against measured height (in Petra the eaves of 1, 2, 3 and 4 floors are at about 4.2, 7.4, 10.0 and 12.4 m); streets that cross houses;
gaps in the ground; the finished size of the data.

## Countryside and coast

Petra already has simple land outside the town (`tools/around.py`, `src/around.js`): terrain in rings that get coarser with distance, the aerial photo laid over it, trees
found in the photo, field walls and farms. It is made to be seen from the town, not walked in. To walk there:

| | Idea | Source |
|---|---|---|
| Ground | the same rings, moving with the visitor, 2 to 5 m cells nearby | terrain service above |
| What grows where | olive groves, vineyards, pines, scrub and crops as patterns of plants per area | land cover: `servicios.idee.es/wfs-inspire/ocupacion-suelo` (its description names SIOSE 2017) |
| Trees | real place and height near paths, patterns further away | laser survey |
| Rivers, lakes, wetlands, coastline | shapes to cut into the ground | `servicios.idee.es/wfs-inspire/hidrografia` (lists coastline, wetlands, standing water, structures on the shore) |
| Beaches | sand where OpenStreetMap has `natural=beach`, sloping from the terrain to the water | Overture `base/land` (not tried for a beach) |
| Sea | a water surface with waves at the shore; the sea floor only where it shows | depth data not looked for yet |
| Cliffs and coves | terrain from above misses overhangs and caves; use laser points and rock texture | laser survey |
| Paths | routes and tracks | OpenStreetMap, as in `tools/routes.py` |

For the two national services only the list of layers was read; no data was downloaded. Countryside should be easier to believe than a
town, because nobody checks each tree. Coast needs new code for water and sand: Petra is inland and has neither.

## Working and publishing

- Run: `python serve.py` in the main folder, then `http://localhost:8000/vrpetra/`.
- The address ends in `#x,north,direction,height,tilt`, so a link opens an exact spot. Good for tests and reports.
- After changing `src/`, `data/` or `style.css` of Petra: `python tools/stamp.py`, last of all, and again after merging main. `--check` tells whether it is right.
- Publishing is merging to `main`. GitHub Pages shows it a minute or two later. Compare the live files with yours, then open the page.
- **There are no automatic tests in the repository.** During the work they were throw-away scripts with Playwright: open the page on a
  computer and a simulated phone, wait for `petra.prepared`, jump to every place, walk at random and check nobody is inside a house, open every
  panel, take away the graphics context and look again, take pictures at fixed spots. A new project should keep such tests from the start.
- `window.petra` is the running program: `petra.moveTo(x, z, turn)` (turn in radians, anticlockwise; the address uses degrees, clockwise), `petra.world`, `petra.later` (what is still to be built).
- Code style: small modules, plain words, comments that say where a shape comes from. Texts for visitors are in four languages.

## Open points

Petra: about 205 houses with guessed fronts; the outside of the big sports hall; backs of most buildings; walls of the industrial halls. Many stone fronts without a
photo may be too pink, since photos show a more golden stone.
Faster opening, proposed but not done: ready-made wall and ground textures, ready-made shading of the sky's light, the smaller three.js file.

For `vrcity`, to be decided by the owner: which town comes first, whether the first aim is one town or a general tool, and how much hand work is acceptable.
