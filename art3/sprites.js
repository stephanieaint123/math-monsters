/* Realistic image sprites. Loads after art2/base.js and replaces the drawn art for every monster listed in
   window.MM_ART3_READY (art3/manifest.js), and the arenas listed in window.MM_ART3_ARENAS. */
(function () {
  var W = window, ready = W.MM_ART3_READY || [], arenas = W.MM_ART3_ARENAS || [];
  var HOVER = { wisp: 1, sheetling: 1, hushmoth: 1, glimmer: 1, grimsy: 1, mendbot: 1 };
  W.MM_ART2 = W.MM_ART2 || {};
  W.MM_ART3 = {};
  ready.forEach(function (id) {
    var o = {};
    ['idle', 'attack', 'hurt'].forEach(function (p) {
      o[p] = '<img class="mm-img' + (p === 'idle' ? (HOVER[id] ? ' mm-hover' : ' mm-breathe') : '') + '" src="art3/img/' + id + '-' + p + '.webp" width="512" height="512" alt="" draggable="false">';
    });
    W.MM_ART2[id] = o;
    W.MM_ART3[id] = 'art3/img/' + id + '-idle.webp';
  });
  W.MM_ARENA = W.MM_ARENA || {};
  arenas.forEach(function (n) {
    W.MM_ARENA[n] = '<img class="mm-arena-img" src="art3/img/arena-' + n + '.webp" width="1600" height="900" alt="">';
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
  ready.forEach(function (id) { ['attack', 'hurt'].forEach(function (p) { var i = new Image(); i.src = 'art3/img/' + id + '-' + p + '.webp'; }); });
})();
