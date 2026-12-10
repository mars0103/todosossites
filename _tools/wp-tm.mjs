import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on('console', m => console.log('C:', m.text()));
await p.goto('http://localhost:5174/wepink/?nosplash=1'); await p.waitForFunction('window.__wp && window.__wp.ready', null, { timeout: 60000 });
console.log(JSON.stringify(await p.evaluate(() => { const t = window.__wp.TM; const o = {}; for (const k in t) o[k] = Math.round(t[k]); return o; })));
await b.close();
