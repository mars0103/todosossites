import { chromium } from 'playwright';
const b = await chromium.launch({ args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{width:1440,height:900} });
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/imperio/?v='+Date.now()); await p.waitForTimeout(5000);
await p.screenshot({path:'C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/scratchpad/imp-a.png'});
const btn = p.locator('button:has-text("Personalizar")').first(); if (await btn.count()) { await btn.click(); await p.waitForTimeout(2500); await p.screenshot({path:'C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/scratchpad/imp-b.png'}); }
console.log('errors:',errs); await b.close();
