import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(8000);
const cfg = { strada: 7, pulse: 4, mobi: 2 };
const out = {};
for (const [host, n] of Object.entries(cfg)) {
  out[host] = [];
  for (let i = 0; i < n; i++) {
    await p.goto(`https://${host}.fiat.com.br/monte.html?z=${Math.random()}#versao`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(5000);
    const v = p.getByText('voltar', { exact: true });
    if (await v.count()) { await v.first().click({ force: true }).catch(() => {}); await p.waitForTimeout(1200); }
    await p.locator('.car-details-card').filter({ hasText: 'Mais detalhes' }).nth(i).click({ force: true });
    await p.waitForTimeout(800);
    let ok = false; for (let k = 0; k < 5 && !ok; k++) { await p.locator('button.next-button').first().click({ force: true }); await p.waitForTimeout(2600); ok = await p.evaluate(() => /3\. Escolha os\s+KIT OPCIONAIS/.test(document.body.innerText)); }
    if (!ok) { out[host].push([]); continue; }
    const cards = p.locator('.car-details-card').filter({hasText:'Mais detalhes'});
    const cn = await cards.count();
    const kits = [];
    for (let c = 0; c < cn; c++) {
      const card = cards.nth(c);
      const name = (await card.innerText()).split('\n')[0].trim();
      await card.getByText('Mais detalhes').first().click({ force: true }).catch(() => {});
      await p.waitForTimeout(1500);
      if (i === 3 && host === 'strada') await p.screenshot({ path: 'out/fiat-kitdetail.png' });
      const txt = await p.evaluate(() => { const t = document.body.innerText; const k = t.indexOf('Voltar'); const e = t.indexOf('Seu carro', k); return k >= 0 ? t.slice(k + 6, e > 0 ? e : k + 1500) : null; });
      kits.push({ name, txt });
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      const x = p.locator('[class*=close]').first();
      if (await x.count()) await x.click({ force: true }).catch(() => {});
      await p.waitForTimeout(400);
    }
    out[host].push(kits);
    console.log(host, i, JSON.stringify(kits).slice(0, 400));
  }
}
fs.writeFileSync('fiat-raw/kitdetails.json', JSON.stringify(out, null, 1));
process.exit(0);

