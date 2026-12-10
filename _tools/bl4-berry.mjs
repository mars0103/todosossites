import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=W===1920?1080:900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready'); await p.waitForTimeout(800);
let worst=99, push=0, n=0, at=null;
for (let t=44; t<=76; t+=0.25){ await p.evaluate(v=>window.__bl.gotoT(v),t); await p.waitForTimeout(120);
  const r=await p.evaluate(()=>({m:window.__bl.S.wbmin,p:window.__bl.S.wbpush,b:window.__bl.S.berry,bu:window.__bl.S.burst}));
  if (r.b>0.01 && r.bu<0.999){ n++; if(r.m<worst){worst=r.m;at=t} push+=r.p; } }
console.log(`${W}: amostras=${n} folga_minima_antes_da_correcao=${worst.toFixed(3)} (t=${at}) correcoes_totais=${push}`, errs.join('|')||'sem erros'); await b.close();
