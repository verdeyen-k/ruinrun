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

  const CODE_RE = /^[A-Z2-9]{4}$/;
  function clean(lv) {
    const out = { v: 1, name: typeof lv.name === 'string' ? lv.name.slice(0, 24) : '',
      temple: lv.temple.map((l) => l.slice()), left: lv.left.slice(), right: lv.right.slice(), beaten: lv.beaten === true };
    if (typeof lv.posted === 'string' && CODE_RE.test(lv.posted)) out.posted = lv.posted;
    return out;
  }

  // ---------- posting: one long string, and level names ----------
  const PACKED_LENGTH = TEMPLE.W * TEMPLE.D * TEMPLE.H + 2 * PAINT.W * PAINT.H;
  function packLevel(lv) {
    return lv.temple.map((layer) => layer.join('')).join('') + lv.left.join('') + lv.right.join('');
  }
  function unpackLevel(str, name) {
    if (typeof str !== 'string' || str.length !== PACKED_LENGTH) return null;
    const lv = newLevel();
    let i = 0;
    const take = (n) => { const out = str.slice(i, i + n); i += n; return out; };
    for (let y = 0; y < TEMPLE.H; y++) for (let z = 0; z < TEMPLE.D; z++) lv.temple[y][z] = take(TEMPLE.W);
    for (let r = 0; r < PAINT.H; r++) lv.left[r] = take(PAINT.W);
    for (let r = 0; r < PAINT.H; r++) lv.right[r] = take(PAINT.W);
    lv.name = typeof name === 'string' ? name.slice(0, 24) : '';
    return validLevel(lv) ? lv : null;
  }

  function cleanName(name) { return String(name || '').replace(/\s+/g, ' ').trim(); }

  // Bad-word blocker. Words are written with repeated letters squashed ("ass" -> "as" is why short words are whole-word only).
  const BAD_ANYWHERE = ['fuck', 'fuk', 'shit', 'cunt', 'bitch', 'biatch', 'niger', 'niga', 'whore', 'slut', 'pusy', 'penis',
    'vagina', 'porn', 'twat', 'wank', 'bastard', 'retard', 'nazi', 'hitler', 'dick', 'fag', 'dildo', 'horny', 'nude',
    'naked', 'motherf', 'stfu', 'wtf', 'jerkof', 'testic', 'scrot', 'semen', 'erect', 'orgasm', 'kilyourself', 'kilurself'];
  const BAD_WORDS = ['ass', 'asshole', 'arse', 'rape', 'raped', 'rapist', 'cock', 'cum', 'tit', 'tits', 'titty', 'hoe', 'hoes',
    'kys', 'sex', 'sexy', 'boob', 'boobs', 'anal', 'anus', 'butthole', 'damn', 'crap', 'piss', 'prick', 'bollocks', 'bugger'];
  const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i', '|': 'i' };
  const squash = (w) => w.replace(/(.)\1+/g, '$1');
  function matchesAt(text, word, i) {
    for (let k = 0; k < word.length; k++) { const c = text[i + k]; if (c !== word[k] && c !== '*') return false; }
    return true;
  }
  function hasBadWord(name) {
    const low = [...name.toLowerCase()].map((c) => LEET[c] || c).join('');
    const squished = squash(low.replace(/[^a-z*]/g, ''));
    for (const w of BAD_ANYWHERE) {
      const sw = squash(w);
      for (let i = 0; i + sw.length <= squished.length; i++) if (matchesAt(squished, sw, i)) return true;
    }
    const words = low.split(/[^a-z*]+/).filter(Boolean);
    return words.some((w) => BAD_WORDS.includes(w) || BAD_WORDS.includes(squash(w)) || BAD_WORDS.some((b) => b.length === w.length && matchesAt(w, b, 0) && w.includes('*') && w.replace(/\*/g, '').length));
  }

  function nameProblem(name) {
    const n = cleanName(name);
    if (!n) return 'Give your level a name first';
    if (n.length > 24) return 'That name is too long (24 letters max)';
    if (hasBadWord(n)) return 'That name has a word that isn\'t allowed. Try another name';
    return null;
  }

  function loadLevels(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { return []; }
    if (!Array.isArray(data)) return [];
    return data.filter(validLevel).map(clean);
  }

  function saveLevels(levels) { return JSON.stringify(levels); }

  return { TEMPLE, PAINT, SAVE_KEY, WORLD_NAMES, PACKED_LENGTH, CODE_RE, newLevel, getCell, setCell, find, checkLevel, loadLevels,
    saveLevels, validLevel, packLevel, unpackLevel, cleanName, nameProblem };
});
