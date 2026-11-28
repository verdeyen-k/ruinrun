// Ruin Run movement: the 3D explorer and the two painting runners. No drawing here.
(function (root, factory) {
  const api = factory(typeof module === 'object' && module.exports ? require('./level.js') : root.RuinLevel);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RuinPhysics = api;
})(typeof self !== 'undefined' ? self : this, function (L) {
  const EPS = 1e-4;
  const R2 = { half: 0.3, tall: 0.9, gravity: 40, jump: 15, maxFall: 25 };
  const R3 = { half: 0.3, tall: 0.9, gravity: 25, jump: 9, maxFall: 20, speed: 4 };
  const SCALE = L.PAINT.W / L.TEMPLE.W; // 2.5 painting tiles per temple block
  const TOUCH = 0.1; // spikes/end/door must overlap a bit, not just brush

  // ---------- 2D paintings (tile units, y up, feet at y) ----------
  function cell2D(rows, c, ty) {
    const H = rows.length;
    if (c < 0 || c >= rows[0].length) return 'W'; // the painting's sides are walls
    const r = H - 1 - ty;
    if (r < 0 || r >= H) return '.';
    return rows[r][c];
  }

  function tilesOver(lo, hi) {
    const out = [];
    for (let i = Math.floor(lo + EPS); i <= Math.floor(hi - EPS); i++) out.push(i);
    return out;
  }

  function move2D(rows, b, dx, jump, dt) {
    if (jump && b.onGround) { b.vy = R2.jump; b.onGround = false; }
    // sideways
    let nx = b.x + dx;
    const ys = tilesOver(b.y, b.y + R2.tall);
    if (dx > 0) {
      const c = Math.floor(nx + R2.half - EPS);
      if (ys.some((ty) => cell2D(rows, c, ty) === 'W')) nx = Math.min(nx, c - R2.half - EPS);
    } else if (dx < 0) {
      const c = Math.floor(nx - R2.half + EPS);
      if (ys.some((ty) => cell2D(rows, c, ty) === 'W')) nx = Math.max(nx, c + 1 + R2.half + EPS);
    }
    b.x = nx;
    // up and down
    b.vy = Math.max(b.vy - R2.gravity * dt, -R2.maxFall);
    const oldY = b.y;
    let ny = b.y + b.vy * dt;
    const xs = tilesOver(b.x - R2.half, b.x + R2.half);
    b.onGround = false;
    if (b.vy < 0) {
      const ty = Math.floor(ny);
      const land = xs.some((c) => {
        const ch = cell2D(rows, c, ty);
        return ch === 'W' || (ch === 'O' && oldY >= ty + 1 - EPS);
      });
      if (land) { ny = ty + 1; b.vy = 0; b.onGround = true; }
    } else if (b.vy > 0) {
      const ty = Math.floor(ny + R2.tall);
      if (xs.some((c) => cell2D(rows, c, ty) === 'W')) { ny = ty - R2.tall - EPS; b.vy = 0; }
    }
    b.y = ny;
    if (b.y < -1) return 'fell';
    return touching2D(rows, b);
  }

  function touching2D(rows, b) {
    const xs = tilesOver(b.x - R2.half + TOUCH, b.x + R2.half - TOUCH);
    const ys = tilesOver(b.y + TOUCH, b.y + R2.tall - TOUCH);
    let end = false;
    for (const c of xs) for (const ty of ys) {
      const ch = cell2D(rows, c, ty);
      if (ch === 'S') return 'spike';
      if (ch === 'E') end = true;
    }
    return end ? 'end' : null;
  }

  // ---------- 3D temple (block units, y up, feet at y, x/z centre) ----------
  function cell3D(t, x, y, z) {
    if (x < 0 || x >= L.TEMPLE.W || z < 0 || z >= L.TEMPLE.D) return 'B'; // outer walls
    if (y < 0 || y >= L.TEMPLE.H) return '.';
    return t[y][z][x];
  }

  function blockedSide(t, b, x, z) {
    const xs = tilesOver(x - R3.half, x + R3.half);
    const zs = tilesOver(z - R3.half, z + R3.half);
    const ys = tilesOver(b.y, b.y + R3.tall);
    for (const cx of xs) for (const cz of zs) for (const cy of ys) {
      if (cell3D(t, cx, cy, cz) === 'B') return true;
    }
    return false;
  }

  function move3D(t, b, dx, dz, jump, dt) {
    if (jump && b.onGround) { b.vy = R3.jump; b.onGround = false; }
    const sx = b.x, sz = b.z;
    if (dx) {
      const nx = b.x + dx;
      if (!blockedSide(t, b, nx, b.z)) b.x = nx;
      else if (dx > 0) b.x = Math.max(b.x, Math.floor(nx + R3.half - EPS) - R3.half - EPS);
      else b.x = Math.min(b.x, Math.floor(nx - R3.half + EPS) + 1 + R3.half + EPS);
    }
    if (dz) {
      const nz = b.z + dz;
      if (!blockedSide(t, b, b.x, nz)) b.z = nz;
      else if (dz > 0) b.z = Math.max(b.z, Math.floor(nz + R3.half - EPS) - R3.half - EPS);
      else b.z = Math.min(b.z, Math.floor(nz - R3.half + EPS) + 1 + R3.half + EPS);
    }
    b.vy = Math.max(b.vy - R3.gravity * dt, -R3.maxFall);
    const oldY = b.y;
    let ny = b.y + b.vy * dt;
    const xs = tilesOver(b.x - R3.half, b.x + R3.half);
    const zs = tilesOver(b.z - R3.half, b.z + R3.half);
    const any = (cy, test) => xs.some((cx) => zs.some((cz) => test(cell3D(t, cx, cy, cz))));
    b.onGround = false;
    if (b.vy < 0) {
      const ty = Math.floor(ny);
      if (any(ty, (ch) => ch === 'B' || (ch === 'O' && oldY >= ty + 1 - EPS))) { ny = ty + 1; b.vy = 0; b.onGround = true; }
    } else if (b.vy > 0) {
      const ty = Math.floor(ny + R3.tall);
      if (any(ty, (ch) => ch === 'B')) { ny = ty - R3.tall - EPS; b.vy = 0; }
    }
    b.y = ny;
    const res = { mx: b.x - sx, mz: b.z - sz, event: null };
    if (b.y < -2) { res.event = 'fell'; return res; }
    const txs = tilesOver(b.x - R3.half + TOUCH, b.x + R3.half - TOUCH);
    const tzs = tilesOver(b.z - R3.half + TOUCH, b.z + R3.half - TOUCH);
    const tys = tilesOver(b.y + TOUCH, b.y + R3.tall - TOUCH);
    let door = false;
    for (const cx of txs) for (const cz of tzs) for (const cy of tys) {
      const ch = cell3D(t, cx, cy, cz);
      if (ch === 'S') { res.event = 'spike'; return res; }
      if (ch === 'D') door = true;
    }
    if (door) res.event = 'door';
    return res;
  }

  // ---------- a whole run ----------
  function startOf(level, world) {
    const p = L.find(level, world, 'P')[0];
    if (world === 'temple') return { x: p.x + 0.5, y: p.y, z: p.z + 0.5, vy: 0, onGround: false };
    return { x: p.c + 0.5, y: L.PAINT.H - 1 - p.r, vx: 0, vy: 0, onGround: false, done: false };
  }

  function newRun(level) {
    return { level, explorer: startOf(level, 'temple'), left: startOf(level, 'left'), right: startOf(level, 'right'),
      time: 0, won: false, resets: 0, onDoor: false };
  }

  function stepRunner(s, side, dist, jump, h) {
    const b = s[side];
    if (b.done) return;
    const ev = move2D(s.level[side], b, dist, jump, h);
    if (ev === 'spike' || ev === 'fell') { s[side] = startOf(s.level, side); s.resets++; }
    else if (ev === 'end') {
      const e = L.find(s.level, side, 'E')[0];
      b.x = e.c + 0.5; b.y = L.PAINT.H - 1 - e.r; b.vy = 0; b.done = true;
    }
  }

  function stepRun(s, input, dt) {
    if (s.won) return;
    dt = Math.min(dt, 1);
    const n = Math.max(1, Math.ceil(dt * 60 - 1e-9));
    const h = dt / n;
    for (let i = 0; i < n && !s.won; i++) {
      s.time += h;
      const r = move3D(s.level.temple, s.explorer, input.mx * R3.speed * h, input.mz * R3.speed * h, input.jump, h);
      if (r.event === 'spike' || r.event === 'fell') { s.explorer = startOf(s.level, 'temple'); s.resets++; }
      stepRunner(s, 'left', r.mx * SCALE, input.jump, h);
      stepRunner(s, 'right', r.mz * SCALE, input.jump, h);
      s.onDoor = r.event === 'door';
      if (s.onDoor && s.left.done && s.right.done) s.won = true;
    }
  }

  return { R2, R3, SCALE, move2D, move3D, newRun, stepRun, startOf };
});
