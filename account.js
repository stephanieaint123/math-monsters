// Student sign-in: class code → tap your name → tap your secret monster.
// Talks to the Supabase functions in supabase/setup.sql. With no key in config.js,
// sign-in is off and the game works as before.
(function () {
  'use strict';
  const C = window.MM_CONFIG || {};
  const ON = !!(C.url && C.key);
  const K = { tok: 'mm-student-token', code: 'mm-class-code' };
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONS = (window.MM && MM.ROSTER) || [];
  const pic = id => (window.MM_ART3 && window.MM_ART3[id]) || 'art3/img/' + id + '-idle.webp';
  const monName = id => (MONS.find(m => m.id === id) || {}).name || id;

  class NetError extends Error {}
  async function rpc(fn, args) {
    const headers = { apikey: C.key, 'Content-Type': 'application/json' };
    if (/^eyJ/.test(C.key)) headers.Authorization = 'Bearer ' + C.key; // older "anon" keys
    let r;
    try {
      r = await fetch(C.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(args) });
    } catch (e) { throw new NetError('offline'); }
    if (!r.ok) throw new NetError('HTTP ' + r.status);
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }

  // ---------- styles ----------
  const css = `
#mmSignin{position:fixed;inset:0;z-index:50;background:var(--bg);overflow:auto;-webkit-overflow-scrolling:touch}
#mmSignin .in{max-width:900px;margin:0 auto;padding:max(24px,5vh) max(16px,4vw) 48px;text-align:center}
#mmSignin h2{font-size:clamp(28px,5vw,44px);margin:0 0 8px}
#mmSignin p{margin:6px 0 18px;font-size:18px}
#mmSignin .msg{min-height:1.6em;font-weight:800;font-size:18px;margin:12px 0}
#mmSignin .msg.bad{color:var(--hit)}
#mmSignin .code{font:600 clamp(32px,7vw,48px) Fredoka,sans-serif;letter-spacing:.25em;text-transform:uppercase;text-align:center;width:min(100%,8.5em);padding:10px 0 10px .25em;border-radius:16px;border:3px solid var(--line);background:var(--panel)}
#mmSignin .code:focus{border-color:var(--teal2);outline:none}
#mmSignin .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px}
#mmSignin .names{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin:18px 0}
#mmSignin .names button{min-height:72px;border-radius:16px;border:3px solid var(--line);background:var(--panel);font:600 24px Fredoka,sans-serif}
#mmSignin .pics{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px;margin:18px 0}
#mmSignin .pics button{border-radius:16px;border:3px solid var(--line);background:var(--panel);padding:6px 4px 8px;font:600 16px Fredoka,sans-serif;display:grid;justify-items:center;gap:2px}
#mmSignin .pics img{width:100%;max-width:110px;aspect-ratio:1;object-fit:contain}
#mmSignin .names button:active,#mmSignin .pics button:active{transform:scale(.96)}
#mmSignin .link{background:none;border:0;color:var(--soft);text-decoration:underline;font-size:16px;min-height:44px}
.mm-who{display:flex;align-items:center;gap:10px;padding-bottom:12px;color:#fff;font:600 18px Fredoka,sans-serif}
.mm-who img{width:40px;height:40px;object-fit:contain;background:rgba(255,255,255,.15);border-radius:10px}
.mm-who button{min-height:40px;padding:4px 12px;border-radius:10px;border:2px solid rgba(255,255,255,.5);background:transparent;color:#fff;font:600 15px Fredoka,sans-serif}
`;

  // ---------- state ----------
  const A = {
    enabled: ON,
    student: null,
    // Resolves once a student is signed in (or at once when sign-in is off).
    ready: null,
    record,
    saveWorld,
    signOut,
  };
  window.MMAccount = A;
  let resolveReady;
  A.ready = new Promise(r => { resolveReady = r; });
  if (!ON) { resolveReady(null); return; }

  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  let box;
  function overlay() {
    if (!box) {
      box = document.createElement('div');
      box.id = 'mmSignin';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', 'Sign in');
      document.body.appendChild(box);
    }
    box.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    return box;
  }
  function closeOverlay() { if (box) box.hidden = true; document.documentElement.style.overflow = ''; }
  const offline = 'The game can’t reach the internet right now. Check the Wi-Fi and try again.';

  // Step 1: class code
  function askCode(msg) {
    const b = overlay();
    b.innerHTML = `<div class="in">
      <h2>Sign in to play</h2>
      <p>Type your class code. Your teacher has it.</p>
      <form id="mmCodeF"><input class="code" id="mmCode" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" inputmode="text" aria-label="Class code" value="${esc(ls.get(K.code) || '')}">
      <div class="msg${msg ? ' bad' : ''}" role="status">${esc(msg || '')}</div>
      <div class="row"><button class="btn sun" style="font-size:22px;min-height:56px;padding-inline:36px">Next</button></div></form>
      <p style="margin-top:40px"><a class="link" href="teacher.html">Teachers: sign in here</a></p>
    </div>`;
    const inp = b.querySelector('#mmCode');
    inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
    b.querySelector('#mmCodeF').addEventListener('submit', async e => {
      e.preventDefault();
      const code = inp.value.trim().toUpperCase();
      const m = b.querySelector('.msg');
      if (code.length !== 6) { m.className = 'msg bad'; m.textContent = 'A class code has 6 letters and numbers.'; return; }
      m.className = 'msg'; m.textContent = 'Checking…';
      try {
        const names = await rpc('class_roster', { p_code: code });
        if (!names || !names.length) { m.className = 'msg bad'; m.textContent = 'We couldn’t find that class code. Check it with your teacher.'; return; }
        ls.set(K.code, code);
        pickName(code, names);
      } catch (x) { m.className = 'msg bad'; m.textContent = offline; }
    });
    setTimeout(() => inp.focus(), 50);
  }

  // Step 2: tap your name
  function pickName(code, names) {
    const b = overlay();
    b.innerHTML = `<div class="in">
      <h2>Tap your name</h2>
      <div class="names">${names.map(n => `<button data-id="${esc(n.id)}">${esc(n.first_name)}</button>`).join('')}</div>
      <button class="link" id="mmOther">Not your class? Type a different code</button>
    </div>`;
    b.querySelector('.names').addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      pickPicture(code, { id: t.dataset.id, first_name: t.textContent }, names);
    });
    b.querySelector('#mmOther').addEventListener('click', () => { ls.del(K.code); askCode(); });
    b.scrollTop = 0;
  }

  // Step 3: tap your secret monster
  function pickPicture(code, who, names) {
    const b = overlay();
    b.innerHTML = `<div class="in">
      <h2>Hi ${esc(who.first_name)}!</h2>
      <p>Tap your secret monster.</p>
      <div class="msg" role="status"></div>
      <div class="pics">${MONS.map(m => `<button data-p="${esc(m.id)}"><img src="${pic(m.id)}" alt="" draggable="false">${esc(m.name)}</button>`).join('')}</div>
      <button class="link" id="mmNotMe">That’s not me</button>
    </div>`;
    const m = b.querySelector('.msg');
    let busy = false;
    b.querySelector('.pics').addEventListener('click', async e => {
      const t = e.target.closest('button'); if (!t || busy) return;
      busy = true; m.className = 'msg'; m.textContent = 'Checking…';
      try {
        const r = await rpc('student_login', { p_code: code, p_student: who.id, p_picture: t.dataset.p });
        if (r && r.ok) {
          ls.set(K.tok, r.token);
          signedIn(r);
          return;
        }
        m.className = 'msg bad';
        if (r && r.error === 'locked') m.textContent = 'Too many tries. Ask your teacher, or wait a few minutes and try again.';
        else if (r && r.error === 'wrong') m.textContent = r.tries_left > 0
          ? `That’s not your monster. Try again (${r.tries_left} ${r.tries_left === 1 ? 'try' : 'tries'} left).`
          : 'Too many tries. Ask your teacher, or wait a few minutes and try again.';
        else { pickName(code, names); return; }
      } catch (x) { m.className = 'msg bad'; m.textContent = offline; }
      busy = false;
    });
    b.querySelector('#mmNotMe').addEventListener('click', () => pickName(code, names));
    b.scrollTop = 0;
  }

  function signedIn(s) {
    A.student = { name: s.name, grade: s.grade, picture: s.picture, progress: (s.progress && typeof s.progress === 'object' && !Array.isArray(s.progress)) ? s.progress : {} };
    closeOverlay();
    badge();
    const r = resolveReady; resolveReady = null;
    if (r) r(A.student);
    else location.reload(); // signed in again after the session ran out
  }

  function badge() {
    let w = document.querySelector('.mm-who');
    if (!w) {
      w = document.createElement('div'); w.className = 'mm-who';
      const hw = document.querySelector('header .wrap');
      const nav = hw && hw.querySelector('nav');
      if (hw) hw.insertBefore(w, nav);
    }
    const s = A.student;
    w.innerHTML = `<img src="${pic(s.picture)}" alt=""><span>${esc(s.name)} · Grade ${s.grade}</span><button type="button">Sign out</button>`;
    w.querySelector('button').addEventListener('click', signOut);
  }

  async function signOut() {
    const t = ls.get(K.tok);
    ls.del(K.tok);
    if (t) { try { await rpc('student_logout', { p_token: t }); } catch (e) {} }
    location.reload();
  }

  // Called by the map when the adventure changes (caught monsters, team, where you are).
  let worldT = 0;
  function saveWorld(w) {
    const s = A.student; if (!s) return;
    s.progress.world = w;
    clearTimeout(worldT);
    worldT = setTimeout(async () => {
      try {
        const ok = await rpc('student_save', { p_token: ls.get(K.tok), p_progress: s.progress });
        if (ok === false) { ls.del(K.tok); setTimeout(() => askCode('Time to sign in again.'), 500); }
      } catch (e) { /* offline: the next save sends everything again */ }
    }, 800);
  }

  // Called by the game when a battle ends.
  async function record(r) {
    const s = A.student; if (!s) return;
    const p = s.progress;
    p.battles = (p.battles || 0) + 1;
    p.wins = (p.wins || 0) + (r.won ? 1 : 0);
    p.right = (p.right || 0) + (r.right || 0);
    p.asked = (p.asked || 0) + (r.asked || 0);
    if (r.monster) { p.monsters = p.monsters || {}; p.monsters[r.monster] = (p.monsters[r.monster] || 0) + 1; }
    p.last = new Date().toISOString();
    try {
      const ok = await rpc('student_save', { p_token: ls.get(K.tok), p_progress: p });
      if (ok === false) { ls.del(K.tok); setTimeout(() => askCode('Time to sign in again.'), 2500); }
    } catch (e) { /* offline: the next save sends the totals again */ }
  }

  // Start: use a saved sign-in if it is still good.
  async function boot() {
    const t = ls.get(K.tok);
    if (t) {
      try {
        const me = await rpc('student_me', { p_token: t });
        if (me && me.ok) { signedIn(me); return; }
        ls.del(K.tok);
      } catch (e) {
        askCode(offline); return;
      }
    }
    const code = ls.get(K.code);
    if (code) {
      try {
        const names = await rpc('class_roster', { p_code: code });
        if (names && names.length) { pickName(code, names); return; }
      } catch (e) { askCode(offline); return; }
    }
    askCode();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
