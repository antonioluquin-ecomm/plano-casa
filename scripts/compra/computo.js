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
<p>Lista final, elegida el 16/12/2026 entre los presupuestos de Santiago Kohn, Noaled y MyN. <b>Se compró el 16 y 17/12/2026</b>: casi todo en Santiago Kohn y los cables de 2,5 mm² en NoaLed; lo pagado está en <a href="gastos.html">Gastos</a>. Falta la caja de la toma del pasillo y, por Mercado Libre, los peines con sus accesorios. El Lavadero y la galería se hacen después: sus tomas se compran con esa etapa. Página con fotos y lo que falta: <a href="https://claude.ai/artifact/Hn3R7HkzxapCaUSkKNxRiD">Compra eléctrica</a>. Cantidades y precios editables.</p>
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
</div>
`;
const a=s.indexOf('<div class="sheet">\n<h2>Instalación eléctrica — compra del electricista');
const b=s.indexOf('<div class="sheet">\n<h2>Otros rubros</h2>');
if(a<0||b<0)throw 'anchors';
s=s.slice(0,a)+html+'\n'+s.slice(b);
s=s.replace('Las protecciones, los mecanismos y el cable de la lista del electricista están en <b>Compra del electricista</b>, con precios de Santiago Kohn.','La compra del electricista (protecciones, tablero, cable, llaves y tomas) está en <b>Compra del electricista</b>: Santiago Kohn más Mercado Libre.');
fs.writeFileSync(CP,s);
