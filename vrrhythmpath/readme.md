# Rhythm Path (VR)

A bridge of light hangs over nothing, and it is only as solid as your steps. Footprints come towards you
in time with the music: step on the spot as each one reaches the frame. Made with Three.js.

## Run

```
python serve.py
ngrok http 8000
```

Open the ngrok https URL on your phone or VR headset, go to `/vrrhythmpath/` and press **Enter VR**.
In the menu, do **Tune my steps** first. It is a 17-second walk that measures how late your steps reach the
game (sensors and Bluetooth headphones both add delay) and corrects for it.

## Rules

- Footprint: step on the beat. Either foot counts, the phone cannot tell them apart.
- Gold bar: hop.
- Green orb: look at it. Three light the aurora: double points and an unbreakable bridge for 16 beats.
- Steps are Perfect, Great or OK. Every 8 good steps in a row raise the multiplier, up to x4, and add a layer to the music.
- A miss drops a tile, silences the melody and weakens the bridge. If the bridge meter empties, you fall.
- Reach the gate to cross the bridge, earn 1 to 5 stars and open the next song. Best scores are kept in the browser.
- The Timing button switches between Relaxed, Normal and Strict.

Add `?all` to the URL to open all five songs at once.

## Controls

| | Step | Hop | Menus | Pause |
|---|---|---|---|---|
| Phone headset | step on the spot | hop | look at a button for a moment | hold the headset button |
| Phone headset, no room to walk | headset button / tap | same | same | same |
| Quest and other WebXR headsets | step on the spot, or trigger | hop, or trigger | look, or trigger | hold the trigger |
| Screen | left / right arrow, or tap | Space / up arrow, or tap | click | P |

If the picture looks off in the headset, change **Headset lenses** on the title page, or add `?dpi=140` (or 160).

## Code

- `src/songs.js` the five songs and their beat maps, written as text. Change a melody or a step pattern here
- `src/synth.js` the instruments, computed in code
- `src/music.js` mixer, layers that react to your steps, and the song clock
- `src/judge.js` timing, score, streaks and bridge strength (no graphics or sound)
- `src/world.js` sky, scenery, bridge, footprints and effects
- `src/hud.js` score panel and menus inside the 3D scene
- `src/motion.js` step and hop detection, `src/cardboard.js` phone headset view (both from `vrsupermariobros`)
- `src/main.js` game loop, input, VR and saving

All music, sounds and art are original and generated in code.
