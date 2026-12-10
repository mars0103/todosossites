import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('http://localhost:5174/neymar/?q=2&lock=1&skip=1&dtmax=0.25'); await p.waitForFunction(() => window.__game, null, { timeout: 90000 });
let t = Date.now(); await p.waitForTimeout(2000);
const fps = await p.evaluate(() => new Promise(r => { let n = 0, t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 3000) r(n / 3); else requestAnimationFrame(f); }; f(); }));
console.log('fps', fps);
t = Date.now(); await p.screenshot({ path: 'out/neymar-t.png' }); console.log('shot ms', Date.now() - t);
await b.close();
