import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('response', r => { if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url()); }); p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (['error','warning'].includes(m.type())) errs.push(m.type()+' '+m.text()); });
await p.goto('http://localhost:5174/neymar/?q=2&lock=1'); await p.waitForTimeout(6000);
await p.screenshot({ path: 'out/neymar-splash.png' });
await p.evaluate(() => document.getElementById('btn-enter').click()); await p.waitForTimeout(4500);
await p.screenshot({ path: 'out/neymar-menu.png' });
console.log(errs.slice(0,20)); await b.close();
