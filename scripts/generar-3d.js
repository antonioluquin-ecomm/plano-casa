// Lee la planta de plano-general.html y arma recorrido-3d-datos.js (muros, aberturas y
// ambientes en metros, con el alto de cada muro) para el recorrido 3D y el cómputo de ladrillo. El plano es la única fuente: si se mueve un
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
  const alturas = {
    interior: 2.70, cielorraso: 2.60, norte: 3.00, sur: 3.85, chapa: 0.10,
    zNorte: 21.0, zSur: 13.3, zSurLav: 11.3, xLav: 12.0,     // ejes: muro norte, muro sur y muro sur del tramo del Lavadero
    corona: 0.14,                                            // los muros este y oeste pasan la chapa con una hilada de canto
    banda: [2.15, 2.45], vigaInterior: [2.50, 2.70],         // hormigón: encadenado a la vista y viga de atado de los interiores
    bajoPiso: 0.70,                                          // ladrillo de la viga de arrastre al piso (relleno de +0,70)
  };
  // la pendiente la dan los muros: 3,00 al norte, 3,85 al sur; en el tramo del Lavadero el sur está en z 11,3
  const remate = (x, z) => {
    const zs = x < alturas.xLav ? alturas.zSur : alturas.zSurLav;
    return r2(alturas.norte + (alturas.sur - alturas.norte) * (alturas.zNorte - Math.min(Math.max(z, zs), alturas.zNorte)) / (alturas.zNorte - zs));
  };

  // Cada muro de la casa: interior (lado 0) o de perímetro (lado ±1 = hacia dónde queda el exterior, en x o en z), y el
  // alto de ladrillo en cada punta. Se decide por lo que hay a cada lado, no por la clase del dibujo: "w-inst" solo
  // dice que lleva cañerías (el muro Cocina ↔ Hab. 1 es w-inst e interior).
  const salas = ambientes.filter((a) => a.tipo === 'rmfill' || a.tipo === 'pasfill');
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
    m.lado = horiz ? lado(true, m.x0, m.x1, cz) : lado(false, m.z0, m.z1, cx);
    m.h0 = topMuro(horiz, m.lado, horiz ? m.x0 : cx, horiz ? cz : m.z0);
    m.h1 = topMuro(horiz, m.lado, horiz ? m.x1 : cx, horiz ? cz : m.z1);
  });
  aber.forEach((o) => {
    const h = o.ancho / 2, horiz = o.eje === 'x';
    o.lado = horiz ? lado(true, o.cx - h, o.cx + h, o.cz) : lado(false, o.cz - h, o.cz + h, o.cx);
    o.muro = topMuro(horiz, o.lado, o.cx, o.cz);                                // alto del muro sobre el vano
  });

  const datos = { escala: 'metros; x hacia la izquierda del plano es el Este, z hacia abajo del plano es el Norte', alturas, muros, pisos: ambientes, aberturas: aber };
  ultimosAvisos = avisos;
  const lote = pisos.find((p) => p.c === 'lot');
  datos.lote = { x0: lote.x0, z0: lote.z0, x1: lote.x1, z1: lote.z1 };
  datos.pileta = (pisos.find((p) => p.c === 'water') || null);
  datos.rampas = pisos.filter((p) => p.c === 'rampfill');
  return '// Generado por scripts/generar-3d.js a partir de plano-general.html — no editar a mano.\n' +
    'window.PLANO3D = ' + JSON.stringify(datos) + ';\n';
}

module.exports = { generar, avisos: () => { generar(); return ultimosAvisos; } };

if (require.main === module) {
  const out = path.join(RAIZ, 'recorrido-3d-datos.js');
  fs.writeFileSync(out, generar());
  console.log('Escribí ' + path.relative(RAIZ, out));
  ultimosAvisos.forEach((a) => console.log('Ojo: ' + a));
}
