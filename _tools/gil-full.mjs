// fluxo completo com screenshots de cada etapa: node gil-full.mjs d|m [estilo] [aparelho]
import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const style=process.argv[3]||'cheia'; const razor=process.argv[4]||'fusion5'; const tag=process.argv[5]||'';
const [W,H]= mode==='m'?[390,844]:[1440,900];
const GPU=process.env.GPU!=='0';
const b = await chromium.launch(GPU?{ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] }:{ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:(+process.env.DSF||1),hasTouch:mode==='m',isMobile:mode==='m'});
const p = await ctx.newPage();
p.on('console',m=>{const t=m.text(); if(!/GPU stall|swiftshader|WebGL|Automatic fallback/i.test(t)) console.log('console:',t.slice(0,300))}); p.on('pageerror',e=>console.log('ERR',e.message.slice(0,500)));
await p.goto('http://localhost:5174/gillette/index.html'+(process.env.FPS?'?fps=1':'')); await p.waitForFunction(()=>window.__gil&&window.__gil.ready,null,{timeout:90000}); await p.waitForTimeout(1500);
const out=n=>`D:/sites/_tools/out/gil-${mode}${tag}-${n}.png`;
const shot=async n=>{await p.waitForTimeout(600); await p.screenshot({path:out(n)});};
const tap = async sel => { if(mode==='m') await p.tap(sel); else await p.click(sel); };
await tap(`[data-style="${style}"]`); await tap(`[data-razor="${razor}"]`); await p.waitForTimeout(1000);
await shot('1-perfil');
await tap('#btnStart'); await p.waitForTimeout(500);
const proj = (x,y,z=0.7)=>p.evaluate(([x,y,z])=>{const g=window.__gil; const v=new g.stage.camera.position.constructor(x,y,z).project(g.stage.camera); return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},[x,y,z]);
// drag helpers (mouse no desktop, touch via CDP no mobile)
const cdp = mode==='m' ? await ctx.newCDPSession(p) : null;
async function touch(type,x,y){ await cdp.send('Input.dispatchTouchEvent',{type,touchPoints: type==='touchEnd'?[]:[{x,y}]}); }
async function path(pts,delay=16){ if(mode==='m'){ await touch('touchStart',...pts[0]); for(const q of pts.slice(1)){ await touch('touchMove',...q); await p.waitForTimeout(delay);} await touch('touchEnd'); } else { await p.mouse.move(...pts[0]); await p.mouse.down(); for(const q of pts.slice(1)){ await p.mouse.move(...q); await p.waitForTimeout(delay);} await p.mouse.up(); } }
async function seg(a,b,n){ const A=await proj(...a), B=await proj(...b); const r=[]; for(let i=0;i<=n;i++) r.push([A[0]+(B[0]-A[0])*i/n, A[1]+(B[1]-A[1])*i/n]); return r; }
await shot('2a-espuma-vazio');
const rows=[-0.2,-0.38,-0.56,-0.74,-0.92,-1.1,-1.28,-0.3,-0.47,-0.65,-0.83,-1.0,-1.2];
const f = (await p.evaluate(()=>window.__gil.stage.frame));
for(const y of rows){ const xs = y<-1.05?0.36:0.64; await path(await seg([-xs,y,0.5],[xs,y,0.5],34), mode==='m'?25:20); }
await shot('2-espuma');
console.log('foam',await p.evaluate(()=>JSON.stringify(window.__gil.view||window.__gil.metrics)));
await p.evaluate(()=>{ document.querySelector('#btnToShave').disabled=false }); await tap('#btnToShave'); await p.waitForTimeout(500);
await shot('3a-barbear-inicio');
// barbear: passadas de cima para baixo na bochecha esquerda e centro-direita
const strokes=[[-0.58,-0.15,-0.52,-1.0],[-0.46,-0.2,-0.42,-1.05],[-0.34,-0.3,-0.3,-1.1],[-0.22,-0.45,-0.2,-1.1],[-0.1,-0.6,-0.1,-1.2],[0.0,-0.75,0.0,-1.25]];
for(const s of strokes){ await path(await seg([s[0],s[1],0.6],[s[2],s[3],0.6],44),mode==='m'?30:26); }
await shot('3-barbear');
// segunda passada para ficar mais liso
for(const s of strokes.slice(0,4)){ await path(await seg([s[0]+0.04,s[1],0.6],[s[2]+0.04,s[3],0.6],40),mode==='m'?30:26); }
// pose do aparelho durante o arrasto (meio da passada)
{ const a=await proj(0.3,-0.3,0.6), c=await proj(0.3,-1.0,0.6); if(mode==='m'){ await touch('touchStart',...a); for(let i=0;i<=22;i++){ await touch('touchMove',a[0]+(c[0]-a[0])*i/40,a[1]+(c[1]-a[1])*i/40); await p.waitForTimeout(30);} await shot('3b-meio-do-barbear'); await touch('touchEnd'); } else { await p.mouse.move(...a); await p.mouse.down(); for(let i=0;i<=22;i++){ await p.mouse.move(a[0]+(c[0]-a[0])*i/40,a[1]+(c[1]-a[1])*i/40); await p.waitForTimeout(30);} await shot('3b-meio-do-barbear'); await p.mouse.up(); } }
console.log('shave',await p.evaluate(()=>JSON.stringify(window.__gil.view)));
await tap('#btnDone2'); await p.waitForTimeout(500);
await shot('4a-acabamento');
// toalha
for(let k=0;k<4;k++){ await path(await seg([-0.6,-0.3-k*0.25,0.6],[0.6,-0.35-k*0.25,0.6],30),20); }
await shot('4b-toalha');
// pos-barba
{ const a=await proj(0,-0.7,0.7); if(mode==='m'){ await touch('touchStart',...a); await p.waitForTimeout(1200); await touch('touchEnd'); } else { await p.mouse.move(...a); await p.mouse.down(); await p.waitForTimeout(1200); await p.mouse.up(); } }
await shot('4-pos-barba');
await tap('#btnResult'); await p.waitForTimeout(1200);
await shot('5-resultado');
console.log('result nota',await p.evaluate(()=>document.querySelector('#resNota').textContent),await p.evaluate(()=>document.querySelector('#recName').textContent));
await b.close();
