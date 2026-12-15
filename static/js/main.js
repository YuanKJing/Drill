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
  if (wm && !calm && wm.animate) {
    var strokes = $$('.s', wm);
    var dots = $$('.dot', wm);
    var tok = $('.tok', wm);
    var introUntil = Date.now() + 4600;
    var inView = true;
    var turn = 0;

    wmBtn.addEventListener('click', function () {
      wm.classList.add('is-reset');
      void wm.getBoundingClientRect();
      wm.classList.remove('is-reset');
      introUntil = Date.now() + 4600;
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

  /* ── Tabs (robot, mechanism, example, benchmark): one panel of each tab list is shown ── */
  function select(tab) {
    $$('[role="tab"]', tab.parentNode).forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  }
  $$('[role="tablist"]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        var step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        var next = tabs[(i + step + tabs.length) % tabs.length];
        select(next); next.focus();
      });
    });
  });
  // a link to a panel (from the wall, or #sim-libero in the address) opens it and every panel around it
  function showPanel(el) {
    for (; el; el = el.parentElement) {
      if (el.getAttribute && el.getAttribute('role') === 'tabpanel') {
        var tab = $('[aria-controls="' + el.id + '"]');
        if (tab) select(tab);
      }
    }
  }
  var fromHash = function () { var el = location.hash && document.getElementById(location.hash.slice(1)); if (el) showPanel(el); };
  window.addEventListener('hashchange', fromHash);
  fromHash();

  /* ── Video wall: the 8× clips load and loop only while the wall is on screen.
        A real-robot tile opens its full clip in the player (or jumps to Local retry). ── */
  var wall = $('#wall');
  if (wall) {
    var wallVids = $$('video', wall);
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var wallSeen = false;
    var wallOn = function (on) {
      wallVids.forEach(function (v) {
        // tiles hidden at this width (outer rings on small screens) are never loaded
        if (!on || !v.offsetParent) { v.pause(); return; }
        if (!v.getAttribute('src')) { v.src = v.dataset.src; v.preload = 'auto'; }
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      });
    };
    var wallResize;
    window.addEventListener('resize', function () {
      clearTimeout(wallResize);
      wallResize = setTimeout(function () { if (wallSeen && !still) wallOn(true); }, 250);
    });
    wall.classList.add('js');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          wallSeen = e.isIntersecting;
          if (e.isIntersecting) wall.classList.add('is-in');
          if (!still) wallOn(e.isIntersecting);
        });
      }, { threshold: 0.1 }).observe(wall);
    } else {
      wall.classList.add('is-in');
      if (!still) wallOn(true);
    }
    $$('button.wt__cap', wall).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var to = btn.dataset.open;
        var how = still ? 'auto' : 'smooth';
        if (to.charAt(0) === '#') { showPanel($(to)); $(to).scrollIntoView({ behavior: how, block: 'start' }); return; }
        var tile = $('.tile__btn[data-src="' + to + '"]');  // a simulation tile opens its gallery clip
        if (tile) { tile.click(); return; }
        var clip = $('.clip[data-src="' + to + '"]');
        if (!clip) return;
        showPanel(clip);
        $('#demos').scrollIntoView({ behavior: how, block: 'start' });
        if (!clip.classList.contains('is-on')) clip.click();
        else if (player && player.paused) playPlayer();
      });
    });
  }

  /* ── Clips with a step bar or a tag: loop silently while on screen (a hidden tab is never on screen) ── */
  var retryClips = $$('.rcard video');
  if (retryClips.length && 'IntersectionObserver' in window &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { var p = e.target.play(); if (p && p.catch) p.catch(function () {}); }
        else e.target.pause();
      });
    }, { threshold: 0.35 });
    retryClips.forEach(function (v) { seen.observe(v); });
  } else {
    retryClips.forEach(function (v) { v.controls = true; });
  }

  /* ── Simulation clips: the step bar under a clip follows the clip's time ── */
  $$('.steps[data-track]').forEach(function (box) {
    var video = $('video', box.parentNode), chips = $$('li', box), msg = $('.steps__msg', box);
    if (!video || !msg) return;
    var track = JSON.parse(box.dataset.track), text0 = msg.textContent;
    var first = chips.map(function (c) { return c.className; });
    var draw = function () {
      var t = video.currentTime, state = first.slice(), text = text0;
      track.forEach(function (e) { if (t >= e[0]) { state[e[1]] = e[2]; if (e[3]) text = e[3]; } });
      chips.forEach(function (c, i) { if (c.className !== state[i]) c.className = state[i]; });
      if (msg.textContent !== text) msg.textContent = text;
    };
    ['timeupdate', 'seeked', 'play'].forEach(function (n) { video.addEventListener(n, draw); });
  });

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

  /* ── Copy BibTeX ── */
  var copyBtn = $('#bib-copy');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var text = $('#bibtex').textContent;
      var done = function () {
        copyBtn.textContent = 'Copied';
        setTimeout(function () { copyBtn.textContent = 'Copy BibTeX'; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { copyBtn.textContent = 'Select the text to copy'; });
      } else {
        var r = document.createRange(); r.selectNodeContents($('#bibtex'));
        var s = getSelection(); s.removeAllRanges(); s.addRange(r);
        try { document.execCommand('copy'); done(); } catch (e) { copyBtn.textContent = 'Select the text to copy'; }
      }
    });
  }

  /* ── Mark the current section in the contents rail and the top bar ── */
  var spies = [$$('.toc a'), $$('.bar__nav a')].filter(function (l) { return l.length; }).map(function (links) {
    return { links: links, targets: links.map(function (l) { return document.getElementById(l.getAttribute('href').slice(1)); }) };
  });
  if (spies.length) {
    var mark = function () {
      var line = window.innerHeight * 0.35;
      spies.forEach(function (sp) {
        var here = -1;
        sp.targets.forEach(function (el, i) { if (el && el.getBoundingClientRect().top <= line) here = i; });
        sp.links.forEach(function (l, i) { l.classList.toggle('is-here', i === here); });
      });
    };
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; mark(); });
    }, { passive: true });
    mark();
  }
})();
