import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:5174/dona-maria/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(800);
await p.evaluate(async () => { await window.__dm.surprise(); await window.__dm.finalize(); });
await p.waitForTimeout(500); console.log(await p.evaluate(() => JSON.stringify(window.__dm.state)), errs);
await b.close();
