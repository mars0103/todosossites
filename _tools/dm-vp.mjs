import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const errs = [];
const plan = [['arroz-branco'], ['feijao-carioca'], ['bife'], ['couve'], ['farofa', 'ovo'], ['size-M', 'drink-suco']];
const hit = (a, c) => !(a.right <= c.left || a.left >= c.right || a.bottom <= c.top || a.top >= c.bottom);
for (const [W, H, tag] of [[1890, 900, 'w'], [1440, 900, 'd'], [1280, 720, 'k'], [390, 844, 'm']]) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(tag + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(tag + m.text()); });
  await p.goto('http://localhost:5174/dona-maria/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1800);
  for (let i = 0; i < 6; i++) {
    await p.waitForTimeout(900);
    const info = await p.evaluate(() => {
      const R = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width }; };
      const bowls = [...document.querySelectorAll('.bowl')].map(R);
      const other = { card: R(document.querySelector('.card-in')), tray: R(document.getElementById('tray')), logo: R(document.getElementById('logo')) };
      const tags = [...document.querySelectorAll('.bowl .tag')].map(R);
      return { bowls, tags, other };
    });
    const bad = [];
    info.bowls.forEach((r, j) => { for (const k in info.other) if (hit(r, info.other[k])) bad.push(`bowl${j}x${k}`); info.bowls.forEach((r2, j2) => { if (j2 > j && hit(r, r2)) bad.push(`bowl${j}x${j2}`); }); });
    info.tags.forEach((r, j) => { for (const k in info.other) if (hit(r, info.other[k])) bad.push(`tag${j}x${k}`); if (r.left < 0 || r.right > W) bad.push('tag' + j + 'offscreen'); });
    console.log(tag, 'step', i + 1, 'n', info.bowls.length, 'bowl px', Math.round(info.bowls[0].w), bad.join(' '));
    await p.screenshot({ path: `out/dm-vp-${tag}-${i + 1}.png` });
    for (const id of plan[i]) { await p.evaluate((x) => window.__dm.choose(x), id); await p.waitForTimeout(i === 5 ? 300 : 3400); }
  }
  await ctx.close();
}
console.log(errs); await b.close();
