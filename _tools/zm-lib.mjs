import { chromium } from 'playwright';
export async function open({ w = 1440, h = 900, mobile = false, url = 'http://localhost:5174/ze-da-manga/', headless = true } = {}) {
  const b = await chromium.launch({ channel: 'chrome', headless, args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile, locale: 'pt-BR' });
  const p = await ctx.newPage(); const errs = [];
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('requestfailed', r => errs.push('reqfail: ' + r.url()));
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__zm, null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1800);
  return { b, p, errs };
}
