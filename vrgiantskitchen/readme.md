# Giant's Kitchen (VR)

You are as small as an ant on a giant's breakfast table. Collect 8 of the 12 golden crumbs, then get home
through the door of the matchbox at the far end. Built with Three.js + WebXR; everything you see and hear is
original and generated in code.

## Run

```
python serve.py
ngrok http 8000
```

Open the ngrok https URL on your phone or VR headset, go to `/vrgiantskitchen/` and press **Enter VR**.
On a phone, Enter VR goes fullscreen side by side (no WebXR, so the motion sensors keep working).
On standalone headsets (Quest) it uses WebXR. No hand tracking is needed.

If the picture looks off, change **Headset lenses** on the title screen, or add `?dpi=140` (or 160) to the URL.

## Controls

- Phone headset: turn to steer, walk in place to walk, jog to run, hop or tap to jump, hold the screen / button to walk
- VR controllers: left stick move, right stick turn, A/X jump, B/Y or grip run
- Desktop: WASD / arrows, mouse look, SPACE jump, SHIFT run, P pause, M mute

## On the table

- **The giant** looks up now and then. Stand still, or hide under food, until the look is over. If you are seen,
  run away from where the hand is coming down
- **Fork and pancakes:** climb the fork, jump up the stack, mind the sticky syrup
- **Cereal bowl:** walk up the spoon and hop across the floating rings
- **Mug:** climb the sugar cubes, then ride the steam above the cocoa
- **Cheese:** walk through the tunnel, or climb the bread to the top
- **Jelly:** bounce onto the cupcake
- **Breadstick:** walk out over the edge of the table
- **Peas** roll across the table and knock you over

Falling or getting caught only puts you back at your last safe spot. The ants know the way home.

## Code

- `src/main.js` game loop, states, rules, camera rig, VR session
- `src/world.js` the table: food, collision and floating things. `src/room.js` the kitchen around it
- `src/giant.js` the giant's model and behaviour. `src/life.js` crumbs, ants, peas, steam
- `src/player.js` movement, `src/physics.js` collision for round food, ramps and tunnels
- `src/kit.js` modelling helpers, `src/textures.js` painted textures and materials, `src/audio.js` sound and music
- `src/motion.js`, `src/input.js`, `src/cardboard.js` body controls and phone VR, from `vrsupermariobros`
