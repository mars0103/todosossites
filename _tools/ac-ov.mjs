import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:5174/anacastela/'); await p.waitForFunction(() => window.__ready); await p.waitForTimeout(2500);
console.log(await p.evaluate(() => { const o = []; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 5 && r.width > 0) o.push(e.tagName + '.' + e.className + ' ' + Math.round(r.right) + ' ' + getComputedStyle(e).position); }); return [document.documentElement.scrollWidth, document.body.scrollWidth, ...o.filter(x=>!/mtrack|^SPAN|^IMG|^I.|ctrack/.test(x)).slice(0,12)]; }));
await b.close();
