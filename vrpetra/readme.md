# Petra, Mallorca (VR)

A walkable model of the centre of Petra in Three.js, for the computer and for VR. The street plan, house
outlines, street names and slopes are real. The parish church, the Juníper Serra monument and the two squares
follow photographs, and so do 23 houses around the squares, Carrer Major and Carrer de Ciutat. The convent of
Sant Bernadí has its real outline, but its heights and details are estimates. So are the heights, colours, doors
and windows of all the other houses.

## Run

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
| E | edit houses |

The address bar keeps your position, so reloading after a change brings you back to the same spot.

Phone headset: look around with your head, walk in place to move (jog to run) or hold the button. Press the
button twice quickly to jump to the next place. If the two images don't line up, change **Lenses** on the first screen.

VR controllers: left stick moves, right stick turns, A or X jumps to the next place.

## Working on it

**Correct a house.** Press E, click the house, and set its floors, wall, shutters, door and roof. Changes stay in
your browser. **Download changes** saves `overrides.json`; put it in `vrpetra/data/` to make them part of the project.

**Shops and bars.** `data/fronts.json` lists the awnings and signs: which house, which side of it (N, E, S, W),
the text and the colours. The photographs are from November 2018, so some businesses may have changed.
`data/overrides.json` also takes a few things the editor does not show: `base` (colour of the painted band at the
foot of the wall), `face` (side with the main door), `balcony` and `attic` (true or false).

**Detail more of the village.** Houses outside the old village are plain blocks. Enlarge `CORE` in
`tools/build_data.py`, then:

```
pip install pyarrow requests numpy scipy pillow shapely pyproj
cd vrpetra/tools
python fetch_data.py     (downloads the maps to tools/cache)
python build_data.py     (writes data/petra.json and data/ground.png)
```

**Code**

- `src/world.js` map data, terrain height, collisions, street names, places to jump to
- `src/houses.js` houses from their outlines: walls, roofs, doors, windows
- `src/church.js` Sant Pere church
- `src/convent.js` convent church of Sant Bernadí
- `src/fronts.js` awnings and signs
- `src/props.js` monument, trees, cafés, garden walls, name plates, lanterns
- `src/ground.js` terrain and street surfaces, sky and light, map drawing
- `src/textures.js` every texture, painted in code
- `src/editor.js` house editor
- `src/main.js` movement, VR, screen
- `src/cardboard.js`, `src/motion.js` phone headset view and step detection, from `vrsupermariobros`

## Sources

- Buildings, streets and names: © OpenStreetMap contributors (ODbL), through Overture Maps Foundation, with some
  buildings from © Instituto Geográfico Nacional de España and Microsoft
- Terrain: EU-DEM, produced using Copernicus data and information funded by the European Union
- Photographs were used only as a visual reference; none are included. Houses and squares: Mapillary, photos by
  elgaard, 30 November 2018 ([CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/)). Church and monument:
  Wikimedia Commons
