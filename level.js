// Ruin Run level format: one 3D temple and two 2D paintings.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RuinLevel = api;
})(typeof self !== 'undefined' ? self : this, function () {
  const TEMPLE = { W: 16, D: 16, H: 6 };
  const PAINT = { W: 40, H: 12 };
  const TEMPLE_CHARS = '.BSOPD';
  const PAINT_CHARS = '.WSOPE';
  const SAVE_KEY = 'ruinrun-levels-v1';
  const WORLD_NAMES = { temple: 'The temple', left: 'The left painting', right: 'The right painting' };

  function newLevel() {
    const temple = [];
    for (let y = 0; y < TEMPLE.H; y++) {
      const layer = [];
      for (let z = 0; z < TEMPLE.D; z++) layer.push((y === 0 ? 'B' : '.').repeat(TEMPLE.W));
      temple.push(layer);
    }
    const painting = () => {
      const rows = [];
      for (let r = 0; r < PAINT.H; r++) rows.push((r === PAINT.H - 1 ? 'W' : '.').repeat(PAINT.W));
      return rows;
    };
    return { v: 1, name: '', temple, left: painting(), right: painting(), beaten: false };
  }

  function inside(world, p) {
    if (world === 'temple') {
      return p.x >= 0 && p.x < TEMPLE.W && p.y >= 0 && p.y < TEMPLE.H && p.z >= 0 && p.z < TEMPLE.D;
    }
    return p.c >= 0 && p.c < PAINT.W && p.r >= 0 && p.r < PAINT.H;
  }

  function getCell(level, world, p) {
    if (!inside(world, p)) return '.';
    if (world === 'temple') return level.temple[p.y][p.z][p.x];
    return level[world][p.r][p.c];
  }

  function rawSet(level, world, p, ch) {
    if (world === 'temple') {
      const row = level.temple[p.y][p.z];
      level.temple[p.y][p.z] = row.slice(0, p.x) + ch + row.slice(p.x + 1);
    } else {
      const row = level[world][p.r];
      level[world][p.r] = row.slice(0, p.c) + ch + row.slice(p.c + 1);
    }
  }

  function setCell(level, world, p, ch) {
    if (!inside(world, p)) return;
    if (ch === 'P' || ch === 'D' || ch === 'E') {
      for (const old of find(level, world, ch)) rawSet(level, world, old, '.');
    }
    rawSet(level, world, p, ch);
    level.beaten = false;
  }

  function find(level, world, ch) {
    const out = [];
    if (world === 'temple') {
      for (let y = 0; y < TEMPLE.H; y++) for (let z = 0; z < TEMPLE.D; z++) for (let x = 0; x < TEMPLE.W; x++) {
        if (level.temple[y][z][x] === ch) out.push({ x, y, z });
      }
    } else {
      for (let r = 0; r < PAINT.H; r++) for (let c = 0; c < PAINT.W; c++) {
        if (level[world][r][c] === ch) out.push({ c, r });
      }
    }
    return out;
  }

  function checkLevel(level) {
    const problems = [];
    const need = [['temple', 'P', 'a start'], ['temple', 'D', 'a door'],
      ['left', 'P', 'a start'], ['left', 'E', 'an end'], ['right', 'P', 'a start'], ['right', 'E', 'an end']];
    for (const [w, ch, what] of need) {
      if (find(level, w, ch).length !== 1) problems.push(WORLD_NAMES[w] + ' needs ' + what);
    }
    return { ok: problems.length === 0, problems };
  }

  function rowsOk(rows, count, width, chars) {
    return Array.isArray(rows) && rows.length === count && rows.every((s) =>
      typeof s === 'string' && s.length === width && [...s].every((c) => chars.includes(c)));
  }

  function validLevel(lv) {
    if (!lv || typeof lv !== 'object') return false;
    if (!Array.isArray(lv.temple) || lv.temple.length !== TEMPLE.H) return false;
    if (!lv.temple.every((layer) => rowsOk(layer, TEMPLE.D, TEMPLE.W, TEMPLE_CHARS))) return false;
    return rowsOk(lv.left, PAINT.H, PAINT.W, PAINT_CHARS) && rowsOk(lv.right, PAINT.H, PAINT.W, PAINT_CHARS);
  }

  function clean(lv) {
    return { v: 1, name: typeof lv.name === 'string' ? lv.name.slice(0, 24) : '',
      temple: lv.temple.map((l) => l.slice()), left: lv.left.slice(), right: lv.right.slice(), beaten: lv.beaten === true };
  }

  function loadLevels(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { return []; }
    if (!Array.isArray(data)) return [];
    return data.filter(validLevel).map(clean);
  }

  function saveLevels(levels) { return JSON.stringify(levels); }

  return { TEMPLE, PAINT, SAVE_KEY, WORLD_NAMES, newLevel, getCell, setCell, find, checkLevel, loadLevels, saveLevels, validLevel };
});
