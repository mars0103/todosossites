import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5174/ballena/?age=1'); await p.waitForTimeout(1600); await p.screenshot({path:'out/bl4-splash.png'}); await b.close();
