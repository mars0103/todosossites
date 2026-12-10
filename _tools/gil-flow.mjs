import { chromium } from 'playwright';
const mode=process.argv[2]||'d'; const [W,H]= mode==='m'?[390,844]:[1440,900];
const GPU=process.env.GPU!=='0'; const b = await chromium.launch(GPU?{ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] }:{ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const ctx = await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:mode==='m'?2:1,hasTouch:mode==='m'});
const p = await ctx.newPage();
p.on('console',m=>{const t=m.text(); if(!/GPU stall|swiftshader|WebGL/i.test(t)) console.log('console:',t.slice(0,300))}); p.on('pageerror',e=>console.log('ERR',e.message.slice(0,500)));
await p.goto('http://localhost:5174/gillette/index.html'); await p.waitForFunction(()=>window.__gil&&window.__gil.ready,null,{timeout:60000}); await p.waitForTimeout(1500);
const shot=async n=>{await p.waitForTimeout(700); await p.screenshot({path:`D:/sites/_tools/out/gil-${mode}-${n}.png`});};
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
await shot('0-perfil');
await p.click('#btnStart'); await p.waitForTimeout(600); await shot('1-espuma-vazio');
// espuma: arrasta sobre o rosto
const hc = await p.evaluate(()=>{const s=window.__gil.stage; const f=s.frame; return f});
console.log('frame',JSON.stringify(hc));
const cx=hc.cx, cy=hc.cy; const sc=Math.min(hc.w,hc.h);
async function drag(pts,delay=14){ await p.mouse.move(pts[0][0],pts[0][1]); await p.mouse.down(); for(const q of pts){ await p.mouse.move(q[0],q[1]); await p.waitForTimeout(delay);} await p.mouse.up(); }
const R=sc*0.36;
function scribble(x0,y0,w,h,n){ const a=[]; for(let i=0;i<n;i++){ const t=i/n; a.push([x0+ (Math.sin(t*28)*0.5+0.5)*w, y0+t*h]); } return a;}
await drag(scribble(cx-R*0.55,cy-R*0.1,R*1.1,R*0.9,120),20);
await drag(scribble(cx-R*0.5,cy+R*0.3,R*1.0,R*0.6,100),20);
await drag(scribble(cx-R*0.5,cy+R*0.5,R*1.0,R*0.5,100),20);
await p.mouse.move(cx+R*1.3,cy-R*0.4); await shot('2-espuma');
console.log(await p.evaluate(()=>JSON.stringify(window.__gil.metrics)));
await p.screenshot({path:`D:/sites/_tools/out/gil-${mode}-2b.png`});
await p.evaluate(()=>{ document.querySelector('#btnToShave').disabled=false }); await p.click('#btnToShave'); await p.waitForTimeout(500);
await drag([[cx-R*0.5,cy-R*0.1],[cx-R*0.5,cy+R*0.4],[cx-R*0.4,cy+R*0.5]].flatMap((q,i,arr)=>{const r=[];const nx=arr[i+1]; if(!nx) return [q]; for(let k=0;k<30;k++) r.push([q[0]+(nx[0]-q[0])*k/30,q[1]+(nx[1]-q[1])*k/30]); return r;}),18);
await drag(scribble(cx-R*0.2,cy+R*0.15,R*0.3,R*0.9,90),20);
await p.mouse.move(cx-R*0.3,cy+R*0.6); await p.mouse.down(); for(let i=0;i<=25;i++){await p.mouse.move(cx-R*0.3+ i*2, cy+R*0.6 - i*7); await p.waitForTimeout(16);} 
await shot('3-barbear');
await p.mouse.up();
await b.close();
