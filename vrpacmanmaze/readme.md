# Lantern Reef (VR maze chase)

A first-person maze chase at the bottom of the sea, in Three.js. You are a diver: walk through the
reef, gather every pearl, stay away from the locals, and get back to your diving bell.

## Run

```
python serve.py
ngrok http 8000
```

Run it from the repository folder, open the ngrok https URL on your phone or VR headset, go to
`/vrpacmanmaze/` and press **Enter VR**. On a computer, use **Play on screen**.

On a phone, Enter VR goes fullscreen with a side-by-side stereo view (turn the phone sideways into the
headset) and uses the gyroscope for looking around, exactly like `vrsupermariobros`. It does not use
WebXR on purpose: browsers stop sending motion-sensor data during a WebXR session, which would break
walking in place. On standalone headsets (Quest) Enter VR uses WebXR. No hand tracking is needed.

If the picture looks off, change **Headset lenses** on the title screen, or add `?dpi=140` (or 160) to the URL.

## How to play

- Collect all the pearls. A beam of light then shows the way back to your bell: reach it to finish the dive.
- **Look down** to see your chart: the maze, the pearls left and where everyone is. It turns with you.
- Tall landmarks (mast, trident, mushrooms, spiral shell) stand near the four corners, also on the chart.
- You hear each creature from where it is. Coloured arrows warn you about the ones close by.
- A **sun pearl** (in the giant clams) scares everyone for a few seconds: touch them for points.
- A **bubble** traps the creature you look at for five seconds. Every 20 pearls make a new one.
- A treasure chest shows up once per dive. It holds an extra air tank (a life).

| Dive | Special |
| --- | --- |
| 1. Coral Garden | Grumble the anglerfish hunts, Bristle the pufferfish blocks the way |
| 2. Kelp Forest | Clamper the crab guards the sun pearls |
| 3. Sunken City | Voltra the eel charges along straight streets; whirlpools carry you across |
| 4. Under the Ice | Mimsy the octopus only moves while you look away; ice gates |
| 5. Midnight Trench | Everyone, in the dark, with steam vents |
| 6 and on. Endless Deep | A newly generated maze each time, faster and faster |

## Controls

| | Phone in a headset | VR controllers | Keyboard and mouse |
| --- | --- | --- | --- |
| Steer | turn your head and body | head, right stick snap turn | mouse, or left / right |
| Walk | walk in place, or hold the button | left stick, or hold trigger | WASD |
| Run | jog in place | B / Y or grip | SHIFT |
| Bubble | hop, or tap the button | A / X or tap trigger | SPACE / click |

P pause, M mute, R recenter.

## Code

- `src/main.js` game loop, rules, camera rig, VR session
- `src/levels.js` the maze maps and the look of each place: **edit the text maps here to make your own**
- `src/maze.js` map legend, path finding, line of sight, maze generator
- `src/reef.js` turns a map into the 3D world (walls, plants, pearls, gates, vents, bell)
- `src/creatures.js` how each creature thinks and moves
- `src/player.js` walking and steering help, `src/hud.js` chart, panels and danger arrows
- `src/models.js` / `src/materials.js` procedural models, textures and underwater light
- `src/audio.js` synthesized sound, original music and 3D creature calls, `src/effects.js` particles
- `src/cardboard.js`, `src/motion.js`, `src/input.js` phone stereo view, step / hop detection, input
  (from `vrsupermariobros`)
