import { chromium } from 'playwright';
import fs from 'fs';
// node njr-svg2png.mjs in.svg out.png height  -> renders the SVG crisp with transparent background
const jobs = []; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i += 3) jobs.push([a[i], a[i + 1], +a[i + 2]]);
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 4000, height: 3000 } });
for (const [inp, out, h] of jobs) {
  const svg = fs.readFileSync(inp, 'utf8');
  const url = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
  await p.setContent(`<html><body style="margin:0;background:transparent"><img id="i" src="${url}" style="height:${h}px;display:block"></body></html>`);
  await p.waitForFunction(() => document.getElementById('i').complete);
  const bb = await p.locator('#i').boundingBox();
  await p.locator('#i').screenshot({ path: out, omitBackground: true });
  console.log(out, Math.ceil(bb.width), Math.ceil(bb.height));
}
await b.close();
