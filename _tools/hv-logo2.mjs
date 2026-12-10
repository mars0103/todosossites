import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, locale:'pt-BR', userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
await p.goto('https://havaianas.com.br/',{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(4000);
const s=await p.evaluate(()=>{ const e=[...document.querySelectorAll('svg#havaianas-logo')].find(x=>x.getAttribute('viewBox')==='0 0 410.000000 145.000000'); return e?e.outerHTML:null; });
fs.mkdirSync('D:/sites/havaianas/img',{recursive:true});
fs.writeFileSync('D:/sites/havaianas/img/logo.svg', s.replace(/ class="[^"]*"/g,'').replace(/ id="[^"]*"/g,'').replace('height="45"','').replace('fill="#FB373C"','fill="currentColor"').replace(/<svg /,'<svg xmlns="http://www.w3.org/2000/svg" '));
console.log(s.length); await b.close();
