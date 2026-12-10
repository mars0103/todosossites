import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:5174/anacastela/?v=' + Date.now()); await p.waitForFunction(() => window.__ready); await p.waitForTimeout(2500);
const info = await p.evaluate(() => { const s = ScrollTrigger.getAll().find(x => x.pin && x.trigger.id === 'gal'); const t = document.getElementById('galTrack'); return { start: s.start, end: s.end, tw: t.scrollWidth, spacer: s.pin.parentElement.getBoundingClientRect().height, galH: s.pin.getBoundingClientRect().height, bq: document.querySelector('#bqGrid').getBoundingClientRect().top + scrollY }; });
console.log(info);
for (const y of [info.end - 50, info.end + 200, info.end + 600]) { await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(1500); console.log(y, await p.evaluate(() => { const g = document.getElementById('gal').getBoundingClientRect(); return [Math.round(g.top), Math.round(g.bottom), getComputedStyle(document.getElementById('gal')).position, document.getElementById('galTrack').style.transform]; })); }
await b.close();
