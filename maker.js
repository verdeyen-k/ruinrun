// Ruin Run level maker.
(function () {
  const L = window.RuinLevel, A = window.RuinArt;
  const $ = (id) => document.getElementById(id);

  let levels = L.loadLevels(localStorage.getItem(L.SAVE_KEY));
  let cur = 0;
  let tab = 'temple';
  let layer = 1;
  let tool = { temple: 'B', left: 'W', right: 'W' };
  let undo = [];
  if (!levels.length) levels.push(L.newLevel());
  const want = parseInt(new URLSearchParams(location.search).get('edit'), 10);
  if (want >= 0 && want < levels.length) cur = want;

  const TOOLS = {
    temple: [['B', '🧱 Block'], ['S', '🔺 Spikes'], ['O', '➖ One-way'], ['P', '🟢 Start'], ['D', '🚪 Door'], ['.', '🧽 Eraser']],
    left: [['W', '🧱 Wall'], ['S', '🔺 Spikes'], ['O', '➖ One-way'], ['P', '🟢 Start'], ['E', '☀️ End'], ['.', '🧽 Eraser']],
  };
  TOOLS.right = TOOLS.left;
  const TABS = [['temple', '🏛 Temple'], ['left', '🖼 Left painting'], ['right', '🖼 Right painting']];

  function level() { return levels[cur]; }
  function save() { localStorage.setItem(L.SAVE_KEY, L.saveLevels(levels)); }
  function say(t) { $('msg').textContent = t || ''; }

  // ---------- level list ----------
  function drawList() {
    const box = $('levels'); box.innerHTML = '';
    levels.forEach((lv, i) => {
      const b = document.createElement('button');
      b.className = 'btn lvl' + (i === cur ? ' on' : '');
      b.textContent = (lv.beaten ? '✅ ' : '') + (lv.name || 'Untitled level ' + (i + 1));
      b.onclick = () => { cur = i; undo = []; refreshAll(); };
      box.appendChild(b);
    });
    $('name').value = level().name;
    drawPost();
  }

  // ---------- posting ----------
  let posting = false;
  function drawPost() {
    const lv = level(), b = $('postBtn'), m = $('postMsg');
    b.disabled = posting || !lv.beaten;
    b.style.opacity = b.disabled ? 0.45 : 1;
    if (posting) m.textContent = 'Posting…';
    else if (lv.posted && lv.beaten) m.textContent = '🌍 Posted! Code: ' + lv.posted + '. Change it and beat it again to post a new version.';
    else if (!lv.beaten) m.textContent = 'Beat your level in ▶ Test to get a ✅. Then you can post it for everyone.' + (lv.posted ? ' (Your old version is still posted as ' + lv.posted + '.)' : '');
    else m.textContent = 'Ready to post! Everyone on the website will be able to play it, and posted levels can\'t be changed.';
  }
  $('postBtn').onclick = async () => {
    const lv = level();
    if (lv.posted && lv.beaten) { say('This version is already posted as ' + lv.posted + '.'); return; }
    const problem = L.nameProblem(lv.name);
    if (problem) { say(problem + '.'); $('name').focus(); return; }
    if (!window.RuinOnline || !RuinOnline.available()) { say("Can't reach the level server."); return; }
    if (!confirm('Post "' + L.cleanName(lv.name) + '" for everyone? Posted levels can\'t be changed.')) return;
    posting = true; drawPost();
    try {
      const code = await RuinOnline.post(lv);
      lv.posted = code; save(); say('');
    } catch (e) { say(e.message); }
    posting = false; drawList();
  };
  $('newBtn').onclick = () => { levels.push(L.newLevel()); cur = levels.length - 1; undo = []; save(); refreshAll(); };
  $('name').oninput = () => { level().name = $('name').value.slice(0, 24); save(); drawList(); $('name').focus(); };
  $('delBtn').onclick = () => {
    if (!confirm('Delete "' + (level().name || 'this level') + '"?')) return;
    levels.splice(cur, 1);
    if (!levels.length) levels.push(L.newLevel());
    cur = Math.min(cur, levels.length - 1); undo = []; save(); refreshAll();
  };
  $('testBtn').onclick = () => {
    const r = L.checkLevel(level());
    if (!r.ok) { say('Not ready: ' + r.problems.join(', ') + '.'); return; }
    save();
    location.href = 'index.html?test=' + cur;
  };
  function pushUndo() {
    undo.push(JSON.stringify(level()));
    if (undo.length > 100) undo.shift();
  }
  function doUndo() {
    if (!undo.length) return;
    levels[cur] = JSON.parse(undo.pop()); save(); refreshAll();
  }
  $('undoBtn').onclick = doUndo;
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && document.activeElement !== $('name')) { e.preventDefault(); doUndo(); }
  });

  // ---------- tabs and tools ----------
  function drawTabs() {
    const t = $('tabs'); t.innerHTML = '';
    for (const [id, label] of TABS) {
      const b = document.createElement('button');
      b.className = 'btn' + (tab === id ? ' on' : ''); b.textContent = label;
      b.onclick = () => { tab = id; refreshAll(); };
      t.appendChild(b);
    }
    const tl = $('tools'); tl.innerHTML = '';
    for (const [ch, label] of TOOLS[tab]) {
      const b = document.createElement('button');
      b.className = 'btn' + (tool[tab] === ch ? ' on' : ''); b.textContent = label;
      b.onclick = () => { tool[tab] = ch; drawTabs(); };
      tl.appendChild(b);
    }
  }

  // ---------- grids ----------
  const CELL = 30;     // temple top-down cell
  const TS = 22;       // painting tile
  let gridCanvas = null;

  function buildArea() {
    const area = $('area'); area.innerHTML = '';
    if (tab === 'temple') {
      const layers = document.createElement('div'); layers.className = 'row'; layers.style.marginBottom = '8px';
      layers.innerHTML = '<span class="muted">Layer:</span>';
      for (let y = 0; y < L.TEMPLE.H; y++) {
        const b = document.createElement('button');
        b.className = 'btn' + (layer === y ? ' on' : '');
        b.textContent = y === 0 ? 'Floor' : String(y);
        b.onclick = () => { layer = y; buildArea(); };
        layers.appendChild(b);
      }
      area.appendChild(layers);
      const row = document.createElement('div'); row.className = 'templeArea';
      const left = document.createElement('div');
      gridCanvas = document.createElement('canvas'); gridCanvas.className = 'grid';
      gridCanvas.width = L.TEMPLE.W * CELL; gridCanvas.height = L.TEMPLE.D * CELL;
      left.appendChild(gridCanvas);
      const tip = document.createElement('div'); tip.className = 'compass';
      tip.textContent = 'Seen from above. Up = forward (W, moves the right painting). Right = D (moves the left painting). Faded = the layer below.';
      left.appendChild(tip);
      row.appendChild(left);
      const pv = document.createElement('div');
      pv.innerHTML = '<div class="muted">3D peek</div>';
      pv.appendChild(previewCanvas());
      row.appendChild(pv);
      area.appendChild(row);
    } else {
      gridCanvas = document.createElement('canvas'); gridCanvas.className = 'grid';
      gridCanvas.width = L.PAINT.W * TS; gridCanvas.height = L.PAINT.H * TS;
      area.appendChild(gridCanvas);
      const tip = document.createElement('div'); tip.className = 'compass';
      tip.textContent = tab === 'left' ? 'This runner moves when the explorer walks left/right (A/D).'
        : 'This runner moves when the explorer walks forward/back (W/S). Forward = right.';
      area.appendChild(tip);
    }
    hookGrid();
    drawGrid();
  }

  const TEMPLE_COL = { B: '#b89a6c', S: '#3a2a22', O: '#d8962e', P: '#3fb3ad', D: '#f2c641' };
  function drawTempleCell(g, ch, px, py, alpha) {
    g.globalAlpha = alpha;
    g.fillStyle = TEMPLE_COL[ch];
    if (ch === 'B') { g.fillRect(px, py, CELL, CELL); g.strokeStyle = '#7a5c3a'; g.lineWidth = 2; g.strokeRect(px + 1, py + 1, CELL - 2, CELL - 2); }
    else if (ch === 'S') {
      g.fillStyle = '#5a463a'; g.fillRect(px, py, CELL, CELL);
      g.fillStyle = '#1a100a';
      for (const [ox, oy] of [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]]) {
        g.beginPath(); g.moveTo(px + ox * CELL, py + (oy - 0.2) * CELL); g.lineTo(px + (ox + 0.18) * CELL, py + (oy + 0.17) * CELL);
        g.lineTo(px + (ox - 0.18) * CELL, py + (oy + 0.17) * CELL); g.fill();
      }
    } else if (ch === 'O') { g.fillRect(px + 2, py + 2, CELL - 4, CELL - 4); g.fillStyle = '#0004'; g.fillRect(px + 2, py + CELL / 2 - 1, CELL - 4, 2); }
    else if (ch === 'P') { g.beginPath(); g.arc(px + CELL / 2, py + CELL / 2, CELL * 0.36, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 14px Fredoka'; g.textAlign = 'center'; g.fillText('S', px + CELL / 2, py + CELL / 2 + 5); }
    else if (ch === 'D') { g.fillRect(px + 4, py + 3, CELL - 8, CELL - 6); g.fillStyle = '#fff3c0'; g.fillRect(px + 9, py + 7, CELL - 18, CELL - 10); }
    g.globalAlpha = 1;
  }

  function drawGrid() {
    const g = gridCanvas.getContext('2d');
    const lv = level();
    if (tab === 'temple') {
      g.fillStyle = '#120c08'; g.fillRect(0, 0, gridCanvas.width, gridCanvas.height);
      for (let z = 0; z < L.TEMPLE.D; z++) for (let x = 0; x < L.TEMPLE.W; x++) {
        const px = x * CELL, py = (L.TEMPLE.D - 1 - z) * CELL;
        const here = lv.temple[layer][z][x];
        if (here !== '.') { drawTempleCell(g, here, px, py, 1); continue; }
        for (let y = layer - 1; y >= 0; y--) {
          const ch = lv.temple[y][z][x];
          if (ch !== '.') { drawTempleCell(g, ch, px, py, 0.28); break; }
        }
      }
      g.strokeStyle = '#ffffff18'; g.lineWidth = 1; g.beginPath();
      for (let i = 0; i <= 16; i++) { g.moveTo(i * CELL + 0.5, 0); g.lineTo(i * CELL + 0.5, 16 * CELL); g.moveTo(0, i * CELL + 0.5); g.lineTo(16 * CELL, i * CELL + 0.5); }
      g.stroke();
      schedulePreview();
    } else {
      A.drawPainting(g, lv[tab], TS, { grid: true });
    }
  }

  function cellAt(e) {
    const r = gridCanvas.getBoundingClientRect();
    const sx = (e.clientX - r.left) * gridCanvas.width / r.width;
    const sy = (e.clientY - r.top) * gridCanvas.height / r.height;
    if (tab === 'temple') return { x: Math.floor(sx / CELL), y: layer, z: L.TEMPLE.D - 1 - Math.floor(sy / CELL) };
    return { c: Math.floor(sx / TS), r: Math.floor(sy / TS) };
  }

  function paintAt(e) {
    const p = cellAt(e);
    const lv = level();
    const ch = tool[tab];
    if (L.getCell(lv, tab, p) === ch) return;
    const wasBeaten = lv.beaten;
    L.setCell(lv, tab, p, ch);
    if (wasBeaten) drawList();
    save(); drawGrid(); say('');
  }

  function hookGrid() {
    let down = false;
    gridCanvas.addEventListener('pointerdown', (e) => {
      down = true; gridCanvas.setPointerCapture(e.pointerId); pushUndo(); paintAt(e);
    });
    gridCanvas.addEventListener('pointermove', (e) => {
      if (!down) return;
      const ch = tool[tab];
      if (ch === 'P' || ch === 'D' || ch === 'E') return; // one of each: no dragging
      paintAt(e);
    });
    const up = () => { down = false; };
    gridCanvas.addEventListener('pointerup', up);
    gridCanvas.addEventListener('pointercancel', up);
  }

  // ---------- 3D peek ----------
  let renderer = null, scene = null, camera = null, templeGroup = null, previewDirty = true;
  function previewCanvas() {
    if (!window.THREE) { const d = document.createElement('div'); d.className = 'muted'; d.textContent = '(3D needs the internet)'; return d; }
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(300, 300);
      renderer.domElement.id = 'preview';
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x120c08);
      scene.add(new THREE.HemisphereLight(0xffe2b0, 0x302010, 1.0));
      const sun = new THREE.DirectionalLight(0xffffff, 0.5); sun.position.set(5, 10, 3); scene.add(sun);
      camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      requestAnimationFrame(spin);
    }
    previewDirty = true;
    return renderer.domElement;
  }
  function schedulePreview() { previewDirty = true; }
  function spin(t) {
    requestAnimationFrame(spin);
    if (tab !== 'temple' || !renderer) return;
    if (previewDirty) {
      if (templeGroup) scene.remove(templeGroup);
      templeGroup = A.buildTemple(THREE, level().temple, { showStart: true });
      scene.add(templeGroup);
      previewDirty = false;
    }
    const a = t / 6000;
    camera.position.set(8 + Math.sin(a) * 17, 15, -8 + Math.cos(a) * 17);
    camera.lookAt(8, 1, -8);
    renderer.render(scene, camera);
  }

  function refreshAll() { drawList(); drawTabs(); buildArea(); }
  refreshAll();
  window.RuinMaker = { levels: () => levels, select: (i) => { cur = i; refreshAll(); }, setTab: (t) => { tab = t; refreshAll(); } };
})();
