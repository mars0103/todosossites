import { chromium } from 'playwright';
// screenshots reference kit pages (study only, not used on the site)
const urls = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: false });
const ctx = await b.newContext({ viewport: { width: 1400, height: 1100 } });
const p = await ctx.newPage();
for (const u of urls) {
  try {
    await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await p.waitForTimeout(4000);
    const name = u.replace(/[^a-z0-9]+/gi, '_').slice(-60);
    await p.screenshot({ path: `D:/sites/_tools/njr-ref/kit_${name}.png` });
    const imgs = await p.evaluate(() => [...document.images].filter(i => i.naturalWidth > 300).map(i => i.src).slice(0, 8));
    console.log(u, '\n  ', imgs.join('\n   '));
  } catch (e) { console.log('FAIL', u, e.message.slice(0, 80)); }
}
await b.close();
