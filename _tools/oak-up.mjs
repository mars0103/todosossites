import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
async function run(mode){
const M=mode==='m';
const p = await (await b.newContext({viewport:M?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:M?2:1,hasTouch:M,isMobile:M})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/oakley/?m=sutro-lite&face=1&gz=0',{waitUntil:'networkidle'}); await p.waitForTimeout(1500);
await p.setInputFiles('#file','D:/sites/_tools/oak2/faces/f3.png');
await p.waitForFunction(()=>!document.querySelector('#busy').offsetParent||document.querySelector('#busy').hidden,{timeout:60000}); await p.waitForTimeout(1500);
console.log(mode,'upload', await p.evaluate(()=>({user:window.__fit.S.face.user,det:window.__fit.S.face.detected,eyes:window.__fit.S.face.eyes})), errs);
await p.screenshot({path:`D:/sites/_tools/out/oak-upload-${mode}.png`});
await p.close();
}
await run('d'); await run('m');
await b.close();
