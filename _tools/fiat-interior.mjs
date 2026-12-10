import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(8000);
await p.setViewportSize({ width: 1440, height: 900 });
const out = {};
for (const host of ['strada', 'pulse', 'mobi']) {
  const seen = new Set();
  p.on('response', r => { const u = r.url(); if (/content\/dam.*\.(webp|jpg|png)/.test(u) && u.includes(host)) seen.add(u.replace(/https:\/\/[^/]+/, '')); });
  await p.goto(`https://${host}.fiat.com.br/`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(5000);
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 700) { await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(700); }
  const imgs = await p.evaluate(() => [...document.querySelectorAll('img,source,[style*=background]')].map(e => e.currentSrc || e.src || e.srcset || e.getAttribute('style')).filter(Boolean));
  imgs.forEach(u => { const m = String(u).match(/\/content\/dam[^"' ,)]*\.(webp|jpg|png)/g); if (m) m.forEach(x => seen.add(x)); });
  out[host] = [...seen];
  console.log(host, H, out[host].length);
  p.removeAllListeners('response');
}
fs.writeFileSync('fiat-raw/site-imgs.json', JSON.stringify(out, null, 1));
for (const h of Object.keys(out)) console.log(h, out[h].filter(u => /intern|interior|cabine|painel|banco|multim|cockpit|dentro/i.test(u)).join('\n'));
process.exit(0);
