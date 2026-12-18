const C=require('./conteo.js').compra; // cantidades de tomas contadas desde las fichas
const fs=require('fs');const d=require(require('path').join(__dirname,'pagina','data.json'));
const COD={mtoma:'0LYT03-001500',dif:'0DYD02-020400',t20:'0LLT02-102020',t10:'0LLT02-102010',born:'0BOR03-210150',c6m:'0CBL05-000603',c6c:'0CBL05-000602',p6:'0TCE04-000600',p25:'0TCE04-000250',c15v:'0CBL05-000155',c15r:'0CBL05-000154',c15c:'0CBL05-000152',c25c:'0CBL05-000252',c25m:'0CBL05-000253',tdoble:'0LTA03-000800',ll1pt:'0LTA03-000500',t20a:'0LTA03-002500',bast:'0LYT03-000130',tapa3:'0LYT03-000230',m1p:'0LYT03-000900',mcomb:'0LYT03-001100',ll1p:'0LTA03-000100',tapon:'0LYT03-000400',tsimple:'0LTA03-000700',lcomb:'0LTA03-001200',lcomb1p:'0LTA03-001700',l2p:'0LTA03-000200',jab:'0JAB09-000161',tomac:'0JAB11-000141',cajai:'0JAB21-115150',c10:'0CBL05-001005'};
const NUEVO=new Set(['cintar','cintaa','cintav','tapon','jab','tomac','cajai','c10','ll1pt','mint','mtoma','b1010','t1010','tip44']);
const QUOTED=new Set(Object.keys(COD).filter(k=>!['tapon','lcomb1p'].includes(k)));
const COT={dif:[1,1],t20:[2,7],t10:[3,3],born:[4,1],c6m:[5,2],c6c:[6,2],p6:[7,50],p25:[8,100],c15v:[9,50],c15r:[10,50],c15c:[11,50],c25c:[12,50],c25m:[13,50],tdoble:[15,18],t20a:[16,3],bast:[17,4],tapa3:[18,2],m1p:[19,4],mcomb:[20,4],tsimple:[24,1],lcomb:[25,1],l2p:[27,1]};
const SACAR=[[14,7,'Portalámpara E27 baq. negro'],[21,2,'Llave 1 pto. SICA LIFE bco.'],[22,2,'Tapa SICA LIFE 2M sep blanco'],[26,1,'Combinación y 1 pto. SICA LIFE'],[28,2,'Mod. toma USB + USB C Kalop blanco'],[29,2,'Tapa KALOP CIVIL 3M bca'],[30,4,'Tapón ciego KALOP blanco'],[23,2,'Mod. var. univ. 400W']];
const fmt=n=>'$ '+Math.round(n).toLocaleString('es-AR');
let rows='',tot=0,nN=0,nC=0;
for(const g of d.sk){rows+=`<tr class="g"><td colspan="6">${g.t}</td></tr>`;
 for(const r of g.rows){tot+=r.sub;const c=COT[r.k];const nuevo=!c;const cambia=c&&c[1]!==r.q;if(nuevo)nN++;if(cambia)nC++;if(COD[r.k])r.note=(r.note||'').replace(/No está en la web:.*/,'No está en la web: pedir por código');
  rows+=`<tr class="${nuevo?'rn':cambia?'rc':''}"><td class="ck">${r.b&&(r.bq||r.q)>=r.q?'✓':'☐'}</td><td class="n"><b>${r.q}</b>${cambia?`<div class="era">antes ${c[1]}</div>`:''}</td><td class="it">${c?c[0]:'—'}</td><td>${r.n}${r.note?` <small>${r.note}</small>`:''}${nuevo?' <span class="nv">NUEVO</span>':cambia?' <span class="cb">CAMBIA CANTIDAD</span>':''}</td><td class="cod">${COD[r.k]||''}</td><td class="n">${r.pu?fmt(r.pu):'a consultar'}</td><td class="n">${r.pu?fmt(r.sub):'—'}</td></tr>`;}}
const doc=`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Compra en Santiago Kohn</title><style>
@page{size:A4;margin:10mm}body{font-family:'Segoe UI',Arial,sans-serif;font-size:10px;color:#222;margin:0}
h1{font-size:16px;margin:0}.sub{color:#555;margin:2px 0 8px;line-height:1.45}table{border-collapse:collapse;width:100%}
th,td{border:1px solid #ccc;padding:2.5px 5px;vertical-align:top;text-align:left}th{background:#eee}
td.n{text-align:right;white-space:nowrap}td.ck{font-size:13px;text-align:center;width:14px}td.cod{white-space:nowrap;font-family:Consolas,monospace;font-size:9.5px}
tr.g td{background:#f2efe6;font-weight:700}small{color:#666}.nv{background:#e8590c;color:#fff;font-size:8.5px;padding:0 4px;border-radius:3px;font-weight:700}.cb{background:#f0b400;color:#222;font-size:8.5px;padding:0 4px;border-radius:3px;font-weight:700}tr.rn td{background:#ffeadb}tr.rc td{background:#fff4c7}.era{color:#8a5a00;font-size:8px;white-space:nowrap}td.it{text-align:center;color:#666}.ley{margin:0 0 6px;display:flex;gap:14px;align-items:center}.ley i{display:inline-block;width:12px;height:10px;border:1px solid #bbb;vertical-align:-1px;margin-right:4px}.sacar td{text-decoration:line-through;color:#8a2a2a}h2{font-size:12px;margin:10px 0 4px}
tr{page-break-inside:avoid}.tot td{font-weight:700;background:#fafafa;font-size:11px}
.nota{margin-top:8px;border:1px solid #d8a93c;background:#fff8e9;padding:6px 8px;line-height:1.5}
</style></head><body>
<h1>Compra en Santiago Kohn — instalación eléctrica</h1>
<div class="nota" style="margin:4px 0 6px"><b>Comprado el 17/12/2026</b> (tilde ✓): casi todo; los cables de 2,5 mm², en NoaLed. <b>Falta comprar:</b> ${d.sk.flatMap(g=>g.rows).filter(r=>!(r.b&&(r.bq||r.q)>=r.q)).map(r=>`${r.b?r.q-r.bq:r.q}× ${r.n}`).join(' · ')}.</div>
<div class="sub">Sobre la cotización Nro. 0001-00120305 del 16/12/2026 (validez 7 días), con cambios. Precios unitarios de la cotización y de la web.</div>
<div class="ley"><span><i style="background:#ffeadb"></i><b>NUEVO</b>: no estaba en la cotización (${nN} ítems)</span><span><i style="background:#fff4c7"></i><b>CAMBIA CANTIDAD</b>: estaba, con otra cantidad (${nC} ítems)</span><span>Sin color: igual que la cotización</span></div>
<table><tr><th></th><th>Cant.</th><th>Ítem cotiz.</th><th>Producto</th><th>Código</th><th>Precio u.</th><th>Subtotal</th></tr>
${rows}
<tr class="tot"><td colspan="6">Total Santiago Kohn (sin los 4 ítems a consultar)</td><td class="n">${fmt(tot)}</td></tr>
</table>
<h2>Sacar de la cotización</h2>
<table><tr><th>Ítem cotiz.</th><th>Cant.</th><th>Producto</th></tr>${SACAR.sort((a,b)=>a[0]-b[0]).map(x=>`<tr class="sacar"><td class="it">${x[0]}</td><td class="n">${x[1]}</td><td>${x[2]}</td></tr>`).join('')}</table>
<div class="nota"><b>Cambios sobre la cotización:</b> los 5 cables de 1,5 y 2,5 mm² pasan de 50 a 100 m cada uno; sacar el ítem 23 (Mod. var. univ. 400W): al final no van variadores; sacar la tapa 2M (ítem 22); sacar los ítems 28 a 30 (USB Kalop, su tapa y tapones); sacar los portalámparas (ítem 14). <b>Llaves y tomas, caja por caja según los planos:</b> ${C.ll1pt} llaves 1 interruptor + toma (Cocina A, B y C, las 3 habitaciones y el Baño); 1 llave 2 puntos (Antebaño); 1 llave de combinación (Antebaño); las 2 llaves triples del Living sin toma, en caja de 5x10: 1 interruptor + 2 combinaciones, sin variador; en el pasillo, la entrada lleva una llave de combinación y la caja de la toma, toma + intermedio; Ya no van la llave 1 punto suelta, la llave combinación + toma ni la 4ª toma simple. Las tomas dobles quedan en ${C.tdoble} (se suman 1 alta para la TV colgada del Living y 1 al lado de la TV de la Hab. 3) y las simples en ${C.tsimple} (microondas, campana y heladera). <b>A pedir en el local</b> (no están en la web): 1 módulo intermedio. <b>Lavadero y galería, más adelante:</b> ahora no van sus 3 tomas dobles; las 7 térmicas 2x20A van ahora.</div>
</body></html>`;
fs.writeFileSync(process.argv[2],doc);console.log(tot);
