/*
  Home intro. Plays once per browser session.
  "figueron." sits centred on a blank screen with its dot breathing, then glides
  into the element marked [data-mark] while the page reveals itself.

  Page contract:
    <html data-boot data-intro-size="72">           data-boot is set by an inline head script
    [data-mark]      the wordmark the intro lands on (inline-block, line-height: 1)
    [data-reveal]    elements revealed in document order after the glide
    .boot > .boot__ink + .boot__word                the overlay
*/
(function () {
  var root = document.documentElement;
  var boot = document.querySelector('.boot');
  var mark = document.querySelector('[data-mark]');
  var reveals = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var done = false;
  var slow = /[?&]slow\b/.test(location.search) ? 5 : 1; /* ?slow to inspect the glide */

  function reveal(startDelay) {
    reveals.forEach(function (el, i) {
      el.style.setProperty('--d', (startDelay + i * 70) + 'ms');
      el.classList.add('is-in');
      el.addEventListener('transitionend', function (e) {
        if (e.propertyName === 'clip-path') { el.classList.add('is-done'); }
      });
    });
  }

  function finish() {
    if (done) { return; }
    done = true;
    root.removeAttribute('data-boot');
    try { sessionStorage.setItem('fig-intro', '1'); } catch (e) {}
    if (boot) { boot.remove(); }
  }

  if (!root.hasAttribute('data-boot') || !boot || !mark || reduce) {
    finish();
    reveal(0);
    return;
  }

  var word = boot.querySelector('.boot__word');
  var ink = boot.querySelector('.boot__ink');

  function start() {
    var cs = getComputedStyle(mark);
    var tSize = parseFloat(cs.fontSize);
    var introSize = parseFloat(root.getAttribute('data-intro-size')) || 72;
    if (innerWidth < 600) { introSize = Math.min(introSize, innerWidth * 0.14); }
    var F = Math.max(tSize, introSize);
    var ls = parseFloat(cs.letterSpacing);

    word.style.fontFamily = cs.fontFamily;
    word.style.fontWeight = cs.fontWeight;
    word.style.fontStretch = cs.fontStretch;
    word.style.fontStyle = cs.fontStyle;
    word.style.fontVariationSettings = cs.fontVariationSettings;
    word.style.textTransform = cs.textTransform;
    word.style.letterSpacing = (isNaN(ls) ? 0 : ls / tSize) + 'em';
    word.style.fontSize = F + 'px';
    word.style.color = root.getAttribute('data-intro-ink') || cs.color;

    var w = word.offsetWidth;
    var h = word.offsetHeight;
    var s1 = introSize / F;
    var s2 = tSize / F;
    var x1 = (innerWidth - w * s1) / 2;
    var y1 = (innerHeight - h * s1) / 2 - innerHeight * 0.03;
    var from = 'translate(' + x1 + 'px,' + y1 + 'px) scale(' + s1 + ')';
    word.style.transform = from;
    word.style.opacity = '1';

    setTimeout(function () {
      if (done) { return; }
      var r = mark.getBoundingClientRect();
      var to = 'translate(' + r.left + 'px,' + r.top + 'px) scale(' + s2 + ')';
      boot.classList.add('is-gliding');
      var glide = word.animate(
        [{ transform: from }, { transform: to }],
        { duration: 1050 * slow, easing: 'cubic-bezier(.7,0,.16,1)', fill: 'forwards' }
      );
      ink.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: 650 * slow, delay: 420 * slow, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }
      );
      reveal(620 * slow);
      glide.onfinish = finish;
    }, 950 * slow);
  }

  boot.addEventListener('click', function () { finish(); reveal(0); });

  var started = false;
  function go() { if (!started) { started = true; requestAnimationFrame(start); } }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(go);
    setTimeout(go, 1400);
  } else {
    go();
  }
})();
