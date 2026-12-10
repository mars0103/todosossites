import { chromium } from 'playwright';
const [,, w='1440', h='900', tag='d', pw='0.3'] = process.argv;
const b = await chromium.launch({ channel:'chrome' });
const ctx = await b.newContext({ viewport:{ width:+w, height:+h }, deviceScaleFactor:1, hasTouch:+w<700, isMobile:+w<700 });
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5174/cocacola/',{waitUntil:'networkidle'});
const sh = n => p.screenshot({path:`out/coca-${tag}-${n}.png`});
await p.waitForTimeout(600); await sh('0-splash');
await p.waitForTimeout(3600); await sh('1-fechada');
await p.click('#door'); await p.waitForTimeout(600); await sh('2-abrindo'); await p.waitForTimeout(1600); await sh('3-aberta');
const sb = p.locator('.sb').nth(5); await sb.click({force:true}); await p.waitForTimeout(450); await sh('4-voando'); await p.waitForTimeout(1400); await sh('5-balcao');
const r = await p.locator('#bottle').boundingBox();
// sacudir
await p.mouse.move(r.x+r.width/2, r.y+r.height*.6); await p.mouse.down();
for (let i=0;i<14;i++){ await p.mouse.move(r.x+r.width/2+(i%2?40:-40), r.y+r.height*.6, {steps:2}); }
await p.mouse.up(); await p.waitForTimeout(300); await sh('6-sacudida');
console.log('pressao', await p.evaluate(()=>document.querySelector('#gauge-t').textContent));
// carga e lancamento
await p.mouse.move(r.x+r.width/2, r.y+r.height*.06); await p.mouse.down();
await p.mouse.move(r.x+r.width+300, r.y-120, {steps:5});
await p.waitForTimeout(+pw*1000*1.25/ (1) ); await sh('7-carga');
await p.mouse.up(); await p.waitForTimeout(350); await sh('8-voo'); await p.waitForTimeout(1500); await sh('9-resultado');
await p.waitForTimeout(3200); await sh('10-proxima');
console.log('estado', await p.evaluate(()=>document.querySelector('#scene').dataset.state), 'lista', await p.evaluate(()=>[...document.querySelectorAll('#lista li')].map(l=>l.textContent).join(' | ')));
console.log('erros', JSON.stringify(errs));
await b.close();
