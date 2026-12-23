/* Learning-time chart: a race against one clock.

   Every bar shows the same elapsed hours at every moment, so the picture stays true while it moves: Drill's bar stops
   at its own time, the other one runs on, and the gain counts up until that one stops too. The clock itself speeds up
   towards the end (the short tasks would be over in a blink otherwise), and it does so for all bars alike.

   Beside each name sits the task, drawn after its simulation recording: the same layout, the same order of steps, and
   the same hand for each step. It waits while Drill is learning and plays once Drill is done. Pointing at a row plays
   its task again.

   The finished chart is what index.html holds, so nothing here is needed to read it. */
(function () {
  'use strict';
  var box = document.querySelector('#runs'), list = box && box.querySelector('.ltime');
  if (!list || !document.documentElement.classList.contains('motion') || !('IntersectionObserver' in window)) return;

  var $ = function (s, e) { return (e || box).querySelector(s); };
  var MAX = +getComputedStyle(list).getPropertyValue('--max'), LAST = 2800, PACE = 1.7;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var part = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var ease = function (p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
  var mix = function (a, b, p) { return a + (b - a) * p; };

  /* ── the four tasks. A step is one hand's work: at(v) is where the hand is and set(v) what it moves, v from 0 to 1.
        draw(p) sets the whole picture for progress p; p = 1 is the picture in index.html ── */
  var REST = { L: [13, 23], R: [95, 23] }, BASE = { L: [3, 36], R: [105, 36] };
  var REACH = .28, GRIP = .34, DONE = .84, OUT = .7;
  var n2 = function (v) { return v.toFixed(2); };
  function keys(svg) { var k = {}; Array.prototype.forEach.call(svg.querySelectorAll('[data-k]'), function (e) { k[e.dataset.k] = e; }); return k; }
  function put(e, x, y, more) { e.setAttribute('transform', 'translate(' + n2(x) + ' ' + n2(y) + ')' + (more || '')); }

  // half: half the gap between the fingers
  function hand(k, h, x, y, half) {
    var wx = x, wy = y - 13, b = BASE[h], d = 'M' + b[0] + ' ' + b[1] + 'Q' + n2(mix(b[0], wx, .3)) + ' ' + n2(Math.max(-9, Math.min(wy, b[1]) - 15)) + ' ' + n2(wx) + ' ' + n2(wy);
    k[h + 'o'].setAttribute('d', d); k[h + 'i'].setAttribute('d', d);
    put(k[h + 's'], b[0], b[1]);
    put(k[h + 'h'], x, y); put(k[h + 'a'], -half, 0); put(k[h + 'b'], half, 0);
    k[h + 'c'].setAttribute('d', 'M' + n2(-half) + ' -5L-3 -8M' + n2(half) + ' -5L3 -8');
  }
  // up, across, down: from (x0, y0) over the height top to (x1, y1)
  function over(x0, y0, x1, y1, top, v) {
    return [mix(x0, x1, ease(part(v, .2, .8))), v < .5 ? mix(y0, top, ease(part(v, 0, .34))) : mix(top, y1, ease(part(v, .66, 1)))];
  }
  // h carries e, whose origin is its foot; half is half its width, up is how far above the foot it is held
  function carry(h, e, a, b, top, half, up, more) {
    var way = function (v) { return over(a[0], a[1], b[0], b[1], top, v); };
    return { hand: h, half: half + .9, at: function (v) { var q = way(v); return [q[0], q[1] - up]; }, set: function (v) { var q = way(v); put(e, q[0], q[1], more); } };
  }
  function scene(k, steps, pace) {
    var n = steps.length, home = steps.map(function () { return null; }), last = { L: REST.L, R: REST.R };
    steps.forEach(function (s, i) {   // where each hand is when step i begins
      home[i] = { L: last.L, R: last.R };
      var e = s.at(1);
      last = { L: REST.L, R: REST.R };
      last[s.hand] = s.hold ? e : [e[0], e[1] - 5];
    });
    return { length: (n + OUT) * pace, draw: function (p) {
      var now = p * (n + OUT), i = Math.min(n - 1, Math.floor(now)), u = now - i, s = steps[i];
      steps.forEach(function (q, j) { if (q.always || j === i || q.seen !== (j < i ? 1 : 0)) { var v = part(now - j, GRIP, DONE); if (!q.owner || q.owner(now)) q.set(v); q.seen = v === 0 || v === 1 ? v : null; } });
      ['L', 'R'].forEach(function (h) {
        var a = home[i][h], rest = REST[h], b, e, half = 5.4;
        if (h !== s.hand) { e = ease(part(u, 0, .6)); hand(k, h, mix(a[0], rest[0], e), mix(a[1], rest[1], e), half); return; }
        if (u < GRIP) {
          b = s.at(0); e = ease(part(u, 0, REACH));
          b = [mix(a[0], b[0], e), mix(a[1], b[1], e) - Math.min(8, Math.abs(b[0] - a[0]) / 3) * Math.sin(Math.PI * e)];
        } else {
          b = s.at(part(u, GRIP, DONE));
          if (!s.hold) { e = ease(part(u, DONE + .04, 1)); b = [b[0], b[1] - 5 * e]; e = ease(part(u, 1, 1 + OUT)); b = [mix(b[0], rest[0], e), mix(b[1], rest[1], e)]; }
        }
        half = mix(Math.max(half, s.half + 2.4), s.half, part(u, REACH - .04, GRIP) - (s.hold ? 0 : part(u, DONE, DONE + .1)));
        hand(k, h, b[0], b[1], mix(half, 5.4, part(u, 1, 1 + OUT) * (s.hold ? 0 : 1)));
      });
    } };
  }

  // three pegs, seven moves; which hand makes each move is read off the recording
  function hanoi(k) {
    var PEG = [28, 54, 80], HALF = { s: 5, m: 6.7, l: 8.5 }, on = [['l', 'm', 's'], [], []], at = {};
    var foot = function (peg, n) { return [PEG[peg], 49.6 - 6.5 * n]; };
    on[0].forEach(function (d, n) { at[d] = foot(0, n); });
    var steps = [['s', 0, 2, 'R'], ['m', 0, 1, 'L'], ['s', 2, 1, 'R'], ['l', 0, 2, 'L'], ['s', 1, 0, 'L'], ['m', 1, 2, 'R'], ['s', 0, 2, 'R']].map(function (m) {
      var to = foot(m[2], on[m[2]].length), s = carry(m[3], k[m[0]], at[m[0]], to, 18.5, HALF[m[0]], 3.6);
      on[m[2]].push(on[m[1]].pop()); at[m[0]] = to; s.item = m[0];
      return s;
    });
    // a disk belongs to the last of its moves that has begun
    steps.forEach(function (s, i) {
      var next = steps.findIndex(function (q, j) { return j > i && q.item === s.item; }), first = steps.findIndex(function (q) { return q.item === s.item; }) === i;
      s.always = true;
      s.owner = function (now) { return (first || now >= i) && (next < 0 || now < next); };
    });
    return scene(k, steps, 500);
  }
  // two columns of three on the right, the tower on the left, one hand
  function stack(k) {
    var FROM = [[65, 59], [59.5, 48.8], [55, 39.2], [90.5, 58.4], [83, 48.4], [77, 38.8]];
    return scene(k, FROM.map(function (a, i) { var y = 55 - 6.5 * i; return carry('R', k['c' + i], a, [32, y], Math.min(a[1], y) - 6, 3.7, 3.6); }), 480);
  }
  // open (left hand), food in (right), close (left), start (left). x, y, z: where the oven stands and its size
  function oven(k, x, y, z, food, small) {
    var free = function (o) { var a = o * 1.36; return [1.2 + 34.8 * Math.cos(a), 15 * Math.sin(a)]; };   // the door's free edge
    var door = function (o) {
      var f = free(o), g = f[0] - 1.6 * Math.cos(o * 1.36);
      k.door.setAttribute('d', 'M1.2 -20.4L' + n2(f[0]) + ' ' + n2(f[1] - 20.4 - o) + 'V' + n2(f[1] - 1.6 + o) + 'L1.2 -1.6Z');
      k.grip.setAttribute('d', 'M' + n2(g) + ' ' + n2(f[1] - 17 - o) + 'V' + n2(f[1] - 5 + o));
    };
    var hold = function (o) { var f = free(o); return [x + (f[0] - 1.6) * z, y + (f[1] - 11) * z]; };
    var now = [0, 0], turn = function () { door(now[0] - now[1]); };
    return [
      { hand: 'L', half: 1.8, at: function (v) { return hold(ease(v)); }, set: function (v) { now[0] = ease(v); turn(); } },
      carry('R', k.food, food, [x + 18.5 * z, y - 5 * z], Math.min(food[1], y - 5 * z) - 3, 6 * z, 3.4 * z, small),
      { hand: 'L', half: 1.8, at: function (v) { return hold(1 - ease(v)); }, set: function (v) { now[1] = ease(v); turn(); } },
      { hand: 'L', half: 1.2, at: function (v) { return [x + 42 * z, y - 4.6 * z - 2.6 + 1.6 * Math.sin(Math.PI * v)]; }, set: function (v) { var on = v > .2 && v < 1; k.btn.setAttribute('fill', on ? '#fff' : '#8a909e'); k.btn.setAttribute('r', on ? 1.2 : 1.6); } }
    ];
  }
  function cook(k) { return scene(k, oven(k, 26, 45, 1, [88, 54]), 560); }
  // the same four, then the box into the basket on the side table and the basket up
  function pack(k) {
    return scene(k, oven(k, 13, 44, .72, [57, 50], ' scale(.8)').concat([
      carry('R', k.box, [66, 55], [89, 53.6], 40, 3, 5),
      { hand: 'R', half: 2.2, hold: true, at: function (v) { return [97, 48.6 - 6 * ease(v)]; }, set: function (v) { put(k.lift, 0, -6 * ease(v)); } }
    ]), 520);
  }
  var SCENES = { hanoi: hanoi, cook: cook, pack: pack, stack: stack };

  /* ── the rows ── */
  var rows = Array.prototype.map.call(list.children, function (li) {
    var svg = $('.ltime__scene', li), bars = Array.prototype.map.call(li.querySelectorAll('.ltime__bar'), function (el) {
      var end = +getComputedStyle(el).getPropertyValue('--v'), b = $('b', el);
      el.style.setProperty('--end', end);
      return { el: el, b: b, end: end, text: b.textContent, done: false };
    });
    var r = { li: li, bars: bars, gain: $('.ltime__gain b', li), scene: SCENES[svg.dataset.scene](keys(svg)), from: null };
    r.final = r.gain.textContent;
    li.addEventListener('mouseenter', function () { again(r); });
    li.addEventListener('click', function () { again(r); });
    return r;
  });
  var btn = $('.ltime__clock'), read = $('span', btn), hr = $('[data-k="hr"]', btn), min = $('[data-k="min"]', btn);
  var t = 0, last = 0, frame = 0, racing = false;
  var write = function (e, v) { if (e.textContent !== v) e.textContent = v; };

  function sparks(el) {
    ['#11b8a4', '#2e8cf2', '#a045e9', '#f7a80a', '#11b8a4', '#2e8cf2', '#a045e9', '#f7a80a', '#2e8cf2'].forEach(function (c, i) {
      var s = document.createElement('i'), a = (-168 + i * 17) * Math.PI / 180, d = 24 + i * 7 % 15;
      s.className = 'ltime__spark'; s.style.background = c;
      el.appendChild(s);
      s.animate([{ transform: 'translate(0, 0) scale(.4)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d * .8 + 'px, ' + Math.sin(a) * d * .8 + 'px) scale(1.1)', opacity: 1, offset: .45 },
        { transform: 'translate(' + Math.cos(a) * d + 'px, ' + (Math.sin(a) * d + 7) + 'px) scale(0)', opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.15, .7, .3, 1)' }).onfinish = function () { s.remove(); };
    });
  }
  var pop = function (e, by) { e.animate([{ scale: 1 }, { scale: by, offset: .35 }, { scale: 1 }], { duration: 460, easing: 'cubic-bezier(.2, .7, .2, 1)' }); };

  function reach(r, i) {   // a bar has arrived at its own time
    var bar = r.bars[i];
    bar.done = true;
    bar.el.style.setProperty('--v', bar.end);
    bar.el.classList.remove('is-run');
    write(bar.b, bar.text);
    pop(bar.b, 1.22);
    if (i === 0) { sparks(bar.el); r.li.classList.add('is-done'); r.from = t; }
    else { write(r.gain, r.final); pop(r.gain, 1.2); r.li.classList.add('is-end'); }
  }
  function draw() {
    var h = MAX * Math.pow(clamp(t / LAST), PACE), busy = false;
    if (racing) {
      list.style.setProperty('--now', (h / MAX).toFixed(4));
      write(read, h.toFixed(1) + ' h');
      hr.setAttribute('transform', 'rotate(' + (h * 30).toFixed(1) + ' 16 16)');
      min.setAttribute('transform', 'rotate(' + (h * 360 % 360).toFixed(1) + ' 16 16)');
    }
    rows.forEach(function (r) {
      r.bars.forEach(function (bar, i) {
        if (bar.done) return;
        if (h >= bar.end) { reach(r, i); return; }
        bar.el.style.setProperty('--v', Math.max(h, .01).toFixed(3));
        write(bar.b, h.toFixed(1) + ' h');
      });
      if (r.bars[0].done && !r.bars[1].done) write(r.gain, (h / r.bars[0].end).toFixed(1) + '\u00d7');
      if (r.from !== null) {
        var p = clamp((t - r.from) / r.scene.length);
        r.scene.draw(p);
        if (p < 1) busy = true; else r.from = null;
      }
    });
    if (racing && t >= LAST) { racing = false; box.classList.remove('is-racing'); }
    return racing || busy;
  }
  function tick(now) {
    t += Math.min(500, now - last); last = now;   // real time, also when frames are slow; a tab left and come back to goes on where it was
    frame = draw() ? requestAnimationFrame(tick) : 0;
  }
  function go() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function again(r) { if (!racing && box.classList.contains('is-in') && r.from === null) { r.from = t; go(); } }
  function reset() {
    t = 0; racing = true;
    box.classList.add('is-racing');
    rows.forEach(function (r) {
      r.from = null;
      r.scene.draw(0);
      r.li.classList.remove('is-done', 'is-end');
      r.bars.forEach(function (bar) { bar.done = false; bar.el.classList.add('is-run'); });
      write(r.gain, '1.0\u00d7');
    });
    draw();
  }

  btn.hidden = false;
  btn.addEventListener('click', function () { seen.disconnect(); box.classList.add('is-in'); reset(); go(); });
  reset();
  var seen = new IntersectionObserver(function (en) {
    if (!en.some(function (e) { return e.isIntersecting; })) return;
    seen.disconnect(); box.classList.add('is-in'); go();
  }, { threshold: .4 });
  seen.observe(list);
})();
