import { chromium } from 'playwright';
const [url,out,w=1600,h=1200]=process.argv.slice(2);
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:+w,height:+h}})).newPage();
p.on('console',m=>console.log(m.type(),m.text())); p.on('pageerror',e=>console.log('PE',e.message));
await p.goto(url); await p.waitForFunction('window.__done',null,{timeout:60000}); await p.waitForTimeout(500);
console.log(JSON.stringify(await p.evaluate(()=>window.__info))); await p.screenshot({path:out}); await b.close();
