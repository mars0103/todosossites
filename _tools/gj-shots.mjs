import { chromium } from 'playwright';
const [pts,W='1440',H='900',out,fmt='png']=process.argv.slice(2);
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:+W,height:+H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text()+' '+(m.location().url||''))}); p.on('requestfailed',r=>errs.push('RF '+r.url())); p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url())});
await p.goto('http://localhost:5174/guarana%20jesus/?nosplash=1'); await p.waitForFunction('window.__gj&&window.__gj.ready',null,{timeout:60000}).catch(()=>console.log('TIMEOUT')); await p.waitForTimeout(1500);
for (const pt of pts.split(',').map(Number)) {
  await p.evaluate(v=>window.__gj.gotoT(v), pt); await p.waitForTimeout(1300);
  await p.screenshot({path:`${out}/t${String(Math.round(pt)).padStart(3,'0')}.png`});
}
console.log([...new Set(errs)].join('\n')||'no errors'); await b.close();
