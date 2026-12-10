import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: false });
const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
try { await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 45000 }); } catch (e) { console.log('goto', e.message.slice(0, 80)); }
await p.waitForTimeout(6000);
const r = await p.evaluate(() => {
  const out = [];
  document.querySelectorAll('header svg, header img, [class*=logo] svg, [class*=logo] img, img[alt*=ogo], a[href="/"] svg, a[href="/"] img').forEach(e => {
    const bb = e.getBoundingClientRect();
    out.push({ tag: e.tagName, src: e.src || null, w: bb.width, h: bb.height, html: e.tagName === 'svg' ? e.outerHTML.slice(0, 20000) : null });
  });
  return out.slice(0, 6);
});
console.log(JSON.stringify(r.map(x => ({ ...x, html: x.html ? x.html.length : null }))));
const fs = await import('fs');
r.forEach((x, i) => { if (x.html) fs.writeFileSync(`D:/sites/_raw/logos/grab-${i}.svg`, x.html); });
await p.screenshot({ path: 'D:/sites/_raw/logos/grab.png' });
await b.close();
