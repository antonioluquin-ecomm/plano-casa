// Copia el dibujo de cada ambiente (ambientes/*.html) dentro de su sección de electricidad.html,
// para que el plano con luces y tomas se vea ahí sin salir de la hoja.
// Uso: node scripts/planos-electricidad.js   (reescribe electricidad.html)
// El chequeo (scripts/revisar.js) avisa si quedó desactualizado.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');

const SECCIONES = { living: 'living-comedor', cocina: 'cocina', hab1: 'habitacion-1', hab2: 'habitacion-2', hab3: 'habitacion-3', pasillo: 'pasillo', humedo: 'bano-lavadero', galeria: 'galeria' };

function dibujo(ambiente) {
  const html = fs.readFileSync(path.join(root, 'ambientes', ambiente + '.html'), 'utf8').replace(/\r\n/g, '\n'); // sin CR: con autocrlf el checkout deja CRLF
  const m = html.match(/<div class="plano">\s*(<svg viewBox="[^"]*"[\s\S]*?<\/svg>)/);
  if (!m) throw new Error('no encontré el dibujo en ' + ambiente);
  const l = html.match(/<div class="room-leg" data-layer="electricidad"[^>]*>[\s\S]*?<\/div>/);
  const leyenda = l ? l[0].replace('display:none', 'display:flex') : '';
  return m[1].replace(/ style="[^"]*"/, '').replace(/ class=""/, '') + leyenda;
}

function construir(html) {
  let out = html;
  for (const [id, amb] of Object.entries(SECCIONES)) {
    const bloque = `<!--PLANO:${id}-->\n<details class="pl" open><summary>Plano del ambiente con luces y tomas</summary><div class="pl-in">${dibujo(amb)}<p class="capnote">Esquemático: norte hacia abajo, este a la izquierda. Medidas en la tabla (<a href="ambientes/${amb}.html">abrir ficha</a>).</p></div></details>\n<!--/PLANO-->`;
    const re = new RegExp(`<!--PLANO:${id}-->[\\s\\S]*?<!--/PLANO-->`);
    if (re.test(out)) { out = out.replace(re, () => bloque); continue; }
    const i = out.indexOf(`<h2 id="${id}">`);
    if (i < 0) throw new Error('falta la sección ' + id);
    const j = out.indexOf('</table></div>', i) + '</table></div>'.length;
    out = out.slice(0, j) + '\n' + bloque + out.slice(j);
  }
  return out;
}

module.exports = { construir };
if (require.main === module) {
  const f = path.join(root, 'electricidad.html');
  fs.writeFileSync(f, construir(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')));
  console.log('Planos de electricidad.html actualizados.');
}
