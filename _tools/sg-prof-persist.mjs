import { chromium } from 'playwright';
const b = await chromium.launchPersistentContext('C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/scratchpad/chprof', { channel: 'chrome', viewport: { width: 1440, height: 900 }, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = b.pages()[0] || await b.newPage();
p.on('console', m => console.log('console', m.type(), m.text()));
await p.goto('http://localhost:5174/suggar/'); await p.waitForTimeout(4500);
await p.evaluate('__show.AUTO_S=9999'); if (process.argv[2] === 'live') { await p.evaluate('__stage.paused = false'); await p.waitForTimeout(1500); }
await p.evaluate(`(() => { const o = new PerformanceObserver(l => l.getEntries().forEach(e => console.log('longtask', Math.round(e.startTime - (window.__tc||0)), Math.round(e.duration)))); o.observe({ entryTypes: ['longtask'] }); })()`);
await p.evaluate('__stage.frameTimes.length = 0; window.__tc = performance.now()');
const cdp = await b.newCDPSession(p);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
await p.click('.sh-slide[data-i="0"] .sh-go'); await p.waitForTimeout(3300);
const { profile } = await cdp.send('Profiler.stop');
const self = new Map(); const byId = new Map(profile.nodes.map(n => [n.id, n]));
const dt = profile.timeDeltas; const cnt = new Map();
profile.samples.forEach((id, i) => cnt.set(id, (cnt.get(id) || 0) + (dt[i] || 0)));
for (const [id, us] of cnt) { const n = byId.get(id); const k = n.callFrame.functionName + ' ' + n.callFrame.url.split('/').pop() + ':' + n.callFrame.lineNumber; self.set(k, (self.get(k) || 0) + us); }
console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => (v / 1000).toFixed(1) + 'ms ' + k).join(String.fromCharCode(10)));
console.log(JSON.stringify(await p.evaluate('__stage.fpsStats()')));
console.log(await p.evaluate(`(() => { const t = __stage.frameTimes, o = []; for (let i = 1; i < t.length; i++) if (t[i] - t[i-1] > 25) o.push([Math.round(t[i-1] - __tc), Math.round(t[i] - t[i-1])]); return JSON.stringify(o); })()`));
await b.close();
