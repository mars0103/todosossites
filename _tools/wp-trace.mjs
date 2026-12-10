import { chromium } from 'playwright';
import fs from 'fs';
const W = 1440, H = 900;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
await p.goto('http://localhost:5174/wepink/?nosplash=1'); await p.waitForFunction('window.__wp && window.__wp.ready'); await p.waitForTimeout(2500);
const SEC = await p.evaluate(() => { window.__wp.measure(); return window.__wp.SEC; });
const wheel = async (to, steps = 40) => { const y0 = await p.evaluate(() => scrollY); for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, (to - y0) / steps); await p.waitForTimeout(32); } await p.waitForTimeout(900); };
await p.mouse.move(400, 450);
await b.startTracing(p, { path: 'D:/sites/wepink/_src/test/trace.json', categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'v8', 'gpu', 'cc', 'viz'] });
await wheel(SEC.rotulos.top + 300, 20);
await wheel(SEC.teste.top, 40);
await wheel(SEC.virginia.top + 200, 30);
await wheel(SEC.kit.top, 40);
await b.stopTracing(); await b.close();
const t = JSON.parse(fs.readFileSync('D:/sites/wepink/_src/test/trace.json')); const ev = t.traceEvents || t;
const names = {}; ev.filter(e => e.ph === 'M' && e.name === 'thread_name').forEach(e => names[e.pid + ':' + e.tid] = e.args.name);
const long = ev.filter(e => e.ph === 'X' && e.dur > 40000 && ['RunTask', 'ThreadControllerImpl::RunTask'].includes(e.name));
for (const L of long) {
  const th = names[L.pid + ':' + L.tid];
  const kids = ev.filter(e => e.ph === 'X' && e.pid === L.pid && e.tid === L.tid && e.ts >= L.ts && e.ts + e.dur <= L.ts + L.dur && e.dur > 8000 && e !== L).sort((a, b) => b.dur - a.dur).slice(0, 8);
  console.log(th, (L.dur / 1000).toFixed(0) + 'ms', kids.map(k => `${k.name}${k.args && k.args.data && k.args.data.url ? '(' + k.args.data.url.slice(-30) + ')' : ''}:${(k.dur / 1000).toFixed(0)}`).join(', '));
}
