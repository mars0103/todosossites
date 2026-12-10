import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel: 'chrome' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('http://127.0.0.1:5191/fiat/'); await p.waitForFunction(() => !document.body.classList.contains('is-loading')); await p.waitForTimeout(1500);
await p.evaluate(() => __fiat.pickModel('pulse')); await p.waitForTimeout(3500);
const urls = await p.evaluate(async () => {
  const st = await FiatStickers.add(__fiat.tt, 'pulse', '7094860'); st.a = 1;
  const L = FiatStickers._dbg.getLayer('pulse', '7094860', 28);
  const mk = FiatStickers._dbg.masks.pulse.f[28].mask;
  const out = [];
  for (const [cv, name] of [[L, 'layer'], [mk, 'mask']]) {
    const c = document.createElement('canvas'); c.width = 500; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#7ad'; x.fillRect(0, 0, 500, 160);
    x.imageSmoothingEnabled = false; x.drawImage(cv, 20, 85, 125, 40, 0, 0, 500, 160); out.push(c.toDataURL('image/png'));
  }
  return out;
});
urls.forEach((u, i) => fs.writeFileSync(`out/fiat-stk-dbg${i}.png`, Buffer.from(u.split(',')[1], 'base64')));
await b.close();
