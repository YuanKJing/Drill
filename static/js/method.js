/* Method section: one task on a real robot, told in five acts.

   Every act has one clip, and the clip is the only clock: draw(t) sets the whole picture from the clip's current time,
   so pausing, jumping between acts and replaying need no extra state. Times in the scripts below are seconds of the
   original recording; at() turns them into clip time through the same pieces the clip was cut from.

   Acts 1 to 4 follow one practice session of the ring tower, act 5 is a run of the frozen program for the same task.
   Stage times, jaw gaps, grasp heights and the agent's note are the ones the robot logged. */
(function () {
  'use strict';
  var root = document.getElementById('method-acts');
  if (!root) return;

  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (s, e) { return (e || root).querySelector(s); };
  var $$ = function (s, e) { return Array.prototype.slice.call((e || root).querySelectorAll(s)); };
  function svg(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag), k;
    for (k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function div(cls, html, parent, tag) {
    var e = document.createElement(tag || 'div');
    e.className = cls; if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var part = function (t, a, b) { return b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a), 0, 1); };
  var ease = function (p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
  // write to the page only when something changed
  function text(e, v) { if (e._t !== v) { e._t = v; e.textContent = v; } }
  function flag(e, cls, on) { var k = '_' + cls; on = !!on; if (e[k] !== on) { e[k] = on; e.classList.toggle(cls, on); } }
  function data(e, name, v) { var k = '_d' + name; if (e[k] !== v) { e[k] = v; e.setAttribute('data-' + name, v); } }

  /* ── the program the agent wrote (spec.json of the session, without the argument lists) ── */
  var STAGES = ['approach', 'grasp', 'clear', 'carry', 'place'];
  var K = function (s) { return '<span class="k">"' + s + '"</span>'; }, V = function (s) { return '<span class="s">"' + s + '"</span>'; };
  function rowsOf(m) {
    return [
      [0, '{' + K('name') + ': ' + V('approach' + m) + ', ' + K('rest') + ': <span class="n">true</span>},'],
      [1, '{' + K('name') + ': ' + V('grasp' + m) + ', ' + K('check') + ': ' + V('held') + ','],
      [1, '&nbsp;&nbsp;' + K('search') + ': [' + V('grasp' + m) + ', ' + V('dx') + ', ' + V('dy') + ']},'],
      [2, '{' + K('name') + ': ' + V('clear' + m) + ', ' + K('check') + ': ' + V('held') + '},'],
      [3, '{' + K('name') + ': ' + V('carry' + m) + ', ' + K('check') + ': ' + V('held') + '},'],
      [4, '{' + K('name') + ': ' + V('place' + m) + ','],
      [4, '&nbsp;&nbsp;' + K('release_check') + ': ' + V('seated') + '}' + (m < 2 ? ',' : '')]
    ].map(function (r) { return { stage: m * 5 + r[0], html: r[1], gap: r[0] === 0 && m > 0 }; });
  }
  var PROGRAM = [].concat(rowsOf(0), rowsOf(1), rowsOf(2));

  /* A listing that follows the running stage. from/to pick the moves it shows. */
  function Listing(host, rows) {
    var view = div('code__view', null, host), body = div('code__body', null, view);
    var els = rows.map(function (r) { var e = div('code__row' + (r.gap ? ' is-gap' : ''), '<span>' + r.html + '</span><i></i>', body); e._stage = r.stage; return e; });
    return {
      draw: function (st, now, typed) {
        var first = null, n = typed == null ? els.length : Math.floor(typed), i, e;
        for (i = 0; i < els.length; i++) {
          e = els[i];
          var lastOf = i === els.length - 1 || els[i + 1]._stage !== e._stage, s = st[e._stage] || 'todo', on = now === e._stage;
          flag(e, 'is-off', i >= n);
          data(e, 'st', on && s !== 'fail' ? 'now' : s === 'fail' ? 'fail' : '');
          data(e, 'mark', lastOf && (s === 'done' || s === 'drill' || s === 'retry') ? 'ok' : lastOf && s === 'fail' ? 'bad' : '');
          if (typed != null ? i === Math.min(n, els.length) - 1 : e._stage === now && first == null) first = e;
        }
        if (first) {
          var vh = view.clientHeight, h = body.scrollHeight, y = clamp(first.offsetTop - vh * (typed != null ? .78 : .34), 0, Math.max(0, h - vh));
          if (this._y !== y) { this._y = y; body.style.transform = 'translateY(' + -y + 'px)'; }
        }
      }
    };
  }

  /* ── the scripts ── */
  var CLIP = {
    check: [[13, 110.5, 8], [110.5, 117, 2], [117, 118.2, 1]],
    drill: [[118.2, 213, 10], [213, 217.8, 2], [217.8, 234.9, 10], [234.9, 291, 8]],
    retry: [[290.4, 340, 4], [340, 368, 8]],
    alone: [[0, 149, 9]]
  };
  function at(name) {
    var segs = CLIP[name];
    return function (s) {
      var t = 0, i, g;
      for (i = 0; i < segs.length; i++) { g = segs[i]; if (s <= g[1] || i === segs.length - 1) return t + (s - g[0]) / g[2]; t += (g[1] - g[0]) / g[2]; }
    };
  }
  function speeds(name) { var t = 0; return CLIP[name].map(function (g) { var r = [t, g[2] + '×']; t += (g[1] - g[0]) / g[2]; return r; }); }
  // consecutive stages: a list of end times gives [stage, start, end]
  function chain(first, start, ends) { return ends.map(function (e, i) { return { stage: first + i, a: i ? ends[i - 1] : start, b: e }; }); }
  function clock(f, list) { return list.map(function (r) { return Object.assign({}, r, { a: f(r.a), b: f(r.b), loops: r.loops && r.loops.map(function (l) { return [f(l[0]), f(l[1])]; }) }); }); }

  var c = at('check'), d = at('drill'), y = at('retry'), l = at('alone');
  var RING = ['#2f8fe6', '#58ad3c', '#2f8fe6'];

  var ACTS = [
    {
      key: 'learn', dur: 14, tone: 'learn', per: 5, speed: [[0, '3×']], place: 'Demos', build: [3.7, 11.2],
      init: {}, runs: [],
      agent: [[0, 'reading the demos', 'busy'], [3.4, 'writing the program', 'busy'], [11.4, 'waiting', 'idle']],
      prog: [[0, 'empty', ''], [3.7, 'being written', 'drill'], [11.4, 'ready', 'ok']],
      coins: [3.4],
      pills: [['a', 1, .3, 1.5, 'grasp at 57.7 mm'], ['a', 1, 1.5, 2.7, 'jaw at 33.8 mm'], ['a', 1, 2.7, 3.9, 'release at 87.9 mm'],
        ['h', 1, 3.6, 5, 'move 1', 'drill'], ['h', 1, 6.1, 7.5, 'move 2', 'drill'], ['h', 1, 8.6, 10, 'move 3', 'drill']],
      tags: [], rings: []
    },
    {
      key: 'check', dur: 16.6, tone: 'ok', per: 5, speed: speeds('check'), place: 'Real robot',
      init: {},
      runs: clock(c, [].concat(chain(0, 13.4, [32.4, 42.1, 46.1, 55.4, 67.1]), [{ stage: 5, a: 67.1, b: 74.3 }, { stage: 6, a: 74.3, b: 98.6, hit: 84.5, loops: [[84.5, 91.8]] }],
        chain(7, 98.6, [102.5, 111.8]), [{ stage: 9, a: 111.8, b: 114.25, bad: 1, stop: .55 }])).map(function (r) { if (r.hit) r.hit = c(84.5); return r; }),
      agent: [[0, 'waiting', 'idle']],
      prog: [[0, 'running', 'ok'], [c(114.25), 'stopped', 'fail']],
      coins: [],
      pills: [['p', -1, c(41), c(50), 'held at 26.5 mm', 'ok'], ['p', -1, c(61), c(70), 'seated', 'ok'], ['p', -1, c(82.5), c(91.5), 'missed', 'retry'],
        ['p', -1, c(97.5), c(106.5), 'held at 34.7 mm', 'ok'], ['p', -1, c(114.25), c(116.6), 'lost', 'fail']],
      tags: [[c(114.4), 99, 'fail', 'Slipped']],
      rings: [[c(115.7), 99, 'fail', 36.3, 74.8, 15]]
    },
    {
      key: 'drill', dur: 20.5, tone: 'drill', per: 5, speed: [[0, '10×'], [d(213), '2×'], [d(217.8), '10×'], [d(234.9), '8×']], place: 'Real robot',
      init: { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'done', 5: 'done', 6: 'done', 7: 'done', 8: 'done', 9: 'fail' }, clear: [d(188), 5, 9],
      jump: [d(173), d(200), 9, 1, .55],
      runs: clock(d, chain(5, 234.9, [253.6, 263.6, 267.5, 276.7, 290.4]).map(function (r) { r.as = 'drill'; return r; })),
      agent: [[0, 'reading the failure', 'busy'], [2.3, 'fixing move 2', 'busy'], [5.6, 'waiting', 'idle']],
      prog: [[0, 'stopped', 'fail'], [4.9, 'edited', 'drill'], [d(234.9), 'running', 'drill']],
      coins: [.9, 2.3],
      pills: [['h', -1, .1, 1.3, 'place1 failed', 'fail'], ['h', 1, 4.4, 5.7, '2 edits', 'drill'],
        ['p', -1, d(262.5), d(271), 'held at 35.9 mm', 'ok'], ['p', -1, d(285), 99, 'seated', 'ok']],
      tags: [[d(173), d(212), 'drill', 'Back to move 2'], [d(213), d(219), 'ink', 'A person puts the ring back'], [d(234.9), d(284.5), 'drill', 'Only move 2 runs'], [d(285), 99, 'ok', 'Seated']],
      rings: [[0, d(213.4), 'fail', 36.3, 74.8, 15], [d(217), d(236), 'drill', 48.6, 59, 15]]
    },
    {
      key: 'retry', dur: 15.8, tone: 'retry', per: 5, speed: speeds('retry'), place: 'Real robot',
      init: { 0: 'done', 1: 'done', 2: 'done', 3: 'done', 4: 'done', 5: 'done', 6: 'done', 7: 'done', 8: 'done', 9: 'done' },
      runs: clock(y, [{ stage: 10, a: 290.4, b: 295.3 }, { stage: 11, a: 295.3, b: 339.9, hit: 302.6, as: 'retry', loops: [[302.6, 309.1], [312.8, 319.2], [325.7, 332.8]] }].concat(chain(12, 339.9, [343.9, 352, 365.4])))
        .map(function (r) { if (r.hit) r.hit = y(302.6); return r; }),
      agent: [[0, 'not called', 'sleep']],
      prog: [[0, 'running', 'ok'], [y(302.6), 'retrying', 'retry'], [y(339.9), 'running', 'ok'], [y(365.4), 'done', 'ok']],
      coins: [],
      pills: [['p', -1, y(302.4), y(308), 'missed', 'retry'], ['p', -1, y(312.6), y(318.2), 'missed', 'retry'], ['p', -1, y(324.6), y(330.2), 'lost', 'retry'],
        ['p', -1, y(337.6), y(345), 'held at 26.9 mm', 'ok'], ['p', -1, y(360.5), y(368), 'seated', 'ok']],
      tags: [[y(302.6), y(337), 'retry', 'Retry in place'], [y(337.6), y(350), 'ok', 'Held'], [y(363.5), 99, 'ok', 'Tower built']],
      rings: [[y(296.5), y(336.5), 'retry', 53.6, 82.2, 16]]
    },
    {
      key: 'alone', dur: 16.5, tone: 'ok', per: 4, speed: speeds('alone'), place: 'Real robot',
      init: {},
      runs: clock(l, chain(0, 0, [12.1, 21, 35.6, 48.2, 54.9, 64.8, 80.1, 93.5, 98.9, 107.6, 122.3, 134.8])),
      agent: [[0, 'not in the loop', 'gone']],
      prog: [[0, 'frozen', 'frozen']],
      coins: [],
      pills: [['p', -1, l(19), l(29), 'held at 27.3 mm', 'ok'], ['p', -1, l(46), l(56), 'placed', 'ok'], ['p', -1, l(63), l(73), 'held at 35.8 mm', 'ok'],
        ['p', -1, l(91.5), l(101.5), 'placed', 'ok'], ['p', -1, l(105.6), l(115.6), 'held at 26.9 mm', 'ok'], ['p', -1, l(133), l(143), 'placed', 'ok']],
      tags: [[l(134.8), 99, 'ok', 'Tower built']], rings: []
    }
  ];

  /* ── panels on the right ── */
  var panels = {};
  $$('.panel').forEach(function (e) { panels[e.getAttribute('data-act')] = e; });
  var list = {
    learn: Listing($('.code', panels.learn), PROGRAM),
    check: Listing($('.code', panels.check), PROGRAM),
    drill: Listing($('.code', panels.drill), rowsOf(1).map(function (r) { r.gap = false; return r; })),
    retry: Listing($('.code', panels.retry), rowsOf(2).slice(1, 3))
  };

  // act 1: the path of the gripper in the three demos, seen from the side (mm), drawn as the demos play
  // [demo, start, end in clip time, x0, z0, x1, z1, ...]
  var PATHS = [[0,1.63,2.99,[-132,66,-133,66,-134,67,-136,72,-139,96,-143,142,-146,184,-121,192,-84,175,-64,155,-64,141,-62,136,-61,135,-60,133,-60,132,-62,132,-63,132,-64,127,-65,114,-67,92,-69,82]],[0,6.17,7.3,[-72,60,-71,61,-71,61,-71,61,-72,68,-74,90,-85,137,-113,167,-149,176,-179,170,-195,156,-199,147,-200,141,-201,137,-200,136,-199,134,-198,129,-198,125,-198,112,-199,93,-200,85]],[1,1.63,2.98,[-67,68,-68,68,-71,75,-78,108,-107,146,-137,160,-142,151,-139,138,-138,138,-135,138,-132,137,-134,137,-138,138,-136,136,-132,135,-131,134,-132,134,-133,133,-134,127,-134,108,-135,88]],[1,6.29,7.44,[-136,56,-135,56,-134,56,-133,57,-134,70,-137,97,-144,123,-165,140,-184,143,-196,138,-203,134,-205,134,-205,133,-205,134,-206,134,-205,129,-205,125,-205,123,-206,107,-206,92,-206,89]],[2,2.37,3.79,[-207,69,-207,69,-205,68,-205,68,-203,76,-204,101,-204,159,-189,207,-142,223,-102,206,-76,180,-70,162,-65,149,-68,145,-73,141,-72,135,-72,132,-73,130,-73,123,-74,98,-75,80]],[2,4.69,5.76,[-200,56,-201,56,-201,57,-203,62,-204,83,-203,118,-198,155,-182,184,-160,192,-144,182,-128,164,-122,151,-126,141,-130,138,-132,135,-132,131,-132,129,-132,127,-132,111,-133,90,-134,83]],[2,6.74,7.83,[-72,57,-74,57,-76,57,-76,62,-78,91,-89,140,-115,176,-138,180,-147,163,-145,147,-140,138,-140,136,-141,135,-141,134,-140,133,-141,131,-142,129,-143,122,-144,103,-145,84,-147,78]]];
  var paths = (function () {
    var s = svg('svg', { viewBox: '0 0 282 122', 'aria-hidden': 'true' }, $('.graph', panels.learn)), X = function (v) { return 141 + (v + 137) * 1.32; }, Y = function (v) { return 108 - (v - 45) * .57; };
    svg('rect', { x: X(-226), y: 107, width: X(-48) - X(-226), height: 9, rx: 3, fill: '#e2c79b' }, s);
    [-204, -136, -69].forEach(function (v) { svg('rect', { x: X(v) - 3.5, y: 62, width: 7, height: 46, rx: 2, fill: '#cfa873' }, s); });
    var out = PATHS.map(function (q) {
      var pts = '', i, n = q[3].length, g = svg('g', { 'class': 'path path--' + q[0] }, s);
      for (i = 0; i < n; i += 2) pts += (i ? 'L' : 'M') + X(q[3][i]).toFixed(1) + ' ' + Y(q[3][i + 1]).toFixed(1);
      return { a: q[1], b: q[2], line: svg('path', { d: pts, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, g),
        from: svg('circle', { r: 4.2, cx: X(q[3][0]), cy: Y(q[3][1]), 'class': 'from' }, g), to: svg('circle', { r: 4.2, cx: X(q[3][n - 2]), cy: Y(q[3][n - 1]), 'class': 'to' }, g) };
    });
    return function (t) { out.forEach(function (o) { var p = part(t, o.a, o.b); o.line.setAttribute('stroke-dashoffset', (1 - p).toFixed(3)); flag(o.line, 'is-in', p > 0); flag(o.from, 'is-in', p > 0); flag(o.to, 'is-in', p >= 1); }); };
  })();
  // act 2: the opening of the jaw through the run [second of the recording, mm]
  var GAP = [[13.0,32.7],[13.4,32.7],[15.6,54.3],[35.4,54.3],[38.0,27.0],[62.7,25.6],[64.9,32.7],[67.1,32.7],[69.7,63.4],[77.7,63.4],[80.3,32.6],[82.9,32.6],[83.3,2.6],[84.5,2.6],[87.1,62.9],[91.8,62.9],[93.83,35.4],[95.03,35.4],[96.23,34.7],[97.44,34.7],[98.64,35.5],[99.84,34.6],[101.04,34.6],[102.24,34.6],[103.44,34.6],[104.64,34.6],[105.84,35.4],[107.04,34.6],[108.25,34.5],[109.45,34.5],[110.65,34.5],[111.85,35.5],[113.05,34.4],[114.05,34.5],[114.15,34.5],[114.25,12.8],[114.35,3.3],[114.45,2.3],[114.55,2.2],[114.65,2.2],[114.75,2.2],[114.85,2.2],[114.95,2.2],[115.05,2.2],[115.15,2.2]];
  var gapes = (function () {
    var s = svg('svg', { viewBox: '0 0 282 122', 'aria-hidden': 'true' }, $('.graph', panels.check)), W = 246, X = function (v) { return 14 + v / 16.6 * W; }, Y = function (v) { return 106 - v * 1.36; };
    svg('path', { 'class': 'axis', d: 'M8 106.5H274' }, s);
    var P = GAP.map(function (q) { return [c(q[0]), q[1]]; }), line = svg('path', { 'class': 'gap' }, s), dot = svg('circle', { r: 5, 'class': 'gap__dot' }, s);
    var A = svg('text', { 'class': 'gap__a', x: 173, y: Y(41) }, s), B = svg('text', { 'class': 'gap__b', x: 231, y: 92 }, s);
    A.textContent = '35.4 mm'; B.textContent = '2.2 mm';
    return function (t) {
      var i = 0, dd = 'M' + X(P[0][0]).toFixed(1) + ' ' + Y(P[0][1]).toFixed(1), v = P[0][1], q;
      for (i = 1; i < P.length && P[i][0] <= t; i++) { dd += 'L' + X(P[i][0]).toFixed(1) + ' ' + Y(P[i][1]).toFixed(1); v = P[i][1]; }
      if (i < P.length) { q = part(t, P[i - 1][0], P[i][0]); v = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * q; }
      dd += 'L' + X(t).toFixed(1) + ' ' + Y(v).toFixed(1);
      line.setAttribute('d', dd); dot.setAttribute('cx', X(t).toFixed(1)); dot.setAttribute('cy', Y(v).toFixed(1));
      flag(dot, 'is-bad', t >= c(114.25)); flag(A, 'is-in', t > c(104)); flag(B, 'is-in', t > c(114.4));
    };
  })();
  // act 3: the agent's note, then its two edits
  var NOTE = [[1.2, 'is-in'], [2.6, 'is-in'], [3.4, 'is-in'], [4.2, 'is-in']], noteRows = $$('[data-note]', panels.drill), edits = $$('.edit', panels.drill);
  // act 4: the jaw closes, lower each time
  var LEVEL = [97, 117, 137, 157], TRY = [62.9, 59.9, 56.9, 53.9];
  var JAW = [[290.4, 64, 34], [295.8, 64, 34], [298.8, LEVEL[0], 34], [302.6, LEVEL[0], 7], [306.5, LEVEL[0], 34], [309.1, LEVEL[1], 34], [312.8, LEVEL[1], 7], [316.6, LEVEL[1], 34],
    [319.2, LEVEL[2], 34], [322.9, LEVEL[2], 25], [324.4, LEVEL[2] - 14, 25], [324.8, LEVEL[2] - 18, 7], [325.7, LEVEL[2] - 30, 7], [329.8, LEVEL[2] - 30, 34], [332.8, LEVEL[3], 34], [336.9, LEVEL[3], 25],
    [340, 100, 25], [344, 64, 25]].map(function (k) { return [y(k[0]), k[1], k[2]]; });
  var DONE = [302.6, 312.8, 324.8, 336.9].map(y), GRIP = y(336.9);
  var jaw = (function () {
    var host = $('.jaw', panels.retry), s = svg('svg', { viewBox: '0 0 282 192', 'aria-hidden': 'true' }, host);
    svg('rect', { x: 18, y: 176, width: 156, height: 13, rx: 3, fill: '#e2c79b' }, s);
    var marks = LEVEL.map(function (v, i) {
      var g = svg('g', { 'class': 'jaw__mark' }, s);
      svg('path', { d: 'M22 ' + v + 'H186', 'stroke-dasharray': '3 4' }, g);
      svg('text', { x: 194, y: v + 5 }, g).textContent = TRY[i].toFixed(1) + ' mm';
      var ic = svg('g', { transform: 'translate(264 ' + v + ')' }, g);
      svg('circle', { r: 7.5 }, ic); svg('path', { d: i < 3 ? 'M-2.8 -2.8L2.8 2.8M2.8 -2.8L-2.8 2.8' : 'M-3.4 .2L-1 2.6L3.6 -2.4' }, ic);
      return g;
    });
    var ring = svg('g', {}, s);
    svg('rect', { x: 71, y: 147, width: 50, height: 29, rx: 9, fill: '#2f8fe6' }, ring);
    svg('rect', { x: 71, y: 147, width: 50, height: 9, rx: 4.5, fill: '#fff', opacity: .22 }, ring);
    svg('rect', { x: 91, y: 74, width: 10, height: 102, rx: 3, fill: '#c89d61' }, s);
    var front = svg('g', {}, s);   // the ring's front half hides the peg
    svg('rect', { x: 71, y: 153, width: 50, height: 23, rx: 8, fill: '#2f8fe6' }, front);
    var body = svg('g', {}, s); svg('rect', { x: 52, y: -62, width: 88, height: 15, rx: 4, fill: '#23273c' }, body);
    function finger(side) {
      var g = svg('g', {}, s);
      svg('path', { d: side < 0 ? 'M-15 -49H1L-1 -20L0 6Q-1 11 -5 9L-13 -18Z' : 'M15 -49H-1L1 -20L0 6Q1 11 5 9L13 -18Z', fill: '#23273c' }, g);
      svg('path', { d: side < 0 ? 'M-1 -20L0 6Q-1 10 -4 8L-9 -14Z' : 'M1 -20L0 6Q1 10 4 8L9 -14Z', fill: '#f07b22' }, g);
      return g;
    }
    var L = finger(-1), R = finger(1), value = $('[data-value]', panels.retry);
    return function (t) {
      var i = 0, a, b, p;
      while (i < JAW.length - 2 && t > JAW[i + 1][0]) i++;
      a = JAW[i]; b = JAW[i + 1]; p = ease(part(t, a[0], b[0]));
      var yy = a[1] + (b[1] - a[1]) * p, w = a[2] + (b[2] - a[2]) * p, up = t > GRIP ? LEVEL[3] - yy : 0;
      L.setAttribute('transform', 'translate(' + (96 - w) + ' ' + yy + ')'); R.setAttribute('transform', 'translate(' + (96 + w) + ' ' + yy + ')');
      body.setAttribute('transform', 'translate(0 ' + yy + ')');
      ring.setAttribute('transform', 'translate(0 ' + -up + ')'); front.setAttribute('transform', 'translate(0 ' + -up + ')');
      var k = 0; while (k < 3 && t > DONE[k] + .35) k++;
      marks.forEach(function (m, j) { flag(m, 'is-now', j === k && t < DONE[3]); flag(m, 'is-bad', j < 3 && t >= DONE[j]); flag(m, 'is-ok', j === 3 && t >= DONE[3]); });
      text(value, '0.0' + Math.round(TRY[k] * 10));
    };
  })();
  // act 5: the log of the run
  var logRows = (function () {
    var host = $('.log', panels.alone), names = ['hover', 'pick', 'carry', 'place'], gaps = [[27.3, 26.5], [35.8, 35.8], [26.9, 26.9]], out = [];
    for (var m = 0; m < 3; m++) names.forEach(function (n, j) {
      out.push(div('log__row' + (j === 0 && m ? ' is-gap' : ''), '<b>' + n + (m + 1) + '</b><span>' + (j === 0 ? 'in position' : j === 3 ? 'placed' : 'held at ' + gaps[m][j - 1].toFixed(1) + ' mm') + '</span><i></i>', host));
    });
    return out;
  })();

  /* ── the rail: every stage of the program as one line ── */
  var rail = (function () {
    var host = $('.rail'), s = svg('svg', { 'aria-hidden': 'true' }, host), G = {}, Y = 46, geo = null;
    function layout(per) {
      var W = host.clientWidth, key = W + '/' + per; if (!W || (geo && geo.key === key)) return;
      geo = { key: key, W: W, per: per, node: [], flag: [] };
      s.setAttribute('viewBox', '0 0 ' + W + ' 88'); s.innerHTML = '';
      var pad = 10, gap = Math.max(12, W * .045), w = (W - 2 * pad - 2 * gap) / 3, m, j, i, e;
      G.base = []; G.go = []; G.nodes = []; G.flags = []; G.labels = []; G.links = [];
      var lines = svg('g', {}, s), over = svg('g', {}, s);
      G.arc = svg('path', { 'class': 'rail__arc' }, over); G.arcTip = svg('path', { 'class': 'rail__tip', d: 'M-6 -7L0 1L6 -7' }, over);
      G.loops = [0, 1, 2].map(function () { return svg('circle', { 'class': 'rail__loop' }, over); });
      for (m = 0; m < 3; m++) {
        var x0 = pad + m * (w + gap), x1 = x0 + w;
        geo.flag.push(x0);
        for (j = 0; j < per; j++) geo.node.push(x0 + (w - 5) * (j + 1) / per);
        if (m < 2) G.links[m] = svg('path', { 'class': 'rail__link', d: 'M' + (x1 + 3) + ' ' + Y + 'H' + (x1 + gap - 3) }, lines);
        e = svg('g', { 'class': 'rail__flag', transform: 'translate(' + x0 + ' ' + Y + ')' }, s);
        svg('path', { d: 'M0 4V-22' }, e); svg('path', { d: 'M0 -22L12 -17L0 -12Z', 'class': 'f' }, e); G.flags.push(e);
        e = svg('g', { 'class': 'rail__label', transform: 'translate(' + (x0 + w / 2) + ' 80)' }, s);
        svg('ellipse', { cx: -33, cy: -4.6, rx: 8.5, ry: 5, fill: RING[m] }, e); svg('ellipse', { cx: -33, cy: -5.4, rx: 2.6, ry: 1.4, fill: '#fff' }, e);
        svg('text', { x: -19 }, e).textContent = 'Move ' + (m + 1); G.labels.push(e);
      }
      for (i = 0; i < 3 * per; i++) {
        var a = i % per ? geo.node[i - 1] : geo.flag[i / per], b = geo.node[i];
        G.base.push(svg('path', { 'class': 'rail__base', d: 'M' + a + ' ' + Y + 'H' + b }, lines));
        G.go.push(svg('path', { 'class': 'rail__go', d: 'M' + a + ' ' + Y + 'H' + b, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, lines));
      }
      for (i = 0; i < 3 * per; i++) {
        e = svg('g', { 'class': 'rail__node', transform: 'translate(' + geo.node[i] + ' ' + Y + ')' }, s);
        var bare = per === 5 ? i % 5 === 0 : i % 4 === 0;    // no check at the end of this stage
        svg('circle', { r: bare ? 4 : 6.5 }, e);
        if (!bare) { svg('path', { 'class': 'v', d: 'M-2.8 .2L-.8 2.2L3 -2' }, e); svg('path', { 'class': 'x', d: 'M-2.3 -2.3L2.3 2.3M2.3 -2.3L-2.3 2.3' }, e); }
        G.nodes.push(e);
      }
      G.head = svg('g', { 'class': 'rail__head' }, s); svg('circle', { r: 11, 'class': 'h' }, G.head); svg('circle', { r: 5 }, G.head);
    }
    function draw(act, t, st, run) {
      layout(act.per); if (!geo) return;
      var per = act.per, n = 3 * per, i, x = null, yy = Y, tone = act.tone === 'learn' ? 'drill' : act.tone;
      var shown = act.build ? part(t, act.build[0], act.build[1]) * n : n;
      for (i = 0; i < n; i++) {
        var on = i < shown, s0 = st[i] || 'todo', p = s0 === 'todo' ? 0 : 1;
        if (run && run.stage === i) p = part(t, run.a, run.hit || run.b) * (run.stop || 1);
        else if (s0 === 'fail') p = .55;
        flag(G.base[i], 'is-in', on); flag(G.nodes[i], 'is-in', on);
        data(G.nodes[i], 'st', s0); data(G.go[i], 'st', run && run.stage === i ? (run.as || 'done') : s0);
        if (G.go[i]._p !== p) { G.go[i]._p = p; G.go[i].setAttribute('stroke-dashoffset', 1 - p); }
      }
      for (i = 0; i < 3; i++) { flag(G.flags[i], 'is-in', shown > i * per + .5); flag(G.labels[i], 'is-in', shown > i * per + .5); if (i) flag(G.links[i - 1], 'is-in', shown > i * per + .5); flag(G.flags[i], 'is-hot', act.jump && act.jump[3] === i && t >= act.jump[1] - .15); }
      // the way back to a rest state
      var J = act.jump, q = J ? ease(part(t, J[0], J[1])) : 0;
      flag(G.arc, 'is-in', q > 0); flag(G.arcTip, 'is-in', q >= 1);
      if (J) {
        var from = geo.node[J[2] - 1] + (geo.node[J[2]] - geo.node[J[2] - 1]) * J[4], to = geo.flag[J[3]] + 1, mx = (from + to) / 2, top = -14;
        G.arc.setAttribute('d', 'M' + from + ' ' + (Y - 8) + 'Q' + mx + ' ' + top + ' ' + to + ' ' + (Y - 27)); G.arc.setAttribute('pathLength', 1);
        G.arc.setAttribute('stroke-dasharray', '1 1'); G.arc.setAttribute('stroke-dashoffset', 1 - q);
        G.arcTip.setAttribute('transform', 'translate(' + to + ' ' + (Y - 26) + ') rotate(33)');
        if (q > 0 && q < 1) { x = (1 - q) * (1 - q) * from + 2 * q * (1 - q) * mx + q * q * to; yy = (1 - q) * (1 - q) * (Y - 8) + 2 * q * (1 - q) * top + q * q * (Y - 27); }
        else if (q >= 1 && !run) x = geo.flag[J[3]];
        else if (q === 0 && !run) x = from;
      }
      // where the program is
      var loops = null, k;
      act.runs.forEach(function (r) { if (r.loops && t >= r.a) loops = r; });
      for (k = 0; k < 3; k++) {
        var lo = loops && loops.loops[k], lp = lo ? part(t, lo[0], lo[1]) : 0, r = 8 + 4.5 * k;
        flag(G.loops[k], 'is-in', lp > 0);
        if (lp > 0) {
          var nx = geo.node[loops.stage];
          G.loops[k].setAttribute('cx', nx); G.loops[k].setAttribute('cy', Y - 7 - r); G.loops[k].setAttribute('r', r);
          G.loops[k].setAttribute('transform', 'rotate(90 ' + nx + ' ' + (Y - 7 - r) + ')');
          G.loops[k].setAttribute('pathLength', 1); G.loops[k].setAttribute('stroke-dasharray', '1 1'); G.loops[k].setAttribute('stroke-dashoffset', 1 - lp);
          if (lp < 1) { var an = Math.PI / 2 + lp * 2 * Math.PI; x = nx + r * Math.cos(an); yy = Y - 7 - r + r * Math.sin(an); }
        }
      }
      if (x == null && run) { var a = run.stage % per ? geo.node[run.stage - 1] : geo.flag[run.stage / per]; x = a + (geo.node[run.stage] - a) * part(t, run.a, run.hit || run.b) * (run.stop || 1); }
      if (x == null && act.runs.length) { var last = act.runs[act.runs.length - 1]; if (t >= last.b) x = last.bad ? geo.node[last.stage - 1] + (geo.node[last.stage] - geo.node[last.stage - 1]) * last.stop : null; }
      flag(G.head, 'is-in', x != null);
      if (x != null) G.head.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + yy.toFixed(1) + ')');
      var hot = st[9] === 'fail' && act.per === 5 && (!J || q === 0) ? 'fail' : run && run.loops && t >= run.hit ? 'retry' : tone === 'retry' ? 'ok' : tone;
      data(G.head, 'tone', hot);
    }
    return { draw: draw, reset: function () { geo = null; } };
  })();

  /* ── the diagram ── */
  var agent = $('.who--agent'), agentSay = $('.say', agent), prog = $('.who--prog'), progSay = $('.say', prog), progNow = $('.now', prog);
  var coins = $$('.mcoin', agent), pills = { h: $('.pill--h'), a: $('.pill--a'), p: $('.pill--p') }, wires = { h: $('.wire--h'), a: $('.wire--a'), p: $('.wire--p') };
  var shot = $('.shot'), where = $('.shot__where'), speed = $('.shot__speed'), tag = $('.shot__tag'), mark = $('.shot__ring');
  var pick = function (rows, t) { var r = rows[0], i; for (i = 0; i < rows.length; i++) if (t >= rows[i][0]) r = rows[i]; return r; };

  function draw(i, t) {
    var act = ACTS[i], st = Object.assign({}, act.init), run = null, k, r;
    if (act.clear && t >= act.clear[0]) for (k = act.clear[1]; k <= act.clear[2]; k++) delete st[k];
    act.runs.forEach(function (q) { if (t >= q.b) st[q.stage] = q.bad ? 'fail' : q.as || 'done'; else if (t >= q.a) run = q; });
    var now = run ? run.stage : null, failed = st[9] === 'fail' && act.per === 5;

    // agent and program
    r = pick(act.agent, t); text(agentSay, r[1]); data(agent, 'st', r[2]);
    r = pick(act.prog, t); text(progSay, r[1]); data(prog, 'st', r[2]);
    var name = act.per === 4 ? ['hover', 'pick', 'carry', 'place'] : STAGES;
    if (now != null) text(progNow, name[now % act.per] + (Math.floor(now / act.per) + (act.per === 4 ? 1 : 0)));
    else text(progNow, failed ? 'place1' : 'spec.json');
    coins.forEach(function (e, j) { flag(e, 'is-in', act.coins[j] != null && t >= act.coins[j]); });

    // what travels between them
    var live = { h: 0, a: 0, p: 0 }, on = {};
    act.pills.forEach(function (q) {
      if (t < q[2] || t >= q[3]) return;
      var e = pills[q[0]], p = part(t, q[2], q[3] > 50 ? act.dur : q[3]), m = ease(clamp(p * 1.25, 0, 1)), dir = q[1], fade = Math.min(part(p, 0, .14), 1 - part(p, .86, 1));
      on[q[0]] = 1; live[q[0]] = dir; text(e, q[4]); data(e, 'tone', q[5] || 'ok');
      var pos = dir > 0 ? m : 1 - m;
      if (q[0] === 'h') e.style.transform = 'translate(-50%,-50%) translateX(' + ((pos - .5) * (wires.h.clientWidth * .5)).toFixed(1) + 'px)';
      else e.style.transform = 'translate(-50%,-50%) translateY(' + ((1 - m) * 62 - 14).toFixed(1) + 'px)';   // always up, from the robot
      e.style.opacity = fade.toFixed(2);
    });
    for (k in pills) { if (!on[k] && pills[k].style.opacity !== '0') pills[k].style.opacity = '0'; data(wires[k], 'dir', String(live[k])); }

    // words on the clip
    text(where, act.place); text(speed, pick(act.speed, t)[1]);
    r = null; act.tags.forEach(function (q) { if (t >= q[0] && t < q[1]) r = q; });
    flag(tag, 'is-in', r); if (r) { text(tag, r[3]); data(tag, 'tone', r[2]); }
    r = null; act.rings.forEach(function (q) { if (t >= q[0] && t < q[1]) r = q; });
    flag(mark, 'is-in', r); if (r) { data(mark, 'tone', r[2]); mark.style.left = r[3] + '%'; mark.style.top = r[4] + '%'; mark.style.width = r[5] + '%'; }

    rail.draw(act, t, st, run);

    // the panel
    if (act.key === 'learn') { paths(t); list.learn.draw({}, null, part(t, act.build[0], act.build[1]) * PROGRAM.length + (t >= act.build[0] ? 1 : 0)); }
    if (act.key === 'check') { gapes(t); list.check.draw(st, failed ? 9 : now); }
    if (act.key === 'drill') { list.drill.draw(st, failed ? 9 : now); noteRows.forEach(function (e, j) { flag(e, 'is-in', t >= NOTE[j][0]); }); edits.forEach(function (e, j) { flag(e, 'is-done', t >= NOTE[j + 2][0] + .35); }); }
    if (act.key === 'retry') { list.retry.draw({ 11: st[11] === 'retry' ? 'done' : st[11] }, now); jaw(t); }
    if (act.key === 'alone') logRows.forEach(function (e, j) { flag(e, 'is-done', st[j] === 'done'); flag(e, 'is-now', now === j); });

    var tone = act.key === 'retry' && (t < y(302.6) || t > y(339.9)) ? 'ok' : failed && act.key === 'check' ? 'fail' : act.key === 'drill' && t >= d(285) ? 'ok' : act.tone;
    data(root, 'tone', tone);
  }

  /* ── playing ── */
  var tabs = $$('.acts__tab'), words = $$('.act'), bars = tabs.map(function (e) { return $('u', e); }), btn = $('.shot__play');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cur = -1, seen = false, held = calm, raf = 0, timer = 0;
  var clips = ACTS.map(function (a) {
    var v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'none'; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    v.width = 860; v.height = 644; v.poster = 'static/videos/method/' + a.key + '.webp'; v._src = 'static/videos/method/' + a.key + '.mp4';
    shot.insertBefore(v, shot.firstChild);
    return v;
  });
  function load(i) { var v = clips[i]; if (v && !v.src) { v.preload = 'auto'; v.src = v._src; v.load(); } }
  function paint() {
    var v = clips[cur], t = Math.min(v.currentTime, ACTS[cur].dur);
    draw(cur, t); bars[cur].style.transform = 'scaleX(' + (t / ACTS[cur].dur).toFixed(4) + ')';
  }
  function tick() { raf = 0; if (cur < 0) return; paint(); if (!clips[cur].paused) raf = requestAnimationFrame(tick); }
  function state() { var go = !clips[cur].paused; flag(root, 'is-playing', go); btn.setAttribute('aria-label', held ? 'Play' : 'Pause'); data(btn, 'is', held ? 'play' : 'pause'); }
  function start() {
    var v = clips[cur]; load(cur);
    var p = v.play(); if (p) p.then(function () { if (!raf) tick(); state(); }, function (err) { if (err && err.name === 'NotAllowedError') { held = true; state(); } });
  }
  function show(i, t) {
    clearTimeout(timer);
    if (cur >= 0) clips[cur].pause();
    cur = i; load(i);
    tabs.forEach(function (e, j) { flag(e, 'is-on', j === i); flag(e, 'is-past', j < i); if (j === i) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); bars[j].style.transform = 'scaleX(' + (j < i ? 1 : 0) + ')'; });
    words.forEach(function (e, j) { flag(e, 'is-on', j === i); });
    ACTS.forEach(function (a, j) { flag(panels[a.key], 'is-on', j === i); flag(clips[j], 'is-on', j === i); });
    root.setAttribute('data-act', ACTS[i].key);
    var v = clips[i]; try { v.currentTime = t || 0; } catch (e) { /* not loaded yet */ }
    paint();
  }
  clips.forEach(function (v, i) {
    v.addEventListener('ended', function () { if (i !== cur) return; paint(); timer = setTimeout(function () { show((i + 1) % ACTS.length); if (seen && !held) start(); }, 700); });
    v.addEventListener('seeked', function () { if (i === cur && v.paused) paint(); });
    v.addEventListener('playing', function () { if (i === cur) { state(); if (!raf) tick(); load((i + 1) % ACTS.length); } });
    v.addEventListener('pause', function () { if (i === cur) state(); });
  });
  tabs.forEach(function (e, i) { e.addEventListener('click', function () { held = false; show(i); start(); }); });
  btn.addEventListener('click', function () { held = !held; if (held) { clearTimeout(timer); clips[cur].pause(); state(); } else { if (clips[cur].ended) show((cur + 1) % ACTS.length); start(); } });

  function last(i) { show(i); var v = clips[i]; v.addEventListener('loadedmetadata', function () { v.currentTime = ACTS[i].dur - .05; }, { once: true }); if (v.readyState) v.currentTime = ACTS[i].dur - .05; }
  show(0); state();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es, ob) { if (es[0].isIntersecting) { load(0); ob.disconnect(); if (calm) last(0); } }, { rootMargin: '600px 0px' }).observe(root);
    new IntersectionObserver(function (es) {
      seen = es[es.length - 1].isIntersecting;
      if (seen && !held) { if (clips[cur].ended) show((cur + 1) % ACTS.length); start(); } else if (!seen) { clearTimeout(timer); clips[cur].pause(); }
    }, { threshold: .35 }).observe($('.acts__stage'));
  } else { seen = true; if (!held) start(); }
  if ('ResizeObserver' in window) new ResizeObserver(function () { rail.reset(); if (cur >= 0) paint(); }).observe($('.rail'));
  // for checking one moment from the console: __acts(act, seconds)
  window.__acts = function (i, t) { held = true; show(i, t); state(); };
})();
