/* Piezas compartidas por los dos juegos: lienzo escalado, bucle y sonido. */
(function () {
  const R = (window.Regalo = window.Regalo || {});
  R.games = R.games || {};
  R.muted = false;
  // ?timer mueve el bucle con setTimeout (útil si la pestaña no está visible).
  R.forceTimer = /[?&]timer\b/.test(location.search);

  R.stage = function (canvas, W, H) {
    const ctx = canvas.getContext('2d');

    function fit() {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    }
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);

    function pos(ev) {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - r.left) * W) / r.width,
        y: ((ev.clientY - r.top) * H) / r.height,
      };
    }

    function loop(fn) {
      let alive = true;
      let handle = 0;
      let last = performance.now();
      const next = () => {
        handle = R.forceTimer ? setTimeout(() => tick(performance.now()), 16) : requestAnimationFrame(tick);
      };
      function tick(now) {
        if (!alive) return;
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        fn(dt);
        next();
      }
      next();
      return function stop() {
        alive = false;
        if (R.forceTimer) clearTimeout(handle);
        else cancelAnimationFrame(handle);
      };
    }

    return { ctx, pos, loop, destroy: () => ro.disconnect() };
  };

  /* ---------- sonido ---------- */
  let ac = null;

  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!ac || R.muted) return;
    const t0 = ac.currentTime + (delay || 0);
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.06, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!ac || R.muted) return;
    const n = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq || 3000;
    const g = ac.createGain();
    g.gain.value = vol || 0.05;
    src.connect(f).connect(g).connect(ac.destination);
    src.start();
  }

  R.sfx = {
    unlock() {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') ac.resume();
      } catch (e) {
        ac = null;
      }
    },
    scrub: () => noise(0.09, 0.05, 3400),
    splash: () => noise(0.12, 0.06, 1100),
    pop: () => tone(540, 0.09, 'triangle', 0.08, 0, 220),
    tick: () => tone(900, 0.04, 'square', 0.025),
    good: () => tone(680, 0.09, 'triangle', 0.07),
    perfect: () => {
      tone(780, 0.08, 'triangle', 0.07);
      tone(1170, 0.1, 'triangle', 0.05, 0.06);
    },
    bad: () => tone(170, 0.2, 'sawtooth', 0.05, 0, 90),
    sparkle: () => tone(1500, 0.12, 'sine', 0.04, 0, 2200),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.08, i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.24, 'triangle', 0.07, i * 0.16)),
  };

  R.fmt = function (s) {
    const m = Math.floor(s / 60);
    const r = s - m * 60;
    return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
  };
})();
