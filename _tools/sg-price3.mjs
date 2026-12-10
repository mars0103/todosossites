import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ channel:'chrome' });
const p = await b.newPage({ viewport:{width:1440,height:900} });
await p.goto('https://www.suggar.com.br/busca?busca='+encodeURIComponent('Tanquinho Lavamax Eco 10kg'),{waitUntil:'domcontentloaded',timeout:60000});
await p.waitForTimeout(5000);
const h = await p.evaluate(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.children.length<3&&/Lavamax Eco 10kg Branco/.test(e.textContent));let c=el;for(let i=0;i<6&&c.parentElement;i++)c=c.parentElement;return c.outerHTML.slice(0,4000)});
console.log(h);
await b.close();
