/* Dibuja un cheque regalo en un lienzo para poder guardarlo como imagen PNG. */
(function () {
  const R = (window.Regalo = window.Regalo || {});
  const INK = '#1c1a17';
  const TRAMA = { burger: 'rgba(242, 201, 76, .4)', summit: 'rgba(63, 143, 201, .22)' };
  const F = '"Archivo", "Helvetica Neue", Arial, sans-serif';
  const MANO = '34px "Reenie Beanie", "Bradley Hand", cursive';
  const TITULO = '800 condensed 36px ' + F;
  const PRIETO = 0.91;  // el lienzo solo llega a "condensed" (75 %); la página usa 68 %
  const W = 360;        // ancho del cheque en px lógicos
  const M = 14;         // margen de papel alrededor
  const X = 19;         // borde + relleno
  const IW = W - 2 * X; // ancho útil
  const ESCALA = 3;

  function partir(ctx, texto, ancho) {
    const lineas = [];
    let linea = '';
    texto.split(/\s+/).forEach((p) => {
      const prueba = linea ? linea + ' ' + p : p;
      if (linea && ctx.measureText(prueba).width > ancho) { lineas.push(linea); linea = p; }
      else linea = prueba;
    });
    if (linea) lineas.push(linea);
    return lineas;
  }

  // como text-wrap: balance: mismas líneas, pero de largo parecido
  function equilibrar(ctx, texto, ancho) {
    let mejor = partir(ctx, texto, ancho);
    for (let a = ancho - 6; a > 60; a -= 6) {
      const l = partir(ctx, texto, a);
      if (l.length > mejor.length) break;
      mejor = l;
    }
    return mejor;
  }

  function imagen(svg) {
    return new Promise((ok, mal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => mal(new Error('dibujo'));
      i.src = 'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" '));
    });
  }

  function tarjeta(ctx, h) {
    const r = 12.5, x = 1.5, y = 1.5, w = W - 3;
    h -= 3;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Recorre el cheque de arriba abajo. Con pinta = false solo mide y devuelve el alto.
  function trazar(ctx, b, firma, img, pinta) {
    const t = (txt, x, y) => { if (pinta) ctx.fillText(txt, x, y); };
    const raya = (x1, y, x2, guiones) => {
      if (!pinta) return;
      ctx.save();
      ctx.lineWidth = 2;
      ctx.setLineDash(guiones || []);
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.stroke();
      ctx.restore();
    };
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    let y = 17;

    // cabecera
    ctx.font = '800 14px ' + F;
    t('Cheque regalo', X, y + 14);
    ctx.textAlign = 'right';
    t('Nº ' + b.num, X + IW, y + 14);
    ctx.textAlign = 'left';
    raya(X, y + 28, X + IW);
    y += 29 + 12;

    // páguese a
    ctx.font = '400 14px ' + F;
    t('Páguese a', X, y + 23);
    const x1 = X + ctx.measureText('Páguese a').width + 10;
    ctx.font = MANO;
    t('Carli', x1 + 6, y + 23);
    raya(x1, y + 30, X + IW);
    y += 31 + 12;

    // el vale, con su dibujo a la derecha
    ctx.font = TITULO;
    const titulo = equilibrar(ctx, b.vale, (IW - 82) / PRIETO);
    const altoTxt = 21 + titulo.length * 34;
    const alto = Math.max(72, altoTxt);
    const ty = y + (alto - altoTxt) / 2;
    ctx.font = '400 14px ' + F;
    t('la cantidad de', X, ty + 14);
    ctx.font = TITULO;
    if (pinta) {
      ctx.save();
      ctx.translate(X, 0);
      ctx.scale(PRIETO, 1);
      titulo.forEach((l, i) => ctx.fillText(l, 0, ty + 50 + i * 34));
      ctx.restore();
    }
    if (pinta) ctx.drawImage(img, X + IW - 72, y + (alto - 72) / 2, 72, 72);
    y += alto + 12;

    // detalle
    ctx.font = '400 15px ' + F;
    partir(ctx, b.detalle, IW).forEach((l) => { t(l, X, y + 15); y += 20.25; });
    y += 12;

    // pie: lugar y letra pequeña a la izquierda, firma a la derecha
    raya(X, y + 1, X + IW, [6, 4]);
    y += 12;
    ctx.font = MANO;
    const af = Math.max(84, ctx.measureText(firma).width + 8);
    const ai = IW - 14 - af;
    ctx.font = '700 14px ' + F;
    const lugar = partir(ctx, b.lugar, ai);
    ctx.font = '400 13px ' + F;
    const nota = partir(ctx, b.nota, ai);
    const altoIzq = lugar.length * 19 + nota.length * 17.5;
    const altoPie = Math.max(altoIzq, 52);
    let py = y + altoPie - altoIzq;
    ctx.font = '700 14px ' + F;
    lugar.forEach((l) => { t(l, X, py + 14); py += 19; });
    ctx.font = '400 13px ' + F;
    ctx.globalAlpha = 0.75;
    nota.forEach((l) => { t(l, X, py + 13); py += 17.5; });
    const fx = X + IW - af, fy = y + altoPie;
    ctx.textAlign = 'center';
    t('Firmado', fx + af / 2, fy - 4);
    ctx.globalAlpha = 1;
    if (pinta) {
      ctx.save();
      ctx.translate(fx, fy - 22);
      ctx.rotate((-4 * Math.PI) / 180);
      ctx.font = MANO;
      ctx.fillText(firma, af / 2, -6);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(af, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.textAlign = 'left';
    return y + altoPie + 17;
  }

  // Devuelve una promesa con el PNG (Blob) del cheque.
  R.chequeImagen = async function (b, firma, svg) {
    if (document.fonts && document.fonts.load) {
      const usadas = ['800 14px Archivo', '700 14px Archivo', '400 15px Archivo', '800 condensed 36px Archivo', '34px "Reenie Beanie"'];
      await Promise.all(usadas.map((f) => document.fonts.load(f).catch(() => {})));
    }
    const img = await imagen(svg);
    const lienzo = document.createElement('canvas');
    let ctx = lienzo.getContext('2d');
    const H = Math.ceil(trazar(ctx, b, firma, img, false));
    lienzo.width = (W + 2 * M) * ESCALA;
    lienzo.height = (H + 2 * M) * ESCALA;
    ctx = lienzo.getContext('2d');
    ctx.scale(ESCALA, ESCALA);
    ctx.fillStyle = '#f3ecdf';
    ctx.fillRect(0, 0, W + 2 * M, H + 2 * M);
    ctx.translate(M, M);

    // papel del cheque con su trama en diagonal
    ctx.save();
    tarjeta(ctx, H);
    ctx.clip();
    ctx.fillStyle = '#fffdf6';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = TRAMA[b.clase] || 'rgba(28, 26, 23, .08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c < W + H; c += 7 * Math.SQRT2) { ctx.moveTo(c, 0); ctx.lineTo(c - H, H); }
    ctx.stroke();
    ctx.restore();
    tarjeta(ctx, H);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();

    trazar(ctx, b, firma, img, true);
    return new Promise((ok, mal) => lienzo.toBlob((x) => (x ? ok(x) : mal(new Error('png'))), 'image/png'));
  };
})();
