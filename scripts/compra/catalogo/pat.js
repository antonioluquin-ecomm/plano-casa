const {execSync}=require('child_process');
function cards(q,p=1){const h=execSync('curl -s -A "Mozilla/5.0" "https://santiagokohn.com.ar/catalogo?search='+encodeURIComponent(q)+'&page='+p+'"',{maxBuffer:5e7}).toString();const parts=h.split('class="card-body"');return parts.slice(1).map((c,i)=>({name:(c.match(/class="main-card-title">([^<]+)</)||[])[1],href:((c.match(/href="(https:\/\/santiagokohn\.com\.ar\/producto[^"]+)"/)||[])[1]||'').replace(/&amp;/g,'&'),img:[...parts[i].matchAll(/<img class="card-img-top img-producto" src="([^"]+)"/g)].pop()?.[1],price:(c.match(/promotion-price">\$([\d.,]+)/)||[])[1],stock:(c.match(/name="stock" value="([\d.]+)"/)||[])[1]})).filter(c=>c.name);}
const all=[];for(const q of ['VC-40 verde','verde amarillo 4mm','verde amarillo 6mm','verde amarillo 10mm','1x10mm²','1x4mm²'])all.push(...cards(q));
const seen=new Set();const out=all.filter(c=>!seen.has(c.name)&&seen.add(c.name)).filter(c=>/jabalina|barra lisa|tomacable|inspecci|verde\/amarillo|ojal|desnudo|toma a tierra|jl-/i.test(c.name));
require('fs').writeFileSync('pat2.json',JSON.stringify(out));
console.log(out.map(c=>c.name+' | '+c.price+' | stock '+c.stock).join('\n'));
