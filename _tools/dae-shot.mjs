import { chromium } from 'playwright'; import fs from 'fs';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 700 } });
p.on('pageerror', e => console.log('PE', e.message)); p.on('console', m => { if (m.type()==='error') console.log('CE', m.text()); });
await p.goto('http://localhost:5174/aperol/test-dae.html'); await p.waitForFunction(() => window.DONE, null, { timeout: 60000 });
console.log(await p.evaluate(() => JSON.stringify({ err: window.ERR, size: window.SIZE, info: window.INFO })));
const shots = await p.evaluate(() => window.shots || []);
shots.forEach((s, i) => fs.writeFileSync(`out/dae-${i}.png`, Buffer.from(s.split(',')[1], 'base64')));
await b.close();
