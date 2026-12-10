import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1000,height:300}});
await p.goto('http://localhost:5174/vonixx/_t.html'); await p.waitForTimeout(500); await p.screenshot({path:'D:/sites/out/vx/logo-cmp.png'}); await b.close();
