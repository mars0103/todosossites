import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(8000);
const seen=new Set();
p.on('response', r => { const u = r.url(); if (/\.(webp|jpg|png)/.test(u) && /fiat/.test(u)) seen.add(u); });
await p.goto('https://strada.fiat.com.br/', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(5000);
const H = await p.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < H; y += 600) { await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(600); }
console.log([...seen].filter(u=>!/products|logo|icon|selo/.test(u)).map(u=>u.replace(/https:\/\/[^/]+\/content\/dam\/fiat\//,'')).join('\n'));
process.exit(0);
