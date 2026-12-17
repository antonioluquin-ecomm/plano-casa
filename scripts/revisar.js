// Chequeo del sitio: links rotos, menú igual en todas las páginas y datos clave entre hojas.
// Uso: node scripts/revisar.js   (desde la carpeta del proyecto)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
// se lee sin CR: con autocrlf, Git deja los archivos con CRLF al hacer checkout y los generadores escriben LF
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');

const pages = [
  ...fs.readdirSync(root).filter((f) => f.endsWith('.html')),
  ...fs.readdirSync(path.join(root, 'ambientes')).filter((f) => f.endsWith('.html')).map((f) => 'ambientes/' + f),
];

const problems = [];
const fail = (where, msg) => problems.push(`${where}: ${msg}`);

// ---------- 1. links e imágenes ----------
const idsCache = {};
function idsOf(file) {
  if (!idsCache[file]) idsCache[file] = new Set([...read(file).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  return idsCache[file];
}
for (const f of pages) {
  const html = read(f);
  const dir = path.dirname(f);
  for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const url = m[1];
    if (/^(https?:|mailto:|data:|javascript:)/.test(url) || url === '#' || /['+]/.test(url)) continue; // los armados por script no se revisan
    const [conQuery, anchor] = url.split('#');
    const file = conQuery.split('?')[0];
    const target = file ? path.normalize(path.join(dir, file)).replace(/\\/g, '/') : f;
    if (file && !fs.existsSync(path.join(root, target))) {
      fail(f, `link roto → ${url}`);
      continue;
    }
    if (anchor && target.endsWith('.html') && !/^(cap|sec)-/.test(anchor) && !idsOf(target).has(anchor)) {
      fail(f, `ancla que no existe → ${url}`);
    }
  }
}

// ---------- 2. menú igual en todas las páginas ----------
const norm = (f) => {
  const nav = (read(f).match(/<nav class="gnav"[\s\S]*?<\/nav>/) || [''])[0];
  return nav.replace(/ class="here"/g, '').replace(/href="\.\.\//g, 'href="');
};
const base = norm('index.html');
for (const f of pages) {
  const n = norm(f);
  if (!n) fail(f, 'no tiene el menú principal');
  else if (n !== base) fail(f, 'el menú no es igual al de la portada');
}

// ---------- 3. datos clave entre hojas ----------
const has = (f, re) => re.test(read(f).replace(/<[^>]*>/g, ""));
const rules = [
  ...['plano-general.html', 'electricidad.html', 'instructivo-aire.html', 'instructivo-obra-gruesa.html'].map((f) => ({
    f, ok: /condensadora[^<]{0,160}muro este|muro este[^<]{0,160}condensadora/i, msg: 'debe decir que la condensadora del Living va en el muro este',
  })),
  { f: 'circuitos.html', ok: /8 luces, 3 llaves/, msg: 'IUG 3 debe figurar con 8 luces' },
  { f: 'instructivo-electrica.html', ok: /frente norte/i, msg: 'IUG 3 debe incluir el frente norte' },
  { f: 'electricidad.html', ok: /10. Frente norte/, msg: 'falta la sección del frente norte' },
];
for (const r of rules) if (!has(r.f, r.ok)) fail(r.f, r.msg);

const prohibidos = [
  [/instructivo\.html#fachada-norte/, 'link viejo a la fachada (ahora es instructivo-fachada-norte.html)'],
  [/tortuga|arbotante/i, 'quedó la luz de la puerta como tortuga o arbotante (ahora es un spot bajo la visera)'],
  [/chapa trapezoidal/i, 'la chapa es acanalada, no trapezoidal'],
  [/tomas zona húmeda|TUE ext|TUE — Heladera|TUE — Tomas exteriores/i, 'circuito viejo: ahora la heladera va en TUG 3 (Cocina), las tomas de Antebaño y Baño en TUG 2 y las de la galería en TUG 4'],
  [/condensadora afuera, del lado (del patio|norte)/i, 'condensadora en el frente (ahora va en el muro este)'],
];
// la versión original guardada para comparar (circuitos.html) puede nombrar los circuitos viejos
const sinOriginal = (f) => read(f).replace(/<!--version-original-->[\s\S]*?<!--\/version-original-->/g, '').replace(/<[^>]*>/g, '');
for (const f of pages) for (const [re, msg] of prohibidos) if (re.test(sinOriginal(f))) fail(f, msg);

// ---------- 4. planos de electricidad al día ----------
{
  const amb = require('./electricidad-ambientes');
  for (const n of Object.keys(amb.AMBIENTES)) {
    const act = read('ambientes/' + n + '.html');
    if (amb.construir(n, act) !== act) fail('ambientes/' + n + '.html', 'la capa de electricidad quedó desactualizada: correr node scripts/electricidad-ambientes.js y node scripts/planos-electricidad.js');
  }
  const { construir } = require('./planos-electricidad');
  const actual = read('electricidad.html');
  if (construir(actual) !== actual) fail('electricidad.html', 'los planos quedaron desactualizados: correr node scripts/planos-electricidad.js');
  // los números de los puntos del plano apuntan a filas que existen en la tabla del ambiente
  const SEC = { 'living-comedor': 'living', 'habitacion-1': 'hab1', 'habitacion-2': 'hab2', 'habitacion-3': 'hab3', galeria: 'galeria', cocina: 'cocina', pasillo: 'pasillo', 'bano-lavadero': 'humedo' };
  for (const n of Object.keys(amb.FILAS)) {
    const i = actual.indexOf('<h2 id="' + SEC[n] + '"');
    const j = actual.indexOf('<h2 ', i + 5);
    const tabla = actual.slice(i, j < 0 ? undefined : j).match(/<table[\s\S]*?<\/table>/);
    const filas = tabla ? (tabla[0].match(/<tr><td class="ck"/g) || []).length : 0;
    const items = amb.AMBIENTES[n].items.length;
    if (amb.FILAS[n].length !== items) fail('scripts/electricidad-ambientes.js', 'FILAS de ' + n + ' tiene ' + amb.FILAS[n].length + ' números y el ambiente ' + items + ' puntos');
    const max = Math.max(...amb.FILAS[n]);
    if (max > filas) fail('electricidad.html', 'el plano de ' + n + ' numera hasta la fila ' + max + ' pero la tabla tiene ' + filas);
  }
  // cada casilla de marcar lleva un identificador fijo y único (las marcas guardadas dependen de eso)
  const celdas = actual.match(/<td class="ck"[^>]*>/g) || [];
  const ids = celdas.map((c) => (c.match(/data-id="([^"]+)"/) || [])[1]);
  if (ids.some((i) => !i)) fail('electricidad.html', 'hay casillas sin data-id: cada <td class="ck"> necesita un identificador fijo');
  const rep = ids.filter((i, k) => i && ids.indexOf(i) !== k);
  if (rep.length) fail('electricidad.html', 'identificadores de casilla repetidos: ' + [...new Set(rep)].join(', '));
}

// ---------- caños y cajas ----------
{
  // canalizacion.html y la tabla del tablero de electricidad.html salen de scripts/canalizacion.js y de los puntos de cada ambiente
  const can = require('./canalizacion');
  const pag = read('canalizacion.html');
  if (can.construirPagina(pag) !== pag) fail('canalizacion.html', 'quedó desactualizada: correr node scripts/canalizacion.js');
  const elec = read('electricidad.html');
  if (can.construirElectricidad(elec) !== elec) fail('electricidad.html', 'la tabla de caños del tablero quedó desactualizada: correr node scripts/canalizacion.js');
  const comp = read('computo.html');
  if (can.construirComputo(comp) !== comp) fail('computo.html', 'las cantidades de la instalación eléctrica quedaron desactualizadas: correr node scripts/canalizacion.js');
  const total = (elec.replace(/<[^>]*>/g, '').match(/Caños que salen de la caja: (\d+) en total/) || [])[1];
  if (+total !== can.CANOS.length) fail('electricidad.html', `dice ${total} caños en el tablero y scripts/canalizacion.js define ${can.CANOS.length}`);
  // cada circuito de luces o tomas que usan las fichas figura en la tabla de circuitos
  const circ = read('circuitos.html');
  for (const a of Object.values(require('./electricidad-ambientes').AMBIENTES)) {
    for (const it of a.items) {
      const m = (it.c || '').match(/^(IUG|TUG)(\d)$/);
      if (m && !circ.includes(`${m[1]} ${m[2]} —`)) fail('circuitos.html', `falta el circuito ${m[1]} ${m[2]} que usan las fichas`);
    }
  }
  // el plano de Circuitos (dibujado a mano) tiene las mismas tomas por circuito que las fichas (sin contar la heladera ni los equipos)
  {
    const fichas = {}, plano = {};
    for (const a of Object.values(require('./electricidad-ambientes').AMBIENTES)) {
      for (const it of a.items) if (it.t === 'toma' && /^(IUG|TUG)\d$/.test(it.c) && !/heladera/i.test(it.tip)) fichas[it.c] = (fichas[it.c] || 0) + 1;
    }
    const vivo = circ.replace(/<!--version-original-->[\s\S]*?<!--\/version-original-->/g, '');
    for (const m of vivo.matchAll(/class="bk" data-c="((?:IUG|TUG)\d)"[^>]*><title>(Toma[^<]*)/g)) if (!/heladera/i.test(m[2])) plano[m[1]] = (plano[m[1]] || 0) + 1;
    for (const c of new Set([...Object.keys(fichas), ...Object.keys(plano)])) {
      if ((fichas[c] || 0) !== (plano[c] || 0)) fail('circuitos.html', `el plano tiene ${plano[c] || 0} tomas en ${c} y las fichas ${fichas[c] || 0}`);
    }
  }
  // el total de tomas de "Cantidades por ambiente" de la hoja coincide con las fichas (sin la galería)
  {
    let fichas = 0;
    const AMB = require('./electricidad-ambientes').AMBIENTES;
    for (const [k, a] of Object.entries(AMB)) if (k !== 'galeria') fichas += a.items.filter((it) => it.t === 'toma').length;
    const tot = (elec.match(/Total embutido \(sin Galería\)<\/th><th class="c">[^<]*<\/th><th class="c">\d+<\/th><th class="c">(\d+)<\/th>/) || [])[1];
    if (+tot !== fichas) fail('electricidad.html', `"Cantidades por ambiente" suma ${tot} tomas y las fichas tienen ${fichas}`);
  }
  // cada luz o ventilador de las fichas tiene su caja en el techo (si se mueve una luz, hay que mover la caja)
  can.lucesSinCaja().forEach((l) => fail('scripts/canalizacion-techo.js', 'luz sin caja en el techo → ' + l));
}

// ---------- tomas: fichas, hoja del electricista y compra ----------
{
  // las cantidades salen de las fichas (scripts/compra/conteo.js); si se agrega o se saca una toma, esto avisa qué quedó viejo
  const cnt = require('./compra/conteo');
  const elec = read('electricidad.html');
  const FILA = { 'living-comedor': 'Living-Comedor', cocina: 'Cocina', 'habitacion-1': 'Habitación 1', 'habitacion-2': 'Habitación 2', 'habitacion-3': 'Habitación 3', pasillo: 'Pasillo', lavadero: 'Lavadero', antebano: 'Antebaño', bano: 'Baño', galeria: 'Galería' };
  for (const [k, nombre] of Object.entries(FILA)) {
    const m = elec.match(new RegExp(`<tr><td>${nombre}</td><td class="c">[^<]*</td><td class="c">[^<]*</td><td class="c">(\\d+)</td>`));
    const fichas = cnt.porAmbiente[k] || 0;
    if (!m) fail('electricidad.html', `"Cantidades por ambiente" no tiene la fila de ${nombre}`);
    else if (+m[1] !== fichas) fail('electricidad.html', `"Cantidades por ambiente" dice ${m[1]} tomas en ${nombre} y las fichas tienen ${fichas}`);
  }
  const emb = (elec.match(/<span class="cn">Tomas embutidos<\/span><span class="cq">×(\d+)<\/span>/) || [])[1];
  if (+emb !== cnt.embutidosSinIP44) fail('electricidad.html', `el cómputo de la hoja dice ×${emb} tomas embutidos y las fichas tienen ${cnt.embutidosSinIP44} (sin las IP44)`);
  // la compra (página, PDF y computo.html) se regenera con node scripts/compra/generar.js
  const esperado = { tdoble: cnt.compra.tdoble, tsimple: cnt.compra.tsimple, ll1pt: cnt.compra.ll1pt, mtoma: (cnt.compra['modulo-triple'] || 0) + (cnt.compra['modulo-intermedia'] || 0), tip44: cnt.compra.ip44 || 0 };
  const data = JSON.parse(read('scripts/compra/pagina/data.json'));
  const filas = data.sk.flatMap((s) => s.rows).concat(data.ml);
  const comp = read('computo.html');
  for (const [k, q] of Object.entries(esperado)) {
    const r = filas.find((x) => x.k === k);
    if (!r && q === 0) continue; // no se compra: la fila puede no estar
    if (!r || r.q !== q) {
      fail('scripts/compra/pagina/data.json', `la compra tiene ${r ? r.q : 0} de "${k}" y las fichas piden ${q}: correr node scripts/compra/generar.js`);
      continue;
    }
    const c = (comp.match(new RegExp(`cpCant_${k}" value="(\\d+)"`)) || [])[1];
    if (c !== undefined && +c !== q) fail('computo.html', `la compra eléctrica tiene ${c} de "${k}" y las fichas piden ${q}: correr node scripts/compra/generar.js`);
  }
}

// ---------- unifilar de Circuitos ----------
{
  const circ = read('circuitos.html');
  if (require('./unifilar').construir(circ) !== circ) fail('circuitos.html', 'el esquema unifilar quedó desactualizado: correr node scripts/unifilar.js');
}

// ---------- plano de Circuitos: cada cable llega a una boca de su circuito ----------
{
  const viva = read('circuitos.html').replace(/<!--version-original-->[\s\S]*?<!--\/version-original-->/g, '');
  const a = viva.indexOf('<svg id="planoC"'), s = viva.slice(a, viva.indexOf('</svg>', a));
  const bocas = [];
  for (const m of s.matchAll(/<(circle|rect|g) class="bk" data-c="(\w+)"([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const at = m[3] + m[4], x = +(at.match(/\bc?x="([\d.]+)"/) || [])[1], y = +(at.match(/\bc?y="([\d.]+)"/) || [])[1];
    const w = +(at.match(/width="([\d.]+)"/) || [])[1] || 0;
    bocas.push({ c: m[2], x: x + w / 2, y: y + w / 2 });
  }
  for (const m of s.matchAll(/<line class="bk" data-c="(\w+)" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)) bocas.push({ c: m[1], x: +m[2], y: +m[3] }, { c: m[1], x: +m[4], y: +m[5] }); // la tira LED
  // los cables punteados (tapia, frente norte) son previstos: no llegan a una boca dibujada
  for (const m of s.matchAll(/<path class="cab" data-c="(\w+)" d="([^"]*)" stroke="#\w+"\/>/g)) {
    const fin = m[2].trim().split(' ').slice(-2).map(Number);
    const cerca = bocas.some((k) => (k.c === m[1] || (k.c === 'ACL' && m[1] === 'ACL')) && Math.hypot(k.x - fin[0], k.y - fin[1]) < 12);
    if (!cerca) fail('circuitos.html', `el plano de Circuitos tiene un cable de ${m[1]} que termina en ${fin.join(', ')} sin ninguna boca del circuito`);
  }
}

// ---------- 3D ----------
{
  // el recorrido 3D se arma desde la planta: si cambió plano-general.html hay que regenerar los datos
  const { generar } = require('./generar-3d');
  if (!fs.existsSync(path.join(root, 'recorrido-3d-datos.js')) || read('recorrido-3d-datos.js') !== generar()) {
    fail('recorrido-3d-datos.js', 'quedó desactualizado respecto de plano-general.html: correr node scripts/generar-3d.js');
  }
  // las páginas que cargan los datos piden la versión actual (si no, el navegador puede usar una copia vieja)
  const g3 = require('./generar-3d'), datos3d = read('recorrido-3d-datos.js');
  g3.PAGINAS_CON_DATOS.forEach((f) => {
    if (g3.conVersion(read(f), datos3d) !== read(f)) fail(f, 'pide una versión vieja de recorrido-3d-datos.js: correr node scripts/generar-3d.js');
  });
  // un tramo de muro del plano que tapa una abertura o deja un hueco de más (pasa cuando se cambia una ventana y no el muro)
  require('./generar-3d').avisos().forEach((a) => fail('plano-general.html', a));
}

// ---------- resultado ----------
if (problems.length) {
  console.log(`Se encontraron ${problems.length} problemas en ${pages.length} páginas:\n`);
  problems.forEach((p) => console.log('- ' + p));
  process.exit(1);
}
console.log(`Todo en orden: ${pages.length} páginas revisadas (links, menú y datos clave).`);
