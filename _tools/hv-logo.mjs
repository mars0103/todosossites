import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, locale:'pt-BR', userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
await p.goto('https://havaianas.com.br/',{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(4000);
const r=await p.evaluate(()=>{ const out=[]; document.querySelectorAll('header a, .header a').forEach(a=>{ const im=a.querySelector('img,svg'); if(im&&a.getAttribute('href')&&/^(\/|https:\/\/havaianas.com.br\/?)$/.test(a.getAttribute('href'))) out.push(im.tagName+'|'+(im.src||'')+'|'+(im.tagName==='svg'?im.outerHTML.slice(0,3000):'')); }); return out; });
console.log(r.map(x=>x.slice(0,3200)).join('\n----\n'));
await b.close();
