const fs=require('fs');
const C=require('./conteo.js').compra; // cantidades de tomas contadas desde las fichas
// [cant, material, detalle, estado, antes]  estado: '' igual, 'n' nuevo, 'c' cambia
const G=[
['Protecciones (todas bipolares, curva C)',[
 ['1','Interruptor diferencial bipolar 40 A / 30 mA','',''],
 ['6','Interruptor termomagnético bipolar 20 A, curva C','','c','7'],
 ['3','Interruptor termomagnético bipolar 10 A, curva C','',''],
]],
['Accesorios del tablero',[
 ['1','Bornera repartidora de tierra para riel DIN','para 11 cables',''],
 ['2 m','Cable unipolar 6 mm² marrón','',''],
 ['2 m','Cable unipolar 6 mm² celeste','',''],
 ['50','Puntera hueca pre-aislada 6 mm²','',''],
 ['100','Puntera hueca pre-aislada 2,5 mm²','',''],
 ['3','Cinta aisladora 10 m','1 roja, 1 azul y 1 verde','n'],
]],
['Cables (normalizados IRAM NM 247-3)',[
 ['100 m','Cable unipolar 1,5 mm² verde/amarillo','','c','50 m'],
 ['100 m','Cable unipolar 1,5 mm² rojo','','c','50 m'],
 ['100 m','Cable unipolar 1,5 mm² celeste','','c','50 m'],
 ['100 m','Cable unipolar 2,5 mm² marrón','','c','50 m'],
 ['100 m','Cable unipolar 2,5 mm² celeste','','c','50 m'],
]],
['Puesta a tierra',[
 ['1','Jabalina barra lisa 5/8" (JL-16) 1,5 m, acero cobreado','con sello IRAM 2309','n'],
 ['1','Tomacable de bronce para jabalina 5/8"','','n'],
 ['1','Caja de inspección 15x15 cm para toma a tierra','','n'],
 ['5 m','Cable unipolar 10 mm² verde/amarillo','','n'],
]],
['Llaves y tomas (todo de la misma línea, color blanco)',[
 [String(C.tdoble),'Toma doble 10 A','','c','18'],
 ['3','Toma 20 A','',''],
 [String(C.tsimple),'Toma simple 10 A','','c','1'],
 [String(C.ll1pt),'Llave armada: 1 punto + toma 10 A','en la misma caja','n'],
 ['2','Llave armada en caja de 5x10: 1 punto + 2 combinaciones + variador de ventilador','3 botones de medio módulo y la perilla en una sola tapa, sin toma','c','2 de 1 punto + 2 combinaciones'],
 ['2','Llave armada: 2 puntos','','c','1'],
 ['2','Llave armada: 1 combinación','','c','1'],
 ['1','Armado: toma 10 A + 1 intermedio (cruce)','','n'],
 [String(C.ip44),'Toma exterior IP44 con tapa','para el baño','n'],
]],
];
const SALE=[['1','Peine de conexión bipolar','se compra aparte'],['7','Portalámpara de obra E27',''],['2','Llave armada: 1 punto',''],['2','Llave armada: 1 punto + variador de ventilador',''],['2','Módulo cargador USB (USB-A + USB-C)',''],['1','Llave armada: 1 combinación + 1 punto','']];
const SIMPLE=process.argv[3]==='simple';let nN=0,nC=0,rows='';
for(const [t,it] of G){rows+=`<tr class="g"><td colspan="4">${t}</td></tr>`;
 for(let [q,m,d,e,a] of it){if(SIMPLE){e='';if(/antes/.test(d))d='';}if(e==='n')nN++;if(e==='c')nC++;
  rows+=`<tr class="${e==='n'?'rn':e==='c'?'rc':''}"><td class="n"><b>${q}</b>${e==='c'?`<div class="era">antes ${a}</div>`:''}</td><td>${m}${d?` <small>(${d})</small>`:''}${e==='n'?' <span class="nv">NUEVO</span>':e==='c'?' <span class="cb">CAMBIA</span>':''}</td><td></td><td class="p"></td></tr>`;}}
const doc=`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Pedido de presupuesto — electricidad (actualizado)</title><style>
@page{size:A4;margin:10mm}body{font-family:'Segoe UI',Arial,sans-serif;font-size:10.5px;color:#222;margin:0}
h1{font-size:17px;margin:0}.sub{color:#555;margin:3px 0 8px;line-height:1.5}table{border-collapse:collapse;width:100%}
th,td{border:1px solid #bbb;padding:1.5px 6px;vertical-align:top;text-align:left}th{background:#eee}
td.n{text-align:right;white-space:nowrap;width:62px}td.p{width:90px}tr.g td{background:#f2efe6;font-weight:700}
small{color:#555}tr{page-break-inside:avoid}.nota{margin-top:10px;border:1px solid #bbb;padding:7px 9px;line-height:1.55}
.nv{background:#e8590c;color:#fff;font-size:9px;padding:0 4px;border-radius:3px;font-weight:700}.cb{background:#f0b400;color:#222;font-size:9px;padding:0 4px;border-radius:3px;font-weight:700}
tr.rn td{background:#ffeadb}tr.rc td{background:#fff4c7}.era{color:#8a5a00;font-size:9px;font-weight:400}
.ley{margin:0 0 8px;display:flex;gap:16px}.ley i{display:inline-block;width:12px;height:10px;border:1px solid #bbb;vertical-align:-1px;margin-right:4px}
h2{font-size:13px;margin:12px 0 4px}.sale td{text-decoration:line-through;color:#8a2a2a}
</style></head><body>
<h1>Pedido de presupuesto — instalación eléctrica de vivienda ${SIMPLE?'':'<span style="font-size:12px;color:#a8430a">(actualizado)</span>'}</h1>
<div class="sub">${SIMPLE?'':'Reemplaza al pedido anterior. '}Por favor, cotizar cada ítem con marca y precio unitario. Materiales normalizados.</div>
${SIMPLE?'':`<div class="ley"><span><i style="background:#ffeadb"></i><b>NUEVO</b>: no estaba en el pedido anterior (${nN})</span><span><i style="background:#fff4c7"></i><b>CAMBIA</b>: cambió la cantidad o el armado (${nC})</span><span>Sin color: igual que antes</span></div>`}
<table>
<tr><th>Cant.</th><th>Material</th><th>Marca / modelo</th><th>Precio</th></tr>
${rows}
<tr><td colspan="3" style="text-align:right"><b>Total</b></td><td class="p"></td></tr>
</table>
${SIMPLE?'':`<h2>Ya no van (estaban en el pedido anterior)</h2>
<table>${SALE.map(([q,m,d])=>`<tr class="sale"><td class="n">${q}</td><td>${m}${d?` <small>(${d})</small>`:''}</td></tr>`).join('')}</table>`}
<div class="nota">Si tienen la línea de llaves en dos opciones de precio, cotizar las dos.</div>
</body></html>`;
fs.writeFileSync(process.argv[2],doc);console.log(nN,nC);
