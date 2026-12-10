import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const ctx = await b.newContext({viewport:{width:W,height:H},acceptDownloads:true}); const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text())});
await p.goto('http://localhost:5174/vonixx/',{waitUntil:'load'}); await p.waitForTimeout(4500);
const shot=async n=>{await p.waitForTimeout(250); await p.screenshot({path:`D:/sites/out/vx/i-${n}-${W}.png`});};
// escolha: trocar carro/cor
await p.click('.carb[data-m=pulse]'); await p.waitForTimeout(2500); await p.click('#swatches button[data-c="249"]'); await p.waitForTimeout(2500);
await p.mouse.move(W/2,H*0.5); await p.mouse.down(); for(let i=0;i<30;i++){await p.mouse.move(W/2+i*8,H*0.5); await p.waitForTimeout(16);} await p.mouse.up(); await shot('01-choose-pulse-branco-girado');
await p.click('.carb[data-m=strada]'); await p.waitForTimeout(2500); await p.click('#swatches button[data-c="979"]'); await p.waitForTimeout(2500);
await p.click('#btnEnter'); await p.waitForTimeout(800); await p.evaluate(()=>__vx.goKeyIdx(1)); await p.waitForTimeout(300);
// pegar V-FLOC e aplicar com mouse real
const it=await p.locator('.it[data-id=vfloc]').boundingBox(); await p.mouse.move(it.x+30,it.y+60); await p.mouse.down(); await p.mouse.up();
await p.mouse.move(W*0.4,H*0.5);
await p.mouse.down(); for(let i=0;i<60;i++){ await p.mouse.move(W*0.32+i*8, H*0.45+Math.sin(i/5)*50); await p.waitForTimeout(16);} await shot('02-aplicando-espuma');
await p.mouse.up();
// enxagua
await p.click('.it[data-id=jet]'); await p.mouse.move(W*0.4,H*0.5); await p.mouse.down(); for(let i=0;i<70;i++){ await p.mouse.move(W*0.32+i*8, H*0.45+Math.sin(i/4)*60); await p.waitForTimeout(16);} await shot('03-aplicando-jato'); await p.mouse.up();
// ficha
await p.hover('.it[data-id=izer]'); await p.click('.it[data-id=izer] .i'); await p.waitForTimeout(600); await p.mouse.move(W*0.3,H*0.4); await shot('04-ficha-izer'); await p.click('#fClose'); await p.waitForTimeout(400);
// comparar
await p.keyboard.press('Escape'); await p.click('#btnCompare'); await p.waitForTimeout(300); await shot('05-compare-wash'); await p.click('#btnCompare');
// resultado
await p.evaluate(()=>{for(const id of ['vfloc','jet','strike','izer','vmol','jet','vlub','towel','vpolish','native','glazy','delet','shiny']) __vx.sweepAll(id,{gain:1.6}); });
await p.waitForTimeout(500); await p.click('#btnFinish'); await p.waitForTimeout(2500); await shot('06-result');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#btnPng')]); await dl.saveAs('D:/sites/out/vx/export.png'); console.log('download',dl.suggestedFilename());
await p.waitForTimeout(500); await shot('07-result-after-export');
console.log(await p.evaluate(()=>JSON.stringify({clean:__vx.M.clean,gloss:__vx.M.gloss,used:__vx.M.used})));
console.log(errs.join('\n')); await b.close();
