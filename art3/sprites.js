/* Realistic image sprites. Loads after art2/base.js and replaces the drawn art for every monster listed in
   window.MM_ART3_READY (art3/manifest.js), and the arenas listed in window.MM_ART3_ARENAS. */
(function () {
  var W = window, arenas = W.MM_ART3_ARENAS || [];
  // Painted art (art4) wins over realistic (art3) for every monster that has all three poses in art4.
  var a4 = W.MM_ART4_READY || [];
  var ready = (W.MM_ART3_READY || []).concat(a4.filter(function (id) { return (W.MM_ART3_READY || []).indexOf(id) < 0; }));
  var dir = function (id) { return a4.indexOf(id) >= 0 ? 'art4/img/' : 'art3/img/'; };
  var HOVER = { wisp: 1, sheetling: 1, hushmoth: 1, glimmer: 1, grimsy: 1, mendbot: 1 };
  W.MM_ART2 = W.MM_ART2 || {};
  W.MM_ART3 = {};
  ready.forEach(function (id) {
    var o = {};
    ['idle', 'attack', 'hurt'].forEach(function (p) {
      o[p] = '<img class="mm-img' + (p === 'idle' ? (HOVER[id] ? ' mm-hover' : ' mm-breathe') : '') + '" src="' + dir(id) + id + '-' + p + '.webp" width="512" height="512" alt="" draggable="false">';
    });
    W.MM_ART2[id] = o;
    W.MM_ART3[id] = dir(id) + id + '-idle.webp';
  });
  W.MM_ARENA = W.MM_ARENA || {};
  arenas.forEach(function (n) {
    var d = (W.MM_ART4_ARENAS || []).indexOf(n) >= 0 ? 'art4/img/' : 'art3/img/';
    W.MM_ARENA[n] = '<img class="mm-arena-img" src="' + d + 'arena-' + n + '.webp" width="1600" height="900" alt="">';
  });
  var st = document.createElement('style');
  st.textContent =
    '.mm-mon>.mm-pose>img.mm-img{display:block;width:100%;height:100%;object-fit:contain}' +
    '.mm-arena-img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 100%}' +
    '@keyframes mm3-breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.012,1.022)}}' +
    '@keyframes mm3-hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-3.5%)}}' +
    '.mm-img.mm-breathe{transform-origin:50% 86%;animation:mm3-breathe 3.4s ease-in-out infinite}' +
    '.mm-img.mm-hover{animation:mm3-hover 3.8s ease-in-out infinite}' +
    '.mm-still .mm-img{animation:none}' +
    '@media (prefers-reduced-motion:reduce){.mm-img{animation:none!important}}';
  document.head.appendChild(st);
  // warm the cache so pose switches don't flash
  ready.forEach(function (id) { ['attack', 'hurt'].forEach(function (p) { var i = new Image(); i.src = dir(id) + id + '-' + p + '.webp'; }); });
})();
