const {execSync}=require('child_process');const fs=require('fs');
function cards(q,p){const h=execSync('curl -s -A "Mozilla/5.0" "https://santiagokohn.com.ar/catalogo?search='+encodeURIComponent(q)+'&page='+p+'"',{maxBuffer:5e7}).toString();
 const parts=h.split('class="card-body"');return parts.slice(1).map((c,i)=>({name:(c.match(/class="main-card-title">([^<]+)</)||[])[1],href:((c.match(/href="(https:\/\/santiagokohn\.com\.ar\/producto[^"]+)"/)||[])[1]||'').replace(/&amp;/g,'&'),img:[...parts[i].matchAll(/<img class="card-img-top img-producto" src="([^"]+)"/g)].pop()?.[1],price:(c.match(/promotion-price">\$([\d.,]+)/)||[])[1],stock:(c.match(/name="stock" value="([\d.]+)"/)||[])[1]})).filter(c=>c.name);}
const all=[];for(const [q,n] of [['Sica Life',10],['Llave Termica Sica',4],['bornera',3],['termica bipolar',6]])for(let p=1;p<=n;p++)all.push(...cards(q,p));
const f=JSON.parse(fs.readFileSync('found.json'));
const pick=(k,re)=>{const m=all.filter(c=>re.test(c.name));f[k]=m.slice(0,1);console.log(k,m.map(c=>c.name+' | '+c.price+' | '+c.stock).slice(0,5).join(' || ')||'NONE');};
pick('tsimple',/^Tomacorriente 10A Sica Life completo/);pick('usb',/USB.*Sica Life|Sica Life.*USB/i);
console.log('TERMICAS:',[...new Set(all.filter(c=>/2x(10|20)/.test(c.name)).map(c=>c.name+' | '+c.price))].join(' || '));
console.log('BORNERAS:',[...new Set(all.filter(c=>/bornera/i.test(c.name)).map(c=>c.name+' | '+c.price))].join(' || '));
fs.writeFileSync('found.json',JSON.stringify(f,null,1));fs.writeFileSync('all.json',JSON.stringify(all));
