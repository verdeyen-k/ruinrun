# Ruin Run (design)

The kid (Oscar) came up with this on 2026-11-28; Kris OK'd typed level names. **(my call)** marks Claude's choices.

## The idea (kid's words, tidied)
- Screen split in 3: a **3D temple** (inside view) on the bottom, a **2D painting** top left and a **2D painting** top right.
  The paintings look like old temple wall art.
- Walking along **x** in the 3D temple moves the top-left painting runner; walking along **z** moves the top-right one.
- **Jump**: all 3 jump together.
- Every world has **spikes, walls and one-way platforms**. Touching spikes sends **only that one** back to its start.
- The 3D explorer's end is a **door**. Win when all 3 are at their ends.
- **No starter levels.** All levels are made by players in a level maker on the website and **posted** for everyone.
- Levels have **typed names**, with a bad-word blocker (Kris OK'd).
- Camera **behind** the explorer.

## Approaches
- **Maker + playing first, online posting second (picked, Oscar: "yeah").** Step 1 works without the database.
  Kris adds a `ruinrun` key to `database.rules.json` for step 2.
- Everything at once: nothing usable until the database step is done, and harder to test.

## Step 1 (this build)
### Playing
- Camera behind the explorer, **always facing the same way** (my call), so A/D = x and W/S = z never change.
- Keys: **A/D** (x → left painting), **W/S** (z → right painting), **Space** jump. Phone: joystick + jump button.
- **(my call)** The paintings follow how far the explorer **actually** moved (a 3D wall stopping the explorer stops
  that painting runner too). A wall in a painting stops only that runner; the explorer keeps going.
  W (forward, away from the camera) moves the right runner **right**; D moves the left runner **right**.
- Jump: each one only jumps if it's standing on something. Gravity in all 3 worlds.
- One-way platforms: you can jump up through them and land on top; walls block from every side.
- Spikes, or falling off the bottom of a painting → that one goes back to its start.
- **(my call)** A painting runner that reaches its end **stays there, done** (glows). The explorer is not locked, because
  locking it would stop the paintings. You win the moment the explorer is touching the door and both runners are done.
- A timer shows how long you took **(my call)**.

### Making levels (`maker`)
- 3 tabs: **Temple**, **Left painting**, **Right painting**, plus **▶ Test**.
- Temple: a grid seen from above, **16 × 16**, up to **6 blocks high** (my call). Pick a height layer and paint
  pieces: block (wall/floor), spikes, one-way platform, start, door. The ground layer is solid floor to start.
  A small 3D preview shows it.
- Paintings: a side-view grid **40 wide × 12 tall** (my call). Pieces: wall, spikes, one-way platform, start, end.
- A level needs exactly one start and one end/door in each world before you can test it.
- Levels save in the browser (**My levels** list: play, edit, delete). **Beating your level** marks it ✅ beaten.
  Only beaten levels can be posted (step 2).
- Name box for the level name.

### Look
- Paintings: sandstone background, terracotta/ochre/black, stick figures in profile like temple wall art, spikes
  as little pyramids, torches as decoration.
- 3D temple: three.js r128, stone blocks, warm torch light, dark ceiling, gold door.

## Step 2 (later)
- Post a beaten level: name (max 24 letters, bad-word blocker), 4-letter code.
- Play screen: newest levels list + code box.
- Database key `ruinrun/levels/<CODE>`; Kris deploys the rules.

## Files
- `index.html` + `game.js`: home (My levels, Make, Play), play screen (three.js + 2 canvases).
- `maker.html` + `maker.js`: level maker.
- `level.js`: level format, check, save/load. `physics.js`: 2D and 3D movement and collisions (no drawing, Node-testable).
- `tests/` with `node --test`. `README.md` for kids.

## Not in step 1
Online posting, sounds, moving platforms, more piece types.

## Step 2 as built (2026-11-28, Oscar: "add posting")
- 🌍 Post in the maker, only for ✅ levels with a name that passes `nameProblem` (1–24 letters, bad-word blocker).
- Stored at `ruinrun/levels/<CODE>` = `{v: 1, name, data: packLevel (2496 chars), created: server time}`.
- **(my call)** Posted levels can't be overwritten or deleted from the website (the database rules allow creating only);
  a grown-up can delete one in the Firebase console. Changing a level and beating it again posts a new code.
- Home: code box + the 30 newest (`orderByChild('created').limitToLast(30)`). Levels with broken data or a blocked name are skipped.
- The rules in `database.rules.json` check the code, name length, data length and letters, and the time. Kris deploys them.
