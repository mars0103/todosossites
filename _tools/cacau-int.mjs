import { chromium } from 'playwright';
const M = process.argv[2]==='m';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: M?{width:390,height:844}:{width:1440,height:900}, deviceScaleFactor: M?2:1, hasTouch:M, isMobile:M });
const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/cacaushow/',{waitUntil:'load'}); await p.waitForTimeout(3500);
const tag=M?'m':'d';
await p.click('.choice[data-kind=box]'); await p.waitForTimeout(1200);
await p.click('[data-act=shape][data-v=circle]'); await p.waitForTimeout(500);
await p.click('[data-act=size][data-v=M]'); await p.waitForTimeout(700);
await p.screenshot({path:`out/cacau-${tag}-s0-circle.png`});
await p.click('#nxt'); await p.waitForTimeout(900);
const fills=()=>p.evaluate(()=>window.__cs.S.fill.map(x=>x?x.slice(6,14):'-').join(','));
const slotXY=(i)=>p.evaluate((i)=>{const g=document.querySelector(`#L-base .sl[data-i="${i}"]`).getBoundingClientRect();return {x:g.x+g.width/2,y:g.y+g.height/2}},i);
async function drag(from,to,steps=14){ await p.mouse.move(from.x,from.y); await p.mouse.down(); for(let i=1;i<=steps;i++){ await p.mouse.move(from.x+(to.x-from.x)*i/steps, from.y+(to.y-from.y)*i/steps); await p.waitForTimeout(16);} return; }
const chip=async(i)=>{const r=await p.evaluate((i)=>{const e=document.querySelectorAll('.chip')[i];e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}},i);return r;};
if(!M){
  // 1) arrastar chip 0 para slot 3
  let c=await chip(0), s=await slotXY(3);
  await drag(c,s); await p.waitForTimeout(150);
  await p.screenshot({path:`out/cacau-${tag}-drag-hover.png`});
  await p.mouse.up(); await p.waitForTimeout(250);
  await p.screenshot({path:`out/cacau-${tag}-drag-land.png`});
  await p.waitForTimeout(900);
  console.log('apos drag', await fills());
  // 2) tap chip 2 -> proximo vazio (0)
  c=await chip(2); await p.mouse.click(c.x,c.y); await p.waitForTimeout(900);
  console.log('apos tap', await fills());
  // 3) mover candy do slot 3 para o slot 5
  const a=await slotXY(3), z=await slotXY(5); await drag(a,z); await p.mouse.up(); await p.waitForTimeout(900);
  console.log('apos mover', await fills());
  // 4) arrastar candy do slot 5 pra fora (remove)
  const q=await slotXY(5); await drag(q,{x:q.x-300,y:q.y-100}); await p.mouse.up(); await p.waitForTimeout(700);
  console.log('apos remover', await fills());
  // 5) surpreenda-me, continuar
  await p.click('[data-act=rand]'); await p.waitForTimeout(2200);
  console.log('apos rand', await fills());
} else {
  // toque: tap chip → slot
  for (let i=0;i<3;i++){ const c=await chip(i); await p.touchscreen.tap(c.x,c.y); await p.waitForTimeout(700); }
  console.log('apos taps', await fills());
  await p.screenshot({path:`out/cacau-${tag}-taps.png`});
  await p.click('[data-act=rand]'); await p.waitForTimeout(2200);
  console.log('apos rand', await fills());
}
await p.screenshot({path:`out/cacau-${tag}-s1-full.png`});
await p.click('#nxt'); await p.waitForTimeout(600);
await p.screenshot({path:`out/cacau-${tag}-s2-closing.png`});
await p.waitForTimeout(2200);
await p.click('[data-act=paper][data-v=onda]'); await p.waitForTimeout(900);
await p.click('[data-act=rstyle][data-v=fino]'); await p.waitForTimeout(1200);
await p.click('[data-act=rcolor][data-v=vinho]').catch(()=>{}); await p.waitForTimeout(1000);
await p.screenshot({path:`out/cacau-${tag}-s2-pack.png`});
await p.click('#nxt'); await p.waitForTimeout(500);
await p.fill('#f-to','Maria'); await p.fill('#f-msg','Feliz aniversario! Que a sua vida seja sempre doce.'); await p.fill('#f-from','Joao');
await p.waitForTimeout(1200); await p.screenshot({path:`out/cacau-${tag}-s3-card.png`});
await p.click('#nxt'); await p.waitForTimeout(2500);
await p.screenshot({path:`out/cacau-${tag}-s4-nota.png`});
console.log('wa', await p.evaluate(()=>decodeURIComponent(document.querySelector('#wa').href).slice(0,400)));
console.log('erros',JSON.stringify(errs));
await b.close();
