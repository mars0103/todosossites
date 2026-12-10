import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage();
await p.goto('http://localhost:5174/havaianas/'); await p.waitForFunction(()=>window.__hv&&window.__hv.S.pins.length>0);
console.log(await p.evaluate(()=>[...document.querySelectorAll('#trayGrid .slot')].map((s,i)=>i+':'+s.dataset.id).join(' ')), await p.evaluate(()=>JSON.stringify(window.__hv.S.pins.filter(x=>x.cat==='pins'&&!x.novo).map(x=>[x.id,x.nome,x.cor,x.w,x.ht,x.img]))));
await b.close();
