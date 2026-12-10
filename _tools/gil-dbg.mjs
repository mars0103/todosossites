import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,500)));
await p.goto('http://localhost:5174/gillette/index.html'); await p.waitForFunction(()=>window.__gil&&window.__gil.ready);
await p.click('#btnStart'); await p.waitForTimeout(500);
const r = await p.evaluate(()=>{ const g=window.__gil, h=g.head; const T=h.group.position.constructor; const ex=new T(1,0,0), ey=new T(0,-1,0);
 for(let pass=0;pass<2;pass++){ h.newStroke(); for(let u=0.33;u<0.5;u+=0.012) for(let v=0.4;v<0.62;v+=0.012) h.stampRazor({u,v},ex,ey,{hw:0.18,hl:0.03,eff:0.8,floor:0,irr:1,against:false,speed:1,clog:0,sens:1,comfort:1}); }
 h.flush(); g.stage.invalidate(); return h.metrics(); });
console.log(JSON.stringify(r)); await p.waitForTimeout(800); await p.screenshot({path:'D:/sites/_tools/out/gil-dbg.png'}); await b.close();
