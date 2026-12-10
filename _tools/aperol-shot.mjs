import { chromium } from 'playwright';
const args = process.argv.slice(2);
const mode = args[0] || 'basic';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const mobile = mode.startsWith('mobile');
const p = await b.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: +(process.env.VW||1280), height: +(process.env.VH||720) }, deviceScaleFactor: 1, hasTouch: mobile });
const errs = [];
p.on('pageerror', e => { errs.push('PE ' + e.message); });
p.on('console', m => { if (m.type() === 'error' || m.type()==='warning') errs.push(m.type()+' ' + m.text().slice(0, 300)); });
await p.goto('http://localhost:5174/aperol/?noadapt=1' + (process.env.Q||'') + (mobile ? '&mobile=1' : ''), { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => document.getElementById('pre') && getComputedStyle(document.getElementById('pre')).display === 'none', null, { timeout: 120000 }).catch(e => errs.push('preloader timeout'));
await p.waitForTimeout(2500);
const shots = JSON.parse(args[1] || '[]'); // [[name,p,extra]]
const pre = mobile ? 'aperol-m-' : 'aperol-';
for (const [name, pv, js] of shots) {
  await p.evaluate(v => window.__go(v), pv);
  if (js) await p.evaluate(js);
  await p.waitForTimeout(3800);
  await p.screenshot({ path: `out/${pre}${name}.png` });
  console.log('shot', name);
}
console.log('ERRS', JSON.stringify(errs.slice(0, 20), null, 1));
await b.close();
