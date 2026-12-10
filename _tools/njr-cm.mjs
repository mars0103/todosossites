import { chromium } from 'playwright';
// node njr-cm.mjs W H c1,c2,...  -> screenshots of the Camisas pin at kit-progress values c (0..SPAN)
const [W = 1440, H = 900, cs = '0.1,0.53'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: false, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: +W, height: +H } })).newPage();
const errs = [];
p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
p.on('response', r => { if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
await p.goto('http://localhost:5174/neymar/');
await p.waitForFunction(() => window.__njr && window.__njr.ready && window.__njr.loaderEnd, null, { timeout: 60000 });
await p.waitForTimeout(1500);
for (const c of cs.split(',').map(Number)) {
  await p.evaluate(c => { const st = __njr.careerST; const y = st.start + (st.end - st.start) * c / __njr.kitSpan; __njr.lenis.scrollTo(y, { immediate: true, force: true }); __njr.ST.update(); }, c);
  await p.waitForTimeout(1300);
  await p.screenshot({ path: `D:/sites/_tools/njr-tmp/cm-${W}-${c}.png` });
}
console.log(errs.join('\n') || 'no errors');
await b.close();
