/* Method section: two looping explainer animations.
   Each one is a list of timed state changes on plain HTML (classes and a few text nodes); CSS does the motion.
   An animation plays while it is on screen, starts over when it comes back, and can be replayed by its button.
   With "reduce motion" set, the final state is shown and nothing moves. */
(function () {
  'use strict';
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* A timeline: build(at) registers at(ms, fn) calls; play() resets and runs them; the last one loops. */
  function Timeline(fig, reset, build, total) {
    var timers = [], playing = false, self = this;
    function clear() { timers.forEach(clearTimeout); timers = []; }
    this.stop = function () { clear(); playing = false; };
    this.play = function () {
      clear(); playing = true; reset();
      // one frame without transitions, so that the reset is not animated
      fig.classList.add('is-resetting');
      void fig.offsetWidth;
      fig.classList.remove('is-resetting');
      build(function (ms, fn) { timers.push(setTimeout(fn, ms)); });
      timers.push(setTimeout(function () { if (playing) self.play(); }, total));
    };
    this.final = function () {   // every change at once, in time order
      var all = []; clear(); reset();
      build(function (ms, fn) { all.push([ms, all.length, fn]); });
      all.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (x) { x[2](); });
    };
    this.playing = function () { return playing; };
  }

  function note(el, html) {
    if (!el) return;
    if (calm) { el.innerHTML = '<span>' + html + '</span>'; return; }
    el.classList.add('is-swap');
    setTimeout(function () { el.innerHTML = '<span>' + html + '</span>'; el.classList.remove('is-swap'); }, 160);
  }

  /* ── 1. The program ── */
  function program(fig) {
    var stage = $('.mp', fig), moves = $$('.mp__moves li', fig), stages = $$('.mp__stages li', fig), say = $('.manim__note', fig);
    var S = 440, T0 = 7400;   // one stage of the picked move; when that move starts to run
    function reset() {
      stage.className = 'mp';
      moves.forEach(function (m) { m.className = ''; });
      stages.forEach(function (s) { s.className = ''; });
      say.innerHTML = '<span>&nbsp;</span>';
    }
    function build(at) {
      at(100, function () { stage.classList.add('s-demos'); note(say, 'A few demonstrations and the task text go to a coding agent.'); });
      at(900, function () { stage.classList.add('s-agent'); });
      at(1650, function () { stage.classList.add('s-moves'); note(say, 'The agent writes the task as a program: here, the seven moves of a three-disk Tower of Hanoi.'); });
      moves.forEach(function (m, i) { at(1700 + i * 90, function () { m.classList.add('is-in'); }); });
      at(3100, function () { stage.classList.add('s-flags'); note(say, 'Between two moves the hands are empty. That is a <b>rest state</b>: the scene can be put back there and the program started from it.'); });
      at(5500, function () { moves[3].classList.add('is-pick'); stage.classList.add('s-zoom'); note(say, 'A move is a chain of stages. Where it matters, a stage ends in a <b>check</b> that the agent wrote as code.'); });
      var t0 = T0;
      at(t0, function () { stage.classList.add('s-run'); note(say, 'So while it runs, the program knows which stage it is in and whether that stage worked.'); });
      stages.forEach(function (s, i) {
        at(t0 + i * S, function () { s.style.setProperty('--d', S + 'ms'); s.classList.add('is-run'); });
        at(t0 + (i + 1) * S, function () { s.classList.remove('is-run'); s.classList.add('is-done'); });
      });
      at(t0 + stages.length * S + 100, function () { moves[3].classList.remove('is-pick'); moves[3].classList.add('is-ok'); if (moves[4]) moves[4].classList.add('is-saved'); });
    }
    return new Timeline(fig, reset, build, T0 + stages.length * S + 3000);
  }

  /* ── 2. When a move fails ── */
  function fail(fig) {
    var U = 440;   // one move
    var lanes = {};
    $$('.mf__lane', fig).forEach(function (el) {
      lanes[el.dataset.lane] = { el: el, cells: $$('.mf__track li', el), n: $('.mf__moves b', el), state: $('.mf__state', el), coin: $('.mf__calls .mcoin', el), calls: $('.mf__calls b', el), unit: $('.mf__calls em', el), ncalls: 0, tries: $$('.mf__tries u', el), count: 0 };
    });
    function reset() {
      Object.keys(lanes).forEach(function (k) {
        var L = lanes[k];
        L.count = 0; L.n.textContent = '0'; L.el.classList.remove('is-done');
        L.state.className = 'mf__state'; L.state.innerHTML = '&nbsp;';
        L.cells.forEach(function (c) { c.classList.remove('is-run', 'is-ok', 'is-fail', 'is-again', 'is-wipe', 'is-kept', 'is-restore', 'is-half'); c.style.removeProperty('--d'); });
        L.ncalls = 0; L.calls.textContent = '0'; L.unit.textContent = 'model calls'; L.coin.classList.remove('is-pop');
        L.tries.forEach(function (u) { u.className = ''; });
      });
    }
    function say(L, html, bad) { L.state.className = 'mf__state' + (bad ? ' is-bad' : ''); L.state.innerHTML = html; }
    /* run move i (0-based) of lane L from time t for dur moves; then result 'ok' | 'fail'. Returns the end time. */
    function move(at, L, i, t, result, again, dur) {
      var d = (dur || 1) * U, c = L.cells[i];
      at(t, function () {
        c.classList.remove('is-ok', 'is-fail', 'is-wipe', 'is-kept');
        c.classList.toggle('is-again', !!again);
        c.style.setProperty('--d', d + 'ms');
        void c.offsetWidth;
        c.classList.add('is-run');
      });
      at(t + d * 0.5, function () { c.classList.add('is-half'); });
      at(t + d, function () {
        c.classList.remove('is-run', 'is-half');
        c.classList.add(result === 'fail' ? 'is-fail' : 'is-ok');
        L.count += 1; L.n.textContent = String(L.count);
      });
      return t + d;
    }
    function call(L) { L.ncalls += 1; L.calls.textContent = String(L.ncalls); L.unit.textContent = L.ncalls === 1 ? 'model call' : 'model calls'; L.coin.classList.remove('is-pop'); void L.coin.offsetWidth; L.coin.classList.add('is-pop'); }
    function done(at, L, t) { at(t, function () { L.el.classList.add('is-done'); say(L, '<b>task done</b>'); }); }

    function build(at) {
      var W = lanes.whole, D = lanes.drill, R = lanes.retry, t, i, k;

      /* Whole-run retry: every new attempt at move 4 first replays moves 1 to 3. */
      t = 0;
      at(0, function () { say(W, 'running'); });
      for (i = 0; i < 3; i++) t = move(at, W, i, t, 'ok');
      for (k = 0; k < 3; k++) {
        t = move(at, W, 3, t, k < 2 ? 'fail' : 'ok', false);
        if (k === 2) break;
        (function (k, t) {
          at(t + 0.15 * U, function () { say(W, '<b>move 4 failed</b> · model call', true); call(W); });
          at(t + 1.2 * U, function () { say(W, '<b>scene reset</b> · replay from move 1'); W.cells.slice(0, 4).forEach(function (c) { c.classList.remove('is-fail', 'is-ok', 'is-again'); c.classList.add('is-wipe'); }); });
        })(k, t);
        t += 1.75 * U;
        at(t, function () { say(W, '<b>replaying</b> moves 1 to 3'); });
        for (i = 0; i < 3; i++) t = move(at, W, i, t, 'ok', true);
        at(t, function () { say(W, 'move 4 again'); });
      }
      at(t, function () { say(W, 'running'); });
      for (i = 4; i < 7; i++) t = move(at, W, i, t, 'ok');
      done(at, W, t);
      var end = t;

      /* Local drilling: the rest state before move 4 is restored; only move 4 runs again. */
      t = 0;
      at(0, function () { say(D, 'running'); });
      for (i = 0; i < 3; i++) t = move(at, D, i, t, 'ok');
      for (k = 0; k < 3; k++) {
        t = move(at, D, 3, t, k < 2 ? 'fail' : 'ok', false);
        if (k === 2) break;
        (function (k, t) {
          at(t + 0.15 * U, function () { say(D, '<b>move 4 failed</b> · model call', true); call(D); });
          at(t + 1.2 * U, function () {
            say(D, '<b>rest state restored</b> · redo move 4 only');
            D.cells[3].classList.remove('is-fail'); D.cells[3].classList.add('is-wipe', 'is-restore');
            D.cells.slice(0, 3).forEach(function (c) { c.classList.add('is-kept'); });
          });
          at(t + 1.9 * U, function () { D.cells[3].classList.remove('is-restore'); });
        })(k, t);
        t += 1.75 * U;
      }
      at(t, function () { say(D, 'running'); D.cells.slice(0, 3).forEach(function (c) { c.classList.remove('is-kept'); }); });
      for (i = 4; i < 7; i++) t = move(at, D, i, t, 'ok');
      done(at, D, t);

      /* Retry in place: the program tries the next grasp value itself; no reset, no model call. */
      t = 0;
      at(0, function () { say(R, 'running'); });
      for (i = 0; i < 3; i++) t = move(at, R, i, t, 'ok');
      var c4 = R.cells[3], d4 = 2.8 * U;   // three tries, slow enough to be seen
      at(t, function () { c4.style.setProperty('--d', d4 + 'ms'); void c4.offsetWidth; c4.classList.add('is-run'); });
      at(t + 0.6 * U, function () { R.tries[0].className = 'is-no'; say(R, '<b>grasp missed</b> · try 2, next value'); });
      at(t + 1.3 * U, function () { R.tries[1].className = 'is-no'; say(R, '<b>missed again</b> · try 3, next value'); });
      at(t + 2.0 * U, function () { R.tries[2].className = 'is-yes'; say(R, '<b>held</b> · carries on'); c4.classList.add('is-half'); });
      at(t + d4, function () { c4.classList.remove('is-run', 'is-half'); c4.classList.add('is-ok'); R.count += 1; R.n.textContent = String(R.count); });
      t += d4;
      for (i = 4; i < 7; i++) t = move(at, R, i, t, 'ok');
      done(at, R, t);

      return end;
    }
    // length of the longest lane, measured once with a dry run
    var end = build(function () {});
    return new Timeline(fig, reset, build, end + 3200);
  }

  var kinds = { program: program, fail: fail };
  $$('.manim[data-manim]').forEach(function (fig) {
    var make = kinds[fig.dataset.manim];
    if (!make) return;
    var tl = make(fig), btn = $('.manim__replay', fig);
    if (calm || !('IntersectionObserver' in window)) { tl.final(); return; }
    if (btn) btn.addEventListener('click', function () { tl.play(); });
    new IntersectionObserver(function (en) {
      var seen = en[0].isIntersecting;
      if (seen && !tl.playing()) tl.play();
      if (!seen && tl.playing()) tl.stop();
    }, { threshold: 0.35 }).observe(fig);
    fig.__timeline = tl;   // for checks from the console
  });
})();
