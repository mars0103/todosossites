import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready'); await p.waitForTimeout(800);
for (const t of [107,108.2,110]) { await p.evaluate(v=>window.__bl.gotoT(v),t); await p.waitForTimeout(1400); await p.screenshot({path:`out/bl4c-t${t}.png`}); }
await p.evaluate(()=>window.__bl.gotoT(121)); await p.waitForTimeout(1500);
for (const [i,y] of [[0,0],[1,Math.PI/2],[2,Math.PI],[3,-Math.PI/2]]) { await p.evaluate(v=>{window.__bl.S.userYaw.m=v;window.__bl.stage.invalidate()},y); await p.waitForTimeout(500); await p.screenshot({path:`out/bl4c-r${i}.png`,clip:{x:420,y:0,width:600,height:300}}); }
console.log(errs.join('\n')||'sem erros'); await b.close();
