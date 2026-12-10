import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const tag=process.argv[3]||'v'; const [W,H]= mode==='m'?[390,844]:[1440,900];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:1}); const p = await ctx.newPage();
p.on('pageerror',e=>console.log('PAGEERR',e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('C:',m.text().slice(0,300))});
await p.goto('http://localhost:5174/nike/index.html'); await p.waitForFunction(()=>window.__nk&&window.__nk.ready,null,{timeout:30000});
await p.waitForTimeout(3800);
const set=(yaw,pitch,zoom)=>p.evaluate(([y,pi,z])=>{const o=__nk.shoe.orbit;window.gsap.killTweensOf(o);o.busy=false;o.auto=false;o.ty=o.yaw=y;o.tp=o.pitch=pi;o.tz=o.zoom=z},[yaw,pitch,zoom]);
const shot=async n=>{await p.waitForTimeout(500);await p.locator('#stage').screenshot({path:`out/nike-${tag}-${mode}-${n}.png`})};
await p.evaluate(()=>{__nk.state.t.txt='MATHEUS 10';});
await p.click('.tab[data-tab=nome]'); await p.waitForTimeout(300); await p.fill('#txtInput','MATHEUS 10'); await p.click('#segPlace button[data-v=ambos]'); await p.waitForTimeout(1500);
const V={lat:[0,.06,1.0],heel:[1.45,.14,1.1],ton:[0.95,0.55,1.35],sole:[.2,-1.28,1],top:[-.35,1,1],front:[-1.25,.16,1],med:[3.14,.06,1],sw:[0.3,.06,1.5]};
const list=(process.argv[4]||Object.keys(V).join(',')).split(',');
for(const k of list){await set(...V[k]);await shot(k);}
await b.close();
