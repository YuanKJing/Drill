/* Learning-time chart: a race against one clock.

   Every bar shows the same elapsed hours at every moment, so the picture stays true while it moves: Drill's bar stops
   at its own time, the other one runs on, and the gain counts up until that one stops too. The clock itself speeds up
   towards the end (the short tasks would be over in a blink otherwise), and it does so for all bars alike.

   Beside each name sits the task. While Drill is learning it practises the first move and gets a little further each
   time; once Drill is done, it plays the whole task. Pointing at a row plays its task again.

   The finished chart is what index.html holds, so nothing here is needed to read it. */
(function () {
  'use strict';
  var box = document.querySelector('#runs'), list = box && box.querySelector('.ltime');
  if (!list || !document.documentElement.classList.contains('motion') || !('IntersectionObserver' in window)) return;

  var $ = function (s, e) { return (e || box).querySelector(s); };
  var MAX = +getComputedStyle(list).getPropertyValue('--max'), LAST = 5600, PACE = 1.7, TRY = 620;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var part = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var ease = function (p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
  var mix = function (a, b, p) { return a + (b - a) * p; };

  /* ── the four tasks: draw(p) sets the picture for progress p, 0 to 1; p = 1 is the picture in index.html ── */
  var at = function (e, x, y, more) { e.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')' + (more || '')); };
  // up, across, down: from (x0, y0) over the height top to (x1, y1)
  function carry(e, x0, y0, x1, y1, top, p, more) {
    var up = ease(part(p, 0, .34)), over = ease(part(p, .24, .76)), down = ease(part(p, .66, 1));
    at(e, mix(x0, x1, over), p < .5 ? mix(y0, top, up) : mix(top, y1, down), more);
  }
  function keys(svg) { var k = {}; Array.prototype.forEach.call(svg.querySelectorAll('[data-k]'), function (e) { k[e.dataset.k] = e; }); return k; }

  function hanoi(k) {
    var PEG = [16, 42, 68], MOVES = [['s', 0, 2], ['m', 0, 1], ['s', 2, 1], ['l', 0, 2], ['s', 1, 0], ['m', 1, 2], ['s', 0, 2]];
    var high = function (n) { return 45.5 - 9 * n; };
    return { stages: 7, draw: function (p) {
      var pegs = [['l', 'm', 's'], [], []], now = p * 7, n = Math.min(7, Math.floor(now)), i, m;
      for (i = 0; i < n; i++) { m = MOVES[i]; pegs[m[2]].push(pegs[m[1]].pop()); }
      pegs.forEach(function (on, a) { on.forEach(function (d, b) { at(k[d], PEG[a], high(b)); }); });
      if (n < 7) { m = MOVES[n]; carry(k[m[0]], PEG[m[1]], high(pegs[m[1]].length - 1), PEG[m[2]], high(pegs[m[2]].length), 7, part(now - n, 0, .92)); }
    } };
  }
  function stack(k) {
    var FROM = [30, 56, 19, 67, 8, 78];
    return { stages: 6, draw: function (p) {
      FROM.forEach(function (x, i) { carry(k['c' + i], x, 46, 43, 46 - 8 * i, Math.max(-2, 34 - 8 * i), part(p * 6 - i, 0, .92)); });
    } };
  }
  // open, food in, close, start
  function oven(k, a, b, small) {
    return function (now) {
      var open = ease(part(now, 0, .8)) - ease(part(now, 2, 2.8)), sx = 1 - .84 * open, on = now >= 3.45, press = part(now, 3.1, 3.4) - part(now, 3.4, 3.8);
      k.door.setAttribute('transform', 'matrix(' + sx.toFixed(3) + ' ' + (.17 * open).toFixed(3) + ' 0 1 5 5)');
      carry(k.food, a[0], a[1], b[0] + (on && now < 4 ? Math.sin(now * 40) * .7 : 0), b[1], b[1] - 7, part(now, 1, 1.9), small);
      k.btn.setAttribute('r', (2.6 - press).toFixed(2));
      k.btn.setAttribute('fill', press > 0 ? '#fff' : '#59617f');
      k.led.setAttribute('fill', on ? '#ffc14d' : '#4a5270');
      k.cav.setAttribute('fill', on ? '#ffe2a3' : '#eef1f8');
      k.glass.setAttribute('fill', on ? '#ffb02e' : '#10142a');
      k.glass.setAttribute('fill-opacity', on ? .3 : .78);
    };
  }
  function cook(k) {
    var run = oven(k, [72, 46], [24.5, 36.6]);
    return { stages: 4, draw: function (p) { run(p * 4); } };
  }
  // the same four, then the milk into the basket and the basket up
  function pack(k) {
    var run = oven(k, [48, 47.4], [14.5, 41.2], ' scale(.62)');
    return { stages: 6, draw: function (p) {
      var now = p * 6, up = ease(part(now, 5, 5.9));
      run(now);
      carry(k.milk, 26, 19.5, 70, 36.5, 12, part(now, 4, 4.9));
      at(k.lift, 0, -5 * up);
      k.shade.setAttribute('opacity', up.toFixed(2));
    } };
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
    r.length = 300 * r.scene.stages + 300;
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
      if (!r.bars[0].done) {   // practising: a bit further each time, then back
        var u = t / TRY, n = Math.floor(u), far = Math.min(.8, .34 + .13 * n);
        u -= n;
        r.scene.draw((u < .62 ? ease(u / .62) : 1 - ease((u - .62) / .38)) * far / r.scene.stages);
      } else if (r.from !== null) {
        var p = clamp((t - r.from) / r.length);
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
