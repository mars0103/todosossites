import { chromium } from 'playwright';
import fs from 'node:fs';
const ctx = await chromium.launchPersistentContext('D:\sites\_tools\chrome-prof-stanley',{channel:'chrome',headless:false,viewport:{width:1440,height:900},args:['--remote-debugging-port=9347']});
const p = ctx.pages()[0]||await ctx.newPage();
for (const [name,url] of [['home','https://www.stanley1913.com.br/'],['bf','https://www.stanley1913.com.br/pages/black-friday']]) {
  try{ await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000}); await p.waitForTimeout(5000);}catch(e){console.log('err',e.message.slice(0,80))}
  for(let i=0;i<4;i++){await p.evaluate(v=>window.scrollTo(0,v),i*800);await p.waitForTimeout(1200);await p.screenshot({path:`out/st-ref-${name}-${i}.jpg`,type:'jpeg',quality:70});}
  const info = await p.evaluate(()=>{
    const cols={};document.querySelectorAll('body *').forEach(e=>{const s=getComputedStyle(e);for(const k of ['color','backgroundColor']){const v=s[k];if(v&&v!=='rgba(0, 0, 0, 0)')cols[v]=(cols[v]||0)+1}});
    const fams=new Set();document.querySelectorAll('body *').forEach(e=>fams.add(getComputedStyle(e).fontFamily.split(',')[0]));
    const imgs=[...document.querySelectorAll('img')].filter(i=>/logo/i.test(i.src+i.alt+i.className)).map(i=>i.src);
    const svgs=[...document.querySelectorAll('header svg, .header svg')].slice(0,3).map(s=>s.outerHTML.slice(0,3000));
    return {cols:Object.entries(cols).sort((a,b)=>b[1]-a[1]).slice(0,12),fams:[...fams],imgs,svgs,fonts:[...document.fonts].map(f=>f.family+' '+f.weight)};
  });
  console.log(name,JSON.stringify(info,null,1).slice(0,6000));
}
await ctx.close();
