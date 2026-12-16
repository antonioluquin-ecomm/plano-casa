// Caños del entretecho: cajas, troncales desde el tablero y ramales entre cajas, en metros de la casa
// (x desde el muro este, y desde el muro sur; norte hacia abajo y este a la izquierda, como el plano general).
// Lo usa scripts/canalizacion.js. Base: el plano de techos del electricista, corregido con el plano general.
// Qué circuitos lleva cada ramal no se escribe a mano: sale de lo que cuelga de él (luces de las cajas y bajadas a las paredes).
// Reglas: los troncales terminan en cajas de paso, no en luces; los ventiladores reciben un solo caño (su gancho y el
// florón no dejan lugar para empalmes); cada bajada toma corriente de la caja más cercana de su circuito.

const TABLERO = [0.25, 7.6];

// Cajas del techo. t: luz (octogonal) | vent (octogonal con gancho de ventilador) | paso (caja de paso con tapa de registro).
// red: de qué caño del tablero se alimenta. padre: la caja de la que sale su ramal (sin padre: llega el troncal).
// c: circuito de la luz de la caja. via: puntos intermedios del ramal desde el padre (si no, va en L: primero en x, después en y).
const CAJAS = [
  // zona social (IUG 1 + TUG 1 + heladera)
  { id: 'CS', corto: 'Paso Living', nombre: 'Caja de paso de la zona social (octogonal con tapa ciega)', t: 'paso', chica: true, red: 'social', x: 1.0, y: 6.3 },
  { id: 'L3', nombre: 'Ventilador del Living', t: 'vent', red: 'social', x: 1.75, y: 5.55, c: 'IUG1', padre: 'CS' },
  { id: 'L2', nombre: 'Luz del medio (Living-Comedor)', t: 'luz', red: 'social', x: 1.75, y: 3.55, c: 'IUG1', padre: 'CS', via: [[1.75, 6.3]] },
  { id: 'L1', nombre: 'Ventilador del Comedor', t: 'vent', red: 'social', x: 1.75, y: 1.5, c: 'IUG1', padre: 'L2' },
  { id: 'P1', nombre: 'Luz del pasillo (este)', t: 'luz', red: 'privada', x: 4.75, y: 3.6, c: 'IUG2', padre: 'G' },
  { id: 'K1', nombre: 'Luz central de la Cocina (de acá salen las luces de la barra y la tira LED)', t: 'luz', red: 'social', x: 4.5, y: 1.5, c: 'IUG1', padre: 'L2', via: [[4.5, 3.55]] },
  { id: 'P2', nombre: 'Luz del pasillo (oeste)', t: 'luz', red: 'privada', x: 7.25, y: 3.6, c: 'IUG2', padre: 'G' },
  { id: 'P3', nombre: 'Luz del recodo', t: 'luz', red: 'privada', x: 8.0, y: 2.2, c: 'IUG2', padre: 'P2', via: [[8.0, 3.6]] },
  // zona privada (IUG 2 + TUG 2)
  { id: 'GH', corto: 'Paso Hab. 2', nombre: 'Caja de paso de la zona privada (techo de Hab. 2)', t: 'paso', red: 'privada', x: 5.0, y: 6.4 },
  { id: 'G', corto: 'Paso pasillo', nombre: 'Caja de paso del pasillo', t: 'paso', red: 'privada', x: 6.0, y: 3.75, padre: 'GH', via: [[5.0, 3.75]] },
  { id: 'H1', nombre: 'Spot Hab. 1 (norte)', t: 'luz', red: 'privada', x: 6.5, y: 2.25, c: 'IUG2', padre: 'G', via: [[6.5, 3.75]] },
  { id: 'H1b', nombre: 'Spot Hab. 1 (sur)', t: 'luz', red: 'privada', x: 6.5, y: 0.75, c: 'IUG2', padre: 'H1' },
  { id: 'H2', nombre: 'Luz de Hab. 2', t: 'luz', red: 'privada', x: 5.0, y: 6.1, c: 'IUG2', padre: 'GH' },
  { id: 'PH3', corto: 'Paso Hab. 3', nombre: 'Caja de paso junto al ventilador de Hab. 3 (octogonal con tapa ciega)', t: 'paso', chica: true, red: 'privada', x: 8.25, y: 5.7, padre: 'GH', via: [[8.25, 6.4]] },
  { id: 'H3', nombre: 'Ventilador de Hab. 3', t: 'vent', red: 'privada', x: 8.25, y: 6.2, c: 'IUG2', padre: 'PH3' },
  { id: 'B1', nombre: 'Luz del Baño, zona inodoro (IP44)', t: 'luz', red: 'privada', x: 9.25, y: 2.72, c: 'IUG4', padre: 'G', via: [[8.3, 3.75], [8.3, 2.72]] },
  { id: 'B2', nombre: 'Luz del Baño, ducha (IP65)', t: 'luz', red: 'privada', x: 9.25, y: 3.8, c: 'IUG4', padre: 'B1' },
  { id: 'B3', nombre: 'Luz del Baño, espejo', t: 'luz', red: 'privada', x: 9.8, y: 1.76, c: 'IUG4', padre: 'B1', via: [[9.25, 1.76]] },
  { id: 'A1', nombre: 'Luz central del Antebaño', t: 'luz', red: 'privada', x: 8.75, y: 0.7, c: 'IUG4', padre: 'B1', via: [[8.75, 2.72]] },
  { id: 'A2', nombre: 'Luz del espejo del Antebaño', t: 'luz', red: 'privada', x: 9.72, y: 0.72, c: 'IUG4', padre: 'A1' },
  // Cocina y Lavadero: reparte las tomas de la Cocina en C y sigue al muro sur del Antebaño. Fondo: llega al Antebaño.
  // sigue: circuitos que pasan por la caja hacia la etapa de la galería (todavía sin bocas).
  { id: 'C', corto: 'Paso Cocina', nombre: 'Caja de paso de las tomas de la Cocina (a 0,45 m del muro oeste, fuera de la alacena)', t: 'paso', red: 'social', x: 5.05, y: 1.3, padre: 'K1' },
  { id: 'S2', nombre: 'Caja de paso del fondo (muro sur del Antebaño)', t: 'paso', red: 'fondo', x: 8.2, y: 0.15, sigue: ['IUG3', 'TUG4', 'LAV'] },
];

// Troncales: del tablero a la primera caja de cada red (o a la caja del aire, que está en la pared).
// El tramo que sube desde el tablero hasta el entretecho está en la etapa 1; acá va lo horizontal.
const TRONCALES = [
  { cano: 'zona-social', red: 'social', a: 'CS', pts: [TABLERO, [0.4, 7.6], [0.4, 6.3], [1.0, 6.3]] },
  { cano: 'zona-privada', red: 'privada', a: 'GH', pts: [TABLERO, [0.5, 7.6], [0.5, 6.4], [5.0, 6.4]] },
  { cano: 'fondo-galeria', red: 'fondo', a: 'S2', pts: [TABLERO, [0.7, 7.6], [0.7, 4.0], [8.2, 4.0], [8.2, 0.15]] },
  { cano: 'aire-living-comedor', red: 'aire', a: 'aire Living', pts: [TABLERO, [0.25, 7.5], [1.25, 7.5], [1.25, 7.6]] },
];

// A qué red va cada circuito de una caja de pared. IUG 3 (botón de la tapia y el frente) sale directo del tablero.
const RED = { IUG1: 'social', TUG1: 'social', IUG2: 'privada', IUG4: 'privada', TUG2: 'privada', TUG3: 'social', AC3: 'privada', AC2: 'privada', TUG4: 'fondo', IUG3: 'tablero' };
function circuitosDe(p) {
  const out = [];
  for (const m of p.circ.matchAll(/(IUG|TUG) (\d)/g)) out.push(m[1] + m[2]);
  if (p.t === 'aire' && /^habitacion-[23]$/.test(p.amb)) out.push(p.amb === 'habitacion-3' ? 'AC3' : 'AC2');
  return out;
}

const largo = (pts) => pts.slice(1).reduce((t, q, i) => t + Math.abs(q[0] - pts[i][0]) + Math.abs(q[1] - pts[i][1]), 0);
const curvas = (pts) => {
  let n = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]], b = [pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]];
    if (Math.abs(a[0] * b[1] - a[1] * b[0]) > 1e-9) n++;
  }
  return n;
};
// Une dos puntos en L (primero en x, después en y), salvo que ya estén alineados.
const enL = (a, b) => (a[0] === b[0] || a[1] === b[1] ? [a, b] : [a, [b[0], a[1]], b]);

// grupos: las bajadas de la etapa 1 (con ax, ay de cada caja de pared).
function modelo(grupos) {
  const cajas = CAJAS.map((k) => ({ ...k, circ: new Set([...(k.c ? [k.c] : []), ...(k.sigue || [])]), hijos: [], alim: [] }));
  const porId = Object.fromEntries(cajas.map((k) => [k.id, k]));
  for (const k of cajas) if (k.padre) porId[k.padre].hijos.push(k);

  // Cada bajada toma sus circuitos de la caja más cercana de la red que los lleva (una por red).
  const alimentaciones = [];
  for (const g of grupos) {
    const conPos = g.puntos.filter((p) => p.ax != null);
    if (!conPos.length) continue;
    const top = [conPos[0].ax, conPos[0].ay];
    const porRed = {};
    for (const p of conPos) for (const c of circuitosDe(p)) (porRed[RED[c]] = porRed[RED[c]] || new Set()).add(c);
    for (const [red, cs] of Object.entries(porRed)) {
      let desde;
      if (red === 'tablero') desde = { id: 'Tablero', x: TABLERO[0], y: TABLERO[1] };
      else {
        const iug = [...cs].find((x) => /^IUG/.test(x));
        desde = cajas.filter((k) => k.red === red && k.t !== 'vent' && (!iug || k.c === iug || k.t === 'paso')).sort((a, b) => Math.hypot(a.x - top[0], a.y - top[1]) - Math.hypot(b.x - top[0], b.y - top[1]))[0];
      }
      const pts = enL([desde.x, desde.y], top);
      const al = { grupo: g, desde: desde.id, red, circ: [...cs], pts, m: largo(pts) };
      alimentaciones.push(al);
      g.desde = (g.desde || []).concat(al);
      if (porId[desde.id]) porId[desde.id].alim.push(al);
    }
  }
  // Circuitos de cada caja: su luz, sus bajadas y todo lo que cuelga de ella.
  const juntar = (k) => {
    for (const a of k.alim) a.circ.forEach((c) => k.circ.add(c));
    for (const h of k.hijos) juntar(h).forEach((c) => k.circ.add(c));
    return k.circ;
  };
  cajas.filter((k) => !k.padre).forEach(juntar);
  const ramales = cajas.filter((k) => k.padre).map((k) => {
    const p = porId[k.padre];
    const pts = [[p.x, p.y], ...(k.via || []), [k.x, k.y]];
    return { de: p.id, a: k.id, red: k.red, circ: [...k.circ], pts, m: largo(pts), curvas: curvas(pts) };
  });
  const troncales = TRONCALES.map((t) => ({ ...t, m: largo(t.pts), curvas: curvas(t.pts) }));
  return { cajas, porId, ramales, troncales, alimentaciones };
}

module.exports = { modelo, CAJAS, TRONCALES, TABLERO, largo, curvas, circuitosDe };
