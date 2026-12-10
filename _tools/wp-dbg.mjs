import { chromium } from 'playwright';
const W = +(process.argv[2] || 1440), H = W === 1920 ? 1080 : 900; const steps = (process.argv[3] || 'hero').split(',');
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ' ' + m.text()); });
const t0 = Date.now();
await p.goto('http://localhost:5174/wepink/?nosplash=1'); await p.waitForFunction('window.__wp && window.__wp.ready', null, { timeout: 60000 });
console.log('ready in', Date.now() - t0, 'ms');
await p.waitForTimeout(1800);
const ev = (f, a) => p.evaluate(f, a);
const scrollTo = async y => { await ev(y => window.__wp.lenis.scrollTo(y, { immediate: true }), y); await p.waitForTimeout(900); };
const SEC = await ev(() => { window.__wp.measure(); return window.__wp.SEC; });
for (const s of steps) {
  if (s === 'hero') { await scrollTo(0); }
  else if (s.startsWith('rot')) { const k = +(s.slice(3) || 0); await scrollTo(SEC.rotulos.top + (SEC.rotulos.h - H) * ((k + .5) / 10)); await p.waitForTimeout(800); }
  else if (s === 'teste') { await scrollTo(SEC.teste.top); }
  else if (s === 'spray') { await ev(() => window.__wp.sprayOn()); await p.waitForTimeout(2600); }
  else if (s === 'vg') { await scrollTo(SEC.virginia.top + 60); }
  else if (s === 'kit') { await scrollTo(SEC.kit.top); }
  else if (s.startsWith('add:')) { const [, c, id] = s.split(':'); await ev(([c, id]) => window.__wp.addToKit(c, id), [c, id]); await p.waitForTimeout(1400); }
  await p.screenshot({ path: `D:/sites/wepink/_src/test/dbg-${W}-${s.replace(/:/g, '_')}.png` });
}
console.log(errs.slice(0, 20).join('\n') || 'no errors'); await b.close();
