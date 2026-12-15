/* Math Monsters — sprites, dice and battle animations.
   Defines window.MONSTER_ART, window.DIE_SVG, window.Anim. Browser only. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  Drawing kit (house style: one outline weight, light from upper-left,
   *  base colour + shadow plane + light edge, flat ground shadow)
   * ------------------------------------------------------------------ */
  var OL = { b: '#3b2416', r: '#1e2a3a', g: '#3a3463' };

  function f(n) { return Math.round(n * 10) / 10; }

  function el(cx, cy, rx, ry, rot) {
    rot = rot || 0;
    var a = rot * Math.PI / 180, dx = rx * Math.cos(a), dy = rx * Math.sin(a);
    var arc = 'A' + rx + ' ' + ry + ' ' + rot + ' 1 0 ';
    return 'M' + f(cx - dx) + ' ' + f(cy - dy) + arc + f(cx + dx) + ' ' + f(cy + dy) +
      arc + f(cx - dx) + ' ' + f(cy - dy) + 'Z';
  }
  function rr(x, y, w, h, r) {
    return 'M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r +
      'v' + (h - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + (-r) + ' ' + r + 'h' + (-(w - 2 * r)) +
      'a' + r + ' ' + r + ' 0 0 1 ' + (-r) + ' ' + (-r) + 'v' + (-(h - 2 * r)) +
      'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + (-r) + 'Z';
  }
  function gear(cx, cy, ro, ri, n, rot) {
    var s = Math.PI * 2 / n, d = '', a0 = (rot || 0) * Math.PI / 180;
    function pt(r, a) { return f(cx + r * Math.cos(a)) + ' ' + f(cy + r * Math.sin(a)); }
    for (var i = 0; i < n; i++) {
      var a = a0 + i * s;
      d += (i ? 'L' : 'M') + pt(ri, a) + 'L' + pt(ro, a + s * 0.16) + 'L' + pt(ro, a + s * 0.5) + 'L' + pt(ri, a + s * 0.66);
    }
    return d + 'Z';
  }
  function spikes(cx, cy, ri, ro, a0, a1, n) {
    var d = '', steps = n * 2;
    for (var i = 0; i <= steps; i++) {
      var a = (a0 + (a1 - a0) * i / steps) * Math.PI / 180, r = i % 2 ? ro : ri;
      d += (i ? 'L' : 'M') + f(cx + r * Math.cos(a)) + ' ' + f(cy + r * Math.sin(a));
    }
    return d + 'Z';
  }

  function B(id, ol, label) {
    var n = 0, defs = '', b = { ol: ol };
    // shaded part: c = [base, shade, light]
    b.p = function (d, c, o) {
      o = o || {};
      var k = id + '-' + (n++), q = o.k == null ? 1 : o.k, sw = o.sw == null ? 3.5 : o.sw;
      var dx = f(-4 * q), dy = f(-5 * q), ex = f(2.4 * q), ey = f(2.8 * q);
      defs += '<path id="' + k + '" d="' + d + '"/><clipPath id="' + k + 'a"><use href="#' + k + '"/></clipPath>' +
        '<clipPath id="' + k + 'b"><use href="#' + k + '" transform="translate(' + dx + ' ' + dy + ')"/></clipPath>';
      return '<g' + (o.t ? ' transform="' + o.t + '"' : '') + (o.op ? ' opacity="' + o.op + '"' : '') + '>' +
        '<g clip-path="url(#' + k + 'a)"><use href="#' + k + '" fill="' + c[1] + '"/>' +
        '<use href="#' + k + '" transform="translate(' + dx + ' ' + dy + ')" fill="' + c[2] + '"/>' +
        '<g clip-path="url(#' + k + 'b)"><use href="#' + k + '" transform="translate(' + ex + ' ' + ey + ')" fill="' + c[0] + '"/></g></g>' +
        (sw ? '<use href="#' + k + '" fill="none" stroke="' + ol + '" stroke-width="' + sw + '" stroke-linejoin="round"/>' : '') + '</g>';
    };
    // flat filled shape
    b.fl = function (d, fill, sw, o) {
      o = o || {};
      sw = sw == null ? 2.5 : sw;
      return '<path d="' + d + '" fill="' + fill + '"' + (sw ? ' stroke="' + ol + '" stroke-width="' + sw + '" stroke-linejoin="round"' : '') +
        (o.op ? ' opacity="' + o.op + '"' : '') + (o.t ? ' transform="' + o.t + '"' : '') + '/>';
    };
    // stroke only
    b.ln = function (d, w, col, o) {
      o = o || {};
      return '<path d="' + d + '" fill="none" stroke="' + (col || ol) + '" stroke-width="' + (w || 2.5) +
        '" stroke-linecap="round" stroke-linejoin="round"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') +
        (o.op ? ' opacity="' + o.op + '"' : '') + (o.t ? ' transform="' + o.t + '"' : '') + '/>';
    };
    // outlined thick strokes (legs, antlers, cables); outlines first so joints merge
    b.lm = function (arr, col, w, o) {
      var d = arr.join(''), t = o && o.t ? ' transform="' + o.t + '"' : '';
      return '<g fill="none" stroke-linecap="round" stroke-linejoin="round"' + t + '><path d="' + d + '" stroke="' + ol +
        '" stroke-width="' + (w + 5) + '"/><path d="' + d + '" stroke="' + col + '" stroke-width="' + w + '"/></g>';
    };
    b.eye = function (x, y, r, o) {
      o = o || {};
      var pr = r * (o.pr || 0.62), px = x + r * (o.lx == null ? 0.25 : o.lx), py = y + r * (o.ly == null ? 0.05 : o.ly);
      var s = '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (o.fill || '#fff') + '" stroke="' + ol + '" stroke-width="2.5"/>';
      s += o.slit
        ? '<ellipse cx="' + f(px) + '" cy="' + f(py) + '" rx="' + f(r * 0.3) + '" ry="' + f(r * 0.72) + '" fill="' + (o.pupil || '#241a2e') + '"/>'
        : '<circle cx="' + f(px) + '" cy="' + f(py) + '" r="' + f(pr) + '" fill="' + (o.pupil || '#241a2e') + '"/>';
      s += '<circle cx="' + f(px - pr * 0.38) + '" cy="' + f(py - pr * 0.42) + '" r="' + f(pr * 0.36) + '" fill="#fff"/>';
      if (o.lid != null) {
        var h = o.lid, w = r * Math.sqrt(1 - h * h), yy = y + r * h;
        s += '<path d="M' + f(x - w) + ' ' + f(yy) + 'A' + r + ' ' + r + ' 0 ' + (h > 0 ? 1 : 0) + ' 1 ' + f(x + w) + ' ' + f(yy) +
          'Z" fill="' + o.lidc + '" stroke="' + ol + '" stroke-width="2.5" stroke-linejoin="round"/>';
      }
      return s;
    };
    // ghost eye: dark oval with glints
    b.ge = function (x, y, rx, ry, col) {
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + (col || '#2c2452') + '"/>' +
        '<circle cx="' + f(x - rx * 0.1) + '" cy="' + f(y - ry * 0.4) + '" r="' + f(rx * 0.42) + '" fill="#fff"/>' +
        '<circle cx="' + f(x + rx * 0.35) + '" cy="' + f(y + ry * 0.35) + '" r="' + f(rx * 0.2) + '" fill="#fff" opacity=".8"/>';
    };
    b.glow = function (x, y, r, col, op) {
      var k = id + '-g' + (n++);
      defs += '<radialGradient id="' + k + '"><stop offset="0" stop-color="' + col + '" stop-opacity="' + (op || 0.7) +
        '"/><stop offset=".55" stop-color="' + col + '" stop-opacity="' + f((op || 0.7) * 0.35) +
        '"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></radialGradient>';
      return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#' + k + ')"/>';
    };
    b.beam = function (d, col, x1, x2) {
      var k = id + '-g' + (n++);
      defs += '<linearGradient id="' + k + '" gradientUnits="userSpaceOnUse" x1="' + x1 + '" y1="0" x2="' + x2 + '" y2="0">' +
        '<stop offset="0" stop-color="' + col + '" stop-opacity=".85"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient>';
      return '<path d="' + d + '" fill="url(#' + k + ')"/>';
    };
    b.sh = function (x, y, rx, ry, op) {
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="#000" opacity="' + (op || 0.2) + '"/>';
    };
    b.dot = function (x, y, r, fill, op) {
      return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
    };
    b.svg = function (body) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" class="mm-sprite" role="img" aria-label="' + label +
        '"><defs>' + defs + '</defs>' + body + '</svg>';
    };
    return b;
  }

  var DARK = '#241a2e';
  var M = {};

  /* ============================ BEASTS ============================ */

  M.mossmunch = function () {
    var b = B('mossmunch', OL.b, 'Mossmunch'), br = ['#b9814f', '#8a5a35', '#dcae7c'], ms = ['#7fa64a', '#58792f', '#acd270'],
      cr = ['#ecc999', '#c79a68', '#f8e3c2'], cap = ['#d9534a', '#a83630', '#f08a7e'];
    function mush(x, y, s, r) {
      return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')">' +
        b.fl('M-3 0L-3 -9L3 -9L3 0Z', '#f6e8cf', 2) + b.p('M-10 -7Q-9 -21 0 -21Q9 -21 10 -7Z', cap, { k: 0.5, sw: 2.5 }) +
        b.dot(-3, -14, 2, '#fff') + b.dot(4, -11, 1.5, '#fff') + '</g>';
    }
    return b.svg(
      b.sh(78, 147, 52, 7) +
      b.p(el(72, 102, 46, 38), br) +
      b.fl(el(90, 114, 22, 19), '#e3bd8c', 0) +
      b.p('M26 106Q18 84 34 72Q40 54 60 56Q76 52 82 66Q76 74 68 78Q66 92 52 94Q44 108 26 106Z', ms, { k: 0.8 }) +
      b.dot(40, 88, 2.5, '#58792f') + b.dot(54, 76, 2, '#58792f') + b.dot(34, 98, 2, '#acd270') +
      mush(36, 76, 1, -22) + mush(54, 60, 0.8, -8) +
      b.p(el(48, 137, 16, 9), br, { k: 0.5 }) + b.p(el(96, 139, 17, 9), br, { k: 0.5 }) +
      b.fl(el(100, 141, 6, 3.5), '#e3bd8c', 0) +
      b.p(el(76, 48, 11, 11), br, { k: 0.5 }) + b.dot(77, 49, 5, '#e79a8c') +
      b.p(el(120, 47, 10, 10), br, { k: 0.5 }) + b.dot(121, 48, 4.5, '#e79a8c') +
      b.p(el(100, 73, 34, 29), br) +
      b.p(el(108, 114, 8, 13, 24), br, { k: 0.5 }) +
      b.p(el(120, 84, 14, 10), cr, { k: 0.5, sw: 3 }) +
      b.fl(el(127, 78, 5, 3.5), OL.b, 0) +
      b.ln('M115 88Q121 92 127 88', 2.5) +
      b.eye(96, 68, 8.5, { lid: 0.05, lidc: br[0], ly: 0.4 }) + b.eye(120, 65, 7, { lid: 0.05, lidc: br[0], ly: 0.4 }) +
      b.dot(88, 82, 5, '#e8806e', 0.45) +
      b.ln('M133 58q3 -4 6 -2', 2, '#8a5a35') + b.ln('M138 50q4 -5 8 -2', 2, '#8a5a35')
    );
  };

  M.pebblepup = function () {
    var b = B('pebblepup', OL.b, 'Pebblepup'), g = ['#b5aca2', '#857c74', '#ddd6cc'], g2 = ['#c9bfb1', '#978c7f', '#ece6dc'],
      t = ['#c9a37e', '#9a7654', '#e6c8a8'];
    return b.svg(
      b.sh(78, 147, 50, 7) +
      b.ln('M22 74q-5 4 -4 10', 2, '#978c7f') + b.ln('M42 66q5 -2 9 1', 2, '#978c7f') +
      b.p(el(34, 86, 8, 13, -32), t, { k: 0.5 }) +
      b.p(el(46, 130, 10, 11), g, { k: 0.5 }) + b.p(el(94, 132, 10, 11), g, { k: 0.5 }) +
      b.p(el(70, 106, 35, 25), g) +
      b.dot(54, 98, 6, '#978c7f', 0.5) + b.dot(72, 114, 4, '#ece6dc', 0.7) + b.dot(46, 110, 3, '#ece6dc', 0.7) +
      b.p(el(64, 134, 10, 11), g2, { k: 0.5 }) + b.p(el(108, 132, 10, 11), g2, { k: 0.5 }) +
      b.p(el(122, 52, 8, 14, 28), t, { k: 0.5 }) +
      b.p(el(106, 72, 31, 27), g2) +
      b.fl('M100 48Q118 44 128 58Q122 76 108 74Q98 64 100 48Z', '#c9a37e', 0, { op: 0.55 }) +
      b.p(el(84, 62, 9, 17, 18), t, { k: 0.5 }) +
      b.p(el(128, 84, 14, 10), ['#e6dfd4', '#b5aca2', '#fff'], { k: 0.5, sw: 3 }) +
      b.fl(el(136, 78, 5, 3.8), OL.b, 0) +
      b.fl('M124 90Q130 94 136 90Q136 102 130 102Q124 102 124 90Z', '#f08a8a', 2) +
      b.ln('M120 88Q128 93 138 88', 2.5) +
      b.eye(106, 68, 9) + b.eye(127, 66, 7) +
      b.dot(96, 82, 4.5, '#e8806e', 0.4)
    );
  };

  M.thornback = function () {
    var b = B('thornback', OL.b, 'Thornback'), th = ['#93834c', '#655730', '#bfb074'], gr = ['#6f8a3f', '#4d6529', '#98b760'],
      cr = ['#e6bf90', '#b98a5c', '#f7dfbd'];
    function thorn(x, y, r) {
      return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')">' + b.fl('M-5 4L0 -10L5 4Z', '#d8cb92', 2.5) + '</g>';
    }
    return b.svg(
      b.sh(82, 147, 52, 7) +
      b.p(spikes(76, 120, 44, 68, 172, 322, 8), th, { k: 0.6 }) +
      b.p('M28 134Q20 86 62 70Q106 60 124 92Q134 112 126 134Z', gr) +
      thorn(46, 100, -40) + thorn(66, 84, -18) + thorn(90, 80, 6) + thorn(52, 122, -60) + thorn(74, 108, -25) +
      b.fl('M36 116q6 -8 12 -2q-6 6 -12 2Z', '#98b760', 2) +
      b.p(el(96, 139, 11, 6), cr, { k: 0.4 }) + b.p(el(122, 139, 10, 6), cr, { k: 0.4 }) +
      b.p('M86 136Q76 104 100 92Q122 84 136 102L152 113Q150 126 134 127L126 136Z', cr) +
      b.fl(el(150, 113, 5.5, 5), OL.b, 0) + b.dot(148.5, 111, 1.6, '#fff') +
      b.eye(110, 107, 8.5, { lid: -0.45, lidc: cr[0] }) + b.eye(130, 107, 6.5, { lid: -0.45, lidc: cr[0] }) +
      b.ln('M99 96L119 102', 4) + b.ln('M139 97L126 102', 4) +
      b.ln('M124 125Q132 119 141 123', 2.5) +
      b.dot(100, 120, 5, '#e8806e', 0.4)
    );
  };

  M.snapjaw = function () {
    var b = B('snapjaw', OL.b, 'Snapjaw'), g = ['#7fae4e', '#577f33', '#abd27a'], cr = ['#ece09f', '#c2b26e', '#faf3cc'],
      dk = ['#5f8a3a', '#446628', '#86b25a'];
    return b.svg(
      b.sh(82, 147, 58, 7) +
      b.p('M44 124Q16 122 8 96Q6 84 14 88Q28 104 52 100Z', g, { k: 0.7 }) +
      b.fl('M30 100l5 -11 7 8 5 -12 8 9 6 -12 7 10 6 -11 6 12Z', dk[0], 2.5) +
      b.p(el(46, 136, 12, 8), dk, { k: 0.5 }) +
      b.p(el(62, 116, 34, 22), g) +
      b.fl(el(66, 128, 22, 7), '#ece09f', 0) +
      b.dot(48, 108, 4, '#577f33', 0.6) + b.dot(60, 102, 3, '#577f33', 0.6) + b.dot(38, 116, 2.5, '#577f33', 0.6) +
      b.p(el(84, 138, 12, 8), g, { k: 0.5 }) +
      b.p(el(114, 66, 9, 9), g, { k: 0.5 }) + b.eye(115, 65, 6) +
      b.p('M80 104L150 99Q154 116 138 120L94 126Q78 122 80 104Z', cr, { k: 0.7 }) +
      b.p('M70 102Q62 76 84 70Q98 64 112 74L140 75Q155 78 152 92L150 101L82 108Q72 108 70 102Z', g) +
      b.fl('M86 106l4.5 8 4.5 -8.7 4.5 8 4.5 -8.7 4.5 8 4.5 -8.7 4.5 8 4.5 -8.7 4.5 8 4.5 -8.7 4.5 8 4.5 -8.7 4.5 8 4.5 -8.7Z', '#fff', 2) +
      b.fl('M90 123l4 -7 4 6.5 4 -7 4 6.5 4 -7 4 6Z', '#fff', 2) +
      b.fl(el(144, 82, 2.6, 2), OL.b, 0) + b.fl(el(134, 81, 2.2, 1.8), OL.b, 0) +
      b.p(el(92, 70, 13, 12), g, { k: 0.5 }) + b.eye(94, 70, 9) +
      b.ln('M82 58L102 62', 3.5) +
      b.ln('M70 100Q72 106 80 107', 2.5)
    );
  };

  M.bramblebuck = function () {
    var b = B('bramblebuck', OL.b, 'Bramblebuck'), fw = ['#dd9c5c', '#b07238', '#f4c692'], cr = ['#f6e3c4', '#d3b48a', '#fff6e6'],
      wood = '#8a5c38', far = '#a56a36';
    function berry(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#e0443e" stroke="' + OL.b + '" stroke-width="2.2"/>' + b.dot(x - 1.5, y - 1.8, 1.5, '#ffc2b8'); }
    function leaf(x, y, r) { return b.fl(el(x, y, 6, 3, r), '#7fae4e', 2); }
    return b.svg(
      b.sh(76, 148, 44, 6) +
      b.lm(['M58 112L55 141', 'M94 112L98 141'], far, 6) +
      b.p(el(36, 92, 7, 10, -35), cr, { k: 0.5 }) +
      b.p('M36 100Q36 80 64 80Q82 80 91 72L95 56L119 66Q116 92 106 106Q98 122 70 122Q36 122 36 100Z', fw) +
      b.fl('M101 78Q112 90 105 106Q97 112 92 108Q102 96 101 78Z', '#f6e3c4', 0) +
      b.dot(54, 90, 3.2, '#fff6e6') + b.dot(66, 87, 2.6, '#fff6e6') + b.dot(48, 99, 2.4, '#fff6e6') + b.dot(76, 94, 2.8, '#fff6e6') + b.dot(62, 100, 2.2, '#fff6e6') +
      b.lm(['M48 114L44 141', 'M84 116L86 141'], fw[0], 7) +
      b.lm(['M44 139L44 142', 'M86 139L86 142'], '#5a3a22', 7) +
      b.lm(['M55 140L55 142', 'M98 140L98 142'], '#5a3a22', 6) +
      b.lm(['M110 46Q114 32 124 24', 'M114 34L128 36'], wood, 4) +
      b.lm(['M98 48Q92 32 82 20', 'M92 34L76 34', 'M87 26L94 12'], wood, 4.5) +
      leaf(70, 30, -30) + leaf(100, 16, 40) + leaf(132, 30, -20) +
      berry(76, 35) + berry(94, 11) + berry(80, 19) + berry(129, 37) + berry(125, 22) +
      b.p(el(120, 46, 5, 11, 32), fw, { k: 0.4 }) +
      b.p(el(108, 61, 20, 17), fw) +
      b.p(el(88, 50, 6, 13, -48), fw, { k: 0.4 }) + b.fl(el(88, 50, 2.5, 8, -48), '#f0a898', 0) +
      b.p(el(127, 67, 11, 8.5), cr, { k: 0.5, sw: 3 }) +
      b.fl(el(135, 62, 4.2, 3.2), OL.b, 0) +
      b.ln('M123 72Q128 75 133 71', 2.2) +
      b.eye(109, 58, 8, { ly: 0.1 }) +
      b.ln('M101 53L97 50', 2) + b.ln('M104 50L101 46', 2) +
      b.dot(102, 69, 4, '#e8806e', 0.45)
    );
  };

  M.fizzfox = function () {
    var b = B('fizzfox', OL.b, 'Fizzfox'), fx = ['#ee8a3a', '#c2622a', '#ffb877'], y = ['#ffe14a', '#f0a81e', '#fff8b8'],
      wh = ['#fff6ea', '#e0cdb8', '#ffffff'], leg = '#5a3324';
    function spark(x, yy, s) { return b.fl('M' + x + ' ' + (yy - 6 * s) + 'l' + 1.8 * s + ' ' + 4.2 * s + ' ' + 4.2 * s + ' ' + 1.8 * s + ' ' + (-4.2 * s) + ' ' + 1.8 * s + ' ' + (-1.8 * s) + ' ' + 4.2 * s + ' ' + (-1.8 * s) + ' ' + (-4.2 * s) + ' ' + (-4.2 * s) + ' ' + (-1.8 * s) + ' ' + 4.2 * s + ' ' + (-1.8 * s) + 'Z', '#ffe14a', 1.8); }
    return b.svg(
      b.sh(82, 147, 48, 6) +
      b.glow(40, 70, 44, '#ffe14a', 0.5) +
      b.p('M54 106L26 98L38 86L14 68L36 64L24 38L50 52L56 34L70 66Q74 92 62 106Z', y) +
      b.fl('M52 96L38 90L46 82L32 70L46 68L40 52L54 62L58 54L62 72Q64 88 58 96Z', '#fff8b8', 0) +
      spark(14, 46, 1) + spark(66, 26, 0.8) + spark(10, 92, 0.7) +
      b.lm(['M62 114L52 138', 'M96 110L112 132'], '#47281c', 6) +
      b.p(el(78, 104, 30, 18, -12), fx) +
      b.p(el(100, 102, 9, 13, -22), wh, { k: 0.5, sw: 3 }) +
      b.lm(['M70 118L68 140', 'M92 114L98 140'], leg, 7) +
      b.p('M118 58L130 26L138 64Z', fx, { k: 0.5 }) +
      b.p('M90 76Q88 56 108 54Q126 54 132 68L150 80Q140 92 122 94Q96 96 90 76Z', fx) +
      b.fl('M99 85Q110 83 122 87L142 84Q135 90.5 122 91.5Q106 92.5 99 85Z', '#fff6ea', 0) +
      b.p('M94 64L88 28L114 54Z', fx, { k: 0.5 }) + b.fl('M96 56L93 38L106 52Z', '#5a3324', 0) +
      b.fl(el(149, 80, 4.2, 3.6), OL.b, 0) +
      b.ln('M131 88Q138 90 144 85', 2.2) +
      b.eye(113, 71, 8) + b.eye(130, 71, 5.5) +
      b.ln('M103 61L119 62', 3) +
      b.ln('M6 118h12', 2, '#c2622a', { op: 0.7 }) + b.ln('M14 126h14', 2, '#c2622a', { op: 0.7 })
    );
  };

  M.grumblehog = function () {
    var b = B('grumblehog', OL.b, 'Grumblehog'), h = ['#b06e4e', '#7c4630', '#d3967a'], pk = ['#dfa590', '#b47862', '#f4cabb'],
      dk = ['#8a5038', '#623624', '#a86a50'], mane = '#4a2c20';
    return b.svg(
      b.sh(80, 147, 54, 7) +
      b.lm(['M30 98Q18 92 20 78'], h[0], 3) + b.fl('M20 80l-6 -8 6 2 0 -8 4 8 5 -4 -3 9Z', mane, 2) +
      b.p(rr(50, 120, 13, 23, 5), dk, { k: 0.4 }) + b.p(rr(96, 122, 13, 21, 5), dk, { k: 0.4 }) +
      b.fl('M36 88l3 -14 6 9 4 -15 6 10 5 -15 7 11 5 -14 6 12 6 -13 6 12 5 -11 5 14Z', mane, 2.5) +
      b.p(el(68, 104, 40, 28), h) +
      b.p(rr(38, 122, 15, 22, 5), h, { k: 0.4 }) + b.p(rr(80, 124, 15, 20, 5), h, { k: 0.4 }) +
      b.fl(rr(38, 138, 15, 6, 2), mane, 2.5) + b.fl(rr(80, 138, 15, 6, 2), mane, 2.5) +
      b.p('M112 66L124 46L128 70Z', h, { k: 0.4 }) +
      b.p(el(110, 90, 28, 27), h) +
      b.p('M88 72L82 48L104 64Z', h, { k: 0.4 }) + b.fl('M90 66L87 54L98 63Z', '#e79a8c', 0) +
      b.fl('M98 62l4 -10 5 8 5 -9 4 10Z', mane, 2.5) +
      b.fl('M117 114Q114 98 121 95Q125 104 126 114Z', '#fffaf0', 2.5) +
      b.fl('M143 112Q145 101 150 99Q150 107 148 113Z', '#fffaf0', 2.5) +
      b.p(el(136, 101, 12.5, 11), pk, { k: 0.5, sw: 3 }) +
      b.fl(el(132, 101, 2.2, 3.4), '#7c4630', 0) + b.fl(el(141, 100, 2.2, 3.4), '#7c4630', 0) +
      b.eye(107, 82, 7.5, { lid: -0.5, lidc: h[0] }) + b.eye(125, 80, 5.8, { lid: -0.5, lidc: h[0] }) +
      b.ln('M96 72L116 75', 4.5) + b.ln('M120 74L133 71', 4.5) +
      b.ln('M120 117Q128 113 138 116', 2.5)
    );
  };

  /* ============================ ROBOTS ============================ */

  M.boltbot = function () {
    var b = B('boltbot', OL.r, 'Boltbot'), st = ['#9fb4c6', '#6f8598', '#d3e3f0'], dk = ['#6f8598', '#4c6074', '#93a9bc'],
      yl = ['#ffd84a', '#f0a81e', '#fff5b8'];
    return b.svg(
      b.sh(80, 147, 44, 7) +
      b.lm(['M78 58L73 32'], '#93a9bc', 3) +
      b.glow(73, 24, 20, '#ffd84a', 0.8) + b.p(el(73, 24, 8.5, 8.5), yl, { k: 0.5 }) +
      b.p('M52 143Q52 130 65 130Q78 130 78 143Z', dk, { k: 0.5 }) + b.p('M86 143Q86 130 99 130Q112 130 112 143Z', dk, { k: 0.5 }) +
      b.lm(['M44 100Q32 106 32 118'], dk[0], 6) + b.p(el(32, 121, 6.5, 6.5), st, { k: 0.4 }) +
      b.lm(['M118 96Q132 98 136 110'], dk[0], 6) + b.p(el(137, 113, 6.5, 6.5), st, { k: 0.4 }) +
      b.p(el(80, 96, 40, 40), st) +
      b.ln('M42 106Q80 122 119 102', 2.2, '#4c6074') +
      b.fl('M70 72Q96 60 116 76Q121 90 111 98Q90 104 70 97Q62 84 70 72Z', '#24384c', 3) +
      b.eye(87, 84, 9, { fill: '#ffe680', pupil: '#24384c' }) + b.eye(106, 84, 7.2, { fill: '#ffe680', pupil: '#24384c' }) +
      b.ln('M70 76Q76 70 84 69', 2, '#5b7690') +
      b.fl('M66 118l4 -7h8l4 7 -4 7h-8Z', '#d3e3f0', 2.5) + b.ln('M69 121l10 -6', 2.2) +
      b.ln('M92 116Q100 121 108 114', 2.5) +
      b.dot(50, 82, 2.2, '#4c6074') + b.dot(48, 112, 2.2, '#4c6074') + b.dot(110, 118, 2.2, '#4c6074') + b.dot(96, 128, 2.2, '#4c6074')
    );
  };

  M.gearling = function () {
    var b = B('gearling', OL.r, 'Gearling'), st = ['#8ca4bc', '#62788f', '#c4d6e6'], cu = ['#d09458', '#a06a36', '#f0c090'],
      lt = ['#b4c8da', '#8298ae', '#e2eef8'], dk = '#52677d';
    function claw(x, y, r, rot, wedge) {
      return b.p(gear(x, y, r, r * 0.74, 8, rot), cu, { k: 0.6 }) + b.fl(wedge, OL.r, 0) +
        b.glow(x, y, r * 0.75, '#ff8a3c', 0.9) + '<circle cx="' + x + '" cy="' + y + '" r="' + f(r * 0.26) + '" fill="#ff9a4a" stroke="' + OL.r + '" stroke-width="2"/>';
    }
    return b.svg(
      b.sh(80, 147, 52, 7) +
      b.lm(['M58 114L34 122L28 140', 'M62 120L46 130L44 142', 'M102 114L126 122L132 140', 'M98 120L114 130L116 142'], dk, 5) +
      b.lm(['M56 94Q40 92 36 78', 'M104 92Q120 88 126 72'], dk, 6) +
      claw(32, 62, 16, 10, 'M32 62L40 38L54 52Z') +
      claw(130, 54, 20, 0, 'M130 54L142 26L158 44Z') +
      b.lm(['M70 78L67 60', 'M92 78L96 58'], dk, 4) +
      b.p(gear(80, 102, 37, 29, 10, 6), st) +
      b.p(el(80, 102, 22, 22), lt, { k: 0.6, sw: 3 }) +
      b.eye(66, 54, 9.5) + b.eye(97, 51, 8.5) +
      b.ln('M70 104Q82 114 94 102', 2.8) +
      b.dot(66, 98, 3, '#ff9a4a') + b.dot(96, 96, 3, '#ff9a4a') +
      b.dot(80, 86, 2, '#52677d') + b.dot(80, 118, 2, '#52677d')
    );
  };

  M.clank = function () {
    var b = B('clank', OL.r, 'Clank'), cn = ['#9aaaac', '#6b7b7e', '#cad6d8'], ld = ['#b2c0c2', '#7f8f92', '#e0e9ea'],
      dk = ['#5d6c70', '#414e52', '#7f8f92'];
    return b.svg(
      b.sh(80, 147, 46, 7) +
      b.p(el(60, 139, 11, 7.5), dk, { k: 0.4 }) + b.p(el(100, 139, 11, 7.5), dk, { k: 0.4 }) +
      b.lm(['M50 98Q34 102 32 116'], dk[0], 6) + b.fl('M26 114l-4 9 5 -1 3 5 3 -5 5 1 -4 -9Z', '#cad6d8', 2.2) +
      b.lm(['M110 96Q126 98 132 84'], dk[0], 6) + b.fl('M126 86l-4 -9 5 1 4 -5 2 5 6 -1 -5 9Z', '#cad6d8', 2.2) +
      b.p('M50 64L112 62L108 134Q80 143 54 134Z', cn) +
      b.ln('M63 72L66 134', 2, '#6b7b7e') + b.ln('M99 70L97 134', 2, '#6b7b7e') +
      b.fl('M54 110Q62 100 70 112Q62 118 54 110Z', '#6b7b7e', 0) + b.ln('M56 112Q62 116 68 112', 1.8, '#cad6d8') +
      b.fl(rr(88, 116, 14, 11, 2), '#cad6d8', 2) + b.dot(91, 119, 1.2, OL.r) + b.dot(99, 119, 1.2, OL.r) + b.dot(91, 124, 1.2, OL.r) + b.dot(99, 124, 1.2, OL.r) +
      b.eye(80, 88, 10.5, { fill: '#ffc061', pupil: '#2a343c' }) + b.eye(101, 87, 8, { fill: '#ffc061', pupil: '#2a343c' }) +
      b.fl(rr(78, 104, 24, 7, 3), '#2a343c', 2.2) + b.ln('M84 104v7M90 104v7M96 104v7', 1.5, '#cad6d8') +
      '<g transform="rotate(-7 80 62)">' +
      b.ln('M70 46Q80 30 92 44', 4.5) + b.ln('M70 46Q80 30 92 44', 1.6, '#cad6d8') +
      b.p('M40 62Q78 34 122 56L123 65Q80 74 40 69Z', ld, { k: 0.7 }) + '</g>'
    );
  };

  M.rivet = function () {
    var b = B('rivet', OL.r, 'Rivet'), st = ['#6f88aa', '#4c6282', '#9db4d0'], lt = ['#b4c6da', '#8498b0', '#e2ecf6'],
      mid = ['#58708f', '#3e5270', '#7f98b8'], or = ['#ffa63d', '#d97a1a', '#ffd08a'];
    return b.svg(
      b.sh(78, 147, 42, 7) +
      b.p('M44 116L26 136L54 132Z', mid, { k: 0.5 }) +
      b.p('M56 62L48 32L76 50Z', st, { k: 0.5 }) + b.p('M100 50L118 30L120 60Z', st, { k: 0.5 }) +
      b.fl('M68 136l-5 8h7l2 -4 2 4h7l-5 -8Z', or[0], 2.5) + b.fl('M94 136l-5 8h7l2 -4 2 4h7l-5 -8Z', or[0], 2.5) +
      b.p('M78 44Q118 44 118 92Q118 138 78 138Q40 138 40 92Q40 44 78 44Z', st) +
      b.p('M68 102Q92 92 112 104Q110 132 86 134Q68 130 68 102Z', lt, { k: 0.6, sw: 3 }) +
      b.ln('M76 110q5 5 10 0q5 5 10 0q5 5 10 0', 1.8, '#8498b0') + b.ln('M80 120q5 5 10 0q5 5 10 0', 1.8, '#8498b0') +
      b.p('M44 84Q62 90 62 114Q56 132 44 124Q36 104 44 84Z', mid, { k: 0.6, sw: 3 }) +
      b.dot(48, 96, 1.8, OL.r) + b.dot(52, 108, 1.8, OL.r) + b.dot(49, 120, 1.8, OL.r) +
      b.beam('M92 64L156 40L156 98L92 88Z', '#fff2a0', 98, 152) + b.beam('M116 66L156 54L156 96L116 82Z', '#fff2a0', 118, 152) +
      b.p(el(84, 76, 17, 17), mid, { k: 0.5 }) + b.p(el(112, 74, 13.5, 13.5), mid, { k: 0.5 }) +
      b.glow(84, 76, 15, '#fff2a0', 1) +
      b.eye(84, 76, 11.5, { fill: '#fff4a8', pupil: '#3e3418', pr: 0.5 }) + b.eye(112, 74, 9, { fill: '#fff4a8', pupil: '#3e3418', pr: 0.5 }) +
      b.p('M97 86L109 91L99 100Z', or, { k: 0.4, sw: 3 }) +
      b.dot(70, 54, 1.8, OL.r) + b.dot(98, 52, 1.8, OL.r) + b.dot(84, 50, 1.8, OL.r)
    );
  };

  M.sparkplug = function () {
    var b = B('sparkplug', OL.r, 'Sparkplug'), st = ['#8fa6bc', '#65798e', '#c8d8e6'], lt = ['#b6c8d8', '#869aae', '#e4eef6'],
      cu = ['#d09458', '#a06a36', '#f0c090'], dk = '#3a4858';
    return b.svg(
      b.sh(80, 147, 52, 6) +
      b.lm(['M42 106Q16 108 18 82Q20 66 34 62'], dk, 4) +
      '<g transform="rotate(28 38 56)">' + b.lm(['M33 46V37', 'M43 46V37'], '#e4eef6', 2.5) + b.p(rr(28, 45, 20, 15, 4), ['#ffd23f', '#e0a41a', '#fff0a0'], { k: 0.5 }) + '</g>' +
      b.lm(['M54 124L50 139', 'M104 122L114 136'], '#2c3846', 5) +
      b.p(rr(29, 96, 12, 18, 3), cu, { k: 0.4 }) +
      b.p(rr(38, 84, 72, 42, 17), st) +
      b.fl('M58 85.5h22v39h-22Z', '#ffd23f', 2.5) +
      b.fl('M72 91L62 107h7l-3 13 11 -18h-7Z', '#2c3846', 0) +
      b.ln('M46 92Q42 104 46 118', 2, '#c8d8e6') +
      b.lm(['M68 126L68 141', 'M92 126L96 141'], dk, 5) +
      b.p(el(126, 62, 10.5, 10.5), st, { k: 0.5 }) + b.dot(127, 63, 5.5, '#f0a58a') +
      b.p('M92 92Q90 70 110 68Q126 68 134 80L152 94Q146 106 130 108Q98 112 92 92Z', lt) +
      b.p(el(100, 64, 14, 14), st, { k: 0.5 }) + b.dot(101, 65, 8, '#f0a58a') +
      b.ln('M136 99L147 108', 1.6) + b.ln('M133 101L139 112', 1.6) +
      b.glow(151, 94, 11, '#ffd23f', 0.9) + '<circle cx="151" cy="94" r="4.8" fill="#ffd23f" stroke="' + OL.r + '" stroke-width="2.2"/>' +
      b.ln('M126 102Q132 105 138 100', 2.2) +
      b.eye(113, 85, 8.5) + b.eye(130, 85, 5.8) +
      b.ln('M10 112h12', 2, '#65798e', { op: 0.7 }) + b.ln('M4 122h14', 2, '#65798e', { op: 0.7 })
    );
  };

  M.mendbot = function () {
    var b = B('mendbot', OL.r, 'Mendbot'), wh = ['#e3ebf1', '#a9b9c6', '#ffffff'], st = ['#8fa6bc', '#65798e', '#c8d8e6'], dk = '#5b7088';
    return b.svg(
      b.sh(80, 149, 32, 5, 0.16) +
      b.glow(80, 124, 30, '#45d07a', 0.75) +
      b.fl(el(80, 119, 18, 5), '#2fbf6a', 2.5) +
      b.lm(['M80 60V45'], st[0], 4) +
      b.fl(el(80, 42, 36, 5.5), '#d8e6f0', 2.5, { op: 0.85 }) + b.fl(el(80, 42, 5, 4), st[0], 2.5) +
      b.lm(['M52 98Q38 104 38 114'], dk, 5) + b.fl('M32 112l-3 9 5 -1 4 5 4 -5 5 1 -3 -9Z', '#c8d8e6', 2.2) +
      b.lm(['M108 98Q124 102 130 116'], dk, 5) +
      b.lm(['M130 114L137 131'], '#c8d8e6', 4.5) +
      b.fl('M146 131A8.5 8.5 0 1 0 147.5 143L142 141A3.6 3.6 0 1 1 141.5 135.5Z', '#c8d8e6', 2.5) +
      b.p(el(80, 90, 37, 30), wh) +
      b.ln('M45 100Q80 118 116 98', 2.5, '#7fa0c0') +
      b.fl('M64 72Q92 62 112 76Q115 88 106 93Q84 98 64 91Q58 80 64 72Z', '#24405a', 3) +
      b.eye(84, 82, 7.8, { fill: '#a8f5c4', pupil: '#173626' }) + b.eye(101, 82, 6.2, { fill: '#a8f5c4', pupil: '#173626' }) +
      b.ln('M66 76Q72 70 80 69', 2, '#5b86a8') +
      b.glow(74, 107, 15, '#45d07a', 0.8) +
      '<circle cx="74" cy="107" r="8.5" fill="#fff" stroke="' + OL.r + '" stroke-width="2.5"/>' +
      b.fl('M72 101.500h4v3.500h3.500v4h-3.500v3.500h-4v-3.500h-3.500v-4h3.500Z', '#22b864', 0) +
      b.dot(100, 108, 2, '#65798e') + b.dot(108, 100, 2, '#65798e')
    );
  };

  M.tinkertank = function () {
    var b = B('tinkertank', OL.r, 'Tinkertank'), st = ['#7f98ae', '#586e84', '#b4c8da'], lt = ['#9cb4c8', '#70869c', '#d0e0ee'],
      tr = ['#4a5a6a', '#33414f', '#6a7c8e'];
    var wheels = '';
    [44, 66, 88, 110].forEach(function (x) {
      wheels += '<circle cx="' + x + '" cy="130" r="8.5" fill="#9cb4c8" stroke="' + OL.r + '" stroke-width="2.5"/>' + b.dot(x, 130, 3, '#33414f');
    });
    return b.svg(
      b.sh(80, 148, 58, 6) +
      b.p(rr(24, 114, 112, 31, 15.5), tr, { k: 0.6 }) + wheels +
      b.p('M36 116L46 94L118 94L130 116Z', st, { k: 0.7 }) +
      b.fl('M50 104h62l3 6h-68Z', '#ff6a4a', 2) +
      b.dot(42, 111, 1.8, OL.r) + b.dot(124, 111, 1.8, OL.r) +
      '<g transform="rotate(-13 104 68)">' + b.p(rr(100, 61, 44, 13, 3), st, { k: 0.5 }) + b.p(rr(138, 57.500, 11, 20, 3), tr, { k: 0.4 }) + '</g>' +
      b.lm(['M62 64L55 42'], '#b4c8da', 2.5) +
      b.glow(55, 38, 14, '#ff6a4a', 0.9) + '<circle cx="55" cy="38" r="5.5" fill="#ff6a4a" stroke="' + OL.r + '" stroke-width="2.2"/>' + b.dot(53.500, 36.500, 1.6, '#ffd0c4') +
      b.p('M48 96Q46 60 80 58Q114 58 112 96Z', lt) +
      b.fl(el(72, 61, 12, 3.5), '#70869c', 2.2) +
      b.eye(77, 79, 8.5) + b.eye(97, 80, 6.5) +
      b.ln('M67 69L86 71', 3.5) + b.ln('M92 73L104 71', 3.5) +
      b.ln('M82 91Q89 94 95 90', 2.5) +
      b.dot(56, 90, 1.8, OL.r) + b.dot(106, 91, 1.8, OL.r)
    );
  };

  /* ============================ GHOSTS ============================ */

  M.wisp = function () {
    var b = B('wisp', OL.g, 'Wisp'), t = ['#5fd6c8', '#2fa59d', '#baf7ec'], dk = '#15474a';
    return b.svg(
      b.sh(80, 149, 26, 5, 0.16) +
      b.glow(80, 86, 70, '#7ff0e0', 0.55) +
      '<g opacity=".94">' +
      b.p('M34 52Q42 64 40 74Q34 82 28 74Q24 64 34 52Z', t, { k: 0.4, sw: 3 }) +
      b.p('M128 40Q134 50 132 58Q126 64 122 56Q120 48 128 40Z', t, { k: 0.4, sw: 3 }) +
      b.p('M136 86Q140 92 138 98Q134 102 132 96Q131 90 136 86Z', t, { k: 0.3, sw: 2.5 }) +
      b.p('M76 16Q88 38 102 52Q110 44 108 30Q132 62 126 98Q118 136 80 139Q42 136 38 100Q34 76 52 58Q56 76 64 74Q58 44 76 16Z', t) +
      b.fl('M80 60Q98 80 100 104Q98 128 80 130Q60 128 60 106Q60 84 80 60Z', '#e2fff8', 0, { op: 0.85 }) +
      '</g>' +
      b.ge(82, 98, 7.5, 9.5, dk) + b.ge(103, 96, 5.8, 8, dk) +
      b.ln('M86 114Q94 121 103 112', 2.8, dk) +
      b.dot(72, 110, 5, '#ff9aa8', 0.5) + b.dot(111, 107, 4, '#ff9aa8', 0.5)
    );
  };

  M.glimmer = function () {
    var b = B('glimmer', OL.g, 'Glimmer'), mt = ['#7f7aa6', '#55517a', '#aeaad0'], gl = ['#d8fff4', '#9fe6d6', '#ffffff'],
      gh = ['#f6f2ff', '#c9c0ec', '#ffffff'];
    return b.svg(
      b.sh(80, 149, 36, 6, 0.18) +
      b.glow(80, 88, 72, '#b4fff0', 0.6) +
      b.lm(['M62 36Q80 4 98 36'], mt[0], 3.5) +
      b.p('M112 34Q120 24 116 14Q128 26 124 38Q118 46 112 34Z', ['#c9b8ff', '#9a86e0', '#ece4ff'], { k: 0.4, sw: 3, op: 0.9 }) +
      b.p(rr(72, 26, 16, 10, 3), mt, { k: 0.4 }) +
      b.p('M52 50Q80 20 108 50Z', mt, { k: 0.7 }) +
      b.p('M56 50L104 50Q114 86 104 122L56 122Q46 86 56 50Z', gl, { op: 0.92 }) +
      b.glow(80, 90, 34, '#ffffff', 0.9) +
      b.p('M62 114Q58 76 80 70Q102 74 100 112Q95 118 90 112Q85 118 80 112Q74 118 70 112Q66 118 62 114Z', gh, { k: 0.6, sw: 3 }) +
      b.ge(80, 90, 5.5, 7.5) + b.ge(93, 89, 4.4, 6.2) +
      b.fl(el(88, 102, 3.4, 2.8), '#2c2452', 0) +
      b.dot(72, 99, 3.5, '#ff9aa8', 0.5) +
      b.ln('M60 60Q55 86 60 112', 3, '#fff', { op: 0.8 }) +
      b.ln('M100 54Q108 86 100 118', 3, mt[1]) +
      b.p('M48 122L112 122L116 137Q80 146 44 137Z', mt, { k: 0.7 }) +
      b.dot(56, 130, 1.8, OL.g) + b.dot(104, 130, 1.8, OL.g)
    );
  };

  M.sheetling = function () {
    var b = B('sheetling', OL.g, 'Sheetling'), s = ['#f3f0fc', '#c6bde6', '#ffffff'];
    return b.svg(
      b.sh(80, 149, 34, 5, 0.16) +
      b.glow(80, 88, 68, '#e4dcff', 0.45) +
      '<g transform="rotate(5 80 90)">' +
      b.p('M42 130Q38 60 80 44Q124 50 120 126Q112 138 104 127Q96 139 88 128Q80 139 72 128Q64 139 56 128Q50 138 42 130Z', s) +
      b.ln('M56 70Q52 98 56 122', 1.8, '#c6bde6') + b.ln('M112 86Q114 104 112 118', 1.8, '#c6bde6') +
      b.fl('M50 94L68 92L69 110L52 111Z', '#a9e3dc', 2.2) + b.ln('M54 97.500L65 96.500L65.500 106.500L55.500 107Z', 1.3, '#3a8f88', { dash: '2.5 2.5' }) +
      b.fl('M98 114L110 113L111 124L99 125Z', '#cdbcf5', 2.2) + b.ln('M101 116.500L108 116L108.500 121.500L101.500 122Z', 1.2, '#6a54b0', { dash: '2 2' }) +
      b.ge(86, 76, 7.5, 10) + b.ge(106, 75, 5.8, 8.5) +
      b.dot(76, 90, 5.5, '#ff9aa8', 0.55) + b.dot(113, 88, 4.5, '#ff9aa8', 0.55) +
      b.ln('M93 91q3.500 -3 7 0', 2.2, '#2c2452') +
      b.p(el(90, 106, 7, 5.5, -10), s, { k: 0.4, sw: 3 }) + b.p(el(101, 105, 6.5, 5.5, 10), s, { k: 0.4, sw: 3 }) +
      '</g>'
    );
  };

  M.moanstone = function () {
    var b = B('moanstone', OL.g, 'Moanstone'), st = ['#aeaac4', '#7c7896', '#d6d3e6'], sd = ['#86829e', '#5e5a78', '#a29eba'],
      ms = ['#8fb07a', '#668a58', '#b9d8a2'], ws = ['#8ff0e0', '#4cc4b6', '#d4fff6'];
    return b.svg(
      b.sh(80, 148, 52, 7) +
      b.glow(80, 76, 76, '#8ff0e0', 0.4) +
      b.p('M112 72Q142 62 140 36Q136 22 124 28Q134 40 122 50Q112 56 108 68Z', ws, { k: 0.5, sw: 3, op: 0.85 }) +
      b.p('M46 78Q20 70 20 44Q22 30 34 34Q26 46 38 58Q46 64 50 74Z', ws, { k: 0.5, sw: 3, op: 0.85 }) +
      b.p('M130 118Q144 112 142 100Q150 112 142 124Q134 130 130 118Z', ws, { k: 0.4, sw: 3, op: 0.85 }) +
      b.p('M48 138L46 74Q46 40 80 40Q114 40 114 74L112 138Z', sd, { t: 'translate(-8 2)', k: 0.5 }) +
      b.p('M48 138L46 74Q46 40 80 40Q114 40 114 74L112 138Z', st) +
      b.ln('M102 58l-5 8 5 5 -4 8', 2, '#5e5a78') + b.ln('M58 118l4 6 -3 6', 2, '#5e5a78') +
      b.p('M44 72Q44 38 80 37Q102 37 110 54Q100 50 94 58Q86 50 76 57Q68 52 62 62Q54 60 52 72Q48 76 44 72Z', ms, { k: 0.6, sw: 3 }) +
      b.eye(74, 90, 8.5, { lx: 0.1, ly: -0.2 }) + b.eye(98, 89, 7, { lx: 0.1, ly: -0.2 }) +
      b.ln('M62 82L80 76', 3.5) + b.ln('M91 76L106 81', 3.5) +
      b.ln('M76 114Q81 106 86 110Q91 114 97 108', 3) +
      b.fl('M105 97Q109 104 105 107Q101 104 105 97Z', '#8ff0e0', 1.8) +
      b.p('M32 142Q36 126 46 134Q52 124 60 134Q66 128 72 140L72 143Z', ms, { k: 0.4, sw: 3 }) +
      b.p('M96 143Q100 130 108 136Q116 128 122 142Z', ms, { k: 0.4, sw: 3 })
    );
  };

  M.hushmoth = function () {
    var b = B('hushmoth', OL.g, 'Hushmoth'), w = ['#e9e2fb', '#b9abe6', '#ffffff'], w2 = ['#d9cff6', '#a698da', '#f4efff'],
      bd = ['#f8f5ff', '#cfc6ea', '#ffffff'];
    function spot(x, y, r) {
      return b.glow(x, y, r * 2.2, '#7ff0e0', 1) + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#c4fff4" stroke="#3aa89c" stroke-width="2"/>' + b.dot(x - r * 0.25, y - r * 0.3, r * 0.35, '#fff');
    }
    return b.svg(
      b.sh(82, 149, 34, 5, 0.16) +
      b.glow(82, 82, 76, '#d4c8ff', 0.45) +
      '<g opacity=".93">' +
      b.p('M96 92Q122 96 132 116Q118 134 104 120Q94 108 96 92Z', w2, { k: 0.6 }) +
      b.p('M96 78Q118 32 144 44Q154 64 136 84Q114 96 96 88Z', w2) +
      b.p('M80 92Q46 96 34 120Q50 140 70 124Q82 110 80 92Z', w, { k: 0.6 }) +
      b.p('M82 78Q50 24 18 42Q6 68 32 88Q56 98 82 90Z', w) +
      '</g>' +
      b.ln('M76 80Q50 60 28 50', 1.6, '#b9abe6') + b.ln('M76 86Q54 82 36 84', 1.6, '#b9abe6') + b.ln('M100 80Q120 62 138 52', 1.6, '#a698da') +
      spot(46, 62, 8) + spot(54, 116, 5.5) + spot(126, 62, 6.5) + spot(116, 112, 4.5) +
      b.lm(['M82 56Q74 34 58 28', 'M98 54Q106 34 122 26'], '#cfc6ea', 2.5) +
      b.ln('M76 44l-6 4M70 36l-5 5M64 31l-3 5M104 42l7 3M110 34l6 4M116 29l4 5', 2, OL.g) +
      b.p(el(88, 104, 12, 24), bd, { k: 0.7 }) +
      b.ln('M78 104Q88 109 98 104', 1.8, '#b9abe6') + b.ln('M79 114Q88 119 97 114', 1.8, '#b9abe6') +
      b.p('M68 84Q70 72 80 74Q88 68 96 74Q108 72 108 84Q104 94 94 90Q88 96 82 90Q72 94 68 84Z', bd, { k: 0.5, sw: 3 }) +
      b.p(el(90, 64, 16, 14), bd, { k: 0.7 }) +
      b.ge(88, 65, 5.8, 7.5) + b.ge(100, 64, 4.6, 6.4) +
      b.ln('M91 75q3.500 3 7 0', 2, '#2c2452') +
      b.dot(80, 72, 3.5, '#ff9aa8', 0.5)
    );
  };

  M.grimsy = function () {
    var b = B('grimsy', OL.g, 'Grimsy'), v = ['#b9a8ea', '#8674c6', '#e0d6fb'];
    return b.svg(
      b.sh(80, 149, 38, 5, 0.16) +
      b.glow(84, 84, 74, '#c9b8ff', 0.45) +
      '<g opacity=".88">' +
      b.lm(['M76 126Q34 138 28 106Q26 82 48 82Q62 86 56 100'], v[0], 9) +
      b.p('M72 84Q56 112 68 130Q76 142 84 132Q92 144 100 132Q108 142 114 130Q124 110 114 84Z', v) +
      b.p(el(94, 122, 7.5, 6), v, { k: 0.4, sw: 3 }) + b.p(el(109, 120, 6.5, 5.5), v, { k: 0.4, sw: 3 }) +
      b.p('M106 46L124 22L126 56Z', v, { k: 0.5 }) +
      b.p(el(98, 68, 32, 26), v) +
      b.p('M76 56L70 22L98 44Z', v, { k: 0.5 }) + b.fl('M79 50L76 32L90 44Z', '#8674c6', 0) +
      '</g>' +
      b.eye(88, 63, 9, { fill: '#c8fff0', pupil: '#2c2452', slit: 1, lid: -0.4, lidc: v[0] }) +
      b.eye(112, 62, 7.5, { fill: '#c8fff0', pupil: '#2c2452', slit: 1, lid: -0.4, lidc: v[0] }) +
      b.ln('M76 52L96 58', 3.5) + b.ln('M122 53L106 58', 3.5) +
      b.fl('M78 76Q100 86 124 73Q114 95 97 93Q83 91 78 76Z', '#fff', 2.5) +
      b.ln('M88 81.500v8M96 83v9M104 82.500v9M112 80.500v7', 1.5) +
      b.fl('M99 73l5 0 -2.500 3.500Z', '#ff9aa8', 1.5) +
      b.ln('M70 70l-12 -3M70 76l-12 3M128 68l10 -3M128 73l10 2', 1.6)
    );
  };

  var ART = {};
  ['mossmunch', 'pebblepup', 'thornback', 'snapjaw', 'bramblebuck', 'fizzfox', 'grumblehog',
    'boltbot', 'gearling', 'clank', 'rivet', 'sparkplug', 'mendbot', 'tinkertank',
    'wisp', 'glimmer', 'sheetling', 'moanstone', 'hushmoth', 'grimsy'].forEach(function (id) {
    try { ART[id] = M[id](); } catch (e) { ART[id] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><circle cx="80" cy="90" r="46" fill="#bbb" stroke="#333" stroke-width="3.500"/></svg>'; }
  });
  window.MONSTER_ART = ART;

  /* ------------------------------------------------------------------ *
   *  Dice
   * ------------------------------------------------------------------ */
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

  function dieStyle(d) {
    var k = d && d.kind;
    if (k === 'x') {
      return +d.m === 3
        ? { base: '#4f97ea', edge: '#2c68ba', pip: '#fff', badge: '×3', bg: '#fff', fg: '#1d4f9e' }
        : { base: '#55c474', edge: '#2f9052', pip: '#fff', badge: '×2', bg: '#fff', fg: '#1c7039' };
    }
    if (k === 'b') return { base: '#f8c93e', edge: '#c9921a', pip: '#5a3a0a', badge: '+' + (d.n || 5), bg: '#5a3a0a', fg: '#ffe9a0' };
    if (k === 't') {
      if (d.vs === 'Beast') return { base: '#f39445', edge: '#c4631f', pip: '#fff', mark: 'claw' };
      if (d.vs === 'Robot') return { base: '#ffe544', edge: '#d4ae12', pip: '#4a3b00', mark: 'zap' };
      return { base: '#d6c7fb', edge: '#9f8adc', pip: '#48387f', mark: 'sun' };
    }
    return { base: '#fffdf6', edge: '#cfc7b6', pip: '#2b2233' };
  }

  window.DIE_SVG = function (die) {
    die = die || {};
    var s = dieStyle(die), ol = '#2b2233', face = Math.round(+die.face) || 0, extra = s.badge || s.mark;
    var xs = extra ? [15.5, 27.5, 39.5] : [18, 31, 44], ys = extra ? [28, 38, 48] : [17, 29.5, 42], r = extra ? 4.1 : 5.2;
    var o = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="mm-die-svg">' +
      '<rect x="3" y="3" width="58" height="58" rx="13" fill="' + s.edge + '" stroke="' + ol + '" stroke-width="2.5"/>' +
      '<rect x="5.500" y="5" width="51" height="49.500" rx="10.500" fill="' + s.base + '"/>' +
      '<path d="M13 9.500H' + (extra ? 22 : 42) + '" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".75" fill="none"/>';
    (PIPS[face] || []).forEach(function (i) {
      o += '<circle cx="' + xs[i % 3] + '" cy="' + ys[Math.floor(i / 3)] + '" r="' + r + '" fill="' + s.pip + '"/>';
    });
    if (s.badge) {
      var w = s.badge.length > 2 ? 35 : 28, x = 63 - w;
      o += '<rect x="' + x + '" y="1.5" width="' + w + '" height="20" rx="10" fill="' + s.bg + '" stroke="' + ol + '" stroke-width="2"/>' +
        '<text x="' + (x + w / 2) + '" y="16.500" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-weight="800" font-size="14.500" fill="' + s.fg + '">' + s.badge + '</text>';
    } else if (s.mark) {
      var cx = 49, cy = 14;
      if (s.mark === 'claw') {
        o += '<circle cx="' + cx + '" cy="' + cy + '" r="11.500" fill="#fff" stroke="' + ol + '" stroke-width="2"/>' +
          '<path d="M44 7.500Q42 14 44.500 20.500M49.500 6Q47 14 50 22M55 7.500Q53 14 55.500 20.500" stroke="#c9461a" stroke-width="2.800" stroke-linecap="round" fill="none"/>';
      } else if (s.mark === 'zap') {
        o += '<circle cx="' + cx + '" cy="' + cy + '" r="11.500" fill="#33405a" stroke="' + ol + '" stroke-width="2"/>' +
          '<path d="M51.500 5L43.500 15.500h5L46 23.500l9 -11.500h-5.500Z" fill="#ffe544"/>';
      } else {
        o += '<circle cx="' + cx + '" cy="' + cy + '" r="11.500" fill="#fff" stroke="' + ol + '" stroke-width="2"/>' +
          '<path d="M49 4.500v3M49 20.500v3M39.500 14h3M55.500 14h3M42.300 7.300l2.100 2.100M53.600 18.600l2.100 2.100M42.300 20.700l2.100 -2.100M53.600 9.400l2.100 -2.100" stroke="#f08c1a" stroke-width="2" stroke-linecap="round" fill="none"/>' +
          '<circle cx="49" cy="14" r="4" fill="#ffc02e" stroke="#f08c1a" stroke-width="1.200"/>';
      }
    }
    return o + '</svg>';
  };

  /* ------------------------------------------------------------------ *
   *  Animations (Web Animations API on translate/rotate/scale/opacity,
   *  so any CSS transform the page puts on the element is left alone)
   * ------------------------------------------------------------------ */
  var CSS = '.mm-sprite{display:block;width:100%;height:100%;overflow:visible}' +
    '.mm-tray{flex-wrap:wrap}' +
    '.mm-die{display:inline-block;width:52px;height:52px;margin:2px;vertical-align:middle;line-height:0;flex:none}' +
    '.mm-die svg{display:block;width:100%;height:100%}' +
    '.mm-fx{position:fixed;left:0;top:0;pointer-events:none;z-index:9999;line-height:0}' +
    '.mm-fx svg{display:block;width:100%;height:100%;overflow:visible}' +
    '@media (prefers-reduced-motion: reduce){.mm-fx{display:none!important}}';
  try {
    var styleEl = document.createElement('style');
    styleEl.setAttribute('data-mm-art', '');
    styleEl.textContent = CSS;
    (document.head || document.documentElement).appendChild(styleEl);
  } catch (e) { /* no document: art only */ }

  function reduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  // run a WAAPI animation; always resolves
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

  // sign of the horizontal flip applied by ancestors (page mirrors the enemy with scaleX(-1))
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
  function px(x, y) { return f(x) + 'px ' + f(y) + 'px'; }

  function fx(x, y, size, html, frames, dur) {
    if (reduced()) return Promise.resolve();
    var d;
    try {
      d = document.createElement('div');
      d.className = 'mm-fx';
      d.style.width = size + 'px'; d.style.height = size + 'px';
      d.style.left = f(x - size / 2) + 'px'; d.style.top = f(y - size / 2) + 'px';
      d.innerHTML = html;
      document.body.appendChild(d);
    } catch (e) { return Promise.resolve(); }
    return run(d, frames, { duration: dur, easing: 'ease-out', fill: 'both' }).then(function () {
      if (d.parentNode) d.parentNode.removeChild(d);
    });
  }

  var BURST = '<svg viewBox="-50 -50 100 100"><path d="M0 -46L11 -17L40 -29L22 -4L46 12L16 15L20 44L0 23L-20 44L-16 15L-46 12L-22 -4L-40 -29L-11 -17Z" fill="#ffe14a" stroke="#f0862a" stroke-width="5" stroke-linejoin="round"/><path d="M0 -22L6 -8L20 -8L9 2L13 17L0 8L-13 17L-9 2L-20 -8L-6 -8Z" fill="#fff"/></svg>';
  var PUFF = '<svg viewBox="-50 -50 100 100"><g fill="none" stroke="#b9b2a6" stroke-width="6" stroke-linecap="round"><path d="M-30 -8q8 -10 18 0"/><path d="M8 4q9 -10 20 0"/><path d="M-12 22q8 -9 18 0"/></g></svg>';

  function strike(a, t, o) {
    if (!a || !t || reduced() || typeof a.animate !== 'function') return Promise.resolve();
    var ca, ct;
    try { ca = centre(a); ct = centre(t); } catch (e) { return Promise.resolve(); }
    var dx = ct.x - ca.x, dy = ct.y - ca.y, dist = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / dist, uy = dy / dist;
    if (dist < 2) { ux = 1; uy = 0; }
    var L = Math.min(dist * o.reach, o.max), fa = flipOf(a), ft = flipOf(t), dir = (ux >= 0 ? 1 : -1);
    var hit = o.dur * o.hitAt;
    var pa = run(a, [
      { translate: '0px 0px', rotate: '0deg', scale: '1 1', easing: 'ease-out' },
      { translate: px(-ux * o.back * fa, -uy * o.back), rotate: f(-dir * fa * o.tilt * 0.6) + 'deg', scale: '0.94 1.05', offset: 0.26, easing: 'cubic-bezier(.5,0,.9,.4)' },
      { translate: px(ux * L * fa, uy * L), rotate: f(dir * fa * o.tilt) + 'deg', scale: '1.08 0.95', offset: o.hitAt, easing: 'ease-out' },
      { translate: px(ux * L * 0.9 * fa, uy * L * 0.9), rotate: f(dir * fa * o.tilt * 0.5) + 'deg', scale: '1 1', offset: o.hitAt + 0.12, easing: 'ease-in-out' },
      { translate: '0px 0px', rotate: '0deg', scale: '1 1' }
    ], { duration: o.dur });
    var k = o.knock, frames = o.flash ? [
      { translate: '0px 0px', rotate: '0deg', opacity: 1, easing: 'ease-out' },
      { translate: px(ux * k * ft, uy * k - 4), rotate: f(dir * ft * 9) + 'deg', opacity: 0.25, offset: 0.18 },
      { translate: px(ux * k * 0.8 * ft, uy * k * 0.8), rotate: f(dir * ft * 6) + 'deg', opacity: 1, offset: 0.34 },
      { translate: px(ux * k * 0.5 * ft, uy * k * 0.5), rotate: f(dir * ft * 3) + 'deg', opacity: 0.35, offset: 0.5 },
      { translate: px(-ux * k * 0.15 * ft, 0), rotate: f(-dir * ft * 2) + 'deg', opacity: 1, offset: 0.72 },
      { translate: '0px 0px', rotate: '0deg', opacity: 1 }
    ] : [
      { translate: '0px 0px', rotate: '0deg', easing: 'ease-out' },
      { translate: px(ux * k * ft, uy * k), rotate: f(dir * ft * 2.5) + 'deg', offset: 0.35 },
      { translate: '0px 0px', rotate: '0deg' }
    ];
    var pt = run(t, frames, { duration: o.recoil, delay: hit });
    var size = Math.max(56, Math.min(ct.w, ct.h) * o.fxSize);
    var pf = wait(hit).then(function () {
      return fx(ct.x - ux * ct.w * 0.18, ct.y - uy * ct.h * 0.18, size, o.flash ? BURST : PUFF, o.flash ? [
        { transform: 'scale(.25) rotate(-20deg)', opacity: 1 },
        { transform: 'scale(1.05) rotate(6deg)', opacity: 1, offset: 0.45 },
        { transform: 'scale(1.3) rotate(14deg)', opacity: 0 }
      ] : [
        { transform: 'scale(.6)', opacity: 0.9 },
        { transform: 'scale(1) translateY(-8px)', opacity: 0 }
      ], o.flash ? 340 : 300);
    });
    return Promise.all([pa, pt, pf]).then(function () { });
  }

  function clearState(el) {
    if (!el) return;
    try {
      if (el.getAnimations) el.getAnimations().forEach(function (a) { try { a.cancel(); } catch (e) { } });
      ['translate', 'rotate', 'scale', 'opacity'].forEach(function (p) { el.style.removeProperty(p); });
      el.classList.remove('mm-fainted');
    } catch (e) { /* ignore */ }
  }

  var Anim = {
    attack: function (a, t) {
      try { return strike(a, t, { reach: 0.62, max: 170, back: 14, tilt: 9, dur: 540, hitAt: 0.5, knock: 20, recoil: 420, flash: true, fxSize: 0.75 }); }
      catch (e) { return Promise.resolve(); }
    },
    graze: function (a, t) {
      try { return strike(a, t, { reach: 0.26, max: 60, back: 6, tilt: 4, dur: 560, hitAt: 0.52, knock: 5, recoil: 260, flash: false, fxSize: 0.45 }); }
      catch (e) { return Promise.resolve(); }
    },
    heal: function (el) {
      try {
        if (!el || reduced() || typeof el.animate !== 'function') return Promise.resolve();
        var c = centre(el), size = Math.max(70, Math.max(c.w, c.h) * 1.15), jobs = [];
        jobs.push(run(el, [
          { scale: '1 1', translate: '0px 0px', easing: 'ease-out' },
          { scale: '1.07 1.07', translate: '0px -6px', offset: 0.4, easing: 'ease-in-out' },
          { scale: '0.98 0.98', translate: '0px 0px', offset: 0.75 },
          { scale: '1 1', translate: '0px 0px' }
        ], { duration: 800 }));
        jobs.push(fx(c.x, c.y, size,
          '<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle,rgba(170,255,200,0) 38%,rgba(110,235,150,.75) 58%,rgba(110,235,150,0) 72%)"></div>',
          [{ transform: 'scale(.35)', opacity: 0 }, { transform: 'scale(.8)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.2)', opacity: 0 }], 800));
        var plus = '<svg viewBox="-10 -10 20 20"><path d="M-3 -9h6v6h6v6h-6v6h-6v-6h-6v-6h6Z" fill="#5fe08a" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
        var star = '<svg viewBox="-10 -10 20 20"><path d="M0 -9L2.500 -2.500L9 0L2.500 2.500L0 9L-2.500 2.500L-9 0L-2.500 -2.500Z" fill="#eafff0" stroke="#5fe08a" stroke-width="1.500" stroke-linejoin="round"/></svg>';
        for (var i = 0; i < 9; i++) {
          (function (i) {
            var ox = (((i * 37) % 100) / 100 - 0.5) * c.w * 0.9, oy = (((i * 61) % 100) / 100 - 0.3) * c.h * 0.6;
            var s = 14 + (i % 3) * 6, rise = 34 + (i % 4) * 10;
            jobs.push(wait(i * 55).then(function () {
              return fx(c.x + ox, c.y + oy, s, i % 2 ? star : plus, [
                { transform: 'translateY(8px) scale(.3)', opacity: 0 },
                { transform: 'translateY(-' + f(rise * 0.4) + 'px) scale(1)', opacity: 1, offset: 0.35 },
                { transform: 'translateY(-' + rise + 'px) scale(.7)', opacity: 0 }
              ], 620);
            }));
          })(i);
        }
        return Promise.all(jobs).then(function () { });
      } catch (e) { return Promise.resolve(); }
    },
    roll: function (tray, dice) {
      return new Promise(function (res) {
        var timers = [], settled = false;
        function finish() {
          if (settled) return; settled = true;
          timers.forEach(clearInterval);
          try { els.forEach(function (e, i) { e.innerHTML = window.DIE_SVG(dice[i]); }); } catch (e) { }
          res();
        }
        var els = [];
        try {
          if (!tray) return res();
          dice = Array.isArray(dice) ? dice : [];
          tray.classList.add('mm-tray');
          tray.innerHTML = '';
          els = dice.map(function (d) {
            var s = document.createElement('span');
            s.className = 'mm-die';
            s.innerHTML = window.DIE_SVG(d);
            tray.appendChild(s);
            return s;
          });
          if (!els.length || reduced() || typeof els[0].animate !== 'function') return finish();
          var jobs = els.map(function (e, i) {
            var d = dice[i], dur = 520 + Math.min(i, 6) * 30, sgn = i % 2 ? -1 : 1, last = 0;
            timers.push(setInterval(function () {
              var fc; do { fc = 1 + Math.floor(Math.random() * 6); } while (fc === last);
              last = fc;
              var c = {}; for (var k in d) c[k] = d[k]; c.face = fc;
              try { e.innerHTML = window.DIE_SVG(c); } catch (err) { }
            }, 75));
            var ti = timers.length - 1;
            return run(e, [
              { translate: f(-sgn * 26) + 'px -34px', rotate: f(-sgn * 200) + 'deg', scale: '0.7 0.7', opacity: 0, easing: 'cubic-bezier(.3,0,.7,1)' },
              { translate: f(-sgn * 10) + 'px 0px', rotate: f(-sgn * 80) + 'deg', scale: '1 1', opacity: 1, offset: 0.38, easing: 'ease-out' },
              { translate: f(-sgn * 3) + 'px -15px', rotate: f(-sgn * 24) + 'deg', scale: '1 1', opacity: 1, offset: 0.6, easing: 'ease-in' },
              { translate: '0px 0px', rotate: f(sgn * 5) + 'deg', scale: '1.06 0.94', opacity: 1, offset: 0.82, easing: 'ease-out' },
              { translate: '0px 0px', rotate: '0deg', scale: '1 1', opacity: 1 }
            ], { duration: dur }).then(function () {
              clearInterval(timers[ti]);
              try { e.innerHTML = window.DIE_SVG(d); } catch (err) { }
              return run(e, [{ scale: '1 1' }, { scale: '1.14 1.14', offset: 0.45 }, { scale: '1 1' }], { duration: 150 });
            });
          });
          setTimeout(finish, 1400);
          Promise.all(jobs).then(finish, finish);
        } catch (e) { finish(); }
      });
    },
    faint: function (el) {
      try {
        if (!el) return Promise.resolve();
        var fl = 1, h = 0; // local rotation already mirrors with the wrapper: always falls backwards
        try { h = el.getBoundingClientRect().height; } catch (e) { }
        var drop = f(Math.max(10, h * 0.2)), rot = f(-78 * fl) + 'deg';
        function land() {
          try {
            el.style.translate = '0px ' + drop + 'px'; el.style.rotate = rot; el.style.opacity = '0.22';
            el.classList.add('mm-fainted');
          } catch (e) { }
        }
        if (reduced() || typeof el.animate !== 'function') { land(); return Promise.resolve(); }
        return run(el, [
          { translate: '0px 0px', rotate: '0deg', opacity: 1, easing: 'ease-out' },
          { translate: '0px -10px', rotate: f(10 * fl) + 'deg', opacity: 1, offset: 0.2, easing: 'ease-in' },
          { translate: '0px ' + drop + 'px', rotate: f(-84 * fl) + 'deg', opacity: 0.9, offset: 0.62, easing: 'ease-out' },
          { translate: '0px ' + f(drop - 5) + 'px', rotate: f(-74 * fl) + 'deg', opacity: 0.7, offset: 0.76, easing: 'ease-in' },
          { translate: '0px ' + drop + 'px', rotate: rot, opacity: 0.22 }
        ], { duration: 760 }).then(land, land);
      } catch (e) { return Promise.resolve(); }
    },
    reset: function (el) { clearState(el); }
  };
  window.Anim = Anim;
})();
