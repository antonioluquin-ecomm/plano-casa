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
  IUG1: ['IUG 1', 1.5], IUG2: ['IUG 2', 1.5], IUG3: ['IUG 3', 1.5],
  TUG1: ['TUG 1', 2.5], TUG2: ['TUG 2', 2.5], TUG3: ['TUG 3', 2.5],
  HEL: ['TUE heladera', 2.5], AC6: ['TUE aire 6000 fg', 2.5], AC3: ['TUE aire 3000 fg', 2.5], AC2: ['TUE aire Hab. 2', 2.5],
  TERMO: ['TUE termotanque', 2.5], LAVA: ['TUE lavarropas', 2.5], TUEX: ['TUE tomas de la galería', 2.5],
};
// Caños que salen del tablero. id = identificador fijo de la casilla en electricidad.html (las marcas guardadas dependen de eso).
// hecho: ya está puesto. lleva: el texto de la hoja del electricista.
const CANOS = [
  { id: 'medidor', nombre: 'Medidor', c: [], hecho: true, sube: false, lleva: 'Cable que viene del medidor (ya está)', va: 'Al medidor, en la línea municipal' },
  { id: 'aire-living-comedor', nombre: 'Aire Living-Comedor', c: ['AC6'], hecho: true, lleva: 'TUE aire 6000 fg. El caño de los aires que ya está hecho sirve para uno de los 3', va: 'Caja del aire, muro norte arriba de la ventana del Living' },
  { id: 'aire-hab-3', nombre: 'Aire Hab. 3', c: ['AC3'], lleva: 'TUE aire 3000 fg', va: 'Caja del aire, muro oeste de Hab. 3' },
  { id: 'aire-hab-2-previsto', nombre: 'Aire Hab. 2 (previsto)', c: ['AC2'], lleva: 'TUE aire 3000 fg — cable y térmica listos, sin equipo', va: 'Caja del aire, muro norte de Hab. 2' },
  { id: 'zona-social', nombre: 'Zona social', c: ['IUG1', 'TUG1', 'HEL'], lleva: 'IUG 1 + TUG 1 + TUE heladera', va: 'Living-Comedor, Cocina y pasillo' },
  { id: 'zona-privada', nombre: 'Zona privada', c: ['IUG2', 'TUG2'], lleva: 'IUG 2 + TUG 2', va: 'Hab. 1, 2 y 3, Antebaño y Baño' },
  { id: 'sector-humedo', nombre: 'Sector húmedo', c: ['TUG3', 'TERMO', 'LAVA'], lleva: 'TUG 3 + TUE termotanque + TUE lavarropas. Cruza la casa por el entretecho (~15 m)', va: 'Antebaño y Baño; el tramo al Lavadero, con la galería', galeria: true },
  { id: 'fondo-galeria', nombre: 'Fondo (galería)', c: ['IUG3', 'TUEX'], lleva: 'IUG 3 + TUE tomas de la galería (asador y mesa). Va por adentro hasta el Lavadero y sale por su muro: no va por fuera', va: 'Hoy hasta el muro sur del Antebaño; sigue con la galería', galeria: true },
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
      out.push({ amb, zona: zona(amb, y), x, y, t: it.t, que, circ, h: altura(it), q: !!it.q, mismaCaja: /misma caja/.test(it.tip), caja: it.t !== 'ext' });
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
  const metrosBajada = ahora.reduce((t, g) => t + g.largo, 0);
  const faltan = canos.filter((k) => !k.hecho && k.sube !== false);
  const porDiam = {};
  for (const k of faltan) porDiam[k.d] = (porDiam[k.d] || 0) + 1;
  return { puntos, grupos, ahora, ptsAhora, cajas, metrosBajada, faltan, porDiam };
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
  let h = '<div class="tablewrap"><table>\n<tr><th>Bajada</th><th>Qué hay en la pared</th><th>Altura</th><th>Circuito</th><th>Caño</th></tr>\n';
  let zonaActual = '', n = 0;
  for (const g of c.ahora) {
    if (g.zona !== zonaActual) { zonaActual = g.zona; h += `<tr class="amb"><td colspan="5">${g.zona}</td></tr>\n`; }
    n++;
    g.puntos.forEach((p, i) => {
      const alto = p.h == null ? 'a definir' : coma(p.h) + ' m';
      const que = `${p.que}${p.q && !/previsto/.test(p.que) ? ' <span class="mut">(previsto)</span>' : ''}${p.mismaCaja ? ' <span class="mut">— misma caja</span>' : ''}`;
      const celdaN = i === 0 ? `<td class="num" rowspan="${g.puntos.length}">${n}</td>` : '';
      const celdaC = i === 0 ? `<td class="c" rowspan="${g.puntos.length}">≈ ${coma(g.largo, 1)} m</td>` : '';
      h += `<tr>${celdaN}<td>${que}</td><td class="c">${alto}</td><td>${p.circ}</td>${celdaC}</tr>\n`;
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
function materiales(c) {
  const conRep = (n) => Math.ceil(n * 1.1);
  const mBaj = c.metrosBajada * (1 + DESPERDICIO);
  const filas = [
    ['Caja rectangular de embutir 5×10 (llaves, tomas y aires)', conRep(c.cajas), `${c.cajas} en las paredes + 10 % de repuesto`],
    ['Caño de 20 mm para las bajadas', Math.ceil(mBaj / 3) + ' barras de 3 m', `${c.ahora.length} bajadas, ≈ ${coma(c.metrosBajada, 1)} m + ${DESPERDICIO * 100} % de desperdicio = ${Math.ceil(mBaj)} m. Rígido o corrugado: lo decide el electricista`],
    ['Curva de 90° de 20 mm (salida de cada bajada al entretecho)', c.ahora.length, 'Solo si las bajadas van en caño rígido; el corrugado se dobla'],
    ['Conector caño-caja de 20 mm', c.cajas, 'Uno por caja'],
  ];
  for (const d of Object.keys(c.porDiam).sort()) {
    const n = c.porDiam[d];
    filas.push([`Caño de ${d} mm para los caños del tablero`, Math.ceil((n * SUBIDA_TABLERO) / 3) + ' barras de 3 m', `${n} caños × ≈ ${coma(SUBIDA_TABLERO, 1)} m, desde el tablero hasta el entretecho. Después siguen por el techo`]);
    filas.push([`Conector caño-caja de ${d} mm (en el tablero)`, n, '']);
  }
  filas.push(['Caño para la tapia este', 'medir en obra', 'Sale del tablero hacia el este, enterrado o por la tapia']);
  filas.push(['Frente norte: caja exterior del aplique + caño embutido por afuera', '1 caja + medir', 'Desde el caño que ya salió sobre el dintel. Ver más abajo']);
  let h = '<div class="tablewrap"><table>\n<tr><th>Material</th><th>Cantidad</th><th>Cómo sale</th></tr>\n';
  for (const f of filas) h += `<tr><td>${f[0]}</td><td class="c"><b>${f[1]}</b></td><td>${f[2]}</td></tr>\n`;
  return h + '</table></div>';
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
  out = reemplazar(out, 'GEN:resumen', `<b>${c.cajas} cajas</b> en las paredes, <b>${c.ahora.length} bajadas</b> (≈ ${Math.round(c.metrosBajada)} m de caño) y <b>${c.faltan.length} caños</b> que faltan subir desde el tablero.`);
  return out;
}
function construirElectricidad(html) {
  return reemplazar(html, 'GEN:canos', tablaElectricidad());
}

module.exports = { construirPagina, construirElectricidad, CANOS, cuentas, ocupacion, OCUP_MAX };
if (require.main === module) {
  const leer = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
  fs.writeFileSync(path.join(root, 'canalizacion.html'), construirPagina(leer('canalizacion.html')));
  fs.writeFileSync(path.join(root, 'electricidad.html'), construirElectricidad(leer('electricidad.html')));
  const c = cuentas();
  console.log(`canalizacion.html y electricidad.html al día: ${c.cajas} cajas, ${c.ahora.length} bajadas, ${c.faltan.length} caños del tablero por subir.`);
}
