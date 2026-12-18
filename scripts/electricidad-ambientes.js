// Dibuja la capa "Electricidad" (luces, tomas, llaves, equipos de aire) de las fichas de ambiente,
// a partir de las medidas de las tablas de electricidad.html. Cada punto lleva el color de su circuito.
// Uso: node scripts/electricidad-ambientes.js   (reescribe las fichas)
// Medidas en metros: xe = distancia al muro este, ys = distancia al muro sur (norte hacia abajo, este a la izquierda).
// La Cocina y el Baño/Antebaño/Lavadero tienen su capa dibujada a mano y no pasan por acá.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');

const CIRC = {
  IUG1: ['#c99700', 'IUG 1 · luces zona social y tomas de entrada'],
  IUG2: ['#e8710a', 'IUG 2 · luces del pasillo y las habitaciones, y tomas de entrada'],
  IUG4: ['#9e9d24', 'IUG 4 · luces y tomas de entrada de Baño, Antebaño y Lavadero'],
  IUG3: ['#8d6e63', 'IUG 3 · luces exteriores'],
  TUG1: ['#1e88e5', 'TUG 1 · tomas Living-Comedor'],
  TUG2: ['#3949ab', 'TUG 2 · tomas habitaciones, Antebaño y Baño'],
  TUG4: ['#546e7a', 'TUG 4 · tomas del fondo (Lavadero y galería)'],
  AC6: ['#6a1b9a', 'TUE · aire 6000 fg'],
  AC3: ['#ab47bc', 'TUE · aire 3000 fg'],
  AC2: ['#9575cd', 'TUE · aire Hab. 2 (cableado, sin equipo)'],
  TUE: ['#6a1b9a', 'TUE · Lavadero (termotanque y lavarropas)'],
  TUG3: ['#00897b', 'TUG 3 · tomas de la Cocina (con la heladera)'],
};
const D = 0.09; // separación de la pared para los puntos de pared
// t: luz | toma | llave | aire ; c: circuito ; fut: true = etapa galería (se hace después) ; d: true = toma doble ; n: botones de la llave ; q: true = a definir / propuesto ; tip: texto al pasar el mouse
const AMBIENTES = {
  'habitacion-1': { items: [
    { t: 'luz', xe: 1, ys: 1.5, c: 'IUG2', tip: 'Luz central, en caja con gancho: preparada para cambiarla por un ventilador de techo — IUG 2' },
    { t: 'llave', xe: 1.05, ys: 3 - D, n: 1, tip: 'Llave simple (1,10 m) — IUG 2' },
    { t: 'toma', xe: 1.2, ys: 3 - D, c: 'IUG2', tip: 'Toma en la misma caja que la llave (1,10 m) — IUG 2' },
    { t: 'toma', xe: 0.25, ys: D, c: 'TUG2', d: true, tip: 'Toma doble de la mesa de luz (0,30 m) — TUG 2' },
  ] },
  'habitacion-2': { items: [
    { t: 'luz', xe: 1.5, ys: 1.9, c: 'IUG2', tip: 'Luz central, en caja con gancho: preparada para cambiarla por un ventilador de techo — IUG 2' },
    { t: 'llave', xe: 1.73, ys: D, n: 1, tip: 'Llave simple (1,10 m), pared sur, entre el ropero y el marco de la puerta — IUG 2' },
    { t: 'toma', xe: D, ys: 1.55, c: 'TUG2', d: true, tip: 'Toma doble de cabecera (0,30 m) — TUG 2' },
    { t: 'toma', xe: D, ys: 3.3, c: 'TUG2', d: true, tip: 'Toma doble de cabecera (0,30 m) — TUG 2' },
    { t: 'toma', xe: 3 - D, ys: 2.5, c: 'TUG2', d: true, tip: 'Toma doble TV / escritorio (0,30 m) — TUG 2' },
    { t: 'toma', xe: 1.88, ys: D, c: 'IUG2', tip: 'Toma en la misma caja que la llave (1,10 m) — IUG 2' },
    { t: 'aire', xe: 1.5, ys: 3.5 - 0.1, c: 'AC2', q: true, tip: 'Caja del aire (previsto, ~2,20 m): cableada y con térmica, lista para el equipo — TUE' },
  ] },
  'habitacion-3': { items: [
    { t: 'vent', xe: 1.75, ys: 2, c: 'IUG2', tip: 'Ventilador de techo con luz (reemplaza a la luz central) — IUG 2' },
    { t: 'llave', xe: 1.0, ys: D, n: 1, pin: [57.2, 31.6], tip: 'Llave simple (1,10 m), entre el marco de la puerta y el ropero: ventilador con luz — IUG 2' },
    { t: 'toma', xe: 1.125, ys: D, c: 'IUG2', pin: [63.8, 31.6], tip: 'Toma en la misma caja que la llave (1,10 m), para aspiradora o cargador — IUG 2' },
    { t: 'toma', xe: 3.5 - D, ys: 1.5, c: 'TUG2', d: true, tip: 'Toma doble de mesa de luz (0,30 m) — TUG 2' },
    { t: 'toma', xe: 3.5 - D, ys: 3.3, c: 'TUG2', d: true, tip: 'Toma doble de mesa de luz (0,30 m) — TUG 2' },
    { t: 'toma', xe: D, ys: 2.32, c: 'TUG2', d: true, tip: 'Toma doble de la TV (0,30 m), la de la izquierda de las dos — TUG 2' },
    { t: 'toma', xe: D, ys: 2.49, c: 'TUG2', d: true, tip: 'Toma doble al lado de la de la TV (0,30 m), para lo que haga falta — TUG 2' },
    { t: 'aire', xe: 3.5 - D - 0.2, ys: 1.5, c: 'AC3', tip: 'Caja del aire 3000 fg (~2,20 m), alineada con la toma de la mesa de luz sur, al lado del equipo (que va entre las dos mesas de luz) — TUE' },
  ] },
  'living-comedor': { items: [
    { t: 'vent', xe: 1.75, ys: 1.5, c: 'IUG1', tip: 'Ventilador de techo con luz, Comedor (reemplaza al colgante): la luz prende junto con la luz del medio, en combinación (botón 2 de la llave sur y botón 2 de la norte); la velocidad, desde el propio ventilador (control remoto o cadena, según el modelo) — IUG 1' },
    { t: 'luz', xe: 1.75, ys: 3.55, c: 'IUG1', tip: 'Luz del medio, entre Living y Comedor: prende junto con la luz del ventilador del Comedor, en combinación (botón 2 de la llave sur y botón 2 de la norte) — IUG 1' },
    { t: 'vent', xe: 1.75, ys: 5.55, c: 'IUG1', tip: 'Ventilador de techo con luz, Living: la luz en combinación (botón 3 de la llave sur y botón 1 de la norte); la velocidad, desde el propio ventilador (control remoto o cadena, según el modelo) — IUG 1' },
    { t: 'toma', xe: D, ys: 0.75, c: 'TUG1', d: true, tip: 'Toma doble del aparador (0,30 m), al lado de la ventana, hacia el muro sur — TUG 1' },
    { t: 'toma', xe: 3.5 - D, ys: 5.45, c: 'TUG1', d: true, tip: 'Toma doble del mueble de TV (0,30 m), la de la izquierda de las dos de abajo: TV y audio — TUG 1' },
    { t: 'toma', xe: D, ys: 4.3, c: 'TUG1', d: true, tip: 'Toma doble del sillón (0,30 m) — TUG 1' },
    { t: 'toma', xe: D, ys: 6.75, c: 'TUG1', d: true, tip: 'Toma doble del sillón (0,30 m) — TUG 1' },
    { t: 'toma', xe: 3.5 - D, ys: 5.62, c: 'TUG1', d: true, tip: 'Toma doble del mueble de TV (0,30 m), la de la derecha de las dos de abajo: wifi, cámaras o lo que haga falta — TUG 1' },
    { t: 'toma', xe: 3.5 - D - 0.17, ys: 5.45, c: 'TUG1', d: true, tip: 'Toma doble alta (1,20 m), arriba de las dos del mueble, para la TV colgada en la pared — TUG 1' },
    { t: 'aire', xe: 0.45, ys: 7.7 - 0.1, c: 'AC6', tip: 'Caja del aire 6000 fg (~2,40 m), arriba de la punta este de la ventana, corrida hacia el tablero. Ya está puesta — TUE' },
    { t: 'llave', xe: 3.1, ys: D, n: 3, tip: 'Llave triple (1,10 m), caja común de 5×10 con 3 módulos, sin toma, del lado oeste de la corrediza, hacia la Cocina: 1 luces de la galería · 2 luz del Comedor y luz del medio (combinación) · 3 luz del Living (combinación) — IUG 1 + IUG 3' },
    { t: 'llave', xe: 2.25, ys: 7.7 - D, n: 3, tip: 'Llave triple, puerta norte (1,10 m), caja común de 5×10 con 3 módulos, sin toma: 1 luz del Living (combinación) · 2 luz del medio y luz del Comedor (combinación) · 3 tapia y frente — IUG 1 + IUG 3' },
  ] },
  'cocina': { items: [
    // Muro oeste: las cajas marcadas "ya embutida" están medidas en obra (18/12/2026, alturas desde el contrapiso: −4 cm al piso terminado).
    // El esquema de la ficha va a ~47,3 px/m en sentido sur-norte sobre ese muro, para que entren los 3,01 m reales.
    { t: 'luz', px: [64, 89], c: 'IUG1', tip: 'Luz central de la Cocina — IUG 1' },
    { t: 'luz', px: [5.25, 39], c: 'IUG1', q: true, tip: 'Luz de la mesada-barra (lado sur): boca dentro de la franja de madera del techo, alimenta los spots embutidos — IUG 1' },
    { t: 'luz', px: [5.25, 81.7], c: 'IUG1', q: true, tip: 'Luz de la mesada-barra (lado norte): boca dentro de la franja de madera del techo, alimenta los spots embutidos — IUG 1' },
    { t: 'tira', px: [[105, 19, 105, 68.5], [105, 99.5, 105, 124]], pin: [101, 80], c: 'IUG1', tip: 'Tira LED bajo la alacena, desde la pared sur hasta el hueco de la heladera, cortada sobre el anafe — IUG 1' },
    { t: 'toma', px: [9.6, 21], c: 'TUG3', tip: 'Toma sobre la barra (~1,20 m), muro sur, a 0,58 m de la ventana — ya embutida — en la misma caja que la llave C — TUG 3' },
    { t: 'toma', px: [111, 35.3], c: 'TUG3', d: true, tip: 'Toma doble sobre mesada (~1,20 m), sobre el rincón, a 0,31–0,43 m del muro sur — ya embutida — TUG 3' },
    { t: 'toma', px: [111, 114], c: 'TUG3', tip: 'Toma sobre mesada (~1,20 m), después de la cocina, a 0,98–1,08 m del muro norte, en la misma caja que la llave B — ya embutida — TUG 3' },
    { t: 'toma', px: [111, 120], c: 'TUG3', tip: 'Toma del microondas (~1,85 m), en el nicho de la alacena del lado norte de la campana, a ~0,92 m del muro norte, arriba del aparato — TUG 3' },
    { t: 'toma', px: [111, 92.5], c: 'TUG3', tip: 'Toma de la campana (~1,95 m), dentro del módulo de alacena de arriba de la campana, a ~1,58 m del muro sur (corrida ~18 cm del caño, que sube en el centro de la cocina) — TUG 3' },
    { t: 'toma', px: [111, 130], c: 'TUG3', tip: 'Toma simple de la heladera (~1,20 m), detrás de la heladera, a 0,60–0,70 m del muro norte — ya embutida. Va sola, sin alargue ni zapatilla — TUG 3' },
    { t: 'llave', px: [46.6, 161], n: 1, tip: 'Llave A simple (1,10 m): luz central — IUG 1' },
    { t: 'llave', px: [111, 108], n: 1, tip: 'Llave B simple (~1,20 m), después de la cocina, a 0,98–1,08 m del muro norte — ya embutida: tira LED de la alacena — IUG 1' },
    { t: 'llave', px: [3.2, 21], n: 1, tip: 'Llave C simple (~1,20 m), muro sur sobre la barra, a 0,58 m de la ventana — ya embutida — en la misma caja que la toma: luces de la barra — IUG 1' },
    { t: 'toma', px: [53, 161], c: 'IUG1', tip: 'Toma en la misma caja que la llave A (1,10 m) — IUG 1' },
  ] },
  'bano-lavadero': { items: [
    { t: 'luz', px: [48, 90], c: 'IUG4', fut: true, tip: 'Etapa galería — Luz del Lavadero — IUG 4' },
    { t: 'luz', px: [112, 90], c: 'IUG4', fut: true, tip: 'Etapa galería — Luz del Lavadero — IUG 4' },
    { t: 'llave', px: [20, 60], n: 1, fut: true, tip: 'Etapa galería — Llave del Lavadero (1,10 m), junto a la puerta a la galería — IUG 4' },
    { t: 'toma', px: [45, 79], c: 'TUG4', d: true, fut: true, tip: 'Etapa galería — Toma doble general para la plancha (0,30 m) — TUG 4' },
    { t: 'toma', px: [71, 53], c: 'TUE', d: true, fut: true, tip: 'Etapa galería — Toma doble del lavarropas (~1,10 m), junto a la pileta — TUE Lavadero (con el termotanque)' },
    { t: 'toma', px: [103, 83], c: 'TUE', d: true, fut: true, tip: 'Etapa galería — Toma doble del termotanque, a la altura del equipo (por ahora no hay termotanque) — TUE Lavadero (con el lavarropas)' },
    { t: 'luz', px: [76.5, 149], c: 'IUG4', tip: 'Antebaño: luz central — IUG 4' },
    { t: 'luz', px: [125, 150], c: 'IUG4', tip: 'Antebaño: luz junto al espejo, adelantada — IUG 4' },
    { t: 'llave', px: [108.8, 176], n: 2, tip: 'Llave A doble (1,10 m), pared del Baño, al lado de la puerta del Baño: 1 luz central del Antebaño · 2 luz del espejo — IUG 4' },
    { t: 'toma', px: [101.5, 176], c: 'TUG2', d: true, tip: 'Toma doble para artefactos (secador, etc.), en caja propia pegada a la de la llave A (1,10 m) — TUG 2' },
    { t: 'llave', px: [84, 119], n: 1, tip: 'Llave de combinación (1,10 m), pared sur frente a la puerta del Baño: luz del pasillo, desde el otro extremo del recodo — IUG 2' },
    { t: 'luz', px: [101.5, 250], c: 'IUG4', tip: 'Baño: luz zona inodoro/bidet (IP44) — IUG 4' },
    { t: 'luz', px: [101.5, 304], c: 'IUG4', tip: 'Baño: luz arriba de la ducha (IP65) — IUG 4' },
    { t: 'luz', px: [129, 202], c: 'IUG4', tip: 'Baño: luz sobre el espejo, adelantada — IUG 4' },
    { t: 'llave', px: [110, 190], pin: [93, 196], n: 1, tip: 'Llave B (1,10 m), con su toma en la misma caja, junto a la puerta: las 3 luces del Baño y la tira LED del nicho — IUG 4' },
    { t: 'toma', px: [115, 189], c: 'IUG4', tip: 'Toma del Baño (1,10 m), en la misma caja que la llave B, junto a la puerta, lejos de la ducha y del bidet — IUG 4' },
    { t: 'toma', px: [20, 72], c: 'IUG4', fut: true, tip: 'Etapa galería — Toma IP44 con tapa (1,10 m), en caja propia al lado de la llave del Lavadero — IUG 4' },
    { t: 'tira', px: [[75, 309.5, 99.5, 309.5]], pin: [70, 309.5], c: 'IUG4', tip: 'Tira LED del nicho de la ducha (IP65, 12 V; la fuente va en el cielorraso, fuera de la ducha): se prende con las luces del Baño, con la llave B — IUG 4' },
  ] },
  'pasillo': { items: [
    { t: 'luz', xe: 1.25, ys: 2.2, c: 'IUG2', tip: 'Luz del pasillo ancho (las 3 del pasillo prenden juntas, desde cualquiera de las 3 llaves) — IUG 2' },
    { t: 'luz', xe: 3.75, ys: 2.2, c: 'IUG2', tip: 'Luz del pasillo ancho (las 3 del pasillo prenden juntas, desde cualquiera de las 3 llaves) — IUG 2' },
    { t: 'luz', xe: 4.5, ys: 0.8, c: 'IUG2', tip: 'Luz del recodo, centrada (las 3 del pasillo prenden juntas, desde cualquiera de las 3 llaves) — IUG 2' },
    { t: 'llave', xe: 0.3, ys: 1.6 + D, n: 1, tip: 'Llave de combinación (1,10 m), pared sur, al entrar desde la zona social: luz del pasillo — IUG 2' },
    { t: 'toma', xe: 3.228, ys: 1.6 + D, c: 'TUG2', tip: 'Toma a mitad del tramo largo, para la aspiradora (1,10 m), en la caja de la llave intermedia — TUG 2' },
    { t: 'llave', xe: 3.1, ys: 1.6 + D, n: 1, tip: 'Llave intermedia (1,10 m), en la misma caja que la toma: luz del pasillo, para prenderla al salir de una habitación — IUG 2' },
  ] },
  'galeria': { items: [
    { t: 'luz', px: [164, 108], c: 'IUG3', tip: 'Luz sobre la mesa — IUG 3' },
    { t: 'luz', px: [476, 108], c: 'IUG3', tip: 'Luz del asador (más potente) — IUG 3' },
    { t: 'toma', px: [498, 150], c: 'TUG4', tip: 'Toma del asador (1,10 m, IP44) — TUG 4' },
    { t: 'toma', px: [510, 150], c: 'TUG4', tip: 'Toma del asador (1,10 m, IP44) — TUG 4' },
    { t: 'toma', px: [161.5, 189], c: 'TUG4', tip: 'Toma zona mesa (0,30 m, IP44), junto a la corrediza — TUG 4' },
    { t: 'llave', px: [34, 189], n: 1, q: true, tip: 'Llave simple junto a la corrediza (1,10 m), opcional: focos de la tapia, en combinación con el botón 3 de la llave de la puerta norte. Las luces de la galería se prenden desde adentro (llave sur del Living) — IUG 3' },
  ] },
};

const f1 = (n) => +n.toFixed(1);
function dibujar(it) {
  if (it.t === 'tira') {
    const col = CIRC[it.c][0];
    return it.px.map((p, i) => `<line class="elec-tira" x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}" style="stroke:${col};stroke-width:2.6;stroke-linecap:round">${i === 0 ? '<title>' + it.tip + '</title>' : ''}</line>`).join('');
  }
  const [x, y] = (it.px || [14 + 50 * it.xe, 14 + 50 * it.ys]).map(f1);
  const col = it.c ? CIRC[it.c][0] : '#5c5346';
  const dash = it.q || it.fut ? ' stroke-dasharray="2 1.4"' : '';
  const tip = `<title>${it.tip}</title>`;
  if (it.t === 'luz') return `<circle class="elec-luz" cx="${x}" cy="${y}" r="3" style="stroke:${col};stroke-width:1.4"${dash}>${tip}</circle>` + (it.lbl ? `<text x="${f1(x - 5)}" y="${f1(y + 1.6)}" text-anchor="end" style="font-size:4.6px;font-style:italic;fill:#6a6a63">${it.lbl}</text>` : '');
  if (it.t === 'toma') return `<rect class="elec-toma" x="${f1(x - 3)}" y="${f1(y - 3)}" width="6" height="6" style="stroke:${col}"${dash}>${tip}</rect>` + `<text class="elec-sw-t" x="${x}" y="${f1(y + 1.7)}" style="font-size:4.6px;fill:${col}">${it.d ? 2 : 1}</text>`;
  if (it.t === 'vent') return `<circle class="elec-ext" cx="${x}" cy="${y}" r="7" style="stroke:${col};stroke-width:1.5"${dash}>${tip}</circle><path d="M ${f1(x - 4.6)} ${f1(y - 4.6)} L ${f1(x + 4.6)} ${f1(y + 4.6)} M ${f1(x + 4.6)} ${f1(y - 4.6)} L ${f1(x - 4.6)} ${f1(y - 4.6 + 9.2)}" stroke="${col}" stroke-width="1.3" fill="none"/><circle cx="${x}" cy="${y}" r="1.6" fill="${col}"/>`;
  if (it.t === 'ext') return `<rect class="elec-ext" x="${f1(x - 3.5)}" y="${f1(y - 3.5)}" width="7" height="7" style="stroke:${col};stroke-width:1.5"${dash}>${tip}</rect><text class="elec-sw-t" x="${x}" y="${f1(y + 1.8)}" style="fill:${col}">E</text>`;
  if (it.t === 'aire') return `<rect class="elec-ext" x="${f1(x - 4.5)}" y="${f1(y - 3)}" width="9" height="6" rx="1" style="stroke:${col};stroke-width:1.5"${dash}>${tip}</rect><text class="elec-sw-t" x="${x}" y="${f1(y + 1.5)}" style="font-size:4px">A/C</text>`;
  return `<circle class="elec-sw" cx="${x}" cy="${y}" r="3.4"${dash}>${tip}</circle><text class="elec-sw-t" x="${x}" y="${f1(y + 1.8)}">${it.n}</text>`;
}
// Número de fila de la tabla de electricidad.html (sin contar encabezados ni subtítulos de grupo) para cada punto, en el orden de items.
const FILAS = {
  'habitacion-1': [1, 2, 4, 3],
  'habitacion-2': [1, 2, 3, 3, 4, 2, 5],
  'habitacion-3': [1, 2, 3, 4, 4, 5, 5, 6],
  'living-comedor': [1, 3, 4, 2, 6, 7, 7, 6, 8, 5, 9, 10],
  'galeria': [2, 3, 5, 5, 6, 7],
  'pasillo': [1, 1, 2, 3, 4, 0], // la llave intermedia va en la caja de la toma: un solo número
  'cocina': [1, 2, 2, 3, 4, 5, 6, 7, 5, 8, 9, 10, 11, 9],
  'bano-lavadero': [1, 1, 2, 3, 4, 5, 6, 6, 7, 0, 8, 9, 9, 9, 11, 11, 2, 10],
};
function pin(it, r) {
  if (!r) return '';
  const [x, y] = (it.pin || it.px || [14 + 50 * it.xe, 14 + 50 * it.ys]).map(f1);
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
  if (a.items.some((i) => i.t === 'tira')) sp.push('<span><i style="background:#f2c744;border-radius:2px;height:3px;width:14px"></i>Tira LED</span>');
  if (a.items.some((i) => i.t === 'ext')) sp.push('<span><i style="background:#fff;border:2px solid #e8710a;width:9px;height:9px"></i>Extractor (E)</span>');
  if (a.items.some((i) => i.t === 'vent')) sp.push('<span><i style="background:#fff;border:2px solid #c99700;border-radius:50%;width:11px;height:11px"></i>Ventilador de techo con luz</span>');
  if (a.items.some((i) => i.t === 'toma')) sp.push('<span><i style="background:#fff;border:2px solid #5c5346;width:9px;height:9px;font-style:normal;font-size:8px;line-height:9px;text-align:center;font-weight:700;color:#5c5346">2</i>Toma (el número son los enchufes: 1 simple, 2 doble)</span>');
  sp.push('<span><i style="background:#fff;border:1.4px solid #5c5346;border-radius:50%;width:9px;height:9px"></i>Llave (el número son los botones)</span>');
  if (a.items.some((i) => i.fut)) sp.push('<span><i style="background:#fff;border:1.4px dashed #5c5346;width:9px;height:9px"></i>Punteado: etapa galería (Lavadero), no se hace ahora</span>');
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
  for (const linea of ['.elec-sw{fill:#fff;stroke:#5c5346;stroke-width:1.4}\n', '.elec-sw-t{font-size:5px;fill:#5c5346;text-anchor:middle;font-weight:700}\n', '.elec-ext{fill:#fff;stroke:#5c5346;stroke-width:1.3}\n', '.elec-tira{fill:none}\n']) {
    const k = linea.slice(0, linea.indexOf('{') + 1);
    if (!out.includes(k)) out = out.replace('.room-leg{', () => linea + '.room-leg{');
  }
  // los números de fila solo tienen sentido en electricidad.html, donde está la lista
  if (!out.includes('.elec-pin{')) out = out.replace('.room-leg{', () => '.elec-pin{display:none}\n.room-leg{');
  return out;
}
module.exports = { AMBIENTES, FILAS, construir };
if (require.main === module) {
  for (const n of Object.keys(AMBIENTES)) {
    const f = path.join(root, 'ambientes', n + '.html');
    fs.writeFileSync(f, construir(n, fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')));
  }
  console.log('Capas de electricidad de las fichas actualizadas.');
}
