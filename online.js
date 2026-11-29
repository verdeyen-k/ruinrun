// Ruin Run online: posting levels and getting everyone's levels.
// Levels live at ruinrun/levels/<CODE> = {v, name, data, created}. Posted levels can't be changed (database rules).
(function (root) {
  const L = root.RuinLevel;
  const LEVELS = 'ruinrun/levels';
  const db = root.firebase ? (() => {
    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp({
      apiKey: 'AIzaSyAsJboNGVuESMhkivllUD0o8MUB5LUCMRQ',
      authDomain: 'kvgames.firebaseapp.com',
      databaseURL: 'https://kvgames-default-rtdb.firebaseio.com',
      projectId: 'kvgames',
      storageBucket: 'kvgames.firebasestorage.app',
      messagingSenderId: '463308384695',
      appId: '1:463308384695:web:5d57623ebd52101ad26032',
    });
    return app.database();
  })() : null;

  const NO_SERVER = "Can't reach the level server. Check the internet connection.";
  const NOT_ON = "Posting isn't turned on yet. A grown-up needs to update the database rules.";

  function timeout(p, ms) {
    return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  }
  function why(e) {
    const m = String(e && (e.code || e.message) || '');
    return /permission/i.test(m) ? NOT_ON : NO_SERVER;
  }

  function genCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)];
    return s;
  }

  function toEntry(code, v) {
    if (!v || !L.CODE_RE.test(code) || L.nameProblem(v.name)) return null;
    const level = L.unpackLevel(v.data, L.cleanName(v.name));
    if (!level || !L.checkLevel(level).ok) return null;
    return { code, name: level.name, created: v.created || 0, level };
  }

  // -> Promise<code>. Throws Error with a kid-friendly message.
  async function post(level) {
    if (!db) throw new Error(NO_SERVER);
    const name = L.cleanName(level.name);
    const problem = L.nameProblem(name);
    if (problem) throw new Error(problem);
    if (!level.beaten) throw new Error('Beat your level in ▶ Test first.');
    if (!L.checkLevel(level).ok) throw new Error('Your level isn\'t finished.');
    for (let tries = 0; tries < 6; tries++) {
      const code = genCode();
      const ref = db.ref(LEVELS + '/' + code);
      try {
        const snap = await timeout(ref.once('value'), 8000);
        if (snap.exists()) continue;
        await timeout(ref.set({ v: 1, name, data: L.packLevel(level), created: firebase.database.ServerValue.TIMESTAMP }), 8000);
        return code;
      } catch (e) { throw new Error(why(e)); }
    }
    throw new Error(NO_SERVER);
  }

  // -> Promise<[{code, name, created, level}]>, newest first
  async function newest(n) {
    if (!db) throw new Error(NO_SERVER);
    try {
      const snap = await timeout(db.ref(LEVELS).orderByChild('created').limitToLast(n || 30).once('value'), 8000);
      const out = [];
      snap.forEach((c) => { const e = toEntry(c.key, c.val()); if (e) out.push(e); });
      return out.sort((a, b) => b.created - a.created);
    } catch (e) { throw new Error(why(e)); }
  }

  // -> Promise<entry|null>
  async function get(code) {
    if (!db) throw new Error(NO_SERVER);
    code = String(code || '').toUpperCase().trim();
    if (!L.CODE_RE.test(code)) return null;
    try {
      const snap = await timeout(db.ref(LEVELS + '/' + code).once('value'), 8000);
      return toEntry(code, snap.val());
    } catch (e) { throw new Error(why(e)); }
  }

  root.RuinOnline = { post, newest, get, available: () => !!db };
})(typeof self !== 'undefined' ? self : this);
