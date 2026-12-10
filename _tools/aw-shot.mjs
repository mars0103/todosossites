// uso: node aw-shot.mjs <d|m> [prefix]  -> out/aw-<prefix>-<d|m>-<n>.png
import { chromium } from 'playwright';
import fs from 'node:fs';
fs.mkdirSync('out', { recursive: true });
const mode = process.argv[2] || 'd', pre = process.argv[3] || 'x';
const [W, H] = mode === 'm' ? [390, 844] : [1440, 900];
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: mode === 'm' ? 2 : 1, hasTouch: mode === 'm' });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 300)); });
await p.goto('http://localhost:5174/applewatch/', { waitUntil: 'load' });
await p.waitForFunction(() => window.__aw && window.__aw.ready, null, { timeout: 30000 });
await p.waitForTimeout(1800);
const shot = async n => { await p.screenshot({ path: `out/aw-${pre}-${mode}-${n}.png` }); };
const ev = (f, a) => p.evaluate(f, a);
await shot('1-modelo');
await ev(() => window.__aw.go(1)); await p.waitForTimeout(1200); await shot('2-caixa');
await ev(() => { const a = window.__aw; a.S.finish = 'ouro-vib'; a.push(); a.render(); }); await p.waitForTimeout(1200); await shot('2b-ouro');
await ev(() => window.__aw.go(2)); await p.waitForTimeout(1300); await shot('3-pulseira');
await ev(() => { const a = window.__aw; a.S.band = 'milan'; a.S.bandColor = 'natural'; a.push(); a.render(); }); await p.waitForTimeout(500); await shot('3b-slide');
await p.waitForTimeout(1800); await shot('3c-milan');
for (const [t, c] of [['sport', 'azul'], ['loop', 'laranja'], ['modern', 'marrom'], ['link', 'natural']]) {
  await ev(([t, c]) => { const a = window.__aw; a.S.band = t; a.S.bandColor = c; a.push({ noSlide: true }); a.render(); }, [t, c]); await p.waitForTimeout(700); await shot('4-' + t);
}
await ev(() => window.__aw.go(3)); await p.waitForTimeout(1200);
for (const f of ['metro', 'explorer', 'modular', 'activity', 'numerals']) {
  await ev(f => { const a = window.__aw; a.S.face = f; a.push(); a.render(); }, f); await p.waitForTimeout(1200); await shot('5-' + f);
}
await ev(() => { const a = window.__aw; a.setModel('ultra4'); a.go(2); }); await p.waitForTimeout(2800); await shot('6-ultra');
for (const [t, c] of [['trail', 'laranja-bege'], ['alpine', 'verde']]) {
  await ev(([t, c]) => { const a = window.__aw; a.S.band = t; a.S.bandColor = c; a.push({ noSlide: true }); a.render(); }, [t, c]); await p.waitForTimeout(800); await shot('6-' + t);
}
await ev(() => { const a = window.__aw; a.setModel('se3'); a.go(4); }); await p.waitForTimeout(2800); await shot('7-se-resumo');
console.log('erros:', errs);
await b.close();
