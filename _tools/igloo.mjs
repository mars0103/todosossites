import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
p.on('pageerror', e => console.log('PE', e.message));
try { await p.goto('https://www.igloo.inc/', { waitUntil: 'domcontentloaded', timeout: 45000 }); } catch (e) { console.log('goto', e.message); }
await p.waitForTimeout(9000); await p.screenshot({ path: 'out/igloo-0.png' });
for (let i = 1; i <= 5; i++) { await p.mouse.wheel(0, 1400); await p.waitForTimeout(3500); await p.screenshot({ path: `out/igloo-${i}.png` }); }
console.log(await p.title()); await b.close();
