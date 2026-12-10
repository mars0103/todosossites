import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:1440, height:900 }, userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' })).newPage();
await p.goto('https://www.coca-cola.com/br/pt/offerings/futebol-conmebol-26',{waitUntil:'domcontentloaded', timeout:60000});
await p.waitForTimeout(6000);
try { await p.click('#onetrust-accept-btn-handler',{timeout:3000}); } catch(e){}
await p.waitForTimeout(1500);
const H = await p.evaluate(()=>document.documentElement.scrollHeight); console.log('altura',H);
let n=0; for (let y=0;y<Math.min(H,4600);y+=800){ await p.evaluate(v=>window.scrollTo(0,v),y); await p.waitForTimeout(1300); await p.screenshot({path:`out/ref/s${n++}.png`}); }
const fonts = await p.evaluate(()=>{const o={}; for(const s of ['h1','h2','h3','p','a','button','nav']){const e=document.querySelector(s); if(e){const c=getComputedStyle(e); o[s]=[c.fontFamily.slice(0,60),c.fontSize,c.fontWeight,c.textTransform,c.letterSpacing,c.color]}} return o});
console.log(JSON.stringify(fonts,null,1));
await b.close();
