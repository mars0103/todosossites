import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path';
const b = await chromium.launch({ channel:'chrome', headless:false });
const ctx = await b.newContext({viewport:{width:1440,height:900}});
const p = await ctx.newPage();
const fonts=new Set(), css=new Set();
p.on('response',r=>{const u=r.url(); if(/\.(woff2?|ttf|otf)(\?|$)/i.test(u)) fonts.add(u); if(/\.css(\?|$)/.test(u)) css.add(u)});
await p.goto('https://www.subway.com.br/cardapio',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(4000);
for(let i=0;i<14;i++){await p.mouse.wheel(0,600);await p.waitForTimeout(300)}
const info=await p.evaluate(()=>{const cols={},fam={};document.querySelectorAll('*').forEach(e=>{const s=getComputedStyle(e);fam[s.fontFamily]=(fam[s.fontFamily]||0)+1;for(const k of ['color','backgroundColor','borderColor']){const v=s[k];if(v&&!/rgba\(0, 0, 0, 0\)/.test(v))cols[v]=(cols[v]||0)+1}});
 return {fam,cols:Object.entries(cols).sort((a,b)=>b[1]-a[1]).slice(0,20),faces:[...document.fonts].map(f=>f.family+' '+f.weight+' '+f.status)}});
console.log(JSON.stringify(info,null,1)); console.log([...fonts].join('\n'));
const cssTxt=[]; for(const u of css){ try{cssTxt.push(await (await ctx.request.get(u)).text())}catch{} }
const all=cssTxt.join('\n'); fs.writeFileSync('out/sub/site.css',all);
console.log([...new Set(all.match(/#[0-9a-fA-F]{6}\b/g)||[])].slice(0,60).join(' '));
const out='D:/sites/subway/assets/site/'; 
const urls=[...new Set([...fs.readFileSync('out/sub/imgs.txt','utf8').split('\n'),...fs.readFileSync('out/sub/imgs2.txt','utf8').split('\n')])].filter(u=>u&&!/cookielaw/.test(u));
let n=0;
for(const u of [...urls,...fonts]){ try{ const r=await ctx.request.get(u); if(!r.ok()) continue; const nm=decodeURIComponent(u.split('/').pop().split('?')[0]).replace(/\.(\w+)\..*(\.\w+)$/,'$1$2'); fs.writeFileSync(out+nm, await r.body()); n++ }catch(e){console.log('fail',u.slice(-50))} }
console.log('saved',n);
await b.close();
