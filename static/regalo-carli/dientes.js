/* Limpieza exprés: fase 1, cepillar la placa de 16 dientes; fase 2, pasar el hilo dental; fase 3, poner un implante. */
(function () {
  const R = window.Regalo;
  const W = 360, H = 600;
  const DURATION = 40;      // segundos
  const SCRUB = 230;        // px de cepillado para quitar 1 punto de placa
  const MAX_BLOBS = 6;      // por diente
  const FLOSS_TIME = 50;    // segundos de la fase 2
  const FLOSS_NEED = 150;   // px de sube y baja para sacar un resto
  const FOODS = 10;         // huecos con comida, de 14
  const IMPLANT_TIME = 20;  // segundos de la fase 3
  const IMPLANT_NEED = Math.PI * 2 * 4; // cuatro vueltas de llave
  const BROKEN = '22';      // la pieza que llega fracturada
  const REST_Y = 528;       // donde espera la corona
  const C = {
    ink: '#1c1a17', paper: '#f3ecdf', mint: '#bfe3d4', coral: '#e8553a',
    skin: '#f1c7a5', lip: '#d9534f', mouth: '#5a1620', throat: '#3a0b13',
    gum: '#f08a8f', tongue: '#e2727c', tooth: [255, 253, 246], dirty: [240, 226, 160],
    plaque: '#cdbb4e', tartar: '#9c8336', germ: '#7cc04a', germDark: '#4f8a2a',
  };
  // Numeración FDI, como se ve de frente (el lado derecho de la paciente queda a la izquierda).
  const FDI_UP = ['14', '13', '12', '11', '21', '22', '23', '24'];
  const FDI_LO = ['44', '43', '42', '41', '31', '32', '33', '34'];

  const rand = (a, b) => a + Math.random() * (b - a);

  function buildTeeth() {
    const teeth = [];
    const up = { w: [40, 34, 34, 36], h: [56, 48, 55, 44], type: ['inc', 'inc', 'can', 'pre'] };
    const lo = { w: [30, 30, 34, 38], h: [42, 42, 50, 42], type: ['inc', 'inc', 'can', 'pre'] };

    function add(x, i, spec, dir, label) {
      const w = spec.w[i];
      const cx = x + w / 2;
      const dx = cx - 180;
      const base = dir > 0 ? 206 + 0.0005 * dx * dx : 436 - 0.0005 * dx * dx;
      teeth.push({ x, w, h: spec.h[i], type: spec.type[i], dir, base, cx, label, blobs: [], clean: false, lower: dir < 0, central: i === 0, broken: label === BROKEN, gone: false, fixed: false });
    }
    function row(spec, dir, labels) {
      let x = 180.5;
      for (let i = 0; i < 4; i++) { add(x, i, spec, dir, labels[4 + i]); x += spec.w[i] + 1; }
      x = 179.5;
      for (let i = 0; i < 4; i++) { x -= spec.w[i]; add(x, i, spec, dir, labels[3 - i]); x -= 1; }
    }
    row(up, 1, FDI_UP);
    row(lo, -1, FDI_LO);
    return teeth;
  }

  // Los huecos entre dientes vecinos; en algunos se ha quedado comida.
  function buildGaps(teeth) {
    const gaps = [];
    for (const dir of [1, -1]) {
      const row = teeth.filter((t) => t.dir === dir).sort((a, b) => a.x - b.x);
      for (let i = 0; i < row.length - 1; i++) {
        const a = row[i], b = row[i + 1];
        const canine = a.type === 'can' || b.type === 'can';
        gaps.push({ x: (a.x + a.w + b.x) / 2, dir, base: (a.base + b.base) / 2, h: Math.min(a.h, b.h) - (canine ? 8 : 0), food: null });
      }
    }
    const pick = gaps.slice().sort(() => Math.random() - 0.5).slice(0, FOODS);
    pick.forEach((g, i) => {
      g.food = { kind: ['espinaca', 'maiz', 'semilla'][i % 3], d: rand(0.34, 0.62) * g.h, prog: 0, shake: 0, rot: rand(-0.6, 0.6) };
    });
    return gaps;
  }

  function toothPath(ctx, t) {
    const x0 = t.x, x1 = t.x + t.w;
    const root = t.base - t.dir * 8;
    const tip = t.base + t.dir * t.h;
    ctx.beginPath();
    ctx.moveTo(x0, root);
    if (t.broken && !t.fixed) { // le falta medio diente, en diagonal
      const at = (k) => t.base + t.dir * t.h * k;
      ctx.lineTo(x0, at(0.74));
      ctx.lineTo(x0 + t.w * 0.26, at(0.5));
      ctx.lineTo(x0 + t.w * 0.48, at(0.6));
      ctx.lineTo(x0 + t.w * 0.72, at(0.32));
      ctx.lineTo(x1, at(0.4));
    } else if (t.type === 'can') {
      const sh = tip - t.dir * 17;
      ctx.lineTo(x0, sh);
      ctx.quadraticCurveTo(x0 + 2, tip - t.dir * 3, t.cx, tip);
      ctx.quadraticCurveTo(x1 - 2, tip - t.dir * 3, x1, sh);
    } else {
      const r = t.type === 'pre' ? 13 : 8;
      ctx.lineTo(x0, tip - t.dir * r);
      ctx.quadraticCurveTo(x0, tip, x0 + r, tip);
      ctx.lineTo(x1 - r, tip);
      ctx.quadraticCurveTo(x1, tip, x1, tip - t.dir * r);
    }
    ctx.lineTo(x1, root);
    ctx.closePath();
  }

  function addBlob(t, kind) {
    const tartar = kind === 'tartar';
    t.blobs.push({
      x: rand(t.x + 7, t.x + t.w - 7),
      y: tartar ? t.base + t.dir * rand(8, 15) : t.base + t.dir * rand(10, t.broken ? t.h * 0.3 : t.h - 9),
      r: tartar ? 8 : rand(6.5, 10),
      life: tartar ? 3.2 : kind === 'fresh' ? 1 : rand(1, 2),
      tartar,
      rot: rand(0, 6.28),
    });
  }

  function mouthPath(ctx) {
    ctx.beginPath();
    ctx.roundRect(16, 150, 328, 330, 72);
  }

  function start(canvas, opts) {
    const stage = R.stage(canvas, W, H);
    const ctx = stage.ctx;
    const teeth = buildTeeth();
    const desde = opts.fase || 1; // un reintento empieza en la fase donde se falló
    const roto = teeth.find((t) => t.broken);
    if (desde === 1) teeth.forEach((t) => {
      const n = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) addBlob(t);
      if (t.lower && t.central) addBlob(t, 'tartar'); // sarro donde siempre: 41 y 31
    });
    const mass = () => teeth.reduce((s, t) => s + t.blobs.reduce((a, b) => a + b.life, 0), 0);
    const initMass = mass() || 1;
    const gaps = buildGaps(teeth);
    const faltan = () => gaps.filter((g) => g.food).length;

    const S = {
      t: 0, elapsed: 0, state: 'play', after: 0, spawnIn: 2.2,
      germs: [], parts: [], pct: 0, started: false, sinceScrub: 0,
      fase: 1, inter: 0, elapsed2: 0, started2: false, engaged: null, ouchCd: 0, msg: null, shake: 0,
      elapsed3: 0, started3: false, imp: null,
      brush: { x: 180, y: 532, down: false, id: null, seen: false, wob: 0 },
    };

    /* ---------- entrada ---------- */
    function headPos(ev) {
      const p = stage.pos(ev);
      if (ev.pointerType === 'touch') p.y -= 42; // que el dedo no tape el cepillo
      return p;
    }
    function onDown(ev) {
      if (S.state !== 'play' || S.inter > 0) return;
      ev.preventDefault();
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      const raw = stage.pos(ev);
      const p = headPos(ev);
      S.brush.x = p.x; S.brush.y = p.y; S.brush.down = true; S.brush.id = ev.pointerId; S.brush.seen = true;
      if (S.fase === 2) { S.started2 = true; S.engaged = null; return; }
      if (S.fase === 3) { implantDown(raw, p); return; }
      // tocar un bicho directamente también vale
      for (const g of S.germs) {
        if (Math.hypot(g.x - raw.x, g.y - raw.y) < 20 || Math.hypot(g.x - p.x, g.y - p.y) < 20) g.hp = 0;
      }
    }
    function onMove(ev) {
      if (S.state !== 'play' || S.inter > 0) return;
      if (S.brush.down && ev.pointerId !== S.brush.id) return;
      const p = headPos(ev);
      const d = Math.hypot(p.x - S.brush.x, p.y - S.brush.y);
      const dy = Math.abs(p.y - S.brush.y);
      S.brush.x = p.x; S.brush.y = p.y; S.brush.seen = true;
      if (S.fase === 3) { if (S.brush.down) implantMove(stage.pos(ev), p); return; }
      if (!S.brush.down || d <= 0) return;
      if (S.fase === 1) scrub(Math.min(d, 48));
      else flossMove(p.x, p.y, Math.min(dy, 40));
    }
    function onUp(ev) {
      if (ev.pointerId !== S.brush.id) return;
      S.brush.down = false;
      if (S.fase === 3) implantUp();
    }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    function scrub(d) {
      const b = S.brush;
      S.started = true;
      S.brush.wob += d;
      let touched = false;
      for (const t of teeth) {
        if (Math.abs(t.cx - b.x) > 29 + t.w / 2) continue;
        for (let i = t.blobs.length - 1; i >= 0; i--) {
          const p = t.blobs[i];
          if (Math.abs(p.x - b.x) < 29 + p.r * 0.5 && Math.abs(p.y - b.y) < 14 + p.r * 0.5) {
            p.life -= d / SCRUB;
            touched = true;
            if (p.life <= 0) {
              t.blobs.splice(i, 1);
              foam(p.x, p.y, 4);
            }
          }
        }
      }
      for (const g of S.germs) {
        if (Math.abs(g.x - b.x) < 36 && Math.abs(g.y - b.y) < 24) { g.hp -= d / 45; touched = true; }
      }
      if (touched) {
        if (Math.random() < d / 14) foam(b.x + rand(-24, 24), b.y + rand(-10, 10), 1);
        S.sinceScrub += d;
        if (S.sinceScrub > 70) { S.sinceScrub = 0; R.sfx.scrub(); }
      }
    }

    /* ---------- fase 2: hilo dental ---------- */
    function startFloss() {
      S.fase = 2;
      S.inter = 2;
      S.pct = 1;
      S.germs.length = 0;
      S.brush.down = false;
      S.brush.seen = false;
      teeth.forEach((t) => { t.blobs.length = 0; t.clean = true; });
      R.sfx.perfect();
    }

    function flossMove(x, y, dy) {
      const prev = S.engaged;
      // si venía metido en un hueco y se pasa de la línea de la encía, duele
      if (prev && Math.abs(prev.x - x) < 15) {
        const over = prev.dir > 0 ? prev.base - y : y - prev.base;
        if (over > 7) { ouch(prev); S.engaged = null; return; }
      }
      // profundidad: 0 en la encía, h en el borde del diente
      const deep = (q) => (q.dir > 0 ? y - q.base : q.base - y);
      // el hueco de esta columna y de esta arcada (arriba y abajo hay huecos casi alineados)
      const g = gaps.find((q) => Math.abs(q.x - x) < 11 && deep(q) >= -12 && deep(q) <= q.h + 5);
      if (!g) { S.engaged = null; return; }
      if (deep(g) < -3) return;
      S.engaged = g;
      const f = g.food;
      if (!f) return;
      f.prog += dy;
      f.shake = 0.12;
      S.sinceScrub += dy;
      if (S.sinceScrub > 45) { S.sinceScrub = 0; R.sfx.tick(); }
      if (f.prog >= FLOSS_NEED) {
        const fy = g.base + g.dir * f.d;
        const c = { espinaca: '#3f8f3a', maiz: '#f2c94c', semilla: '#3a2a1c' }[f.kind];
        for (let k = 0; k < 6; k++) {
          S.parts.push({ kind: 'goo', c, x: g.x, y: fy, vx: rand(-60, 60), vy: rand(-70, 40), r: rand(2, 3.6), life: 0.45, max: 0.45 });
        }
        star(g.x, fy, 10);
        g.food = null;
        R.sfx.pop();
      }
    }

    function ouch(g) {
      if (S.ouchCd > 0) return;
      S.ouchCd = 0.8;
      S.elapsed2 += 1.5;
      S.shake = 0.3;
      S.msg = { text: '¡Ay, la encía! Pierdes 1,5 s', t: 1.3 };
      for (let k = 0; k < 5; k++) {
        S.parts.push({ kind: 'goo', c: '#c0392b', x: g.x, y: g.base, vx: rand(-30, 30), vy: g.dir * rand(10, 50), r: rand(1.8, 3), life: 0.5, max: 0.5 });
      }
      R.sfx.bad();
    }

    function updateFloss(dt) {
      if (S.started2) S.elapsed2 += dt;
      S.ouchCd = Math.max(0, S.ouchCd - dt);
      for (const g of gaps) if (g.food) g.food.shake = Math.max(0, g.food.shake - dt);
      if (faltan() === 0) {
        startImplant();
      } else if (S.elapsed2 >= FLOSS_TIME) {
        S.state = 'lost';
        S.brush.down = false;
        R.sfx.lose();
      }
    }

    /* ---------- fase 3: implante ---------- */
    function startImplant() {
      S.fase = 3;
      S.inter = 2.8;
      S.pct = 1;
      S.brush.down = false;
      S.brush.seen = false;
      S.engaged = null;
      teeth.forEach((t) => { t.blobs.length = 0; t.clean = true; });
      gaps.forEach((g) => (g.food = null));
      roto.gone = true; // la raíz fracturada ya está fuera
      S.imp = { step: 1, prog: 0, prevA: null, tick: 0, crown: { x: 180, y: REST_Y, drag: false } };
      R.sfx.perfect();
    }
    // la llave gira alrededor de este punto
    const impCenter = () => ({ x: roto.cx, y: roto.base + roto.dir * 20 });

    function implantDown(raw, p) {
      S.started3 = true;
      const I = S.imp;
      if (I.step === 1) {
        const c = impCenter();
        S.brush.x = raw.x; S.brush.y = raw.y;
        I.prevA = Math.atan2(raw.y - c.y, raw.x - c.x);
      } else if (I.step === 2) {
        I.crown.drag = true; I.crown.x = p.x; I.crown.y = p.y;
        trySnap();
      }
    }
    function implantMove(raw, p) {
      const I = S.imp;
      if (I.step === 1) {
        const c = impCenter();
        S.brush.x = raw.x; S.brush.y = raw.y;
        if (Math.hypot(raw.x - c.x, raw.y - c.y) < 12) { I.prevA = null; return; }
        const a = Math.atan2(raw.y - c.y, raw.x - c.x);
        if (I.prevA !== null) {
          let d = a - I.prevA;
          if (d > Math.PI) d -= 2 * Math.PI;
          if (d < -Math.PI) d += 2 * Math.PI;
          d = Math.max(-0.8, Math.min(0.8, d));
          I.prog = Math.max(0, I.prog + d); // en sentido horario aprieta; al revés, afloja
          I.tick += Math.abs(d);
          if (I.tick > 0.9) { I.tick = 0; R.sfx.tick(); }
          if (I.prog >= IMPLANT_NEED) {
            I.prog = IMPLANT_NEED;
            I.step = 2;
            S.brush.down = false;
            S.brush.seen = false;
            S.msg = { text: '35 N·cm. Ahora, la corona', t: 1.8, c: C.ink };
            R.sfx.perfect();
          }
        }
        I.prevA = a;
      } else if (I.step === 2 && I.crown.drag) {
        I.crown.x = p.x; I.crown.y = p.y;
        trySnap();
      }
    }
    function trySnap() {
      const cr = S.imp.crown;
      const base = cr.y - (roto.dir * roto.h) / 2;
      if (Math.abs(cr.x - roto.cx) < 12 && Math.abs(base - roto.base) < 14) {
        roto.gone = false; roto.fixed = true; roto.clean = true;
        cr.drag = false;
        S.imp.step = 3;
        S.msg = null;
        star(roto.cx, roto.base + roto.dir * roto.h * 0.5, 15);
        S.state = 'won';
        R.sfx.win();
      }
    }
    function implantUp() {
      const cr = S.imp && S.imp.crown;
      if (cr && cr.drag) { cr.drag = false; cr.x = 180; cr.y = REST_Y; }
    }
    function updateImplant(dt) {
      if (S.started3) S.elapsed3 += dt;
      if (S.elapsed3 >= IMPLANT_TIME) {
        S.state = 'lost';
        S.brush.down = false;
        R.sfx.lose();
      }
    }

    function foam(x, y, n) {
      for (let i = 0; i < n; i++) {
        if (S.parts.length > 140) return;
        S.parts.push({ kind: 'foam', x, y, vx: rand(-26, 26), vy: rand(-34, 8), r: rand(2, 5), life: rand(0.35, 0.8), max: 0.8 });
      }
    }
    function star(x, y, size) {
      S.parts.push({ kind: 'star', x, y, vx: 0, vy: 0, r: size || 11, life: 0.6, max: 0.6 });
    }

    function spawnGerm() {
      if (S.germs.length >= 5) return;
      const free = teeth.filter((t) => !t.broken && !S.germs.some((g) => g.tooth === t));
      const t = free[Math.floor(Math.random() * free.length)];
      if (!t) return;
      S.germs.push({
        tooth: t, x: t.cx + rand(-4, 4), y: t.base + t.dir * rand(t.h * 0.35, t.h * 0.6),
        hp: 1, age: 0, drop: 1.1, seed: rand(0, 6.28),
      });
    }

    /* ---------- lógica ---------- */
    function update(dt) {
      S.t += dt;
      for (let i = S.parts.length - 1; i >= 0; i--) {
        const p = S.parts[i];
        p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === 'foam') p.vy += 30 * dt;
        if (p.life <= 0) S.parts.splice(i, 1);
      }
      if (S.state === 'won' || S.state === 'lost') {
        S.after += dt;
        if (S.state === 'won' && Math.random() < dt * 9) {
          const t = teeth[Math.floor(Math.random() * teeth.length)];
          star(t.cx + rand(-8, 8), t.base + t.dir * rand(10, t.h - 8), rand(7, 13));
        }
        if (S.after > 1.7 && !S.reported) {
          S.reported = true;
          if (S.state === 'won') opts.onWin({ seconds: S.elapsed + S.elapsed2 + S.elapsed3 });
          else opts.onLose({ pct: Math.round(S.pct * 100), fase: S.fase, faltan: faltan() });
        }
        return;
      }

      S.shake = Math.max(0, S.shake - dt);
      if (S.msg && (S.msg.t -= dt) <= 0) S.msg = null;
      if (S.inter > 0) {
        S.inter -= dt;
        if (Math.random() < dt * 7) {
          const t = teeth[Math.floor(Math.random() * teeth.length)];
          star(t.cx + rand(-8, 8), t.base + t.dir * rand(10, t.h - 8), rand(6, 11));
        }
        return;
      }
      if (S.fase === 2) { updateFloss(dt); return; }
      if (S.fase === 3) { updateImplant(dt); return; }

      if (S.started) S.elapsed += dt;

      // bichos
      if (S.started) {
        S.spawnIn -= dt;
        if (S.spawnIn <= 0) {
          spawnGerm();
          S.spawnIn = Math.max(1.25, 2.5 - S.elapsed * 0.03);
        }
      }
      for (let i = S.germs.length - 1; i >= 0; i--) {
        const g = S.germs[i];
        g.age += dt;
        if (g.hp <= 0) {
          S.germs.splice(i, 1);
          R.sfx.pop();
          for (let k = 0; k < 7; k++) {
            S.parts.push({ kind: 'goo', x: g.x, y: g.y, vx: rand(-70, 70), vy: rand(-80, 30), r: rand(2, 4), life: 0.45, max: 0.45 });
          }
          continue;
        }
        g.drop -= dt;
        if (g.drop <= 0) {
          g.drop = 1.15;
          if (g.tooth.blobs.length < MAX_BLOBS) addBlob(g.tooth, 'fresh');
        }
      }

      // dientes que acaban de quedar limpios
      let dirty = 0;
      for (const t of teeth) {
        const isClean = t.blobs.length === 0;
        if (isClean && !t.clean) { star(t.cx, t.base + t.dir * t.h * 0.5); R.sfx.sparkle(); }
        t.clean = isClean;
        if (!isClean) dirty++;
      }
      S.pct = Math.max(0, Math.min(1, 1 - mass() / initMass));

      if (dirty === 0) {
        startFloss();
      } else if (S.elapsed >= DURATION) {
        S.state = 'lost';
        S.brush.down = false;
        R.sfx.lose();
      }
    }

    /* ---------- dibujo ---------- */
    function mix(a, b, k) {
      return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';
    }

    function drawFace() {
      ctx.fillStyle = C.mint;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = C.skin;
      ctx.beginPath();
      ctx.ellipse(180, 320, 232, 330, 0, 0, Math.PI * 2);
      ctx.fill();
      // colorete y nariz
      ctx.fillStyle = 'rgba(232, 85, 58, .16)';
      ctx.beginPath(); ctx.ellipse(18, 186, 40, 30, 0, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.ellipse(342, 186, 40, 30, 0, 0, 6.3); ctx.fill();
      ctx.strokeStyle = 'rgba(28,26,23,.45)';
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(165, 112, 9, 0.35, 2.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(195, 112, 9, 0.64, 2.8); ctx.stroke();
      // barbilla
      ctx.strokeStyle = 'rgba(28,26,23,.14)';
      ctx.beginPath(); ctx.arc(180, 470, 110, 0.6, 2.54); ctx.stroke();
    }

    function drawMouth() {
      ctx.save();
      mouthPath(ctx);
      ctx.fillStyle = C.mouth;
      ctx.fill();
      ctx.clip();

      ctx.fillStyle = C.throat;
      ctx.beginPath(); ctx.ellipse(180, 310, 78, 60, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#c95563';
      ctx.beginPath(); ctx.ellipse(180, 262, 9, 17, 0, 0, 6.3); ctx.fill(); // campanilla

      ctx.fillStyle = C.tongue;
      ctx.beginPath(); ctx.ellipse(180, 432, 112, 58, 0, 0, 6.3); ctx.fill();
      ctx.strokeStyle = 'rgba(90,22,32,.28)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(180, 386); ctx.lineTo(180, 428); ctx.stroke();

      for (const t of teeth) if (!t.gone) drawTooth(t);
      if (S.fase === 2) for (const g of gaps) if (g.food) drawFood(g);
      if (S.fase === 3 && S.inter <= 0 && !roto.fixed) drawImplant();

      // encías por encima de la raíz
      ctx.fillStyle = C.gum;
      ctx.beginPath();
      ctx.moveTo(0, 140);
      ctx.lineTo(W, 140);
      for (let x = W; x >= 0; x -= 12) ctx.lineTo(x, 206 + 0.0005 * (x - 180) * (x - 180));
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 490);
      ctx.lineTo(W, 490);
      for (let x = W; x >= 0; x -= 12) ctx.lineTo(x, 436 - 0.0005 * (x - 180) * (x - 180));
      ctx.closePath();
      ctx.fill();

      ctx.font = '600 9px Archivo, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(90,22,32,.6)';
      for (const t of teeth) ctx.fillText(t.label, t.cx, t.base - t.dir * 13);
      ctx.restore();

      // labios
      mouthPath(ctx);
      ctx.strokeStyle = C.lip; ctx.lineWidth = 15; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(88, 222, 76, 3.5, 4.5); ctx.stroke();
    }

    function drawTooth(t) {
      const load = Math.min(1, t.blobs.reduce((a, b) => a + Math.min(b.life, 1.5), 0) / 5);
      toothPath(ctx, t);
      ctx.fillStyle = mix(C.tooth, C.dirty, load);
      ctx.fill();
      ctx.save();
      ctx.clip();
      // sombra hacia la encía
      ctx.fillStyle = 'rgba(120,100,70,.10)';
      ctx.fillRect(t.x, Math.min(t.base, t.base + t.dir * 12), t.w, 12);
      for (const p of t.blobs) {
        const a = Math.min(1, p.life);
        const r = p.r * (0.55 + 0.45 * a);
        ctx.globalAlpha = 0.35 + 0.6 * a;
        ctx.fillStyle = p.tartar ? C.tartar : C.plaque;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, 6.3);
        for (let k = 0; k < 3; k++) {
          const an = p.rot + k * 2.1;
          ctx.moveTo(p.x + Math.cos(an) * r * 0.9 + r * 0.45, p.y + Math.sin(an) * r * 0.9);
          ctx.arc(p.x + Math.cos(an) * r * 0.9, p.y + Math.sin(an) * r * 0.9, r * 0.45, 0, 6.3);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (t.clean && !(t.broken && !t.fixed)) {
        ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(t.x + 7, t.base + t.dir * 12);
        ctx.lineTo(t.x + 7, t.base + t.dir * (t.h * 0.55));
        ctx.stroke();
      }
      ctx.restore();
      toothPath(ctx, t);
      ctx.strokeStyle = 'rgba(28,26,23,.22)'; ctx.lineWidth = 1.5; ctx.stroke();
    }

    function drawFood(g) {
      const f = g.food;
      const k = 1 - 0.45 * Math.min(1, f.prog / FLOSS_NEED);
      ctx.save();
      ctx.translate(g.x + (f.shake > 0 ? Math.sin(S.t * 60) * 1.6 : 0), g.base + g.dir * f.d);
      ctx.rotate(f.rot);
      ctx.scale(k, k);
      if (f.kind === 'espinaca') {
        ctx.fillStyle = '#3f8f3a';
        ctx.beginPath(); ctx.ellipse(0, 0, 5, 9, 0, 0, 6.3); ctx.fill();
        ctx.strokeStyle = '#2a6a27'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.stroke();
      } else if (f.kind === 'maiz') {
        ctx.fillStyle = '#f2c94c'; ctx.strokeStyle = '#b98a14'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(-4.5, -6, 9, 12, 3.5); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = '#3a2a1c';
        ctx.beginPath(); ctx.ellipse(0, -4, 2.8, 3.6, 0.3, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.ellipse(1, 4, 2.6, 3.3, -0.4, 0, 6.3); ctx.fill();
      }
      ctx.restore();
    }

    function drawFloss() {
      const b = S.brush;
      let x = b.x, y = b.y;
      if (!b.seen) { x = 180; y = 528 + Math.sin(S.t * 4) * 14; }
      const g = b.seen && b.down ? S.engaged : null;
      const mid = g ? g.x : x;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // dedos con guante
      for (const s of [-1, 1]) {
        ctx.strokeStyle = C.ink; ctx.lineWidth = 21;
        ctx.beginPath(); ctx.moveTo(x + s * 44, y + 6); ctx.lineTo(x + s * 60, y + 60); ctx.stroke();
        ctx.strokeStyle = '#5aa9e6'; ctx.lineWidth = 17;
        ctx.beginPath(); ctx.moveTo(x + s * 44, y + 6); ctx.lineTo(x + s * 60, y + 60); ctx.stroke();
      }
      // el hilo, tenso entre los dos dedos
      const thread = () => { ctx.beginPath(); ctx.moveTo(x - 40, y + 2); ctx.lineTo(mid, y); ctx.lineTo(x + 40, y + 2); ctx.stroke(); };
      ctx.strokeStyle = 'rgba(28,26,23,.55)'; ctx.lineWidth = 4.4; thread();
      ctx.strokeStyle = '#3fd0ae'; ctx.lineWidth = 2.4; thread();
    }

    // cuánto asoma el implante de la encía según lo apretado que esté
    const impOut = () => 8 + (1 - Math.min(1, S.imp.prog / IMPLANT_NEED)) * 22;

    function drawImplant() {
      const t = roto, d = t.dir;
      const headY = t.base + d * impOut();
      const apexY = headY - d * 40;
      ctx.fillStyle = '#b9bec6'; ctx.strokeStyle = '#6d727a'; ctx.lineWidth = 1.3; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(t.cx - 6.5, headY); ctx.lineTo(t.cx + 6.5, headY);
      ctx.lineTo(t.cx + 3.5, apexY); ctx.lineTo(t.cx - 3.5, apexY);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // la rosca, que corre al girar
      const run = (S.imp.prog * 2.2) % 5;
      for (let i = 0; i < 8; i++) {
        const yy = headY - d * (2 + i * 5 + run);
        const w = 6.5 - ((yy - headY) / (apexY - headY)) * 3;
        if (w < 3.4 || w > 6.6) continue;
        ctx.beginPath(); ctx.moveTo(t.cx - w, yy); ctx.lineTo(t.cx + w, yy - d * 2.2); ctx.stroke();
      }
      // pilar donde encaja la corona
      ctx.fillStyle = '#8d939c';
      ctx.beginPath(); ctx.roundRect(t.cx - 7.5, Math.min(headY, headY + d * 6), 15, 6, 2); ctx.fill(); ctx.stroke();
    }

    function drawCrown(x, y) {
      const t = roto;
      const c = { x: x - t.w / 2, w: t.w, h: t.h, type: t.type, dir: t.dir, base: y - (t.dir * t.h) / 2, cx: x };
      toothPath(ctx, c);
      ctx.fillStyle = 'rgb(' + C.tooth.join(',') + ')'; ctx.fill();
      ctx.strokeStyle = 'rgba(28,26,23,.5)'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(c.x + 7, c.base + c.dir * 12); ctx.lineTo(c.x + 7, c.base + c.dir * c.h * 0.55); ctx.stroke();
    }

    function drawImplantTool() {
      const I = S.imp, b = S.brush, t = roto;
      ctx.lineCap = 'round';
      if (I.step === 1) {
        const c = impCenter();
        const hx = t.cx, hy = t.base + t.dir * (impOut() + 3);
        let px = b.x, py = b.y;
        if (!b.seen) { // demostración: la llave da vueltas sola
          px = c.x + Math.cos(S.t * 3) * 52; py = c.y + Math.sin(S.t * 3) * 52;
          ctx.strokeStyle = 'rgba(28,26,23,.5)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(c.x, c.y, 34, -0.4, 3.6); ctx.stroke();
          const ax = c.x + Math.cos(3.6) * 34, ay = c.y + Math.sin(3.6) * 34;
          ctx.beginPath(); ctx.moveTo(ax - 9, ay + 1); ctx.lineTo(ax, ay); ctx.lineTo(ax + 3, ay + 9); ctx.stroke();
        }
        const len = Math.hypot(px - hx, py - hy) || 1;
        const k = Math.min(1, 86 / len);
        const ex = hx + (px - hx) * k, ey = hy + (py - hy) * k;
        ctx.strokeStyle = C.ink; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = '#aab0b9'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.fillStyle = '#aab0b9'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(hx, hy, 9.5, 0, 6.3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.coral;
        ctx.beginPath(); ctx.arc(ex, ey, 9, 0, 6.3); ctx.fill(); ctx.stroke();
      } else if (I.step === 2) {
        // bandeja
        ctx.fillStyle = '#c9ced6'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(134, 552, 92, 16, 8); ctx.fill(); ctx.stroke();
        if (I.crown.drag) { // la silueta de dónde va
          ctx.save(); ctx.globalAlpha = 0.5 + 0.3 * Math.sin(S.t * 8);
          ctx.setLineDash([4, 4]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          toothPath(ctx, { x: t.x, w: t.w, h: t.h, type: t.type, dir: t.dir, base: t.base, cx: t.cx });
          ctx.stroke(); ctx.restore();
        }
        drawCrown(I.crown.x, I.crown.y);
      }
    }

    function drawGerm(g) {
      const s = Math.min(1, g.age * 5) * (0.9 + 0.1 * Math.sin(S.t * 9 + g.seed));
      const x = g.x + Math.sin(S.t * 6 + g.seed) * 1.5, y = g.y;
      ctx.save();
      ctx.translate(x, y); ctx.scale(s, s);
      ctx.fillStyle = C.germ; ctx.strokeStyle = C.germDark; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283 + g.seed;
        const r = i % 2 ? 13 : 9.5;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-4, -2, 3.4, 0, 6.3); ctx.arc(4, -2, 3.4, 0, 6.3); ctx.fill();
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(-3.4, -1.6, 1.5, 0, 6.3); ctx.arc(4.6, -1.6, 1.5, 0, 6.3); ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 2.5, 4, 0.2, 2.94); ctx.stroke();
      ctx.restore();
    }

    function drawParts() {
      for (const p of S.parts) {
        const k = Math.max(0, p.life / p.max);
        if (p.kind === 'star') {
          const s = p.r * Math.sin(Math.min(1, 1 - k + 0.15) * Math.PI);
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 6.283 - Math.PI / 2;
            const r = i % 2 ? s * 0.28 : s;
            ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
          }
          ctx.closePath(); ctx.fill();
        } else {
          ctx.globalAlpha = k;
          ctx.fillStyle = p.c || (p.kind === 'goo' ? C.germ : '#fff');
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    function drawBrush() {
      const b = S.brush;
      let x = b.x, y = b.y;
      if (!b.seen) { x = 180 + Math.sin(S.t * 3) * 46; y = 532; }
      const wob = b.down ? Math.sin(b.wob * 0.2) * 0.05 : 0;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(wob);
      // mango
      ctx.lineCap = 'round';
      ctx.strokeStyle = C.coral; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(44, 12); ctx.lineTo(150, 78); ctx.stroke();
      ctx.strokeStyle = '#f7a48f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(62, 20); ctx.lineTo(120, 56); ctx.stroke();
      ctx.strokeStyle = C.coral; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(24, 2); ctx.lineTo(46, 13); ctx.stroke();
      // cerdas asomando
      ctx.fillStyle = '#8fd3f4';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath(); ctx.arc(-24 + i * 8, -12, 4.2, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.arc(-24 + i * 8, 12, 4.2, 0, 6.3); ctx.fill();
      }
      // cabezal
      ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-30, -11, 60, 22, 10); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    function drawHud() {
      const f2 = S.fase === 2, f3 = S.fase === 3;
      const left = Math.max(0, f3 ? IMPLANT_TIME - S.elapsed3 : f2 ? FLOSS_TIME - S.elapsed2 : DURATION - S.elapsed);
      const turn = f3 ? S.imp.prog / IMPLANT_NEED : 0;
      const frac = f3 ? (S.imp.step === 3 ? 1 : 0.8 * turn) : f2 ? (FOODS - faltan()) / FOODS : S.pct;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = C.ink;
      ctx.font = '700 13px Archivo, sans-serif';
      ctx.fillText(f3 ? 'Implante' : f2 ? 'Hilo dental' : 'Limpieza', 20, 30);
      ctx.textAlign = 'right';
      ctx.fillText(f3 ? (S.imp.step === 1 ? Math.round(35 * turn) + ' / 35 N·cm' : 'Corona') : f2 ? FOODS - faltan() + ' / ' + FOODS : Math.round(S.pct * 100) + ' %', 236, 30);
      ctx.fillStyle = 'rgba(28,26,23,.16)';
      ctx.beginPath(); ctx.roundRect(20, 38, 216, 12, 6); ctx.fill();
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.roundRect(20, 38, Math.max(12, 216 * frac), 12, 6); ctx.fill();

      const urgent = left <= 10 && S.state === 'play';
      ctx.fillStyle = urgent ? C.coral : C.ink;
      ctx.font = '800 ' + (urgent ? 34 + Math.sin(S.t * 12) * 2 : 34) + 'px Archivo, sans-serif';
      ctx.fillText(Math.ceil(left) + '', 340, 52);
      ctx.font = '600 11px Archivo, sans-serif';
      ctx.fillStyle = 'rgba(28,26,23,.6)';
      ctx.fillText('seg', 340, 20);

      if (S.state === 'play' && S.inter <= 0 && (f3 || (f2 ? !S.started2 : !S.started))) {
        ctx.textAlign = 'center';
        ctx.fillStyle = C.ink;
        ctx.font = '700 15px Archivo, sans-serif';
        const hint = f3
          ? S.imp.step === 1 ? 'Gira la llave en círculos, como un reloj' : 'Arrastra la corona hasta el implante'
          : f2 ? 'Sube y baja el hilo entre los dientes' : 'Arrastra el cepillo por los dientes';
        ctx.fillText(hint, 180, 590);
      }
      if (S.inter > 0) {
        ctx.fillStyle = 'rgba(243,236,223,.95)';
        ctx.beginPath(); ctx.roundRect(36, 262, 288, 118, 16); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.ink;
        ctx.font = '600 12px Archivo, sans-serif';
        ctx.fillText(f3 ? 'Fase 3 de 3' : 'Fase 2 de 3', 180, 284);
        ctx.font = '900 30px Archivo, sans-serif';
        ctx.fillText(f3 ? 'Implante' : 'Hilo dental', 180, 314);
        ctx.font = '600 14px Archivo, sans-serif';
        ctx.fillText(f3 ? 'El ' + BROKEN + ' estaba fracturado y no tenía arreglo.' : 'Saca la comida de entre los dientes.', 180, 344);
        ctx.fillText(f3 ? 'Atornilla el implante y ponle la corona.' : 'Sin clavar el hilo en la encía.', 180, 362);
        ctx.textBaseline = 'alphabetic';
      }
      if (S.msg) {
        ctx.globalAlpha = Math.min(1, S.msg.t * 4);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '800 14px Archivo, sans-serif';
        const tw = ctx.measureText(S.msg.text).width + 24;
        ctx.fillStyle = S.msg.c || C.coral;
        ctx.beginPath(); ctx.roundRect(180 - tw / 2, 76, tw, 28, 14); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(S.msg.text, 180, 91);
        ctx.textBaseline = 'alphabetic';
        ctx.globalAlpha = 1;
      }
      if (S.state === 'won' || S.state === 'lost') {
        const k = Math.min(1, S.after * 4);
        ctx.textAlign = 'center';
        ctx.font = '900 ' + (24 + 5 * k) + 'px Archivo, sans-serif';
        ctx.lineWidth = 8; ctx.lineJoin = 'round';
        ctx.strokeStyle = C.paper;
        ctx.fillStyle = S.state === 'won' ? C.ink : C.coral;
        const txt = S.state === 'won' ? '¡Boca de anuncio!' : 'Se acabó la cita';
        ctx.strokeText(txt, 180, 548);
        ctx.fillText(txt, 180, 548);
      }
    }

    function draw() {
      ctx.save();
      if (S.shake > 0) ctx.translate(Math.sin(S.t * 70) * S.shake * 12, 0);
      drawFace();
      drawMouth();
      for (const g of S.germs) drawGerm(g);
      drawParts();
      if (S.state === 'play' && S.inter <= 0) (S.fase === 1 ? drawBrush : S.fase === 2 ? drawFloss : drawImplantTool)();
      ctx.restore();
      drawHud();
    }

    if (desde === 2) startFloss();
    if (desde === 3) startImplant();
    const stopLoop = stage.loop((dt) => { update(dt); draw(); });

    return {
      state: S,
      teeth,
      gaps,
      stop() {
        stopLoop();
        stage.destroy();
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
      },
    };
  }

  R.games.dientes = { start };
})();
