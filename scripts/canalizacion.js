// Arma las tablas de canalizacion.html (caños del tablero, bajadas por las paredes y materiales de "ahora")
// y la tabla de caños del tablero de electricidad.html, desde un solo lugar:
//   - los caños que salen del tablero están definidos acá (CANOS);
//   - las bajadas salen de los puntos de pared de scripts/electricidad-ambientes.js (llaves, tomas, aires, extractor).
// Uso: node scripts/canalizacion.js   (reescribe canalizacion.html y la tabla del tablero de electricidad.html)
// El chequeo (scripts/revisar.js) avisa si quedó desactualizado.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { AMBIENTES } = require('./electricidad-ambientes');

// ---------- datos ----------
// Sección exterior aproximada de cada cable (mm²), con aislación: 1,5 mm² ≈ 3,1 mm de diámetro, 2,5 mm² ≈ 3,7 mm.
const AREA = { 1.5: 7.5, 2.5: 10.8 };
// Diámetro interior aproximado del caño de PVC rígido semipesado (mm).
const DI = { 20: 16.4, 25: 21.4, 32: 27.8 };
const OCUP_MAX = 35; // % máximo de la sección del caño ocupada por cables
// Cada circuito lleva fase, neutro y tierra (3 cables de la misma sección).
const CIRC = {
  // IUG 1, 2 y 4 llevan además las tomas de entrada (en la caja de la llave): van en 2,5 mm²
  IUG1: ['IUG 1', 2.5], IUG2: ['IUG 2', 2.5], IUG3: ['IUG 3', 1.5], IUG4: ['IUG 4', 2.5],
  TUG1: ['TUG 1', 2.5], TUG2: ['TUG 2', 2.5], TUG3: ['TUG 3', 2.5],
  TUG4: ['TUG 4', 2.5], AC6: ['TUE aire 6000 fg', 2.5], AC3: ['TUE aire 3000 fg', 2.5], AC2: ['TUE aire Hab. 2', 2.5],
  LAV: ['TUE Lavadero', 2.5],
};
// Caños que salen del tablero. id = identificador fijo de la casilla en electricidad.html (las marcas guardadas dependen de eso).
// hecho: ya está puesto. lleva: el texto de la hoja del electricista.
const CANOS = [
  { id: 'medidor', nombre: 'Medidor', c: [], hecho: true, sube: false, lleva: 'Cable que viene del medidor (ya está)', va: 'Al medidor, en la línea municipal' },
  { id: 'aire-living-comedor', nombre: 'Aire Living-Comedor', c: ['AC6'], hecho: true, lleva: 'TUE aire 6000 fg. El caño de los aires que ya está hecho sirve para uno de los 3', va: 'Caja del aire, muro norte arriba de la ventana del Living' },
  { id: 'aire-hab-3', nombre: 'Aire Hab. 3', c: ['AC3'], lleva: 'TUE aire 3000 fg', va: 'Caja del aire, muro oeste de Hab. 3' },
  { id: 'aire-hab-2-previsto', nombre: 'Aire Hab. 2', c: ['AC2'], lleva: 'TUE aire 3000 fg — cableado y con térmica, listo para enchufar el equipo cuando se compre', va: 'Caja del aire, muro norte de Hab. 2' },
  { id: 'zona-social', nombre: 'Zona social', c: ['IUG1', 'TUG1'], lleva: 'IUG 1 (luces y tomas de entrada de Living-Comedor, Cocina y pasillo) + TUG 1 (tomas de Living-Comedor)', va: 'Living-Comedor, Cocina y pasillo' },
  { id: 'zona-privada', nombre: 'Zona privada', c: ['IUG2', 'TUG2', 'IUG4'], lleva: 'IUG 2 (luces y tomas de entrada de las habitaciones) + TUG 2 (tomas de las habitaciones, el pasillo y el secador del Antebaño) + IUG 4 (luces y tomas de entrada de Baño, Antebaño y Lavadero)', va: 'Hab. 1, 2 y 3, Antebaño y Baño' },
  { id: 'sector-humedo', nombre: 'Cocina y Lavadero', c: ['TUG3', 'LAV'], lleva: 'TUG 3 (tomas de la Cocina, con la heladera) + TUE Lavadero (termotanque y lavarropas). Deja la Cocina en una caja de paso y sigue por el entretecho hasta el Antebaño', va: 'Tomas de la Cocina; el tramo al Lavadero, con la galería', galeria: true },
  { id: 'fondo-galeria', nombre: 'Fondo (galería)', c: ['IUG3', 'TUG4'], lleva: 'IUG 3 + TUG 4 (tomas del Lavadero y de la galería). Va por adentro hasta el Lavadero y sale por su muro: no va por fuera', va: 'Hoy hasta el muro sur del Antebaño; sigue con la galería', galeria: true },
  { id: 'tapia-este', nombre: 'Tapia este', c: ['IUG3'], sube: false, lleva: 'IUG 3 (4 focos bidireccionales). Sale de la caja hacia el este, enterrado o por la tapia', va: 'Tapia este, por afuera (enterrado o por la tapia)' },
  { id: 'reserva', nombre: 'Reserva', c: [], lleva: 'Vacío, con guía', va: 'Hasta el entretecho, con guía' },
];
const TECHO = 2.70; // los muros interiores llegan 0,10 m arriba del cielorraso (2,60): la bajada sale por arriba del muro
const ALTO_TABLERO = 1.80; // borde de arriba de la caja del tablero
const SUBIDA_TABLERO = TECHO - ALTO_TABLERO + 0.30; // hasta el entretecho, con 0,30 m para seguir después
const JUNTAS = 0.45; // dos cajas a menos de esto en la misma pared comparten la bajada
const DESPERDICIO = 0.15;

// ---------- cálculo ----------
const coma = (n, d = 2) => n.toFixed(d).replace('.', ',');
function ocupacion(c, d) {
  const s = c.reduce((t, k) => t + 3 * AREA[CIRC[k][1]], 0);
  return Math.round((100 * s) / (Math.PI * Math.pow(DI[d] / 2, 2)));
}
function diametro(c) {
  for (const d of [20, 25, 32]) if (ocupacion(c, d) <= OCUP_MAX) return d;
  throw new Error('ningún caño alcanza para ' + c.join(' + '));
}
const canos = CANOS.map((k) => ({ ...k, d: k.c.length ? diametro(k.c) : 20, cables: 3 * k.c.length }));

// Zonas: Baño/Antebaño/Lavadero comparten ficha (de sur a norte: Lavadero 2,00 · Antebaño 1,40 · Baño 2,80).
const NOMBRES = { 'living-comedor': 'Living-Comedor', cocina: 'Cocina', 'habitacion-1': 'Hab. 1', 'habitacion-2': 'Hab. 2', 'habitacion-3': 'Hab. 3', pasillo: 'Pasillo', galeria: 'Galería' };
const ORDEN = ['living-comedor', 'cocina', 'pasillo', 'habitacion-1', 'habitacion-2', 'habitacion-3', 'bano-lavadero', 'galeria'];
// Dónde cae el origen de cada ficha (su rincón sureste) en la casa: metros desde el muro este y desde el muro sur.
// La ficha del Pasillo incluye el recodo (arranca 1,40 al norte del muro sur); la de Baño/Antebaño/Lavadero arranca en el Lavadero, 2,00 al sur.
const ORIGEN = { 'living-comedor': [0, 0], cocina: [3.5, 0], 'habitacion-1': [5.5, 0], 'habitacion-2': [3.5, 4.2], 'habitacion-3': [6.5, 4.2], pasillo: [3.5, 1.4], 'bano-lavadero': [7.5, -2] };
function metros(it) {
  if (it.px) return [(it.px[0] - 14) / 50, (it.px[1] - 14) / 50]; // las fichas dibujan 50 px por metro desde 14 px
  return [it.xe, it.ys];
}
function zona(amb, ys) {
  if (amb !== 'bano-lavadero') return NOMBRES[amb];
  return ys < 2 ? 'Lavadero' : ys < 3.4 ? 'Antebaño' : 'Baño';
}
const ETAPA_GALERIA = new Set(['Lavadero', 'Galería']); // no están construidos: se hacen con la galería trasera
const TIPO = { llave: 'Llave', toma: 'Toma', aire: 'Caja del aire', ext: 'Extractor' };
function altura(it) {
  const m = it.tip.match(/(\d),(\d{2}) m/);
  if (m) return +(m[1] + '.' + m[2]);
  return it.t === 'aire' ? 2.2 : it.t === 'ext' ? 2.3 : null;
}
function partes(it) {
  const i = it.tip.lastIndexOf(' — ');
  return i < 0 ? [it.tip, ''] : [it.tip.slice(0, i), it.tip.slice(i + 3)];
}
function puntosDePared() {
  const out = [];
  for (const amb of ORDEN) {
    for (const it of AMBIENTES[amb].items) {
      if (!TIPO[it.t]) continue;
      const [x, y] = metros(it);
      const [que, circ] = partes(it);
      const o = ORIGEN[amb]; // posición en la casa: metros desde el muro este (ax) y desde el muro sur (ay)
      out.push({ amb, zona: zona(amb, y), x, y, ax: o ? o[0] + x : null, ay: o ? o[1] + y : null, t: it.t, n: it.n || 0, que, circ, h: altura(it), q: !!it.q, mismaCaja: /misma caja/.test(it.tip), caja: it.t !== 'ext', caja10: !!it.caja10 });
    }
  }
  return out;
}
// Agrupa en bajadas: cajas de la misma zona a menos de JUNTAS comparten el caño que baja del entretecho.
function bajadas(puntos) {
  const grupos = [];
  for (const p of puntos) {
    // la caja del aire baja sola: su circuito va en un caño propio desde el tablero
    const g = p.t === 'aire' ? null : grupos.find((g) => g.zona === p.zona && g.puntos.every((o) => o.t !== 'aire') && g.puntos.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < JUNTAS));
    if (g) g.puntos.push(p); else grupos.push({ zona: p.zona, amb: p.amb, puntos: [p] });
  }
  for (const g of grupos) {
    const hs = g.puntos.map((p) => (p.h == null ? 1.5 : p.h));
    g.largo = TECHO - Math.min(...hs);
    g.galeria = ETAPA_GALERIA.has(g.zona);
  }
  return grupos;
}
function cuentas() {
  const puntos = puntosDePared();
  const grupos = bajadas(puntos);
  const ahora = grupos.filter((g) => !g.galeria);
  const ptsAhora = ahora.flatMap((g) => g.puntos);
  const cajas = ptsAhora.filter((p) => p.caja && !p.mismaCaja).length;
  const cajas10 = ptsAhora.filter((p) => p.caja10).length; // llave triple + toma: no entra en 5×10
  const metrosBajada = ahora.reduce((t, g) => t + g.largo, 0);
  const faltan = canos.filter((k) => !k.hecho && k.sube !== false);
  const porDiam = {};
  for (const k of faltan) porDiam[k.d] = (porDiam[k.d] || 0) + 1;
  const techo = require('./canalizacion-techo').modelo(ahora);
  return { puntos, grupos, ahora, ptsAhora, cajas, cajas10, metrosBajada, faltan, porDiam, techo };
}

// ---------- HTML ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function tablaTablero() {
  let h = '<div class="tablewrap"><table>\n<tr><th>Caño</th><th>Lleva</th><th>Cables</th><th>Ø</th><th>Va a</th><th>Estado</th></tr>\n';
  for (const k of canos) {
    const occ = k.c.length ? `<br><span class="mut">${ocupacion(k.c, k.d)} % ocupado${k.d > 20 ? ` (en 20 mm sería ${ocupacion(k.c, 20)} %)` : ''}</span>` : '';
    const estado = k.hecho ? '<span class="tag ok">Ya está</span>' : k.galeria ? '<span class="tag now">Falta</span><br><span class="mut">sigue con la galería</span>' : '<span class="tag now">Falta</span>';
    h += `<tr><td><b>${k.nombre}</b></td><td>${k.c.length ? k.c.map((c) => CIRC[c][0]).join(' + ') : esc(k.lleva)}</td><td class="c">${k.cables || '—'}</td><td class="c">${k.c.length || !k.hecho ? '<b>' + k.d + ' mm</b>' : '—'}${occ}</td><td>${k.va}</td><td>${estado}</td></tr>\n`;
  }
  return h + '</table></div>';
}
// La tabla de la hoja del electricista: mismas casillas de siempre, con el diámetro sumado.
function tablaElectricidad() {
  let h = '<div class="tablewrap"><table class="compacta">\n<tr><th></th><th>Caño (dejarlo antes del fino)</th><th>Lleva</th><th>Ø</th></tr>\n';
  for (const k of canos) h += `<tr><td class="ck" data-id="tablero-${k.id}"></td><td>${k.nombre}</td><td>${esc(k.lleva)}</td><td class="c">${k.c.length ? k.d + ' mm' : '—'}</td></tr>\n`;
  return h + '</table></div>';
}
function tablaBajadas(c) {
  let h = '<div class="tablewrap"><table>\n<tr><th>Bajada</th><th>Qué hay en la pared</th><th>Altura</th><th>Circuito</th><th>Caño</th><th>Viene de (techo)</th></tr>\n';
  let zonaActual = '', n = 0;
  for (const g of c.ahora) {
    if (g.zona !== zonaActual) { zonaActual = g.zona; h += `<tr class="amb"><td colspan="6">${g.zona}</td></tr>\n`; }
    n++;
    g.puntos.forEach((p, i) => {
      const alto = p.h == null ? 'a definir' : coma(p.h) + ' m';
      const que = `${p.que}${p.q && !/previsto/.test(p.que) ? ' <span class="mut">(previsto)</span>' : ''}${p.mismaCaja ? ' <span class="mut">— misma caja</span>' : ''}`;
      const celdaN = i === 0 ? `<td class="num" rowspan="${g.puntos.length}">${n}</td>` : '';
      const celdaC = i === 0 ? `<td class="c" rowspan="${g.puntos.length}">≈ ${coma(g.largo, 1)} m</td>` : '';
      const desde = (g.desde || []).map((a) => `<b>${a.desde}</b> (≈ ${coma(a.m, 1)} m)`).join('<br>') || (g.puntos[0].t === 'aire' ? 'Caño propio desde el tablero' : '—');
      const celdaD = i === 0 ? `<td rowspan="${g.puntos.length}">${desde}</td>` : '';
      h += `<tr>${celdaN}<td>${que}</td><td class="c">${alto}</td><td>${p.circ}</td>${celdaC}${celdaD}</tr>\n`;
    });
  }
  return h + '</table></div>';
}
function listaGaleria(c) {
  const pts = c.grupos.filter((g) => g.galeria).flatMap((g) => g.puntos);
  const porZona = {};
  for (const p of pts) (porZona[p.zona] = porZona[p.zona] || []).push(p.que);
  return '<ul>' + Object.entries(porZona).map(([z, l]) => `<li><b>${z}:</b> ${l.length} cajas — ${l.join(' · ')}</li>`).join('') + '</ul>';
}
// Una fila de material: k = qué es (para el precio en Cómputo), cant + unidad, o txt cuando no se puede contar.
const fila = (k, nombre, cant, unidad, nota, txt) => ({ k, nombre, cant, unidad, nota: nota || '', txt });
function tablaMateriales(filas) {
  let h = '<div class="tablewrap"><table>\n<tr><th>Material</th><th>Cantidad</th><th>Cómo sale</th></tr>\n';
  for (const f of filas) h += `<tr><td>${f.nombre}</td><td class="c"><b>${f.txt || f.cant + (f.unidad ? ' ' + f.unidad : '')}</b></td><td>${f.nota}</td></tr>\n`;
  return h + '</table></div>';
}
function filasEtapa1(c) {
  const conRep = (n) => Math.ceil(n * 1.1);
  const mBaj = c.metrosBajada * (1 + DESPERDICIO);
  const filas = [
    fila('cajaRect', 'Caja rectangular de embutir 5×10 (llaves, tomas y aires)', conRep(c.cajas - c.cajas10), '', `${c.cajas - c.cajas10} en las paredes + 10 % de repuesto`),
    fila('caja10', 'Caja cuadrada de embutir 10×10 (llaves triples del Living con su toma: 4 módulos)', c.cajas10, '', 'En una de 5×10 entran 3 módulos'),
    fila('cano20', 'Caño de 20 mm para las bajadas', Math.ceil(mBaj / 3), 'barras de 3 m', `${c.ahora.length} bajadas, ≈ ${coma(c.metrosBajada, 1)} m + ${DESPERDICIO * 100} % de desperdicio = ${Math.ceil(mBaj)} m. Rígido o corrugado: lo decide el electricista`),
    fila('curva20', 'Curva de 90° de 20 mm (salida de cada bajada al entretecho)', c.ahora.length, '', 'Solo si las bajadas van en caño rígido; el corrugado se dobla'),
    fila('conector20', 'Conector caño-caja de 20 mm', c.cajas, '', 'Uno por caja'),
  ];
  for (const d of Object.keys(c.porDiam).sort()) {
    const n = c.porDiam[d];
    filas.push(fila('cano' + d, `Caño de ${d} mm para los caños del tablero`, Math.ceil((n * SUBIDA_TABLERO) / 3), 'barras de 3 m', `${n} caños × ≈ ${coma(SUBIDA_TABLERO, 1)} m, desde el tablero hasta el entretecho. Después siguen por el techo`));
    filas.push(fila('conector' + d, `Conector caño-caja de ${d} mm (en el tablero)`, n, ''));
  }
  filas.push(fila('adhesivo', 'Adhesivo para PVC 125 cc', 1, '', 'Para las uniones de las bajadas y del tablero'));
  filas.push(fila(null, 'Caño para la tapia este', null, '', 'Sale del tablero hacia el este, enterrado o por la tapia', 'medir en obra'));
  filas.push(fila(null, 'Frente norte: caja exterior del aplique + caño embutido por afuera', null, '', 'Desde el caño que ya salió sobre el dintel. Ver más abajo', '1 caja + medir'));
  return filas;
}
const materiales = (c) => tablaMateriales(filasEtapa1(c));

// ---------- techo ----------
const COLOR = { social: '#1e88e5', privada: '#e8710a', cocina: '#00897b', fondo: '#8d6e63', aire: '#6a1b9a', tablero: '#546e7a' };
const NOMBRE_RED = { social: 'Zona social', privada: 'Zona privada', cocina: 'Cocina y Lavadero', fondo: 'Fondo (galería)', aire: 'Aires', tablero: 'Directo del tablero' };
const lleva = (cs) => cs.map((c) => CIRC[c][0]).join(' + ');
// Ambientes de la casa leídos del plano general (32 px por metro; rincón sureste del Comedor en x 236, y 517,6).
function ambientes() {
  const html = fs.readFileSync(path.join(root, 'plano-general.html'), 'utf8');
  const m = (v, o) => (+v - o) / 32;
  const rects = [...html.matchAll(/<rect class="(rmfill|pasfill)" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"\/>/g)]
    .map((r) => ({ pas: r[1] === 'pasfill', x: m(r[2], 236), y: m(r[3], 517.6), w: +r[4] / 32, h: +r[5] / 32 }))
    .filter((r) => r.x >= -0.01 && r.x < 10 && r.y >= -2.01 && r.y < 7.7);
  if (!rects.some((r) => Math.abs(r.x - 3.5) < 0.01 && Math.abs(r.y) < 0.01 && Math.abs(r.w - 2) < 0.01 && Math.abs(r.h - 3) < 0.01)) throw new Error('no encontré la Cocina en plano-general.html: cambió la escala o el origen del dibujo');
  const nombres = [...html.matchAll(/<text class="rn" x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]+)<\/text>/g)]
    .map((t) => ({ x: m(t[1], 236), y: m(t[2], 517.6), n: t[3] })).filter((t) => t.x > 0 && t.x < 10 && t.y > -2 && t.y < 7.7);
  return { rects, nombres };
}
function planoTecho(c) {
  const T = c.techo, S = 56, X = (x) => +(34 + x * S).toFixed(1), Y = (y) => +(24 + (y + 2.1) * S).toFixed(1);
  const linea = (pts) => pts.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ');
  const { rects, nombres } = ambientes();
  let g = '';
  for (const r of rects) g += `<rect x="${X(r.x)}" y="${Y(r.y)}" width="${+(r.w * S).toFixed(1)}" height="${+(r.h * S).toFixed(1)}" class="${r.pas ? 'ct-pas' : 'ct-amb'}"${r.y < 0 ? ' stroke-dasharray="6 4"' : ''}/>`;
  for (const t of nombres) {
    // el nombre va en el rincón suroeste del ambiente, para no tapar las cajas del centro ni las de paso
    const r = rects.find((r) => t.x > r.x && t.x < r.x + r.w && t.y > r.y && t.y < r.y + r.h);
    if (r) g += `<text x="${X(r.x + r.w) - 5}" y="${Y(r.y) + 13}" class="ct-nom">${t.n}</text>`;
  }
  g += `<text x="${X(8.75)}" y="${Y(-1) + 14}" class="ct-nota">se hace con la galería</text>`;
  for (const a of T.alimentaciones) g += `<polyline points="${linea(a.pts)}" class="ct-al" style="stroke:${COLOR[a.red]}"/>`;
  for (const r of T.ramales) g += `<polyline points="${linea(r.pts)}" class="ct-ra" style="stroke:${COLOR[r.red]}"/>`;
  for (const t of T.troncales) g += `<polyline points="${linea(t.pts)}" class="ct-tr" style="stroke:${COLOR[t.red]}"><title>${CANOS.find((k) => k.id === t.cano).nombre}</title></polyline>`;
  for (const a of T.alimentaciones) { const p = a.pts[a.pts.length - 1]; g += `<rect x="${X(p[0]) - 3}" y="${Y(p[1]) - 3}" width="6" height="6" class="ct-baj"/>`; }
  for (const k of T.cajas) {
    const x = X(k.x), y = Y(k.y), tip = `<title>${k.id} — ${k.nombre}: ${lleva([...k.circ]) || 'solo paso'}</title>`;
    if (k.t === 'paso') g += `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" class="ct-paso">${tip}</rect>`;
    else g += `<circle cx="${x}" cy="${y}" r="${k.t === 'vent' ? 9 : 6.5}" class="ct-oct${k.t === 'vent' ? ' ct-vent' : ''}">${tip}</circle>`;
    g += `<text x="${x + 10}" y="${y - 8}" class="ct-id">${k.id}</text>`;
  }
  g += `<rect x="${X(0.05)}" y="${Y(7.35)}" width="${0.4 * S}" height="${0.3 * S}" class="ct-tab"><title>Tablero general</title></rect><text x="${X(0.05)}" y="${Y(7.95)}" class="ct-id">Tablero</text>`;
  const w = X(10.4), h = Y(8.05);
  const ley = Object.entries(NOMBRE_RED).map(([r, n]) => `<span><i style="background:${COLOR[r]}"></i>${n}</span>`).join('');
  return `<div class="ct-wrap"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Caños del techo sobre la planta">${g}</svg></div>
<div class="ct-ley">${ley}<span><i class="g"></i>Troncal (grueso), ramal (fino), hasta la bajada (punteado)</span><span><b class="o"></b>Caja octogonal · doble: ventilador</span><span><b class="p"></b>Caja de paso</span></div>`;
}
function tramos(c) {
  const T = c.techo;
  const filas = [];
  for (const t of T.troncales) {
    const k = canos.find((x) => x.id === t.cano);
    filas.push({ tipo: 'Troncal', nombre: k.nombre, de: 'Tablero', a: t.a, red: t.red, circ: k.c, m: t.m, curvas: t.curvas, conectores: 1 });
  }
  for (const r of T.ramales) filas.push({ tipo: 'Ramal', nombre: '', de: r.de, a: r.a, red: r.red, circ: r.circ, m: r.m, curvas: r.curvas, conectores: 2 });
  for (const f of filas) { f.d = f.circ.length ? diametro(f.circ) : 20; f.occ = f.circ.length ? ocupacion(f.circ, f.d) : 0; }
  return filas;
}
function tablaTramos(c) {
  let h = '<div class="tablewrap"><table>\n<tr><th>Tramo</th><th>De → a</th><th>Lleva</th><th>Cables</th><th>Ø</th><th>Largo</th></tr>\n';
  let red = '';
  for (const f of tramos(c)) {
    if (f.red !== red) { red = f.red; h += `<tr class="amb"><td colspan="6"><i class="sw" style="background:${COLOR[red]}"></i>${NOMBRE_RED[red]}</td></tr>\n`; }
    h += `<tr><td>${f.tipo}${f.nombre ? ' — ' + f.nombre : ''}</td><td>${f.de} → ${f.a}</td><td>${lleva(f.circ) || '—'}</td><td class="c">${3 * f.circ.length}</td><td class="c"><b>${f.d} mm</b><br><span class="mut">${f.occ} %</span></td><td class="c">${coma(f.m, 1)} m</td></tr>\n`;
  }
  return h + '</table></div>';
}
function tablaCajas(c) {
  const TIPO_CAJA = { luz: 'Octogonal', vent: 'Octogonal + gancho para ventilador', paso: 'Caja de paso con tapa de registro' };
  let h = '<div class="tablewrap"><table>\n<tr><th>Caja</th><th>Qué es</th><th>Tipo</th><th>Posición</th><th>Pasan</th></tr>\n';
  for (const k of c.techo.cajas) h += `<tr><td class="num">${k.id}</td><td>${k.nombre}</td><td>${TIPO_CAJA[k.t]}</td><td class="c">${coma(k.x)} · ${coma(k.y)}</td><td>${lleva([...k.circ]) || '<span class="mut">— (sigue con la galería)</span>'}</td></tr>\n`;
  return h + '</table></div>';
}
function filasTecho(c) {
  const T = c.techo, fs_ = tramos(c);
  const al = T.alimentaciones.map((a) => ({ ...a, d: diametro(a.circ) }));
  const porD = {};
  for (const f of [...fs_, ...al]) porD[f.d] = (porD[f.d] || 0) + f.m;
  const total = Object.values(porD).reduce((a, b) => a + b, 0);
  const curvas = fs_.reduce((t, f) => t + f.curvas, 0) + al.filter((a) => a.pts.length > 2).length;
  const uniones = [...fs_, ...al].reduce((t, f) => t + Math.max(0, Math.ceil(f.m / 3) - 1) + Math.floor(f.m / 6), 0) + al.length;
  const dil = [...fs_, ...al].reduce((t, f) => t + Math.floor(f.m / 6), 0);
  const conectores = {};
  for (const f of fs_) conectores[f.d] = (conectores[f.d] || 0) + f.conectores;
  for (const a of al) conectores[a.d] = (conectores[a.d] || 0) + 1;
  const n = (t) => T.cajas.filter((k) => k.t === t).length;
  // cable: troncales (con la subida del tablero), ramales, tramos a las bajadas y bajadas
  const cable = { 1.5: 0, 2.5: 0 };
  const sumar = (cs, m) => cs.forEach((x) => { cable[CIRC[x][1]] += 3 * m; });
  for (const f of fs_) sumar(f.circ, f.m + (f.tipo === 'Troncal' ? SUBIDA_TABLERO : 0));
  for (const a of al) sumar(a.circ, a.m);
  const AIRE = { 'living-comedor': 'AC6', 'habitacion-2': 'AC2', 'habitacion-3': 'AC3' };
  const circGrupo = require('./canalizacion-techo').circuitosDe;
  for (const g of c.ahora) {
    const cs = new Set(g.puntos.flatMap(circGrupo));
    if (g.puntos[0].t === 'aire') cs.add(AIRE[g.amb]);
    sumar([...cs], g.largo);
  }
  // Retornos: cada botón de una llave lleva un cable desde la llave hasta su luz (bajada + tramo hasta la caja del techo),
  // de la sección del circuito de luces. Viajeros: 2 cables entre las llaves de cada combinación (estimado: ventilador del
  // Living ≈ 9 m, luz del medio ≈ 9 + 6 m, luz del pasillo ≈ 6 + 6 m).
  let retornos = 0;
  for (const g of c.ahora) {
    for (const p of g.puntos) {
      if (p.t !== 'llave' || !p.n) continue;
      const iug = (p.circ.match(/IUG (d)/) || [])[1];
      if (!iug) continue;
      const al = (g.desde || []).find((a) => a.circ.includes('IUG' + iug));
      const m = p.n * (g.largo + (al ? al.m : 2));
      cable[CIRC['IUG' + iug][1]] += m; retornos += m;
    }
  }
  const VIAJEROS = 2 * (9 + 15 + 12);
  cable[CIRC.IUG1[1]] += VIAJEROS;
  const filas = [];
  for (const d of Object.keys(porD).sort()) filas.push(fila('cano' + d, `Caño PVC rígido de ${d} mm (IRAM 62386, no propagante de llama)`, Math.ceil((porD[d] * (1 + DESPERDICIO)) / 3), 'barras de 3 m', `≈ ${Math.round(porD[d])} m + ${DESPERDICIO * 100} %`));
  filas.push(fila('curva20', 'Curva de 90°', curvas, '', 'Una por cada cambio de dirección; casi todas de 20 mm'));
  filas.push(fila('union', 'Unión (cupla)', uniones, '', `Entre barras, al empalmar con cada bajada, y ${dil} de dilatación (una cada ≈ 6 m, sin pegar)`));
  for (const d of Object.keys(conectores).sort()) filas.push(fila('conector' + d, `Conector caño-caja de ${d} mm`, conectores[d], ''));
  filas.push(fila('adhesivo', 'Adhesivo para PVC 125 cc', 2, ''));
  filas.push(fila('octogonal', 'Caja octogonal', n('luz') + n('vent') + 1, '', `${n('luz') + n('vent')} + 1 de repuesto`));
  filas.push(fila('gancho', 'Gancho o soporte de ventilador a la estructura del techo', n('vent'), '', 'Comedor, Living y Hab. 3. El peso no va a la caja ni al Durlock'));
  filas.push(fila('paso', 'Caja de paso con tapa, para dejar registro en el cielorraso', n('paso'), '', 'La del pasillo grande (≈ 20×20); las 2 del Antebaño estancas (siguen con la galería)'));
  filas.push(fila('fijacion', 'Fijación de cada caja a la estructura del Durlock (travesaño de perfil)', T.cajas.length, '', 'No colgarlas con varillas de largo fijo: el techo es inclinado'));
  filas.push(fila('corrugado', 'Corrugado de 20 mm para los spots y la tira LED de la Cocina', 6, 'm', 'Desde K1 hasta cada spot y la tira', '≈ 6 m'));
  filas.push(fila('abrazadera', 'Abrazadera para caño de 20/25 mm', Math.ceil(total), '', 'Una cada ≈ 1 m, con un poco de juego para la dilatación'));
  filas.push(fila('tornillo', 'Tornillo autoperforante para las abrazaderas', 2 * Math.ceil(total), '', '2 por abrazadera'));
  for (const [sec, k, nota] of [[1.5, 'cable15', 'Fase, neutro y tierra de IUG 3 (luces exteriores) hasta donde llega hoy, + 10 %'], [2.5, 'cable25', `Fase, neutro y tierra de los circuitos de luces con tomas (IUG 1, 2 y 4) y de los TUG y TUE hasta el Antebaño, más ≈ ${Math.round(retornos)} m de retornos de llaves y ≈ ${VIAJEROS} m de viajeros de combinación (estimados), + 10 %. Repartir por colores`]]) {
    const m = Math.ceil((cable[sec] * 1.1) / 10) * 10;
    filas.push(fila(k, `Cable de ${coma(sec, 1)} mm² (${sec === 1.5 ? 'luces exteriores' : 'luces con tomas, tomas y equipos'})`, Math.ceil(m / 100), 'rollos de 100 m', nota, `≈ ${m} m`));
  }
  return filas;
}
const materialesTecho = (c) => tablaMateriales(filasTecho(c));

// ---------- precios para Cómputo ----------
// Precio unitario de referencia (pesos, consultado en diciembre de 2026). 0 = sin precio confiable: no suma al total.
// Se editan en Cómputo; acá queda el valor inicial y de dónde salió.
const PRECIOS = {
  cano20: ['Caño PVC 20 mm (3/4″) × 3 m', 'barras', 2400, 'Easy: tubo semipesado Genrod'],
  cano25: ['Caño PVC 25 mm (1″) × 3 m', 'barras', 4000, 'Easy: tubo semipesado Genrod'],
  curva20: ['Curva PVC de 90°', 'un.', 850, 'Easy, según la lista del electricista'],
  union: ['Unión (cupla) PVC', 'un.', 400, 'estimado del electricista'],
  conector20: ['Conector caño-caja 20 mm', 'un.', 400, 'Easy: $2.000 el pack de 5, según la lista del electricista'],
  conector25: ['Conector caño-caja 25 mm', 'un.', 0, 'sin precio'],
  adhesivo: ['Adhesivo para PVC 125 cc', 'latas', 10150, 'Easy (Amanco), según la lista del electricista'],
  cajaRect: ['Caja rectangular de embutir 5×10', 'un.', 500, 'Easy: Genrod 10×5×5'],
  caja10: ['Caja cuadrada de embutir 10×10', 'un.', 0, 'sin precio'],
  octogonal: ['Caja octogonal', 'un.', 1000, 'estimado del electricista'],
  gancho: ['Gancho o soporte de ventilador', 'un.', 0, 'sin precio'],
  paso: ['Caja de paso con tapa de registro', 'un.', 0, 'sin precio: el electricista estimó $12.000 la grande y $8.000 la estanca'],
  fijacion: ['Fijación de caja a la estructura del Durlock', 'un.', 0, 'sin precio'],
  corrugado: ['Corrugado 20 mm', 'm', 0, 'sin precio'],
  abrazadera: ['Abrazadera para caño', 'un.', 350, 'estimado del electricista'],
  tornillo: ['Tornillo autoperforante', 'un.', 50, 'estimado del electricista'],
  cable15: ['Cable unipolar 1,5 mm², rollo de 100 m', 'rollos', 74995, 'Easy: Prysmian Pirastic'],
  cable25: ['Cable unipolar 2,5 mm², rollo de 100 m', 'rollos', 118995, 'Easy: Prysmian Pirastic'],
};
const pesos = (v) => '$ ' + Math.round(v).toLocaleString('es-AR');
function bloqueComputo(c) {
  const suma = {};
  for (const [etapa, filas] of [[1, filasEtapa1(c)], [2, filasTecho(c)]]) {
    for (const f of filas) {
      if (!f.k || f.cant == null) continue;
      if (!PRECIOS[f.k]) throw new Error('falta el precio de ' + f.k + ' en PRECIOS');
      suma[f.k] = suma[f.k] || [0, 0];
      suma[f.k][etapa - 1] += f.cant;
    }
  }
  const ks = Object.keys(PRECIOS).filter((k) => suma[k]);
  let h = '<table>\n<tr><th>Material</th><th style="text-align:right">Etapa 1<br><span style="font-weight:400">paredes</span></th><th style="text-align:right">Etapa 2<br><span style="font-weight:400">techo y cable</span></th><th>Unidad</th><th style="text-align:right">Precio unitario</th><th style="text-align:right">Subtotal</th></tr>\n';
  for (const k of ks) {
    const [nombre, unidad, precio, fuente] = PRECIOS[k];
    const [e1, e2] = suma[k];
    h += `<tr><td>${nombre} <span style="color:#8a877e;font-size:11.5px">${fuente}</span></td><td class="n">${e1 || '—'}</td><td class="n">${e2 || '—'}</td><td>${unidad}</td><td class="n"><input class="pin" type="number" id="elecPrecio_${k}" value="${precio}" step="${precio >= 10000 ? 500 : 10}" min="0"></td><td class="n" id="elecSub_${k}">${pesos((e1 + e2) * precio)}</td></tr>\n`;
  }
  h += '<tr class="tot"><td colspan="5">Etapa 1 — antes del revoque (con precio cargado)</td><td class="n" id="elecTot1">—</td></tr>\n';
  h += '<tr class="tot"><td colspan="5">Etapa 2 — techo y cable (con precio cargado)</td><td class="n" id="elecTot2">—</td></tr>\n';
  h += '<tr class="tot"><td colspan="5">Total materiales de canalización y cable</td><td class="n" id="elecTotal">—</td></tr>\n</table>\n';
  const datos = JSON.stringify(Object.fromEntries(ks.map((k) => [k, suma[k]])));
  h += `<script>
// Cantidades de scripts/canalizacion.js (no editar a mano). Los precios se editan en la tabla.
var ELEC_CANT = ${datos};
function renderElectrica() {
  var t = [0, 0];
  Object.keys(ELEC_CANT).forEach(function (k) {
    var p = parseFloat(document.getElementById('elecPrecio_' + k).value) || 0, q = ELEC_CANT[k];
    t[0] += q[0] * p; t[1] += q[1] * p;
    document.getElementById('elecSub_' + k).textContent = '$ ' + Math.round((q[0] + q[1]) * p).toLocaleString('es-AR');
  });
  var f = function (v) { return '$ ' + Math.round(v).toLocaleString('es-AR'); };
  document.getElementById('elecTot1').textContent = f(t[0]);
  document.getElementById('elecTot2').textContent = f(t[1]);
  document.getElementById('elecTotal').textContent = f(t[0] + t[1]);
}
Object.keys(ELEC_CANT).forEach(function (k) { document.getElementById('elecPrecio_' + k).addEventListener('input', renderElectrica); });
renderElectrica();
</script>`;
  return h;
}
function construirComputo(html) {
  return reemplazar(html, 'GEN:electrica', bloqueComputo(cuentas()));
}

// ---------- escribir ----------
function reemplazar(html, marca, contenido) {
  const re = new RegExp(`<!--${marca}-->[\\s\\S]*?<!--/${marca}-->`);
  if (!re.test(html)) throw new Error('falta la marca ' + marca);
  return html.replace(re, () => `<!--${marca}-->\n${contenido}\n<!--/${marca}-->`);
}
function construirPagina(html) {
  const c = cuentas();
  let out = reemplazar(html, 'GEN:tablero', tablaTablero());
  out = reemplazar(out, 'GEN:bajadas', tablaBajadas(c));
  out = reemplazar(out, 'GEN:materiales', materiales(c));
  out = reemplazar(out, 'GEN:galeria', listaGaleria(c));
  out = reemplazar(out, 'GEN:techo-plano', planoTecho(c));
  out = reemplazar(out, 'GEN:techo-tramos', tablaTramos(c));
  out = reemplazar(out, 'GEN:techo-cajas', tablaCajas(c));
  out = reemplazar(out, 'GEN:techo-materiales', materialesTecho(c));
  out = reemplazar(out, 'GEN:resumen', `<b>${c.cajas} cajas</b> en las paredes, <b>${c.ahora.length} bajadas</b> (≈ ${Math.round(c.metrosBajada)} m de caño) y <b>${c.faltan.length} caños</b> que faltan subir desde el tablero.`);
  return out;
}
function construirElectricidad(html) {
  return reemplazar(html, 'GEN:canos', tablaElectricidad());
}

// Luces y ventiladores de las fichas que no tienen caja en el techo a menos de 30 cm (los spots de la mesada y la tira
// cuelgan de la caja de la Cocina; el Lavadero y la galería son de otra etapa).
function lucesSinCaja() {
  const { CAJAS } = require('./canalizacion-techo');
  const faltan = [];
  for (const amb of Object.keys(ORIGEN)) {
    for (const it of AMBIENTES[amb].items) {
      if (!['luz', 'vent'].includes(it.t) || /mesada/i.test(it.tip)) continue;
      const [x, y] = metros(it);
      if (ETAPA_GALERIA.has(zona(amb, y))) continue;
      const ax = ORIGEN[amb][0] + x, ay = ORIGEN[amb][1] + y;
      if (!CAJAS.some((k) => k.t !== 'paso' && Math.hypot(k.x - ax, k.y - ay) < 0.3)) faltan.push(`${NOMBRES[amb] || zona(amb, y)}: ${partes(it)[0]} (${coma(ax)} · ${coma(ay)})`);
    }
  }
  return faltan;
}

module.exports = { construirPagina, construirElectricidad, construirComputo, CANOS, cuentas, ocupacion, OCUP_MAX, lucesSinCaja };
if (require.main === module) {
  const leer = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
  fs.writeFileSync(path.join(root, 'canalizacion.html'), construirPagina(leer('canalizacion.html')));
  fs.writeFileSync(path.join(root, 'electricidad.html'), construirElectricidad(leer('electricidad.html')));
  fs.writeFileSync(path.join(root, 'computo.html'), construirComputo(leer('computo.html')));
  const c = cuentas();
  console.log(`canalizacion.html, electricidad.html y computo.html al día: ${c.cajas} cajas, ${c.ahora.length} bajadas, ${c.faltan.length} caños del tablero por subir.`);
}
