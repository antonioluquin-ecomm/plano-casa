// Baja tensión: internet, TV y portero (sin cámaras). Caños propios, separados de los de 220 V, vacíos y con guía:
// el cable (de red, coaxial o del portero) se pasa al final.
// El router va en el mueble de TV del Living (BT0). De ahí sube un caño de 25 mm a una caja de paso del techo (BTP),
// y desde esa caja sale un caño de 20 mm a cada punto. Medidas en metros de la casa: x desde el muro este,
// y desde el muro sur, h = altura desde el piso. Lo usa scripts/canalizacion.js.

const TECHO = 2.70; // arriba de los muros interiores: la bajada sale por ahí al entretecho
const PASO = { id: 'BTP', nombre: 'Caja de paso de baja tensión (techo del Living, con tapa de registro)', x: 3.25, y: 5.85 };
const NODO = { id: 'BT0', nombre: 'Router y decodificador', donde: 'Living, muro oeste, detrás del mueble de TV, al lado de la toma de TV (a ~5,85 m del muro sur). La toma de TV de al lado conviene doble', x: 3.41, y: 5.85, h: 0.30, caja: 'caja10' };

// Puntos: caja = tipo de caja (caja10 | cajaRect | null si es una punta de caño). ext: del lado de afuera.
// pared: metros de caño en la pared además de la bajada (pase del muro, punta hasta la visera). galeria: etapa de la galería.
const PUNTOS = [
  { id: 'BT1', nombre: 'Entrada del proveedor (fibra o cable)', donde: 'Muro norte, por afuera, cerca del tablero, bajo el alero. El cable del proveedor llega por aire hasta acá', x: 0.6, y: 7.7, h: 2.4, caja: 'caja10', lleva: 'Fibra o cable del proveedor', pared: 0.3 },
  { id: 'BT2', nombre: 'Red para la TV de Hab. 2', donde: 'Hab. 2, pared oeste (la que da a Hab. 3), al lado de la toma de TV', x: 6.41, y: 6.95, h: 0.3, caja: 'cajaRect', lleva: 'Cable de red (+ guía para coaxial)', con: 'BT3' },
  { id: 'BT3', nombre: 'Red para la TV de Hab. 3', donde: 'Hab. 3, la misma pared, del otro lado, al lado de la toma de TV. Sirve también para un segundo equipo de WiFi si la señal no llega bien a esa punta', x: 6.59, y: 6.85, h: 0.3, caja: 'cajaRect', lleva: 'Cable de red (+ guía para coaxial)', pared: 0.4 },
  // Portero: probablemente inalámbrico. Por si se elige uno con cable, queda como opcional un pase corto por el muro junto a la puerta.
  { id: 'BT4', nombre: 'Portero con cable (opcional): caja adentro', donde: 'Living, muro norte, junto a la llave de la puerta norte (que tiene toma para la fuente). Si el portero es inalámbrico, no hace falta', x: 2.6, y: 7.61, h: 1.5, caja: 'cajaRect', lleva: 'Cable del portero', opcional: true, soloPase: true },
  { id: 'BT5', nombre: 'Portero con cable (opcional): caja afuera', donde: 'Muro norte, por afuera, al lado de la puerta. Se une con la de adentro atravesando el muro', opcional: true, x: 2.75, y: 7.7, h: 1.5, caja: 'cajaRect', ext: true, lleva: 'Cable del portero', sinTecho: true, pared: 0.3 },
];

const PORTERO_CALLE = null; // con portero inalámbrico no hace falta caño hasta la calle

const largoL = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const enL = (a, b) => (a[0] === b[0] || a[1] === b[1] ? [a, b] : [a, [b[0], a[1]], b]);

function modelo() {
  const tramos = [];
  // del router a la caja de paso: un caño de 25 mm (cables de red de las TV y la entrada del proveedor)
  tramos.push({ de: 'BT0', a: 'BTP', d: 25, n: 1, pared: TECHO - NODO.h, techo: largoL([NODO.x, NODO.y], [PASO.x, PASO.y]), pts: [[NODO.x, NODO.y], [PASO.x, PASO.y]], lleva: 'Todos los cables de baja tensión' });
  for (const p of PUNTOS) {
    if (p.sinTecho) { tramos.push({ de: 'BT4', a: p.id, d: 20, n: 1, pared: p.pared || 0, techo: 0, pts: [], lleva: p.lleva }); continue; }
    if (p.id === 'BT3' || p.soloPase) continue; // va con BT2: misma bajada, una caja de cada lado de la pared
    const destino = p.con ? [6.5, (p.y + PUNTOS.find((q) => q.id === p.con).y) / 2] : [p.x, p.y];
    const extra = p.con ? (PUNTOS.find((q) => q.id === p.con).pared || 0) : 0;
    tramos.push({
      de: 'BTP', a: p.con ? p.id + ' y ' + p.con : p.id, d: 20, n: 1,
      pared: TECHO - p.h + (p.pared || 0) + extra,
      techo: largoL([PASO.x, PASO.y], destino),
      pts: enL([PASO.x, PASO.y], destino), lleva: p.lleva, galeria: !!p.galeria,
    });
  }
  return { nodo: NODO, paso: PASO, puntos: PUNTOS, portero: PORTERO_CALLE, tramos };
}

module.exports = { modelo, NODO, PASO, PUNTOS, PORTERO_CALLE };
