import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1800, height: 1200 } });
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
const l = JSON.parse(process.argv[3]);
await p.goto('http://localhost:5174/bauducco/_t.html?l=' + encodeURIComponent(JSON.stringify(l)));
await p.waitForTimeout(800);
await p.screenshot({ path: 'D:/sites/_tools/out/bz2-pan-' + process.argv[2] + '.png', fullPage:true });
console.log(errs); await b.close();
