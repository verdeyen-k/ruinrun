const test = require('node:test');
const assert = require('node:assert');
const L = require('../level.js');

test('sizes', () => {
  assert.deepStrictEqual(L.TEMPLE, { W: 16, D: 16, H: 6 });
  assert.deepStrictEqual(L.PAINT, { W: 40, H: 12 });
});

test('newLevel has a floor and painting ground', () => {
  const lv = L.newLevel();
  assert.strictEqual(lv.temple.length, 6);
  assert.strictEqual(lv.temple[0][3], 'B'.repeat(16));
  assert.strictEqual(lv.temple[1][3], '.'.repeat(16));
  assert.strictEqual(lv.left.length, 12);
  assert.strictEqual(lv.left[11], 'W'.repeat(40));
  assert.strictEqual(lv.right[0], '.'.repeat(40));
  assert.strictEqual(lv.beaten, false);
});

test('checkLevel lists the 6 missing pieces', () => {
  const r = L.checkLevel(L.newLevel());
  assert.strictEqual(r.ok, false);
  assert.deepStrictEqual(r.problems, [
    'The temple needs a start', 'The temple needs a door',
    'The left painting needs a start', 'The left painting needs an end',
    'The right painting needs a start', 'The right painting needs an end']);
});

test('a full level is ok', () => {
  const lv = L.newLevel();
  L.setCell(lv, 'temple', { x: 1, y: 1, z: 1 }, 'P');
  L.setCell(lv, 'temple', { x: 9, y: 1, z: 9 }, 'D');
  for (const w of ['left', 'right']) {
    L.setCell(lv, w, { c: 1, r: 10 }, 'P');
    L.setCell(lv, w, { c: 38, r: 10 }, 'E');
  }
  assert.deepStrictEqual(L.checkLevel(lv), { ok: true, problems: [] });
});

test('a second start moves the start', () => {
  const lv = L.newLevel();
  L.setCell(lv, 'left', { c: 1, r: 10 }, 'P');
  L.setCell(lv, 'left', { c: 5, r: 10 }, 'P');
  assert.deepStrictEqual(L.find(lv, 'left', 'P'), [{ c: 5, r: 10 }]);
  L.setCell(lv, 'temple', { x: 1, y: 1, z: 1 }, 'D');
  L.setCell(lv, 'temple', { x: 2, y: 3, z: 4 }, 'D');
  assert.deepStrictEqual(L.find(lv, 'temple', 'D'), [{ x: 2, y: 3, z: 4 }]);
  assert.strictEqual(L.getCell(lv, 'temple', { x: 2, y: 3, z: 4 }), 'D');
});

test('changing a cell clears beaten', () => {
  const lv = L.newLevel();
  lv.beaten = true;
  L.setCell(lv, 'right', { c: 3, r: 3 }, 'S');
  assert.strictEqual(lv.beaten, false);
});

test('outside cells are empty for getCell and ignored by setCell', () => {
  const lv = L.newLevel();
  assert.strictEqual(L.getCell(lv, 'temple', { x: -1, y: 0, z: 0 }), '.');
  L.setCell(lv, 'left', { c: 99, r: 0 }, 'W');
  assert.strictEqual(L.find(lv, 'left', 'W').length, 40);
});

test('loadLevels drops junk and broken levels', () => {
  assert.deepStrictEqual(L.loadLevels('junk'), []);
  assert.deepStrictEqual(L.loadLevels(null), []);
  const good = L.newLevel(); good.name = 'Snake Temple';
  const bad = L.newLevel(); bad.left[3] = '.'.repeat(15);
  const odd = L.newLevel(); odd.temple[2][2] = 'X'.repeat(16);
  const back = L.loadLevels(L.saveLevels([good, bad, odd, 5, null]));
  assert.strictEqual(back.length, 1);
  assert.strictEqual(back[0].name, 'Snake Temple');
});
