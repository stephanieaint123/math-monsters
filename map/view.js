/* Math Monsters walk-around map: the VIEW (art side). See map/CONTRACT.md.
   Draws the painted map, the player and the small effects on one canvas. Knows nothing about game rules.

   const view = MMMapView.create(container);
   await view.load(mapDef); view.place(x, y, facing); await view.walk(path, onStep); view.cancel();
   view.onTap(fn); view.marker(x, y) / view.marker(null); view.rustle(x, y); await view.encounter();
   view.say(text) / view.say(null); view.destroy();

   Extra (not needed by the game): view.debugGrid(true|false) paints the grid letters over the map. */
(function () {
  'use strict';
  var SCRIPT = (document.currentScript && document.currentScript.src) || location.href;
  var MAP_DIR = new URL('.', SCRIPT).href;          // .../map/
  var ROOT_DIR = new URL('..', MAP_DIR).href;       // the folder that holds index.html
  var TILES_PER_SEC = 6;
  var SHEET = { frame: 192, rows: { down: 0, left: 1, right: 2, up: 3 }, cycle: [1, 0, 2, 0], footY: 0.925 };
  var FONT = 'Fredoka, Nunito, system-ui, -apple-system, sans-serif';
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function reducedMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // "map/img/x.webp" (as written in the map files) is relative to the game's root folder, wherever the page is
  function resolveImage(src) { return /^(https?:|data:|blob:|\/)/.test(src) ? src : new URL(src, ROOT_DIR).href; }
  function loadImage(src) {
    return new Promise(function (ok, bad) {
      var im = new Image();
      im.onload = function () { ok(im); };
      im.onerror = function () { bad(new Error('Could not load picture ' + src)); };
      im.src = src;
    });
  }
  function rrect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  var ease = function (t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); };
  var playerSheet = null;   // shared by every view

  function create(container) {
    if (!container) throw new Error('MMMapView.create needs a container element');
    var root = document.createElement('div');
    root.className = 'mm-mapview';
    root.style.cssText = 'position:relative;width:100%;height:100%;overflow:hidden;background:#5c8f6d;touch-action:none;' +
      '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;cursor:pointer';
    var canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block';
    canvas.setAttribute('role', 'img');
    var bubble = document.createElement('div');
    bubble.setAttribute('role', 'status'); bubble.setAttribute('aria-live', 'polite');
    bubble.style.cssText = 'position:absolute;left:4%;right:4%;margin:0 auto;width:-webkit-fit-content;width:fit-content;bottom:12px;bottom:max(12px,env(safe-area-inset-bottom));transform:translateY(12px);' +
      'max-width:min(92%,560px);box-sizing:border-box;padding:.6em 1em;border-radius:18px;background:#fffaf0;color:#1d2a2b;' +
      'border:3px solid #0e5a5c;box-shadow:0 4px 0 rgba(14,90,92,.35);font:600 clamp(16px,2.4vw,20px)/1.3 ' + FONT + ';' +
      'text-align:center;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .18s,transform .18s,visibility 0s .18s;text-wrap:balance';
    root.appendChild(canvas); root.appendChild(bubble); container.appendChild(root);
    var g = canvas.getContext('2d');

    var dead = false, map = null, img = null;
    var W = 1, H = 1, dpr = 1, tpx = 64;                      // view size (CSS px), pixel ratio, tile size on screen (CSS px)
    var P = { x: 0, y: 0, face: 'down', moving: false, dist: 0 };  // player, in tiles (tile centre = x + .5)
    var cam = { x: 0, y: 0 };                                  // top-left of the view, in tiles
    var mark = null, tapFn = null, fx = [], enc = null, showGrid = false;
    var walkTok = 0, cancelled = false, curWalk = null, stepDone = null, stepAbort = null;
    var raf = 0, lastT = 0, dirty = true;

    /* ---------- size and camera */
    function measure() {
      var w = root.clientWidth || 1, h = root.clientHeight || 1;
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      W = w; H = h;
      tpx = Math.max(52, w / 15);                              // iPad ~1024 wide: 15 tiles across; phone ~390: 7.5
      var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      aim(); invalidate();
    }
    function aim() {
      if (!map) return;
      var vw = W / tpx, vh = H / tpx, cx = P.x + 0.5 - vw / 2, cy = P.y + 0.5 - vh / 2;
      cam.x = map.cols <= vw ? (map.cols - vw) / 2 : Math.max(0, Math.min(map.cols - vw, cx));
      cam.y = map.rows <= vh ? (map.rows - vh) / 2 : Math.max(0, Math.min(map.rows - vh, cy));
    }
    var ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(measure); ro.observe(root); }
    window.addEventListener('resize', measure); window.addEventListener('orientationchange', measure);

    /* ---------- drawing */
    function invalidate() { dirty = true; if (!raf && !dead) raf = requestAnimationFrame(frame); }
    function busy() { return P.moving || mark || fx.length || enc; }
    function frame(t) {
      raf = 0; if (dead) return;
      var dt = lastT ? Math.min(100, t - lastT) : 16; lastT = t;
      if (stepDone) stepDone(t);
      for (var i = fx.length - 1; i >= 0; i--) { fx[i].t += dt; if (fx[i].t >= fx[i].dur) fx.splice(i, 1); }
      if (enc) { enc.t += dt; if (enc.t >= enc.total) enc = null; else if (enc.t >= enc.dur && enc.done) { var d = enc.done; enc.done = null; d(); } }
      aim(); draw(t); dirty = false;
      if (busy()) raf = requestAnimationFrame(frame); else lastT = 0;
    }
    function draw(t) {
      var s = tpx * dpr;                                       // device px per tile
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#5c8f6d'; g.fillRect(0, 0, canvas.width, canvas.height);
      if (!map || !img) return;
      var ox = -Math.round(cam.x * s), oy = -Math.round(cam.y * s);   // map origin on the canvas, whole pixels (no shimmer)
      var T = map.tile, k = s / T;
      // only the visible part of the picture
      var sx = Math.max(0, cam.x * T), sy = Math.max(0, cam.y * T), sw = Math.min(img.width - sx, canvas.width / k + 2), sh = Math.min(img.height - sy, canvas.height / k + 2);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(img, sx, sy, sw, sh, ox + sx * k, oy + sy * k, sw * k, sh * k);
      g.setTransform(s, 0, 0, s, ox, oy);                      // from here on: 1 unit = 1 tile
      var rm = reducedMotion(), i, f;

      for (i = 0; i < fx.length; i++) if (fx[i].kind === 'rustle') drawRustle(fx[i], T, rm);
      if (showGrid) drawGrid(s, ox, oy);
      if (mark) drawMarker(t, rm);
      drawPlayer();
      for (i = 0; i < fx.length; i++) { f = fx[i]; if (f.kind === 'leaves') drawLeaves(f); }
      drawLabels(s, ox, oy);
      if (enc) drawEncounter(s, rm);
    }
    function drawRustle(f, T, rm) {
      // redraw the patch tile, swaying from its base
      var p = f.t / f.dur, sway = rm ? 0 : Math.sin(p * Math.PI * 5) * (1 - p) * 0.16, m = 0.1;
      g.save();
      g.beginPath(); g.rect(f.x - m - 0.12, f.y - m - 0.1, 1 + m * 2 + 0.24, 1 + m * 2 + 0.1); g.clip();
      g.translate(f.x + 0.5, f.y + 1 + m); g.transform(1, 0, sway, 1 + Math.abs(sway) * 0.35, 0, 0); g.translate(-(f.x + 0.5), -(f.y + 1 + m));
      g.drawImage(img, (f.x - m) * T, (f.y - m) * T, (1 + m * 2) * T, (1 + m * 2) * T, f.x - m, f.y - m, 1 + m * 2, 1 + m * 2);
      g.restore();
      if (rm) { g.fillStyle = 'rgba(255,255,255,' + (0.3 * (1 - p)) + ')'; g.fillRect(f.x, f.y, 1, 1); }
    }
    function drawLeaves(f) {
      var p = f.t / f.dur;
      for (var i = 0; i < f.bits.length; i++) {
        var b = f.bits[i], x = f.x + 0.5 + b.dx * p, y = f.y + 0.55 + b.dy * p + 0.9 * p * p;
        g.save(); g.translate(x, y); g.rotate(b.r + p * b.spin); g.globalAlpha = 1 - p * p;
        g.fillStyle = b.c; g.strokeStyle = f.ink; g.lineWidth = 0.02;
        g.beginPath(); g.moveTo(-0.09, 0); g.quadraticCurveTo(0, -0.07, 0.09, 0); g.quadraticCurveTo(0, 0.07, -0.09, 0); g.fill(); g.stroke();
        g.restore();
      }
    }
    function drawMarker(t, rm) {
      var cx = mark.x + 0.5, cy = mark.y + 0.62, ph = rm ? 0.5 : (t % 900) / 900, bob = rm ? 0 : Math.sin(t / 160) * 0.06;
      g.save();
      g.lineWidth = 0.07; g.strokeStyle = 'rgba(14,90,92,0.55)'; g.beginPath(); g.ellipse(cx, cy, 0.34, 0.2, 0, 0, 7); g.stroke();
      g.lineWidth = 0.05; g.strokeStyle = '#fffaf0'; g.beginPath(); g.ellipse(cx, cy, 0.34, 0.2, 0, 0, 7); g.stroke();
      g.globalAlpha = 1 - ph; g.strokeStyle = '#ffc23d'; g.lineWidth = 0.05; g.beginPath(); g.ellipse(cx, cy, 0.16 + 0.3 * ph, 0.09 + 0.18 * ph, 0, 0, 7); g.stroke();
      g.globalAlpha = 1;
      // little bouncing arrow
      var ay = mark.y + 0.2 + bob;
      g.beginPath(); g.moveTo(cx - 0.17, ay - 0.2); g.lineTo(cx + 0.17, ay - 0.2); g.lineTo(cx, ay + 0.1); g.closePath();
      g.lineJoin = 'round'; g.lineWidth = 0.09; g.strokeStyle = '#0e5a5c'; g.stroke(); g.fillStyle = '#ffc23d'; g.fill();
      g.restore();
    }
    function drawPlayer() {
      var cx = P.x + 0.5, fy = P.y + 0.74;                     // where the feet touch the ground
      g.fillStyle = 'rgba(30,70,60,0.3)'; g.beginPath(); g.ellipse(cx, fy, 0.3, 0.12, 0, 0, 7); g.fill();
      if (!playerSheet) return;
      var col = P.moving ? SHEET.cycle[Math.floor(P.dist * 2) % 4] : 0, row = SHEET.rows[P.face] || 0, F = SHEET.frame, size = 1.5;
      var bob = (enc && enc.t < 260) ? -0.12 * Math.sin(enc.t / 260 * Math.PI) : 0;   // little jump of surprise
      g.drawImage(playerSheet, col * F, row * F, F, F, cx - size / 2, fy - size * SHEET.footY + bob, size, size);
      if (enc && enc.t < enc.dur) {                             // "!" over the head
        var k = ease(enc.t / 140), bx = cx, by = P.y - 0.72;
        g.save(); g.translate(bx, by); g.scale(k, k);
        rrect(g, -0.2, -0.3, 0.4, 0.52, 0.14); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 0.06; g.strokeStyle = '#0e5a5c'; g.stroke();
        g.fillStyle = '#e4572e'; rrect(g, -0.05, -0.22, 0.1, 0.24, 0.04); g.fill(); g.beginPath(); g.arc(0, 0.12, 0.055, 0, 7); g.fill();
        g.restore();
      }
    }
    // text is drawn in real pixels (tiny font sizes under a scale are unreliable in some browsers)
    function drawLabels(s, ox, oy) {
      var L = map.labels || [];
      if (!L.length) return;
      var fs = Math.max(0.2 * s, 13 * dpr);                    // never smaller than ~13 CSS px
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = '600 ' + fs + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (var i = 0; i < L.length; i++) {
        var l = L[i]; if (!l || !l.text || !l.at) continue;
        var w = g.measureText(l.text).width + fs * 1.1, h = fs * 1.7, pad = 0.06 * s;
        var x = ox + Math.max(w / 2 + pad, Math.min(map.cols * s - w / 2 - pad, (l.at[0] + 0.5) * s)), y = oy + Math.max(h / 2 + pad, Math.min(map.rows * s - h / 2 - pad, (l.at[1] + 0.5) * s));
        if (x + w < 0 || y + h < 0 || x - w > canvas.width || y - h > canvas.height) continue;
        g.globalAlpha = 0.94; rrect(g, x - w / 2, y - h / 2 + fs * 0.22, w, h, h * 0.4); g.fillStyle = 'rgba(74,51,40,0.55)'; g.fill();
        rrect(g, x - w / 2, y - h / 2, w, h, h * 0.4); g.fillStyle = '#fff6dc'; g.fill(); g.lineWidth = fs * 0.12; g.strokeStyle = '#6a4f3e'; g.stroke();
        g.globalAlpha = 1; g.fillStyle = '#3d2c22'; g.fillText(l.text, x, y + fs * 0.05);
      }
      g.restore();
    }
    function drawGrid(s, ox, oy) {
      var COL = { '#': 'rgba(220,40,40,0.38)', L: 'rgba(160,60,220,0.5)', g: 'rgba(255,230,0,0.35)', G: 'rgba(0,120,255,0.4)', H: 'rgba(255,90,170,0.55)', M: 'rgba(255,150,0,0.55)' };
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = '700 ' + (0.3 * s) + 'px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 1;
      for (var y = 0; y < map.rows; y++) for (var x = 0; x < map.cols; x++) {
        var c = map.grid[y].charAt(x), col = COL[c] || (c >= 'A' && c <= 'F' ? 'rgba(0,220,220,0.6)' : null), X = ox + x * s, Y = oy + y * s;
        if (col) { g.fillStyle = col; g.fillRect(X, Y, s, s); }
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.strokeRect(X, Y, s, s);
        if (c !== '.' && c !== '#') { g.fillStyle = '#000'; g.fillText(c, X + 0.5 * s, Y + 0.55 * s); }
        if (x === 0 || y === 0) { g.fillStyle = '#fff'; g.fillText(x === 0 ? y : x, X + 0.5 * s, Y + 0.2 * s); }
      }
      g.restore();
    }
    function drawEncounter(s, rm) {
      // a soft flash, then leafy green closes in on the player; stays closed a moment, then clears by itself
      var t = enc.t, d = enc.dur, vw = canvas.width / s, vh = canvas.height / s;
      var cx = P.x + 0.5, cy = P.y + 0.3, far = Math.hypot(Math.max(cx - cam.x, cam.x + vw - cx), Math.max(cy - cam.y, cam.y + vh - cy)) + 1;
      g.save();
      if (rm) { var a = t < d ? t / d : 1 - ease((t - d - enc.hold) / enc.out); g.fillStyle = 'rgba(14,60,58,' + Math.max(0, Math.min(1, a)) + ')'; g.fillRect(cam.x - 1, cam.y - 1, vw + 2, vh + 2); g.restore(); return; }
      if (t < 240) { g.fillStyle = 'rgba(255,252,224,' + (0.55 * Math.sin(t / 240 * Math.PI)) + ')'; g.fillRect(cam.x - 1, cam.y - 1, vw + 2, vh + 2); }
      var close = t < d ? ease((t - 200) / (d - 200)) : 1, fade = t > d + enc.hold ? 1 - ease((t - d - enc.hold) / enc.out) : 1;
      if (close > 0) {
        var r = far * (1 - close);
        g.globalAlpha = fade;
        // scalloped (leafy) edge: an outer lighter ring, then the dark cover, both with a round hole
        for (var pass = 0; pass < 2; pass++) {
          var rr = Math.max(0, r + (pass ? 0 : -0.18));
          g.beginPath(); g.rect(cam.x - 1, cam.y - 1, vw + 2, vh + 2);
          if (rr > 0.01) { var n = 18; g.moveTo(cx + rr, cy); for (var i = n; i >= 0; i--) { var a0 = i / n * 6.2832, a1 = (i - 0.5) / n * 6.2832; g.quadraticCurveTo(cx + Math.cos(a1 + 6.2832 / n) * rr * 1.16, cy + Math.sin(a1 + 6.2832 / n) * rr * 1.16, cx + Math.cos(a0) * rr, cy + Math.sin(a0) * rr); } }
          g.fillStyle = pass ? '#0e3c3a' : '#86b67a';
          g.fill('evenodd');
        }
      }
      g.restore();
    }

    /* ---------- taps */
    function onClick(e) {
      if (!tapFn || !map || dead) return;
      var r = canvas.getBoundingClientRect();
      var x = Math.floor((e.clientX - r.left) / tpx + Math.round(cam.x * tpx * dpr) / (tpx * dpr));
      var y = Math.floor((e.clientY - r.top) / tpx + Math.round(cam.y * tpx * dpr) / (tpx * dpr));
      if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) return;
      tapFn(x, y);
    }
    root.addEventListener('click', onClick);

    /* ---------- walking */
    function faceFor(dx, dy, old) { return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : dy < 0 ? 'up' : old; }
    // one tile; `from` = time the step should count from (keeps the pace even across tiles). Resolves with the end time.
    function step(tx, ty, from) {
      return new Promise(function (ok) {
        var x0 = P.x, y0 = P.y, len = Math.max(1, Math.hypot(tx - x0, ty - y0)), dur = 1000 / TILES_PER_SEC * len, d0 = P.dist, timer = 0;
        // place() / load() / destroy() in the middle of a step: the walk ends where the player was put (-1 = no onStep)
        stepAbort = function () { stepAbort = null; stepDone = null; if (timer) clearTimeout(timer); ok(-1); };
        if (reducedMotion()) {                                   // no gliding: quick whole-tile steps
          timer = setTimeout(function () { stepAbort = null; P.x = tx; P.y = ty; P.dist = d0 + len; invalidate(); ok(0); }, 120 * len);
          return;
        }
        var start = from || 0;
        stepDone = function (t) {
          if (!start) start = t;
          var p = (t - start) / dur;
          if (p >= 1) { P.x = tx; P.y = ty; P.dist = d0 + len; stepDone = null; stepAbort = null; ok(start + dur); return; }
          P.x = x0 + (tx - x0) * p; P.y = y0 + (ty - y0) * p; P.dist = d0 + len * p;
        };
        invalidate();
      });
    }
    function walk(path, onStep) {
      var prev = curWalk; if (prev) cancelled = true;
      var tok = ++walkTok;
      var run = (async function () {
        if (prev) { try { await prev; } catch (e) { /* the earlier walk's problem, not ours */ } }
        cancelled = false;
        var at = 0;
        try {
          for (var i = 0; path && i < path.length; i++) {
            if (dead || cancelled || tok !== walkTok) break;
            var tx = path[i][0], ty = path[i][1];
            P.face = faceFor(tx - Math.round(P.x), ty - Math.round(P.y), P.face);
            P.moving = true;
            at = await step(tx, ty, at);
            if (dead || at < 0) break;
            var before = performance.now(), res = onStep ? await onStep(tx, ty) : undefined;
            if (performance.now() - before > 30) { at = 0; P.moving = false; invalidate(); }   // the game paused us: start the pace afresh
            if (res === false) break;
          }
        } finally { P.moving = false; P.dist = 0; if (curWalk === run) curWalk = null; invalidate(); }
        return { x: Math.round(P.x), y: Math.round(P.y) };
      })();
      curWalk = run;
      return run;
    }

    /* ---------- public */
    var api = {
      load: async function (mapDef) {
        if (!mapDef || !mapDef.grid) throw new Error('MMMapView.load needs a map');
        if (stepAbort) stepAbort();
        var loaded = await Promise.all([loadImage(resolveImage(mapDef.image)), playerSheet || loadImage(new URL('img/player.webp', MAP_DIR).href)]);
        if (dead) return;
        if (loaded[0].decode) { try { await loaded[0].decode(); } catch (e) { /* already usable */ } }
        img = loaded[0]; playerSheet = loaded[1]; map = mapDef;
        mark = null; fx = []; if (enc && enc.done) enc.done(); enc = null;
        canvas.setAttribute('aria-label', (mapDef.name || 'Map') + ' map');
        var sp = mapDef.spawn || [0, 0]; P.x = sp[0]; P.y = sp[1]; P.face = 'down'; P.moving = false;
        measure();
      },
      place: function (x, y, facing) { if (stepAbort) stepAbort(); P.x = x; P.y = y; if (DIRS[facing]) P.face = facing; P.moving = false; aim(); invalidate(); },
      walk: walk,
      cancel: function () { if (curWalk) cancelled = true; },
      onTap: function (fn) { tapFn = typeof fn === 'function' ? fn : null; },
      marker: function (x, y) { mark = (x === null || x === undefined) ? null : { x: x, y: y }; invalidate(); },
      rustle: function (x, y) {
        if (!map) return;
        var deep = map.grid[y] && map.grid[y].charAt(x) === 'G', cols = deep ? ['#3f8a78', '#63b394', '#8ff2df'] : ['#57a352', '#8ccc62', '#b4e078'], bits = [];
        if (!reducedMotion()) for (var i = 0; i < 6; i++) bits.push({ dx: (Math.random() - 0.5) * 1.3, dy: -0.5 - Math.random() * 0.7, r: Math.random() * 6, spin: (Math.random() - 0.5) * 8, c: cols[i % 3] });
        fx.push({ kind: 'rustle', x: x, y: y, t: 0, dur: 420 }); fx.push({ kind: 'leaves', x: x, y: y, t: 0, dur: 520, bits: bits, ink: deep ? '#173f42' : '#2f6b40' });
        invalidate();
      },
      encounter: function () {
        return new Promise(function (ok) {
          if (dead || !map) { ok(); return; }
          if (enc && enc.done) enc.done();
          var rm = reducedMotion();
          enc = { t: 0, dur: rm ? 300 : 800, hold: 450, out: 250, done: ok }; enc.total = enc.dur + enc.hold + enc.out;
          // if the page is hidden no frames run; never leave the game waiting
          setTimeout(function () { if (enc && enc.done === ok) { enc.done = null; ok(); } }, enc.dur + 400);
          invalidate();
        });
      },
      say: function (text) {
        if (text === null || text === undefined || text === '') { bubble.style.opacity = '0'; bubble.style.visibility = 'hidden'; bubble.style.transform = 'translateY(12px)'; bubble.style.transitionDelay = '0s,0s,.18s'; return; }
        bubble.textContent = String(text);
        bubble.style.transitionDelay = '0s'; bubble.style.visibility = 'visible'; bubble.style.opacity = '1'; bubble.style.transform = 'translateY(0)';
      },
      debugGrid: function (on) { showGrid = !!on; invalidate(); },
      destroy: function () {
        if (dead) return; dead = true; cancelled = true;
        if (raf) cancelAnimationFrame(raf); raf = 0;
        if (stepAbort) stepAbort();                              // let a walk in progress finish its promise
        if (enc && enc.done) { var d = enc.done; enc.done = null; d(); }
        if (ro) ro.disconnect();
        window.removeEventListener('resize', measure); window.removeEventListener('orientationchange', measure);
        root.removeEventListener('click', onClick);
        if (root.parentNode) root.parentNode.removeChild(root);
        tapFn = null; map = null; img = null;
      }
    };
    measure();
    return api;
  }

  window.MMMapView = { create: create };
})();
