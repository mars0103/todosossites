import { chromium } from 'playwright';
const out='D:/sites/guarana jesus/prints';
const SEC=[['01-abertura',0],['02-arco-abrindo',10],['03-azulejos-virando-rosa',19.6],['04-capitulo-1927',31],['05-sabor-cravo',41.5],['06-sabor-canela',48.5],['07-sabor-guarana',56],['08-splash-rosa',63],['09-bem-gelado',67],['10-macro-rotulo',72],['11-servindo',88.5],['12-copo-cheio',94.5],['13-lencois',101.5],['14-bumba-meu-boi',109],['15-reggae',116],['16-linha-do-tempo',126],['17-rumo-aos-100',133.5],['18-final',150]];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const errs=[];
for (const [W,H] of [[1440,900],[1920,1080]]) {
  const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
  p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
  await p.goto('http://localhost:5174/guarana%20jesus/'); await p.waitForFunction('window.__painted!=null&&performance.now()-window.__painted>1300'); await p.screenshot({path:`${out}/${W}-00-splash.png`});
  await p.waitForFunction('window.__gj&&window.__gj.ready',null,{timeout:60000}); await p.waitForTimeout(2200);
  for (const [n,t] of SEC) { await p.evaluate(v=>window.__gj.gotoT(v), t); await p.waitForTimeout(1500); await p.screenshot({path:`${out}/${W}-${n}.png`}); }
  await p.close();
}
console.log(errs.join('\n')||'no errors'); await b.close();
