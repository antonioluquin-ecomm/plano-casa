const fs=require('fs');const path=require('path');const d=require(path.join(__dirname,'pagina','data.json'));const CP=path.join(__dirname,'..','..','computo.html');
let s=fs.readFileSync(CP,'utf8');
const fmt=n=>'$ '+Math.round(n).toLocaleString('es-AR');
const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const grp=[...d.sk.map(x=>({t:'Santiago Kohn — '+x.t,w:'sk',rows:x.rows})),{t:'Mercado Libre',w:'ml',rows:d.ml}];
let rows='',map={};
for(const g of grp){rows+=`<tr><th colspan="6" style="background:#faf8f3">${esc(g.t)}</th></tr>\n`;
 for(const r of g.rows){map[r.k]=g.w;const link=r.href?`<a href="${esc(r.href)}">ver</a>`:'<span style="color:#8a877e">en el local</span>';
 rows+=`<tr><td>${esc(r.n)}${r.note?` <span style="color:#8a877e;font-size:11.5px">${esc(r.note)}</span>`:''}</td><td class="n"><input class="pin" type="number" id="cpCant_${r.k}" value="${r.q}" step="1" min="0"></td><td class="n"><input class="pin" type="number" id="cpPrecio_${r.k}" value="${r.pu}" step="10" min="0"></td><td class="n" id="cpSub_${r.k}">${fmt(r.sub)}</td><td>${link}</td></tr>\n`;}}
const html=`<div class="sheet">
<h2>Instalación eléctrica — compra del electricista <span class="badge badge-quote">presupuesto elegido</span></h2>
<p>Lista final del 16/12/2026, después de comparar los presupuestos de <b>Santiago Kohn</b> (0001-00120305, $633.348, válido 7 días) y <b>Noaled</b> (0099-00034915, $884.949, válido hasta el 23/12) con Mercado Libre. Casi todo se compra en Santiago Kohn; por Mercado Libre van los peines con sus accesorios. No lleva USB: en su lugar va una toma doble. El Lavadero y la galería se hacen después: sus tomas y térmicas se compran con esa etapa. Página con fotos y links para comprar: <a href="https://claude.ai/artifact/Hn3R7HkzxapCaUSkKNxRiD">Compra eléctrica</a>. Cantidades y precios editables.</p>
<table>
<tr><th>Material</th><th style="text-align:right">Cant.</th><th style="text-align:right">Precio unitario</th><th style="text-align:right">Subtotal</th><th>Link</th></tr>
${rows}<tr class="tot"><td colspan="3">Santiago Kohn</td><td class="n" id="cpTotSK">—</td><td></td></tr>
<tr class="tot"><td colspan="3">Mercado Libre</td><td class="n" id="cpTotML">—</td><td></td></tr>
<tr class="tot"><td colspan="3">Total de la compra</td><td class="n" id="cpTot">—</td><td></td></tr>
</table>
<script>
var CP_DONDE = ${JSON.stringify(map)};
function renderSK() {
  var t = { sk: 0, ml: 0 };
  Object.keys(CP_DONDE).forEach(function (k) {
    var v = (parseFloat(document.getElementById('cpCant_' + k).value) || 0) * (parseFloat(document.getElementById('cpPrecio_' + k).value) || 0);
    t[CP_DONDE[k]] += v;
    document.getElementById('cpSub_' + k).textContent = '$ ' + Math.round(v).toLocaleString('es-AR');
  });
  var f = function (v) { return '$ ' + Math.round(v).toLocaleString('es-AR'); };
  document.getElementById('cpTotSK').textContent = f(t.sk);
  document.getElementById('cpTotML').textContent = f(t.ml);
  document.getElementById('cpTot').textContent = f(t.sk + t.ml);
}
Object.keys(CP_DONDE).forEach(function (k) {
  ['cpCant_', 'cpPrecio_'].forEach(function (p) { document.getElementById(p + k).addEventListener('input', renderSK); });
});
renderSK();
</script>
<div class="warn"><b>Por qué Santiago Kohn y no Noaled:</b> Noaled sale $250.000 más, cotizó terminales de ojal en vez de punteras ($138.815), no puso ninguna llave de combinación, no incluyó la bornera de tierra y su cable es un 25% más caro. <b>Cambios sobre el presupuesto de Santiago Kohn:</b> salen el dimmer universal 400W (es para luces, no para el motor del ventilador: los ventiladores van con llave común y control remoto), los USB Kalop a $57.990 y los portalámparas; la combinación + 1 punto pasa a combinación + toma. Las térmicas Sica y la bornera verde no están en su web: se piden por el código del presupuesto. <b>Pendiente con el electricista:</b> tierra en 2,5 mm² (en Santiago Kohn suma unos $19.000), 26 módulos en una caja de 24, y 50 m por color es solo una primera tanda.</div>
</div>
`;
const a=s.indexOf('<div class="sheet">\n<h2>Instalación eléctrica — compra del electricista');
const b=s.indexOf('<div class="sheet">\n<h2>Otros rubros</h2>');
if(a<0||b<0)throw 'anchors';
s=s.slice(0,a)+html+'\n'+s.slice(b);
s=s.replace('Las protecciones, los mecanismos y el cable de la lista del electricista están en <b>Compra del electricista</b>, con precios de Santiago Kohn.','La compra del electricista (protecciones, tablero, cable, llaves y tomas) está en <b>Compra del electricista</b>: Santiago Kohn más Mercado Libre.');
fs.writeFileSync(CP,s);
