import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 900, height: 760 } });
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});
await p.goto('http://localhost:5174/bauducco/_t3.html');
await p.waitForFunction(()=>window.ready||window.err,{timeout:60000});
console.log('err',await p.evaluate(()=>window.err||null));
const shots = JSON.parse(process.argv[2]||'[]');
for (const [name, code, wait] of shots) {
  await p.evaluate(code); await p.waitForTimeout(wait||1800);
  await p.evaluate(()=>{api.controls.autoRotate=false});
  await p.screenshot({ path: `D:/sites/_tools/out/bz4-${name}.png` });
}
console.log(errs.slice(0,8)); await b.close();
