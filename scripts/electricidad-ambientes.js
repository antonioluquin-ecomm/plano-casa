// Dibuja la capa "Electricidad" (luces, tomas, llaves, equipos de aire) de las fichas de ambiente,
// a partir de las medidas de las tablas de electricidad.html. Cada punto lleva el color de su circuito.
// Uso: node scripts/electricidad-ambientes.js   (reescribe las fichas)
// Medidas en metros: xe = distancia al muro este, ys = distancia al muro sur (norte hacia abajo, este a la izquierda).
// La Cocina y el Baño/Antebaño/Lavadero tienen su capa dibujada a mano y no pasan por acá.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');

const CIRC = {
  IUG1: ['#c99700', 'IUG 1 · luces zona social'],
  IUG2: ['#e8710a', 'IUG 2 · luces zona privada'],
  IUG3: ['#8d6e63', 'IUG 3 · luces exteriores'],
  TUG1: ['#1e88e5', 'TUG 1 · tomas zona social'],
  TUG2: ['#3949ab', 'TUG 2 · tomas zona privada'],
  TUEX: ['#546e7a', 'TUE · tomas exteriores'],
  AC6: ['#6a1b9a', 'TUE · aire 6000 fg'],
  AC3: ['#ab47bc', 'TUE · aire 3000 fg'],
  AC2: ['#9575cd', 'TUE · aire Hab. 2 (previsto)'],
};
const D = 0.09; // separación de la pared para los puntos de pared
// t: luz | toma | llave | aire ; c: circuito ; n: botones de la llave ; q: true = a definir / propuesto ; tip: texto al pasar el mouse
const AMBIENTES = {
  'habitacion-1': { items: [
    { t: 'luz', xe: 1, ys: 0.75, c: 'IUG2', tip: 'Spot — IUG 2' },
    { t: 'luz', xe: 1, ys: 2.25, c: 'IUG2', tip: 'Spot — IUG 2' },
    { t: 'llave', xe: 1.05, ys: 3 - D, n: 1, tip: 'Llave simple (1,10 m) — IUG 2' },
    { t: 'toma', xe: 1.05, ys: 3 - 0.3, c: 'TUG2', tip: 'Toma general, debajo de la llave (0,30 m) — TUG 2' },
    { t: 'toma', xe: 0.25, ys: D, c: 'TUG2', tip: 'Toma de la mesa de luz (0,30 m) — TUG 2' },
  ] },
  'habitacion-2': { items: [
    { t: 'luz', xe: 1.5, ys: 1.9, c: 'IUG2', tip: 'Luz central — IUG 2' },
    { t: 'llave', xe: 2.8, ys: D, n: 1, tip: 'Llave simple (1,10 m) — IUG 2' },
    { t: 'toma', xe: D, ys: 1.55, c: 'TUG2', tip: 'Toma de cabecera (0,30 m) — TUG 2' },
    { t: 'toma', xe: D, ys: 3.3, c: 'TUG2', tip: 'Toma de cabecera (0,30 m) — TUG 2' },
    { t: 'toma', xe: 3 - D, ys: 2.5, c: 'TUG2', tip: 'Toma TV / escritorio (0,30 m) — TUG 2' },
    { t: 'aire', xe: 1.5, ys: 3.5 - 0.1, c: 'AC2', q: true, tip: 'Caja del aire (previsto, ~2,20 m) — TUE' },
  ] },
  'habitacion-3': { items: [
    { t: 'luz', xe: 1.75, ys: 2, c: 'IUG2', tip: 'Luz central — IUG 2' },
    { t: 'llave', xe: 1.2, ys: D, n: 1, q: true, tip: 'Llave simple (1,10 m), a definir por el ropero — IUG 2' },
    { t: 'toma', xe: 3.5 - D, ys: 1.5, c: 'TUG2', tip: 'Toma de mesa de luz (0,30 m) — TUG 2' },
    { t: 'toma', xe: 3.5 - D, ys: 3.3, c: 'TUG2', tip: 'Toma de mesa de luz (0,30 m) — TUG 2' },
    { t: 'toma', xe: D, ys: 2.4, c: 'TUG2', tip: 'Toma TV (0,30 m) — TUG 2' },
    { t: 'toma', xe: 3, ys: 3.5 - D, c: 'TUG2', q: true, tip: 'Toma escritorio (0,30 m), a definir — TUG 2' },
    { t: 'aire', xe: 3.5 - D, ys: 1.1, c: 'AC3', tip: 'Caja del aire 3000 fg (~2,20 m) — TUE' },
  ] },
  'living-comedor': { items: [
    { t: 'vent', xe: 1.75, ys: 1.5, c: 'IUG1', tip: 'Ventilador de techo con luz, Comedor (reemplaza al colgante) — IUG 1' },
    { t: 'luz', xe: 1.75, ys: 3.55, c: 'IUG1', tip: 'Luz central — IUG 1' },
    { t: 'vent', xe: 1.75, ys: 5.55, c: 'IUG1', tip: 'Ventilador de techo con luz, Living — IUG 1' },
    { t: 'toma', xe: D, ys: 1.75, c: 'TUG1', tip: 'Toma del aparador (0,30 m) — TUG 1' },
    { t: 'toma', xe: 0.4, ys: D, c: 'TUG1', tip: 'Toma general (0,30 m) — TUG 1' },
    { t: 'toma', xe: 3.5 - D, ys: 5.55, c: 'TUG1', tip: 'Toma TV / audio (0,30 m) — TUG 1' },
    { t: 'toma', xe: D, ys: 4.3, c: 'TUG1', tip: 'Toma del sillón (0,30 m) — TUG 1' },
    { t: 'toma', xe: D, ys: 6.75, c: 'TUG1', tip: 'Toma del sillón (0,30 m) — TUG 1' },
    { t: 'toma', xe: 3.5 - D, ys: 4.6, c: 'TUG1', tip: 'Toma de reserva (0,30 m), después del paso al pasillo — TUG 1' },
    { t: 'aire', xe: 1.25, ys: 7.7 - 0.1, c: 'AC6', tip: 'Caja del aire 6000 fg, arriba de la ventana — TUE' },
    { t: 'llave', xe: 3.1, ys: D, n: 3, q: true, tip: 'Llave triple de entrada (1,10 m), del lado oeste de la corrediza, hacia la Cocina: 1 ventilador del Comedor · 2 luz del medio (combinación) · 3 ventilador del Living (combinación) — IUG 1' },
    { t: 'llave', xe: 2.25, ys: 7.7 - D, n: 3, q: true, tip: 'Llave triple, puerta norte (1,10 m): ventilador del Living (combinación) · luz del medio (combinación) · tapia y frente — IUG 1 + IUG 3' },
  ] },
  'galeria': { items: [
    { t: 'luz', px: [164, 108], c: 'IUG3', tip: 'Luz sobre la mesa — IUG 3' },
    { t: 'luz', px: [476, 108], c: 'IUG3', tip: 'Luz del asador (más potente) — IUG 3' },
    { t: 'toma', px: [498, 150], c: 'TUEX', tip: 'Toma del asador (1,10 m, IP44) — TUE exterior' },
    { t: 'toma', px: [510, 150], c: 'TUEX', tip: 'Toma del asador (1,10 m, IP44) — TUE exterior' },
    { t: 'toma', px: [161.5, 189], c: 'TUEX', tip: 'Toma zona mesa (0,30 m, IP44), junto a la corrediza — TUE exterior' },
    { t: 'llave', px: [34, 189], n: 2, q: true, tip: 'Llave doble junto a la corrediza (1,10 m): galería · tapia — IUG 3' },
  ] },
};

const f1 = (n) => +n.toFixed(1);
function dibujar(it) {
  const [x, y] = (it.px || [14 + 50 * it.xe, 14 + 50 * it.ys]).map(f1);
  const col = it.c ? CIRC[it.c][0] : '#5c5346';
  const dash = it.q ? ' stroke-dasharray="2 1.4"' : '';
  const tip = `<title>${it.tip}</title>`;
  if (it.t === 'luz') return `<circle class="elec-luz" cx="${x}" cy="${y}" r="3" style="stroke:${col};stroke-width:1.4"${dash}>${tip}</circle>`;
  if (it.t === 'toma') return `<rect class="elec-toma" x="${f1(x - 3)}" y="${f1(y - 3)}" width="6" height="6" style="stroke:${col}"${dash}>${tip}</rect>`;
  if (it.t === 'vent') return `<circle class="elec-ext" cx="${x}" cy="${y}" r="7" style="stroke:${col};stroke-width:1.5"${dash}>${tip}</circle><path d="M ${f1(x - 4.6)} ${f1(y - 4.6)} L ${f1(x + 4.6)} ${f1(y + 4.6)} M ${f1(x + 4.6)} ${f1(y - 4.6)} L ${f1(x - 4.6)} ${f1(y - 4.6 + 9.2)}" stroke="${col}" stroke-width="1.3" fill="none"/><circle cx="${x}" cy="${y}" r="1.6" fill="${col}"/>`;
  if (it.t === 'aire') return `<rect class="elec-ext" x="${f1(x - 4.5)}" y="${f1(y - 3)}" width="9" height="6" rx="1" style="stroke:${col};stroke-width:1.5"${dash}>${tip}</rect><text class="elec-sw-t" x="${x}" y="${f1(y + 1.5)}" style="font-size:4px">A/C</text>`;
  return `<circle class="elec-sw" cx="${x}" cy="${y}" r="3.4"${dash}>${tip}</circle><text class="elec-sw-t" x="${x}" y="${f1(y + 1.8)}">${it.n}</text>`;
}
// Número de fila de la tabla de electricidad.html (sin contar encabezados ni subtítulos de grupo) para cada punto, en el orden de items.
const FILAS = {
  'habitacion-1': [1, 1, 2, 4, 3],
  'habitacion-2': [1, 2, 3, 3, 4, 5],
  'habitacion-3': [1, 2, 3, 3, 4, 5, 6],
  'living-comedor': [1, 4, 5, 2, 3, 7, 8, 8, 9, 6, 10, 11],
  'galeria': [2, 3, 5, 5, 6, 7],
};
function pin(it, r) {
  if (!r) return '';
  const [x, y] = (it.px || [14 + 50 * it.xe, 14 + 50 * it.ys]).map(f1);
  return `<text class="elec-pin" data-r="${r}" x="${f1(x + 4.8)}" y="${f1(y - 3.6)}" style="font-size:6px;font-weight:700;fill:#23231f;stroke:#fff;stroke-width:1.6px;paint-order:stroke">${r}</text>`;
}
function capa(a, nombre) {
  const filas = FILAS[nombre] || [];
  return '<g class="layer" data-layer="electricidad">\n' + a.items.map(dibujar).join('\n') + '\n' + a.items.map((it, i) => pin(it, filas[i])).join('') + '\n</g>';
}
function leyenda(a) {
  const chips = [];
  for (const it of a.items) if (it.c && !chips.includes(it.c)) chips.push(it.c);
  const sp = chips.map((c) => {
    const forma = /^IUG/.test(c) ? 'background:#f2c744;border-radius:50%' : /^AC/.test(c) ? 'background:#fff;border-radius:2px' : 'background:#fff';
    return `<span><i style="${forma};border:2px solid ${CIRC[c][0]};width:9px;height:9px"></i>${CIRC[c][1]}</span>`;
  });
  if (a.items.some((i) => i.t === 'vent')) sp.push('<span><i style="background:#fff;border:2px solid #c99700;border-radius:50%;width:11px;height:11px"></i>Ventilador de techo con luz</span>');
  sp.push('<span><i style="background:#fff;border:1.4px solid #5c5346;border-radius:50%;width:9px;height:9px"></i>Llave (el número son los botones)</span>');
  if (a.items.some((i) => i.q)) sp.push('<span><i style="background:#fff;border:1.4px dashed #5c5346;width:9px;height:9px"></i>Punteado: a definir o propuesta</span>');
  return `<div class="room-leg" data-layer="electricidad" style="display:none">${sp.join('')}</div>`;
}
const CSS = '.elec-sw{fill:#fff;stroke:#5c5346;stroke-width:1.4}\n.elec-sw-t{font-size:5px;fill:#5c5346;text-anchor:middle;font-weight:700}\n.elec-ext{fill:#fff;stroke:#5c5346;stroke-width:1.3}\n';

function construir(nombre, html) {
  const a = AMBIENTES[nombre];
  let out = html;
  const re = /<g class="layer" data-layer="electricidad">[\s\S]*?<\/g>/;
  if (!re.test(out)) throw new Error('sin capa de electricidad: ' + nombre);
  out = out.replace(re, () => capa(a, nombre));
  const rl = /<div class="room-leg" data-layer="electricidad"[^>]*>[\s\S]*?<\/div>/;
  if (!rl.test(out)) throw new Error('sin leyenda de electricidad: ' + nombre);
  out = out.replace(rl, () => leyenda(a));
  if (!out.includes('.elec-sw{')) out = out.replace('.room-leg{', () => CSS + '.room-leg{');
  // los números de fila solo tienen sentido en electricidad.html, donde está la lista
  if (!out.includes('.elec-pin{')) out = out.replace('.room-leg{', () => '.elec-pin{display:none}\n.room-leg{');
  return out;
}
module.exports = { AMBIENTES, FILAS, construir };
if (require.main === module) {
  for (const n of Object.keys(AMBIENTES)) {
    const f = path.join(root, 'ambientes', n + '.html');
    fs.writeFileSync(f, construir(n, fs.readFileSync(f, 'utf8')));
  }
  console.log('Capas de electricidad de las fichas actualizadas.');
}
