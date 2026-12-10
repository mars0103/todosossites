import { chromium } from 'playwright';
const [,,url,out]=process.argv;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const p = await b.newPage({viewport:{width:1500,height:1100}});
p.on('console',m=>console.log('C:',m.text()));p.on('pageerror',e=>console.log('E:',e.message));
await p.goto(url);await p.waitForFunction(()=>window.done,null,{timeout:20000});await p.screenshot({path:out});await b.close();
