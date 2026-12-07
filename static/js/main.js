/* Drill project page: no dependencies. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ── Which move failed? (Fig. 3a: seconds until the failed move is attempted again) ── */
  var RETRY = {
    2: { replay: 70, drill: 39, ratio: '1.8×' },
    3: { replay: 99, drill: 38, ratio: '2.6×' },
    4: { replay: 136, drill: 43, ratio: '3.1×' },
    5: { replay: 220, drill: 34, ratio: '6.5×' },
    6: { replay: 342, drill: 41, ratio: '8.4×' },
    7: { replay: 408, drill: 40, ratio: '10.3×' }
  };
  var MAX = 408;
  var cells = $$('#retry-strip .cell');

  function showMove(k) {
    var d = RETRY[k];
    if (!d) return;
    cells.forEach(function (cell, i) {
      var n = i + 1;
      cell.style.setProperty('--i', i);
      cell.classList.toggle('is-replay', n < k);
      cell.classList.toggle('is-drill', n === k);
    });
    $('#fill-replay').style.width = (d.replay / MAX * 100) + '%';
    $('#fill-drill').style.width = (d.drill / MAX * 100) + '%';
    $('#val-replay').textContent = d.replay + ' s';
    $('#val-drill').textContent = d.drill + ' s';
    $('#val-ratio').textContent = d.ratio;
    $('#val-text').textContent = 'sooner back at move ' + k + ', with ' +
      (k === 2 ? 'move 1' : 'moves 1 to ' + (k - 1)) + ' not replayed.';
  }
  if (cells.length) {
    $('#retry-strip').addEventListener('change', function (e) { showMove(+e.target.value); });
    // Let the first paint land with empty bars, then fill them once.
    requestAnimationFrame(function () { requestAnimationFrame(function () { showMove(7); }); });
  }

  /* ── Player and playlist ── */
  var player = $('#player');
  var clips = $$('.clip');
  var speedBtns = $$('.player .speed button');
  var speed = 1;

  function setSpeed(group, v) {
    group.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.speed === v)); });
  }
  speedBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      speed = +b.dataset.speed;
      player.playbackRate = speed;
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
      player.poster = clip.dataset.poster;
      player.src = clip.dataset.src;
      player.playbackRate = speed;
      $('#clip-title').textContent = clip.dataset.title;
      $('#clip-text').textContent = clip.dataset.text;
      pausePair();
      var p = player.play();
      if (p && p.catch) p.catch(function () {});
    });
  });
  if (player) {
    player.addEventListener('loadedmetadata', function () { player.playbackRate = speed; });
    player.addEventListener('play', function () { pausePair(); });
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
    a.addEventListener('timeupdate', function () {
      if (clock && a.duration) clock.textContent = fmt(a.currentTime) + ' / ' + fmt(a.duration);
    });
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

  /* ── Mark the current section in the top bar ── */
  var links = $$('.bar__nav a');
  if ('IntersectionObserver' in window && links.length) {
    var byId = {};
    links.forEach(function (l) { byId[l.getAttribute('href').slice(1)] = l; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) { l.classList.remove('is-here'); });
        if (byId[en.target.id]) byId[en.target.id].classList.add('is-here');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }
})();
