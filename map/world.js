// The walk-around map: game rules. Where you can walk, surprise battles in wild patches,
// catching (win = the monster joins you), team of 4 + monster box, healing, saving.
// The pictures and movement come from map/view.js (window.MMMapView); see map/CONTRACT.md.
(function () {
  'use strict';
  const W = window;
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TEAM_MAX = 4;
  const STARTERS = ['pebblepup', 'boltbot', 'wisp'];
  // Who lives in which patch. Weights are relative.
  const WILD = {
    forest: {
      g: { pebblepup: 30, mossmunch: 30, thornback: 25, grumblehog: 15 },
      G: { snapjaw: 30, fizzfox: 30, bramblebuck: 25, grumblehog: 15 },
    },
  };
  const CHANCE = { g: 0.12, G: 0.16 }; // per step in a patch
  const QUIET_STEPS = 3;                // no battle for this many patch steps after a battle
  const WALKABLE = new Set(['.', 'g', 'G', 'H', 'M', 'A', 'B', 'C', 'D', 'E', 'F']);

  // ---------- small helpers ----------
  const pickWeighted = (table, rnd = Math.random) => {
    const ids = Object.keys(table); let t = ids.reduce((s, k) => s + table[k], 0) * rnd();
    for (const k of ids) { t -= table[k]; if (t < 0) return k; }
    return ids[ids.length - 1];
  };
  const isExit = ch => /^[A-F]$/.test(ch);
  const key = (x, y) => x + ',' + y;

  // Shortest walkable path from (sx,sy) to (tx,ty), not including the start. null if unreachable.
  function findPath(map, sx, sy, tx, ty) {
    const ok = (x, y) => x >= 0 && y >= 0 && x < map.cols && y < map.rows && WALKABLE.has(map.grid[y][x]);
    if (!ok(tx, ty)) return null;
    if (sx === tx && sy === ty) return [];
    const prev = new Map([[key(sx, sy), null]]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (!ok(nx, ny) || prev.has(k)) continue;
        // Walk through exits only when the exit is where you are going.
        if (isExit(map.grid[ny][nx]) && !(nx === tx && ny === ty)) continue;
        prev.set(k, [x, y]);
        if (nx === tx && ny === ty) {
          const path = []; let c = [nx, ny];
          while (c && !(c[0] === sx && c[1] === sy)) { path.unshift(c); c = prev.get(key(c[0], c[1])); }
          return path;
        }
        q.push([nx, ny]);
      }
    }
    return null;
  }
  // Nearest walkable tile next to (x,y) that we can reach (for tapping a blocked thing like a locked gate).
  function pathNextTo(map, sx, sy, x, y) {
    let best = null;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const p = findPath(map, sx, sy, x + dx, y + dy);
      if (p && (!best || p.length < best.length)) best = p;
    }
    return best;
  }

  // ---------- saved state ----------
  // world = { starter, team:[{id,frac,stars}], box:[...], caught:{id:n}, at:{map,x,y,face}, wins }
  function fresh() { return { starter: null, team: [], box: [], caught: {}, at: null, wins: 0 }; }
  function clean(w) {
    const out = fresh(); if (!w || typeof w !== 'object') return out;
    const mon = m => m && typeof m.id === 'string' ? { id: m.id, frac: Math.min(1, Math.max(0, +m.frac || 0)), stars: Math.max(0, m.stars | 0) } : null;
    out.starter = typeof w.starter === 'string' ? w.starter : null;
    out.team = (Array.isArray(w.team) ? w.team : []).map(mon).filter(Boolean).slice(0, TEAM_MAX);
    out.box = (Array.isArray(w.box) ? w.box : []).map(mon).filter(Boolean);
    out.caught = w.caught && typeof w.caught === 'object' ? w.caught : {};
    out.at = w.at && typeof w.at.map === 'string' ? { map: w.at.map, x: w.at.x | 0, y: w.at.y | 0, face: w.at.face || 'down' } : null;
    out.wins = w.wins | 0;
    return out;
  }

  // ---------- the map screen ----------
  /*
   ctx (from index.html):
     el            container element for the whole map screen
     byId(id)      monster data
     icon(m)       small monster picture html
     battle({pid, php, eid}) -> Promise<{won, ran, hp, max}>   runs a wild battle, then returns here
     show(which)   'map' | 'battle'
     load()        -> saved world object or null
     save(world)   store it (debounced by the caller is fine)
  */
  function start(ctx) {
    const el = ctx.el;
    el.innerHTML = `
      <div class="mw-top">
        <div class="mw-team" id="mwTeam" aria-label="Your team"></div>
        <div class="mw-btns"><button class="btn alt" id="mwTeamBtn">Team</button></div>
      </div>
      <div class="mw-view" id="mwView"></div>
      <div class="mw-panel" id="mwPanel" hidden></div>`;
    const $ = s => el.querySelector(s);
    let world = clean(ctx.load());
    let view = null, map = null, pos = null, busy = false, quiet = 0, saveT = 0;
    const maps = {};

    const save = (now) => {
      clearTimeout(saveT);
      const go = () => ctx.save(JSON.parse(JSON.stringify(world)));
      if (now) go(); else saveT = setTimeout(go, 1500);
    };
    const mons = () => world.team.concat(world.box);
    const leader = () => world.team.find(m => m.frac > 0);

    function renderTeam() {
      $('#mwTeam').innerHTML = world.team.map((t, i) => {
        const m = ctx.byId(t.id); if (!m) return '';
        const pct = Math.round(t.frac * 100);
        return `<button class="mw-slot${t.frac <= 0 ? ' out' : ''}${i === world.team.indexOf(leader()) ? ' lead' : ''}" data-i="${i}" title="${esc(m.name)}">
          <span class="mw-ic">${ctx.icon(m)}</span>
          <span class="mw-nm">${esc(m.name)}${t.stars ? ` <b class="mw-star">${'★'.repeat(Math.min(t.stars, 3))}</b>` : ''}</span>
          <span class="mw-hp"><i class="${pct <= 25 ? 'low' : pct <= 50 ? 'mid' : ''}" style="width:${pct}%"></i></span>
        </button>`;
      }).join('') + Array.from({ length: TEAM_MAX - world.team.length }, () => '<span class="mw-slot empty" aria-hidden="true"></span>').join('');
    }

    // ---------- panels: starter, team, box, messages ----------
    function panel(html) { const p = $('#mwPanel'); p.innerHTML = `<div class="mw-card">${html}</div>`; p.hidden = false; return p; }
    function closePanel() { $('#mwPanel').hidden = true; $('#mwPanel').innerHTML = ''; }
    function notice(title, text, btn = 'OK') {
      return new Promise(res => {
        const p = panel(`<h2>${title}</h2>${text ? `<p>${text}</p>` : ''}<div class="mw-row"><button class="btn sun" id="mwOk">${btn}</button></div>`);
        const b = p.querySelector('#mwOk'); b.focus({ preventScroll: true });
        b.addEventListener('click', () => { closePanel(); res(); }, { once: true });
      });
    }
    function monCard(t, extra) {
      const m = ctx.byId(t.id);
      return `<div class="mw-mon${t.frac <= 0 ? ' out' : ''}"><span class="mw-ic">${ctx.icon(m)}</span><b>${esc(m.name)}${t.stars ? ` <span class="mw-star">${'★'.repeat(Math.min(t.stars, 3))}</span>` : ''}</b>
        <span class="chip ${esc(m.type)}">${esc(m.type)}</span><span class="mw-hp"><i style="width:${Math.round(t.frac * 100)}%"></i></span>${extra || ''}</div>`;
    }
    function chooseStarter() {
      return new Promise(res => {
        const p = panel(`<h2>Choose your first monster</h2><p>It will be your partner. You can catch more in the Forest!</p>
          <div class="mw-pick">${STARTERS.map(id => { const m = ctx.byId(id); return `<button class="mw-st" data-id="${id}"><span class="mw-ic big">${ctx.icon(m)}</span><b>${esc(m.name)}</b><span class="chip ${esc(m.type)}">${esc(m.type)}</span><small>${esc(m.blurb || '')}</small></button>`; }).join('')}</div>`);
        p.querySelector('.mw-pick').addEventListener('click', e => {
          const b = e.target.closest('.mw-st'); if (!b) return;
          closePanel(); res(b.dataset.id);
        });
      });
    }
    function teamPanel() {
      const p = panel(`<h2>Your team</h2><p>The first monster that isn’t tired goes into battle. Tap “Lead” to change who goes first.</p>
        <div class="mw-list">${world.team.map((t, i) => monCard(t, i ? `<button class="btn alt small" data-lead="${i}">Lead</button>` : '<span class="mw-tag">Leader</span>')).join('')}</div>
        <p class="note">${world.box.length ? `${world.box.length} more in your Monster box at home.` : 'Extra monsters go to your Monster box at home.'}</p>
        <div class="mw-row"><button class="btn sun" id="mwClose">Done</button></div>`);
      p.querySelector('.mw-list').addEventListener('click', e => {
        const b = e.target.closest('[data-lead]'); if (!b) return;
        const [t] = world.team.splice(+b.dataset.lead, 1); world.team.unshift(t);
        renderTeam(); save(); teamPanel();
      });
      p.querySelector('#mwClose').addEventListener('click', closePanel);
    }
    let boxPick = null;
    function boxPanel() {
      const p = panel(`<h2>Monster box</h2><p>${boxPick === null ? 'Tap a monster in the box, then a team member to swap them.' : 'Now tap a team member to swap with.'}</p>
        <h3>Team</h3><div class="mw-list" id="mwT">${world.team.map((t, i) => `<button class="mw-tap${boxPick !== null ? ' on' : ''}" data-t="${i}">${monCard(t)}</button>`).join('')}${world.team.length < TEAM_MAX && boxPick !== null ? '<button class="mw-tap on" data-t="new"><div class="mw-mon"><b>Empty spot</b></div></button>' : ''}</div>
        <h3>Box</h3><div class="mw-list" id="mwB">${world.box.length ? world.box.map((t, i) => `<button class="mw-tap${boxPick === i ? ' sel' : ''}" data-b="${i}">${monCard(t)}</button>`).join('') : '<p class="note">Your box is empty. Monsters you catch when your team is full come here.</p>'}</div>
        <div class="mw-row"><button class="btn sun" id="mwClose">Done</button></div>`);
      p.querySelector('#mwB').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (!b) return; boxPick = boxPick === +b.dataset.b ? null : +b.dataset.b; boxPanel(); });
      p.querySelector('#mwT').addEventListener('click', e => {
        const b = e.target.closest('[data-t]'); if (!b || boxPick === null) return;
        const from = world.box.splice(boxPick, 1)[0];
        if (b.dataset.t === 'new') world.team.push(from);
        else { const i = +b.dataset.t; world.box.splice(boxPick, 0, world.team[i]); world.team[i] = from; }
        boxPick = null; renderTeam(); save(); boxPanel();
      });
      p.querySelector('#mwClose').addEventListener('click', () => { boxPick = null; closePanel(); });
    }
    $('#mwTeamBtn').addEventListener('click', () => { if (!busy && world.team.length) teamPanel(); });
    $('#mwTeam').addEventListener('click', e => { if (!busy && e.target.closest('.mw-slot:not(.empty)')) teamPanel(); });

    // ---------- moving around ----------
    async function getMap(id) {
      if (!maps[id]) {
        const r = await fetch(`map/maps/${id}.json`);
        if (!r.ok) throw new Error('map ' + id);
        maps[id] = await r.json();
      }
      return maps[id];
    }
    async function enter(id, x, y, face) {
      map = await getMap(id);
      await view.load(map);
      if (x == null) [x, y] = map.spawn;
      pos = { x, y }; view.place(x, y, face || 'down');
      world.at = { map: id, x, y, face: face || 'down' }; save();
    }
    function healAll() { [...world.team, ...world.box].forEach(t => t.frac = 1); renderTeam(); save(true); }

    async function onStep(x, y) {
      const face = x > pos.x ? 'right' : x < pos.x ? 'left' : y < pos.y ? 'up' : 'down';
      pos = { x, y };
      world.at = { map: map.id, x, y, face };
      const ch = map.grid[y][x];
      if (isExit(ch) && map.exits && map.exits[ch]) {
        const ex = map.exits[ch];
        setTimeout(() => go(() => enter(ex.to, ex.at[0], ex.at[1], ex.face)), 0);
        return false;
      }
      if (ch === 'H') { setTimeout(() => go(async () => { healAll(); view.say('Your team is all rested and ready!'); }), 0); return false; }
      if (ch === 'M') { setTimeout(() => go(async () => boxPanel()), 0); return false; }
      if (ch === 'g' || ch === 'G') {
        view.rustle(x, y);
        if (quiet > 0) { quiet--; save(); return true; }
        const table = WILD[map.id] && WILD[map.id][ch];
        if (table && leader() && Math.random() < CHANCE[ch]) {
          const eid = pickWeighted(table);
          setTimeout(() => go(() => wild(eid)), 0);
          return false;
        }
      }
      save();
      return true;
    }
    // Run one thing at a time (walking, a battle, changing map).
    async function go(fn) {
      if (busy) return; busy = true; view.marker(null);
      try { await fn(); } catch (e) { console.error(e); view.say('Oops, something went wrong. Try again.'); }
      busy = false;
    }
    let walking = false;
    async function walkTo(path) {
      walking = true;
      try { await view.walk(path, onStep); } finally { walking = false; view.marker(null); }
    }
    function tap(x, y) {
      if (!map || busy) return;
      if (!$('#mwPanel').hidden) return;
      view.say(null);
      const ch = map.grid[y] && map.grid[y][x];
      if (ch === 'L') {
        const p = pathNextTo(map, pos.x, pos.y, x, y);
        const msg = 'This way is closed for now. New places are coming soon!';
        if (!p) { view.say(msg); return; }
        if (walking) view.cancel();
        setTimeout(() => go(async () => { await walkTo(p); view.say(msg); }), walking ? 60 : 0);
        return;
      }
      const path = findPath(map, pos.x, pos.y, x, y);
      if (!path || !path.length) return;
      if (walking) { view.cancel(); setTimeout(() => tap(x, y), 60); return; }
      view.marker(x, y);
      walkTo(path);
    }
    function key1(e) {
      if (W.location.hash && W.location.hash !== '#map' && W.location.hash !== '') return;
      if (el.closest('.view') && el.closest('.view').hidden) return;
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (!d || !map || busy || walking || !$('#mwPanel').hidden) return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      e.preventDefault();
      const nx = pos.x + d[0], ny = pos.y + d[1];
      const ch = map.grid[ny] && map.grid[ny][nx];
      if (ch === 'L') { view.say('This way is closed for now. New places are coming soon!'); return; }
      if (ch && WALKABLE.has(ch)) walkTo([[nx, ny]]);
    }
    addEventListener('keydown', key1);

    // ---------- battles ----------
    async function wild(eid) {
      await view.encounter();
      const lead = leader();
      const m = ctx.byId(eid);
      const r = await ctx.battle({ pid: lead.id, frac: lead.frac, eid });
      lead.frac = r.max ? Math.max(0, r.hp / r.max) : lead.frac;
      quiet = QUIET_STEPS;
      ctx.show('map');
      renderTeam();
      if (r.won) {
        world.wins++;
        world.caught[eid] = (world.caught[eid] || 0) + 1;
        const have = mons().find(t => t.id === eid);
        if (have) {
          have.stars++;
          await notice(`${esc(m.name)} earned a star! ★`, `You already have ${esc(m.name)}, so yours got a star instead.`);
        } else if (world.team.length < TEAM_MAX) {
          world.team.push({ id: eid, frac: 1, stars: 0 });
          await notice(`${esc(m.name)} joined your team!`, '', 'Yay!');
        } else {
          world.box.push({ id: eid, frac: 1, stars: 0 });
          await notice(`${esc(m.name)} joined you!`, 'Your team is full, so it went to your Monster box at home.', 'Yay!');
        }
        renderTeam();
      }
      save(true);
      if (!leader()) {
        await notice('Your monsters are tired!', 'You hurry home so they can rest.', 'Go home');
        healAll();
        const home = await getMap('home');
        await enter('home', home.spawn[0], home.spawn[1], 'down');
        save(true);
      }
    }

    // ---------- start up ----------
    (async () => {
      view = W.MMMapView.create($('#mwView'));
      view.onTap(tap);
      if (!world.team.length) {
        const id = await chooseStarter();
        world.starter = id; world.team = [{ id, frac: 1, stars: 0 }]; world.caught[id] = 1;
        world.at = null; save(true);
      }
      renderTeam();
      const at = world.at;
      try { await enter(at ? at.map : 'home', at ? at.x : null, at ? at.y : null, at && at.face); }
      catch (e) { await enter('home'); }
    })();

    return {
      destroy() { removeEventListener('keydown', key1); if (view) view.destroy(); el.innerHTML = ''; },
      world: () => world,
    };
  }

  W.MMWorld = { start, findPath, clean, WILD, STARTERS };

  // Styles for the map screen (layout only).
  const css = `
.mw-top{display:flex;gap:10px;align-items:center;justify-content:space-between;margin:0 0 10px;flex-wrap:wrap}
.mw-team{display:flex;gap:8px;flex-wrap:wrap}
.mw-slot{display:grid;grid-template-columns:44px auto;grid-template-rows:auto 8px;column-gap:6px;align-items:center;min-width:150px;padding:4px 10px 6px 4px;border-radius:14px;border:2px solid var(--line);background:var(--panel);text-align:left;font:600 15px Fredoka,sans-serif}
.mw-slot.lead{border-color:var(--sun)}
.mw-slot.out{opacity:.5}
.mw-slot.empty{border-style:dashed;min-height:56px;background:transparent}
.mw-slot .mw-ic{grid-row:1/3;width:44px;height:44px}
.mw-ic{display:inline-block;width:56px;height:56px}
.mw-ic.big{width:120px;height:120px}
.mw-ic img,.mw-ic svg{width:100%;height:100%;object-fit:contain}
.mw-hp{display:block;height:8px;border-radius:4px;background:var(--line);overflow:hidden}
.mw-hp i{display:block;height:100%;background:var(--heal)}
.mw-hp i.mid{background:#e6a92d}.mw-hp i.low{background:var(--hit)}
.mw-star{color:#e0a400}
.mw-view{position:relative;height:clamp(320px,calc(100svh - 230px),760px);border-radius:18px;overflow:hidden;background:#2b3d2c;touch-action:none}
.mw-panel{position:fixed;inset:0;z-index:40;background:rgba(10,25,25,.55);display:grid;place-items:center;padding:16px;overflow:auto}
.mw-panel[hidden]{display:none}
.mw-card{background:var(--panel);color:var(--ink);border-radius:20px;padding:22px 24px;max-width:760px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,.35);text-align:center}
.mw-card h2{font-size:clamp(24px,4vw,34px);margin:0 0 8px}
.mw-card h3{text-align:left;margin:14px 0 6px}
.mw-card p{margin:4px 0 14px;font-size:17px}
.mw-row{display:flex;gap:10px;justify-content:center;margin-top:16px}
.mw-pick{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.mw-st{display:grid;justify-items:center;gap:6px;padding:12px;border-radius:16px;border:3px solid var(--line);background:var(--bg);font:600 22px Fredoka,sans-serif}
.mw-st small{font:400 14px Nunito,sans-serif;color:var(--soft)}
.mw-list{display:grid;gap:8px;text-align:left}
.mw-mon{display:grid;grid-template-columns:56px 1fr auto auto;grid-template-rows:auto 8px;column-gap:10px;align-items:center;padding:6px 10px;border-radius:14px;background:var(--bg);border:2px solid var(--line)}
.mw-mon .mw-ic{grid-row:1/3}
.mw-mon .mw-hp{grid-column:2/4}
.mw-mon.out{opacity:.55}
.mw-mon .btn,.mw-tag{grid-column:4;grid-row:1/3}
.mw-tag{font:600 14px Fredoka,sans-serif;color:var(--soft)}
.mw-tap{display:block;width:100%;padding:0;border:0;background:none;text-align:left;border-radius:14px}
.mw-tap.sel .mw-mon{border-color:var(--sun);box-shadow:0 0 0 3px var(--sun)}
.mw-tap.on .mw-mon{border-style:dashed;border-color:var(--teal2)}
@media(max-width:600px){.mw-slot{min-width:0;grid-template-columns:36px;grid-template-rows:36px 6px;padding:3px}.mw-slot .mw-ic{grid-row:1;width:36px;height:36px}.mw-nm{display:none}.mw-view{height:calc(100svh - 190px)}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
