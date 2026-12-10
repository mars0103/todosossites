// uso: node shot.mjs <pasta-do-site> <largura> <prefixo-saida> [altura=900] [modo=scroll|top]
// Requer servidor em http://localhost:5173 servindo D:\sites (ver ..\serve.bat)
// scroll: percorre a pagina toda tirando 1 screenshot por ~viewport. Imprime erros de console/pagina.
import { chromium } from 'playwright';
const [,, dir, w='1440', out='shot', h='900'] = process.argv;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:+w, height:+h } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(`http://127.0.0.1:5174/${dir}/`, { waitUntil:'networkidle' });
await p.waitForTimeout(4500);
const total = await p.evaluate(()=>document.documentElement.scrollHeight);
let n=0;
for (let y=0; y<total; y+= Math.round(+h*0.8)) {
  await p.evaluate(v=>window.scrollTo(0,v), y);
  await p.waitForTimeout(1200);
  await p.screenshot({ path:`${out}-${String(n++).padStart(2,'0')}.png` });
}
const hs = await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
console.log('altura', total, 'shots', n, 'scrollHorizontalIndesejado', hs, 'erros', JSON.stringify(errs));
await b.close();
