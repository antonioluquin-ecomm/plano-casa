// Cuenta las tomas a partir de las fichas de los ambientes (scripts/electricidad-ambientes.js),
// así la compra y la hoja del electricista no se cambian a mano cuando se agrega o se saca una toma.
//   node scripts/compra/conteo.js   -> muestra el conteo y qué toma cae en cada grupo
const { AMBIENTES } = require('../electricidad-ambientes.js');

// Las fichas juntan Lavadero, Antebaño y Baño en una sola: se separan así
function ambiente(nombre, it) {
  if (nombre !== 'bano-lavadero') return nombre;
  if (it.fut) return 'lavadero';
  return /Baño \(1,10 m\)|IP44/.test(it.tip) ? 'bano' : 'antebano';
}

// Qué se compra para cada toma (solo lo de ahora: sin la etapa galería ni la Galería)
function tipo(it) {
  if (/misma caja/.test(it.tip)) return /triple/.test(it.tip) ? 'modulo-triple' : 'll1pt';
  if (it.d) return 'tdoble';
  if (/IP44/.test(it.tip)) return 'ip44';
  if (/en la caja de la llave intermedia/.test(it.tip)) return 'modulo-intermedia';
  return 'tsimple';
}

const tomas = [];
for (const [nombre, a] of Object.entries(AMBIENTES)) {
  for (const it of a.items) {
    if (it.t !== 'toma') continue;
    const ahora = !it.fut && nombre !== 'galeria';
    tomas.push({ amb: ambiente(nombre, it), ahora, ip44: /IP44/.test(it.tip), tipo: ahora ? tipo(it) : 'despues', tip: it.tip });
  }
}

const cuantas = (f) => tomas.filter(f).length;
const porAmbiente = {};
for (const t of tomas) porAmbiente[t.amb] = (porAmbiente[t.amb] || 0) + 1;
const compra = {};
for (const t of tomas) if (t.ahora) compra[t.tipo] = (compra[t.tipo] || 0) + 1;

module.exports = {
  tomas,
  porAmbiente,
  compra, // tdoble, tsimple, ll1pt, ip44, modulo-triple, modulo-intermedia
  totalEmbutido: cuantas((t) => t.amb !== 'galeria'), // como la tabla "Cantidades por ambiente" (incluye el Lavadero)
  embutidosSinIP44: cuantas((t) => t.amb !== 'galeria' && !t.ip44),
};

if (require.main === module) {
  const m = module.exports;
  console.log('Para comprar ahora:', m.compra);
  console.log('Por ambiente:', m.porAmbiente);
  console.log('Total embutido (sin Galería):', m.totalEmbutido, '· sin las IP44:', m.embutidosSinIP44);
  for (const t of tomas) console.log(' ', t.tipo.padEnd(17), t.amb.padEnd(15), t.tip.slice(0, 70));
}
