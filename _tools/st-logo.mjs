import { chromium } from 'playwright';
import fs from 'node:fs';
const ctx = await chromium.launchPersistentContext('D:\sites\_tools\chrome-prof-stanley',{channel:'chrome',headless:false,args:['--remote-debugging-port=9347']});
const p = ctx.pages()[0]||await ctx.newPage();
await p.goto('https://www.stanley1913.com.br/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4000);
const r=await p.evaluate(()=>{const o={};for(const id of ['logo-full','logo-bear']){const s=document.getElementById(id);o[id]=s?s.outerHTML:null}return o});
fs.writeFileSync('st-raw/logos.json',JSON.stringify(r,null,1));console.log(Object.entries(r).map(([k,v])=>k+' '+(v&&v.length)));
await ctx.close();
