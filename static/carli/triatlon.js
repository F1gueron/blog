/* Triatlón de bolsillo: natación, T1, bici, T2 y carrera contra Elsa Pena, dorsal 112. */
(function () {
  const R = window.Regalo;
  const W = 360, H = 600;
  const TOP = 64;        // alto del marcador
  const HORIZON = 236;
  const GROUND = 304;    // donde pisa la atleta
  const CTRL = 340;      // empieza la zona de botones
  const AX = 128;        // x de la atleta
  const RIVAL = 72;      // tiempo de Elsa Pena (dorsal 112), en segundos
  const ZONE_W = 0.27;
  const ZOOM = 1.4;      // tamaño de la atleta en tierra

  const PHASES = [
    { id: 'swim', name: 'Natación', split: 12, how: ['Alterna izquierda y derecha.', 'Repetir brazo es tragar agua.'] },
    { id: 't1', name: 'T1', split: 5, how: ['Prepárate para la bici.', 'Tú ya sabes qué va lo último.'] },
    { id: 'bike', name: 'Ciclismo', split: 28, how: ['Mantén pulsado para dar vatios.', 'La aguja, dentro de la zona verde.'] },
    { id: 't2', name: 'T2', split: 5, how: ['A por las zapatillas.', 'Tú ya sabes qué va lo primero.'] },
    { id: 'run', name: 'Carrera', split: 22, how: ['Toca justo cuando el aro', 'coincida con el círculo.'] },
  ];
  const C = {
    ink: '#1c1a17', paper: '#f3ecdf', coral: '#e8553a', teal: '#0f6b62', sky: '#cfe6f5',
    far: '#a9c6da', water: '#3f8fc9', waterDark: '#2f76ad', sun: '#f2c94c', green: '#58b368',
    grass: '#a5d08c', road: '#55545a', carpet: '#2e6fb7', skin: '#eec3a0', hair: '#5b3a23', grey: '#8d8a84',
  };
  const ITEMS = {
    t1: [
      { id: 'neo', l: ['Neopreno', 'fuera'] },
      { id: 'casco', l: ['Casco', 'abrochado'] },
      { id: 'dorsal', l: ['Dorsal', 'puesto'] },
      { id: 'bici', l: ['Coger', 'la bici'] },
    ],
    t2: [
      { id: 'bici', l: ['Bici', 'al rack'] },
      { id: 'casco', l: ['Casco', 'fuera'] },
      { id: 'zapas', l: ['Zapatillas', 'de correr'] },
      { id: 'visera', l: ['Visera', 'y gel'] },
    ],
  };
  const GRID = [
    { x: 20, y: 384, w: 154, h: 86 }, { x: 186, y: 384, w: 154, h: 86 },
    { x: 20, y: 482, w: 154, h: 86 }, { x: 186, y: 482, w: 154, h: 86 },
  ];

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Skyline fijo (generador con semilla para que no cambie entre partidas).
  const SKY = [];
  let SKY_W = 0;
  (function () {
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let x = 0;
    while (x < 760) {
      const w = 16 + rnd() * 26;
      const h = 26 + rnd() * 84;
      SKY.push({ x, w, h, spire: rnd() < 0.2, step: rnd() < 0.35 });
      x += w + 2;
    }
    SKY_W = x;
  })();

  function zoneCenter(t) {
    return 0.5 + 0.26 * Math.sin(t * 0.85 + 0.6) + 0.1 * Math.sin(t * 2.1);
  }

  // Brazo o pierna de dos tramos entre a y b; bend elige hacia dónde dobla.
  function limb(ctx, ax, ay, bx, by, l1, l2, bend) {
    let dx = bx - ax, dy = by - ay;
    let d = Math.hypot(dx, dy) || 0.001;
    const max = l1 + l2 - 0.01;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    const a = Math.atan2(dy, dx);
    const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + Math.cos(a + bend * A) * l1, ay + Math.sin(a + bend * A) * l1);
    ctx.lineTo(ax + dx, ay + dy);
    ctx.stroke();
    return { kx: ax + Math.cos(a + bend * A) * l1, ky: ay + Math.sin(a + bend * A) * l1, ex: ax + dx, ey: ay + dy };
  }

  function start(canvas, opts) {
    const stage = R.stage(canvas, W, H);
    const ctx = stage.ctx;
    const S = {
      t: 0, i: 0, intro: 2.1, clock: 0, frac: 0, scroll: 0, vis: 0, shake: 0,
      done: false, won: false, over: 0, reported: false, msg: null, parts: [],
      look: { wetsuit: true, cap: true, helmet: false, glasses: false, bib: false, visor: false },
    };
    let P = null;

    function shuffled(list) {
      const a = list.map((it) => ({ id: it.id, l: it.l, done: false }));
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    function enter(i) {
      S.i = i;
      S.frac = 0;
      S.intro = i === 0 ? 2.4 : 1.9;
      const id = PHASES[i].id;
      if (id === 'swim') P = { id, strokes: 0, need: 36, last: null, stun: 0, arm: 0 };
      else if (id === 'bike') P = { id, p: 0.15, down: new Set(), key: false, t: 0, inZone: false, crank: 0 };
      else if (id === 'run') P = { id, hits: 0, need: 16, r: 130, wait: 0.3, cycle: 0, fb: null };
      else P = { id, items: shuffled(ITEMS[id]), leave: -1 };
    }
    enter(0);

    function say(text, color, secs) {
      S.msg = { text, color: color || C.ink, t: secs || 1.1, max: secs || 1.1 };
    }
    function advance() {
      if (S.i < PHASES.length - 1) enter(S.i + 1);
      else finish();
    }
    function finish() {
      S.done = true;
      S.frac = 1;
      if (P.fb) P.fb = null;
      S.won = S.clock <= RIVAL;
      S.won ? R.sfx.win() : R.sfx.lose();
      for (let k = 0; k < 70; k++) {
        S.parts.push({
          x: rand(40, 320), y: rand(60, 150), vx: rand(-40, 40), vy: rand(20, 120),
          c: [C.coral, C.sun, C.teal, C.paper][k % 4], life: rand(1.2, 2.4), rot: rand(0, 6), s: rand(4, 8),
        });
      }
    }

    /* ---------- acciones ---------- */
    function stroke(side) {
      if (P.stun > 0) return;
      if (side === P.last) {
        P.stun = 0.45;
        S.shake = 0.3;
        say('¡Glup! Mismo brazo', C.coral);
        R.sfx.bad();
        return;
      }
      P.last = side;
      P.strokes++;
      S.vis += 34;
      R.sfx.splash();
      S.frac = P.strokes / P.need;
      if (P.strokes >= P.need) advance();
    }

    function tapItem(k) {
      const it = P.items[k];
      if (!it || it.done || P.leave >= 0) return;
      const done = (id) => P.items.find((x) => x.id === id).done;
      let fault = null;
      if (P.id === 't1' && it.id === 'bici' && P.items.some((x) => x.id !== 'bici' && !x.done)) {
        fault = done('casco') ? 'La bici es lo último, te dejas algo' : 'Casco abrochado antes de tocar la bici';
      }
      if (P.id === 't2' && it.id !== 'bici' && !done('bici')) {
        fault = it.id === 'casco' ? 'El casco no se quita hasta colgar la bici' : 'Primero, la bici al rack';
      }
      if (fault) {
        S.clock += 2;
        S.shake = 0.35;
        say('+2 s · ' + fault, C.coral, 2);
        R.sfx.bad();
        return;
      }
      it.done = true;
      R.sfx.good();
      if (it.id === 'neo') { S.look.wetsuit = false; S.look.cap = false; }
      if (it.id === 'casco') { S.look.helmet = P.id === 't1'; S.look.glasses = true; }
      if (it.id === 'dorsal') S.look.bib = true;
      if (it.id === 'visera') S.look.visor = true;
      S.frac = P.items.filter((x) => x.done).length / P.items.length;
      if (S.frac >= 1) P.leave = 0.3;
    }

    function runTap() {
      if (P.wait > 0) return;
      const d = Math.abs(P.r - 46);
      if (d <= 5) { P.hits += 1.5; S.vis += 120; P.fb = { text: '¡Perfecta!', c: C.teal, t: 0.5 }; R.sfx.perfect(); }
      else if (d <= 14) { P.hits += 1; S.vis += 90; P.fb = { text: 'Bien', c: C.ink, t: 0.5 }; R.sfx.good(); }
      else { S.vis *= 0.4; S.shake = 0.25; P.fb = { text: P.r > 46 ? 'Pronto' : 'Tarde', c: C.coral, t: 0.5 }; R.sfx.bad(); }
      P.r = 130;
      P.wait = 0.1;
      S.frac = Math.min(1, P.hits / P.need);
      if (S.frac >= 1) advance();
    }

    /* ---------- entrada ---------- */
    function onDown(ev) {
      ev.preventDefault();
      if (S.done) return;
      const p = stage.pos(ev);
      if (P.id === 'bike' && p.y > CTRL) P.down.add(ev.pointerId);
      if (S.intro > 0) return;
      if (p.y < CTRL) return;
      if (P.id === 'swim') stroke(p.x < 180 ? 'L' : 'R');
      else if (P.id === 'run') runTap();
      else if (P.id === 't1' || P.id === 't2') {
        const k = GRID.findIndex((g) => p.x >= g.x && p.x <= g.x + g.w && p.y >= g.y && p.y <= g.y + g.h);
        if (k >= 0) tapItem(k);
      }
    }
    function onUp(ev) {
      if (P && P.id === 'bike') P.down.delete(ev.pointerId);
    }
    function onKey(ev) {
      if (S.done || ev.repeat && ev.type === 'keydown' && ev.key !== ' ') return;
      const k = ev.key;
      const down = ev.type === 'keydown';
      if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) ev.preventDefault();
      if (P.id === 'bike' && k === ' ') { P.key = down; return; }
      if (!down || ev.repeat || S.intro > 0) return;
      if (P.id === 'swim') {
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') stroke('L');
        if (k === 'ArrowRight' || k === 'd' || k === 'D') stroke('R');
      } else if (P.id === 'run') {
        if (k === ' ') runTap();
      } else if (P.id === 't1' || P.id === 't2') {
        if (k >= '1' && k <= '4') tapItem(+k - 1);
      }
    }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onUp);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);

    /* ---------- lógica ---------- */
    function update(dt) {
      S.t += dt;
      S.shake = Math.max(0, S.shake - dt);
      if (S.msg && (S.msg.t -= dt) <= 0) S.msg = null;
      for (let i = S.parts.length - 1; i >= 0; i--) {
        const p = S.parts[i];
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += 4 * dt;
        if (p.life <= 0) S.parts.splice(i, 1);
      }
      S.scroll += S.vis * dt;

      if (S.done) {
        S.over += dt;
        S.vis += (0 - S.vis) * Math.min(1, 2.5 * dt);
        if (S.over > 2 && !S.reported) {
          S.reported = true;
          (S.won ? opts.onWin : opts.onLose)({ seconds: S.clock, rival: RIVAL });
        }
        return;
      }
      if (S.intro > 0) {
        S.intro -= dt;
        S.vis += (0 - S.vis) * Math.min(1, 3 * dt);
        return;
      }
      S.clock += dt;

      if (P.id === 'swim') {
        P.stun = Math.max(0, P.stun - dt);
        S.vis *= Math.max(0, 1 - 1.6 * dt);
        P.arm += (P.strokes * Math.PI - P.arm) * Math.min(1, 14 * dt);
      } else if (P.id === 'bike') {
        const hold = P.down.size > 0 || P.key;
        P.p = clamp(P.p + (hold ? 0.85 : -0.65) * dt, 0, 1);
        P.t += dt;
        P.inZone = Math.abs(P.p - zoneCenter(P.t)) <= ZONE_W / 2;
        S.frac += ((P.inZone ? 1 : 0.35) * dt) / 15;
        S.vis += ((P.inZone ? 290 : 120) - S.vis) * Math.min(1, 3 * dt);
        P.crank += (2.5 + P.p * 10) * dt;
        if (S.frac >= 1) advance();
      } else if (P.id === 'run') {
        if (P.fb && (P.fb.t -= dt) <= 0) P.fb = null;
        S.vis += (80 - S.vis) * Math.min(1, 1.5 * dt);
        P.cycle += S.vis * 0.075 * dt;
        if (P.wait > 0) P.wait -= dt;
        else {
          const period = P.need - P.hits <= 5 ? 0.8 : 1.05;
          P.r -= (104 / period) * dt;
          if (P.r < 26) {
            P.r = 130;
            P.fb = { text: 'Tarde', c: C.coral, t: 0.5 };
          }
        }
      } else {
        S.vis += (0 - S.vis) * Math.min(1, 6 * dt);
        if (P.leave >= 0 && (P.leave -= dt) <= 0) advance();
      }
    }

    /* ---------- personajes ---------- */
    // Carli: mono negro con llamas, coleta castaña con trenzas, pendiente de perla,
    // gafas de espejo y zapatillas naranjas.
    const K = {
      suit: '#17151a', suitBack: '#2c2930', skin: '#e2ab84', skinBack: '#c48f6c',
      hair: '#8f623b', hairLight: '#cda46c', shoe: '#ff5a26', shoeBack: '#d9461a', lace: '#f4e04d',
      lens: '#ff5630', flame: ['#e8321e', '#ff8a1f', '#ffd23f'],
    };
    function flames(x0, y0, x1, y1) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, K.flame[0]); g.addColorStop(0.55, K.flame[1]); g.addColorStop(1, K.flame[2]);
      return g;
    }
    const seg = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };

    function torso(hip, sh, look, bibDx) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = K.suit; ctx.lineWidth = 11;
      seg(hip.x, hip.y, sh.x, sh.y);
      if (look.wetsuit) return;
      // el panel lateral de llamas
      const mx = hip.x + (sh.x - hip.x) * 0.66, my = hip.y + (sh.y - hip.y) * 0.66;
      ctx.strokeStyle = flames(hip.x, hip.y, mx, my); ctx.lineWidth = 4.6;
      seg(hip.x, hip.y, mx, my);
      if (look.bib) {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.roundRect(hip.x + bibDx, hip.y - 8, 8, 6.5, 1.2); ctx.fill();
        ctx.fillStyle = K.suit; ctx.fillRect(hip.x + bibDx + 1.6, hip.y - 5.4, 4.8, 1.4);
      }
    }

    function leg(hx, hy, fx, fy, l, back, look) {
      const wet = look.wetsuit;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = wet ? (back ? K.suitBack : K.suit) : back ? K.skinBack : K.skin;
      ctx.lineWidth = 5.5;
      const j = limb(ctx, hx, hy, fx, fy, l, l, -1);
      if (wet) { // sale del agua descalza
        ctx.fillStyle = back ? K.skinBack : K.skin;
        ctx.beginPath(); ctx.ellipse(j.ex + 2.5, j.ey - 0.5, 4.2, 2.4, 0, 0, 6.3); ctx.fill();
        return;
      }
      // culote con la llama en el bajo
      const at = (k) => ({ x: hx + (j.kx - hx) * k, y: hy + (j.ky - hy) * k });
      const a = at(0.38), b = at(0.66);
      ctx.lineCap = 'butt'; ctx.lineWidth = 7.6;
      ctx.strokeStyle = back ? K.suitBack : K.suit; seg(hx, hy, a.x, a.y);
      ctx.strokeStyle = flames(b.x, b.y, a.x, a.y); seg(a.x, a.y, b.x, b.y);
      // calcetín blanco y zapatilla
      const sx = j.ex + (j.kx - j.ex) * 0.24, sy = j.ey + (j.ky - j.ey) * 0.24;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5.6; seg(j.ex, j.ey, sx, sy);
      ctx.fillStyle = back ? K.shoeBack : K.shoe;
      ctx.beginPath(); ctx.ellipse(j.ex + 3, j.ey - 0.4, 6.6, 3.3, 0, 0, 6.3); ctx.fill();
      ctx.strokeStyle = K.lace; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      seg(j.ex + 1.5, j.ey - 2.4, j.ex + 5, j.ey - 1.6);
      ctx.lineCap = 'round';
    }

    function arm(sx, sy, hx, hy, l, bend, back, look) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = look.wetsuit ? (back ? K.suitBack : K.suit) : back ? K.skinBack : K.skin;
      ctx.lineWidth = 5.2;
      const j = limb(ctx, sx, sy, hx, hy, l, l, bend);
      if (look.wetsuit) {
        ctx.fillStyle = back ? K.skinBack : K.skin;
        ctx.beginPath(); ctx.arc(j.ex, j.ey, 2.9, 0, 6.3); ctx.fill();
      }
    }

    function head(x, y, look, tilt) {
      const t = tilt || 0;
      if (!look.cap) { // coleta baja, más clara en las puntas
        const g = ctx.createLinearGradient(x - 6, y, x - 18, y + 11);
        g.addColorStop(0, K.hair); g.addColorStop(1, K.hairLight);
        ctx.strokeStyle = g; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 6.5, y + 1);
        ctx.quadraticCurveTo(x - 15, y + 1 + t, x - 17.5, y + 11 + t * 2);
        ctx.stroke();
      }
      ctx.fillStyle = K.skin;
      ctx.beginPath(); ctx.arc(x, y, 8.5, 0, 6.3); ctx.fill();
      if (look.helmet) {
        ctx.fillStyle = K.suit;
        ctx.beginPath(); ctx.ellipse(x - 1, y - 3, 11.5, 8.6, -0.15, Math.PI, 0); ctx.fill();
        ctx.fillRect(x - 12.5, y - 4.2, 23, 2.6);
        ctx.strokeStyle = K.flame[1]; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.ellipse(x - 1, y - 3, 7.6, 5, -0.15, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      } else if (look.cap) {
        ctx.fillStyle = K.flame[1];
        ctx.beginPath(); ctx.arc(x, y, 9, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
        ctx.fillStyle = C.ink; ctx.fillRect(x + 2, y - 1.5, 7, 3); // gafas de nadar
        return;
      } else {
        ctx.fillStyle = K.hair;
        ctx.beginPath(); ctx.arc(x, y, 9, Math.PI * 0.78, Math.PI * 1.88); ctx.fill();
        // las trenzas, peinadas hacia atrás
        ctx.strokeStyle = K.hairLight; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(x, y, 6.3, Math.PI * 1.1, Math.PI * 1.66); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 3.6, Math.PI * 1.16, Math.PI * 1.58); ctx.stroke();
        if (look.visor) {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(x, y, 9, Math.PI * 1.5, Math.PI * 1.9); ctx.stroke();
          seg(x + 7.4, y - 4.6, x + 13.5, y - 3.4);
        }
      }
      // pendiente de perla
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x - 1.6, y + 3.4, 1.4, 0, 6.3); ctx.fill();
      if (look.glasses) {
        ctx.strokeStyle = K.suit; ctx.lineWidth = 1.1;
        seg(x + 1.4, y - 2, x - 4, y - 1.4);
        ctx.fillStyle = K.lens;
        ctx.beginPath(); ctx.roundRect(x + 1.2, y - 4.2, 8, 4.8, 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1;
        seg(x + 3.2, y - 2.9, x + 5.6, y - 2.9);
      } else {
        ctx.fillStyle = C.ink;
        ctx.beginPath(); ctx.arc(x + 4.8, y - 0.9, 1.1, 0, 6.3); ctx.fill();
      }
    }

    function runner(x, y, cyc, look, pose) {
      const hip = { x, y: y - 38 };
      const sh = { x: x + 5, y: y - 64 };
      const foot = (ph) =>
        pose === 'stand' || pose === 'cheer'
          ? { x: x + (ph ? 5 : -4), y }
          : { x: x + 16 * Math.cos(cyc + ph), y: y - Math.max(0, -Math.sin(cyc + ph)) * 13 };
      const hand = (ph) =>
        pose === 'cheer'
          ? { x: sh.x + (ph ? -13 : 16), y: sh.y - 18 }
          : pose === 'stand'
            ? { x: sh.x + (ph ? 4 : -5), y: sh.y + 19 }
            : { x: sh.x + 12 * Math.cos(cyc + ph + Math.PI), y: sh.y + 15 - 4 * Math.abs(Math.cos(cyc + ph)) };
      const fb = foot(Math.PI), ff = foot(0), hb = hand(Math.PI), hf = hand(0);
      const cheer = pose === 'cheer';
      leg(hip.x, hip.y, fb.x, fb.y, 20, true, look);
      if (!cheer) arm(sh.x, sh.y, hb.x, hb.y, 11, 1, true, look);
      torso(hip, sh, look, 1.5);
      leg(hip.x, hip.y, ff.x, ff.y, 20, false, look);
      if (!cheer) arm(sh.x, sh.y, hf.x, hf.y, 11, 1, false, look);
      head(x + 8, y - 76, look, pose ? 0 : Math.sin(cyc * 2) * 2);
      if (cheer) { // brazos arriba, por delante de la cabeza
        arm(sh.x - 2, sh.y + 1, hb.x, hb.y, 11, 1, true, look);
        arm(sh.x + 2, sh.y + 1, hf.x, hf.y, 11, -1, false, look);
      }
    }

    function bike(x, y, spin) {
      const rw = { x: x - 27, y: y - 19 }, fw = { x: x + 30, y: y - 19 };
      const bb = { x: x - 2, y: y - 19 }, seat = { x: x - 13, y: y - 50 }, hd = { x: x + 20, y: y - 49 };
      ctx.lineCap = 'round';
      for (const w of [rw, fw]) {
        ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(w.x, w.y, 18, 0, 6.3); ctx.stroke();
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = spin + (k * Math.PI) / 3;
          ctx.moveTo(w.x - Math.cos(a) * 17, w.y - Math.sin(a) * 17);
          ctx.lineTo(w.x + Math.cos(a) * 17, w.y + Math.sin(a) * 17);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = C.coral; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(rw.x, rw.y); ctx.lineTo(bb.x, bb.y); ctx.lineTo(seat.x, seat.y); ctx.lineTo(rw.x, rw.y);
      ctx.moveTo(seat.x, seat.y); ctx.lineTo(hd.x, hd.y); ctx.lineTo(bb.x, bb.y);
      ctx.moveTo(hd.x, hd.y); ctx.lineTo(fw.x, fw.y);
      ctx.stroke();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(seat.x - 6, seat.y - 3); ctx.lineTo(seat.x + 6, seat.y - 3);      // sillín
      ctx.moveTo(hd.x - 1, hd.y - 4); ctx.lineTo(hd.x + 8, hd.y - 5);              // manillar
      ctx.quadraticCurveTo(hd.x + 13, hd.y - 1, hd.x + 7, hd.y + 3);
      ctx.stroke();
      return { bb, seat, hd };
    }

    function cyclist(x, y, spin, crank, look) {
      const hip = { x: x - 13, y: y - 55 };
      const sh = { x: x + 11, y: y - 74 };
      const pedal = (ph) => ({ x: x - 2 + Math.cos(crank + ph) * 9, y: y - 19 + Math.sin(crank + ph) * 9 });
      const pb = pedal(Math.PI), pf = pedal(0);
      leg(hip.x, hip.y, pb.x, pb.y, 23, true, look);
      const g = bike(x, y, spin);
      torso(hip, sh, look, -8);
      leg(hip.x, hip.y, pf.x, pf.y, 23, false, look);
      arm(sh.x, sh.y, g.hd.x + 7, g.hd.y - 4, 13, 1, false, look);
      head(x + 19, y - 84, look, Math.sin(crank) * 1.5);
    }

    function swimmer(x, y, armA, look) {
      ctx.lineCap = 'round';
      const sh = { x: x + 8, y: y };
      const armAt = (a) => ({ x: sh.x + Math.cos(a) * 24, y: sh.y - Math.sin(a) * 22 });
      for (const a of [-armA, -armA + Math.PI]) {
        const h = armAt(a);
        ctx.globalAlpha = Math.sin(a) < 0 ? 0.35 : 1; // por debajo del agua
        ctx.strokeStyle = K.suit; ctx.lineWidth = 6;
        seg(sh.x, sh.y, h.x, h.y);
        ctx.fillStyle = K.skin;
        ctx.beginPath(); ctx.arc(h.x, h.y, 3.6, 0, 6.3); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = K.suit; ctx.lineWidth = 10;
      seg(x - 34, y + 4, x + 8, y);
      ctx.lineWidth = 5;
      const kick = Math.sin(S.t * 18) * (S.vis > 12 ? 3 : 0.6);
      seg(x - 34, y + 4, x - 52, y + 4 + kick);
      seg(x - 34, y + 4, x - 52, y + 4 - kick);
      head(x + 19, y - 3, look, 0);
      // el agua le tapa medio cuerpo
      ctx.fillStyle = 'rgba(63,143,201,.62)';
      ctx.fillRect(x - 62, y + 3, 100, 12);
      if (S.vis > 12) {
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        for (let k = 0; k < 4; k++) {
          const px = x - 52 - k * 7 - ((S.t * 60) % 7);
          ctx.beginPath(); ctx.arc(px, y + 2 - Math.abs(Math.sin(S.t * 14 + k)) * 5, 2.2, 0, 6.3); ctx.fill();
        }
      }
    }

    /* ---------- escena ---------- */
    function skyline() {
      const g = ctx.createLinearGradient(0, TOP, 0, HORIZON);
      g.addColorStop(0, C.sky); g.addColorStop(1, '#f5e6cf');
      ctx.fillStyle = g;
      ctx.fillRect(0, TOP, W, HORIZON - TOP);
      ctx.fillStyle = C.sun;
      ctx.beginPath(); ctx.arc(292, 122, 22, 0, 6.3); ctx.fill();
      const off = (S.scroll * 0.12) % SKY_W;
      ctx.fillStyle = C.far;
      for (let rep = 0; rep < 2; rep++) {
        for (const b of SKY) {
          const x = b.x - off + rep * SKY_W;
          if (x > W || x + b.w < 0) continue;
          ctx.fillRect(x, HORIZON - b.h, b.w, b.h);
          if (b.step) ctx.fillRect(x + b.w * 0.2, HORIZON - b.h - 9, b.w * 0.6, 9);
          if (b.spire) {
            ctx.beginPath();
            ctx.moveTo(x + b.w * 0.5 - 4, HORIZON - b.h - (b.step ? 9 : 0));
            ctx.lineTo(x + b.w * 0.5, HORIZON - b.h - 34);
            ctx.lineTo(x + b.w * 0.5 + 4, HORIZON - b.h - (b.step ? 9 : 0));
            ctx.fill();
          }
        }
      }
    }

    function scene() {
      const id = P.id;
      skyline();
      if (id === 'swim') {
        ctx.fillStyle = C.water;
        ctx.fillRect(0, HORIZON, W, CTRL - HORIZON);
        ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (let r = 0; r < 4; r++) {
          const y = 252 + r * 24;
          const off = (S.scroll * (0.7 + r * 0.22) + r * 37) % 60;
          for (let x = -off; x < W; x += 60) {
            ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 9, y - 4, x + 18, y); ctx.stroke();
          }
        }
        // boyas
        const boff = S.scroll % 420;
        for (let x = 380 - boff; x < W + 420; x += 420) {
          ctx.fillStyle = C.sun;
          ctx.beginPath(); ctx.arc(x, 252, 9, Math.PI, 0); ctx.fill();
          ctx.fillStyle = C.coral; ctx.fillRect(x - 9, 250, 18, 3);
        }
        ctx.save();
        ctx.translate(AX, 276); ctx.scale(1.4, 1.4); ctx.translate(-AX, -276);
        swimmer(AX, 276, P.arm, S.look);
        ctx.restore();
        return;
      }

      const trans = id === 't1' || id === 't2';
      ctx.fillStyle = C.grass;
      ctx.fillRect(0, HORIZON, W, 30);
      ctx.fillStyle = trans ? C.carpet : C.road;
      ctx.fillRect(0, HORIZON + 24, W, CTRL - HORIZON - 24);
      if (!trans) {
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        const off = S.scroll % 56;
        for (let x = -off; x < W; x += 56) ctx.fillRect(x, 322, 28, 3);
        // farolas que pasan
        const loff = (S.scroll * 0.8) % 260;
        ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        for (let x = 300 - loff; x < W + 260; x += 260) {
          ctx.beginPath(); ctx.moveTo(x, HORIZON + 24); ctx.lineTo(x, HORIZON - 44); ctx.lineTo(x + 12, HORIZON - 44); ctx.stroke();
        }
      } else {
      }

      // la atleta se dibuja ampliada alrededor de sus pies
      const big = (fn, tilt) => {
        ctx.save();
        ctx.translate(AX, GROUND);
        if (tilt) ctx.rotate(tilt);
        ctx.scale(ZOOM, ZOOM);
        ctx.translate(-AX, -GROUND);
        fn();
        ctx.restore();
      };
      if (id === 'run') {
        // arco de meta acercándose
        const ax = AX - 6 + (1 - S.frac) * 1500;
        if (ax < W + 60) arch(ax);
        big(() => runner(AX, GROUND, P.cycle, S.look, S.done ? 'cheer' : null));
      } else if (id === 'bike') {
        big(() => cyclist(AX + 4, GROUND, S.scroll / 18, P.crank, S.look), (zoneCenter(P.t) - 0.5) * -0.16);
      } else {
        const racked = id === 't2' && P.items.find((x) => x.id === 'bici').done;
        const taken = id === 't1' && P.items.find((x) => x.id === 'bici').done;
        big(() => {
          // boxes: la barra, la bici de otra y la suya
          ctx.strokeStyle = C.paper; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
          seg(172, GROUND - 54, 300, GROUND - 54);
          seg(178, GROUND - 54, 178, GROUND - 3);
          ctx.globalAlpha = 0.4;
          bike(268, GROUND, 0.4);
          ctx.globalAlpha = 1;
          bike(racked || (id === 't1' && !taken) ? 218 : 178, GROUND, 0.9);
          runner(AX, GROUND, 0, S.look, 'stand');
        });
      }
    }

    function arch(x) {
      ctx.strokeStyle = C.coral; ctx.lineWidth = 9; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(x - 36, CTRL - 6); ctx.lineTo(x - 36, 150); ctx.lineTo(x + 56, 150); ctx.lineTo(x + 56, CTRL - 6); ctx.stroke();
      ctx.fillStyle = C.ink; ctx.fillRect(x - 41, 139, 102, 24);
      ctx.fillStyle = C.paper; ctx.font = '800 14px Archivo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('META', x + 10, 152);
    }

    /* ---------- botones ---------- */
    function label(text, x, y, size, color, weight) {
      ctx.font = (weight || 700) + ' ' + size + 'px Archivo, sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }

    function controls() {
      ctx.fillStyle = C.paper;
      ctx.fillRect(0, CTRL, W, H - CTRL);
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, CTRL, W, 3);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const live = S.intro <= 0 && !S.done;

      if (P.id === 'swim') {
        label('Brazadas ' + P.strokes + ' / ' + P.need, 180, 366, 14, C.ink);
        const btn = (cx, side, text) => {
          const next = live && P.stun <= 0 && P.last !== side;
          ctx.beginPath(); ctx.arc(cx, 480, 66, 0, 6.3);
          ctx.fillStyle = next ? C.water : 'rgba(63,143,201,.18)';
          ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
          label(text, cx, 480, 22, next ? '#fff' : C.ink, 800);
        };
        btn(92, 'L', 'IZQ');
        btn(268, 'R', 'DCHA');
        label('o las flechas ← →', 180, 574, 11, 'rgba(28,26,23,.5)', 600);
      } else if (P.id === 'bike') {
        const c = zoneCenter(P.t);
        const terrain = c > 0.63 ? 'Repecho: aprieta' : c < 0.37 ? 'Bajada: afloja' : 'Llano';
        label(terrain, 180, 364, 14, C.ink);
        const gx = 30, gw = 300, gy = 380, gh = 26;
        ctx.fillStyle = 'rgba(28,26,23,.14)';
        ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 8); ctx.fill();
        const z0 = clamp(c - ZONE_W / 2, 0, 1), z1 = clamp(c + ZONE_W / 2, 0, 1);
        ctx.fillStyle = C.green;
        ctx.beginPath(); ctx.roundRect(gx + z0 * gw, gy, (z1 - z0) * gw, gh, 8); ctx.fill();
        const nx = gx + P.p * gw;
        ctx.fillStyle = C.ink;
        ctx.fillRect(nx - 3, gy - 6, 6, gh + 12);
        const hold = P.down.size > 0 || P.key;
        ctx.beginPath(); ctx.arc(180, 500, 70, 0, 6.3);
        ctx.fillStyle = hold ? C.coral : 'rgba(232,85,58,.16)';
        ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
        label('PEDALEA', 180, 494, 20, hold ? '#fff' : C.ink, 800);
        label('mantén pulsado', 180, 516, 11, hold ? '#fff' : 'rgba(28,26,23,.6)', 600);
        label(Math.round(S.frac * 20) + ' / 20 km', 54, 584, 12, 'rgba(28,26,23,.6)', 600);
      } else if (P.id === 'run') {
        label('Zancadas ' + Math.floor(P.hits) + ' / ' + P.need, 180, 366, 14, C.ink);
        if (P.need - P.hits <= 5 && live) label('¡Sprint final!', 300, 366, 12, C.coral, 800);
        ctx.save();
        ctx.beginPath(); ctx.rect(0, CTRL + 3, W, H - CTRL); ctx.clip();
        ctx.beginPath(); ctx.arc(180, 484, 46, 0, 6.3);
        ctx.fillStyle = 'rgba(232,85,58,.16)'; ctx.fill();
        ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(28,26,23,.2)'; ctx.stroke();
        if (live && P.wait <= 0) {
          const near = Math.abs(P.r - 46) <= 14;
          ctx.beginPath(); ctx.arc(180, 484, Math.max(4, P.r), 0, 6.3);
          ctx.lineWidth = 5; ctx.strokeStyle = near ? C.teal : C.coral; ctx.stroke();
        }
        ctx.restore();
        if (P.fb) label(P.fb.text, 180, 484, 18, P.fb.c, 800);
        else label(S.done ? 'META' : 'TOCA', 180, 484, 16, C.ink, 800);
      } else {
        label(P.id === 't1' ? 'Boxes: del agua a la bici' : 'Boxes: de la bici a correr', 180, 364, 14, C.ink);
        P.items.forEach((it, k) => {
          const g = GRID[k];
          ctx.beginPath(); ctx.roundRect(g.x, g.y, g.w, g.h, 14);
          ctx.fillStyle = it.done ? C.teal : '#fff';
          ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
          const col = it.done ? '#fff' : C.ink;
          label(it.l[0], g.x + g.w / 2, g.y + g.h / 2 - 11, 17, col, 800);
          label(it.l[1], g.x + g.w / 2, g.y + g.h / 2 + 11, 17, col, 800);
          if (it.done) {
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(g.x + g.w - 26, g.y + 16); ctx.lineTo(g.x + g.w - 21, g.y + 21); ctx.lineTo(g.x + g.w - 12, g.y + 10); ctx.stroke();
          }
        });
      }
    }

    function hud() {
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, 0, W, TOP);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      label('GUISANDE', 20, 13, 11, C.paper, 800);
      label(R.fmt(S.clock), 20, 30, 17, C.paper, 800);
      ctx.textAlign = 'right';
      label('PENA · 112', 340, 13, 11, 'rgba(243,236,223,.6)', 800);
      label(R.fmt(RIVAL), 340, 30, 17, 'rgba(243,236,223,.6)', 800);
      // pista por tramos
      const x0 = 22, w = 316, y = 51;
      const cols = [C.water, C.grey, C.sun, C.grey, C.coral];
      let acc = 0;
      PHASES.forEach((ph, k) => {
        const a = x0 + (acc / RIVAL) * w;
        const b = x0 + ((acc + ph.split) / RIVAL) * w;
        ctx.fillStyle = cols[k];
        ctx.globalAlpha = k <= S.i ? 1 : 0.4;
        ctx.fillRect(a + 1, y - 2.5, b - a - 2, 5);
        acc += ph.split;
      });
      ctx.globalAlpha = 1;
      let mine = 0;
      for (let k = 0; k < S.i; k++) mine += PHASES[k].split;
      mine = (mine + clamp(S.frac, 0, 1) * PHASES[S.i].split) / RIVAL;
      const rival = Math.min(1, S.clock / RIVAL);
      // rival: aro hueco · tú: punto coral
      ctx.beginPath(); ctx.arc(x0 + rival * w, y, 6, 0, 6.3);
      ctx.fillStyle = C.ink; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = C.paper; ctx.stroke();
      ctx.beginPath(); ctx.arc(x0 + mine * w, y, 7, 0, 6.3);
      ctx.fillStyle = C.coral; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = C.paper; ctx.stroke();
    }

    function card() {
      if (S.done) {
        const k = Math.min(1, S.over * 3);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = C.paper;
        ctx.font = '900 ' + (26 + 8 * k) + 'px Archivo, sans-serif';
        const txt = S.won ? '¡Finisher!' : 'Te ganó Elsa';
        ctx.strokeText(txt, 180, 106);
        ctx.fillStyle = S.won ? C.ink : C.coral;
        ctx.fillText(txt, 180, 106);
        return;
      }
      if (S.intro > 0) {
        const ph = PHASES[S.i];
        ctx.fillStyle = 'rgba(243,236,223,.94)';
        ctx.beginPath(); ctx.roundRect(24, 92, 312, 124, 16); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        label(S.i + 1 + ' de 5', 180, 112, 11, 'rgba(28,26,23,.55)', 600);
        label(ph.name, 180, 140, 30, C.ink, 900);
        label(ph.how[0], 180, 172, 14, C.ink, 600);
        label(ph.how[1], 180, 191, 14, C.ink, 600);
        const total = S.i === 0 ? 2.4 : 1.9;
        ctx.fillStyle = C.coral;
        ctx.fillRect(24, 213, 312 * clamp(1 - S.intro / total, 0, 1), 3);
      }
      if (S.msg) {
        const a = Math.min(1, S.msg.t * 4);
        ctx.globalAlpha = a;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '800 14px Archivo, sans-serif';
        const tw = Math.min(330, ctx.measureText(S.msg.text).width + 24);
        ctx.fillStyle = S.msg.color;
        ctx.beginPath(); ctx.roundRect(180 - tw / 2, 80, tw, 28, 14); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(S.msg.text, 180, 95, 316);
        ctx.globalAlpha = 1;
      }
    }

    function draw() {
      ctx.save();
      if (S.shake > 0) ctx.translate(Math.sin(S.t * 70) * S.shake * 14, 0);
      scene();
      controls();
      ctx.restore();
      for (const p of S.parts) {
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, p.life);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      hud();
      card();
    }

    const stopLoop = stage.loop((dt) => { update(dt); draw(); });

    return {
      state: S,
      phase: () => P,
      stop() {
        stopLoop();
        stage.destroy();
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        canvas.removeEventListener('pointerleave', onUp);
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKey);
      },
    };
  }

  R.games.triatlon = { start };
})();
