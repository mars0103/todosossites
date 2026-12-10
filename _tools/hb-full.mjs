import { chromium } from 'playwright';
const [,, w='1440', h='900', tag='f'] = process.argv;
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:+w, height:+h } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5180/hamburgueria/', { waitUntil:'networkidle' });
await p.waitForTimeout(3000);
await p.evaluate(()=>window.__chama.buildPronto(window.__chama.D.PRONTOS[2]));
await p.waitForTimeout(4200);
await p.screenshot({ path:`out/hb-${tag}-00.png` });
const total = await p.evaluate(()=>document.documentElement.scrollHeight);
let n=1;
for (let y=+h*0.85; y<total; y+=Math.round(+h*0.85)) { await p.evaluate(v=>window.scrollTo(0,v),y); await p.waitForTimeout(1300); await p.screenshot({path:`out/hb-${tag}-${String(n++).padStart(2,'0')}.png`}); }
console.log('altura',total,'hscroll',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),'erros',JSON.stringify(errs));
await b.close();
