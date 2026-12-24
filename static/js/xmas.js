/* Christmas: click the robot to see it come in again, with a puff of snow; it rests while out of sight */
(function () {
  var x = document.getElementById('xmas');
  if (!x || matchMedia('(prefers-reduced-motion: reduce)').matches || !x.animate) return;
  var flake = x.querySelector('.xmas__snow svg');

  function puff() {
    var box = document.createElement('span'), R = x.offsetWidth;
    box.className = 'xmas__burst';
    for (var i = 0; i < 18; i++) {
      var f = flake.cloneNode(true), a = i / 18 * 2 * Math.PI + Math.random() * .3, r = R * (.42 + Math.random() * .3), s = 10 + Math.random() * 12;
      f.style.cssText = 'position:absolute;width:' + s + 'px;height:' + s + 'px;margin:' + -s / 2 + 'px';
      box.appendChild(f);
      f.animate([
        { transform: 'scale(0)', opacity: 1, easing: 'cubic-bezier(.1,.8,.4,1)' },
        { transform: 'translate(' + r * Math.cos(a) + 'px,' + r * Math.sin(a) + 'px) rotate(160deg)', opacity: 1, offset: .5, easing: 'ease-in' },
        { transform: 'translate(' + r * 1.08 * Math.cos(a) + 'px,' + (r * Math.sin(a) + R * .34) + 'px) rotate(260deg)', opacity: 0 }
      ], { duration: 1500 + Math.random() * 500, fill: 'both' });
    }
    x.appendChild(box);
    setTimeout(function () { box.remove(); }, 2100);
  }

  x.addEventListener('click', function () {
    x.classList.add('is-reset');
    void x.offsetWidth;
    x.classList.remove('is-reset');
    x.classList.add('is-again');
    puff();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { x.classList.toggle('is-off', !e[e.length - 1].isIntersecting); }).observe(x);
  }
})();
