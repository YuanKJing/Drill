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

  /* ── Real robots: one stage, three windows. The open robot shows its player; the other two are slits of a portrait
        loop. place() gives every panel its position and the part of it that shows, in hundredths of the stage's
        width, for the wide layout (x, l, r) and the phone layout (y, t, b); the style sheet moves them. The first
        time the stage comes into view it shows three equal windows, then the first one opens. ── */
  var bots = $('#bots');
  if (bots) (function () {
    var stage = $('.bots__stage', bots), decksBox = $('.bots__decks', bots), decks = $$('.deck', bots);
    var speedBtns = $$('#player-speed button'), speed = 1;
    var open = 0, peek = -1, seen = false, moving = 0, GO = calm ? 0 : 900;
    var robots = $$('.bot', bots).map(function (el, i) {
      var clips = $$('.clip', decks[i]);
      // sourceSpeed: a pre-rendered 4x clip plays at 1x, keeping decoding at its encoded frame rate
      return { el: el, video: $('.bot__video', el), loop: $('.bot__cover', el), clips: clips, clip: clips[0], sourceSpeed: 1, pending: null };
    });
    var tryPlay = function (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); };

    var place = function () {
      var W = 11.5, G = 1.1, B = 74.8, V = 15, H = 2, D = 56.25, n = robots.length;
      robots.forEach(function (r, i) {
        var w, h, left, top, l, rr, t, s = 1, extra = 0;
        if (open < 0) {                      // three equal windows
          w = (100 - (n - 1) * G) / n; left = i * (w + G); l = rr = (B - w) / 2;
          h = (D + (n - 1) * V) / n; top = i * (h + H); t = (D - h) / 2;
        } else if (i === open) {
          l = peek >= 0 && peek < open ? 1.5 : 0; rr = peek > open ? 1.5 : 0; left = open * (W + G) + l; s = B / 32.6;
          top = open * (V + H); t = 0;
        } else {                             // a window under the pointer widens a little, the open one gives way
          if (peek === i) extra = 1.5;
          w = W + extra; l = rr = (B - w) / 2;
          if (i < open) left = i * (W + G) + (peek >= 0 && peek < i ? 1.5 : 0);
          else left = 100 - (n - i) * W - (n - 1 - i) * G - (peek >= i ? 1.5 : 0);
          t = (D - V) / 2; top = i < open ? i * (V + H) : i * (V + H) + D - V;
        }
        var st = r.el.style, set = function (k, v) { st.setProperty('--' + k, v.toFixed(3)); };
        set('x', left - l); set('l', l); set('r', rr); set('s', s); set('y', top - t); set('t', t); set('b', t);
      });
    };
    var still = function (f) { bots.classList.add('is-still'); f(); void stage.offsetWidth; bots.classList.remove('is-still'); };

    // the loops run only in closed windows, and only while the stage is on screen
    var loops = function () {
      robots.forEach(function (r, i) { if (seen && !calm && i !== open) tryPlay(r.loop); else r.loop.pause(); });
    };

    var load = function (r, time, resume) {
      var fast = speed === 4 && r.clip.dataset.src4x, src = fast || r.clip.dataset.src;
      r.sourceSpeed = fast ? 4 : 1;
      if (r.video.getAttribute('src') !== src) {
        r.pending = { time: time, resume: resume };
        r.video.preload = 'metadata';
        r.video.src = src;
      } else if (resume && !r.pending) {
        tryPlay(r.video);
      }
      r.video.playbackRate = speed / r.sourceSpeed;
    };

    var show = function (i, play) {
      if (i === open) return;
      var was = open, r = robots[i], dir = i < was ? -1 : 1, deck = decks[i], h = decksBox.offsetHeight, id = ++moving;
      open = i; peek = -1;
      bots.classList.remove('is-equal');
      bots.classList.add('is-moving');
      if (was >= 0) {
        robots[was].video.pause();
        robots[was].video.controls = false;
        robots[was].el.classList.remove('is-on');
      }
      // the loops are 60 fps and keep running: next to 30 fps clips alone the browser drops the whole page to 30 fps
      if (was >= 0 && seen && !calm) tryPlay(robots[was].loop);
      r.el.classList.add('is-on');
      place();
      if (deck.hidden) {
        decks.forEach(function (d) { d.hidden = d !== deck; });
        r.video.playbackRate = speed / r.sourceSpeed;
        if (!calm && deck.animate) {
          var h2 = decksBox.offsetHeight;
          if (h2 !== h) { decksBox.style.height = h + 'px'; void decksBox.offsetWidth; decksBox.style.height = h2 + 'px'; }
          [$('.deck__head', deck)].concat($$('.reel > *', deck)).forEach(function (el, k) {
            el.animate([{ opacity: 0, transform: 'translateX(' + dir * 34 + 'px)' }, { opacity: 1, transform: 'none' }],
              { duration: 560, delay: 90 + k * 38, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' });
          });
        }
      }
      if (typeof mark === 'function') mark();
      setTimeout(function () {             // the player wakes up once its window is open
        if (id !== moving) return;
        bots.classList.remove('is-moving');
        decksBox.style.height = '';
        r.video.controls = true;
        loops();
        if (r.video.preload === 'none') r.video.preload = 'metadata';
        if (play) load(r, 0, true);
      }, GO);
    };

    robots.forEach(function (r, i) {
      var btn = $('.bot__open', r.el);
      btn.addEventListener('click', function () { show(i, true); r.el.focus({ preventScroll: true }); });
      var over = function (v) { return function () { if (open >= 0 && i !== open && !bots.classList.contains('is-moving')) { peek = v; place(); } }; };
      btn.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') over(i)(); });
      btn.addEventListener('pointerleave', over(-1));
      r.clips.forEach(function (clip) {
        clip.addEventListener('click', function () {
          if (open < 0) show(i, false);
          if (clip === r.clip) { if (r.video.paused) tryPlay(r.video); else r.video.pause(); return; }
          r.clip.classList.remove('is-on'); r.clip.removeAttribute('aria-current'); r.clip.style.removeProperty('--p');
          clip.classList.add('is-on'); clip.setAttribute('aria-current', 'true');
          r.clip = clip;
          r.video.poster = clip.dataset.poster;
          var now = $('.deck__clip', decks[i]);
          $('b', now).textContent = clip.dataset.title;
          $('span', now).textContent = clip.dataset.text || '';
          enter(now, 0, 6);
          load(r, 0, true);
        });
      });
      r.video.addEventListener('loadedmetadata', function () {
        r.video.playbackRate = speed / r.sourceSpeed;
        if (!r.pending) return;
        var p = r.pending; r.pending = null;
        r.video.currentTime = Math.min(p.time / r.sourceSpeed, r.video.duration);
        if (p.resume) tryPlay(r.video);
      });
      r.video.addEventListener('timeupdate', function () {
        if (r.video.duration) r.clip.style.setProperty('--p', (r.video.currentTime / r.video.duration).toFixed(4));
      });
    });

    speedBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var r = robots[Math.max(open, 0)];
        var time = r.pending ? r.pending.time : r.video.currentTime * r.sourceSpeed;
        var resume = r.pending ? r.pending.resume : !r.video.paused;
        speed = +b.dataset.speed;
        load(r, time, resume);
        speedBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });

    // a link to a robot opens its window
    var toRobot = function (hash) {
      robots.forEach(function (r, i) { if (hash === '#' + r.el.id) show(i, false); });
      if (hash === '#local-retry') show(0, false);
    };
    $$('a[href^="#"]').forEach(function (l) { l.addEventListener('click', function () { toRobot(l.getAttribute('href')); }); });
    addEventListener('hashchange', function () { toRobot(location.hash); });

    if ('ResizeObserver' in window) {        // a resized window follows at once instead of easing after it
      var settle = 0, width = 0;
      new ResizeObserver(function () {
        if (stage.offsetWidth === width) return;
        width = stage.offsetWidth;
        bots.classList.add('is-still');
        clearTimeout(settle);
        settle = setTimeout(function () { bots.classList.remove('is-still'); }, 120);
      }).observe(stage);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; loops(); }, { rootMargin: '120px 0px' }).observe(stage);
      if (!calm) {
        still(function () { open = -1; bots.classList.add('is-equal'); robots[0].el.classList.remove('is-on'); robots[0].video.controls = false; place(); });
        var first = new IntersectionObserver(function (en) {
          if (!en[en.length - 1].isIntersecting) return;
          first.disconnect();
          setTimeout(function () { if (open < 0) show(0, false); }, 700);
        }, { threshold: .55 });
        first.observe(stage);
      }
    }
    toRobot(location.hash);
  })();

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

  /* ── Two halves: Learned in simulation (left) and Simulation highlights (right). One player each, built the same way:
        three tabs, a clip, a status strip, the controls and a filmstrip. On the left the clip stops at the moment a
        mechanism acts and a bar in that state's colour says what happened; the strip follows the program's own log.
        On the right the clips play one after another until the viewer picks one. ── */
  function half(root, DATA) {
    var q = function (s) { return $(s, root); };
    var tabs = $$('.duo__tab', root), films = $$('.duo__film', root), strips = $$('.duo__steps', root);
    var card = q('.duo__card'), stage = q('.duo__stage'), screen = q('.duo__screen'), A = q('.duo__a'), B = q('.duo__b');
    var capTitle = q('.duo__cap b'), capTask = q('.duo__cap span'), speed = q('.duo__speed'), sides = q('.duo__sides'), clock = q('.duo__clock b');
    var cueBox = q('.duo__cue'), go = q('.duo__go'), auto = q('.duo__auto'), big = q('.duo__big'), rate = q('.duo__rate');
    var playBtn = q('.duo__play'), scrub = q('.duo__scrub'), fill = q('.duo__fill'), dots = q('.duo__dots');
    var S = { tab: '', idx: 0, cur: null, auto: !!auto && !calm, held: false, userPaused: calm, reel: !!big, timer: 0, consumed: [], inView: false, raf: 0, last: -1 };

    var each = function (fn) { fn(A); if (S.cur && S.cur.split) fn(B); };
    var safePlay = function (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    var dur = function () { return S.cur.dur || A.duration || 1; };
    var order = function (tab) { return tabs.map(function (b) { return b.dataset.tab; }).indexOf(tab); };
    var run = function () { S.userPaused = false; each(safePlay); loop(); setPlay(); };
    var setPlay = function () {
      var on = !A.paused && !S.held;
      playBtn.classList.toggle('is-on', on); playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    };

    /* status strip */
    function buildStrip(ol, steps) {
      ol.innerHTML = '';
      steps.forEach(function (label) { var li = document.createElement('li'); li.textContent = label; ol.appendChild(li); });
    }
    function paint(ol, init, msg, track, t) {
      var state = init.slice();
      track.forEach(function (e) { if (t >= e.t) { state[e.step] = e.cls; msg = e.msg || msg; } });
      state.forEach(function (cls, i) { if (ol.children[i].className !== cls) ol.children[i].className = cls; });
      if (ol.title !== msg) ol.title = msg;   // the program's log line, on hover
    }
    function draw() {
      var c = S.cur, t = A.currentTime || 0, pc = Math.min(100, t / dur() * 100);
      fill.style.width = pc + '%';
      scrub.setAttribute('aria-valuenow', String(Math.round(pc)));
      scrub.setAttribute('aria-valuetext', Math.round(t) + ' of ' + Math.round(dur()) + ' seconds');
      if (c.split) {
        clock.textContent = Math.round(t * c.mult) + ' s';
        paint(strips[0], c.initA, c.initMsgA, c.trackA, t);
        paint(strips[1], c.initB, c.initMsgB, c.trackB, t);
      } else if (c.steps) paint(strips[0], c.init, c.initMsg, c.track, t);
    }

    /* key moments */
    function markDot(i) { $$('.duo__dot', dots).forEach(function (d, k) { d.classList.toggle('is-on', k === i); }); }
    function hideCue() {
      clearTimeout(S.timer); S.held = false;
      if (cueBox) { cueBox.hidden = true; cueBox.classList.remove('is-counting'); }
      markDot(-1);
    }
    function showCue(i, countdown) {
      var cue = S.cur.cues[i];
      each(function (v) { v.pause(); });
      clearTimeout(S.timer);
      S.held = true; S.last = i;
      cueBox.className = 'duo__cue is-' + cue.kind;
      $('small', cueBox).textContent = cue.pill; $('b', cueBox).textContent = cue.title;
      cueBox.hidden = false;
      markDot(i);
      if (countdown) {
        void cueBox.offsetWidth;
        cueBox.classList.add('is-counting');
        S.timer = setTimeout(resume, 3000);
      }
      setPlay();
    }
    function resume() { hideCue(); run(); }

    function sync(time) { each(function (v) { try { v.currentTime = time; } catch (e) {} }); }
    function seek(time) {
      time = Math.max(0, Math.min(dur() - 0.01, time));
      hideCue(); sync(time);
      S.cur.cues.forEach(function (c, i) { S.consumed[i] = c.t <= time + 0.05; });
      draw(); setPlay();
    }
    function jump(i) {
      var cue = S.cur.cues[i];
      if (!cue) return;
      seek(cue.t + 0.02);
      S.userPaused = true;
      showCue(i, false);
    }
    function cueAt(t) {
      var idx = -1;
      S.cur.cues.forEach(function (c, i) { if (c.t <= t + 0.03) idx = i; });
      return idx;
    }

    function tick() {
      S.raf = 0;
      var c = S.cur, t = A.currentTime;
      if (!A.paused && !S.held) {
        if (c.split && !B.paused && B.readyState >= 2 && Math.abs(B.currentTime - t) > 0.14) B.currentTime = t;
        if (S.auto) c.cues.some(function (cue, i) {
          if (S.consumed[i] || t < cue.t || t >= cue.t + 0.6) return false;
          for (var k = 0; k <= i; k++) S.consumed[k] = true;
          showCue(i, true);
          return true;
        });
      }
      draw();
      if (!A.paused && !S.held) loop();
    }
    function loop() { if (!S.raf) S.raf = requestAnimationFrame(tick); }

    A.addEventListener('ended', function () {
      hideCue();
      if (S.reel && S.inView && !S.userPaused) { step(1); return; }
      S.consumed = [];
      sync(0); draw();
      if (S.inView && !S.userPaused) { each(safePlay); loop(); }
      setPlay();
    });
    A.addEventListener('play', function () { loop(); setPlay(); });
    A.addEventListener('pause', setPlay);
    ['seeked', 'loadedmetadata'].forEach(function (ev) { A.addEventListener(ev, draw); });
    A.addEventListener('timeupdate', function () { if (A.paused) draw(); });
    screen.addEventListener('click', toggle);
    function toggle() {
      if (S.held) { resume(); return; }
      if (A.paused) run(); else { S.userPaused = true; each(function (v) { v.pause(); }); }
      setPlay();
    }

    /* one clip on the stage: the new one wipes in over the one before it, from the side it was picked on */
    function setSrc(v, src, poster, pos) {
      if (v.getAttribute('src') !== src) { v.preload = S.inView ? 'auto' : 'none'; v.src = src; }
      v.poster = poster; v.style.objectPosition = pos || '';
    }
    function load(tab, idx) {
      var c = DATA[tab].cases[idx], old = S.cur, dir = 1;
      if (old) {
        dir = tab === S.tab ? (idx < S.idx ? -1 : 1) : (order(tab) < order(S.tab) ? -1 : 1);
        hideCue(); each(function (v) { v.pause(); });
        screen.style.background = 'url("' + (old.poster || old.posterA) + '") ' + (old.pos || '50% 50%') + ' / cover';
      }
      S.tab = tab; S.idx = idx; S.cur = c; S.consumed = []; S.last = -1;
      tabs.forEach(function (b, i) {
        var on = b.dataset.tab === tab;
        b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
        if (on) { card.style.setProperty('--at', i); card.dataset.tab = tab; $('[role="tabpanel"]', root).setAttribute('aria-labelledby', b.id); }
      });
      films.forEach(function (f) {
        var on = f.dataset.tab === tab;
        f.hidden = !on;
        if (!on) return;
        $$('.duo__thumb', f).forEach(function (t, i) {
          t.setAttribute('aria-pressed', String(i === idx));
          if (i === idx) f.scrollTo({ left: t.offsetLeft - (f.clientWidth - t.offsetWidth) / 2, behavior: calm || !old ? 'auto' : 'smooth' });
        });
        more(f);
      });
      capTitle.textContent = c.title; capTask.textContent = c.steps || c.split ? c.task : '';   // on the right the tab already names the benchmark
      if (speed) speed.textContent = c.speed;
      if (B) { B.hidden = sides.hidden = strips[1].hidden = !c.split; screen.classList.toggle('is-split', !!c.split); strips[0].parentNode.classList.toggle('is-split', !!c.split); }
      if (c.split) {
        setSrc(A, c.srcA, c.posterA, c.pos); setSrc(B, c.srcB, c.posterB, c.pos);
        buildStrip(strips[0], c.stepsA); buildStrip(strips[1], c.stepsB);
      } else {
        setSrc(A, c.src, c.poster, c.pos);
        if (c.steps) buildStrip(strips[0], c.steps);
      }
      if (rate) { rate.style.setProperty('--v', c.rate); $('b', rate).textContent = c.rate + '%'; }
      dots.innerHTML = '';
      c.cues.forEach(function (cue, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'duo__dot is-' + cue.kind;
        b.style.left = (cue.t / c.dur * 100) + '%';
        b.setAttribute('aria-label', cue.title); b.title = cue.title;
        b.addEventListener('click', function (e) { e.stopPropagation(); jump(i); });
        dots.appendChild(b);
      });
      sync(0); draw(); setPlay();
      if (old && !calm) {
        screen.style.setProperty('--from', dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)');
        [A, B].forEach(function (v) { if (v) { v.classList.remove('is-wiping'); void v.offsetWidth; v.classList.add('is-wiping'); } });
        enter(q('.duo__cap'), dir * 14, 0);
      }
    }
    function pick(tab, idx) { load(tab, idx); if (!calm) run(); }
    function step(by) { var n = DATA[S.tab].cases.length; pick(S.tab, (S.idx + by + n) % n); }

    /* filmstrip: it fades at the side that has more to scroll to */
    function more(f) {
      f.classList.toggle('is-more', f.scrollWidth - f.clientWidth - f.scrollLeft > 4);
      f.classList.toggle('is-past', f.scrollLeft > 4);
    }
    films.forEach(function (f) {
      f.addEventListener('scroll', function () { more(f); }, { passive: true });
      $$('.duo__thumb', f).forEach(function (t, i) {
        var c = DATA[f.dataset.tab].cases[i], img = $('img', t);
        t.title = c.title; t.setAttribute('aria-label', c.title + ', ' + c.task);
        if (c.pos) img.style.objectPosition = c.pos;
        t.addEventListener('click', function () { S.reel = false; pick(f.dataset.tab, i); });
      });
    });
    addEventListener('resize', function () { films.forEach(function (f) { if (!f.hidden) more(f); }); });

    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { if (b.dataset.tab !== S.tab) { S.reel = !!big; pick(b.dataset.tab, 0); } });
      b.addEventListener('keydown', function (e) {
        var to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        to = tabs[(to + tabs.length) % tabs.length]; to.focus(); to.click();
      });
    });

    playBtn.addEventListener('click', toggle);
    q('.duo__next').addEventListener('click', function () {
      if (big) { S.reel = false; step(1); return; }
      jump(Math.min((S.held ? S.last : cueAt(A.currentTime)) + 1, S.cur.cues.length - 1));
    });
    q('.duo__prev').addEventListener('click', function () {
      if (big) { S.reel = false; step(-1); return; }
      jump(Math.max(0, S.held ? S.last - 1 : cueAt(A.currentTime - 0.8)));
    });
    scrub.addEventListener('click', function (e) {
      var r = scrub.getBoundingClientRect();
      seek((e.clientX - r.left) / r.width * dur());
      if (!A.paused) loop();
    });
    scrub.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') seek(A.currentTime + 1);
      else if (e.key === 'ArrowLeft') seek(A.currentTime - 1);
      else if (e.key === ' ') toggle();
      else return;
      e.preventDefault();
    });
    if (go) go.addEventListener('click', resume);
    if (auto) {
      auto.setAttribute('aria-pressed', String(S.auto));
      auto.addEventListener('click', function () {
        S.auto = !S.auto;
        auto.setAttribute('aria-pressed', String(S.auto));
        if (!S.auto && S.held && !S.userPaused) resume();
      });
    }
    if (big) big.addEventListener('click', function () {
      var was = !A.paused;
      A.pause();
      openWatch(S.cur, A.currentTime, function () { if (was) run(); });
    });

    load(tabs[0].dataset.tab, 0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        S.inView = en[en.length - 1].isIntersecting;
        if (S.inView) { if (!S.userPaused && !S.held) { each(safePlay); loop(); } }
        else { if (S.held) hideCue(); each(function (v) { v.pause(); }); }
        setPlay();
      }, { threshold: 0.3 }).observe(stage);
    } else S.inView = true;
  }

  if ($('#duo-learn')) (function () {
    var V = 'static/videos/sim/', I = 'static/images/sim/';
    var T = function (rows) { return rows.map(function (r) { return { t: r[0], step: r[1], cls: r[2], msg: r[3] }; }); };
    var seq7 = ['1', '2', '3', '4', '5', '6', '7'];
    var LEARN = {
      retry: {
        cases: [
          { title: 'Passes on try 2', task: 'Tower of Hanoi, DexJoCo', pos: '50% 70%', video: 'mech-retry', dur: 12.0, speed: '4×',
            steps: seq7, init: ['is-ok', 'is-ok', 'is-run', '', '', '', ''], initMsg: 'm3_pick · running',
            track: T([[1.92, 2, 'is-retry', 'm3_pick · check failed → try 2'], [7.28, 2, 'is-ok', 'm3_pick · check passed on try 2'], [9.44, 2, 'is-ok', 'move 3 · checks passed'], [10.61, 3, 'is-run', 'm4_pick · running']]),
            cues: [
              { t: 1.92, kind: 'retry', pill: 'Check failed, no model call', title: 'The grasp missed, so Drill tries again in place' },
              { t: 7.28, kind: 'ok', pill: 'Recovered in place', title: 'Try 2 passes and the run carries on' }] },
          { title: 'A deeper grasp', task: 'Hand over the block, RoboTwin', video: 'case-rt-handover', dur: 9.4, speed: '2×',
            steps: ['pick', 'present', 'transfer', 'place'], init: ['is-run', '', '', ''], initMsg: 'pick · running',
            track: T([[2.93, 0, 'is-retry', 'pick · check failed → try 2 (pick_depth 0.036)'], [5.0, 0, 'is-ok', 'pick · check passed on try 2'], [5.05, 1, 'is-run', 'present · running'], [5.88, 1, 'is-ok', 'present · check passed'], [5.9, 2, 'is-run', 'transfer · running'], [7.6, 2, 'is-ok', 'transfer · check passed'], [7.62, 3, 'is-run', 'place · running'], [8.63, 3, 'is-ok', 'task check passed: success']]),
            cues: [
              { t: 2.93, kind: 'retry', pill: 'Check failed, no model call', title: 'Too shallow, so try 2 grasps 6 mm deeper' },
              { t: 5.0, kind: 'ok', pill: 'Recovered in place', title: 'The block is lifted and handed over' }] },
          { title: 'Released 7 mm higher', task: 'Mug into the microwave, LIBERO', video: 'case-lb-microwave', dur: 13.83, speed: '2×',
            steps: ['pickup', 'place', 'close'], init: ['is-run', '', ''], initMsg: 'pickup · running',
            track: T([[2.72, 0, 'is-ok', 'pickup · check passed'], [2.75, 1, 'is-run', 'place · running'], [5.72, 1, 'is-retry', 'place · check failed → try 2 (release_z 1.03)'], [10.12, 1, 'is-ok', 'place · check passed on try 2'], [10.15, 2, 'is-run', 'close · running'], [13.07, 2, 'is-ok', 'task check passed: success']]),
            cues: [
              { t: 5.72, kind: 'retry', pill: 'Check failed, no model call', title: 'It stopped short, so try 2 releases 7 mm higher' },
              { t: 10.12, kind: 'ok', pill: 'Recovered in place', title: 'The mug clears the rim and the door closes' }] },
          { title: 'When the tries run out', task: 'Tower of Hanoi, DexJoCo', pos: '50% 75%', video: 'mech-stop', dur: 10.7, speed: '8×',
            steps: seq7, init: ['is-ok', 'is-ok', 'is-ok', 'is-run', '', '', ''], initMsg: 'm4_pick · running',
            track: T([[1.64, 3, 'is-retry', 'm4_pick · check failed → try 2'], [4.19, 3, 'is-retry', 'm4_pick · check failed → try 3 (squeeze_gain 1.8)'], [6.75, 3, 'is-retry', 'm4_pick · check failed → try 4 (grasp_dz 0.014)'], [9.3, 3, 'is-no', 'm4_pick · tries ran out → the run stops at move 4']]),
            cues: [
              { t: 4.19, kind: 'retry', pill: 'A bounded sweep, no model call', title: 'Drill tries other grasp values before it spends a token' },
              { t: 9.3, kind: 'no', pill: 'Tries ran out, hand back to the agent', title: 'A real bug: the run stops at move 4' }] }
        ]
      },
      drill: {
        split: true,
        cases: [
          { title: 'Start at move 4', task: 'Tower of Hanoi, DexJoCo', pos: '30% 50%', videoA: 'mech-start', videoB: 'mech-saved', dur: 10.87, speed: '6×', mult: 6,
            stepsA: seq7, initA: ['', '', '', '', '', '', ''], initMsgA: 'survey · running',
            stepsB: seq7, initB: ['is-saved', 'is-saved', 'is-saved', 'is-run', '', '', ''], initMsgB: 'state after move 3 restored · m4_pick · running',
            trackA: T([[0.89, 0, 'is-run', 'm1_pick · running'], [4.91, 0, 'is-ok', 'move 1 · checks passed'], [5.68, 1, 'is-run', 'm2_pick · running'], [9.09, 1, 'is-ok', 'move 2 · checks passed']]),
            trackB: T([[4.91, 3, 'is-ok', 'move 4 · checks passed'], [5.68, 4, 'is-run', 'm5_pick · running'], [9.14, 4, 'is-ok', 'move 5 · checks passed']]),
            cues: [
              { t: 0.45, kind: 'drill', pill: 'Same layout, same robot time', title: 'Skip what already works and start at move 4' },
              { t: 4.91, kind: 'ok', pill: '29 s of robot time', title: 'Left has finished move 1, right has passed move 4' },
              { t: 9.14, kind: 'drill', pill: '55 s of robot time', title: 'Left replayed moves 1\u00a0and\u00a02, right worked on 4\u00a0and\u00a05' }] },
          { title: 'Three tries in the time of one', task: 'Mug and pudding, LIBERO', pos: '56% 50%', videoA: 'practice-lb-living6-from-start', videoB: 'practice-lb-living6-from-saved', dur: 12.43, speed: '3×', mult: 3,
            stepsA: ['mug', 'pudding'], initA: ['is-run', ''], initMsgA: 'place_mug · running',
            stepsB: ['mug', 'pudding'], initB: ['is-saved', 'is-run'], initMsgB: 'stage 1 state restored · try 1',
            trackA: T([[3.8, 0, 'is-ok', 'place_mug · check passed'], [3.8, 1, 'is-run', 'place_pudding · running'], [8.71, 1, 'is-retry', 'place_pudding · check failed → try 2'], [11.94, 1, 'is-no', 'mug knocked off the plate · run stopped']]),
            trackB: T([[5.13, 1, 'is-retry', 'try 1 failed → restore, try 2 (right 0.132)'], [9.54, 1, 'is-retry', 'try 2 failed → restore, try 3 (right 0.139)'], [11.94, 1, 'is-retry', 'same robot time: three tries of the failed step']]),
            cues: [
              { t: 0.45, kind: 'drill', pill: 'State after stage 1 restored', title: 'On the right the mug is already on the plate' },
              { t: 5.13, kind: 'retry', pill: 'Try 1 missed', title: 'The right run restores the state and starts try 2' },
              { t: 11.94, kind: 'drill', pill: 'Same robot time', title: 'One ruined run against three tries of the failed step' }] },
          { title: 'After a detector fix', task: 'Hang the mug, RoboTwin', pos: '30% 50%', videoA: 'practice-rt-hanging_mug-from-start', videoB: 'practice-rt-hanging_mug-from-saved', dur: 8.6, speed: '2×', mult: 2,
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
        cases: [
          { title: 'Seven moves on a new layout', task: 'Tower of Hanoi, DexJoCo', pos: '50% 65%', video: 'mech-whole', dur: 13.67, speed: '16×',
            steps: seq7, init: ['', '', '', '', '', '', ''], initMsg: 'survey · running',
            track: T([[0.33, 0, 'is-run', 'm1_pick · running'], [1.67, 0, 'is-ok', 'move 1 · checks passed'], [1.96, 1, 'is-run', 'm2_pick · running'], [3.24, 1, 'is-ok', 'move 2 · checks passed'], [3.53, 2, 'is-run', 'm3_pick · running'], [4.89, 2, 'is-ok', 'move 3 · checks passed'], [5.19, 3, 'is-run', 'm4_pick · running'], [6.65, 3, 'is-ok', 'move 4 · checks passed'], [6.94, 4, 'is-run', 'm5_pick · running'], [8.22, 4, 'is-ok', 'move 5 · checks passed'], [8.51, 5, 'is-run', 'm6_pick · running'], [9.81, 5, 'is-ok', 'move 6 · checks passed'], [10.1, 6, 'is-run', 'm7_pick · running'], [11.65, 6, 'is-ok', 'all 7 moves · every check passed']]),
            cues: [
              { t: 5.19, kind: 'drill', pill: 'A live composition test', title: 'Move 4 now runs after live moves 1 to 3' },
              { t: 6.65, kind: 'ok', pill: 'The fix holds in the flow', title: 'Move 4 passes in the full run' },
              { t: 11.65, kind: 'ok', pill: 'All 7 moves, no model call', title: 'It passes on a board pose it has not seen' }] },
          { title: 'One part of fourteen steps', task: 'Cook and pack, DexJoCo', pos: '50% 25%', video: 'mech-part', dur: 9.0, speed: '3×',
            steps: ['door', 'hot dog', 'close', 'start', 'box', 'basket'], init: ['is-run', 'is-skip', 'is-skip', 'is-skip', 'is-skip', 'is-skip'], initMsg: 'steps 1 to 3 of 14 · open_door · running',
            track: T([[7.58, 0, 'is-ok', 'open_door · check passed · state saved']]),
            cues: [
              { t: 0.45, kind: 'drill', pill: 'One part, practised alone', title: 'Only the door steps of the 14-step program run' },
              { t: 7.58, kind: 'ok', pill: 'State saved', title: 'The door passes and its end state is saved' }] },
          { title: 'Tries until it passes', task: 'Mug and pudding, LIBERO', video: 'practice-lb-living6-from-saved-all6', dur: 17.1, speed: '4×',
            steps: ['mug', 'pudding'], init: ['is-saved', 'is-run'], initMsg: 'stage 1 state restored · try 1',
            track: T([[3.85, 1, 'is-retry', 'try 1 failed (1 of 2) → try 2'], [7.16, 1, 'is-retry', 'try 2 failed (0 of 2) → try 3'], [9.73, 1, 'is-retry', 'try 3: the check passed, but the mug fell (1 of 2) → try 4, new release height'], [12.12, 1, 'is-ok', 'try 4 passed (2 of 2)'], [14.35, 1, 'is-ok', 'try 5 passed (2 of 2)'], [16.73, 1, 'is-ok', 'try 6 passed (2 of 2): the new values go into the program']]),
            cues: [
              { t: 9.73, kind: 'retry', pill: 'A side effect caught', title: 'Try 3 placed the pudding but knocked the mug over' },
              { t: 16.73, kind: 'ok', pill: 'Passes three times in a row', title: 'The fix goes into the frozen program' }] }
        ]
      }
    };
    Object.keys(LEARN).forEach(function (k) {
      LEARN[k].cases.forEach(function (c) {
        c.split = !!LEARN[k].split;
        if (c.split) { c.srcA = V + c.videoA + '.mp4'; c.srcB = V + c.videoB + '.mp4'; c.posterA = I + c.videoA + '.jpg'; c.posterB = I + c.videoB + '.jpg'; }
        else { c.src = V + c.video + '.mp4'; c.poster = I + c.video + '.jpg'; }
      });
    });
    half($('#duo-learn'), LEARN);

    // the highlights are listed in the page itself: one button per clip
    var SHOW = {}, show = $('#duo-show');
    $$('.duo__film', show).forEach(function (f) {
      var bench = $('.duo__tab[data-tab="' + f.dataset.tab + '"]', show).textContent.trim();
      SHOW[f.dataset.tab] = { cases: $$('.duo__thumb', f).map(function (t) {
        return { title: t.dataset.name, task: bench, src: t.dataset.src, poster: $('img', t).getAttribute('src'), rate: +t.dataset.rate, full: t.dataset.full, pos: t.dataset.pos, cues: [] };
      }) };
    });
    half(show, SHOW);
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

  /* ── Large clip: "Enlarge" opens the clip on screen in a dialog, from the same moment ── */
  function openWatch(clip, time, done) {
    var watch = $('#watch'), vid = $('#watch-video');
    if (!watch.showModal) { window.open(clip.src, '_blank'); done(); return; }
    vid.poster = clip.poster;
    vid.src = clip.src;
    vid.currentTime = time;
    $('#watch-cap').textContent = clip.full;
    watch.showModal();
    var p = vid.play(); if (p && p.catch) p.catch(function () {});
    watch.addEventListener('close', function () { vid.pause(); vid.removeAttribute('src'); vid.load(); done(); }, { once: true });
  }
  var watchBox = $('#watch');
  if (watchBox) watchBox.addEventListener('click', function (e) { if (e.target === watchBox) watchBox.close(); });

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
    // by-task charts: pointing at a task (or tapping it) shows the prior work behind its grey bar, with the
    // paper's own icon or its first author's first affiliation
    var ICON = {
      'RAX': 'prior/rax.svg', 'SelfWAM': 'prior/selfwam.svg', 'MotuBrain': 'prior/motubrain.webp', 'AIM': 'prior/aim.webp',
      'G0.5': 'prior/g05.webp', 'HoloBrain-0': 'prior/holobrain.webp',
      'ImageWAM': 'affil/sjtu.png', 'Fast-WAM': 'affil/tsinghua.png', 'X-WAM': 'affil/tsinghua.png'
    };
    Object.keys(ICON).forEach(function (k) { var m = new Image(); m.alt = ''; m.src = 'static/images/' + ICON[k]; ICON[k] = m; });
    var tip = document.createElement('div');
    tip.className = 'vs__tip'; tip.setAttribute('aria-hidden', 'true'); box.appendChild(tip);
    var hideTip = function () { tip.classList.remove('is-on'); };
    var showTip = function (li) {
      var who = $('em', li).textContent, name = document.createElement('span');
      name.textContent = who; tip.textContent = '';
      if (ICON[who]) tip.appendChild(ICON[who]);
      tip.appendChild(name);
      var o = box.getBoundingClientRect(), w = tip.offsetWidth;
      // the bars may still be growing, so the card sits above where the taller one will end, value included
      var tall = Math.max.apply(null, $$('i', li).map(function (b) { return +b.style.getPropertyValue('--v'); }));
      var top = $('div', li).getBoundingClientRect().bottom - parseFloat(getComputedStyle(li).getPropertyValue('--h')) * tall / 100 - 18;
      var g = $('i', li).getBoundingClientRect(), mid = g.left + g.width / 2 - o.left, left = Math.max(10, Math.min(o.width - w - 10, mid - w / 2));
      tip.style.left = left + 'px';
      tip.style.top = (top - o.top - tip.offsetHeight - 11) + 'px';
      tip.style.setProperty('--arrow', Math.max(14, Math.min(w - 14, mid - left)) + 'px');
      tip.classList.add('is-on');
    };
    $$('.vs__plot li', box).forEach(function (li) {
      if (!$('em', li)) return;
      li.addEventListener('mouseenter', function () { showTip(li); });
      li.addEventListener('mouseleave', hideTip);
      li.addEventListener('click', function () { showTip(li); });
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.vs__plot li')) hideTip(); });
    panels.forEach(function (p) { more(p); p.addEventListener('scroll', function () { more(p); hideTip(); }, { passive: true }); });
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

  /* ── Experiments, learning cost: the bars grow row after row the first time the chart is on screen ── */
  var cost = $('.cost');
  if (cost && !calm && 'IntersectionObserver' in window) {
    var costSeen = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { cost.classList.add('is-in'); costSeen.disconnect(); }
    }, { threshold: 0.3 });
    costSeen.observe(cost);
  } else if (cost) cost.classList.add('is-in');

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
      var before = -1;
      sp.targets.forEach(function (el, i) {
        if (!el) return;
        var robot = el.classList.contains('bot');
        if (robot && !el.classList.contains('is-on')) return;   // a closed robot is not being read
        var top = el.getBoundingClientRect().top;
        // a subtitle right under its section's title waits until that title has scrolled away; the open robot does not
        if (top <= line && (robot || !(before > 40 && top - before < 120))) here = i;
        before = top;
      });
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
