# Ruin Run Step 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A level maker and a player for Ruin Run (3D temple + two 2D paintings), with levels saved in the browser.

**Architecture:** `level.js` (format, checks, save/load) and `physics.js` (2D + 3D movement, the game step) have no drawing and run in Node for tests. `maker.js` draws the editor on canvases. `game.js` draws the temple with three.js r128 and the paintings on 2D canvases.

**Tech Stack:** Plain HTML + JS, three.js r128 from cdnjs, Fredoka, `node --test`.

**Spec:** `ruinrun/docs/superpowers/specs/2026-11-28-ruinrun-design.md`

## Global Constraints
- UMD like Oink: `window.RuinLevel`, `window.RuinPhysics`; `module.exports` in Node.
- Temple 16 (x) × 16 (z) × 6 (y high). Painting 40 wide × 12 tall.
- Save key `localStorage['ruinrun-levels-v1']`.
- Keys A/D = x (left painting), W/S = z (right painting), Space = jump. Camera behind, never turns.
- Painting runner moves 2.5 tiles per block the explorer **actually** moves (40/16, so the temple width spans the painting).

## Review Focus
1. A saved level that's broken or from junk: skipped, never a crash.
2. Testing a level without a start/end in some world: blocked with a message naming the world.
3. Landing on a one-way platform from above works; jumping up through it from below works; walking sideways through it works.
4. A runner that's done ignores more movement; the explorer leaving the door after both are done doesn't win until it's back on the door.
5. Big dt (tab was hidden): steps are split so nothing falls through floors.

---

### Task 1: Level format (`level.js`)
**Files:** create `ruinrun/level.js`, `ruinrun/tests/level.test.js`.
**Produces:**
- `TEMPLE = {W:16, D:16, H:6}`, `PAINT = {W:40, H:12}`
- Temple chars: `.` empty, `B` block, `S` spikes, `O` one-way, `P` start, `D` door. `level.temple[y][z]` is a 16-char string (x index), y=0 bottom, z=0 nearest the camera.
- Painting chars: `.`, `W` wall, `S` spikes, `O` one-way, `P` start, `E` end. `level.left[r]` / `level.right[r]` are 40-char strings, r=0 is the **top** row.
- `newLevel() -> {v:1, name:'', temple, left, right, beaten:false}`: temple layer 0 all `B`; paintings' bottom row all `W`.
- `getCell / setCell(level, world:'temple'|'left'|'right', pos, ch)`, where temple pos is `{x,y,z}` and painting pos is `{c,r}`. `setCell` with `P`/`D`/`E` removes the old one in that world. Changing anything clears `beaten`.
- `find(level, world, ch) -> pos[]`
- `checkLevel(level) -> {ok, problems: string[]}`. Problems use kid words: "The temple needs a start", "The temple needs a door", "The left painting needs an end", and so on.
- `loadLevels(text|null) -> level[]` (drops anything broken), `saveLevels(levels) -> text`.
- Tests: newLevel passes everything except the start/end checks; setting a second P moves it; checkLevel lists the 6 missing pieces; loadLevels('junk') = []; a level with a 15-char row is dropped; changing a cell clears beaten.

### Task 2: Movement and the game step (`physics.js`)
**Files:** create `ruinrun/physics.js`, `ruinrun/tests/physics.test.js`.
**Consumes:** Task 1 (`find`, the char meanings).
**Produces:**
- Painting body `{x, y, vx, vy, onGround, done}`, using tile units with y **up** (feet at y, tile row r spans y = H-1-r … H-r). Size 0.6 × 0.9. Gravity 40, jump speed 15, max fall 25.
- `move2D(rows, body, dx, jump, dt) -> null|'spike'|'end'|'fell'`: walls (`W`) are solid; `O` only stops a body that's falling and was above its top the step before; `S` touch → `'spike'`; `E` touch → `'end'`; y < -1 → `'fell'`; the outside left/right edges are walls.
- Explorer body `{x, y, z, vy, onGround}`, in block units, feet at y, 0.6 × 0.9 × 0.6. Gravity 25, jump 9, speed 4 blocks/s. Edges of the 16×16 are walls; nothing above layer 5.
- `move3D(temple, body, dx, dz, jump, dt) -> {mx, mz, event: null|'spike'|'door'|'fell'}`: `mx`/`mz` are the distances it really moved. `B` solid, `O` one-way (like 2D), `S` → spike, `D` → door touch (not solid), y < -2 → fell.
- `newRun(level) -> state {level, explorer, left, right, time, won, resets}`: bodies placed at their `P`.
- `stepRun(state, input{mx, mz, jump}, dt)`: splits dt into steps ≤ 1/60. The explorer moves by `input * 4 * dt`. Each runner that isn't done moves `2.5 × explorer's real mx` (left) / `mz` (right). Jump goes to all 3. `spike`/`fell` resets only that body to its start. `end` → done (snapped onto the end tile). Won when the explorer is touching the door this step and both runners are done.
- Tests: 2D wall stops x; landing on O from above; jumping up through O from below; spike/end/fell events; the 3D block stops the explorer and stops the left runner too (`mx` 0); explorer climbs a 1-block step by jumping; a left runner hitting spikes goes back to start while the right runner stays; a done runner doesn't move; win only with all three; dt = 1 doesn't fall through the floor.

### Task 3: Level maker (`maker.html`, `maker.js`)
**Files:** create both.
- My levels list (new / edit / ▶ play / delete), name box (max 24), tabs Temple / Left painting / Right painting.
- Temple tab: a top-down 16×16 grid for the chosen height layer (1–6 buttons), with lower layers shown faded; tools: block, spikes, one-way, start, door, eraser; click/drag paints. A small three.js preview turns slowly.
- Painting tabs: a 40×12 side grid with tools wall, spikes, one-way, start, end, eraser, drawn in the painting style.
- ▶ Test: runs `checkLevel`; problems → message; ok → opens `index.html?test=<index>` (the game reads the level from the save) and beating it marks ✅.
- Autosaves on every change (`saveLevels`).
- Check: `node --check`, and a jsdom smoke run that paints a start/end/door in each world and gets `checkLevel` ok.

### Task 4: Game page + home (`index.html`, `game.js`, `README.md`)
**Files:** create.
- Home: title, My levels (play beaten or unbeaten ones), 🛠 Make levels → `maker.html`, an online "coming soon" note.
- Play screen: two painting canvases on top (sandstone, temple-art runners in profile, triangle spikes, glowing when done) and three.js below (stone blocks, torch light, gold door, explorer as a little explorer figure, camera behind at a fixed angle). HUD: timer, Quit.
- Keyboard, plus a phone joystick + jump button.
- Win screen with the time; in test mode set `beaten = true` and save.
- README for kids. Add a CLAUDE.md row.
- Check: `node --check`, a jsdom run with three stubbed that drives `stepRun` to a win on a tiny made-up level, and a commit.
