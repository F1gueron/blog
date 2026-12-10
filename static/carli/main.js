/* Portada: abre cada juego, guarda qué pruebas están superadas y enseña el bono. */
(function () {
  const R = window.Regalo;
  const KEY = 'regalo-carli';
  const $ = (id) => document.getElementById(id);
  const hub = $('hub'), arena = $('arena'), canvas = $('canvas'), capa = $('capa');

  const JUEGOS = {
    dientes: {
      titulo: 'Limpieza exprés',
      intro: 'Llega un paciente que no se cepilla desde el lunes. Y trae el 22 fracturado. Tienes 40 segundos para el cepillo, 50 para el hilo dental y 20 para el implante.',
      reglas: [
        'Arrastra el cepillo sobre la placa hasta que desaparezca.',
        'Los bichos verdes ensucian el diente donde se sientan: cepíllalos o tócalos.',
        'El sarro de los incisivos inferiores cuesta más. Qué te voy a contar.',
        'Fase 2, hilo dental: mételo entre dos dientes y súbelo y bájalo hasta que salga la comida. Si lo clavas en la encía, duele y pierdes tiempo.',
        'Fase 3, implante: gira la llave en círculos hasta los 35 N·cm y luego arrastra la corona a su sitio.',
      ],
      gana: (r) => 'Boca impecable en ' + r.seconds.toFixed(1) + ' s.',
      pierde: (r) =>
        r.fase === 3
          ? 'El implante se quedó a medias. Reintentas desde el implante.'
          : r.fase === 2
          ? (r.faltan === 1 ? 'Quedó 1 hueco' : 'Quedaron ' + r.faltan + ' huecos') + ' sin repasar. Reintentas desde el hilo.'
          : 'Te quedaste en el ' + r.pct + ' % de limpieza. El paciente pide otra cita.',
      bono: {
        clase: 'burger', num: '001',
        vale: 'Una Emmy Burger',
        detalle: 'O en su defecto, si ese día te apetece otra cosa, pues comemos otra cosa, pero para mí (y mi tío que ha probado más sitios ya allí), la mejor hamburguesa de NY.',
        lugar: 'Emily · Brooklyn, Nueva York',
        nota: 'No canjeable por ensalada. Hay pocas cada noche, así que se cena pronto.',
      },
    },
    triatlon: {
      titulo: 'Triatlón de bolsillo',
      intro: 'Cinco tramos seguidos y un cronómetro. Para ganar hay que entrar en meta antes que Elsa Pena, dorsal 112, que hace 1:12.',
      reglas: [
        'Natación: alterna izquierda y derecha.',
        'Transiciones: toca cada cosa en un orden legal, que los jueces miran.',
        'Bici: mantén pulsado y sujeta la aguja en la zona verde.',
        'Carrera: toca cuando el aro coincida con el círculo.',
      ],
      gana: (r) => 'Meta en ' + R.fmt(r.seconds) + '. A Elsa Pena le sacaste ' + (r.rival - r.seconds).toFixed(1) + ' s.',
      pierde: (r) => 'Meta en ' + R.fmt(r.seconds) + ', a ' + (r.seconds - r.rival).toFixed(1) + ' s de Elsa Pena. Pide revancha.',
      bono: {
        clase: 'summit', num: '002',
        vale: 'Una subida al SUMMIT',
        detalle: 'El mirador de cristal y espejos de One Vanderbilt, al lado de Grand Central, con todo Manhattan debajo.',
        lugar: 'One Vanderbilt · Manhattan, Nueva York',
        nota: 'No vale subir por las escaleras, aunque te lo pida el cuerpo.',
      },
    },
  };

  let hechas = {};
  try { hechas = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(hechas)); } catch (e) {} };

  let partida = null;   // juego en marcha
  let actual = null;    // id del juego abierto

  function pintarHub() {
    document.querySelectorAll('.prueba').forEach((b) => {
      const ok = !!hechas[b.dataset.game];
      b.classList.toggle('hecha', ok);
      // la etiqueta solo aparece cuando la prueba está superada
      const estado = b.querySelector('[data-estado]');
      estado.textContent = ok ? 'Cheque conseguido' : '';
      estado.hidden = !ok;
    });
    pintarBonos();
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function boton(texto, solido, fn) {
    const b = el('button', 'btn' + (solido ? ' btn--solid' : ''), texto);
    b.addEventListener('click', fn);
    return b;
  }
  function panel(nodos) {
    capa.replaceChildren();
    const p = el('div', 'panel');
    nodos.forEach((n) => n && p.appendChild(n));
    capa.appendChild(p);
    capa.hidden = false;
    const primero = p.querySelector('.btn--solid');
    if (primero) primero.focus({ preventScroll: true });
  }
  const FIRMA = 'Figui';
  const DIBUJOS = {
    burger:
      '<svg viewBox="0 0 96 96" aria-hidden="true"><g stroke="#1c1a17" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M12 44C12 20 84 20 84 44z" fill="#d99a4a"/>' +
      '<path d="M36 28l6 6M52 26l6 6" fill="none"/>' +
      '<path d="M10 46h76L72 60 58 46z" fill="#f2c94c"/>' +
      '<rect x="12" y="54" width="72" height="13" rx="6.5" fill="#6b3f2a"/>' +
      '<path d="M14 71h68v3c0 7-6 10-12 10H26c-6 0-12-3-12-10z" fill="#d99a4a"/></g></svg>',
    summit:
      '<svg viewBox="0 0 96 96" aria-hidden="true"><g stroke="#1c1a17" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
      '<circle cx="76" cy="22" r="9" fill="#f2c94c"/>' +
      '<path d="M12 88V60h16v28M68 88V50h16v38" fill="#fffdf6"/>' +
      '<path d="M32 88l3-50 9-14h10l6 20 3 44z" fill="#cfe6f5"/>' +
      '<path d="M49 24V6M37 52h21M36 66h24" fill="none"/>' +
      '<path d="M6 88h84" fill="none"/></g></svg>',
  };

  // El cheque regalo: se enseña al ganar y se queda en la portada.
  function cheque(j) {
    const b = j.bono;
    const c = el('article', 'cheque cheque--' + b.clase);
    const cab = el('header', 'cheque__cab');
    cab.appendChild(el('span', null, 'Cheque regalo'));
    cab.appendChild(el('span', null, 'Nº ' + b.num));
    const a = el('p', 'cheque__campo');
    a.appendChild(el('span', null, 'Páguese a'));
    a.appendChild(el('i', 'cheque__mano', 'Carli'));
    const vale = el('div', 'cheque__vale');
    const txt = el('div');
    txt.appendChild(el('span', null, 'la cantidad de'));
    txt.appendChild(el('strong', null, b.vale));
    vale.appendChild(txt);
    const dib = el('div', 'cheque__dib');
    dib.innerHTML = DIBUJOS[b.clase];
    vale.appendChild(dib);
    const pie = el('footer', 'cheque__pie');
    const datos = el('div');
    datos.appendChild(el('b', null, b.lugar));
    datos.appendChild(el('span', null, b.nota));
    const firma = el('div', 'cheque__firma');
    firma.appendChild(el('i', 'cheque__mano', FIRMA));
    firma.appendChild(el('span', null, 'Firmado'));
    pie.appendChild(datos);
    pie.appendChild(firma);
    [cab, a, vale, el('p', 'cheque__det', b.detalle), pie].forEach((n) => c.appendChild(n));
    return c;
  }

  // La imagen del cheque se prepara nada más enseñarlo, para que al tocar
  // "Guardar cheque" ya esté lista (el móvil solo deja compartir en el propio toque).
  const ARCHIVO = { burger: 'cheque-emmy-burger.png', summit: 'cheque-summit.png' };
  function imagenDe(j) {
    const b = j.bono;
    if (!b.imagen) {
      b.imagen = R.chequeImagen(b, FIRMA, DIBUJOS[b.clase]).then(
        (blob) => (b.blob = blob),
        () => { b.imagen = null; }
      );
    }
    return b.imagen;
  }
  async function guardarCheque(j, btn) {
    const b = j.bono;
    if (!b.blob) {
      btn.disabled = true;
      await imagenDe(j);
      btn.disabled = false;
    }
    if (!b.blob) { btn.textContent = 'No se pudo crear la imagen'; return; }
    const nombre = ARCHIVO[b.clase];
    // en el móvil, la hoja de compartir deja guardarla en Fotos o mandarla
    const tactil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (tactil && typeof File === 'function' && navigator.canShare) {
      const archivo = new File([b.blob], nombre, { type: 'image/png' });
      if (navigator.canShare({ files: [archivo] })) {
        try { await navigator.share({ files: [archivo] }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
      }
    }
    const url = URL.createObjectURL(b.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  function botonGuardar(j) {
    imagenDe(j);
    const btn = boton('Guardar cheque', false, () => guardarCheque(j, btn));
    return btn;
  }

  function pintarBonos() {
    const ids = Object.keys(JUEGOS).filter((id) => hechas[id]);
    const caja = $('bonos');
    caja.hidden = ids.length === 0;
    $('bonos-nota').textContent =
      ids.length === 2
        ? 'Las dos pruebas superadas. Ya solo queda cruzar el charco.'
        : 'Uno cobrado. El otro sigue esperando en su prueba.';
    $('bonos-lista').replaceChildren(...ids.map((id) => {
      const caja = el('div', 'bono');
      caja.appendChild(cheque(JUEGOS[id]));
      caja.appendChild(botonGuardar(JUEGOS[id]));
      return caja;
    }));
  }

  function abrir(id) {
    actual = id;
    const j = JUEGOS[id];
    $('titulo').textContent = j.titulo;
    arena.hidden = false;
    hub.hidden = true;
    document.body.classList.add('jugando');
    const lista = el('ul');
    j.reglas.forEach((r) => lista.appendChild(el('li', null, r)));
    const botones = el('div', 'botones');
    botones.appendChild(boton('Empezar', true, jugar));
    panel([el('h2', null, j.titulo), el('p', null, j.intro), lista, botones]);
    // un fotograma de fondo detrás del panel
    parar();
    partida = R.games[id].start(canvas, { onWin() {}, onLose() {} });
    requestAnimationFrame(() => { if (!capa.hidden) parar(); });
  }

  function parar() {
    if (partida) { partida.stop(); partida = null; }
  }

  function jugar(fase) {
    R.sfx.unlock();
    parar();
    capa.hidden = true;
    partida = R.games[actual].start(canvas, { onWin: ganar, onLose: perder, fase: fase === 2 || fase === 3 ? fase : 1 });
    R.partida = partida;
  }

  function ganar(r) {
    const j = JUEGOS[actual];
    hechas[actual] = true;
    guardar();
    pintarHub();
    const botones = el('div', 'botones');
    botones.appendChild(boton('Volver', true, cerrar));
    botones.appendChild(botonGuardar(j));
    botones.appendChild(boton('Jugar otra vez', false, jugar));
    const c = cheque(j);
    c.classList.add('cheque--nuevo');
    panel([el('h2', null, '¡Prueba superada!'), el('p', 'panel__marca', j.gana(r)), c, botones]);
  }

  function perder(r) {
    const j = JUEGOS[actual];
    const botones = el('div', 'botones');
    botones.appendChild(boton('Reintentar', true, () => jugar(r.fase)));
    botones.appendChild(boton('Salir', false, cerrar));
    panel([el('h2', null, 'Casi'), el('p', 'panel__marca', j.pierde(r)), botones]);
  }

  function cerrar() {
    parar();
    capa.hidden = true;
    arena.hidden = true;
    hub.hidden = false;
    document.body.classList.remove('jugando');
    actual = null;
  }

  document.querySelectorAll('.prueba').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.game)));
  $('salir').addEventListener('click', cerrar);
  $('sonido').addEventListener('click', (ev) => {
    R.muted = !R.muted;
    ev.currentTarget.textContent = 'Sonido: ' + (R.muted ? 'no' : 'sí');
    ev.currentTarget.setAttribute('aria-pressed', String(!R.muted));
  });
  // nada de zoom por doble toque ni menú contextual encima del juego
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  pintarHub();
})();
