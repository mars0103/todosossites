import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=W===1920?1080:900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
await p.goto('http://localhost:5174/ballena/?age=1&nosplash=1'); await p.waitForFunction('window.__bl&&window.__bl.ready'); await p.waitForTimeout(800);
for (const t of [108,113,115]) { await p.evaluate(v=>window.__bl.gotoT(v),t); await p.waitForTimeout(1500); await p.screenshot({path:`out/bl4f-${W}-t${t}.png`}); }
await p.evaluate(()=>window.__bl.gotoT(121)); await p.waitForTimeout(1500);
await p.screenshot({path:`out/bl4f-${W}-a.png`});
const cx=W/2, cy=H/2;
await p.mouse.move(cx,cy); await p.mouse.down(); await p.mouse.move(cx+160,cy,{steps:10}); await p.mouse.up(); await p.waitForTimeout(250); await p.screenshot({path:`out/bl4f-${W}-b.png`});
await p.waitForTimeout(2500); await p.screenshot({path:`out/bl4f-${W}-c.png`});
await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1800); await p.screenshot({path:`out/bl4f-${W}-d.png`});
console.log('yaw', await p.evaluate(()=>window.__bl.S.userYaw.m), 'scrollH', await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight-scrollY));
console.log(errs.join('\n')||'sem erros'); await b.close();
