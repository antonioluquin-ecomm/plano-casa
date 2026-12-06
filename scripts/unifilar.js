// Esquema unifilar de la propuesta (12 circuitos) de circuitos.html: tres diferenciales de 30 mA.
// D1: todas las luces (con las tomas de entrada de cada llave). D2: tomas comunes. D3: aires, Lavadero y fondo.
// Uso: node scripts/unifilar.js   (reescribe el esquema que sigue a <h2 id="unifilar">)
const fs = require('fs');
const path = require('path');

const C = (a, col, b, c, d) => ({ a, col, b, c, d });
const DIFS = [
  { x: 60, titulo: 'Diferencial 1 — 30 mA · todas las luces', filas: [
    C('16 A', '#c99700', 'IUG 1 — Luces y tomas, zona social', '2,5 mm² · Living-Comedor y Cocina'),
    C('16 A', '#e8710a', 'IUG 2 — Luces y tomas, pasillo y habitaciones', '2,5 mm² · Pasillo, Hab. 1, 2 y 3'),
    C('10 A', '#8d6e63', 'IUG 3 — Luces exteriores', '1,5 mm² · Galería, tapia este, frente'),
    C('16 A', '#9e9d24', 'IUG 4 — Luces y tomas, Baño y Lavadero', '2,5 mm² · Baño, Antebaño y Lavadero'),
  ] },
  { x: 390, titulo: 'Diferencial 2 — 30 mA · tomas comunes', filas: [
    C('20 A', '#1e88e5', 'TUG 1 — Tomas Living-Comedor', '2,5 mm² · Living-Comedor'),
    C('20 A', '#3949ab', 'TUG 2 — Tomas habitaciones', '2,5 mm² · Hab. 1, 2 y 3, pasillo, secador del Antebaño'),
    C('20 A', '#00897b', 'TUG 3 — Tomas de la Cocina', '2,5 mm² · Cocina, con la heladera'),
  ] },
  { x: 390, titulo: 'Diferencial 3 — 30 mA · aires, Lavadero y fondo', filas: [
    C('20 A', '#6a1b9a', 'TUE — A/C Living-Comedor 6000 fg', '2,5 mm² · Living (muro norte)'),
    C('20 A', '#ab47bc', 'TUE — A/C Hab. 3 3000 fg', '2,5 mm² · Hab. 3 (muro oeste)'),
    C('20 A', '#9575cd', 'TUE — A/C Hab. 2 3000 fg', '2,5 mm² · Hab. 2 — cableado y con térmica, sin equipo'),
    C('20 A', '#546e7a', 'TUG 4 — Tomas del fondo', '2,5 mm² · Lavadero (plancha), galería (IP44)'),
    C('20 A', '#ad1457', 'TUE — Lavadero', '2,5 mm² · termotanque + lavarropas'),
  ] },
];

function svg(cabecera) {
  let s = cabecera;
  let yAlto = 530;
  // D1 y D2 cuelgan del barraje a y = 180; D3 va debajo de D2
  const bloque = (d, y0) => {
    let h = '';
    const yh = y0 + 22;
    h += `<line x1="${d.x}" y1="${y0}" x2="${d.x}" y2="${yh}" class="u-l"/>`;
    h += `<rect x="${d.x - 26}" y="${yh}" width="52" height="30" class="u-b u-d"/><text x="${d.x}" y="${yh + 14}" class="u-c">ID</text><text x="${d.x}" y="${yh + 25}" class="u-c">30 mA</text>`;
    h += `<text x="${d.x + 32}" y="${yh + 19}" class="u-s u-strong">${d.titulo}</text>`;
    const yf0 = yh + 48, paso = 34, yUlt = yf0 + paso * (d.filas.length - 1);
    h += `<line x1="${d.x}" y1="${yh + 30}" x2="${d.x}" y2="${yUlt}" class="u-l"/>`;
    d.filas.forEach((f, i) => {
      const y = yf0 + paso * i, x = d.x;
      h += `<line x1="${x}" y1="${y}" x2="${x + 24}" y2="${y}" class="u-l"/>`;
      h += `<rect x="${x + 24}" y="${y - 10}" width="40" height="20" rx="3" fill="#fff" stroke="${f.col}" stroke-width="2"/><text x="${x + 44}" y="${y + 4}" class="u-c">${f.a}</text>`;
      h += `<line x1="${x + 64}" y1="${y}" x2="${x + 84}" y2="${y}" stroke="${f.col}" stroke-width="2"/>`;
      h += `<text x="${x + 88}" y="${y - 1}" class="u-s u-strong" fill="${f.col}">${f.b}</text><text x="${x + 88}" y="${y + 10}" class="u-s">${f.c}</text>`;
    });
    return { h, yUlt };
  };
  const d1 = bloque(DIFS[0], 180), d2 = bloque(DIFS[1], 180);
  const yAli = d2.yUlt + 34; // alimentación del tercer diferencial: baja por el este y vuelve por debajo de D2
  const d3 = bloque(DIFS[2], yAli + 12);
  s += d1.h + d2.h;
  s += `<line x1="720" y1="180" x2="720" y2="${yAli}" class="u-l"/><line x1="720" y1="${yAli}" x2="390" y2="${yAli}" class="u-l"/>`;
  s += d3.h;
  yAlto = d3.yUlt + 40;
  return { cuerpo: s, alto: yAlto };
}

function construir(html) {
  const i = html.indexOf('<h2 id="unifilar">');
  const a = html.indexOf('<svg ', i), b = html.indexOf('</svg>', a);
  const viejo = html.slice(a, b);
  // la cabecera (acometida, medidor, general, tierra y barraje) no cambia
  const marca = '<line x1="60" y1="180" x2="720" y2="180" class="u-l"/>';
  const fin = viejo.indexOf(marca) + marca.length;
  const cab = viejo.slice(viejo.indexOf('>') + 1, fin);
  const r = svg(cab);
  const abre = viejo.slice(0, viejo.indexOf('>') + 1).replace(/viewBox="0 0 740 \d+"/, `viewBox="0 0 740 ${r.alto}"`);
  return html.slice(0, a) + abre + r.cuerpo + html.slice(b);
}

module.exports = { construir };
if (require.main === module) {
  const f = path.join(__dirname, '..', 'circuitos.html');
  const act = fs.readFileSync(f, 'utf8');
  const nuevo = construir(act.replace(/\r\n/g, '\n'));
  fs.writeFileSync(f, nuevo);
  console.log('Esquema unifilar de circuitos.html actualizado.');
}
