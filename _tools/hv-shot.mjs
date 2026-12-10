import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/havaianas/'); await p.waitForFunction(()=>window.__hv&&window.__hv.S.pins.length>0); await p.waitForTimeout(3500);
await p.evaluate(()=>window.scrollTo(0,document.getElementById('studio').offsetTop+100)); await p.waitForTimeout(1200);
for (const t of ['metálicos','pins','charms']) { await p.click('#trayTabs button:text-is("'+t+'")'); await p.waitForTimeout(500); }
await p.click('#trayTabs button:text-is("metálicos")');
await p.evaluate(()=>{const h=window.__hv; h.S.pins.filter(x=>x.cat==='metal').slice(0,3).forEach(x=>h.coloca(x,null));});
await p.evaluate(()=>{const h=window.__hv; h.S.pins.filter(x=>x.novo&&x.cat!=='metal').slice(0,5).forEach(x=>h.coloca(x,null));});
await p.waitForTimeout(1500);
await p.evaluate(()=>window.scrollTo(0,document.getElementById('studio').offsetTop+150)); await p.waitForTimeout(800); await p.screenshot({ path: 'out/hv-new.png' }); console.log(errs, await p.evaluate(()=>window.__hv.S.pins.length));
await b.close();
