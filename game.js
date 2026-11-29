// Ruin Run: home screen and playing a level.
(function () {
  const L = window.RuinLevel, P = window.RuinPhysics, A = window.RuinArt;
  const $ = (id) => document.getElementById(id);

  let levels = L.loadLevels(localStorage.getItem(L.SAVE_KEY));
  let run = null, playing = -1, testMode = false, online = null, last = 0;
  const keys = {};
  const stick = { x: 0, y: 0 };
  let touchJump = false;
  const look = { left: { facing: 1, phase: 0, moving: false }, right: { facing: 1, phase: 0, moving: false } };

  // ---------- home ----------
  function showHome() {
    $('play').style.display = 'none'; $('home').style.display = '';
    levels = L.loadLevels(localStorage.getItem(L.SAVE_KEY));
    const box = $('myLevels'); box.innerHTML = '';
    loadEveryone();
    if (!levels.length) { box.innerHTML = '<p class="muted">No levels yet! Make one in the level maker.</p>'; return; }
    levels.forEach((lv, i) => {
      const row = document.createElement('div'); row.className = 'lv';
      const nm = document.createElement('span'); nm.className = 'nm';
      nm.textContent = (lv.beaten ? '✅ ' : '') + (lv.name || 'Untitled level ' + (i + 1));
      row.appendChild(nm);
      const ok = L.checkLevel(lv).ok;
      const play = document.createElement('button'); play.className = 'btn'; play.textContent = '▶ Play';
      play.disabled = !ok; if (!ok) play.title = 'Not finished yet';
      play.onclick = () => startLevel(i, false);
      const edit = document.createElement('a'); edit.className = 'btn'; edit.textContent = '✏ Edit'; edit.href = 'maker.html?edit=' + i;
      row.appendChild(play); row.appendChild(edit);
      box.appendChild(row);
    });
  }

  // ---------- everyone's levels ----------
  function onlineRow(e) {
    const row = document.createElement('div'); row.className = 'lv';
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = e.name; // textContent: names are never HTML
    const cd = document.createElement('span'); cd.className = 'muted'; cd.textContent = e.code;
    const play = document.createElement('button'); play.className = 'btn'; play.textContent = '▶ Play';
    play.onclick = () => startOnline(e);
    row.appendChild(nm); row.appendChild(cd); row.appendChild(play);
    return row;
  }
  async function loadEveryone() {
    const box = $('everyone');
    if (!window.RuinOnline || !RuinOnline.available()) { box.innerHTML = '<p class="muted">Can\'t reach the level server.</p>'; return; }
    box.innerHTML = '<p class="muted">Loading…</p>';
    try {
      const list = await RuinOnline.newest(30);
      box.innerHTML = '';
      if (!list.length) box.innerHTML = '<p class="muted">No posted levels yet. Be the first! Beat your level in the maker and press 🌍 Post.</p>';
      for (const e of list) box.appendChild(onlineRow(e));
    } catch (err) { box.innerHTML = ''; const p = document.createElement('p'); p.className = 'muted'; p.textContent = err.message; box.appendChild(p); }
  }
  async function playCode(code) {
    const msg = $('codeMsg'); msg.textContent = '';
    if (!window.RuinOnline || !RuinOnline.available()) { msg.textContent = 'Can\'t reach the level server.'; return; }
    try {
      const e = await RuinOnline.get(code);
      if (!e) { msg.textContent = 'No level with that code.'; return; }
      startOnline(e);
    } catch (err) { msg.textContent = err.message; }
  }
  $('codeBtn').onclick = () => playCode($('codeIn').value);
  $('codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') playCode($('codeIn').value); });

  // ---------- 3D ----------
  let renderer = null, scene = null, camera = null, templeGroup = null, explorer = null, lantern = null;
  const camPos = { x: 0, y: 0, z: 0 };
  function setup3D() {
    if (!window.THREE) { $('no3d').style.display = 'grid'; return; }
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ antialias: true });
      $('view').insertBefore(renderer.domElement, $('view').firstChild);
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x120c08);
      scene.fog = new THREE.Fog(0x120c08, 10, 26);
      scene.add(new THREE.HemisphereLight(0xffd9a0, 0x2a1a0e, 0.75));
      lantern = new THREE.PointLight(0xffb860, 1.1, 14, 1.5);
      scene.add(lantern);
      camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
      explorer = A.buildExplorer(THREE);
      scene.add(explorer);
    }
    if (templeGroup) scene.remove(templeGroup);
    templeGroup = A.buildTemple(THREE, run.level.temple);
    scene.add(templeGroup);
    const e = run.explorer;
    camPos.x = e.x; camPos.y = e.y + 4.2; camPos.z = -e.z + 5.2;
    resize();
  }

  function draw3D(t, walking) {
    if (!renderer) return;
    const e = run.explorer;
    explorer.position.set(e.x, e.y, -e.z);
    const [lg, rg] = explorer.userData.legs;
    const sw = walking ? Math.sin(t / 90) * 0.5 : 0;
    lg.rotation.x = sw; rg.rotation.x = -sw;
    lantern.position.set(e.x, e.y + 2.2, -e.z + 0.8);
    // camera behind, never turning; it eases after the explorer
    const k = 0.12;
    camPos.x += (e.x - camPos.x) * k;
    camPos.y += (e.y + 4.2 - camPos.y) * k;
    camPos.z += (-e.z + 5.2 - camPos.z) * k;
    camera.position.set(camPos.x, camPos.y, camPos.z);
    camera.lookAt(camPos.x, camPos.y - 3.4, camPos.z - 5.2);
    const glow = templeGroup.userData.doorGlow;
    if (glow) glow.material.opacity = run.left.done && run.right.done ? 0.6 + Math.sin(t / 150) * 0.35 : 0.35;
    renderer.render(scene, camera);
  }

  // ---------- paintings ----------
  let tileSize = 10;
  function resize() {
    const wrap = $('wrapL');
    tileSize = Math.max(4, Math.floor(wrap.clientWidth * (window.devicePixelRatio || 1) / L.PAINT.W));
    for (const id of ['leftPaint', 'rightPaint']) { $(id).width = L.PAINT.W * tileSize; $(id).height = L.PAINT.H * tileSize; }
    if (renderer) {
      const v = $('view');
      renderer.setPixelRatio(window.devicePixelRatio || 1);
      renderer.setSize(v.clientWidth, v.clientHeight);
      camera.aspect = v.clientWidth / Math.max(1, v.clientHeight);
      camera.updateProjectionMatrix();
    }
  }
  window.addEventListener('resize', () => { if (run) resize(); });

  function drawPaintings() {
    for (const side of ['left', 'right']) {
      const c = $(side === 'left' ? 'leftPaint' : 'rightPaint');
      const b = run[side];
      A.drawPainting(c.getContext('2d'), run.level[side], tileSize, {
        runner: b, hideStart: true, runnerLook: Object.assign({ done: b.done }, look[side]) });
    }
  }

  function flash(id) {
    const w = $(id); w.classList.add('flash');
    setTimeout(() => w.classList.remove('flash'), 300);
  }

  // ---------- playing ----------
  function startLevel(i, test) {
    levels = L.loadLevels(localStorage.getItem(L.SAVE_KEY));
    const lv = levels[i];
    if (!lv || !L.checkLevel(lv).ok) { showHome(); return; }
    playing = i; testMode = test; online = null;
    begin(lv);
  }
  function startOnline(e) {
    playing = -1; testMode = false; online = e;
    begin(e.level);
  }
  function restart() { if (online) startOnline(online); else startLevel(playing, testMode); }

  function begin(lv) {
    run = P.newRun(lv);
    $('home').style.display = 'none'; $('play').style.display = 'flex';
    $('winMsg').style.display = 'none';
    const touchy = 'ontouchstart' in window || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
    for (const el of document.querySelectorAll('.touch')) el.style.display = touchy ? 'block' : 'none';
    if (touchy) $('tJump').style.display = 'grid';
    setup3D();
    resize();
    last = performance.now();
  }

  function input() {
    let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
    let mz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
    mx = Math.max(-1, Math.min(1, mx)); mz = Math.max(-1, Math.min(1, mz));
    return { mx, mz, jump: !!(keys.Space || touchJump) };
  }

  function fmt(t) { const s = Math.floor(t); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function frame(t) {
    requestAnimationFrame(frame);
    if (!run) return;
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    const before = { e: run.explorer, l: run.left, r: run.right, lx: run.left.x, rx: run.right.x, ex: run.explorer.x, ez: run.explorer.z };
    if (!run.won) {
      P.stepRun(run, input(), dt);
      if (run.left !== before.l) flash('wrapL');
      if (run.right !== before.r) flash('wrapR');
      for (const [side, ox] of [['left', before.lx], ['right', before.rx]]) {
        const b = run[side], d = b.x - ox;
        look[side].moving = Math.abs(d) > 1e-4 && !b.done && run[side] === before[side[0]];
        if (look[side].moving) { look[side].facing = d > 0 ? 1 : -1; look[side].phase += Math.abs(d) * 2.2; }
      }
      if (run.won) win();
    }
    $('hud').textContent = '⏱ ' + fmt(run.time) + (run.left.done ? '  ☀️' : '') + (run.right.done ? '  ☀️' : '');
    const walking = Math.abs(run.explorer.x - before.ex) + Math.abs(run.explorer.z - before.ez) > 1e-4;
    if (walking && explorer) {
      const dx = run.explorer.x - before.ex, dz = run.explorer.z - before.ez;
      explorer.rotation.y = Math.atan2(-dx, dz);
    }
    drawPaintings();
    draw3D(t, walking);
  }

  function win() {
    const m = $('winMsg');
    let extra = '';
    if (testMode) {
      const all = L.loadLevels(localStorage.getItem(L.SAVE_KEY));
      if (all[playing]) { all[playing].beaten = true; localStorage.setItem(L.SAVE_KEY, L.saveLevels(all)); }
      extra = '<p>✅ You beat your own level! Now you can 🌍 Post it in the maker.</p>';
    }
    m.innerHTML = '<h2>🏆 You escaped!</h2><p>Time: ' + fmt(run.time) + '</p>' + extra +
      (online ? '<p class="muted">Level code: ' + online.code + '</p>' : '') +
      '<button class="btn" id="againBtn">🔄 Play again</button> ' +
      (testMode ? '<a class="btn" href="maker.html?edit=' + playing + '">🛠 Back to the maker</a>' : '<button class="btn" id="homeBtn">🏠 Home</button>');
    m.style.display = 'block';
    $('againBtn').onclick = restart;
    if ($('homeBtn')) $('homeBtn').onclick = quit;
  }

  function quit() {
    if (testMode) { location.href = 'maker.html?edit=' + playing; return; }
    run = null; history.replaceState(null, '', 'index.html'); showHome();
  }
  $('quitBtn').onclick = quit;
  $('restartBtn').onclick = restart;

  // ---------- controls ----------
  window.addEventListener('keydown', (e) => {
    if (!run) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
    if (e.code === 'KeyR') restart();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  (function joystick() {
    const s = $('stick'), knob = $('knob');
    let id = null;
    const move = (e) => {
      const r = s.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
      const len = Math.hypot(x, y); if (len > 1) { x /= len; y /= len; }
      stick.x = Math.abs(x) > 0.2 ? x : 0; stick.y = Math.abs(y) > 0.2 ? y : 0;
      knob.style.transform = 'translate(' + x * 42 + 'px,' + y * 42 + 'px)';
    };
    s.addEventListener('pointerdown', (e) => { id = e.pointerId; s.setPointerCapture(id); move(e); });
    s.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
    const end = () => { id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
    const j = $('tJump');
    j.addEventListener('pointerdown', (e) => { e.preventDefault(); touchJump = true; });
    j.addEventListener('pointerup', () => { touchJump = false; });
    j.addEventListener('pointercancel', () => { touchJump = false; });
  })();

  // ---------- start ----------
  const q = new URLSearchParams(location.search);
  const ti = parseInt(q.get('test'), 10);
  if (ti >= 0) startLevel(ti, true); else showHome();
  if (q.get('code')) playCode(q.get('code'));
  requestAnimationFrame(frame);
  window.RuinGame = { run: () => run, keys, start: startLevel, startOnline };
})();
