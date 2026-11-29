// Ruin Run drawing shared by the maker and the game:
// the two "old temple wall art" paintings (2D canvas) and the 3D temple (three.js).
(function (root) {
  const SAND = '#dcbc84', SAND_DARK = '#c9a46a', INK = '#2b1a10', TERRA = '#b4532a', OCHRE = '#d8962e',
    GOLD = '#f2c641', TEAL = '#2f8f8a';

  // a cheap repeatable "random" so the sandstone speckles don't flicker
  function hash(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  function drawBackground(ctx, w, h, ts) {
    ctx.fillStyle = SAND; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 90; i++) {
      ctx.fillStyle = hash(i, 7) < 0.5 ? '#0000000f' : '#ffffff18';
      ctx.fillRect(Math.floor(hash(i, 1) * w), Math.floor(hash(i, 2) * h), 2, 2);
    }
    // painted bands at top like temple friezes
    ctx.fillStyle = TERRA; ctx.fillRect(0, 0, w, Math.max(2, ts * 0.18));
    ctx.fillStyle = TEAL; ctx.fillRect(0, ts * 0.18, w, Math.max(1, ts * 0.08));
  }

  function drawTile(ctx, ch, x, y, ts, c, r) {
    if (ch === 'W') {
      ctx.fillStyle = SAND_DARK; ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#a8794a'; ctx.fillRect(x, y + ts - 2, ts, 2); ctx.fillRect(x + ts - 2, y, 2, ts);
      ctx.fillStyle = '#e9d0a0'; ctx.fillRect(x, y, ts, 1.5);
      // a little carved mark on some blocks
      const k = hash(c, r);
      ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = Math.max(1, ts / 14);
      ctx.beginPath();
      if (k < 0.2) { ctx.arc(x + ts / 2, y + ts / 2, ts * 0.2, 0, 7); }
      else if (k < 0.35) { ctx.moveTo(x + ts * 0.3, y + ts * 0.7); ctx.lineTo(x + ts * 0.5, y + ts * 0.3); ctx.lineTo(x + ts * 0.7, y + ts * 0.7); }
      else if (k < 0.45) { ctx.moveTo(x + ts * 0.25, y + ts * 0.5); ctx.lineTo(x + ts * 0.75, y + ts * 0.5); ctx.moveTo(x + ts * 0.5, y + ts * 0.25); ctx.lineTo(x + ts * 0.5, y + ts * 0.75); }
      ctx.stroke();
    } else if (ch === 'S') {
      ctx.fillStyle = INK;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * ts / 3, y + ts); ctx.lineTo(x + (i + 0.5) * ts / 3, y + ts * 0.35); ctx.lineTo(x + (i + 1) * ts / 3, y + ts);
        ctx.fill();
      }
      ctx.fillStyle = TERRA;
      for (let i = 0; i < 3; i++) ctx.fillRect(x + (i + 0.5) * ts / 3 - 1, y + ts * 0.35, 2, ts * 0.15);
    } else if (ch === 'O') {
      ctx.fillStyle = OCHRE; ctx.fillRect(x, y, ts, ts * 0.28);
      ctx.fillStyle = INK; ctx.fillRect(x, y + ts * 0.28, ts, Math.max(1, ts * 0.06));
      ctx.fillStyle = TEAL;
      ctx.beginPath(); ctx.arc(x + ts / 2, y + ts * 0.14, ts * 0.08, 0, 7); ctx.fill();
    } else if (ch === 'P') {
      ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = Math.max(1, ts / 12); ctx.setLineDash([3, 3]);
      ctx.strokeRect(x + ts * 0.15, y + ts * 0.05, ts * 0.7, ts * 0.9); ctx.setLineDash([]);
    } else if (ch === 'E') {
      // golden sun disk with rays
      ctx.fillStyle = GOLD; ctx.strokeStyle = OCHRE; ctx.lineWidth = Math.max(1, ts / 12);
      ctx.beginPath(); ctx.arc(x + ts / 2, y + ts / 2, ts * 0.28, 0, 7); ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.beginPath(); ctx.moveTo(x + ts / 2 + Math.cos(a) * ts * 0.33, y + ts / 2 + Math.sin(a) * ts * 0.33);
        ctx.lineTo(x + ts / 2 + Math.cos(a) * ts * 0.48, y + ts / 2 + Math.sin(a) * ts * 0.48); ctx.stroke();
      }
    }
  }

  // Runner like a figure in temple wall art: black profile, terracotta kilt, gold collar.
  // px = middle of the feet, py = feet line (canvas pixels).
  function drawRunner(ctx, px, py, ts, opts) {
    opts = opts || {};
    const f = opts.facing === -1 ? -1 : 1;
    const s = ts * 0.9; // figure height in pixels
    const swing = Math.sin(opts.phase || 0) * 0.35 * (opts.moving ? 1 : 0);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(f, 1);
    if (opts.done) { ctx.shadowColor = GOLD; ctx.shadowBlur = ts * 0.8; }
    ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, s * 0.1);
    const hipY = -s * 0.42, shY = -s * 0.75;
    // legs
    ctx.beginPath();
    ctx.moveTo(0, hipY); ctx.lineTo(Math.sin(swing) * s * 0.42, 0);
    ctx.moveTo(0, hipY); ctx.lineTo(-Math.sin(swing) * s * 0.42, 0);
    // body and arms
    ctx.moveTo(0, hipY); ctx.lineTo(0, shY);
    ctx.moveTo(0, shY + s * 0.04); ctx.lineTo(-Math.sin(swing) * s * 0.3, shY + s * 0.28);
    ctx.moveTo(0, shY + s * 0.04); ctx.lineTo(s * 0.25 + Math.sin(swing) * s * 0.1, shY + s * 0.2);
    ctx.stroke();
    // kilt
    ctx.fillStyle = opts.done ? GOLD : TERRA;
    ctx.beginPath(); ctx.moveTo(-s * 0.12, hipY - s * 0.04); ctx.lineTo(s * 0.14, hipY - s * 0.04);
    ctx.lineTo(s * 0.2, hipY + s * 0.16); ctx.lineTo(-s * 0.16, hipY + s * 0.16); ctx.fill();
    // collar
    ctx.fillStyle = GOLD; ctx.fillRect(-s * 0.1, shY - s * 0.02, s * 0.2, s * 0.06);
    // head with the big painted eye
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(s * 0.03, shY - s * 0.14, s * 0.11, s * 0.13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * 0.07, shY - s * 0.15, s * 0.04, s * 0.022, 0, 0, 7); ctx.fill();
    ctx.restore();
  }

  // Draw a whole painting. rows: 12 strings of 40 chars. ts: tile size in pixels.
  function drawPainting(ctx, rows, ts, opts) {
    opts = opts || {};
    const H = rows.length, W = rows[0].length;
    drawBackground(ctx, W * ts, H * ts, ts);
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const ch = rows[r][c];
      if (ch === 'P' && opts.hideStart) continue;
      if (ch !== '.') drawTile(ctx, ch, c * ts, r * ts, ts, c, r);
    }
    if (opts.grid) {
      ctx.strokeStyle = '#0000001c'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c <= W; c++) { ctx.moveTo(c * ts + 0.5, 0); ctx.lineTo(c * ts + 0.5, H * ts); }
      for (let r = 0; r <= H; r++) { ctx.moveTo(0, r * ts + 0.5); ctx.lineTo(W * ts, r * ts + 0.5); }
      ctx.stroke();
    }
    if (opts.runner) {
      const b = opts.runner;
      drawRunner(ctx, b.x * ts, (H - b.y) * ts, ts, opts.runnerLook);
    }
    // painted border
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, ts * 0.15);
    ctx.strokeRect(0, 0, W * ts, H * ts);
  }

  // ---------- 3D temple ----------
  function stoneTexture(THREE) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#b89a6c'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 300; i++) { g.fillStyle = hash(i, 3) < 0.5 ? '#00000014' : '#ffffff14'; g.fillRect(hash(i, 4) * 64, hash(i, 5) * 64, 2, 2); }
    g.fillStyle = '#7a5c3a'; g.fillRect(0, 0, 64, 3); g.fillRect(0, 0, 3, 64); g.fillRect(0, 31, 64, 2); g.fillRect(31, 0, 2, 31);
    g.strokeStyle = '#6e4f2e'; g.lineWidth = 2; g.beginPath(); g.arc(16, 48, 6, 0, 7); g.moveTo(42, 54); g.lineTo(48, 42); g.lineTo(54, 54); g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter;
    return t;
  }

  // Build a THREE.Group for the temple. Data (x, y, z) → three (x, y, -z), so +z (forward) goes away from the camera.
  function buildTemple(THREE, temple, opts) {
    opts = opts || {};
    const group = new THREE.Group();
    const cells = { B: [], S: [], O: [], D: [], P: [] };
    for (let y = 0; y < temple.length; y++) for (let z = 0; z < temple[y].length; z++) for (let x = 0; x < temple[y][z].length; x++) {
      const ch = temple[y][z][x];
      if (cells[ch]) cells[ch].push([x, y, z]);
    }
    const m = new THREE.Matrix4();
    const place = (list, geo, mat, fn) => {
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((p, i) => { fn(m, p, i); mesh.setMatrixAt(i, m); });
      mesh.instanceMatrix.needsUpdate = true;
      group.add(mesh);
      return mesh;
    };
    const blockMat = new THREE.MeshLambertMaterial({ map: stoneTexture(THREE) });
    const blocks = place(cells.B, new THREE.BoxGeometry(1, 1, 1), blockMat, (mm, [x, y, z]) => mm.makeTranslation(x + 0.5, y + 0.5, -(z + 0.5)));
    if (blocks && blocks.setColorAt) {
      const col = new THREE.Color();
      cells.B.forEach(([x, y, z], i) => { const k = 0.82 + hash(x * 31 + z, y) * 0.22; col.setRGB(k, k * 0.97, k * 0.92); blocks.setColorAt(i, col); });
      if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
    }
    // spikes: 4 dark cones per cell
    const spikeList = [];
    cells.S.forEach(([x, y, z]) => { for (const [ox, oz] of [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]]) spikeList.push([x + ox, y, z + oz]); });
    place(spikeList, new THREE.ConeGeometry(0.2, 0.6, 6), new THREE.MeshLambertMaterial({ color: 0x3a2a22 }),
      (mm, [x, y, z]) => mm.makeTranslation(x, y + 0.3, -z));
    // one-way: thin golden ledge at the top of the cell
    place(cells.O, new THREE.BoxGeometry(1, 0.14, 1), new THREE.MeshLambertMaterial({ color: 0xd8962e, transparent: true, opacity: 0.85 }),
      (mm, [x, y, z]) => mm.makeTranslation(x + 0.5, y + 0.93, -(z + 0.5)));
    // door: gold frame with a glowing opening, 2 tall
    cells.D.forEach(([x, y, z]) => {
      const door = new THREE.Group();
      const gold = new THREE.MeshLambertMaterial({ color: 0xf2c641, emissive: 0x553300 });
      const post = new THREE.BoxGeometry(0.16, 1.9, 0.3);
      const l = new THREE.Mesh(post, gold); l.position.set(-0.42, 0.95, 0); door.add(l);
      const r = new THREE.Mesh(post, gold); r.position.set(0.42, 0.95, 0); door.add(r);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 0.34), gold); top.position.set(0, 1.95, 0); door.add(top);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.85), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
      glow.position.set(0, 0.93, 0); door.add(glow);
      door.position.set(x + 0.5, y, -(z + 0.5));
      group.add(door);
      group.userData.doorGlow = glow;
    });
    if (opts.showStart) {
      place(cells.P, new THREE.CylinderGeometry(0.4, 0.4, 0.04, 16), new THREE.MeshBasicMaterial({ color: 0x2f8f8a }),
        (mm, [x, y, z]) => mm.makeTranslation(x + 0.5, y + 0.02, -(z + 0.5)));
    }
    return group;
  }

  // A little explorer: khaki body, brown hat. Feet at y=0, facing -z (three) = forward.
  function buildExplorer(THREE) {
    const g = new THREE.Group();
    const khaki = new THREE.MeshLambertMaterial({ color: 0xc8a96a });
    const skin = new THREE.MeshLambertMaterial({ color: 0xe0b48a });
    const brown = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
    const legGeo = new THREE.BoxGeometry(0.16, 0.38, 0.16);
    const legL = new THREE.Mesh(legGeo, brown); legL.position.set(-0.1, 0.19, 0); g.add(legL);
    const legR = new THREE.Mesh(legGeo, brown); legR.position.set(0.1, 0.19, 0); g.add(legR);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.26), khaki); body.position.y = 0.55; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.26), skin); head.position.y = 0.86; g.add(head);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 16), brown); brim.position.y = 1.0; g.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.14, 16), brown); crown.position.y = 1.08; g.add(crown);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.14), brown); pack.position.set(0, 0.56, 0.19); g.add(pack);
    g.userData.legs = [legL, legR];
    return g;
  }

  root.RuinArt = { drawPainting, drawRunner, drawTile, buildTemple, buildExplorer, COLORS: { SAND, INK, TERRA, OCHRE, GOLD, TEAL } };
})(typeof self !== 'undefined' ? self : this);
