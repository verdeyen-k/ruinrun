const test = require('node:test');
const assert = require('node:assert');
const L = require('../level.js');
const P = require('../physics.js');

// A painting from a little picture: rows top to bottom, padded to 40 wide with '.' (bottom row stays as given).
function painting(lines) {
  const rows = [];
  for (let r = 0; r < 12; r++) rows.push('.'.repeat(40));
  const off = 12 - lines.length;
  lines.forEach((s, i) => { rows[off + i] = (s + '.'.repeat(40)).slice(0, 40); });
  return rows;
}
function run2D(rows, body, dx, jump, secs) {
  const evs = [];
  for (let t = 0; t < secs; t += 1 / 60) { const e = P.move2D(rows, body, dx / 60, jump, 1 / 60); if (e) evs.push(e); }
  return evs;
}
function body2D(x, y) { return { x, y, vx: 0, vy: 0, onGround: false, done: false }; }

test('2D: a body falls onto the ground and stands', () => {
  const rows = painting(['W'.repeat(40)]);
  const b = body2D(5.5, 4);
  run2D(rows, b, 0, false, 1);
  assert.ok(Math.abs(b.y - 1) < 1e-6, 'feet on top of the bottom row, y=' + b.y);
  assert.ok(b.onGround);
});

test('2D: a wall stops walking', () => {
  const rows = painting(['.....W', 'W'.repeat(40)]);
  const b = body2D(2.5, 1);
  run2D(rows, b, 10, false, 1);
  assert.ok(b.x < 5 - 0.29 && b.x > 4.5, 'stopped before the wall, x=' + b.x);
});

test('2D: land on a one-way from above, jump up through it from below', () => {
  const rows = painting(['', '', '', '..OOOO', '', 'W'.repeat(40)]);
  // one-way row is at y-tile 2 (top at y=3); a jump reaches about 2.8 tiles
  const a = body2D(3.5, 6);
  run2D(rows, a, 0, false, 1);
  assert.ok(Math.abs(a.y - 3) < 1e-6, 'landed on the one-way, y=' + a.y);
  const b = body2D(3.5, 1);
  run2D(rows, b, 0, false, 0.1);
  run2D(rows, b, 0, true, 0.05);
  run2D(rows, b, 0, false, 1.5);
  assert.ok(Math.abs(b.y - 3) < 1e-6, 'jumped up through it and landed on top, y=' + b.y);
});

test('2D: walking sideways through a one-way', () => {
  const rows = painting(['..O', 'W'.repeat(40)]);
  const b = body2D(0.5, 1);
  run2D(rows, b, 5, false, 1);
  assert.ok(b.x > 3.5, 'walked through, x=' + b.x);
});

test('2D: spikes, end and falling out', () => {
  const rows = painting(['...S...E', 'WWWWWWWW']);
  const b = body2D(1.5, 1);
  assert.ok(run2D(rows, b, 3, false, 1).includes('spike'));
  const c = body2D(6.5, 1);
  assert.ok(run2D(rows, c, 3, false, 1).includes('end'));
  const d = body2D(9.5, 1);
  assert.ok(run2D(rows, d, 0, false, 2).includes('fell'));
});

function temple() { return L.newLevel().temple; }
function set3(t, x, y, z, ch) { const row = t[y][z]; t[y][z] = row.slice(0, x) + ch + row.slice(x + 1); }
function body3D(x, y, z) { return { x, y, z, vy: 0, onGround: false }; }

test('3D: a block stops the explorer and mx is 0', () => {
  const t = temple(); set3(t, 5, 1, 2, 'B');
  const b = body3D(3.5, 1, 2.5);
  let total = 0;
  for (let i = 0; i < 60; i++) total += P.move3D(t, b, 4 / 60, 0, false, 1 / 60).mx;
  assert.ok(b.x < 5 - 0.29 && b.x > 4.6, 'x=' + b.x);
  const r = P.move3D(t, b, 4 / 60, 0, false, 1 / 60);
  assert.ok(Math.abs(r.mx) < 1e-9);
  assert.ok(Math.abs(total - (b.x - 3.5)) < 1e-9);
});

test('3D: jump up a 1-block step', () => {
  const t = temple(); for (let x = 5; x < 12; x++) set3(t, x, 1, 2, 'B');
  const b = body3D(4.5, 1, 2.5);
  for (let i = 0; i < 10; i++) P.move3D(t, b, 0, 0, false, 1 / 60);
  for (let i = 0; i < 60; i++) P.move3D(t, b, 3 / 60, 0, i < 5, 1 / 60);
  assert.ok(Math.abs(b.y - 2) < 1e-6 && b.x > 5, 'on the step, x=' + b.x + ' y=' + b.y);
});

test('3D: spikes and door', () => {
  const t = temple(); set3(t, 4, 1, 2, 'S'); set3(t, 2, 1, 5, 'D');
  const b = body3D(2.5, 1, 2.5);
  let ev = [];
  for (let i = 0; i < 40; i++) ev.push(P.move3D(t, b, 3 / 60, 0, false, 1 / 60).event);
  assert.ok(ev.includes('spike'));
  const c = body3D(2.5, 1, 3.5);
  ev = [];
  for (let i = 0; i < 40; i++) ev.push(P.move3D(t, c, 0, 3 / 60, false, 1 / 60).event);
  assert.ok(ev.includes('door'));
});

function fullLevel() {
  const lv = L.newLevel();
  L.setCell(lv, 'temple', { x: 1, y: 1, z: 1 }, 'P');
  L.setCell(lv, 'temple', { x: 6, y: 1, z: 6 }, 'D');
  for (const w of ['left', 'right']) {
    L.setCell(lv, w, { c: 1, r: 10 }, 'P');
    L.setCell(lv, w, { c: 13, r: 10 }, 'E');
  }
  return lv;
}

test('run: bodies start on their P', () => {
  const s = P.newRun(fullLevel());
  assert.deepStrictEqual([s.explorer.x, s.explorer.y, s.explorer.z], [1.5, 1, 1.5]);
  assert.deepStrictEqual([s.left.x, s.left.y], [1.5, 1]);
  assert.strictEqual(s.won, false);
});

test('run: walking x moves only the left runner, 2.5x as far', () => {
  const s = P.newRun(fullLevel());
  P.stepRun(s, { mx: 0, mz: 0, jump: false }, 0.2);
  P.stepRun(s, { mx: 1, mz: 0, jump: false }, 0.5);
  assert.ok(Math.abs(s.explorer.x - 3.5) < 1e-6, 'explorer x=' + s.explorer.x);
  assert.ok(Math.abs(s.left.x - 6.5) < 1e-6, 'left x=' + s.left.x);
  assert.strictEqual(s.right.x, 1.5);
});

test('run: a blocked explorer does not move the runner', () => {
  const lv = fullLevel(); L.setCell(lv, 'temple', { x: 2, y: 1, z: 1 }, 'B');
  const s = P.newRun(lv);
  P.stepRun(s, { mx: 1, mz: 0, jump: false }, 1);
  assert.ok(s.left.x < 1.5 + 2.5 * 0.3, 'left x=' + s.left.x);
});

test('run: spikes reset only that runner', () => {
  const lv = fullLevel();
  L.setCell(lv, 'left', { c: 4, r: 10 }, 'S');
  const s = P.newRun(lv);
  P.stepRun(s, { mx: 0, mz: 1, jump: false }, 0.5);
  const rightX = s.right.x;
  P.stepRun(s, { mx: 1, mz: 0, jump: false }, 0.4);
  assert.ok(s.left.x < 3.5, 'left went back, x=' + s.left.x);
  assert.strictEqual(s.right.x, rightX);
  assert.strictEqual(s.resets, 1);
});

function walk(s, input, secs) { for (let t = 0; t < secs - 1e-9; t += 0.1) P.stepRun(s, input, Math.min(0.1, secs - t)); }

test('run: done runners stay put, win needs all three', () => {
  const s = P.newRun(fullLevel());
  walk(s, { mx: 1, mz: 0, jump: false }, 1.5); // explorer x 7.5 → left runner reaches the end at 13
  assert.ok(s.left.done);
  const lx = s.left.x;
  walk(s, { mx: -1, mz: 0, jump: false }, 0.37); // back to x ~6
  assert.strictEqual(s.left.x, lx);
  assert.strictEqual(s.won, false);
  walk(s, { mx: 0, mz: 1, jump: false }, 1.5); // z 1.5 → 7.5, runs over the door; right runner reaches its end
  assert.ok(s.right.done);
  walk(s, { mx: 0, mz: -1, jump: false }, 0.37);
  assert.ok(s.won, 'won when back on the door with both runners done');
});

test('run: a huge dt does not fall through the floor', () => {
  const s = P.newRun(fullLevel());
  P.stepRun(s, { mx: 0, mz: 0, jump: false }, 1);
  assert.ok(Math.abs(s.explorer.y - 1) < 1e-6);
  assert.ok(Math.abs(s.left.y - 1) < 1e-6);
});
