# Ruin Run

Play it at **https://verdeyengames.com/ruinrun/**

You are an explorer inside an old temple (in 3D, at the bottom of the screen). Above you are **two old wall paintings**,
and each painting has a little runner in it.

- Walk **left / right (A / D)** and the runner in the **left painting** moves too.
- Walk **forward / back (W / S)** and the runner in the **right painting** moves too.
- Press **Space** and **all three jump**.

Get the explorer to the 🚪 **door** and both runners to their ☀️ **end** to win!

## Watch out
- 🔺 **Spikes** send only the one who touched them back to its start.
- 🧱 **Walls** stop you. If a wall stops the explorer, the painting runner stops too. A wall in a painting only stops that runner.
- ➖ **One-way platforms**: jump up through them from below and land on top.
- Fall out of the bottom of a painting and that runner goes back to its start.
- A runner who reaches the ☀️ stays there and glows, so you can keep moving the others.
- The painting runner moves 2½ tiles for every block the explorer walks (the paintings are 40 wide, the temple is 16).

## Making levels
There are no ready-made levels: **you make them!** Press **🛠 Make levels**.
- **Temple tab:** the temple seen from above, 16 × 16, up to 6 blocks high. Pick a layer and place blocks, spikes,
  one-way platforms, the start and the door.
- **Left painting / Right painting tabs:** 40 × 12. Place walls, spikes, one-way platforms, the start and the ☀️ end.
- Every world needs one start and one end before you can test.
- Press **▶ Test**. Beat your level and it gets a ✅.

Levels are saved in your browser. **Coming soon:** posting your ✅ levels so everyone can play them.

## Controls
- Keyboard: W A S D (or arrows), Space to jump, R to restart.
- Phone: joystick and the jump button.

## Files
- `index.html`, `game.js`: the home screen and playing a level
- `maker.html`, `maker.js`: the level maker
- `level.js`: how levels are saved and checked
- `physics.js`: walking, jumping, spikes and winning
- `art.js`: drawing the paintings and the 3D temple
- `tests/`: run with `node --test tests/`
