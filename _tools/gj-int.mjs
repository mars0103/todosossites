import { chromium } from 'playwright';
const out=process.argv[2];
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
await p.addInitScript(()=>{ new MutationObserver((_,o)=>{const s=document.getElementById('splash'); if(!s)return; o.disconnect(); new MutationObserver(()=>{ if(s.classList.contains('out')){ window.__outAt=performance.now(); s.addEventListener('transitionend',e=>{ if(e.target===s&&e.propertyName==='opacity') window.__goneAt=performance.now(); }); } }).observe(s,{attributes:true}); }).observe(document,{childList:true,subtree:true}); });
await p.goto('http://localhost:5174/guarana%20jesus/',{waitUntil:'commit'});
await p.waitForTimeout(1600); await p.screenshot({path:out+'/splash.png'});
await p.waitForFunction('window.__goneAt',null,{timeout:20000});
console.log('splash fade start', await p.evaluate(()=>Math.round(window.__outAt)),'gone', await p.evaluate(()=>Math.round(window.__goneAt)),'fcp', await p.evaluate(()=>Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime)));
await p.waitForTimeout(1200);
// rolagem real com a roda
await p.mouse.move(700,450); for(let i=0;i<8;i++){ await p.mouse.wheel(0,600); await p.waitForTimeout(120);} await p.waitForTimeout(1500);
console.log('after wheel t', await p.evaluate(()=>window.__gj.tl.time().toFixed(1)));
await p.evaluate(()=>window.__gj.gotoT(92)); await p.waitForTimeout(900);
await p.click('#more-ice'); await p.waitForTimeout(250); await p.screenshot({path:out+'/ice1.png'}); await p.click('#more-ice'); await p.waitForTimeout(1200); await p.screenshot({path:out+'/ice2.png'});
await p.evaluate(()=>window.__gj.gotoT(150)); await p.waitForTimeout(1200);
const y0=await p.evaluate(()=>window.__gj.S.userYaw);
await p.mouse.move(720,450); await p.mouse.down(); for(let i=1;i<=20;i++){ await p.mouse.move(720+i*12,450); await p.waitForTimeout(16);} await p.mouse.up(); await p.waitForTimeout(150);
console.log('drag yaw', y0.toFixed(2), '->', (await p.evaluate(()=>window.__gj.S.userYaw)).toFixed(2)); await p.screenshot({path:out+'/drag.png'});
// voltar ao topo desfaz tudo
await p.evaluate(()=>window.__gj.gotoT(0)); await p.waitForTimeout(1500); await p.screenshot({path:out+'/back.png'});
const txt=await p.evaluate(()=>document.body.innerText+' '+document.title+' '+[...document.querySelectorAll('[alt],[aria-label],meta[content]')].map(e=>(e.alt||'')+(e.getAttribute('aria-label')||'')+(e.content||'')).join(' ')+' '+document.querySelector('.sr').textContent);
console.log('em/en dash:', /[—–]/.test(txt));
console.log(errs.join('\n')||'no errors'); await b.close();
