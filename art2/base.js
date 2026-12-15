/* Math Monsters art2/base.js
   Shared runtime for the "detailed cartoon" art: injected CSS, MM_SPRITE (three stacked poses),
   Anim (pose-switching battle animations) and MM_ARENA (forest / scrapyard / manor backdrops).
   Plain browser JS. Loads after art.js; monster files (MM_ART2) may load before or after. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : {};
  var DOC = typeof document !== 'undefined' ? document : null;

  /* ------------------------------------------------------------------ *
   *  CSS
   * ------------------------------------------------------------------ */
  var CSS = [
    /* sprites + pose switching */
    '.mm-sprite{display:block;width:100%;height:100%;overflow:visible}',
    '.mm-mon{position:relative;display:block;width:100%;height:100%;line-height:0}',
    '.mm-mon>.mm-pose{position:absolute;left:0;top:0;width:100%;height:100%;display:none}',
    '.mm-mon>.mm-pose>svg{display:block;width:100%;height:100%;overflow:visible}',
    '.mm-mon[data-pose="idle"]>.mm-pose-idle,.mm-mon[data-pose="attack"]>.mm-pose-attack,.mm-mon[data-pose="hurt"]>.mm-pose-hurt,.mm-mon>.mm-pose-all{display:block}',
    /* idle loop (from the style-test kit) */
    '.an-breathe{transform-box:fill-box;transform-origin:50% 100%;animation:mm-breathe 2.8s ease-in-out infinite}',
    '.an-nod{animation:mm-nod 2.8s ease-in-out infinite .2s}',
    '.an-sway{animation:mm-sway 3.2s ease-in-out infinite}',
    '.an-bob{animation:mm-bob 2.2s ease-in-out infinite}',
    '.an-swing{animation:mm-swing 2.2s ease-in-out infinite}',
    '.an-swing2{animation:mm-swing 2.2s ease-in-out infinite reverse}',
    '.an-pulse{animation:mm-pulse 1.5s ease-in-out infinite}',
    '.an-float{animation:mm-float 3.4s ease-in-out infinite}',
    '.an-wisp{animation:mm-pulse 3.4s ease-in-out infinite}',
    '.an-twinkle{animation:mm-pulse 2.4s ease-in-out infinite}',
    '.an-shaft{animation:mm-shaft 6s ease-in-out infinite}',
    '.blink{opacity:0;animation:mm-blink 4.6s linear infinite}',
    '@keyframes mm-breathe{50%{transform:scaleY(1.035)}}',
    '@keyframes mm-nod{50%{transform:translateY(2.4px)}}',
    '@keyframes mm-sway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(4deg)}}',
    '@keyframes mm-bob{50%{transform:translateY(-3px)}}',
    '@keyframes mm-swing{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}',
    '@keyframes mm-pulse{0%,100%{opacity:.45}50%{opacity:1}}',
    '@keyframes mm-float{50%{transform:translateY(-8px)}}',
    '@keyframes mm-shaft{0%,100%{opacity:.75}50%{opacity:1}}',
    '@keyframes mm-blink{0%,93%,100%{opacity:0}94.5%,98%{opacity:1}}',
    /* arena ambience */
    '.mm-ar-shaft{animation:mm-shaft 7s ease-in-out infinite}',
    '.mm-ar-twinkle{animation:mm-pulse 3.2s ease-in-out infinite}',
    '.mm-ar-twinkle2{animation:mm-pulse 4.4s ease-in-out infinite -2s}',
    '.mm-ar-drift{animation:mm-drift 26s ease-in-out infinite}',
    '.mm-ar-drift2{animation:mm-drift 38s ease-in-out infinite reverse}',
    '.mm-ar-rise{animation:mm-rise 9s ease-in-out infinite}',
    '@keyframes mm-drift{0%,100%{transform:translateX(-26px)}50%{transform:translateX(30px)}}',
    '@keyframes mm-rise{0%,100%{transform:translateY(5px)}50%{transform:translateY(-9px)}}',
    /* effects layer */
    '.mm-fx2{position:fixed;left:0;top:0;pointer-events:none;z-index:9999;line-height:0}',
    '.mm-fx2 svg{display:block;width:100%;height:100%;overflow:visible}',
    /* freeze + reduced motion */
    '.mm-still,.mm-still *{animation:none!important}',
    '@media (prefers-reduced-motion:reduce){.mm-mon *,.mm-sprite *,[class*="an-"],.blink,[class*="mm-ar-"]{animation:none!important;transition:none!important}.mm-fx2{display:none!important}}'
  ].join('\n');
  try {
    if (DOC && !DOC.querySelector('style[data-mm-art2]')) {
      var st = DOC.createElement('style');
      st.setAttribute('data-mm-art2', '');
      st.textContent = CSS;
      (DOC.head || DOC.documentElement).appendChild(st);
    }
  } catch (e) { /* no document */ }

  /* ------------------------------------------------------------------ *
   *  MM_SPRITE
   * ------------------------------------------------------------------ */
  var POSES = ['idle', 'attack', 'hurt'];
  function MM_SPRITE(id, opts) {
    opts = opts || {};
    var a2 = W.MM_ART2 && W.MM_ART2[id], cls = 'mm-mon' + (opts.still ? ' mm-still' : ''), body = '';
    if (a2 && typeof a2 === 'object' && (a2.idle || a2.attack || a2.hurt)) {
      var base = a2.idle || a2.attack || a2.hurt;
      body = POSES.map(function (p) { return '<div class="mm-pose mm-pose-' + p + '">' + (a2[p] || base) + '</div>'; }).join('');
    } else {
      var old = typeof a2 === 'string' ? a2 : (W.MONSTER_ART && W.MONSTER_ART[id]);
      if (!old) old = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" class="mm-sprite" aria-hidden="true"><ellipse cx="100" cy="182" rx="52" ry="9" fill="#0b1a12" opacity=".3"/><circle cx="100" cy="112" r="62" fill="#b9b3c6" stroke="#2a2433" stroke-width="5"/><circle cx="80" cy="100" r="8" fill="#2a2433"/><circle cx="120" cy="100" r="8" fill="#2a2433"/><path d="M78 134q22 16 44 0" fill="none" stroke="#2a2433" stroke-width="5" stroke-linecap="round"/></svg>';
      body = '<div class="mm-pose mm-pose-all">' + old + '</div>';
    }
    return '<div class="' + cls + '" data-pose="idle" data-mm-id="' + String(id).replace(/[^\w-]/g, '') + '">' + body + '</div>';
  }
  W.MM_SPRITE = MM_SPRITE;

  /* ------------------------------------------------------------------ *
   *  Anim
   * ------------------------------------------------------------------ */
  var OLD = W.Anim || {};
  function f(n) { return Math.round(n * 10) / 10; }
  function reduced() {
    try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  function px(x, y) { return f(x) + 'px ' + f(y) + 'px'; }

  function monOf(el) {
    try { return el && (el.classList && el.classList.contains('mm-mon') ? el : el.querySelector('.mm-mon')); } catch (e) { return null; }
  }
  function setPose(el, pose) { var m = monOf(el); if (m && m.getAttribute('data-pose') !== pose) m.setAttribute('data-pose', pose); }
  function bump(el) { el.__mmTok = (el.__mmTok || 0) + 1; return el.__mmTok; }
  function poseIf(el, tok, pose) { if (el && el.__mmTok === tok) setPose(el, pose); }

  /* never animate an element carrying a filter or blend mode: step down to the sprite box instead */
  function plain(el) {
    try {
      var cs = getComputedStyle(el);
      if (cs.filter && cs.filter !== 'none') return false;
      if (cs.mixBlendMode && cs.mixBlendMode !== 'normal') return false;
      if (cs.backdropFilter && cs.backdropFilter !== 'none') return false;
    } catch (e) { /* assume fine */ }
    return true;
  }
  function mover(el) {
    if (!el) return null;
    if (plain(el)) return el;
    var m = monOf(el);
    return m && m !== el && plain(m) ? m : null;
  }

  function run(el, frames, opt) {
    return new Promise(function (res) {
      if (!el || typeof el.animate !== 'function' || reduced()) return res();
      var done = false, a;
      function fin() { if (!done) { done = true; res(); } }
      try { a = el.animate(frames, opt); } catch (e) { return res(); }
      a.onfinish = fin; a.oncancel = fin;
      setTimeout(fin, (opt.duration || 0) + (opt.delay || 0) + 150);
    });
  }
  /* sign of the horizontal flip applied by ancestors (the page mirrors the enemy with scaleX(-1)) */
  function flipOf(el) {
    var s = 1, p = el && el.parentElement, n = 0;
    try {
      while (p && n++ < 12) {
        var cs = getComputedStyle(p), t = cs.transform, m;
        if (t && t !== 'none' && (m = /matrix(?:3d)?\(\s*(-?[\d.eE+-]+)/.exec(t)) && parseFloat(m[1]) < 0) s = -s;
        if (cs.scale && cs.scale !== 'none' && parseFloat(cs.scale) < 0) s = -s;
        p = p.parentElement;
      }
    } catch (e) { /* ignore */ }
    return s;
  }
  function centre(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }

  function fx(x, y, size, html, frames, dur, ease) {
    if (reduced() || !DOC) return Promise.resolve();
    var d;
    try {
      d = DOC.createElement('div');
      d.className = 'mm-fx2';
      d.style.width = f(size) + 'px'; d.style.height = f(size) + 'px';
      d.style.left = f(x - size / 2) + 'px'; d.style.top = f(y - size / 2) + 'px';
      d.innerHTML = html;
      DOC.body.appendChild(d);
    } catch (e) { return Promise.resolve(); }
    function gone() { if (d.parentNode) d.parentNode.removeChild(d); }
    return run(d, frames, { duration: dur, easing: ease || 'ease-out', fill: 'both' }).then(gone, gone);
  }

  /* ---- effect drawings (detailed cartoon: dark outline, layered colour, light edge) ---- */
  function starPath(ro, ri, n, a0) {
    var d = '';
    for (var i = 0; i < n * 2; i++) { var a = (a0 || 0) + i * Math.PI / n, r = i % 2 ? ri : ro; d += (i ? 'L' : 'M') + f(r * Math.sin(a)) + ' ' + f(-r * Math.cos(a)); }
    return d + 'Z';
  }
  function svgBox(v, body) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (-v) + ' ' + (-v) + ' ' + (2 * v) + ' ' + (2 * v) + '" aria-hidden="true">' + body + '</svg>'; }
  var BURST = svgBox(60,
    '<path d="' + starPath(56, 30, 11, 0.1) + '" fill="#ff8a2a" stroke="#7a2412" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="' + starPath(44, 24, 11, 0.1) + '" fill="#ffc531" transform="translate(-1.5 -2)"/>' +
    '<path d="' + starPath(31, 16, 9, 0.35) + '" fill="#fff0a0" transform="translate(-2 -3)"/>' +
    '<path d="' + starPath(18, 8, 7, 0) + '" fill="#ffffff" transform="translate(-2 -3)"/>' +
    '<path d="M-30 -22q6 -10 16 -14M-36 -6q0 -5 2 -9" fill="none" stroke="#fff8d0" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>' +
    '<path d="M26 30q6 -4 9 -10" fill="none" stroke="#e2561c" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>');
  var RING = svgBox(60, '<circle r="46" fill="none" stroke="#7a2412" stroke-width="9" opacity=".55"/><circle r="46" fill="none" stroke="#fff3b8" stroke-width="5"/>');
  function miniStar(fill, ol) {
    return svgBox(12, '<path d="' + starPath(10, 4.4, 5, 0) + '" fill="' + fill + '" stroke="' + ol + '" stroke-width="2" stroke-linejoin="round"/><path d="M-3.5 -1.5l2 -4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>');
  }
  var STAR_Y = miniStar('#ffd84a', '#7a2412'), STAR_W = miniStar('#fff6d8', '#b0621c');
  var CLOUD = 'M-34 14a13 13 0 0 1 -3 -25a17 17 0 0 1 30 -9a15 15 0 0 1 28 6a13 13 0 0 1 10 23a9 9 0 0 1 -9 5z';
  var PUFF = svgBox(50,
    '<path d="' + CLOUD + '" fill="#cfc5b0" stroke="#5d5548" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M-31 10a10 10 0 0 1 -2 -18a14 14 0 0 1 26 -8a13 13 0 0 1 24 6a10 10 0 0 1 9 14z" fill="#fbf6ea"/>' +
    '<path d="M-22 -8a10 10 0 0 1 12 -9M6 -12a9 9 0 0 1 9 -3" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M-14 6q6 4 13 0M10 5q5 3 10 0" fill="none" stroke="#cfc5b0" stroke-width="3" stroke-linecap="round"/>');
  var TICKS = svgBox(50, '<g fill="none" stroke-linecap="round"><path d="M-40 -18l-8 -5M-44 2h-9M-40 20l-8 6M38 -20l8 -5M43 0h9M38 20l8 6" stroke="#5d5548" stroke-width="7"/><path d="M-40 -18l-8 -5M-44 2h-9M-40 20l-8 6M38 -20l8 -5M43 0h9M38 20l8 6" stroke="#fff6d8" stroke-width="3.5"/></g>');
  var PLUS = svgBox(12,
    '<path d="M-3.5 -9.5h7v6h6v7h-6v6h-7v-6h-6v-7h6Z" fill="#35b56a" stroke="#14613a" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M-2.5 -8.5h5v6h6v5h-6v6h-5v-6h-6v-5h6Z" fill="#7df0a4" transform="translate(-.5 -.6)"/>' +
    '<path d="M-2 -7v3.5M-7.5 -1.5h3" stroke="#f0fff2" stroke-width="1.5" stroke-linecap="round"/>');
  var SPARK = svgBox(12,
    '<path d="M0 -10Q1.6 -1.6 10 0Q1.6 1.6 0 10Q-1.6 1.6 -10 0Q-1.6 -1.6 0 -10Z" fill="#f4fff0" stroke="#2f9d5e" stroke-width="1.8" stroke-linejoin="round"/><circle r="2" fill="#baffd0"/>');
  var HEART = svgBox(12,
    '<path d="M0 9C-12 0 -9 -9 -4 -9C-1.5 -9 0 -7 0 -5.5C0 -7 1.5 -9 4 -9C9 -9 12 0 0 9Z" fill="#ff7a9c" stroke="#8a1f44" stroke-width="2" stroke-linejoin="round"/><path d="M-5.5 -5.5q1 -1.800 3 -1.800" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>');
  var AURA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -60 120 120" aria-hidden="true"><ellipse rx="52" ry="15" fill="none" stroke="#14613a" stroke-width="7" opacity=".45"/><ellipse rx="52" ry="15" fill="none" stroke="#7df0a4" stroke-width="4"/><path d="M-50 -4a52 15 0 0 1 44 -10.500" fill="none" stroke="#f0fff2" stroke-width="2.500" stroke-linecap="round"/></svg>';
  var GLOW = '<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle,rgba(190,255,210,.55) 0,rgba(120,240,160,.4) 38%,rgba(110,235,150,0) 70%)"></div>';

  function sparks(cx, cy, ux, uy, n, spread, dist, size, dur) {
    var jobs = [];
    for (var i = 0; i < n; i++) {
      var a = Math.atan2(uy, ux) + (i / (n - 1 || 1) - 0.5) * spread + (i % 2 ? 0.12 : -0.1);
      var d = dist * (0.75 + ((i * 37) % 50) / 100), sx = Math.cos(a) * d, sy = Math.sin(a) * d - d * 0.15, s = size * (0.7 + ((i * 53) % 60) / 100);
      jobs.push(fx(cx, cy, s, i % 3 === 1 ? STAR_W : STAR_Y, [
        { transform: 'translate(0px,0px) scale(.3) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + f(sx * 0.8) + 'px,' + f(sy * 0.8) + 'px) scale(1) rotate(' + (i % 2 ? -150 : 150) + 'deg)', opacity: 1, offset: 0.55 },
        { transform: 'translate(' + f(sx) + 'px,' + f(sy + d * 0.22) + 'px) scale(.5) rotate(' + (i % 2 ? -260 : 260) + 'deg)', opacity: 0 }
      ], dur));
    }
    return jobs;
  }

  function strike(aEl, tEl, o) {
    if (!aEl || !tEl || reduced() || !DOC) return Promise.resolve();
    var a = mover(aEl), t = mover(tEl), ca, ct;
    try { ca = centre(aEl); ct = centre(tEl); } catch (e) { return Promise.resolve(); }
    var tokA = bump(aEl), tokT = bump(tEl);
    var dx = ct.x - ca.x, dy = ct.y - ca.y, dist = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / dist, uy = dy / dist;
    if (dist < 2) { ux = 1; uy = 0; }
    var L = Math.min(dist * o.reach, o.max), fa = a ? flipOf(a) : 1, ft = t ? flipOf(t) : 1, dir = (ux >= 0 ? 1 : -1);
    var hit = o.dur * o.hitAt, wind = o.dur * 0.24, jobs = [];
    /* attacker: wind-up in idle, attack pose through the lunge, idle again on the way home */
    jobs.push(run(a, [
      { translate: '0px 0px', rotate: '0deg', scale: '1 1', easing: 'ease-out' },
      { translate: px(-ux * o.back * fa, -uy * o.back), rotate: f(-dir * fa * o.tilt * 0.6) + 'deg', scale: '0.93 1.06', offset: 0.24, easing: 'cubic-bezier(.5,0,.9,.4)' },
      { translate: px(ux * L * fa, uy * L - o.hop), rotate: f(dir * fa * o.tilt) + 'deg', scale: '1.09 0.94', offset: o.hitAt, easing: 'ease-out' },
      { translate: px(ux * L * 0.92 * fa, uy * L * 0.92), rotate: f(dir * fa * o.tilt * 0.5) + 'deg', scale: '1 1', offset: o.hitAt + o.hang, easing: 'ease-in-out' },
      { translate: '0px 0px', rotate: '0deg', scale: '1 1' }
    ], { duration: o.dur }));
    jobs.push(wait(wind).then(function () { poseIf(aEl, tokA, 'attack'); }));
    jobs.push(wait(o.dur * (o.hitAt + o.hang + 0.08)).then(function () { poseIf(aEl, tokA, 'idle'); }));
    /* target: hurt pose at impact, knock-back, back to idle */
    var k = o.knock;
    jobs.push(run(t, o.flash ? [
      { translate: '0px 0px', rotate: '0deg', scale: '1 1', opacity: 1, easing: 'ease-out' },
      { translate: px(ux * k * ft, uy * k - 6), rotate: f(dir * ft * 10) + 'deg', scale: '0.92 1.07', opacity: 0.3, offset: 0.14 },
      { translate: px(ux * k * 0.85 * ft, uy * k * 0.85), rotate: f(dir * ft * 7) + 'deg', scale: '1.04 0.97', opacity: 1, offset: 0.28 },
      { translate: px(ux * k * 0.6 * ft, uy * k * 0.6), rotate: f(dir * ft * 4) + 'deg', scale: '1 1', opacity: 0.4, offset: 0.42 },
      { translate: px(ux * k * 0.5 * ft, uy * k * 0.5), rotate: f(dir * ft * 3) + 'deg', scale: '1 1', opacity: 1, offset: 0.56 },
      { translate: px(-ux * k * 0.12 * ft, 0), rotate: f(-dir * ft * 2) + 'deg', scale: '1 1', opacity: 1, offset: 0.84 },
      { translate: '0px 0px', rotate: '0deg', scale: '1 1', opacity: 1 }
    ] : [
      { translate: '0px 0px', rotate: '0deg', easing: 'ease-out' },
      { translate: px(ux * k * ft, uy * k), rotate: f(dir * ft * 3) + 'deg', offset: 0.3 },
      { translate: px(ux * k * 0.6 * ft, uy * k * 0.6), rotate: f(dir * ft * 1.5) + 'deg', offset: 0.7 },
      { translate: '0px 0px', rotate: '0deg' }
    ], { duration: o.recoil, delay: hit }));
    jobs.push(wait(hit).then(function () { poseIf(tEl, tokT, 'hurt'); }));
    jobs.push(wait(hit + o.hurtFor).then(function () { poseIf(tEl, tokT, 'idle'); }));
    /* effects at the point of contact */
    var size = Math.max(64, Math.min(ct.w, ct.h) * o.fxSize), ix = ct.x - ux * ct.w * 0.2, iy = ct.y - uy * ct.h * 0.2;
    jobs.push(wait(hit).then(function () {
      var js = [];
      if (o.flash) {
        js.push(fx(ix, iy, size * 1.25, RING, [
          { transform: 'scale(.25)', opacity: 0.95 }, { transform: 'scale(1.15)', opacity: 0 }], 360));
        js.push(fx(ix, iy, size, BURST, [
          { transform: 'scale(.2) rotate(-24deg)', opacity: 1, easing: 'cubic-bezier(.2,1.4,.5,1)' },
          { transform: 'scale(1.08) rotate(4deg)', opacity: 1, offset: 0.4 },
          { transform: 'scale(1) rotate(8deg)', opacity: 1, offset: 0.62 },
          { transform: 'scale(1.3) rotate(16deg)', opacity: 0 }], 420, 'linear'));
        js = js.concat(sparks(ix, iy, ux, uy, 6, 3.6, size * 0.95, size * 0.3, 520));
      } else {
        js.push(fx(ix, iy, size, TICKS, [
          { transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.5 }, { transform: 'scale(1.2)', opacity: 0 }], 260));
        js.push(fx(ix, iy + size * 0.1, size * 0.8, PUFF, [
          { transform: 'scale(.4) translateY(6px)', opacity: 1 },
          { transform: 'scale(1) translateY(-4px)', opacity: 1, offset: 0.5 },
          { transform: 'scale(1.15) translateY(-14px)', opacity: 0 }], 380));
      }
      return Promise.all(js);
    }));
    function settle() { poseIf(aEl, tokA, 'idle'); poseIf(tEl, tokT, 'idle'); }
    return Promise.all(jobs).then(settle, settle);
  }

  function clearState(el) {
    if (!el) return;
    try {
      bump(el);
      var list = [el], m = monOf(el);
      if (m && m !== el) list.push(m);
      list.forEach(function (n) {
        if (n.getAnimations) n.getAnimations().forEach(function (a) { try { a.cancel(); } catch (e) { } });
        ['translate', 'rotate', 'scale', 'opacity', 'transform-origin'].forEach(function (p) { n.style.removeProperty(p); });
        n.classList.remove('mm-fainted');
      });
      setPose(el, 'idle');
    } catch (e) { /* ignore */ }
  }

  var Anim = {
    attack: function (a, t) {
      try { return strike(a, t, { reach: 0.62, max: 190, back: 16, tilt: 9, hop: 8, dur: 620, hitAt: 0.5, hang: 0.16, knock: 22, recoil: 520, hurtFor: 620, flash: true, fxSize: 0.8 }).catch(function () { }); }
      catch (e) { return Promise.resolve(); }
    },
    graze: function (a, t) {
      try { return strike(a, t, { reach: 0.3, max: 70, back: 7, tilt: 4, hop: 0, dur: 480, hitAt: 0.52, hang: 0.1, knock: 6, recoil: 240, hurtFor: 300, flash: false, fxSize: 0.5 }).catch(function () { }); }
      catch (e) { return Promise.resolve(); }
    },
    heal: function (el) {
      try {
        if (!el || reduced() || !DOC) return Promise.resolve();
        var tok = bump(el), m = mover(el), c = centre(el), big = Math.max(80, Math.max(c.w, c.h)), jobs = [];
        setPose(el, 'idle');
        jobs.push(run(m, [
          { scale: '1 1', translate: '0px 0px', easing: 'ease-out' },
          { scale: '1.06 0.95', translate: '0px 2px', offset: 0.14, easing: 'ease-out' },
          { scale: '0.97 1.09', translate: '0px -10px', offset: 0.42, easing: 'ease-in-out' },
          { scale: '1.04 0.97', translate: '0px 0px', offset: 0.74 },
          { scale: '1 1', translate: '0px 0px' }
        ], { duration: 820 }));
        jobs.push(fx(c.x, c.y, big * 1.25, GLOW, [
          { transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(.95)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.15)', opacity: 0 }], 820));
        [0, 170].forEach(function (dl, j) {
          jobs.push(wait(dl).then(function () {
            return fx(c.x, c.y + c.h * 0.36, big * 1.05, AURA, [
              { transform: 'translateY(0px) scale(' + (j ? 0.8 : 1) + ')', opacity: 0 },
              { transform: 'translateY(' + f(-c.h * 0.25) + 'px) scale(' + (j ? 0.74 : 0.92) + ')', opacity: 1, offset: 0.3 },
              { transform: 'translateY(' + f(-c.h * 0.74) + 'px) scale(' + (j ? 0.5 : 0.62) + ')', opacity: 0 }], 640, 'ease-in-out');
          }));
        });
        for (var i = 0; i < 11; i++) {
          (function (i) {
            var ox = (((i * 37 + 11) % 100) / 100 - 0.5) * c.w * 0.95, oy = (((i * 61) % 100) / 100 - 0.25) * c.h * 0.6;
            var s = big * (0.1 + (i % 3) * 0.035), rise = big * (0.22 + (i % 4) * 0.06), sw = (i % 2 ? 1 : -1) * big * 0.04;
            jobs.push(wait(i * 50).then(function () {
              return fx(c.x + ox, c.y + oy, s, i % 5 === 4 ? HEART : (i % 2 ? SPARK : PLUS), [
                { transform: 'translate(0px,8px) scale(.2) rotate(' + (i % 2 ? -30 : 0) + 'deg)', opacity: 0 },
                { transform: 'translate(' + f(sw) + 'px,' + f(-rise * 0.45) + 'px) scale(1.1) rotate(' + (i % 2 ? 20 : 0) + 'deg)', opacity: 1, offset: 0.35 },
                { transform: 'translate(' + f(-sw * 0.5) + 'px,' + f(-rise) + 'px) scale(.6) rotate(' + (i % 2 ? 60 : 0) + 'deg)', opacity: 0 }
              ], 640);
            }));
          })(i);
        }
        function done() { poseIf(el, tok, 'idle'); }
        return Promise.all(jobs).then(done, done);
      } catch (e) { return Promise.resolve(); }
    },
    roll: function (tray, dice) {
      try {
        if (typeof OLD.roll === 'function') return Promise.resolve(OLD.roll(tray, dice)).catch(function () { });
        if (tray && typeof W.DIE_SVG === 'function' && Array.isArray(dice)) {
          tray.innerHTML = dice.map(function (d) { return '<span class="mm-die">' + W.DIE_SVG(d) + '</span>'; }).join('');
        }
      } catch (e) { /* ignore */ }
      return Promise.resolve();
    },
    faint: function (el) {
      try {
        if (!el) return Promise.resolve();
        bump(el);
        setPose(el, 'hurt');
        var m = mover(el), h = 0, c = null;
        try { c = centre(el); h = c.h; } catch (e) { }
        /* fall backwards whichever way the monster faces (the mirrored enemy faces left) */
        var mon = monOf(el), sg = (mon && mon !== m ? flipOf(mon) : 1) * (m ? flipOf(m) : 1) * (mon && mon === m ? flipOf(m) : 1);
        var drop = f(Math.max(10, h * 0.18)), rot = f(-80 * sg) + 'deg';
        var land = function () {
          try {
            if (m) { m.style.translate = '0px ' + drop + 'px'; m.style.rotate = rot; m.style.opacity = '0.25'; }
            el.classList.add('mm-fainted');
          } catch (e) { }
        };
        if (!m || reduced() || typeof m.animate !== 'function') { land(); return Promise.resolve(); }
        var p = run(m, [
          { translate: '0px 0px', rotate: '0deg', scale: '1 1', opacity: 1, easing: 'ease-in-out' },
          { translate: '-3px 0px', rotate: f(-4 * sg) + 'deg', scale: '1 1', opacity: 1, offset: 0.1 },
          { translate: '3px 0px', rotate: f(5 * sg) + 'deg', scale: '1 1', opacity: 1, offset: 0.2 },
          { translate: '-2px 0px', rotate: f(-3 * sg) + 'deg', scale: '1.04 0.96', opacity: 1, offset: 0.3, easing: 'ease-out' },
          { translate: '0px -12px', rotate: f(8 * sg) + 'deg', scale: '0.97 1.04', opacity: 1, offset: 0.44, easing: 'ease-in' },
          { translate: '0px ' + drop + 'px', rotate: f(-86 * sg) + 'deg', scale: '1 1', opacity: 1, offset: 0.72, easing: 'ease-out' },
          { translate: '0px ' + f(drop - 6) + 'px', rotate: f(-75 * sg) + 'deg', scale: '1 1', opacity: 0.8, offset: 0.82, easing: 'ease-in' },
          { translate: '0px ' + drop + 'px', rotate: rot, scale: '1 1', opacity: 0.25 }
        ], { duration: 980 }).then(land, land);
        var q = wait(980 * 0.72).then(function () {
          if (!c) return;
          var s = Math.max(60, c.w * 0.5), y = c.y + c.h * 0.42;
          return Promise.all([-1, 1].map(function (sg) {
            return fx(c.x + sg * c.w * 0.2, y, s, PUFF, [
              { transform: 'translate(0px,0px) scale(.4)', opacity: 1 },
              { transform: 'translate(' + f(sg * c.w * 0.22) + 'px,-6px) scale(1)', opacity: 0.9, offset: 0.5 },
              { transform: 'translate(' + f(sg * c.w * 0.32) + 'px,-14px) scale(1.2)', opacity: 0 }], 420);
          }));
        });
        return Promise.all([p, q]).then(function () { }, function () { });
      } catch (e) { return Promise.resolve(); }
    },
    reset: function (el) { clearState(el); return Promise.resolve(); }
  };
  W.Anim = Anim;

  /* ------------------------------------------------------------------ *
   *  Arenas
   * ------------------------------------------------------------------ */
  function rng(seed) { var s = seed; return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
  function Scene(name) {
    var n = 0, defs = '', k = {}, pre = 'arena-' + name + '-';
    function stops(a) { return a.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join(''); }
    k.lin = function (st, x1, y1, x2, y2, user) {
      var g = pre + (n++);
      defs += '<linearGradient id="' + g + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' + (user ? ' gradientUnits="userSpaceOnUse"' : '') + '>' + stops(st) + '</linearGradient>';
      return 'url(#' + g + ')';
    };
    k.rad = function (st, cx, cy, r) {
      var g = pre + (n++);
      defs += '<radialGradient id="' + g + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' + stops(st) + '</radialGradient>';
      return 'url(#' + g + ')';
    };
    k.clip = function (d) { var c = pre + (n++); defs += '<clipPath id="' + c + '"><path d="' + d + '"/></clipPath>'; return 'url(#' + c + ')'; };
    k.out = function (body) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" class="mm-arena mm-arena-' + name + '" aria-hidden="true" focusable="false"><defs>' + defs + '</defs>' + body + '</svg>';
    };
    return k;
  }
  function ln(d, col, w, extra) { return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>'; }
  function P(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function OP(d, fill, ol, sw, extra) { return '<path d="' + d + '" fill="' + fill + '" stroke="' + ol + '" stroke-width="' + (sw || 3) + '" stroke-linejoin="round" stroke-linecap="round"' + (extra || '') + '/>'; }
  function E(cx, cy, rx, ry, fill, extra) { return '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function scallop(y, rmin, rmax, seed, drop) {
    var r = rng(seed), d = 'M-40 460L-40 ' + y, cx = -40;
    while (cx < 840) { var rad = rmin + r() * (rmax - rmin), yy = y + (r() - 0.5) * drop; d += 'A' + f(rad) + ' ' + f(rad * (0.8 + r() * 0.5)) + ' 0 0 1 ' + f(cx + rad * 1.7) + ' ' + f(yy); cx += rad * 1.7; }
    return d + 'L840 460Z';
  }
  function hang(rmin, rmax, seed, fn) {
    var r = rng(seed), d = 'M840 -20L840 ' + f(fn(840)), cx = 840;
    while (cx > -40) { var rad = rmin + r() * (rmax - rmin), nx = cx - rad * 1.7; d += 'A' + f(rad) + ' ' + f(rad * (0.8 + r() * 0.4)) + ' 0 0 1 ' + f(nx) + ' ' + f(fn(nx) + (r() - 0.5) * 14); cx = nx; }
    return d + 'L-40 -20Z';
  }
  /* point on the battle floor ellipse */
  var FX = 400, FY = 390, FRX = 384, FRY = 56;
  function onFloor(a, k) { k = k == null ? 1 : k; return [FX + FRX * k * Math.cos(a), FY + FRY * k * Math.sin(a)]; }
  function rimPath(th) { return 'M' + (FX - FRX) + ' ' + FY + 'A' + FRX + ' ' + FRY + ' 0 0 0 ' + (FX + FRX) + ' ' + FY + 'l-6 ' + th + 'A' + (FRX - 6) + ' ' + (FRY - 2) + ' 0 0 1 ' + (FX - FRX + 6) + ' ' + (FY + th) + 'Z'; }
  function motes(r, n, x0, x1, y0, y1, rmin, rmax) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<circle cx="' + f(x0 + r() * (x1 - x0)) + '" cy="' + f(y0 + r() * (y1 - y0)) + '" r="' + f(rmin + r() * (rmax - rmin)) + '" opacity="' + f(0.35 + r() * 0.55) + '"/>';
    return s;
  }

  /* ============================ FOREST ============================ */
  function forest() {
    var k = Scene('forest'), r = rng(7), s = '', i, x, y;
    s += '<rect width="800" height="450" fill="' + k.lin([[0, '#9fdcf0'], [0.45, '#d4f3e2'], [0.7, '#fbf6c8']], 0, 0, 0, 1) + '"/>';
    s += '<circle cx="250" cy="120" r="270" fill="' + k.rad([[0, '#fffbe0', 0.95], [0.4, '#fff6c0', 0.5], [1, '#fff6c0', 0]], 0.5, 0.5, 0.5) + '"/>';
    /* far hills + misty trunks */
    s += P('M-20 236Q120 146 260 216Q380 156 520 211Q660 146 820 226V460H-20Z', '#c2e9dc');
    s += P(scallop(214, 12, 22, 3, 14), '#a9dcc9');
    var tr = '';
    for (i = 0; i < 13; i++) { x = 70 + i * 54 + r() * 26; var w = 5 + r() * 7; tr += 'M' + f(x - 2) + ' 320L' + f(x + 1.5) + ' 60h' + f(w - 2) + 'L' + f(x + w + 3) + ' 320Z'; if (i % 3 === 0) tr += 'M' + f(x + w / 2) + ' 236l' + f(16 + r() * 10) + ' -22l3 3l-' + f(14 + r() * 8) + ' 26Z'; }
    s += P(tr, '#8ccdb6', ' opacity=".5"');
    s += P(scallop(244, 18, 32, 11, 18), '#74c0a2');
    tr = '';
    for (i = 0; i < 9; i++) { x = 40 + i * 90 + r() * 30; tr += 'M' + f(x) + ' 300L' + f(x + 3) + ' ' + f(226 + r() * 10) + 'L' + f(x + 9) + ' 300Z'; }
    s += P(tr, '#5aa586', ' opacity=".7"');
    s += '<rect y="196" width="800" height="120" fill="' + k.lin([[0, '#ffffff', 0], [0.55, '#ffffff', 0.5], [1, '#ffffff', 0]], 0, 0, 0, 1) + '"/>';
    /* near bushes */
    s += P(scallop(276, 26, 44, 23, 22), '#4ba57c') + P(scallop(290, 22, 38, 31, 18), '#3b9370');
    var hl = '';
    for (i = 0; i < 30; i++) { x = r() * 800; y = 258 + r() * 34; hl += 'M' + f(x) + ' ' + f(y) + 'a' + f(10 + r() * 8) + ' ' + f(8 + r() * 5) + ' 0 0 1 ' + f(18 + r() * 12) + ' 2'; }
    s += ln(hl, '#7fd09a', 3, ' opacity=".7"');
    var bf = '';
    for (i = 0; i < 14; i++) { x = 120 + r() * 560; y = 276 + r() * 26; bf += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(2 + r() * 1.5) + '" fill="' + ['#ff8fb0', '#ffe27a', '#ffffff'][i % 3] + '"/>'; }
    s += bf;
    /* ground */
    s += P('M-20 322Q400 296 820 322V460H-20Z', k.lin([[0, '#93d968'], [1, '#4c9c46']], 0, 0, 0, 1));
    s += ln('M110 322q10 -12 14 0M150 318q8 -14 16 0M620 318q8 -12 14 0M660 322q10 -14 18 0M330 312q6 -10 12 0M470 311q6 -10 12 0', '#3e8c40', 2.5);
    /* side trunks */
    var bark = k.lin([[0, '#8a5d3c'], [0.6, '#5e3d29'], [1, '#3f281c']], 0, 0, 1, 0), bark2 = k.lin([[0, '#3f281c'], [0.5, '#5e3d29'], [1, '#8a5d3c']], 0, 0, 1, 0);
    s += OP('M-20 460V-10H50Q40 150 54 290Q62 360 104 440L52 432Q40 420 30 400Q14 436 -20 460Z', bark2, '#2c1b12') +
      ln('M10 40Q4 140 14 230M30 20Q24 120 34 220Q38 290 50 340M20 280Q24 340 12 400', '#2c1b12', 2.5, ' opacity=".5"') +
      ln('M48 30Q40 150 52 290Q58 340 78 392', '#ffe9a8', 3, ' opacity=".55"') +
      OP('M26 170q10 -8 18 2q4 12 -8 16q-12 0 -10 -18Z', '#3f281c', '#2c1b12', 2) + ln('M30 174q6 -4 10 1', '#8a5d3c', 2) +
      P('M-20 330Q10 318 34 340Q44 356 40 372Q10 360 -20 372Z', '#5fae4c', ' opacity=".9"') + ln('M-10 338q14 -6 28 4M0 352q12 -4 26 4', '#bdf07a', 2.5, ' opacity=".7"');
    s += OP('M820 460V-10H742Q756 150 740 290Q732 356 688 442L740 432Q754 420 764 400Q782 436 820 460Z', bark, '#2c1b12') +
      ln('M790 40Q796 140 784 230M768 20Q776 120 764 220Q760 290 746 340M778 280Q774 340 788 400', '#2c1b12', 2.5, ' opacity=".5"') +
      ln('M746 30Q758 150 744 290Q738 340 716 396', '#c9f0a0', 2.5, ' opacity=".35"') +
      /* bracket fungus */
      OP('M746 250q-22 -2 -24 12q14 6 26 0Z', '#f2b56a', '#3a2416', 2) + OP('M744 282q-18 -2 -20 10q12 6 22 0Z', '#e89a52', '#3a2416', 2) + ln('M728 258q8 -4 16 -3M729 289q7 -3 13 -3', '#fff0c4', 2);
    /* light shafts */
    var sh = k.lin([[0, '#fff8cc', 0.6], [1, '#fff8cc', 0]], 0, 0, 0, 1);
    s += '<g class="mm-ar-shaft"><path d="M190 -10H270L420 410H270Z" fill="' + sh + '"/><path d="M320 -10H352L500 390H430Z" fill="' + sh + '" opacity=".7"/><path d="M430 -10H500L680 390H570Z" fill="' + sh + '" opacity=".5"/></g>' +
      '<g class="mm-ar-twinkle2"><path d="M110 -10H150L250 410H170Z" fill="' + sh + '" opacity=".7"/><path d="M372 -10H398L560 380H520Z" fill="' + sh + '" opacity=".5"/></g>';
    /* platform */
    s += E(FX, FY + 34, FRX + 10, 52, '#235a36', ' opacity=".35"');
    s += OP(rimPath(22), k.lin([[0, '#9a6c46'], [1, '#5a3a27']], 0, 0, 0, 1), '#3a2416');
    var stn = '';
    for (i = 0; i < 18; i++) { var a = Math.PI * (0.06 + 0.88 * r()), p = onFloor(a, 0.985); stn += E(p[0], p[1] + 14, 5 + r() * 7, 3 + r() * 3, r() > 0.5 ? '#b58a60' : '#4a2f20', ' opacity=".7"'); }
    s += stn;
    s += E(FX, FY, FRX, FRY, k.rad([[0, '#d6f78e'], [0.6, '#a2de68'], [1, '#6fbb50']], 0.42, 0.38, 0.62), ' stroke="#2f6b34" stroke-width="3"');
    var fr = '';
    for (i = 0; i < 74; i++) { var a2 = Math.PI * (0.03 + 0.94 * i / 73), q = onFloor(a2), hgt = 9 + r() * 9; fr += 'M' + f(q[0] - 6) + ' ' + f(q[1] - 3) + 'L' + f(q[0] + (r() - 0.5) * 5) + ' ' + f(q[1] + hgt) + 'L' + f(q[0] + 6) + ' ' + f(q[1] - 3) + 'Z'; }
    s += OP(fr, '#7cc653', '#2f6b34', 1.8);
    /* dappled light on the grass */
    s += E(340, FY - 8, 220, 30, '#fffbd0', ' opacity=".3"') + E(250, FY + 14, 60, 9, '#fffbd0', ' opacity=".28"') + E(470, FY - 22, 70, 8, '#fffbd0', ' opacity=".3"') + E(560, FY + 20, 46, 7, '#fffbd0', ' opacity=".22"');
    var tf = '', fl = '';
    for (i = 0; i < 52; i++) {
      var a3 = r() * Math.PI * 2, rad3 = Math.sqrt(r()) * 0.92, tx = FX + (FRX - 18) * rad3 * Math.cos(a3), ty = FY - 2 + (FRY - 8) * rad3 * Math.sin(a3), sc = 0.7 + (ty - (FY - 50)) / 100;
      tf += '<path d="M' + f(tx - 5 * sc) + ' ' + f(ty) + 'q' + f(sc) + ' ' + f(-8 * sc) + ' ' + f(-2 * sc) + ' ' + f(-11 * sc) + 'q' + f(5 * sc) + ' ' + f(4 * sc) + ' ' + f(5 * sc) + ' ' + f(9 * sc) + 'q' + f(sc) + ' ' + f(-8 * sc) + ' ' + f(3 * sc) + ' ' + f(-13 * sc) + 'q' + f(3 * sc) + ' ' + f(6 * sc) + ' ' + f(sc) + ' ' + f(13 * sc) + 'q' + f(3 * sc) + ' ' + f(-5 * sc) + ' ' + f(6 * sc) + ' ' + f(-8 * sc) + 'q0 ' + f(6 * sc) + ' ' + f(-3 * sc) + ' ' + f(10 * sc) + 'Z" fill="' + (i % 3 ? '#58a845' : '#bdf07a') + '"/>';
      if (i % 4 === 0) { var fc = ['#ffffff', '#ffd2ea', '#fff08a'][i % 3], fx3 = tx + 14, fy3 = ty - 3; fl += '<g fill="' + fc + '"><circle cx="' + f(fx3 - 3) + '" cy="' + f(fy3) + '" r="2.6"/><circle cx="' + f(fx3 + 3) + '" cy="' + f(fy3) + '" r="2.6"/><circle cx="' + f(fx3) + '" cy="' + f(fy3 - 3) + '" r="2.6"/><circle cx="' + f(fx3) + '" cy="' + f(fy3 + 2.5) + '" r="2.6"/></g><circle cx="' + f(fx3) + '" cy="' + f(fy3) + '" r="1.7" fill="#ffab1c"/>'; }
    }
    s += tf + fl;
    /* mossy rocks at the back corners of the platform */
    var rock = k.lin([[0, '#b9c2b0'], [1, '#6f7a70']], 0.2, 0, 0.8, 1);
    s += OP('M56 372q-4 -22 16 -26q20 -2 26 16q4 10 -4 14q-22 6 -38 -4Z', rock, '#2f3b32', 2.5) + P('M60 356q8 -12 22 -9q8 2 12 8q-18 -6 -34 1Z', '#7cc653') + ln('M70 366q6 4 14 2', '#4f5a52', 2) +
      OP('M704 360q0 -18 18 -18q16 2 18 16q0 10 -8 12q-18 4 -28 -10Z', rock, '#2f3b32', 2.5) + P('M708 352q6 -10 16 -9q8 1 12 8q-14 -5 -28 1Z', '#7cc653') + ln('M716 362q6 3 12 1', '#4f5a52', 2);
    /* canopy */
    s += P(hang(30, 52, 5, function (x) { var t = (x - 400) / 400; return 34 + 74 * t * t; }), '#256f50');
    s += P(hang(24, 42, 9, function (x) { var t = (x - 400) / 400; return 14 + 70 * t * t; }), '#34905f');
    var lf = '', lf2 = '';
    for (i = 0; i < 38; i++) { x = r() * 800; var t2 = (x - 400) / 400, yb = (8 + 60 * t2 * t2) * r(), seg = 'M' + f(x) + ' ' + f(yb + 8) + 'a' + f(12 + r() * 10) + ' ' + f(9 + r() * 6) + ' 0 0 1 ' + f(22 + r() * 14) + ' 3'; if (r() > 0.4) lf += seg; else lf2 += seg; }
    s += ln(lf, '#7ed486', 3.5, ' opacity=".8"') + ln(lf2, '#c8f59a', 3.5, ' opacity=".8"');
    s += ln('M96 60Q90 110 100 150M700 70Q708 120 698 170M150 40Q146 70 152 96', '#256f50', 3) +
      '<g fill="#58b56a"><ellipse cx="99" cy="150" rx="7" ry="4" transform="rotate(40 99 150)"/><ellipse cx="94" cy="112" rx="7" ry="4" transform="rotate(-30 94 112)"/><ellipse cx="699" cy="170" rx="7" ry="4" transform="rotate(-40 699 170)"/><ellipse cx="705" cy="126" rx="7" ry="4" transform="rotate(30 705 126)"/><ellipse cx="151" cy="96" rx="6" ry="3.5" transform="rotate(30 151 96)"/></g>';
    /* foreground */
    function fern(x0, flip, col) {
      var d = '';
      for (var j = 0; j < 8; j++) { var bx = x0 + flip * j * 13, lean = flip * (16 + j * 7), ht = 58 - j * 5 + r() * 14; d += 'M' + f(bx - 7) + ' 460Q' + f(bx + lean * 0.3) + ' ' + f(460 - ht * 0.7) + ' ' + f(bx + lean) + ' ' + f(460 - ht) + 'Q' + f(bx + lean * 0.5 + 6) + ' ' + f(460 - ht * 0.5) + ' ' + f(bx + 9) + ' 460Z'; }
      return P(d, col);
    }
    s += fern(-6, 1, '#1d5a3e') + fern(14, 1, '#2f7d4a') + fern(806, -1, '#1d5a3e') + fern(786, -1, '#2f7d4a');
    s += '<g stroke="#3a2416" stroke-width="2" stroke-linejoin="round"><path d="M706 450v-12h8v12Z" fill="#fff3da"/><path d="M696 439q14 -20 28 0Z" fill="#f0564a"/><path d="M730 452v-7h6v7Z" fill="#fff3da"/><path d="M723 446q10 -14 20 0Z" fill="#f0564a"/></g><circle cx="705" cy="433" r="2" fill="#fff"/><circle cx="714" cy="430" r="1.600" fill="#fff"/><circle cx="733" cy="441" r="1.500" fill="#fff"/>';
    /* drifting pollen + fireflies */
    s += '<g fill="#fffbd0" class="mm-ar-twinkle">' + motes(r, 16, 140, 660, 70, 320, 1.5, 4) + '</g>';
    s += '<g class="mm-ar-drift"><g fill="#fffbd0" class="mm-ar-twinkle2">' + motes(r, 12, 120, 680, 90, 330, 1.5, 3.5) + '</g></g>';
    s += '<g class="mm-ar-rise"><g fill="#f4ff9a" stroke="#ffffff" stroke-width="1" class="mm-ar-twinkle">' + motes(r, 6, 100, 700, 230, 330, 2.5, 3.5) + '</g></g>';
    return k.out(s);
  }

  /* ============================ SCRAPYARD ============================ */
  function scrapyard() {
    var k = Scene('scrapyard'), r = rng(19), s = '', i, x, y, OL = '#2b1f2e';
    s += '<rect width="800" height="450" fill="' + k.lin([[0, '#8a6a9c'], [0.3, '#e8927a'], [0.52, '#ffc27a'], [0.72, '#ffe6a6']], 0, 0, 0, 1) + '"/>';
    s += '<circle cx="230" cy="190" r="300" fill="' + k.rad([[0, '#fff8d4', 0.95], [0.35, '#ffe39a', 0.55], [1, '#ffd08a', 0]], 0.5, 0.5, 0.5) + '"/>';
    s += '<circle cx="230" cy="196" r="40" fill="#fff6cf"/><circle cx="230" cy="196" r="40" fill="none" stroke="#ffffff" stroke-width="3" opacity=".7"/>';
    /* evening clouds */
    s += '<g class="mm-ar-drift2"><g fill="#ffb596" opacity=".75"><path d="M300 120q30 -14 70 -8q30 -12 60 0q40 -4 60 10q-50 8 -100 6q-50 4 -90 -8Z"/><path d="M90 150q26 -10 56 -6q24 -8 44 2q-30 10 -100 4Z"/><path d="M520 168q30 -12 64 -6q30 -8 56 4q-40 10 -120 2Z"/></g>' +
      '<g fill="#fff0c8" opacity=".8"><path d="M312 116q26 -9 58 -5q20 -6 40 -1q-40 2 -98 6Z"/><path d="M532 164q24 -8 52 -4q20 -5 36 0q-36 2 -88 4Z"/></g></g>';
    /* far skyline: factory, chimneys, pylons */
    var sk = 'M-20 262', cx = -20;
    while (cx < 820) { var bw = 26 + r() * 50, bh = 14 + r() * 44, kind = r(); if (kind < 0.3) { sk += 'V' + f(262 - bh) + 'l' + f(bw / 3) + ' -10v10l' + f(bw / 3) + ' -10v10l' + f(bw / 3) + ' -10V262'; } else if (kind < 0.5) { sk += 'V' + f(262 - bh - 30) + 'h8V' + f(262 - bh) + 'h' + f(bw - 8) + 'V262'; } else { sk += 'V' + f(262 - bh) + 'h' + f(bw) + 'V262'; } cx += bw; sk += 'h' + f(4 + r() * 10); cx += 8; }
    s += P(sk + 'V300H-20Z', '#d58f84', ' opacity=".85"');
    s += '<g stroke="#c47f80" stroke-width="2" fill="none" opacity=".9"><path d="M96 262l10 -62l10 62M100 236h12M98 220h16M90 206h32M660 262l9 -54l9 54M664 240h10M656 214h26"/><path d="M-20 214Q40 226 106 206Q380 250 669 212Q740 226 820 208"/></g>';
    s += '<g class="mm-ar-drift"><g fill="#f6c9b0" opacity=".7"><circle cx="452" cy="196" r="9"/><circle cx="462" cy="182" r="12"/><circle cx="478" cy="168" r="15"/></g></g>';
    /* mid junk mountains */
    function heap(seed, fn, amp) {
      var q = rng(seed), d = 'M-20 460V' + f(fn(-20)), hx = -20;
      while (hx < 820) { var w = 10 + q() * 30, hy = fn(hx + w / 2) - q() * amp; if (q() < 0.3) d += 'L' + f(hx + w) + ' ' + f(hy); else d += 'V' + f(hy) + 'h' + f(w); hx += w; }
      return d + 'V460Z';
    }
    function valley(lo, hi) { return function (x) { var t = Math.abs(x - 400) / 420; return lo - (lo - hi) * t * t; }; }
    s += P(heap(5, valley(270, 196), 16), '#b87a7c');
    s += ln('M30 204h22M96 222h18M700 216h24M756 204h20M150 240h16M640 236h20', '#ffd9a8', 2.5, ' opacity=".7"');
    s += '<rect y="216" width="800" height="90" fill="' + k.lin([[0, '#ffe6b8', 0], [0.6, '#ffe6b8', 0.55], [1, '#ffe6b8', 0]], 0, 0, 0, 1) + '"/>';
    /* crane */
    var CR = '#e2a73a', CRd = '#a8702a';
    function dbl(d, w, col) { return ln(d, OL, w + 3.5) + ln(d, col || CR, w); }
    var lat = '';
    for (y = 96; y < 300; y += 24) lat += 'M512 ' + y + 'l22 24M534 ' + y + 'l-22 24';
    var jib = '';
    for (x = 300; x < 500; x += 24) jib += 'M' + x + ' 84l12 -16l12 16';
    s += '<g>' + ln(lat, OL, 4.5) + ln(lat, CRd, 2) + dbl('M512 96V306M534 96V306', 4) +
      ln(jib, OL, 4.5) + ln(jib, CRd, 2) + dbl('M292 84H512M306 68H512', 3.5) + dbl('M534 84H612M534 68L612 84', 3.5) +
      OP('M584 78h34v26h-34Z', '#7a6470', OL, 2.5) + ln('M588 84h26', '#a8939c', 2) +
      ln('M523 40L306 68M523 40L612 78', OL, 2) + dbl('M523 96V38', 4) +
      OP('M500 62h46v36h-46Z', k.lin([[0, '#f2c257'], [1, '#c98a2c']], 0, 0, 1, 1), OL, 3) + OP('M506 68h18v14h-18Z', '#bfe6f2', OL, 2) + ln('M509 78l8 -8', '#ffffff', 2) + ln('M502 64h42', '#ffe9a8', 2, ' opacity=".8"') +
      '<circle cx="523" cy="36" r="5" fill="#ff5a3c" stroke="' + OL + '" stroke-width="2"/><circle cx="523" cy="36" r="11" fill="#ff8a5c" opacity=".5" class="mm-ar-twinkle"/>' +
      /* trolley, cable, magnet */
      OP('M344 84h28v10h-28Z', '#7a6470', OL, 2.5) + ln('M358 94V150', OL, 2.5) +
      OP('M350 150h16v10h-16Z', '#7a6470', OL, 2.5) + OP('M334 160h48q6 0 6 8v8h-60v-8q0 -8 6 -8Z', k.lin([[0, '#c2b0b6'], [1, '#6e5a66']], 0, 0, 0, 1), OL, 3) + ln('M338 164h36', '#f4e6e0', 2, ' opacity=".8"') +
      OP('M338 177l10 12h20l8 -12Z', '#a8603c', OL, 2.5) + OP('M370 178l14 6l-4 9l-12 -4Z', '#8f9aa8', OL, 2.5) + '</g>';
    /* nearer heaps */
    s += P(heap(9, valley(300, 226), 18), '#8e5a68');
    s += ln('M10 236h26M70 250h18M720 244h22M770 232h22M196 280h16M590 278h18', '#f4b98a', 2.5, ' opacity=".6"');
    /* ground */
    s += P('M-20 318Q400 300 820 318V460H-20Z', k.lin([[0, '#b98a6a'], [1, '#6e4c48']], 0, 0, 0, 1));
    s += ln('M120 324h40M300 314h30M480 313h36M640 322h44M220 330h20M560 329h24', '#8a6250', 2.5, ' opacity=".7"');
    /* ---- junk items ---- */
    function car(x0, y0, w, c1, c2, flip) {
      var h = w * 0.36, b = 'M0 ' + f(h) + 'V' + f(h * 0.52) + 'q0 ' + f(-h * 0.14) + ' ' + f(w * 0.08) + ' ' + f(-h * 0.16) + 'l' + f(w * 0.14) + ' ' + f(-h * 0.32) + 'q' + f(w * 0.02) + ' ' + f(-h * 0.04) + ' ' + f(w * 0.06) + ' ' + f(-h * 0.04) + 'h' + f(w * 0.36) + 'q' + f(w * 0.04) + ' 0 ' + f(w * 0.07) + ' ' + f(h * 0.05) + 'l' + f(w * 0.13) + ' ' + f(h * 0.3) + 'q' + f(w * 0.16) + ' ' + f(h * 0.03) + ' ' + f(w * 0.16) + ' ' + f(h * 0.2) + 'V' + f(h) + 'Z';
      return '<g transform="translate(' + f(x0) + ' ' + f(y0) + ')' + (flip ? ' scale(-1 1)' : '') + '">' + OP(b, k.lin([[0, c1], [1, c2]], 0, 0, 0, 1), OL, 3) +
        P('M' + f(w * 0.25) + ' ' + f(h * 0.34) + 'l' + f(w * 0.1) + ' ' + f(-h * 0.24) + 'h' + f(w * 0.14) + 'v' + f(h * 0.24) + 'ZM' + f(w * 0.53) + ' ' + f(h * 0.1) + 'h' + f(w * 0.14) + 'l' + f(w * 0.1) + ' ' + f(h * 0.24) + 'h' + f(-w * 0.24) + 'Z', '#3b3350', ' stroke="' + OL + '" stroke-width="2" stroke-linejoin="round"') +
        ln('M' + f(w * 0.3) + ' ' + f(h * 0.3) + 'l' + f(w * 0.06) + ' ' + f(-h * 0.14), '#cfe8f2', 2) +
        P('M' + f(w * 0.12) + ' ' + f(h) + 'a' + f(w * 0.09) + ' ' + f(w * 0.09) + ' 0 0 1 ' + f(w * 0.18) + ' 0ZM' + f(w * 0.68) + ' ' + f(h) + 'a' + f(w * 0.09) + ' ' + f(w * 0.09) + ' 0 0 1 ' + f(w * 0.18) + ' 0Z', '#2b1f2e') +
        ln('M' + f(w * 0.04) + ' ' + f(h * 0.5) + 'q' + f(w * 0.3) + ' ' + f(-h * 0.1) + ' ' + f(w * 0.9) + ' ' + f(h * 0.02), '#fff0c8', 2, ' opacity=".6"') +
        E(w * 0.5, h * 0.76, w * 0.07, h * 0.1, '#7a3a24', ' opacity=".6"') + E(w * 0.84, h * 0.66, w * 0.05, h * 0.08, '#7a3a24', ' opacity=".6"') + '</g>';
    }
    function tyre(x0, y0, rad) {
      return '<circle cx="' + x0 + '" cy="' + y0 + '" r="' + rad + '" fill="#3d3644" stroke="' + OL + '" stroke-width="3"/><circle cx="' + x0 + '" cy="' + y0 + '" r="' + f(rad * 0.52) + '" fill="#6e5a56" stroke="' + OL + '" stroke-width="2.5"/><circle cx="' + x0 + '" cy="' + y0 + '" r="' + f(rad * 0.2) + '" fill="#2b1f2e"/>' +
        ln('M' + f(x0 - rad * 0.74) + ' ' + f(y0 - rad * 0.3) + 'A' + f(rad * 0.8) + ' ' + f(rad * 0.8) + ' 0 0 1 ' + f(x0 + rad * 0.1) + ' ' + f(y0 - rad * 0.8), '#8d8496', 3, ' opacity=".8"');
    }
    function tyreFlat(x0, y0, rx) {
      var ry = rx * 0.32, th = rx * 0.42;
      return OP('M' + f(x0 - rx) + ' ' + f(y0) + 'v' + f(th) + 'a' + rx + ' ' + f(ry) + ' 0 0 0 ' + (2 * rx) + ' 0v' + f(-th) + 'Z', '#2f2936', OL, 3) +
        E(x0, y0, rx, ry, '#4a4252', ' stroke="' + OL + '" stroke-width="3"') + E(x0, y0, rx * 0.55, ry * 0.55, '#1f1824') +
        ln('M' + f(x0 - rx * 0.8) + ' ' + f(y0 - ry * 0.4) + 'q' + f(rx * 0.3) + ' ' + f(-ry * 0.7) + ' ' + f(rx * 0.8) + ' ' + f(-ry * 0.55), '#9a90a4', 2.5, ' opacity=".8"') +
        ln('M' + f(x0 - rx * 0.6) + ' ' + f(y0 + th * 0.9) + 'v' + f(-th * 0.4) + 'M' + f(x0 - rx * 0.2) + ' ' + f(y0 + th * 1.2) + 'v' + f(-th * 0.4) + 'M' + f(x0 + rx * 0.3) + ' ' + f(y0 + th * 1.15) + 'v' + f(-th * 0.4) + 'M' + f(x0 + rx * 0.7) + ' ' + f(y0 + th * 0.8) + 'v' + f(-th * 0.4), '#1f1824', 2.5);
    }
    function barrel(x0, y0, w, h, c1, c2, rotd) {
      return '<g transform="translate(' + x0 + ' ' + y0 + ')' + (rotd ? ' rotate(' + rotd + ')' : '') + '">' + OP('M0 0v' + h + 'a' + f(w / 2) + ' ' + f(w * 0.16) + ' 0 0 0 ' + w + ' 0v' + (-h) + 'Z', k.lin([[0, c1], [0.5, c2], [1, c2]], 0, 0, 1, 0), OL, 3) +
        E(w / 2, 0, w / 2, w * 0.16, c1, ' stroke="' + OL + '" stroke-width="3"') + E(w * 0.36, -1, w * 0.1, w * 0.04, '#2b1f2e') +
        ln('M0 ' + f(h * 0.33) + 'a' + f(w / 2) + ' ' + f(w * 0.16) + ' 0 0 0 ' + w + ' 0M0 ' + f(h * 0.66) + 'a' + f(w / 2) + ' ' + f(w * 0.16) + ' 0 0 0 ' + w + ' 0', OL, 2, ' opacity=".7"') +
        ln('M' + f(w * 0.14) + ' ' + f(h * 0.12) + 'v' + f(h * 0.7), '#fff0c8', 2.5, ' opacity=".55"') + P('M' + f(w * 0.56) + ' ' + f(h * 0.4) + 'q' + f(w * 0.1) + ' ' + f(h * 0.2) + ' 0 ' + f(h * 0.45) + 'q' + f(w * 0.2) + ' ' + f(-h * 0.2) + ' ' + f(w * 0.14) + ' ' + f(-h * 0.45) + 'Z', '#7a3a24', ' opacity=".55"') + '</g>';
    }
    function gear(x0, y0, rad, n, col, col2) {
      var d = '', j;
      for (j = 0; j < n; j++) { var a0 = j * 2 * Math.PI / n, da = Math.PI / n; [[a0 - da * 0.5, rad * 0.8], [a0 - da * 0.32, rad], [a0 + da * 0.32, rad], [a0 + da * 0.5, rad * 0.8]].forEach(function (pt, m) { d += (j || m ? 'L' : 'M') + f(x0 + pt[1] * Math.cos(pt[0])) + ' ' + f(y0 + pt[1] * Math.sin(pt[0])); }); }
      return OP(d + 'Z', col, OL, 3) + '<circle cx="' + x0 + '" cy="' + y0 + '" r="' + f(rad * 0.56) + '" fill="' + col2 + '" opacity=".6"/><circle cx="' + x0 + '" cy="' + y0 + '" r="' + f(rad * 0.26) + '" fill="#2b1f2e"/>' +
        ln('M' + f(x0 - rad * 0.62) + ' ' + f(y0 - rad * 0.2) + 'A' + f(rad * 0.66) + ' ' + f(rad * 0.66) + ' 0 0 1 ' + f(x0) + ' ' + f(y0 - rad * 0.66), '#fff0c8', 2.5, ' opacity=".6"');
    }
    function washer(x0, y0, w) {
      return '<g transform="translate(' + x0 + ' ' + y0 + ')">' + OP('M4 0h' + (w - 8) + 'q4 0 4 4v' + f(w * 1.1) + 'h' + (-w) + 'V4q0 -4 4 -4Z', k.lin([[0, '#f4efe6'], [1, '#b9aeb0']], 0, 0, 1, 1), OL, 3) +
        ln('M0 ' + f(w * 0.26) + 'h' + w, OL, 2) + '<circle cx="' + f(w * 0.2) + '" cy="' + f(w * 0.13) + '" r="' + f(w * 0.06) + '" fill="#e2553f" stroke="' + OL + '" stroke-width="1.5"/><path d="M' + f(w * 0.45) + ' ' + f(w * 0.09) + 'h' + f(w * 0.4) + 'v' + f(w * 0.08) + 'h' + f(-w * 0.4) + 'Z" fill="#6e5a66"/>' +
        '<circle cx="' + f(w / 2) + '" cy="' + f(w * 0.68) + '" r="' + f(w * 0.3) + '" fill="#8fa6b8" stroke="' + OL + '" stroke-width="3"/><circle cx="' + f(w / 2) + '" cy="' + f(w * 0.68) + '" r="' + f(w * 0.2) + '" fill="#3b4a60"/>' + ln('M' + f(w * 0.36) + ' ' + f(w * 0.62) + 'q' + f(w * 0.04) + ' ' + f(-w * 0.1) + ' ' + f(w * 0.14) + ' ' + f(-w * 0.1), '#dff2ff', 2) +
        P('M' + f(w * 0.74) + ' ' + f(w * 0.9) + 'q' + f(w * 0.2) + ' ' + f(w * 0.06) + ' ' + f(w * 0.22) + ' ' + f(w * 0.2) + 'h' + f(-w * 0.3) + 'Z', '#a8603c', ' opacity=".6"') + '</g>';
    }
    function crate(x0, y0, w, h, c1, c2) {
      return OP('M' + x0 + ' ' + y0 + 'h' + w + 'v' + h + 'h' + (-w) + 'Z', k.lin([[0, c1], [1, c2]], 0, 0, 1, 1), OL, 3) + ln('M' + (x0 + 3) + ' ' + (y0 + 3) + 'h' + (w - 8), '#fff0c8', 2, ' opacity=".6"') +
        ln('M' + x0 + ' ' + f(y0 + h * 0.5) + 'h' + w + 'M' + f(x0 + w * 0.33) + ' ' + y0 + 'v' + h + 'M' + f(x0 + w * 0.66) + ' ' + y0 + 'v' + h, OL, 1.8, ' opacity=".55"');
    }
    function pipe(d, w) { return ln(d, OL, w + 5) + ln(d, '#7c8794', w) + ln(d, '#b9c6d0', w * 0.45, ' transform="translate(-1 -1.500)"'); }
    /* left pile */
    s += OP('M-20 460V196q30 -6 44 14q30 4 40 30q30 2 44 30q30 6 44 32q16 8 22 24H-20Z', k.lin([[0, '#6e4a5a'], [1, '#4a3040']], 0, 0, 1, 1), OL, 3);
    s += pipe('M-20 240H40q14 0 14 14v20', 9) + car(-34, 176, 110, '#5fa6b4', '#3a7486') + washer(52, 236, 40) + crate(-6, 226, 44, 34, '#c98a4a', '#8a562c') +
      car(132, 262, 118, '#e2764a', '#a84a2c', 1) + gear(108, 306, 20, 9, '#b9aeb0', '#7a6470') + barrel(-4, 278, 34, 46, '#6fae6a', '#3d7a4a') + tyre(48, 312, 19) +
      ln('M70 228l14 -30M84 198l8 6', OL, 3) + ln('M2 180h60', '#fff0c8', 2.5, ' opacity=".55"');
    /* right pile */
    s += OP('M820 460V190q-26 -4 -40 16q-30 2 -42 28q-30 4 -42 32q-30 8 -40 34q-18 8 -24 26H820Z', k.lin([[0, '#5e4052'], [1, '#402a3a']], 0, 0, 1, 1), OL, 3);
    s += car(840, 170, 112, '#e8c04e', '#b0862a', 1) + crate(756, 220, 50, 36, '#8f9aa8', '#5a6472') + car(690, 250, 116, '#8a6aa8', '#5a4278') +
      barrel(668, 284, 32, 42, '#e2553f', '#9a3428') + gear(760, 300, 24, 10, '#c98a4a', '#8a562c') + pipe('M704 300l-34 30', 8) + tyre(716, 318, 17) +
      OP('M776 150l6 -34h4l-2 34Z', '#7a6470', OL, 2) + ln('M780 116l-12 -8M784 116l10 -10', OL, 2.5);
    /* battle pad */
    s += E(FX, FY + 34, FRX + 10, 50, '#3a2630', ' opacity=".4"');
    s += OP(rimPath(22), '#4a4252', OL);
    var hz = k.clip(rimPath(22)), stp = '';
    for (i = -2; i < 50; i++) { x = 10 + i * 17; stp += 'M' + x + ' 380l12 0l-14 80l-12 0Z'; }
    s += '<g clip-path="' + hz + '">' + P(stp, '#f2c230') + ln('M' + (FX - FRX + 4) + ' ' + (FY + 16) + 'A' + (FRX - 4) + ' ' + (FRY - 1) + ' 0 0 0 ' + (FX + FRX - 4) + ' ' + (FY + 16), '#1f1824', 4, ' opacity=".35"') + '</g>' + OP(rimPath(22), 'none', OL);
    s += E(FX, FY, FRX, FRY, k.rad([[0, '#f2e6d6'], [0.55, '#cdbfb4'], [1, '#9c8c8a']], 0.4, 0.36, 0.66), ' stroke="' + OL + '" stroke-width="3"');
    s += E(FX, FY, FRX - 12, FRY - 5, 'none', ' stroke="#8a7a7c" stroke-width="2" opacity=".7"');
    /* slab seams, cracks, paint ring */
    var seam = 'M' + f(FX - 150) + ' ' + (FY - 52) + 'L' + f(FX - 190) + ' ' + (FY + 52) + 'M' + f(FX + 150) + ' ' + (FY - 52) + 'L' + f(FX + 190) + ' ' + (FY + 52) + 'M' + (FX - FRX + 20) + ' ' + (FY - 6) + 'H' + (FX + FRX - 20) + 'M' + FX + ' ' + (FY - 55) + 'V' + (FY + 55);
    s += ln(seam, '#8a7a7c', 2.5, ' opacity=".75"') + ln(seam, '#fff8ea', 1.5, ' opacity=".6" transform="translate(1.500 1.500)"');
    s += E(FX, FY, 250, 34, 'none', ' stroke="#fff8ea" stroke-width="5" stroke-dasharray="40 16" opacity=".55"');
    s += ln('M330 356l10 8l-6 8l12 10M336 372l-12 6M470 404l12 -6l10 6l14 -4M560 366l8 8l-4 8', '#6e5e62', 2, ' opacity=".8"');
    s += E(318, FY + 30, 30, 6, '#5a4a52', ' opacity=".28"') + E(496, FY - 30, 22, 4, '#5a4a52', ' opacity=".22"');
    s += E(330, FY - 12, 220, 28, '#fff6d8', ' opacity=".32"');
    var bolts = '';
    for (i = 0; i < 22; i++) { var ba = Math.PI * 2 * i / 22 + 0.1, bp = onFloor(ba, 0.955); bolts += E(bp[0], bp[1], 3.6, 2.2, '#6e5e62') + E(bp[0] - 0.8, bp[1] - 0.8, 1.6, 1, '#fff8ea'); }
    s += bolts;
    s += '<g fill="#6a8a4a"><path d="M96 366q-2 -12 -8 -16q8 2 10 10q0 -10 6 -16q0 10 -2 16q4 -6 10 -8q-4 8 -8 14ZM690 360q-2 -10 -6 -14q6 2 8 8q2 -8 6 -12q0 8 -2 14q4 -4 8 -6q-4 8 -8 12Z"/></g>';
    /* warm haze + dust */
    s += '<rect y="250" width="800" height="110" fill="' + k.lin([[0, '#ffd9a0', 0], [0.5, '#ffd9a0', 0.3], [1, '#ffd9a0', 0]], 0, 0, 0, 1) + '"/>';
    var sh = k.lin([[0, '#fff0c0', 0.5], [1, '#fff0c0', 0]], 0, 0, 0, 1);
    s += '<g class="mm-ar-shaft"><path d="M150 60L250 60L470 400H300Z" fill="' + sh + '" opacity=".55"/><path d="M270 80L310 80L560 380H480Z" fill="' + sh + '" opacity=".4"/></g>';
    /* foreground corners */
    s += tyreFlat(36, 426, 50) + tyreFlat(30, 404, 44) + pipe('M822 440H770q-14 0 -14 14v10', 14) + barrel(742, 408, 30, 40, '#5fa6b4', '#3a7486', 78) +
      ln('M92 452q4 -16 0 -24M100 452q6 -12 12 -16M700 452q-4 -14 -10 -18', '#4a6a3a', 3);
    s += '<g class="mm-ar-drift"><g fill="#fff4cc" class="mm-ar-twinkle">' + motes(r, 18, 120, 680, 110, 340, 1.2, 3) + '</g></g>';
    return k.out(s);
  }

  /* ============================ MANOR ============================ */
  function manor() {
    var k = Scene('manor'), r = rng(31), s = '', i, x, y, OL = '#14163a';
    s += '<rect width="800" height="450" fill="' + k.lin([[0, '#232a66'], [0.34, '#434a98'], [0.56, '#7a6fbc'], [0.68, '#a592d2']], 0, 0, 0, 1) + '"/>';
    /* stars */
    var st1 = '', st2 = '';
    for (i = 0; i < 46; i++) { x = r() * 800; y = r() * 170; var c = '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(0.8 + r() * 1.3) + '" opacity="' + f(0.5 + r() * 0.5) + '"/>'; if (i % 2) st1 += c; else st2 += c; }
    s += '<g fill="#eef0ff" class="mm-ar-twinkle">' + st1 + '</g><g fill="#eef0ff" class="mm-ar-twinkle2">' + st2 + '</g>';
    /* moon */
    s += '<circle cx="318" cy="104" r="230" fill="' + k.rad([[0, '#e6ecff', 0.85], [0.22, '#c9d2ff', 0.45], [1, '#a9b4ff', 0]], 0.5, 0.5, 0.5) + '"/>';
    s += '<circle cx="318" cy="104" r="45" fill="' + k.rad([[0, '#ffffff'], [0.7, '#eef2ff'], [1, '#cfd8fa']], 0.4, 0.38, 0.7) + '" stroke="#ffffff" stroke-width="2"/>' +
      '<g fill="#cdd6f6"><circle cx="334" cy="92" r="9"/><circle cx="304" cy="120" r="7"/><circle cx="336" cy="124" r="5"/><circle cx="298" cy="88" r="4"/></g>' + ln('M328 86a9 9 0 0 1 10 2M299 116a7 7 0 0 1 8 -2', '#b3bfea', 1.5);
    s += '<g class="mm-ar-drift2"><path d="M180 132q40 -16 90 -8q40 -12 80 0q50 -6 80 10q-70 12 -130 6q-60 8 -120 -8Z" fill="#5a5fa8" opacity=".6"/><path d="M430 84q30 -10 60 -4q30 -8 50 2q-40 10 -110 2Z" fill="#5a5fa8" opacity=".45"/><path d="M196 128q36 -10 76 -5q30 -8 62 -1q-60 2 -138 6Z" fill="#b9c2f4" opacity=".5"/></g>';
    /* bats */
    function bat(bx, by, sc) { return '<path transform="translate(' + bx + ' ' + by + ') scale(' + sc + ')" d="M0 0q-3 -5 -5 -1q-6 -8 -16 -4q6 2 6 8q4 -4 8 0q3 3 7 3q4 0 7 -3q4 -4 8 0q0 -6 6 -8q-10 -4 -16 4q-2 -4 -5 1Z" fill="#1a1c48"/>'; }
    s += bat(404, 70, 1) + bat(246, 62, 0.7) + bat(440, 112, 0.6);
    /* far tree line + hill */
    s += P(scallop(236, 12, 24, 13, 20), '#5a5aa6', ' opacity=".8"');
    s += P('M-20 280Q200 250 330 232Q470 196 610 232Q720 256 820 250V460H-20Z', '#3c4184');
    s += ln('M300 240Q470 200 630 240', '#8f9ae6', 2.5, ' opacity=".5"');
    /* the manor */
    var wall = k.lin([[0, '#4a5098'], [1, '#2a2e66']], 0, 0, 1, 0), roof = k.lin([[0, '#343a7c'], [1, '#1c2050']], 0, 0, 1, 1), win = '#ffd76a';
    s += '<g>' +
      OP('M388 232V190h36v42Z', wall, OL, 2.5) + OP('M382 192l24 -44l24 44Z', roof, OL, 2.5) +
      OP('M560 232V184h34v48Z', wall, OL, 2.5) + OP('M554 186l23 -40l23 40Z', roof, OL, 2.5) +
      OP('M414 236V178h152v58Z', wall, OL, 2.5) + OP('M406 180l22 -38h124l22 38Z', roof, OL, 2.5) +
      ln('M434 150h112M428 162h124M420 172h140', '#14163a', 1.5, ' opacity=".5"') +
      OP('M436 144v-22h12v22ZM532 144v-18h11v18Z', '#2a2e66', OL, 2) +
      OP('M468 236V132h44v104Z', wall, OL, 2.5) + OP('M460 134l30 -62l30 62Z', roof, OL, 2.5) + ln('M490 72V58', OL, 2.5) + P('M490 58l12 4l-12 5Z', '#8a3a5a') +
      /* moonlit edges */
      ln('M416 180v54M470 134v100M390 192v40M562 186v46M462 132l28 -57M408 178l21 -35M384 190l22 -40M556 184l21 -36', '#aab6ff', 2, ' opacity=".7"') +
      /* windows */
      '<g fill="' + win + '" stroke="' + OL + '" stroke-width="2" stroke-linejoin="round"><path d="M483 150q7 -12 14 0v16h-14Z"/><path d="M428 196h14v20h-14ZM448 196h14v20h-14ZM520 196h14v20h-14Z"/><path d="M399 204q7 -10 14 0v14h-14Z"/><circle cx="490" cy="112" r="6"/></g>' +
      '<path d="M540 196h14v20h-14ZM570 200h14v18h-14Z" fill="#232758" stroke="' + OL + '" stroke-width="2"/>' +
      ln('M490 142v24M483 156h14M435 196v20M455 196v20M527 196v20M406 198v20', OL, 1.5) +
      OP('M480 236v-22q10 -12 20 0v22Z', '#1c2050', OL, 2) +
      '<g class="mm-ar-twinkle2"><circle cx="490" cy="156" r="20" fill="' + k.rad([[0, '#ffd76a', 0.6], [1, '#ffd76a', 0]], 0.5, 0.5, 0.5) + '"/><circle cx="446" cy="206" r="26" fill="' + k.rad([[0, '#ffd76a', 0.5], [1, '#ffd76a', 0]], 0.5, 0.5, 0.5) + '"/><circle cx="527" cy="206" r="18" fill="' + k.rad([[0, '#ffd76a', 0.5], [1, '#ffd76a', 0]], 0.5, 0.5, 0.5) + '"/></g></g>';
    /* horizon mist */
    s += '<rect y="196" width="800" height="110" fill="' + k.lin([[0, '#c9c4f4', 0], [0.6, '#c9c4f4', 0.5], [1, '#c9c4f4', 0]], 0, 0, 0, 1) + '"/>';
    /* bare trees framing the sides */
    function tree(x0, y0, ang, len, w, seed) {
      var q = rng(seed), by = {}, lit = {};
      (function br(px0, py0, a, l, wd, dep) {
        var x1 = px0 + Math.cos(a) * l, y1 = py0 + Math.sin(a) * l, cxm = (px0 + x1) / 2 + (q() - 0.5) * l * 0.3, cym = (py0 + y1) / 2 + (q() - 0.5) * l * 0.2;
        var key = f(Math.max(1.5, wd)), seg = 'M' + f(px0) + ' ' + f(py0) + 'Q' + f(cxm) + ' ' + f(cym) + ' ' + f(x1) + ' ' + f(y1);
        by[key] = (by[key] || '') + seg;
        if (dep >= 4 || wd < 1.6) return;
        var nb = dep < 1 ? 3 : 2;
        for (var j = 0; j < nb; j++) br(x1, y1, a + (j - (nb - 1) / 2) * (0.7 + q() * 0.3) + (q() - 0.5) * 0.3, l * (0.62 + q() * 0.16), wd * 0.58, dep + 1);
      })(x0, y0, ang, len, w, 0);
      var o = '', o2 = '';
      Object.keys(by).forEach(function (wk) { o2 += ln(by[wk], '#8f9ae6', wk, ' transform="translate(-2 -1.500)" opacity=".7"'); o += ln(by[wk], '#191b46', wk); });
      return o2 + o;
    }
    s += tree(34, 330, -1.36, 120, 26, 4) + tree(770, 322, -1.78, 124, 24, 8);
    s += OP('M8 460Q26 380 22 318h28Q50 390 74 460Z', '#191b46', OL, 2) + ln('M26 330Q30 390 16 446', '#8f9ae6', 2.5, ' opacity=".6"') + OP('M30 300q8 -6 13 1q3 9 -5 12q-10 0 -8 -13Z', '#0e1030', OL, 1.5) +
      OP('M734 460Q754 384 758 314h26Q780 386 800 460Z', '#191b46', OL, 2) + ln('M762 324Q760 388 746 446', '#8f9ae6', 2.5, ' opacity=".55"');
    /* ground */
    s += P('M-20 304Q400 284 820 304V460H-20Z', k.lin([[0, '#4a5a8e'], [1, '#27305e']], 0, 0, 0, 1));
    /* iron fence + gate pillars */
    var bars = '', tips = '';
    for (x = -12; x < 820; x += 15) { if (x > 420 && x < 560) continue; var top = 262 + ((x * 7) % 5); bars += 'M' + x + ' 318V' + (top + 8); tips += 'M' + (x - 3.5) + ' ' + (top + 9) + 'L' + x + ' ' + (top - 3) + 'L' + (x + 3.5) + ' ' + (top + 9) + 'Z'; }
    var rails = 'M-20 282H424M556 282H820M-20 310H424M556 310H820';
    s += ln(bars + rails, '#8f9ae6', 3, ' transform="translate(-1.500 -1)" opacity=".55"') + ln(bars + rails, '#171a44', 3) + P(tips, '#171a44');
    function pillar(px0) {
      var stone = k.lin([[0, '#9aa2d0'], [1, '#4f568e']], 0, 0, 1, 0);
      return OP('M' + px0 + ' 322V258h28v64Z', stone, OL, 2.5) + OP('M' + (px0 - 4) + ' 258v-8h36v8Z', '#a9b0dc', OL, 2.5) + OP('M' + (px0 + 4) + ' 250q10 -18 20 0Z', '#8088b8', OL, 2.5) +
        ln('M' + px0 + ' 280h28M' + px0 + ' 302h28M' + (px0 + 14) + ' 258v22M' + (px0 + 8) + ' 280v22M' + (px0 + 20) + ' 302v20', OL, 1.5, ' opacity=".5"') + ln('M' + (px0 + 3) + ' 262v56', '#e6eaff', 2, ' opacity=".6"');
    }
    /* open gate leaves */
    s += ln('M424 318V270q10 -10 20 -4V318M434 318V268M424 290h20M556 318V270q-10 -10 -20 -4V318M546 318V268M556 290h-20', '#171a44', 2.5);
    s += pillar(396) + pillar(556);
    /* lantern on the left pillar */
    s += '<circle cx="410" cy="232" r="26" fill="' + k.rad([[0, '#ffd76a', 0.7], [1, '#ffd76a', 0]], 0.5, 0.5, 0.5) + '" class="mm-ar-twinkle"/>' + OP('M404 240v-14h12v14Z', '#ffe9a0', OL, 2) + OP('M401 226l9 -8l9 8Z', '#171a44', OL, 1.5);
    /* path through the gate */
    s += P('M446 318Q470 300 478 288h24Q514 300 534 318Z', '#8f8fc0', ' opacity=".5"');
    /* gravestones */
    function grave(gx, gy, w, h, kind, tilt) {
      var stone = k.lin([[0, '#a9b2dc'], [0.5, '#7880b2'], [1, '#4c5288']], 0, 0, 1, 0), g = '';
      g += E(w / 2 + 6, h + 1, w * 0.8, 5, '#10122e', ' opacity=".45"');
      if (kind === 1) {
        g += OP('M' + f(w * 0.36) + ' ' + h + 'V' + f(h * 0.38) + 'H0V' + f(h * 0.2) + 'H' + f(w * 0.36) + 'V0H' + f(w * 0.64) + 'V' + f(h * 0.2) + 'H' + w + 'V' + f(h * 0.38) + 'H' + f(w * 0.64) + 'V' + h + 'Z', stone, OL, 2.5) + ln('M' + f(w * 0.4) + ' 4V' + f(h * 0.9) + 'M4 ' + f(h * 0.24) + 'H' + f(w * 0.34), '#e6eaff', 2, ' opacity=".6"');
      } else {
        g += OP('M0 ' + h + 'V' + f(w * 0.5) + 'a' + f(w / 2) + ' ' + f(w / 2) + ' 0 0 1 ' + w + ' 0V' + h + 'Z', stone, OL, 2.5) +
          ln('M3 ' + (h - 4) + 'V' + f(w * 0.5) + 'a' + f(w / 2 - 3) + ' ' + f(w / 2 - 3) + ' 0 0 1 ' + f(w * 0.3) + ' ' + f(-w * 0.38), '#e6eaff', 2, ' opacity=".65"') +
          ln('M' + f(w * 0.3) + ' ' + f(h * 0.42) + 'h' + f(w * 0.4) + 'M' + f(w * 0.3) + ' ' + f(h * 0.56) + 'h' + f(w * 0.4) + 'M' + f(w * 0.36) + ' ' + f(h * 0.7) + 'h' + f(w * 0.28), '#3c4278', 2) +
          ln('M' + f(w * 0.7) + ' ' + f(h * 0.1) + 'l' + f(-w * 0.1) + ' ' + f(h * 0.14) + 'l' + f(w * 0.08) + ' ' + f(h * 0.1), '#2a2e60', 1.5);
      }
      g += P('M-4 ' + (h + 2) + 'q4 -10 8 -2q2 -10 8 -2q6 -6 6 4Z', '#3f6a6a') + P('M' + f(w * 0.6) + ' ' + (h + 2) + 'q4 -8 8 -1q4 -8 8 1Z', '#3f6a6a');
      return '<g transform="translate(' + gx + ' ' + gy + ') rotate(' + (tilt || 0) + ' ' + f(w / 2) + ' ' + h + ')">' + g + '</g>';
    }
    s += grave(96, 292, 34, 44, 0, -6) + grave(150, 300, 28, 36, 1, 4) + grave(238, 296, 26, 30, 0, 5) + grave(672, 290, 36, 46, 0, 6) + grave(628, 304, 26, 32, 1, -5) + grave(548, 300, 24, 26, 0, -4);
    /* drifting fog */
    function fog(fx0, fy0, frx, fry, op) { return E(fx0, fy0, frx, fry, k.rad([[0, '#dfe4ff', op], [0.6, '#cfd4ff', op * 0.5], [1, '#cfd4ff', 0]], 0.5, 0.5, 0.5)); }
    s += '<g class="mm-ar-drift">' + fog(180, 318, 230, 26, 0.75) + fog(640, 326, 210, 22, 0.7) + '</g><g class="mm-ar-drift2">' + fog(420, 306, 260, 22, 0.6) + fog(60, 290, 160, 18, 0.5) + fog(760, 292, 170, 18, 0.5) + '</g>';
    /* courtyard floor */
    s += E(FX, FY + 34, FRX + 10, 50, '#0e1030', ' opacity=".45"');
    s += OP(rimPath(22), k.lin([[0, '#6a72a6'], [1, '#353a70']], 0, 0, 0, 1), OL);
    var kerb = '';
    for (i = 1; i < 30; i++) { var ka = Math.PI * i / 30, kp = onFloor(ka); kerb += 'M' + f(kp[0]) + ' ' + f(kp[1]) + 'l' + f(-Math.cos(ka) * 1.5) + ' 21'; }
    s += ln(kerb, OL, 1.8, ' opacity=".6"');
    var fid = k.rad([[0, '#c2c9ee'], [0.5, '#949cce'], [1, '#626a9e']], 0.38, 0.34, 0.7);
    s += E(FX, FY, FRX, FRY, fid, ' stroke="' + OL + '" stroke-width="3"');
    /* flagstones: rings and staggered joints, some stones tinted */
    var rings = [0.2, 0.42, 0.62, 0.8, 0.93], joints = '', tint1 = '', tint2 = '';
    function sector(k0, k1, a0, a1) {
      var p0 = onFloor(a0, k0), p1 = onFloor(a1, k0), p2 = onFloor(a1, k1), p3 = onFloor(a0, k1);
      return 'M' + f(p0[0]) + ' ' + f(p0[1]) + 'A' + f(FRX * k0) + ' ' + f(FRY * k0) + ' 0 0 1 ' + f(p1[0]) + ' ' + f(p1[1]) + 'L' + f(p2[0]) + ' ' + f(p2[1]) + 'A' + f(FRX * k1) + ' ' + f(FRY * k1) + ' 0 0 0 ' + f(p3[0]) + ' ' + f(p3[1]) + 'Z';
    }
    for (i = 0; i < rings.length; i++) {
      var k0 = i ? rings[i - 1] : 0, k1 = rings[i], nseg = i ? 6 + i * 5 : 0, off = r() * 6;
      for (var j = 0; j < nseg; j++) {
        var a0 = off + j * 2 * Math.PI / nseg, a1 = a0 + 2 * Math.PI / nseg, p0 = onFloor(a0, k0), p1 = onFloor(a0, k1), tv = r();
        joints += 'M' + f(p0[0]) + ' ' + f(p0[1]) + 'L' + f(p1[0]) + ' ' + f(p1[1]);
        if (tv < 0.22) tint1 += sector(k0, k1, a0, a1); else if (tv > 0.8) tint2 += sector(k0, k1, a0, a1);
      }
      s += '';
    }
    s += P(tint1, '#4a5088', ' opacity=".28"') + P(tint2, '#eef0ff', ' opacity=".22"');
    var ringsD = '';
    rings.forEach(function (kk) { ringsD += '<ellipse cx="' + FX + '" cy="' + FY + '" rx="' + f(FRX * kk) + '" ry="' + f(FRY * kk) + '"/>'; });
    s += '<g fill="none" stroke="#474d86" stroke-width="2" opacity=".75">' + ringsD + '<path d="' + joints + '"/></g>';
    s += '<g fill="none" stroke="#e6eaff" stroke-width="1.2" opacity=".5" transform="translate(1.500 1.500)">' + ringsD + '</g>';
    s += E(330, FY - 12, 230, 30, '#f0f3ff', ' opacity=".3"');
    /* moss, leaves, crack */
    s += '<g fill="#4f8a84" opacity=".8"><ellipse cx="150" cy="' + (FY - 26) + '" rx="16" ry="4"/><ellipse cx="640" cy="' + (FY + 34) + '" rx="20" ry="5"/><ellipse cx="420" cy="' + (FY - 46) + '" rx="14" ry="3"/><ellipse cx="96" cy="' + (FY + 16) + '" rx="12" ry="3.500"/></g>';
    s += ln('M382 ' + (FY + 6) + 'l10 6l-4 8l12 8l-2 8M392 ' + (FY + 12) + 'l10 -4', '#3c4278', 2);
    s += '<g stroke="' + OL + '" stroke-width="1.2" stroke-linejoin="round"><path d="M300 ' + (FY + 34) + 'q8 -8 16 -2q-6 8 -16 2Z" fill="#c9844a"/><path d="M510 ' + (FY - 30) + 'q6 -7 13 -2q-5 7 -13 2Z" fill="#b0603c"/><path d="M450 ' + (FY + 40) + 'q7 -6 14 0q-7 6 -14 0Z" fill="#d6a04e"/></g>';
    /* low fog curling over the back of the floor */
    s += '<g class="mm-ar-drift2">' + fog(260, FY - 50, 200, 12, 0.5) + fog(600, FY - 46, 180, 11, 0.45) + '</g>';
    /* moonbeams */
    var sh = k.lin([[0, '#dfe6ff', 0], [0.25, '#dfe6ff', 0.3], [1, '#dfe6ff', 0]], 0, 0, 0, 1);
    s += '<g class="mm-ar-shaft"><path d="M296 140L344 140L560 420H300Z" fill="' + sh + '" opacity=".7"/><path d="M286 140L306 140L290 420H170Z" fill="' + sh + '" opacity=".5"/></g>';
    /* foreground: grass, pumpkin */
    var gr = '';
    for (i = 0; i < 16; i++) { x = (i < 8 ? -10 + i * 13 : 716 + (i - 8) * 13); var gh = 26 + r() * 30, lean = (i < 8 ? 1 : -1) * (6 + r() * 14); gr += 'M' + f(x - 5) + ' 460Q' + f(x + lean * 0.3) + ' ' + f(460 - gh * 0.7) + ' ' + f(x + lean) + ' ' + f(460 - gh) + 'Q' + f(x + lean * 0.5 + 4) + ' ' + f(460 - gh * 0.5) + ' ' + f(x + 7) + ' 460Z'; }
    s += P(gr, '#141a40');
    s += '<circle cx="716" cy="430" r="34" fill="' + k.rad([[0, '#ffb24a', 0.55], [1, '#ffb24a', 0]], 0.5, 0.5, 0.5) + '" class="mm-ar-twinkle"/>' +
      OP('M698 444q-10 -18 6 -26q12 -5 24 0q16 8 6 26q-18 8 -36 0Z', k.lin([[0, '#f29a3a'], [1, '#b0541c']], 0.2, 0, 0.8, 1), OL, 2.5) +
      ln('M708 420q-4 12 0 24M724 420q4 12 0 24', '#8a3c14', 1.8) + ln('M702 424q4 -4 10 -4', '#ffd89a', 2) + OP('M714 418q0 -8 6 -9l2 4q-3 1 -3 5Z', '#4f7a4a', OL, 1.8) +
      '<path d="M704 428l6 -5l2 6ZM728 428l-6 -5l-2 6ZM704 436q12 8 24 0l-4 -1l-3 3l-3 -4l-4 4l-3 -4l-3 3Z" fill="#ffe27a" stroke="' + OL + '" stroke-width="1.2" stroke-linejoin="round"/>';
    /* will-o'-the-wisps */
    var wsp = '';
    [[150, 250, 4], [600, 236, 3.5], [330, 300, 3], [690, 280, 3], [250, 210, 2.5]].forEach(function (w) { wsp += '<circle cx="' + w[0] + '" cy="' + w[1] + '" r="' + (w[2] * 3.2) + '" fill="#8ff5e0" opacity=".25"/><circle cx="' + w[0] + '" cy="' + w[1] + '" r="' + w[2] + '" fill="#e6fff8"/>'; });
    s += '<g class="mm-ar-rise"><g class="mm-ar-twinkle">' + wsp + '</g></g>';
    return k.out(s);
  }

  var ARENA = {};
  [['forest', forest], ['scrapyard', scrapyard], ['manor', manor]].forEach(function (a) {
    try { ARENA[a[0]] = a[1](); } catch (e) { ARENA[a[0]] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="800" height="450" fill="#3b6f6a"/><ellipse cx="400" cy="390" rx="384" ry="56" fill="#6a9a8a"/></svg>'; }
  });
  W.MM_ARENA = ARENA;
})();
