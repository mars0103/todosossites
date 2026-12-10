import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const W=+(process.argv[2]||1440),H=+(process.argv[3]||900);
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/frutograo/?fps=1'); 
// mede o splash e a cena automática do corte
await p.evaluate(()=>{window.__ft=[];let l=performance.now();const f=t=>{window.__ft.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f)});
await p.waitForTimeout(9500);
console.log('splashEnd(ms)',await p.evaluate(()=>window.__fg.splashEnd), 'scrollY after auto', await p.evaluate(()=>scrollY), 't',await p.evaluate(()=>window.__fg.tl.time().toFixed(2)));
console.log('gl', await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));
const stat=(ft,label)=>{ft=[...ft].sort((a,b)=>a-b);const avg=ft.reduce((a,b)=>a+b,0)/ft.length;console.log(label,`frames=${ft.length} avg=${avg.toFixed(1)} p50=${ft[ft.length>>1].toFixed(1)} p95=${ft[Math.floor(ft.length*.95)].toFixed(1)} p99=${ft[Math.floor(ft.length*.99)].toFixed(1)} max=${ft[ft.length-1].toFixed(1)} >20ms=${ft.filter(x=>x>20).length}`)};
await p.evaluate(()=>{window.__ft=[]; const st=window.__fg.tl.scrollTrigger; window.__fg.lenis.scrollTo(st.end,{duration:30,easing:t=>t,lock:false})});
await p.waitForTimeout(30800);
stat(await p.evaluate(()=>window.__ft.slice(5)),'scroll-story');
console.log('dpr',await p.evaluate(()=>window.__fg.stage.dpr), errs);
await b.close();
