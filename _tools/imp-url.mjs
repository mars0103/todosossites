// screenshot de uma url: node imp-url.mjs <url> <out.png> [w] [h]
import { chromium } from 'playwright';
const [url, out, W = 1000, H = 900] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome' });
const p = await (await b.newContext({ viewport: { width: +W, height: +H } })).newPage();
await p.goto(url); await p.waitForTimeout(800);
await p.screenshot({ path: out }); await b.close();
