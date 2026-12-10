import { chromium } from 'playwright'; import fs from 'fs'; fs.mkdirSync('out',{recursive:true});
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
await p.goto('http://localhost:5174/byd/?nosplash=1'); await p.waitForFunction('window.__byd&&window.__byd.ready');
const M={seal5:['cosmos','time','snow','ink'],seagull:['obsidian','sprout','glacier','apricity'],seal06gt:['oliva','preto','cinza','rosa']};
for (const [id,cols] of Object.entries(M)) { await p.evaluate(id=>window.__byd.select(id),id); await p.waitForTimeout(2200);
  for (const c of cols) { await p.evaluate(c=>window.__byd.setState({color:c}),c); await p.waitForTimeout(500); await p.screenshot({path:`out/byd-col-${id}-${c}.png`,clip:{x:0,y:64,width:985,height:790}}); } }
// vistas e cenários no seal5
await p.evaluate(()=>{window.__byd.setState({color:'snow'}); window.__byd.studio.view('side')}); await p.waitForTimeout(1500); await p.screenshot({path:'out/byd-view-side.png'});
await p.evaluate(()=>window.__byd.studio.view('rear')); await p.waitForTimeout(1500); await p.screenshot({path:'out/byd-view-rear.png',clip:{x:0,y:64,width:985,height:790}});
await p.click('#scenes button:nth-child(3)'); await p.evaluate(()=>window.__byd.studio.view('three')); await p.waitForTimeout(1500); await p.screenshot({path:'out/byd-scene-dia.png',clip:{x:0,y:64,width:985,height:790}});
await p.click('#scenes button:nth-child(2)'); await p.waitForTimeout(800); await p.screenshot({path:'out/byd-scene-cinza.png',clip:{x:0,y:64,width:985,height:790}});
console.log(errs.join('\n')||'sem erros'); await b.close();
