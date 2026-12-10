import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(4500);
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
async function measure(name, fn){
  await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
  await fn(); await p.waitForTimeout(150);
  const ft=await p.evaluate(()=>{cancelAnimationFrame(window.__raf);return window.__ft.slice(3)}); ft.sort((a,b)=>a-b); const avg=ft.reduce((a,b)=>a+b,0)/ft.length;
  console.log(name.padEnd(18),`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >16.7=${ft.filter(x=>x>16.7).length}`);
}
await measure('splash-out/idle',async()=>{await p.waitForTimeout(2000)});
await measure('choose-drag-360',async()=>{await p.mouse.move(W/2,H*.5);await p.mouse.down();for(let i=0;i<180;i++){await p.mouse.move(W/2+Math.sin(i/12)*300,H*.5);await p.waitForTimeout(8)}await p.mouse.up()});
await p.click('#btnEnter'); await p.waitForTimeout(900);
await measure('wash-idle',async()=>{await p.waitForTimeout(1500)});
await p.click('.it[data-id=vfloc]'); 
await measure('foam-paint',async()=>{await p.mouse.move(W*.35,H*.5);await p.mouse.down();for(let i=0;i<250;i++){await p.mouse.move(W*.32+(i%80)*8,H*.4+Math.sin(i/6)*70+(i/250)*80);await p.waitForTimeout(8)}await p.mouse.up()});
await p.click('.it[data-id=jet]');
await measure('jet-paint',async()=>{await p.mouse.move(W*.35,H*.5);await p.mouse.down();for(let i=0;i<250;i++){await p.mouse.move(W*.32+(i%80)*8,H*.4+Math.sin(i/6)*70+(i/250)*80);await p.waitForTimeout(8)}await p.mouse.up()});
await p.keyboard.press('Escape');
await measure('spin-views',async()=>{for(let i=0;i<6;i++){await p.click('#vNext');await p.waitForTimeout(500)}});
await p.evaluate(()=>{for(const id of ['vfloc','jet','vmol','towel','native']) __vx.sweepAll(id,{gain:1.6})});
await p.click('#btnFinish'); await p.waitForTimeout(1600);
await measure('showroom-sweep',async()=>{await p.waitForTimeout(3000)});
await measure('compare-drag',async()=>{const r=await p.locator('#compare .handle i').boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();for(let i=0;i<120;i++){await p.mouse.move(W/2+Math.sin(i/10)*250,r.y+20);await p.waitForTimeout(8)}await p.mouse.up()});
console.log('errors',errs); await b.close();
