import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 900, height: 560 } });
await p.goto('http://localhost:5174/suggar/assets/brand/texture-s.svg');
await p.evaluate(() => document.documentElement.style.background = '#003A78');
await p.screenshot({ path: process.argv[2] });
await b.close();
