// cenário de desenvolvimento: espuma bem aplicada, barbeia uma faixa, recorta a cabeça em zoom
import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const style=process.argv[3]||'cheia'; const razor=process.argv[4]||'fusion5';
const [W,H]= mode==='m'?[390,844]:[1440,900];
const GPU=process.env.GPU!=='0';
const b = await chromium.launch(GPU?{ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] }:{ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:(+process.env.DSF||1),hasTouch:mode==='m'});
const p = await ctx.newPage();
p.on('console',m=>{const t=m.text(); if(!/GPU stall|swiftshader|WebGL/i.test(t)) console.log('console:',t.slice(0,300))}); p.on('pageerror',e=>console.log('ERR',e.message.slice(0,500)));
await p.goto('http://localhost:5174/gillette/index.html'+(process.env.FPS?'?fps=1':'')); await p.waitForFunction(()=>window.__gil&&window.__gil.ready,null,{timeout:60000}); await p.waitForTimeout(1200);
const shot=async n=>{await p.waitForTimeout(500); await p.screenshot({path:`D:/sites/_tools/out/gil-${mode}-${n}.png`});};
await p.click(`[data-style="${style}"]`); await p.click(`[data-razor="${razor}"]`); await p.waitForTimeout(900);
await shot('0-perfil');
await p.click('#btnStart'); await p.waitForTimeout(500);
const fr = await p.evaluate(()=>window.__gil.stage.frame); const cx=fr.cx, cy=fr.cy, sc=Math.min(fr.w,fr.h);
// helper: projeta ponto do rosto (x,y no modelo) para tela
const proj = (x,y,z=0.7)=>p.evaluate(([x,y,z])=>{const g=window.__gil; const v=new g.stage.camera.position.constructor(x,y,z).project(g.stage.camera); return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},[x,y,z]);
async function path(pts,delay=16,down=true){ await p.mouse.move(...pts[0]); if(down) await p.mouse.down(); for(const q of pts.slice(1)){ await p.mouse.move(...q); await p.waitForTimeout(delay);} if(down) await p.mouse.up(); }
async function line(a,b,n){ const A=await proj(...a), B=await proj(...b); const r=[]; for(let i=0;i<=n;i++) r.push([A[0]+(B[0]-A[0])*i/n, A[1]+(B[1]-A[1])*i/n]); return r; }
// espuma: faixas horizontais lentas
const rows=[-0.25,-0.45,-0.65,-0.85,-1.05,-1.25];
for(const y of rows.concat([-0.35,-0.55,-0.75,-0.95])){ const xs = y<-1.0?0.34:0.62; const pts=[]; for(let k=0;k<=36;k++){ const x=-xs+2*xs*k/36 * (Math.floor((rows.indexOf(y)))%2?1:1); pts.push(await proj(x,y,0.55)); } await path(pts,18); }
await p.mouse.move(cx+sc*0.5,cy-sc*0.4); await shot('2-espuma');
console.log('foam',await p.evaluate(()=>JSON.stringify(window.__gil.metrics)), await p.evaluate(()=>window.__gil.view&&JSON.stringify(window.__gil.view)));
await p.evaluate(()=>{ document.querySelector('#btnToShave').disabled=false }); await p.click('#btnToShave'); await p.waitForTimeout(400);
// barbear: duas passadas na bochecha esquerda do rosto (x negativo = lado esquerdo da tela)
const strokes=[[-0.55,-0.2,-0.5,-0.9],[-0.43,-0.2,-0.4,-0.95],[-0.31,-0.35,-0.3,-1.0],[-0.19,-0.5,-0.2,-0.95]];
for(const s of strokes){ await path(await line([s[0],s[1],0.6],[s[2],s[3],0.6],40),30); }
await p.mouse.move(cx+sc*0.5,cy); await shot('3-barbear');
console.log('cutinfo',await p.evaluate(()=>{const h=window.__gil.head,A=h.maskA;let n=0,mn=255,sum=0;for(let i=0;i<1024*512;i++){if(A[i*4]<255){n++;mn=Math.min(mn,A[i*4]);sum+=A[i*4]}}return JSON.stringify({n,mn,avg:sum/Math.max(n,1),stats:window.__gil.stats})}));
console.log('shave',await p.evaluate(()=>JSON.stringify(window.__gil.metrics)));
await p.mouse.move(...await proj(-0.35,-0.6,0.7)); await p.mouse.down(); await p.mouse.move(...await proj(-0.34,-0.7,0.7)); await p.waitForTimeout(120);
await shot('3b-razor'); await p.mouse.up();
await b.close();
