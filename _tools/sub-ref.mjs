import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
for (const [n,u,w,h] of [['dm','dona-maria/',1440,900],['dmm','dona-maria/',390,844],['zm','ze-da-manga/',1440,900],['mm','milkymoo/',1440,900]]) {
 const p = await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();
 await p.goto('http://localhost:5174/'+u,{waitUntil:'networkidle'}); await p.waitForTimeout(2500);
 await p.screenshot({path:`out/sub/ref-${n}.png`}); await p.close();
}
await b.close();
