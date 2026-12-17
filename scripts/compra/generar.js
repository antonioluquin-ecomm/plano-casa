// Regenera todo lo de la compra eléctrica a partir de lista.js:
//   pagina/data.json, los 3 PDF de la raíz, la sección de compra de computo.html
//   y la página "Compra eléctrica" (pagina/index.html).
// Uso: node scripts/compra/generar.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const AQUI = __dirname;
const RAIZ = path.join(AQUI, '..', '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'plano-casa-compra-'));
const node = (script, ...args) => execFileSync(process.execPath, [path.join(AQUI, script), ...args], { encoding: 'utf8' }).trim();

// 1. Lista con precios -> pagina/data.json
console.log(node('lista.js').split('\n')[0]);

// 2. Páginas para imprimir
const pdfs = [
  ['lista-compra-electricidad.pdf', 'lista.html', 'pdf-lista.js', []],
  ['pedido-presupuesto-electricidad.pdf', 'pedido.html', 'pdf-pedido.js', []],
  ['pedido-presupuesto-electricidad-simple.pdf', 'pedido-simple.html', 'pdf-pedido.js', ['simple']],
];
for (const [, html, script, extra] of pdfs) node(script, path.join(TMP, html), ...extra);

// 3. PDF con Edge (o Chrome) sin ventana
const navegadores = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const nav = navegadores.find((p) => fs.existsSync(p));
if (!nav) {
  console.log('No encontré Edge ni Chrome: los PDF no se actualizaron.');
} else {
  for (const [pdf, html] of pdfs) {
    const destino = path.join(RAIZ, pdf);
    const antes = fs.existsSync(destino) ? fs.statSync(destino).mtimeMs : 0;
    try {
      execFileSync(nav, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--print-to-pdf=' + destino, 'file:///' + path.join(TMP, html).replace(/\\/g, '/')], { stdio: 'ignore' });
    } catch (e) { /* se revisa abajo */ }
    const despues = fs.existsSync(destino) ? fs.statSync(destino).mtimeMs : 0;
    console.log(despues > antes ? 'PDF al día: ' + pdf : 'NO se pudo escribir ' + pdf + ' (¿está abierto en Acrobat? cerralo y volvé a correr)');
  }
}

// 4. Cómputo
node('computo.js');
console.log('computo.html al día');

// 5. Página "Compra eléctrica": se le reemplazan los datos
const pag = path.join(AQUI, 'pagina', 'index.html');
let s = fs.readFileSync(pag, 'utf8');
const i = s.indexOf('const D=');
const j = s.indexOf(';\n', i);
s = s.slice(0, i) + 'const D=' + fs.readFileSync(path.join(AQUI, 'pagina', 'data.json'), 'utf8') + s.slice(j);
fs.writeFileSync(pag, s);
console.log('pagina/index.html al día (falta subirla al artifact "Compra eléctrica")');

fs.rmSync(TMP, { recursive: true, force: true });
