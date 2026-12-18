// Lista de compra eléctrica: cantidad, producto y nota de cada ítem, por comercio.
// Después de cambiarla: node scripts/compra/generar.js
const C=require('./conteo.js').compra; // cantidades de tomas contadas desde las fichas
const fs=require('fs');const {execSync}=require('child_process');
const path=require('path');const CAT=path.join(__dirname,'catalogo'),PAG=path.join(__dirname,'pagina');
const f=require(CAT+'/found.json');const all=require(CAT+'/all.json');
const g=k=>f[k]&&f[k][0];
const P=require(CAT+'/pat.json').concat(require(CAT+'/pat2.json'));const PAT=n=>P.find(c=>c.name.includes(n));
const tapon=all.find(c=>/Tap[oó]n Ciego Sica Life/i.test(c.name));
const SK=[
 ['Protecciones',[
  ['dif',1,'Disyuntor diferencial 2x40A 30 mA Sica','',g('dif')],
  ['t20',7,'Térmica bipolar 2x20A 4,5 kA Sica','No está en la web: pedirla por código 0LLT02-102020. Van las 7, también las de TUG 4 y el Lavadero',{price:'9.920',img:'https://http2.mlstatic.com/D_Q_NP_2X_772138-MLA120019458266_112026-E.webp'}],
  ['t10',3,'Térmica bipolar 2x10A 4,5 kA Sica','No está en la web: código 0LLT02-102010',{price:'9.920',img:'https://http2.mlstatic.com/D_Q_NP_2X_772138-MLA120019458266_112026-E.webp'}],
 ]],
 ['Tablero',[
  ['born',1,'Bornera aislada unipolar 15 bornes para riel DIN, TBCin verde','No está en la web: código 0BOR03-210150',{price:'16.480'}],
  ['c6m',2,'Cable unipolar 6 mm² marrón (m)','',g('c6m')],
  ['c6c',2,'Cable unipolar 6 mm² celeste (m)','',g('c6c')],
  ['p6',50,'Puntera hueca pre-aislada 6 mm² verde','',g('p6')],
  ['p25',100,'Puntera hueca pre-aislada 2,5 mm² gris','',g('p25')],
  ['cintar',1,'Cinta aisladora Tacsa 15 Plus 10 m roja','Para marcar los cables en las cajas y el tablero',{price:'1.920',href:'https://santiagokohn.com.ar/producto?id=26737&nombre=cinta-aisladora-tacsa-15-plus-10m-roja',img:'https://ddkjx5kezodfx.cloudfront.net/Weyop/Santiago%20Kohn/Store/Productos/Electricidad/1649695929_NzI0Mw%3D%3D.webp'}],
  ['cintaa',1,'Cinta aisladora Tacsa 15 Plus 10 m azul','Para marcar los cables en las cajas y el tablero',{price:'1.920',href:'https://santiagokohn.com.ar/producto?id=26739&nombre=cinta-aisladora-tacsa-15-plus-10m-azul',img:'https://ddkjx5kezodfx.cloudfront.net/Weyop/Santiago%20Kohn/Store/Productos/Electricidad/1649695930_NzI0NQ%3D%3D.webp'}],
  ['cintav',1,'Cinta aisladora Tacsa 15 Plus 10 m verde','Para marcar los cables en las cajas y el tablero',{price:'1.920',href:'https://santiagokohn.com.ar/producto?id=26740&nombre=cinta-aisladora-tacsa-15-plus-10m-verde',img:'https://ddkjx5kezodfx.cloudfront.net/Weyop/Santiago%20Kohn/Store/Productos/Electricidad/1649695930_NzI0Ng%3D%3D.webp'}],
 ]],
 ['Cables',[
  ['c15v',100,'Cable unipolar 1,5 mm² verde/amarillo (m)','Eran 50 m: se suman 50. El electricista lo pidió así; la norma pide 2,5 mm² para tierra',g('c15v')],
  ['c15r',100,'Cable unipolar 1,5 mm² rojo (m)','Eran 50 m: se suman 50',g('c15r')],
  ['c15c',100,'Cable unipolar 1,5 mm² celeste (m)','Eran 50 m: se suman 50',g('c15c')],
  ['c25m',100,'Cable unipolar 2,5 mm² marrón (m)','Eran 50 m: se suman 50',g('c25m')],
  ['c25c',100,'Cable unipolar 2,5 mm² celeste (m)','Eran 50 m: se suman 50',g('c25c')],
 ]],
 ['Puesta a tierra',[
  ['jab',1,'Jabalina barra lisa 5/8" (JL-16) 1,5 m, acero cobreado','Revisar que tenga la marca IRAM 2309 grabada. En Mercado Libre hay un kit chino a $25.837 con tomacable y caja',PAT('Barra Lisa 5/8&amp;quot; JL-16 1,5m')],
  ['tomac',1,'Tomacable de bronce T2 para jabalina 1/2"-5/8"','El de bronce no se corroe bajo tierra',PAT('Tomacable T2 Para Jabalina 1/2')],
  ['cajai',1,'Caja de inspección 15x15 cm ABS gris','',PAT('Caja de Inspección para Toma a Tierra 15x15cm ABS')],
  ['c10',5,'Cable unipolar 10 mm² verde/amarillo (m)','De la jabalina a la bornera de tierra del tablero. Medir el recorrido',PAT('1x10mm² verde/amarillo')],
 ]],
 ['Llaves y tomas Sica Life',[
  ['tdoble',C.tdoble,'Toma doble 10A completo','Eran 18: 2 de la mesada de la Cocina pasan a la llave + toma, se saca 1 de la pared sur de la Cocina, se suman 2 donde iban los USB, 1 en el Antebaño (secador), 1 alta para la TV colgada del Living y 1 al lado de la TV de la Hab. 3, la de la heladera pasa a simple y las 3 del Lavadero se compran con la galería',g('tdoble')],
  ['t20a',3,'Toma 20A completo','Para los aires',g('t20a')],
  ['tsimple',C.tsimple,'Toma simple 10A completo','Microondas, campana y heladera',g('tsimple')],
  ['ll1pt',C.ll1pt,'Llave 1 interruptor + toma 10A completa','Cocina A, B y C, Hab. 1, Hab. 2, Hab. 3 y Baño: llave y toma en la misma caja',all.find(c=>/^Llave 1 Interruptor y Tomacorriente 10A Sica Life/i.test(c.name))],
  ['l2p',1,'Llave 2 puntos completa','Antebaño (luz central · espejo)',g('l2p')],
  ['lcomb',2,'Llave 1 combinación completa','Antebaño (luz del pasillo desde el recodo) y entrada del pasillo (luz del pasillo)',g('lcomb')],
  ['m1p',2,'Módulo interruptor 1 punto Sica Life','Llaves triples del Living (3 módulos en una tapa de 5x10): luces de la galería en la sur, tapia y frente en la norte',g('m1p')],
  ['mcomb',4,'Módulo combinación Sica Life','Dos en cada llave triple del Living: luz del Comedor + luz del medio, y luz del Living',g('mcomb')],
  ['mint',1,'Módulo intermedio (llave de cruce) Sica Life','No está en la web: pedirlo en el local. Pasillo: caja de la toma (luz del pasillo)',{price:'0'}],
  ['mtoma',(C['modulo-triple']||0)+(C['modulo-intermedia']||0),'Módulo tomacorriente binorma 10A','Para la caja de la toma del pasillo (toma + intermedio)',PAT('Módulo Tomacorriente binorma 10A Sica Life')||all.find(c=>/Módulo Tomacorriente binorma 10A Sica Life/i.test(c.name))],
  ['bast',3,'Bastidor 3 módulos','Pasillo: caja de la toma (toma + intermedio). Living: las dos llaves triples',g('bast')],
  ['tapa3',3,'Tapa 3 módulos blanca','Caja de la toma del pasillo y las dos triples del Living',g('tapa3')],
  ['tapon',1,'Tapón ciego','Tapa el hueco libre de la caja de la toma del pasillo',tapon],
  ]],
];
const ML=[
 ['peine',2,'Peine bipolar Brinna 12 polos (2x6), 22 cm','Uno por diferencial. Se cortan a medida. Confirmar con el electricista que calce en las Sica',{price:'14.520',href:'https://www.mercadolibre.com.ar/puente-peine-bipolar-brinna-p-termica-12-polos-22cm-2x6/p/MLA50066080',img:'https://http2.mlstatic.com/D_Q_NP_2X_623366-MLA99583174840_122025-E.webp'}],
];
ML.push(['tapapeine',1,'Tapa de extremo para peine bipolar Brinna, pack x10','Tapan los extremos cortados de los peines',{price:'4.313',href:'https://www.mercadolibre.com.ar/tapa-extremo-para-puente-peine-bipolar-2p-brinna-pack-x10/up/MLAU3193991802',img:'https://http2.mlstatic.com/D_Q_NP_2X_788832-MLA90003934665_082025-E.webp'}]);
ML.push(['conpeine',4,'Conector de ingreso superior para peine Brinna 63 A, blanco 16 mm','2 por peine (fase y neutro): por ahí entra la alimentación desde el diferencial',{price:'3.850',href:'https://www.mercadolibre.com.ar/conector-para-peine-brinna-ingreso-superior-63amp-blanco-16mm/p/MLA50307023',img:'https://http2.mlstatic.com/D_Q_NP_2X_896293-MLA99462364118_112025-E.webp'}]);
ML.push(['protpeine',1,'Protector de polos Brinna para peine (amarillo)','Tapa los dientes del peine que quedan sin térmica',{price:'5.917',href:'https://www.mercadolibre.com.ar/protector-de-polos-brinna-p-peines-de-conexion-electrico/up/MLAU3183843677',img:'https://http2.mlstatic.com/D_Q_NP_2X_857902-MLA104534284075_012026-E.webp'}]);
// Lo que ya se compró, según las boletas (Santiago Kohn 16 y 17/12/2026, NoaLed 17/12/2026).
// [dónde, cuántos]: si falta la clave, todavía no se compró.
const SK17='Santiago Kohn, 17/12',NOA='NoaLed, 17/12';
const COMPRADO={};
for(const k of ['dif','t20','t10','born','c6m','c6c','p6','p25','cintar','cintaa','cintav','c15v','c15r','c15c','jab','tomac','cajai','c10','tdoble','t20a','tsimple','ll1pt','l2p','lcomb','m1p','mcomb'])COMPRADO[k]=[SK17];
COMPRADO.c25m=[NOA];COMPRADO.c25c=[NOA];
COMPRADO.bast=[SK17,2];COMPRADO.tapa3=[SK17,2]; // las dos de las triples del Living; falta la de la caja de la toma del pasillo
const num=s=>+String(s).replace(/\./g,'').replace(',','.');
const imgs={};
// Baja la foto de cada producto una sola vez (si ya está en pagina/img, no la vuelve a bajar)
function dl(k,u){if(!u)return null;const fn='img/'+k+'.webp',dst=path.join(PAG,fn);const ok=()=>fs.existsSync(dst)&&fs.statSync(dst).size>=500;if(ok())return fn;try{execSync('curl -s -L -A "Mozilla/5.0" -o "'+dst+'" "'+u+'"');return ok()?fn:null;}catch(e){return null}}
const row=([k,q,n,note,p])=>{const pu=num(p.price);const c=COMPRADO[k];return {k,q,n,note,pu,sub:q*pu,href:p.href||'',img:dl(k,p.img),...(c?{b:c[0],bq:c[1]||q}:{})};};
const data={sk:SK.map(([t,rs])=>({t,rows:rs.map(row)})),ml:ML.map(row)};
fs.writeFileSync(path.join(PAG,'data.json'),JSON.stringify(data));
const tot=data.sk.flatMap(s=>s.rows).reduce((a,r)=>a+r.sub,0),tml=data.ml.reduce((a,r)=>a+r.sub,0);
console.log('SK',tot,'ML',tml,'total',tot+tml);
console.log(data.sk.flatMap(s=>s.rows).concat(data.ml).filter(r=>!r.img).map(r=>r.k).join(','));
