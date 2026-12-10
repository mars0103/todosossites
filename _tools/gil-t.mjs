import { chromium } from 'playwright';
const [,, qs='', out='gil-t', W='1280', H='900'] = process.argv;
const b = await chromium.launch({ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:+W,height:+H}})).newPage();
p.on('console',m=>console.log('console:',m.text().slice(0,300))); p.on('pageerror',e=>console.log('ERR',e.message.slice(0,400)));
await p.goto('http://localhost:5174/gillette/t.html?'+qs); await p.waitForFunction(()=>window.__ready,null,{timeout:60000}); await p.waitForTimeout(800);
await p.screenshot({path:`D:/sites/_tools/out/${out}.png`}); await b.close();
