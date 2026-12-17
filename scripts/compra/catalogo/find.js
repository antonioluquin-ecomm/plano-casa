const {execSync}=require('child_process');const fs=require('fs');
const W=[
['dif','Disyuntor Diferencial 2x40A Sica',/2x40A 30mA Sica/i],
['t20','Sica 2x20',/2x20/i],
['t10','Sica 2x10',/2x10/i],
['born','bornera TBCIN verde',/bornera.*verde|verde.*borner/i],
['c6m','Cable unipolar 1x6mm marrón',/1x6mm² marr/i],
['c6c','Cable unipolar 1x6mm celeste',/1x6mm² celeste/i],
['p6','Puntera hueca 6mm',/Puntera hueca pre-aislada 6mm/i],
['p25','Puntera hueca 2,5mm',/Puntera hueca pre-aislada 2,5mm/i],
['c15v','Cable unipolar 1x1,5mm verde/amarillo',/1x1,5mm² verde/i],
['c15r','Cable unipolar 1x1,5mm rojo',/1x1,5mm² rojo/i],
['c15c','Cable unipolar 1x1,5mm celeste',/1x1,5mm² celeste/i],
['c25c','Cable unipolar 1x2,5mm celeste',/1x2,5mm² celeste/i],
['c25m','Cable unipolar 1x2,5mm marrón',/1x2,5mm² marr/i],
['porta','Portalámpara Baquelita E27 Negro',/Baquelita E27 Negro/i],
['tdoble','Tomacorriente Doble 10A Sica Life',/Tomacorriente Doble 10A Sica Life completo/i],
['t20a','Tomacorriente 20A Sica Life',/^Tomacorriente 20A Sica Life completo/i],
['bast','Bastidor 3 Módulos Sica Life',/Bastidor 3 Módulos Sica Life/i],
['tapa3','Tapa 3 módulos Sica Life blanca',/Tapa para 3 módulos Sica Life blanca/i],
['m1p','Módulo Interruptor Sica Life',/Módulo Interruptor Sica Life Blanco/i],
['mcomb','Módulo Combinación Sica Life',/Módulo Combinación Sica Life Blanco/i],
['ll1p','Llave 1 Interruptor Sica Life',/^Llave 1 Interruptor Sica Life completa/i],
['tsimple','Tomacorriente 10A Sica Life',/^Tomacorriente 10A Sica Life completo/i],
['lcomb','Llave 1 Combinación Sica Life',/^Llave 1 Combinación Sica Life completa/i],
['lcomb1p','Llave Combinación y 1 Interruptor Sica Life',/^Llave Combinación y 1 Interruptor Sica Life/i],
['l2p','Llave 2 Interruptores Sica Life',/^Llave 2 Interruptores Sica Life completa/i],
['usb','Toma USB Sica Life',/Toma USB Sica Life/i],
];
const out={};
for(const [k,q,re] of W){
  const h=execSync('curl -s -A "Mozilla/5.0" "https://santiagokohn.com.ar/catalogo?search='+encodeURIComponent(q)+'"',{maxBuffer:5e7}).toString();
  const cards=h.split('class="card-body"').slice(1).map((c,i,arr)=>{const prev=h.split('class="card-body"')[i];
    const name=(c.match(/class="main-card-title">([^<]+)</)||[])[1];
    const href=(c.match(/href="(https:\/\/santiagokohn\.com\.ar\/producto[^"]+)"/)||[])[1];
    const img=[...prev.matchAll(/<img class="card-img-top img-producto" src="([^"]+)"/g)].pop()?.[1];
    const price=(c.match(/promotion-price">\$([\d.,]+)/)||[])[1];
    const stock=(c.match(/name="stock" value="([\d.]+)"/)||[])[1];
    return {name,href:href&&href.replace(/&amp;/g,'&'),img,price,stock};}).filter(c=>c.name);
  const m=cards.filter(c=>re.test(c.name));
  out[k]=m.slice(0,4);
  console.log(k, m.length? m.slice(0,4).map(c=>c.name+' | '+c.price+' | stock '+c.stock).join(' || '):'NO MATCH: '+cards.slice(0,6).map(c=>c.name).join(' ; '));
}
fs.writeFileSync('found.json',JSON.stringify(out,null,1));
