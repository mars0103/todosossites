import { chromium } from 'playwright';
import fs from 'fs';
const js = fs.readFileSync('D:/sites/ifood/js/products.js','utf8').replace(/^[\s\S]*?export const PRODUCTS = /,'').replace(/;\s*$/,'');
const P = JSON.parse(js);
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{ width:1700, height:1000 } });
const N=30;
for (let s=0,n=0;s<P.length;s+=N,n++){
 const html=`<body style="margin:0;background:#c9a;font:11px sans-serif"><div style="display:grid;grid-template-columns:repeat(10,168px)">${P.slice(s,s+N).map(x=>`<div style="height:250px;padding:3px;background:linear-gradient(135deg,#e8b6c0,#f4dde2);border:1px solid #fff"><img src="file:///D:/sites/ifood/${x.img}" style="width:160px;height:200px;object-fit:contain;display:block"><b>${x.id}</b> ${x.rect?'rect':'slab'}<br>${x.name.slice(0,26)}</div>`).join('')}</div>`;
 fs.writeFileSync(`out/off/wp-${n}.html`,html);
 await p.goto(`file:///D:/sites/_tools/out/off/wp-${n}.html`,{waitUntil:'networkidle'}); await p.waitForTimeout(500);
 await p.screenshot({path:`out/off/wp-${n}.png`,fullPage:true});
}
await b.close();
