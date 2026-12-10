// uso: node cap.mjs <site> <largura> <altura> <max> -> out/fig/<site>-<d|m>-NN.jpg (1 viewport por captura, sem sobreposicao)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [,, site, w, h, max='14'] = process.argv;
fs.mkdirSync('out/fig',{recursive:true});
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{width:+w,height:+h} });
const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto(`http://127.0.0.1:5174/${site}/`,{waitUntil:'networkidle'});
await p.waitForTimeout(6000);
const total = await p.evaluate(()=>document.documentElement.scrollHeight);
const n = Math.min(+max, Math.ceil(total/+h));
const tag = +w>800?'d':'m';
for (let i=0;i<n;i++){
  const y = n===1?0:Math.round(i*(total-+h)/(n-1));
  await p.evaluate(v=>window.scrollTo(0,v),y);
  await p.waitForTimeout(1800);
  await p.screenshot({path:`out/fig/${site}-${tag}-${String(i).padStart(2,'0')}.jpg`,type:'jpeg',quality:86});
}
console.log(site,tag,'altura',total,'capturas',n,'erros',errs.length);
await b.close();
