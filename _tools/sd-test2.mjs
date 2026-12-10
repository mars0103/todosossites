import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
await p.goto('http://localhost:5174/somdr/'); await p.waitForTimeout(2000);
await p.focus('[data-garment="0"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(2200); await p.screenshot({ path: 'out/somdr-det.png' });
await p.click('text=Costas'); await p.waitForTimeout(1500); await p.screenshot({ path: 'out/somdr-det2.png' });
await p.keyboard.press('Escape'); await p.waitForTimeout(1200); await p.screenshot({ path: 'out/somdr-det3.png' });
console.log(errs); await b.close();
