// Lee la planta de plano-general.html y arma recorrido-3d-datos.js (muros, aberturas y
// ambientes en metros, con el alto de cada muro) para el recorrido 3D y el cómputo de ladrillo. Los muebles salen
// de la capa "amoblamiento" de cada ficha de ambiente. El plano es la única fuente: si se mueve un
// muro o una ventana ahí, se corre este script y el 3D la sigue.
//
//   node scripts/generar-3d.js            escribe recorrido-3d-datos.js
//   require('./generar-3d').generar()     devuelve el texto (lo usa revisar.js para comprobar que está al día)
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const ESC = 32;            // px del dibujo por metro
const OX = 92, OY = 92;    // esquina noroeste... del lote en el dibujo (px)

const r2 = (v) => Math.round(v * 100) / 100;
const mx = (px) => r2((px - OX) / ESC);
const mz = (py) => r2((py - OY) / ESC);

function atributos(s) {
  const a = {};
  s.replace(/([\w:-]+)="([^"]*)"/g, (_, k, v) => { a[k] = v; });
  return a;
}

let ultimosAvisos = [];
function generar() {
  const html = fs.readFileSync(path.join(RAIZ, 'plano-general.html'), 'utf8');
  const ini = html.indexOf('<svg viewBox="0 0 696 1144"');
  const fin = html.indexOf('<g class="cotas-layer', ini);
  if (ini < 0 || fin < 0) throw new Error('No encontré la planta en plano-general.html');
  const svg = html.slice(ini, fin);

  const reEl = /<(rect|line|path|text)\b([^>]*?)(?:\/>|>([^<]*)<\/text>)/g;
  const muros = [], pisos = [], textos = [], aberturas = [];
  let m, ultima = null;
  while ((m = reEl.exec(svg))) {
    const tag = m[1], a = atributos(m[2]), cls = (a.class || '').split(/\s+/);
    if (tag === 'rect') {
      const x = +a.x, y = +a.y, w = +a.width, h = +a.height;
      const c = cls[0];
      if (c === 'gap') {
        ultima = { x, y, w, h, win: false, glass: false, leaf: null, label: '' };
        aberturas.push(ultima);
      } else if (c === 'w' || c === 'w-ext' || c === 'w-inst' || c === 'w-int') {
        muros.push({ c, existente: cls.includes('w-existing'), x0: mx(x), z0: mz(y), x1: mx(x + w), z1: mz(y + h) });
      } else if (['lot', 'galfill', 'garfill', 'rmfill', 'pasfill', 'rampfill', 'water', 'asad'].includes(c)) {
        pisos.push({ c, x0: mx(x), z0: mz(y), x1: mx(x + w), z1: mz(y + h) });
      }
    } else if (tag === 'line' && ultima) {
      if (cls[0] === 'win') ultima.win = true;
      if (cls[0] === 'glass') ultima.glass = true;
      if (cls[0] === 'leaf') ultima.leaf = { hx: mx(+a.x1), hz: mz(+a.y1), ex: mx(+a.x2), ez: mz(+a.y2) };
    } else if (tag === 'text') {
      const t = (m[3] || '').trim();
      if (cls[0] === 'ab' && ultima && !ultima.label) ultima.label = t;
      else if (['rn', 'rx'].includes(cls[0])) textos.push({ c: cls[0], x: mx(+a.x), z: mz(+a.y), t });
    }
  }

  // Ambientes: cada piso con nombre (texto "rn" que cae adentro)
  const ambientes = pisos.filter((p) => p.c !== 'lot' && p.c !== 'rampfill')
    .map((p) => ({ nombre: p.c === 'pasfill' ? 'Pasillo' : '', tipo: p.c, x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1 }));
  const area = (a) => (a.x1 - a.x0) * (a.z1 - a.z0);
  textos.filter((t) => t.c === 'rn').forEach((t) => {
    // cada nombre es del ambiente más chico que lo contiene (el Lavadero cae dentro del rectángulo de la Galería)
    const cand = ambientes.filter((a) => !a.nombre && t.x > a.x0 && t.x < a.x1 && t.z > a.z0 && t.z < a.z1)
      .sort((p, q) => area(p) - area(q))[0];
    if (cand) cand.nombre = t.t;
  });
  ambientes.forEach((a) => { if (!a.nombre && a.tipo === 'asad') a.nombre = 'Garrafa'; });
  const ambienteEn = (x, z) => ambientes.filter((a) => a.tipo === 'rmfill' || a.tipo === 'pasfill')
    .find((a) => x > a.x0 - 0.2 && x < a.x1 + 0.2 && z > a.z0 - 0.2 && z < a.z1 + 0.2);

  // Planilla de aberturas (alto y alféizar reales; el dibujo solo da el ancho y la posición)
  const planilla = [];
  const tabla = html.slice(html.indexOf('<h2>Planilla de aberturas</h2>'));
  tabla.slice(0, tabla.indexOf('</table>')).replace(/<tr><td>([^<]+)<\/td><td>([^<]+)<\/td><td>([^<]+)<\/td><td class="n">([\d.]+)<\/td><td class="n">([\d.]+)<\/td><td class="n">([^<]+)<\/td><\/tr>/g,
    (_, ref, tipo, ubic, ancho, alto, desde) => { planilla.push({ ref, tipo, ubic, ancho: +ancho, alto: +alto, desde: /^[\d.]+$/.test(desde) ? +desde : null }); });
  const fila = (ref, pred) => planilla.find((f) => f.ref === ref && (!pred || pred(f)));

  // Aberturas: ventana, puerta o paño corredizo, con alféizar y altura
  const aber = aberturas.map((g) => {
    const horiz = g.w > g.h;
    const cx = mx(g.x + g.w / 2), cz = mz(g.y + g.h / 2);
    const largo = r2((horiz ? g.w : g.h) / ESC);
    const o = { eje: horiz ? 'x' : 'z', cx, cz, ancho: largo, etiqueta: g.label };
    if (g.win) {
      const amb = ambienteEn(cx, cz);
      const lav = !!(amb && amb.nombre === 'Lavadero');
      const f = fila(g.label, (q) => /^Vent/.test(q.tipo) && (lav ? /Lavadero/.test(q.ubic) : !/Lavadero/.test(q.ubic)));
      if (!f) throw new Error('La ventana ' + g.label + ' del dibujo no está en la planilla de aberturas');
      o.tipo = 'ventana';
      o.alfeizar = f.desde;
      o.tope = r2(f.desde + f.alto);
    } else if (g.glass) {
      const f = fila(g.label.replace(/ corrediza$/, ''));
      o.tipo = 'corrediza';
      o.alto = f ? f.alto : 2.1;
    } else if (g.leaf) {
      const f = fila(g.label.replace(/ vidriada$/, ''));
      o.tipo = 'puerta';
      o.alto = f ? f.alto : 2.0;
      o.hoja = g.leaf;
      o.vidriada = /vidriada/.test(g.label);
    } else {
      o.tipo = 'vano';
    }
    return o;
  });

  // Extremos de muro contra los vanos: el dibujo alarga cada tramo medio espesor (0,075) hacia la abertura o lo deja
  // corto; acá se recortan o estiran para que el muro termine justo en el borde del vano de la planilla. Si la
  // diferencia pasa de 0,10 m, el dibujo está mal (un muro que tapa la ventana o un hueco de más) y se avisa.
  const avisos = [];
  aber.forEach((o) => {
    const h = o.ancho / 2, a0 = r2((o.eje === 'x' ? o.cx : o.cz) - h), a1 = r2((o.eje === 'x' ? o.cx : o.cz) + h);
    muros.forEach((w) => {
      const horiz = (w.x1 - w.x0) > (w.z1 - w.z0);
      if (horiz !== (o.eje === 'x')) return;
      const eje = horiz ? (w.z0 + w.z1) / 2 : (w.x0 + w.x1) / 2;
      if (Math.abs(eje - (o.eje === 'x' ? o.cz : o.cx)) > 0.06) return;
      const k0 = horiz ? 'x0' : 'z0', k1 = horiz ? 'x1' : 'z1';
      const nota = (d, lado) => { if (Math.abs(d) > 0.1) avisos.push(o.etiqueta + ' en (' + o.cx + ', ' + o.cz + '): el muro ' + (d > 0 ? 'se mete ' : 'queda corto ') + Math.abs(r2(d)) + ' m ' + lado); };
      // un hueco entre el muro y el vano no es error si lo cierra un muro que llega de costado (encuentro en T)
      const tapado = (p) => muros.some((q) => q !== w && (horiz ? (p > q.x0 && p < q.x1 && eje > q.z0 - 0.01 && eje < q.z1 + 0.01) : (p > q.z0 && p < q.z1 && eje > q.x0 - 0.01 && eje < q.x1 + 0.01)));
      if (w[k1] > a0 - 0.2 && w[k1] < a1 && w[k0] < a0) { if (w[k1] > a0 || !tapado((w[k1] + a0) / 2)) nota(w[k1] - a0, 'antes del vano'); w[k1] = a0; }
      else if (w[k0] < a1 + 0.2 && w[k0] > a0 && w[k1] > a1) { if (w[k0] < a1 || !tapado((w[k0] + a1) / 2)) nota(a1 - w[k0], 'después del vano'); w[k0] = a1; }
    });
  });

  // Alturas de la casa (instructivo-obra-gruesa › Esquema de alturas). El encadenado a la vista y el coronamiento de los
  // muros este y oeste por encima de la chapa salen de las fotos de obra del 30/11 (ver obra.html).
  // El Lavadero NO es parte de la casa construida: se hace junto con la galería y queda bajo su techo. El techo de la
  // casa es un solo faldón desde el muro sur (z 13,3, Antebaño incluido) hasta el norte.
  const alturas = {
    interior: 2.70, cielorraso: 2.60, norte: 3.00, sur: 3.85, chapa: 0.10,
    zNorte: 21.0, zSur: 13.3,                                // ejes de los muros norte y sur de la casa
    corona: 0.14,                                            // los muros este y oeste pasan la chapa con una hilada de canto
    banda: [2.15, 2.45], vigaInterior: [2.50, 2.70],         // hormigón: encadenado a la vista y viga de atado de los interiores
    bajoPiso: 0.70,                                          // ladrillo de la viga de arrastre al piso (relleno de +0,70)
    // techo de la galería (etapa futura, cubre también el Lavadero): faldón propio contra la pared sur, cae al sur.
    // El diseño no fija estas medidas: apoyo a 3,40 m en el remonte, 10 % de pendiente, alero hasta z 8,0.
    galeria: { apoyo: 3.40, pendiente: 0.10, zBorde: 8.3, zAlero: 8.0 },
  };
  // la pendiente la dan los muros: 3,00 al norte, 3,85 al sur
  const remate = (x, z) => r2(alturas.norte + (alturas.sur - alturas.norte) * (alturas.zNorte - Math.min(Math.max(z, alturas.zSur), alturas.zNorte)) / (alturas.zNorte - alturas.zSur));
  // muros del Lavadero: llegan hasta abajo del techo de la galería
  const bajoGaleria = (z) => r2(alturas.galeria.apoyo - alturas.galeria.pendiente * (alturas.zSur - 0.075 - z) - 0.02);
  const esLavadero = (x, z) => x > 11.85 && z < alturas.zSur - 0.05;

  // El muro oeste corre de corrido desde el Lavadero hasta el Baño: se corta en el muro sur, para que cada parte sea de su etapa
  muros.slice().forEach((m) => {
    const vert = (m.z1 - m.z0) > (m.x1 - m.x0);
    if (vert && m.z0 < alturas.zSur - 0.1 && m.z1 > alturas.zSur + 0.1 && (m.x0 + m.x1) / 2 > 11.85) {
      muros.splice(muros.indexOf(m) + 1, 0, Object.assign({}, m, { z0: alturas.zSur }));
      m.z1 = alturas.zSur;
    }
  });

  // Cada muro de la casa: interior (lado 0) o de perímetro (lado ±1 = hacia dónde queda el exterior, en x o en z), y el
  // alto de ladrillo en cada punta. Se decide por lo que hay a cada lado, no por la clase del dibujo: "w-inst" solo
  // dice que lleva cañerías (el muro Cocina ↔ Hab. 1 es w-inst e interior). El Lavadero no cuenta como ambiente de la
  // casa: el muro Antebaño ↔ Lavadero es hoy el muro sur.
  const salas = ambientes.filter((a) => (a.tipo === 'rmfill' || a.tipo === 'pasfill') && a.nombre !== 'Lavadero');
  const enSala = (x, z) => salas.some((a) => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1);
  const lado = (horiz, a0, a1, eje) => {
    const cuenta = (s) => [0.25, 0.5, 0.75].filter((t) => { const a = a0 + (a1 - a0) * t; return horiz ? enSala(a, eje + s * 0.3) : enSala(eje + s * 0.3, a); }).length;
    const p = cuenta(1), n = cuenta(-1);
    return p >= 2 && n >= 2 ? 0 : (p < n ? 1 : -1);
  };
  const esCasa = (m) => {
    const cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2;
    return m.c !== 'w' && !m.existente && cx > 4.3 && cx < 14.7 && cz > 11.1 && cz < 21.2;
  };
  const topMuro = (horiz, ld, x, z) => ld === 0 ? alturas.interior : r2(remate(x, z) + (horiz ? 0 : alturas.corona));
  muros.forEach((m) => {
    if (!esCasa(m)) return;
    const horiz = (m.x1 - m.x0) > (m.z1 - m.z0), cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2;
    m.casa = true;
    if (esLavadero(cx, cz)) {                                                 // etapa de la galería
      m.etapa = 'galeria'; m.lado = horiz ? (cz < 12 ? -1 : 1) : (cx < 13 ? -1 : 1);
      m.h0 = bajoGaleria(horiz ? cz : m.z0); m.h1 = bajoGaleria(horiz ? cz : m.z1);
      return;
    }
    m.lado = horiz ? lado(true, m.x0, m.x1, cz) : lado(false, m.z0, m.z1, cx);
    m.h0 = topMuro(horiz, m.lado, horiz ? m.x0 : cx, horiz ? cz : m.z0);
    m.h1 = topMuro(horiz, m.lado, horiz ? m.x1 : cx, horiz ? cz : m.z1);
  });
  aber.forEach((o) => {
    const h = o.ancho / 2, horiz = o.eje === 'x';
    if (esLavadero(o.cx, o.cz)) { o.etapa = 'galeria'; o.lado = horiz ? -1 : (o.cx < 13 ? -1 : 1); o.muro = bajoGaleria(o.cz); return; }
    o.lado = horiz ? lado(true, o.cx - h, o.cx + h, o.cz) : lado(false, o.cz - h, o.cz + h, o.cx);
    o.muro = topMuro(horiz, o.lado, o.cx, o.cz);                                // alto del muro sobre el vano
  });
  // Paso Antebaño → Lavadero: mientras no esté el Lavadero, ahí va su puerta vidriada (provisoria, sólo en la obra de hoy).
  // Es un hueco del muro sur entre el muro x 12 y el tramo que arranca en x 12,93.
  {
    const tramo = muros.find((m) => m.casa && !m.etapa && Math.abs((m.z0 + m.z1) / 2 - alturas.zSur) < 0.06 && m.x0 > 12.5 && m.x0 < 13.2);
    if (tramo) {
      const a0 = 12.075, a1 = tramo.x0, cx = r2((a0 + a1) / 2);
      aber.push({ eje: 'x', cx, cz: alturas.zSur, ancho: r2(a1 - a0), etiqueta: 'P 0.80 vidriada (provisoria)', tipo: 'puerta', alto: 2.0,
        vidriada: true, provisoria: true, lado: -1, muro: topMuro(true, -1, cx, alturas.zSur),
        hoja: { hx: r2(a0 + 0.02), hz: alturas.zSur, ex: r2(a0 + 0.02), ez: r2(alturas.zSur + 0.8) } });
    }
  }

  // ───────── Amoblamiento: la capa "amoblamiento" del esquema de cada ficha de ambiente ─────────
  // Los esquemas van a 50 px/m, con el mismo norte que el plano, y el punto (14, 14) cae en el eje de los muros del
  // rincón noreste... del ambiente (arriba a la izquierda). Cada forma se clasifica por su color, tamaño y rótulo.
  const FICHAS = [
    { archivo: 'living-comedor', x0: 4.5, z0: 13.3 },
    { archivo: 'cocina', x0: 8.0, z0: 13.3 },
    { archivo: 'habitacion-1', x0: 10.0, z0: 13.3 },
    { archivo: 'habitacion-2', x0: 8.0, z0: 17.5 },
    { archivo: 'habitacion-3', x0: 11.0, z0: 17.5 },
    { archivo: 'bano-lavadero', x0: 12.0, z0: 11.3 },
    // la ficha de la Galería dibuja el muro de la casa abajo (y = 194): en el tramo del Lavadero ese muro está en z 11,3
    { archivo: 'galeria', x0: 3.5, abajo: 194, muroZ: (x) => (x > 12 && x < 14.5 ? 11.3 : 13.3) },
    { archivo: 'garage', x0: 6.0, z0: 24.0 },
  ];
  const PXM = 50;
  const muebles = [], ventiladores = [];
  FICHAS.forEach((f) => {
    const h = fs.readFileSync(path.join(RAIZ, 'ambientes', f.archivo + '.html'), 'utf8');
    // ventiladores de techo: puntos de la capa de electricidad cuyo rótulo dice "Ventilador de techo"
    const ie = h.indexOf('data-layer="electricidad"');
    if (ie >= 0) {
      const capaE = h.slice(ie, h.indexOf('</g>', ie));
      capaE.replace(/<circle([^>]*)><title>([^<]*)<\/title>/g, (_, at, tit) => {
        if (!/^Ventilador de techo/.test(tit)) return;
        const a = atributos(at), x = r2(f.x0 + (+a.cx - 14) / PXM);
        ventiladores.push({ x, z: r2(f.z0 + (+a.cy - 14) / PXM), ficha: f.archivo });
      });
    }
    const i = h.indexOf('data-layer="amoblamiento"');
    if (i < 0) return;
    const capa = h.slice(i, h.indexOf('</g>', i));
    const X = (px) => r2(f.x0 + (px - 14) / PXM);
    const Z = (px, x) => r2(f.abajo !== undefined ? f.muroZ(x) - (f.abajo - px) / PXM : f.z0 + (px - 14) / PXM);
    const els = [];
    capa.replace(/<(rect|circle|path|line|text)\b([^>]*?)(?:\/>|>([^<]*)<\/text>)/g, (_, tag, at, txt) => { els.push({ tag, a: atributos(at), txt: (txt || '').trim() }); });
    const textos = els.filter((e) => e.tag === 'text').map((e) => ({ x: +e.a.x, y: +e.a.y, t: e.txt }));
    els.forEach((e, k) => {
      const a = e.a;
      let bx;                                                       // caja en px del esquema
      if (e.tag === 'rect') bx = [+a.x, +a.y, +a.x + +a.width, +a.y + +a.height];
      else if (e.tag === 'circle') bx = [+a.cx - +a.r, +a.cy - +a.r, +a.cx + +a.r, +a.cy + +a.r];
      else if (e.tag === 'path' && /^M[\d.\sL]+Z$/.test((a.d || '').trim()) && a.fill && a.fill !== 'none') {
        const ps = a.d.match(/[\d.]+/g).map(Number);
        const xs = ps.filter((_, j) => j % 2 === 0), ys = ps.filter((_, j) => j % 2 === 1);
        bx = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        e.poly = xs.map((x, j) => [x, ys[j]]);
      } else if (e.tag === 'line') bx = [Math.min(+a.x1, +a.x2), Math.min(+a.y1, +a.y2), Math.max(+a.x1, +a.x2), Math.max(+a.y1, +a.y2)];
      else return;
      // rótulo: los textos que caen adentro de la forma y los que la siguen en el dibujo (antes de la próxima forma rellena)
      const partes = textos.filter((t) => t.x >= bx[0] && t.x <= bx[2] && t.y >= bx[1] && t.y <= bx[3]).map((t) => t.t);
      for (let j = k + 1; j < els.length && j <= k + 3; j++) { if (els[j].tag === 'text') partes.push(els[j].txt); else if (els[j].tag === 'rect') break; }
      const rotulo = partes.join(' ');
      const w = (bx[2] - bx[0]) / PXM, d = (bx[3] - bx[1]) / PXM, lo = Math.max(w, d), co = Math.min(w, d);
      const fill = a.fill || '', stroke = a.stroke || '', rayado = !!a['stroke-dasharray'];
      let tipo = null;
      if (e.tag === 'line') {
        if (f.archivo === 'bano-lavadero' && stroke === '#1f7fae' && bx[1] >= 283 && lo >= 0.15) tipo = 'mampara';
      } else if (e.poly) tipo = 'mesada';
      else if (stroke === '#1f7fae' && fill === '#e3ecf2') tipo = rayado ? 'condensadora' : 'split';
      else if (fill === '#e3ecf2') tipo = f.archivo === 'living-comedor' ? 'sillon' : 'cama';
      else if (fill === '#e6e1d5') tipo = 'auto';
      else if (fill === '#eef4f1') tipo = lo >= 1.2 ? 'ducha' : /Pileta/.test(rotulo) ? 'pileta' : /Lavam\.\+/.test(rotulo) ? 'lavamanos' : /Lavam/.test(rotulo) ? 'vanitory'
        : /Inod/.test(rotulo) ? 'inodoro' : /Bidet/.test(rotulo) ? 'bidet' : null;
      else if (e.tag === 'circle') tipo = co >= 0.2 && /Term/.test(rotulo) ? 'termotanque' : null;
      else if (fill === 'none') tipo = /alacena/.test(rotulo) ? 'alacena' : null;
      else if (fill === '#eae6da') {
        if (/Lavarr/.test(rotulo)) tipo = 'lavarropas';
        else if (f.archivo === 'cocina') tipo = a.rx ? 'bacha' : lo >= 1.2 ? 'barra' : co >= 0.64 ? 'heladera' : 'anafe';
        else if (f.archivo === 'galeria' && a.rx && lo < 1) tipo = 'parrilla';
        else if (f.archivo === 'galeria' && lo < 1.2 && co < 0.6 && lo > 0.6) tipo = 'mesadaAsador';
        else if (a.rx) tipo = lo >= 1.0 ? 'mesa' : 'ratona';
        else if (lo < 0.5) tipo = /galeria|living/.test(f.archivo) ? 'silla' : 'mesaluz';
        else tipo = co >= 0.5 ? 'ropero' : 'tv';
      }
      if (!tipo) return;
      const x0 = X(bx[0]), x1 = X(bx[2]);
      const m = { tipo, x0, x1, z0: Z(bx[1], (x0 + x1) / 2), z1: Z(bx[3], (x0 + x1) / 2), ficha: f.archivo };
      if (e.poly) m.poly = e.poly.map(([px, py]) => [X(px), Z(py, (x0 + x1) / 2)]);
      muebles.push(m);
    });
  });
  // Los esquemas dibujan hasta el eje del muro: se corre cada mueble lo justo para que no se meta en el ladrillo
  // obstáculos: los muros de la casa y el antepecho de cada ventana (bajo una ventana no hay tramo de muro en el dibujo)
  const murosCasa = muros.filter((m) => m.casa).concat(aber.filter((o) => o.tipo === 'ventana').map((o) => {
    const h = o.ancho / 2, t = 0.075;
    return o.eje === 'x' ? { x0: o.cx - h, x1: o.cx + h, z0: o.cz - t, z1: o.cz + t } : { x0: o.cx - t, x1: o.cx + t, z0: o.cz - h, z1: o.cz + h };
  }));
  muebles.forEach((m) => {
    if (m.tipo === 'mampara' || m.tipo === 'condensadora' || m.tipo === 'auto') return;
    for (let it = 0; it < 3; it++) murosCasa.forEach((w) => {
      const ox = Math.min(m.x1, w.x1) - Math.max(m.x0, w.x0), oz = Math.min(m.z1, w.z1) - Math.max(m.z0, w.z0);
      if (ox <= 0.001 || oz <= 0.001) return;
      let dx = 0, dz = 0;
      if (ox < oz) dx = (m.x0 + m.x1) / 2 < (w.x0 + w.x1) / 2 ? -ox : ox; else dz = (m.z0 + m.z1) / 2 < (w.z0 + w.z1) / 2 ? -oz : oz;
      if (Math.abs(dx) > 0.2 || Math.abs(dz) > 0.2) return;                 // atraviesa el muro de verdad (barra, alacena larga): no se toca
      m.x0 = r2(m.x0 + dx); m.x1 = r2(m.x1 + dx); m.z0 = r2(m.z0 + dz); m.z1 = r2(m.z1 + dz);
      if (m.poly) m.poly = m.poly.map(([x, z]) => [r2(x + dx), r2(z + dz)]);
    });
    // si va de muro a muro (la ducha, la mesada) no entra corriéndolo: se recorta contra la cara del muro
    murosCasa.forEach((w) => {
      const ox = Math.min(m.x1, w.x1) - Math.max(m.x0, w.x0), oz = Math.min(m.z1, w.z1) - Math.max(m.z0, w.z0);
      if (ox <= 0.001 || oz <= 0.001 || ox > 0.2 && oz > 0.2) return;
      const recorta = (v) => r2(v);
      if (ox < oz) { if ((m.x0 + m.x1) / 2 < (w.x0 + w.x1) / 2) m.x1 = recorta(w.x0); else m.x0 = recorta(w.x1); }
      else { if ((m.z0 + m.z1) / 2 < (w.z0 + w.z1) / 2) m.z1 = recorta(w.z0); else m.z0 = recorta(w.z1); }
      if (m.poly) m.poly = m.poly.map(([x, z]) => [Math.min(Math.max(x, m.x0), m.x1), Math.min(Math.max(z, m.z0), m.z1)]);
    });
  });

  const datos = { escala: 'metros; x hacia la izquierda del plano es el Este, z hacia abajo del plano es el Norte', alturas, muros, pisos: ambientes, aberturas: aber, muebles, ventiladores };
  ultimosAvisos = avisos;
  const lote = pisos.find((p) => p.c === 'lot');
  datos.lote = { x0: lote.x0, z0: lote.z0, x1: lote.x1, z1: lote.z1 };
  datos.pileta = (pisos.find((p) => p.c === 'water') || null);
  datos.rampas = pisos.filter((p) => p.c === 'rampfill');
  return '// Generado por scripts/generar-3d.js a partir de plano-general.html — no editar a mano.\n' +
    'window.PLANO3D = ' + JSON.stringify(datos) + ';\n';
}

// Las páginas cargan los datos como recorrido-3d-datos.js?v=<huella del contenido>: así el navegador (o GitHub Pages)
// no sirve una copia vieja después de regenerarlos.
const PAGINAS_CON_DATOS = ['recorrido-3d.html', 'computo.html'];
const huella = (texto) => require('crypto').createHash('sha1').update(texto).digest('hex').slice(0, 10);
const conVersion = (html, texto) => html.replace(/recorrido-3d-datos\.js(\?v=[0-9a-f]+)?"/g, 'recorrido-3d-datos.js?v=' + huella(texto) + '"');

module.exports = { generar, avisos: () => { generar(); return ultimosAvisos; }, PAGINAS_CON_DATOS, conVersion };

if (require.main === module) {
  const out = path.join(RAIZ, 'recorrido-3d-datos.js');
  const texto = generar();
  fs.writeFileSync(out, texto);
  console.log('Escribí ' + path.relative(RAIZ, out));
  PAGINAS_CON_DATOS.forEach((f) => {
    const ruta = path.join(RAIZ, f), html = fs.readFileSync(ruta, 'utf8'), nuevo = conVersion(html, texto);
    if (nuevo !== html) { fs.writeFileSync(ruta, nuevo); console.log('Actualicé la versión de los datos en ' + f); }
  });
  ultimosAvisos.forEach((a) => console.log('Ojo: ' + a));
}
