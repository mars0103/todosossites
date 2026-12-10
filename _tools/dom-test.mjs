import { chromium } from 'playwright';
const [,, w='1440', h='900', tag='d'] = process.argv;
const b = await chromium.launch({ channel:'chrome' });
const ctx = await b.newContext({ viewport:{ width:+w, height:+h }, deviceScaleFactor:1, hasTouch:+w<700, isMobile:+w<700 });
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5174/dominos/',{waitUntil:'networkidle'});
await p.waitForTimeout(800);
const sh = n => p.screenshot({path:`out/dom-${tag}-${n}.png`});
await p.mouse.move(+w*.5,+h*.5); await p.waitForTimeout(600); await sh('1-fechada');
await p.click('#lid'); await p.waitForTimeout(500); await sh('2-abrindo'); await p.waitForTimeout(1500); await sh('3-aberta');
const pz = await p.locator('#pizza').boundingBox(); const cx=pz.x+pz.width/2, cy=pz.y+pz.height/2;
async function pick(id){ await p.click('.tub[data-id='+id+']',{force:true}); await p.waitForTimeout(300); }
await pick('mussarela'); await p.mouse.move(cx-60,cy-40); await p.waitForTimeout(300); await sh('4-segurando');
for (const [dx,dy] of [[-70,-50],[60,-40],[-20,60],[70,50],[0,-10]]) { await p.mouse.click(cx+dx,cy+dy); await p.waitForTimeout(250); }
await pick('pepperoni'); for (const [dx,dy] of [[-80,-20],[40,-70],[-30,70],[80,10],[0,20],[-50,-90]]) { await p.mouse.click(cx+dx,cy+dy); await p.waitForTimeout(200); }
await pick('manjericao'); for (const [dx,dy] of [[-30,-30],[50,30],[-60,50]]) { await p.mouse.click(cx+dx,cy+dy); await p.waitForTimeout(200); }
await pick('azeitona'); for (const [dx,dy] of [[20,-60],[-90,20]]) { await p.mouse.click(cx+dx,cy+dy); await p.waitForTimeout(200); }
await p.waitForTimeout(900); await sh('5-montada');
console.log('total', await p.textContent('#r-total'));
await p.click('#r-order'); await p.waitForTimeout(1500); await sh('6-assando-a'); await p.waitForTimeout(3300); await sh('6-assando-b');
await p.waitForTimeout(1800); await sh('7-cortada'); await p.waitForTimeout(2600); await sh('8-fechada-final');
console.log('estado', await p.evaluate(()=>document.querySelector('#app').dataset.state));
console.log('erros', JSON.stringify(errs), 'hscroll', await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
await b.close();
