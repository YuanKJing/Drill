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
      pausePair();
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
    player.addEventListener('play', function () { pausePair(); });
  }

  /* ── Local retry clips: loop silently while on screen ── */
  var retryClips = $$('.retry video');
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

  /* ── Rollout layout and test layout, side by side ── */
  var a = $('#pair-a'), b = $('#pair-b');
  var playBtn = $('#pair-play');
  var pairSpeedBtns = $$('#pair-speed button');
  var pairSpeed = 4;
  var clock = $('#pair-clock');

  function fmt(t) {
    t = Math.max(0, Math.floor(t || 0));
    return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
  }
  function pairPlaying() { return a && b && (!a.paused || !b.paused); }
  function pausePair() {
    if (!a || !b) return;
    a.pause(); b.pause();
  }
  function playPair() {
    if (player) player.pause();
    [a, b].forEach(function (v) {
      if (v.ended) v.currentTime = 0;
      v.playbackRate = pairSpeed;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
  }
  function syncLabel() {
    if (playBtn) playBtn.textContent = pairPlaying() ? 'Pause both' : 'Play both';
  }
  if (a && b) {
    playBtn.addEventListener('click', function () { if (pairPlaying()) pausePair(); else playPair(); });
    $('#pair-restart').addEventListener('click', function () {
      a.currentTime = 0; b.currentTime = 0;
      playPair();
    });
    [a, b].forEach(function (v) {
      v.addEventListener('click', function () { if (pairPlaying()) pausePair(); else playPair(); });
      v.addEventListener('play', syncLabel);
      v.addEventListener('pause', syncLabel);
      v.addEventListener('ended', syncLabel);
      v.addEventListener('loadedmetadata', function () { v.playbackRate = pairSpeed; });
    });
    var seek = $('#pair-seek');
    var scrubbing = false;
    function longest() { return Math.max(a.duration || 0, b.duration || 0) || +seek.max; }
    function showTime(t) { if (clock) clock.textContent = fmt(t) + ' / ' + fmt(longest()); }
    function seekBoth(t) {
      [a, b].forEach(function (v) {
        if (v.readyState === 0) { v.preload = 'auto'; v.load(); v.addEventListener('loadedmetadata', function once() { v.removeEventListener('loadedmetadata', once); v.currentTime = Math.min(t, v.duration - 0.05); }); }
        else v.currentTime = Math.min(t, (v.duration || t) - 0.05);
      });
    }
    [a, b].forEach(function (v) {
      v.addEventListener('loadedmetadata', function () { seek.max = longest().toFixed(1); });
      v.addEventListener('timeupdate', function () {
        if (scrubbing) return;
        var t = Math.max(a.currentTime || 0, b.currentTime || 0);
        seek.value = t; showTime(t);
      });
    });
    seek.addEventListener('input', function () { scrubbing = true; showTime(+seek.value); seekBoth(+seek.value); });
    seek.addEventListener('change', function () { scrubbing = false; });
    pairSpeedBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        pairSpeed = +btn.dataset.speed;
        a.playbackRate = pairSpeed; b.playbackRate = pairSpeed;
        setSpeed(pairSpeedBtns, pairSpeed);
      });
    });
  }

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

  /* ── Mark the current section in the contents rail ── */
  var links = $$('.toc a');
  if (links.length) {
    var targets = links.map(function (l) { return document.getElementById(l.getAttribute('href').slice(1)); });
    var mark = function () {
      var line = window.innerHeight * 0.35, here = 0;
      targets.forEach(function (el, i) { if (el && el.getBoundingClientRect().top <= line) here = i; });
      links.forEach(function (l, i) { l.classList.toggle('is-here', i === here); });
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
