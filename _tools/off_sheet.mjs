// uso: node off_sheet.mjs <lista.json> <prefixo>   (lista: [{code,...}] ; usa cands.json)
import { chromium } from 'playwright';
import fs from 'fs';
const [,, listFile, prefix='sheet', per='40'] = process.argv;
const cands = JSON.parse(fs.readFileSync('out/off/cands.json','utf8'));
const list = JSON.parse(fs.readFileSync(listFile,'utf8'));
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:1600, height:1000 } });
const N = +per;
for (let s=0, n=0; s<list.length; s+=N, n++) {
  const chunk = list.slice(s, s+N);
  const html = `<body style="margin:0;background:#fff;font:11px sans-serif"><div style="display:grid;grid-template-columns:repeat(10,160px);gap:0">${chunk.map(it=>{const c=cands[it.code||it]; return `<div style="width:160px;height:200px;border:1px solid #ddd;padding:2px;overflow:hidden;background:#f4f4f4"><img src="${c.image_front_url}" style="width:156px;height:130px;object-fit:contain;display:block"><b>${it.code||it}</b><br>${(c.brands||'').slice(0,18)}<br>${(c.product_name||'').slice(0,34)}<br>${c.quantity||''}</div>`}).join('')}</div>`;
  fs.writeFileSync(`out/off/${prefix}-${n}.html`, html);
  await p.goto('file:///D:/sites/_tools/out/off/'+`${prefix}-${n}.html`, { waitUntil:'networkidle' });
  await p.waitForTimeout(800);
  await p.screenshot({ path:`out/off/${prefix}-${n}.png`, fullPage:true });
}
await b.close();
