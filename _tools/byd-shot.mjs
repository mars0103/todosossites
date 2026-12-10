import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=W===1920?1080:900; const out=process.argv[3]||'out/byd';
import fs from 'fs'; fs.mkdirSync('out',{recursive:true});
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text())}); p.on('requestfailed',r=>errs.push('REQFAIL '+r.url()));
await p.goto('http://localhost:5174/byd/?nosplash=1'); await p.waitForFunction('window.__byd&&window.__byd.ready',null,{timeout:60000}); await p.waitForTimeout(1800);
await p.screenshot({path:`${out}-hero.png`});
for (const id of ['seal5','seagull','seal06gt']) {
  await p.evaluate(id=>window.__byd.select(id),id); await p.waitForTimeout(2500);
  await p.screenshot({path:`${out}-${id}-ver.png`});
  for (let i=0;i<4;i++){ await p.click('#btn-next'); await p.waitForTimeout(900); await p.screenshot({path:`${out}-${id}-s${i+2}.png`}); }
}
console.log(errs.join('\n')||'sem erros'); await b.close();
