/* Drill project page: no dependencies. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ── Wordmark: click to replay. When idle, the rest dots pulse in stage order
        and the token turns. Idle effects never touch a stroke, so nothing fades. ── */
  var wmBtn = $('#wm');
  var wm = wmBtn && $('.wm', wmBtn);
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm) document.documentElement.classList.add('motion');
  // what changed slides in: a tab's panel from the side it was picked on, a new caption from just below
  var enter = function (el, dx, dy) {
    if (!el || calm) return;
    el.style.setProperty('--dx', (dx || 0) + 'px');
    el.style.setProperty('--dy', (dy || 0) + 'px');
    el.classList.remove('is-entering');
    void el.offsetWidth;
    el.classList.add('is-entering');
  };
  document.addEventListener('animationend', function (e) {
    if (e.animationName === 'tin' && e.target.classList) e.target.classList.remove('is-entering');
  });
  if (wm && !calm && wm.animate) {
    var strokes = $$('.s', wm);
    var dots = $$('.dot', wm);
    var tok = $('.tok', wm);
    var introUntil = Date.now() + 2000;
    var inView = true;
    var turn = 0;

    wmBtn.addEventListener('click', function () {
      wm.classList.add('is-reset');
      void wm.getBoundingClientRect();
      wm.classList.remove('is-reset');
      introUntil = Date.now() + 2000;
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }).observe(wmBtn);
    }
    setInterval(function () {
      if (!inView || document.hidden || Date.now() < introUntil) return;
      var i = turn % (strokes.length + 1);
      turn += 1;
      if (i === strokes.length) {            // every eighth beat the token turns once
        tok.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.08)' }, { transform: 'scaleX(1)' }],
          { duration: 700, easing: 'ease-in-out' });
        return;
      }
      dots[i].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7)' }, { transform: 'scale(1)' }],
        { duration: 500, easing: 'ease-out' });
    }, 1400);
  }

  /* ── Player and playlist ── */
  var player = $('#player');
  var clips = $$('.clip');
  var speedBtns = $$('#player-speed button');
  var speed = 1;
  var activeClip = $('.clip.is-on');
  var sourceSpeed = 1;
  var pendingPlayback = null;

  function playPlayer() {
    var p = player.play();
    if (p && p.catch) p.catch(function () {});
  }

  function loadPlayer(time, resume) {
    // A pre-rendered 4x clip plays at 1x, keeping decoding at its encoded frame rate.
    var fastSource = speed === 4 && activeClip.dataset.src4x;
    var src = fastSource || activeClip.dataset.src;
    sourceSpeed = fastSource ? 4 : 1;
    if (player.getAttribute('src') !== src) {
      pendingPlayback = { time: time, resume: resume };
      player.src = src;
    } else if (resume && !pendingPlayback) {
      playPlayer();
    }
    player.playbackRate = speed / sourceSpeed;
  }

  function setSpeed(group, v) {
    group.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.speed === v)); });
  }
  speedBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var time = pendingPlayback ? pendingPlayback.time : player.currentTime * sourceSpeed;
      var resume = pendingPlayback ? pendingPlayback.resume : !player.paused;
      speed = +b.dataset.speed;
      loadPlayer(time, resume);
      setSpeed(speedBtns, speed);
    });
  });

  clips.forEach(function (clip) {
    clip.addEventListener('click', function () {
      if (clip.classList.contains('is-on')) {
        if (player.paused) player.play(); else player.pause();
        return;
      }
      clips.forEach(function (c) { c.classList.remove('is-on'); c.removeAttribute('aria-current'); });
      clip.classList.add('is-on');
      clip.setAttribute('aria-current', 'true');
      activeClip = clip;
      player.poster = clip.dataset.poster;
      $('#clip-title').textContent = clip.dataset.title;
      $('#clip-text').textContent = clip.dataset.text;
      enter($('#clip-title').parentNode, 0, 6);
      loadPlayer(0, true);
    });
  });
  if (player) {
    player.addEventListener('loadedmetadata', function () {
      player.playbackRate = speed / sourceSpeed;
      if (pendingPlayback) {
        var pending = pendingPlayback;
        pendingPlayback = null;
        player.currentTime = Math.min(pending.time / sourceSpeed, player.duration);
        if (pending.resume) playPlayer();
      }
    });
  }

  /* ── Film: at rest it shows its cover (the title card: the wall, the authors, the affiliations).
        It starts when the viewer starts it, with its music; it pauses while it is scrolled away,
        and goes back to the cover when it ends. ── */
  var film = $('#film-video');
  if (film) {
    var filmBtn = $('.film__play');
    var filmAway = false;       // paused because it scrolled away, not by the viewer
    var filmPlay = function () { var p = film.play(); if (p && p.catch) p.catch(function () {}); };
    var filmCover = function () { filmBtn.hidden = !(film.paused && film.currentTime < 0.05); };
    filmBtn.addEventListener('click', function () { film.muted = false; filmPlay(); });
    ['play', 'pause', 'seeked', 'loadeddata', 'emptied'].forEach(function (ev) { film.addEventListener(ev, filmCover); });
    film.addEventListener('ended', function () { film.load(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) { if (!film.paused) { filmAway = true; film.pause(); } }
          else if (filmAway) { filmAway = false; filmPlay(); }
        });
      }, { threshold: 0.35 }).observe(film);
    }
    filmCover();
  }

  /* ── Local retry: opening the fold plays the three clips together from their first frame.
        They load once the closed fold is within a screen of view, so nothing waits on the click;
        they pause off screen and when the fold is closed. ── */
  var retryBox = $('#local-retry');
  if (retryBox) {
    var retryClips = $$('video', retryBox), retryAuto = !calm && 'IntersectionObserver' in window;
    var showBar = function (v) { v.controls = true; };
    var playClip = function (v) {
      var p = v.play();   // a browser that refuses to autoplay (low-power mode) gets a play button instead
      if (p && p.catch) p.catch(function (err) { if (err.name === 'NotAllowedError') showBar(v); });
    };
    if (retryAuto) {
      var near = new IntersectionObserver(function (en) {
        if (!en.some(function (e) { return e.isIntersecting; })) return;
        near.disconnect();
        retryClips.forEach(function (v) { v.preload = 'auto'; });
      }, { rootMargin: '100% 0px' });
      near.observe(retryBox);
      var seen = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting && retryBox.open) playClip(e.target); else e.target.pause(); });
      });
      retryClips.forEach(function (v) { seen.observe(v); });
    } else {
      retryClips.forEach(showBar);
    }
    retryBox.addEventListener('toggle', function () {
      if (!retryBox.open) { retryClips.forEach(function (v) { v.pause(); }); return; }
      if (retryAuto) retryClips.forEach(function (v) { if (v.currentTime) v.currentTime = 0; });
      enter($('.retry__grid', retryBox), 0, -8);
    });
    // a link to the fold also opens it
    var openRetry = function () { retryBox.open = true; };
    $$('a[href="#local-retry"]').forEach(function (l) { l.addEventListener('click', openRetry); });
    if (location.hash === '#local-retry') openRetry();
  }

  /* ── Learned in simulation: one player, three mechanisms. The clip stops at the moment the mechanism
        happens and a card says what is on screen; the bars under it follow the program's own log. ── */
  var stage = $('#mech-stage');
  if (stage) (function () {
    var G = function (id) { return document.getElementById(id); };
    var V = 'static/videos/sim/', I = 'static/images/sim/';
    var T = function (rows) { return rows.map(function (r) { return { t: r[0], step: r[1], cls: r[2], msg: r[3] }; }); };
    var seq7 = ['1', '2', '3', '4', '5', '6', '7'];
    var MECH = {
      retry: {
        desc: 'A failed check tries the next value, in place.',
        cases: [
          { label: 'DexJoCo · Hanoi7', sub: 'passes on try 2', video: 'mech-retry', dur: 12.0, speed: '4×', tag: 'DexJoCo · Tower of Hanoi',
            steps: seq7, init: ['is-ok', 'is-ok', 'is-run', '', '', '', ''], initMsg: 'm3_pick · running',
            track: T([[1.92, 2, 'is-retry', 'm3_pick · check failed → try 2'], [7.28, 2, 'is-ok', 'm3_pick · check passed on try 2'], [9.44, 2, 'is-ok', 'move 3 · checks passed'], [10.61, 3, 'is-run', 'm4_pick · running']]),
            cues: [
              { t: 1.92, kind: 'retry', pill: 'Check failed · no model call', title: 'The grasp missed, so Drill tries again in place' },
              { t: 7.28, kind: 'ok', pill: 'Recovered in place', title: 'Try 2 passes and the run carries on' }] },
          { label: 'RoboTwin · Hand over the block', sub: 'a deeper grasp', video: 'case-rt-handover', dur: 9.4, speed: '2×', tag: 'RoboTwin · Hand over the block',
            steps: ['pick', 'present', 'transfer', 'place'], init: ['is-run', '', '', ''], initMsg: 'pick · running',
            track: T([[2.93, 0, 'is-retry', 'pick · check failed → try 2 (pick_depth 0.036)'], [5.0, 0, 'is-ok', 'pick · check passed on try 2'], [5.05, 1, 'is-run', 'present · running'], [5.88, 1, 'is-ok', 'present · check passed'], [5.9, 2, 'is-run', 'transfer · running'], [7.6, 2, 'is-ok', 'transfer · check passed'], [7.62, 3, 'is-run', 'place · running'], [8.63, 3, 'is-ok', 'task check passed: success']]),
            cues: [
              { t: 2.93, kind: 'retry', pill: 'Check failed · no model call', title: 'Too shallow, so try 2 grasps 6 mm deeper' },
              { t: 5.0, kind: 'ok', pill: 'Recovered in place', title: 'The block is lifted and handed over' }] },
          { label: 'LIBERO · Mug in the microwave', sub: 'released 7 mm higher', video: 'case-lb-microwave', dur: 13.83, speed: '2×', tag: 'LIBERO · Mug into the microwave',
            steps: ['pickup', 'place', 'close'], init: ['is-run', '', ''], initMsg: 'pickup · running',
            track: T([[2.72, 0, 'is-ok', 'pickup · check passed'], [2.75, 1, 'is-run', 'place · running'], [5.72, 1, 'is-retry', 'place · check failed → try 2 (release_z 1.03)'], [10.12, 1, 'is-ok', 'place · check passed on try 2'], [10.15, 2, 'is-run', 'close · running'], [13.07, 2, 'is-ok', 'task check passed: success']]),
            cues: [
              { t: 5.72, kind: 'retry', pill: 'Check failed · no model call', title: 'It stopped short, so try 2 releases 7 mm higher' },
              { t: 10.12, kind: 'ok', pill: 'Recovered in place', title: 'The mug clears the rim and the door closes' }] },
          { label: 'DexJoCo · Hanoi7', sub: 'when the tries run out', video: 'mech-stop', dur: 10.7, speed: '8×', tag: 'DexJoCo · Tower of Hanoi',
            steps: seq7, init: ['is-ok', 'is-ok', 'is-ok', 'is-run', '', '', ''], initMsg: 'm4_pick · running',
            track: T([[1.64, 3, 'is-retry', 'm4_pick · check failed → try 2'], [4.19, 3, 'is-retry', 'm4_pick · check failed → try 3 (squeeze_gain 1.8)'], [6.75, 3, 'is-retry', 'm4_pick · check failed → try 4 (grasp_dz 0.014)'], [9.3, 3, 'is-no', 'm4_pick · tries ran out → the run stops at move 4']]),
            cues: [
              { t: 4.19, kind: 'retry', pill: 'A bounded sweep · no model call', title: 'Drill tries other grasp values before it spends a token' },
              { t: 9.3, kind: 'no', pill: 'Tries ran out · hand back to the agent', title: 'A real bug: the run stops at move 4' }] }
        ]
      },
      drill: {
        split: true,
        desc: 'Same layout, same robot time: from the start, or from the step that failed.',
        cases: [
          { label: 'DexJoCo · Hanoi7', sub: 'move 4', videoA: 'mech-start', videoB: 'mech-saved', dur: 10.87, speed: '6×', mult: 6,
            tagA: 'From the start', tagB: 'From the saved state',
            stepsA: seq7, initA: ['', '', '', '', '', '', ''], initMsgA: 'survey · running',
            stepsB: seq7, initB: ['is-saved', 'is-saved', 'is-saved', 'is-run', '', '', ''], initMsgB: 'state after move 3 restored · m4_pick · running',
            trackA: T([[0.89, 0, 'is-run', 'm1_pick · running'], [4.91, 0, 'is-ok', 'move 1 · checks passed'], [5.68, 1, 'is-run', 'm2_pick · running'], [9.09, 1, 'is-ok', 'move 2 · checks passed']]),
            trackB: T([[4.91, 3, 'is-ok', 'move 4 · checks passed'], [5.68, 4, 'is-run', 'm5_pick · running'], [9.14, 4, 'is-ok', 'move 5 · checks passed']]),
            cues: [
              { t: 0.45, kind: 'drill', pill: 'Same layout · same robot time', title: 'Skip what already works and start at move 4' },
              { t: 4.91, kind: 'ok', pill: '29 s of robot time', title: 'Left has finished move 1, right has passed move 4' },
              { t: 9.14, kind: 'drill', pill: '55 s of robot time', title: 'Left replayed moves 1 and 2, right worked on 4 and 5' }] },
          { label: 'LIBERO · Mug and pudding', sub: 'three tries in the time of one', videoA: 'practice-lb-living6-from-start', videoB: 'practice-lb-living6-from-saved', dur: 12.43, speed: '3×', mult: 3,
            tagA: 'From the start', tagB: 'From the saved state',
            stepsA: ['mug', 'pudding'], initA: ['is-run', ''], initMsgA: 'place_mug · running',
            stepsB: ['mug', 'pudding'], initB: ['is-saved', 'is-run'], initMsgB: 'stage 1 state restored · try 1',
            trackA: T([[3.8, 0, 'is-ok', 'place_mug · check passed'], [3.8, 1, 'is-run', 'place_pudding · running'], [8.71, 1, 'is-retry', 'place_pudding · check failed → try 2'], [11.94, 1, 'is-no', 'mug knocked off the plate · run stopped']]),
            trackB: T([[5.13, 1, 'is-retry', 'try 1 failed → restore, try 2 (right 0.132)'], [9.54, 1, 'is-retry', 'try 2 failed → restore, try 3 (right 0.139)'], [11.94, 1, 'is-retry', 'same robot time: three tries of the failed step']]),
            cues: [
              { t: 0.45, kind: 'drill', pill: 'State after stage 1 restored', title: 'On the right the mug is already on the plate' },
              { t: 5.13, kind: 'retry', pill: 'Try 1 missed', title: 'The right run restores the state and starts try 2' },
              { t: 11.94, kind: 'drill', pill: 'Same robot time', title: 'One ruined run against three tries of the failed step' }] },
          { label: 'RoboTwin · Hang the mug', sub: 'after a detector fix', videoA: 'practice-rt-hanging_mug-from-start', videoB: 'practice-rt-hanging_mug-from-saved', dur: 8.6, speed: '2×', mult: 2,
            tagA: 'From the start', tagB: 'From the saved state',
            stepsA: ['stage mug', 'hang mug'], initA: ['is-run', ''], initMsgA: 'stage_mug · running',
            stepsB: ['stage mug', 'hang mug'], initB: ['is-saved', 'is-run'], initMsgB: 'stage 1 state restored · try 1',
            trackA: T([[4.82, 0, 'is-ok', 'stage_mug · check passed'], [4.82, 1, 'is-run', 'thread_handle · running'], [6.78, 1, 'is-no', 'thread_handle · failed: the rack was misdetected'], [7.85, 1, 'is-no', 'the mug ends on its side · run stopped']]),
            trackB: T([[5.57, 1, 'is-ok', 'try 1 passed → restore, try 2'], [5.65, 1, 'is-run', 'try 2 · running'], [7.8, 1, 'is-run', 'same robot time: the failed step already passed']]),
            cues: [
              { t: 4.82, kind: 'drill', pill: 'After the agent fixed the rack detector', title: 'The left run has just stood the mug up' },
              { t: 6.78, kind: 'ok', pill: 'Same robot time', title: 'Left fails at the rack, right is on try 2' }] }
        ]
      },
      whole: {
        desc: 'A fix counts once the whole program passes on a new layout.',
        cases: [
          { label: 'DexJoCo · Hanoi7', sub: 'seven moves on a new layout', video: 'mech-whole', dur: 13.67, speed: '16×', tag: 'DexJoCo · Tower of Hanoi',
            steps: seq7, init: ['', '', '', '', '', '', ''], initMsg: 'survey · running',
            track: T([[0.33, 0, 'is-run', 'm1_pick · running'], [1.67, 0, 'is-ok', 'move 1 · checks passed'], [1.96, 1, 'is-run', 'm2_pick · running'], [3.24, 1, 'is-ok', 'move 2 · checks passed'], [3.53, 2, 'is-run', 'm3_pick · running'], [4.89, 2, 'is-ok', 'move 3 · checks passed'], [5.19, 3, 'is-run', 'm4_pick · running'], [6.65, 3, 'is-ok', 'move 4 · checks passed'], [6.94, 4, 'is-run', 'm5_pick · running'], [8.22, 4, 'is-ok', 'move 5 · checks passed'], [8.51, 5, 'is-run', 'm6_pick · running'], [9.81, 5, 'is-ok', 'move 6 · checks passed'], [10.1, 6, 'is-run', 'm7_pick · running'], [11.65, 6, 'is-ok', 'all 7 moves · every check passed']]),
            cues: [
              { t: 5.19, kind: 'drill', pill: 'A live composition test', title: 'Move 4 now runs after live moves 1 to 3' },
              { t: 6.65, kind: 'ok', pill: 'The fix holds in the flow', title: 'Move 4 passes in the full run' },
              { t: 11.65, kind: 'ok', pill: 'All 7 moves · no model call', title: 'It passes on a board pose it has not seen' }] },
          { label: 'DexJoCo · Cook and pack', sub: 'one part of fourteen steps', video: 'mech-part', dur: 9.0, speed: '3×', tag: 'DexJoCo · Cook and pack',
            steps: ['door', 'hot dog', 'close', 'start', 'box', 'basket'], init: ['is-run', 'is-skip', 'is-skip', 'is-skip', 'is-skip', 'is-skip'], initMsg: 'steps 1 to 3 of 14 · open_door · running',
            track: T([[7.58, 0, 'is-ok', 'open_door · check passed · state saved']]),
            cues: [
              { t: 0.45, kind: 'drill', pill: 'One part, practised alone', title: 'Only the door steps of the 14-step program run' },
              { t: 7.58, kind: 'ok', pill: 'State saved', title: 'The door passes and its end state is saved' }] },
          { label: 'LIBERO · Mug and pudding', sub: 'tries until it passes', video: 'practice-lb-living6-from-saved-all6', dur: 17.1, speed: '4×', tag: 'LIBERO · Mug and pudding',
            steps: ['mug', 'pudding'], init: ['is-saved', 'is-run'], initMsg: 'stage 1 state restored · try 1',
            track: T([[3.85, 1, 'is-retry', 'try 1 failed (1 of 2) → try 2'], [7.16, 1, 'is-retry', 'try 2 failed (0 of 2) → try 3'], [9.73, 1, 'is-retry', 'try 3: the check passed, but the mug fell (1 of 2) → try 4, new release height'], [12.12, 1, 'is-ok', 'try 4 passed (2 of 2)'], [14.35, 1, 'is-ok', 'try 5 passed (2 of 2)'], [16.73, 1, 'is-ok', 'try 6 passed (2 of 2): the new values go into the program']]),
            cues: [
              { t: 9.73, kind: 'retry', pill: 'A side effect caught', title: 'Try 3 placed the pudding but knocked the mug over' },
              { t: 16.73, kind: 'ok', pill: 'Passes three times in a row', title: 'The fix goes into the frozen program' }] }
        ]
      }
    };

    var calm2 = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var els = {
      view: G('ms-view'), single: G('ms-pane-single'), split: G('ms-pane-split'),
      vid: G('ms-video'), vidA: G('ms-video-a'), vidB: G('ms-video-b'),
      tag: G('ms-tag'), tagA: G('ms-tag-a'), tagB: G('ms-tag-b'), clock: G('ms-clock'),
      desc: G('ms-desc'), cases: G('ms-cases'), speed: G('ms-speed'), auto: G('ms-autopause'),
      co: G('ms-callout'), coPill: G('ms-co-pill'), coTitle: G('ms-co-title'), coBar: G('ms-co-bar'), coGo: G('ms-co-go'),
      play: G('ms-play'), prev: G('ms-prev'), next: G('ms-next'), scrub: G('ms-scrub'), fill: G('ms-fill'), dots: G('ms-dots'), time: G('ms-time'),
      wrap: G('ms-steps-wrap'), stepsA: G('ms-steps-a'), stepsB: G('ms-steps-b'),
      barA: G('ms-bar-a'), msgA: G('ms-msg-a'), barB: G('ms-bar-b'), msgB: G('ms-msg-b')
    };
    var S = { tab: 'retry', idx: 0, cur: null, auto: !calm2, pausedByCue: false, userPaused: calm2, timer: 0, consumed: [], inView: false, raf: 0, lastShown: -1 };

    var master = function () { return S.cur.split ? els.vidA : els.vid; };
    var each = function (fn) { if (S.cur.split) { fn(els.vidA); fn(els.vidB); } else fn(els.vid); };
    var fmt = function (t) { t = Math.max(0, t); var m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; };
    var safePlay = function (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); };

    function buildBar(bar, steps) {
      bar.innerHTML = '';
      steps.forEach(function (label) { var li = document.createElement('li'); li.textContent = label; bar.appendChild(li); });
    }
    function paint(bar, msg, init, initMsg, track, t) {
      var chips = bar.children, state = init.slice(), text = initMsg;
      track.forEach(function (e) { if (t >= e.t) { state[e.step] = e.cls; if (e.msg) text = e.msg; } });
      for (var i = 0; i < chips.length; i++) { if (chips[i].className !== state[i]) chips[i].className = state[i]; }
      if (msg.textContent !== text) msg.textContent = text;
    }
    function draw() {
      var c = S.cur, v = master(), t = v.currentTime || 0, dur = c.dur;
      els.fill.style.width = Math.min(100, t / dur * 100) + '%';
      els.scrub.setAttribute('aria-valuenow', String(Math.round(t / dur * 100)));
      els.time.textContent = fmt(t) + ' / ' + fmt(dur);
      if (c.split) {
        els.clock.textContent = 'Robot time \u00b7 ' + Math.round(t * c.mult) + ' s';
        paint(els.barA, els.msgA, c.initA, c.initMsgA, c.trackA, t);
        paint(els.barB, els.msgB, c.initB, c.initMsgB, c.trackB, t);
      } else {
        paint(els.barA, els.msgA, c.init, c.initMsg, c.track, t);
      }
    }
    function setPlayIcon() { els.play.textContent = (!master().paused && !S.pausedByCue) ? '\u275a\u275a' : '\u25b6'; }

    function hideCue() {
      clearTimeout(S.timer); S.timer = 0;
      els.co.hidden = true;
      els.coBar.style.transition = 'none'; els.coBar.style.width = '0';
      Array.prototype.forEach.call(els.dots.children, function (d) { d.classList.remove('is-on'); });
    }
    function showCue(i, countdown) {
      var cue = S.cur.cues[i];
      each(function (v) { v.pause(); });
      S.pausedByCue = true; S.lastShown = i;
      els.co.className = 'ms-callout ms-callout--' + cue.kind;
      els.coPill.textContent = cue.pill; els.coTitle.textContent = cue.title;
      els.co.hidden = false;
      Array.prototype.forEach.call(els.dots.children, function (d, k) { d.classList.toggle('is-on', k === i); });
      clearTimeout(S.timer); S.timer = 0;
      els.coBar.style.transition = 'none'; els.coBar.style.width = '0';
      if (countdown) {
        void els.coBar.offsetWidth;
        els.coBar.style.transition = 'width 3s linear'; els.coBar.style.width = '100%';
        S.timer = setTimeout(resume, 3000);
      }
      setPlayIcon();
    }
    function resume() {
      hideCue();
      S.pausedByCue = false; S.userPaused = false;
      each(safePlay); loop(); setPlayIcon();
    }
    function sync(time) {
      each(function (v) { try { v.currentTime = time; } catch (e) {} });
    }
    function seek(time, quiet) {
      var cues = S.cur.cues;
      time = Math.max(0, Math.min(S.cur.dur - 0.01, time));
      sync(time);
      for (var i = 0; i < cues.length; i++) S.consumed[i] = cues[i].t <= time + 0.05;
      if (!quiet) { hideCue(); S.pausedByCue = false; }
      draw();
    }
    function jump(i) {
      var cue = S.cur.cues[i];
      if (!cue) return;
      seek(cue.t + 0.02, true);
      for (var k = 0; k < S.cur.cues.length; k++) S.consumed[k] = S.cur.cues[k].t <= cue.t + 0.05;
      S.userPaused = true;
      showCue(i, false);
    }
    function currentCueIndex(t) {
      var cues = S.cur.cues, idx = -1;
      for (var i = 0; i < cues.length; i++) if (cues[i].t <= t + 0.03) idx = i;
      return idx;
    }

    function tick() {
      S.raf = 0;
      var c = S.cur, v = master();
      if (!v.paused && !S.pausedByCue) {
        var t = v.currentTime;
        if (c.split && !els.vidB.paused && els.vidB.readyState >= 2 && Math.abs(els.vidB.currentTime - t) > 0.14) els.vidB.currentTime = t;
        if (S.auto) {
          for (var i = 0; i < c.cues.length; i++) {
            if (!S.consumed[i] && t >= c.cues[i].t && t < c.cues[i].t + 0.6) {
              S.consumed[i] = true;
              for (var k = 0; k < i; k++) S.consumed[k] = true;
              showCue(i, true);
              break;
            }
          }
        }
      }
      draw();
      if (!v.paused && !S.pausedByCue) loop();
    }
    function loop() { if (!S.raf) S.raf = requestAnimationFrame(tick); }

    function onEnded() {
      for (var i = 0; i < S.cur.cues.length; i++) S.consumed[i] = false;
      hideCue(); S.pausedByCue = false;
      sync(0); draw();
      if (S.inView && !S.userPaused) { each(safePlay); loop(); }
      setPlayIcon();
    }
    [els.vid, els.vidA].forEach(function (v) {
      v.addEventListener('ended', onEnded);
      v.addEventListener('play', function () { loop(); setPlayIcon(); });
      v.addEventListener('pause', setPlayIcon);
      v.addEventListener('seeked', draw);
      v.addEventListener('timeupdate', function () { if (v.paused) draw(); });
      v.addEventListener('click', function () { togglePlay(); });
    });
    els.vidB.addEventListener('click', function () { togglePlay(); });

    function togglePlay() {
      if (S.pausedByCue) { resume(); return; }
      var v = master();
      if (v.paused) { S.userPaused = false; each(safePlay); loop(); }
      else { S.userPaused = true; each(function (x) { x.pause(); }); }
      setPlayIcon();
    }

    function buildDots() {
      els.dots.innerHTML = '';
      S.cur.cues.forEach(function (cue, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'ms-dot ms-dot--' + cue.kind;
        b.style.left = (cue.t / S.cur.dur * 100) + '%';
        b.setAttribute('aria-label', cue.title);
        b.title = cue.pill + ': ' + cue.title;
        b.addEventListener('click', function (e) { e.stopPropagation(); jump(i); });
        els.dots.appendChild(b);
      });
    }

    function setSrc(v, name, poster) {
      var src = V + name + '.mp4';
      if (v.getAttribute('src') !== src) { v.src = src; v.preload = 'auto'; }
      v.poster = I + poster + '.jpg';
    }
    function load(tab, idx) {
      hideCue();
      if (S.cur) each(function (v) { v.pause(); });
      S.tab = tab; S.idx = idx; S.pausedByCue = false; S.consumed = []; S.lastShown = -1;
      var m = MECH[tab], c = m.cases[idx];
      c.split = !!m.split; c.cues = c.cues || [];
      S.cur = c;
      Array.prototype.forEach.call(document.querySelectorAll('.simtab'), function (b) {
        var on = b.dataset.mech === tab;
        b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on));
      });
      els.desc.textContent = m.desc;
      els.cases.innerHTML = '';
      m.cases.forEach(function (cc, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'ms-case' + (i === idx ? ' is-on' : '');
        b.textContent = cc.label + ' \u2014 ' + cc.sub;
        b.addEventListener('click', function () { load(tab, i); if (S.inView && !calm2) { S.userPaused = false; each(safePlay); loop(); } });
        els.cases.appendChild(b);
      });
      els.speed.textContent = c.speed;
      els.single.hidden = c.split; els.split.hidden = !c.split;
      els.view.className = 'mechstage__view ' + (c.split ? 'is-split' : 'is-single');
      els.wrap.className = 'ms-steps-wrap' + (c.split ? ' is-split' : '');
      els.stepsB.hidden = !c.split;
      if (c.split) {
        setSrc(els.vidA, c.videoA, c.videoA); setSrc(els.vidB, c.videoB, c.videoB);
        els.tagA.textContent = c.tagA; els.tagB.textContent = c.tagB;
        buildBar(els.barA, c.stepsA); buildBar(els.barB, c.stepsB);
        els.clock.hidden = false;
      } else {
        setSrc(els.vid, c.video, c.video);
        els.tag.textContent = c.tag;
        buildBar(els.barA, c.steps);
      }
      buildDots();
      sync(0); draw(); setPlayIcon();
    }

    Array.prototype.forEach.call(document.querySelectorAll('.simtab'), function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.mech === S.tab) return;
        var order = $$('.simtab').map(function (x) { return x.dataset.mech; });
        var dx = order.indexOf(b.dataset.mech) > order.indexOf(S.tab) ? 14 : -14;
        load(b.dataset.mech, 0);
        [els.desc, $('.mechstage__top')].forEach(function (n) { enter(n, dx, 0); });
        if (S.inView && !calm2) { S.userPaused = false; each(safePlay); loop(); }
      });
    });
    els.auto.setAttribute('aria-pressed', String(S.auto));
    els.auto.textContent = 'Auto-pause: ' + (S.auto ? 'On' : 'Off');
    els.auto.addEventListener('click', function () {
      S.auto = !S.auto;
      els.auto.setAttribute('aria-pressed', String(S.auto));
      els.auto.textContent = 'Auto-pause: ' + (S.auto ? 'On' : 'Off');
    });
    els.coGo.addEventListener('click', resume);
    els.play.addEventListener('click', togglePlay);
    els.next.addEventListener('click', function () {
      var t = master().currentTime, cues = S.cur.cues, i;
      var from = S.pausedByCue ? S.lastShown + 1 : currentCueIndex(t) + 1;
      i = Math.min(from, cues.length - 1);
      jump(i);
    });
    els.prev.addEventListener('click', function () {
      var t = master().currentTime, i = S.pausedByCue ? S.lastShown - 1 : currentCueIndex(t - 0.8);
      jump(Math.max(0, i));
    });
    function scrubTo(e) {
      var r = els.scrub.getBoundingClientRect();
      seek((e.clientX - r.left) / r.width * S.cur.dur);
      if (!master().paused) loop();
    }
    els.scrub.addEventListener('click', scrubTo);
    els.scrub.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { seek(master().currentTime + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { seek(master().currentTime - 1); e.preventDefault(); }
      else if (e.key === ' ') { togglePlay(); e.preventDefault(); }
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        S.inView = en[0].isIntersecting;
        if (S.inView) {
          if (!calm2 && !S.userPaused && !S.pausedByCue) { each(safePlay); loop(); }
        } else {
          if (S.pausedByCue) { hideCue(); S.pausedByCue = false; }
          each(function (v) { v.pause(); });
        }
        setPlayIcon();
      }, { threshold: 0.3 }).observe(stage);
    } else {
      S.inView = true;
    }
    load('retry', 0);
  })();

  /* ── Figure zoom ── */
  var zoom = $('#zoom'), zoomImg = $('#zoom-img');
  $$('.fig__zoom').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!zoom.showModal) { window.open(btn.dataset.zoom, '_blank'); return; }
      var img = $('img', btn);
      zoomImg.src = btn.dataset.zoom;
      zoomImg.alt = img ? img.alt : '';
      zoom.showModal();
    });
  });
  if (zoom) zoom.addEventListener('click', function (e) { if (e.target === zoom || e.target === zoomImg) zoom.close(); });

  /* ── Simulation gallery: tiles loop while on screen (on hover under reduced motion);
        a click opens the full clip. ── */
  var tiles = $$('.tile video');
  var loopOn = function (v) {
    if (!v.offsetParent) { v.pause(); return; }   // tiles in a hidden tab or a closed fold never load
    if (!v.getAttribute('src')) v.src = v.dataset.loop;
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  };
  if (!calm && 'IntersectionObserver' in window) {
    var tileSeen = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) loopOn(e.target); else e.target.pause(); });
    }, { rootMargin: '120px 0px' });
    tiles.forEach(function (v) { tileSeen.observe(v); });
  } else {
    tiles.forEach(function (v) {
      v.parentNode.addEventListener('mouseenter', function () { loopOn(v); });
      v.parentNode.addEventListener('mouseleave', function () { v.pause(); });
    });
  }
  /* ── Simulation highlights: one benchmark at a time; folded tiles load only when opened ── */
  (function () {
    var tabs = $$('.benchtab'), panels = $$('.benchpanel');
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        var was = tabs.indexOf($('.benchtab.is-on'));
        tabs.forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-selected', String(on)); });
        panels.forEach(function (p) {
          var on = p.id === b.dataset.bench;
          p.hidden = !on;
          if (!on) $$('video', p).forEach(function (v) { v.pause(); });
        });
        var open = $('#' + b.dataset.bench);
        if (was !== tabs.indexOf(b)) enter(open, tabs.indexOf(b) > was ? 14 : -14, 0);
        if (open && !calm) $$('.tile video', open).forEach(function (v) { if (v.offsetParent) loopOn(v); });
      });
    });
    $$('.simmore').forEach(function (d) {
      d.addEventListener('toggle', function () {
        $$('.tile video', d).forEach(function (v) {
          if (d.open && !calm) loopOn(v); else v.pause();
        });
      });
    });
  })();

  var watch = $('#watch'), watchVid = $('#watch-video'), watchCap = $('#watch-cap');
  $$('.tile__btn').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!watch.showModal) { window.open(b.dataset.src, '_blank'); return; }
      watchVid.poster = $('video', b).poster;
      watchVid.src = b.dataset.src;
      watchCap.textContent = b.dataset.title;
      watch.showModal();
      var p = watchVid.play(); if (p && p.catch) p.catch(function () {});
    });
  });
  if (watch) {
    watch.addEventListener('close', function () { watchVid.pause(); watchVid.removeAttribute('src'); watchVid.load(); });
    watch.addEventListener('click', function (e) { if (e.target === watch) watch.close(); });
  }

  /* ── Copy BibTeX: clipboard first; where the browser refuses, select the text and try the older copy command ── */
  var copyBtn = $('#bib-copy');
  var bibCode = $('#bibtex-code');
  if (copyBtn && bibCode) {
    var resetCopy = function () { copyBtn.textContent = 'Copy'; };
    var copied = function () { copyBtn.textContent = 'Copied'; setTimeout(resetCopy, 1600); };
    var selectBib = function () {
      var r = document.createRange(); r.selectNodeContents(bibCode);
      var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      if (ok) copied();
      else { copyBtn.textContent = 'Text selected'; setTimeout(resetCopy, 2400); }
    };
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(bibCode.textContent).then(copied, selectBib);
      else selectBib();
    });
  }

  /* ── Experiments, results panel: one table at a time; a link to a table's id opens its tab ── */
  (function () {
    var tabs = $$('.embed__tab');
    var show = function (b) {
      var was = tabs.indexOf($('.embed__tab.is-on')), now = tabs.indexOf(b);
      if (was === now) return;
      tabs.forEach(function (x) {
        var on = x === b, panel = $('#' + x.getAttribute('aria-controls'));
        x.classList.toggle('is-on', on); x.setAttribute('aria-selected', String(on)); panel.hidden = !on;
        if (on) enter(panel, now > was ? 14 : -14, 0);
      });
    };
    tabs.forEach(function (b) { b.addEventListener('click', function () { show(b); }); });
    var fromHash = function () {
      var b = tabs.filter(function (x) { return '#' + x.getAttribute('aria-controls') === location.hash; })[0];
      if (b) { show(b); $('#results').scrollIntoView(); }
    };
    addEventListener('hashchange', fromHash); fromHash();
  })();

  /* ── Experiments, success rates: Overview has one chart per benchmark (small tabs), the other tabs go task by task;
        the bars grow when the chart is first seen and again for each tab, and a wide chart fades at the right
        while there is more to scroll to ── */
  (function () {
    var box = $('#vs');
    if (!box) return;
    var panels = $$('.vs__panel', box);
    var more = function (p) { p.classList.toggle('is-more', p.scrollWidth - p.clientWidth - p.scrollLeft > 4); };
    var grow = function () {
      box.classList.add('is-still'); box.classList.remove('is-in');
      void box.offsetWidth;
      box.classList.remove('is-still'); void box.offsetWidth; box.classList.add('is-in');
    };
    ['.vs__tab', '.vs__sub'].forEach(function (cls) {
      var tabs = $$(cls, box);
      tabs.forEach(function (b) {
        b.addEventListener('click', function () {
          tabs.forEach(function (x) { x.classList.toggle('is-on', x === b); x.setAttribute('aria-selected', String(x === b)); $('#' + x.getAttribute('aria-controls')).hidden = x !== b; });
          panels.forEach(function (p) { p.scrollLeft = 0; more(p); });
          grow();
        });
      });
    });
    panels.forEach(function (p) { more(p); p.addEventListener('scroll', function () { more(p); }, { passive: true }); });
    addEventListener('resize', function () { panels.forEach(more); });
    if (calm || !('IntersectionObserver' in window)) { box.classList.add('is-in'); return; }
    var seen = new IntersectionObserver(function (en) {
      if (en.some(function (e) { return e.isIntersecting; })) { box.classList.add('is-in'); seen.disconnect(); }
    }, { threshold: 0.35 });
    seen.observe(box);
  })();

  /* ── Experiments, recovery off and on: each line runs from its "off" value to its "on" value, row after row,
        the first time the table is on screen ── */
  var recov = $('.recov');
  if (recov && !calm && 'IntersectionObserver' in window) {
    $$('tbody tr', recov).forEach(function (tr, i) { tr.style.setProperty('--rd', (i * 0.05).toFixed(2) + 's'); });
    var recovSeen = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { recov.classList.add('is-in'); recovSeen.disconnect(); }
    }, { threshold: 0.2 });
    recovSeen.observe(recov);
  } else if (recov) recov.classList.add('is-in');

  /* ── Experiments, real-robot trials: each row's clip loads and plays only while the row is on screen ── */
  if (!calm && 'IntersectionObserver' in window) {
    var clipSeen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) { e.target.pause(); return; }
        e.target.closest('tr').classList.add('is-in');   // the row's dots light up
        var p = e.target.play(); if (p) p.catch(function () {});
      });
    }, { threshold: 0.2 });
    $$('.trials video').forEach(function (v) { clipSeen.observe(v); });
  } else $$('.trials tr').forEach(function (tr) { tr.classList.add('is-in'); });

  /* ── Top bar and "On this page": the bar becomes a floating pill once the page scrolls,
        both lists mark the section being read (the last one at the very bottom), and on wide
        screens "On this page" shows up once the film has scrolled away ── */
  var bar = $('#bar');
  var toc = $('.toc');
  // on phones and narrow windows the list starts folded, so the article is not pushed down by it
  var tocBox = toc && $('details', toc);
  if (tocBox && window.matchMedia && window.matchMedia('(max-width: 1000px)').matches) tocBox.open = false;
  var firstBand = $('.theater');
  var spies = [[$$('.bar__nav a, .bar__end'), 'is-on'], [$$('.toc a'), 'is-here']]
    .filter(function (x) { return x[0].length; })
    .map(function (x) {
      return {
        links: x[0], cls: x[1],
        targets: x[0].map(function (l) { return document.getElementById(l.getAttribute('href').slice(1)); })
      };
    });
  var mark = function () {
    var line = window.innerHeight * 0.35;
    var atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    spies.forEach(function (sp) {
      var here = 0;
      sp.targets.forEach(function (el, i) { if (el && el.getBoundingClientRect().top <= line) here = i; });
      if (atEnd) here = sp.targets.length - 1;
      sp.links.forEach(function (l, i) {
        l.classList.toggle(sp.cls, i === here);
        if (i === here) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current');
      });
    });
    if (bar) bar.classList.toggle('is-stuck', window.scrollY > 8);
    if (toc && firstBand) toc.classList.toggle('is-shown', firstBand.getBoundingClientRect().top < 140);
  };
  var ticking = false;
  var onScroll = function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; mark(); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  mark();
})();
