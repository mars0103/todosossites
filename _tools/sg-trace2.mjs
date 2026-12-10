import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:5174/suggar/'); await p.waitForTimeout(4500);
await p.evaluate('__show.AUTO_S=9999'); if (process.argv[2]) await p.evaluate(process.argv[2]);
await b.startTracing(p, { categories: ['devtools.timeline', 'gpu', 'disabled-by-default-gpu.service', 'disabled-by-default-gpu.device', 'viz', 'skia', 'cc', 'gpu.angle'] });
await p.click('.sh-slide[data-i="0"] .sh-go'); await p.waitForTimeout(3000);
const ev = JSON.parse((await b.stopTracing()).toString()).traceEvents;
let t0 = Infinity; for (const e of ev) if (e.ts && e.ts < t0) t0 = e.ts;
const longs = ev.filter(e => e.ph === 'X' && e.dur > 40000 && (e.name === 'GPUTask' || e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask'));
console.log('n events', ev.length); const top = ev.filter(e => e.ph === 'X' && e.dur > 30000).sort((a,c)=>c.dur-a.dur).slice(0,15); top.forEach(e => console.log(((e.ts - t0)/1000).toFixed(0), (e.dur/1000).toFixed(0)+'ms', e.name, e.cat, e.tid));
for (const L of longs) {
  console.log('== GPUTask at', ((L.ts - t0) / 1000).toFixed(0), (L.dur / 1000).toFixed(0) + 'ms');
  const kids = ev.filter(e => e.ph === 'X' && e.tid === L.tid && e.ts >= L.ts && e.ts + e.dur <= L.ts + L.dur && e !== L && e.dur > 4000);
  const agg = new Map(); kids.forEach(k => agg.set(k.name, (agg.get(k.name) || 0) + k.dur));
  console.log([...agg].sort((a, c) => c[1] - a[1]).slice(0, 10).map(([n, d]) => `${n} ${(d / 1000).toFixed(0)}ms`).join(' | '));
}
await b.close();
