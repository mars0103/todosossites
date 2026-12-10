import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:5174/somdr/?v=' + Date.now()); await p.waitForTimeout(2500);
await p.focus('[data-garment="1"]'); await p.waitForTimeout(1800); await p.screenshot({ path: 'out/somdr-fin-1.png' });
await p.keyboard.press('Enter'); await p.waitForTimeout(2200); await p.click('text=Costas'); await p.waitForTimeout(1600); await p.screenshot({ path: 'out/somdr-fin-2.png' });
await b.close();
