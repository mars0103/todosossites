import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' }); const p = await b.newPage({viewport:{width:900,height:1100}});
p.on('pageerror',e=>console.log('PE',e.message)); p.on('console',m=>console.log(m.text()));
await p.goto('http://localhost:5174/ballena/_lab.html'); await p.waitForFunction('window.done',{timeout:20000});
await p.screenshot({path:'out/bl-lab.png',fullPage:true}); await b.close();
