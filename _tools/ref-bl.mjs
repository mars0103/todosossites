import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', headless:true });
const ctx = await b.newContext({viewport:{width:1500,height:1000},locale:'pt-BR',deviceScaleFactor:2});
const jobs=[['choc','licor ballena chocolate caramelo 750ml',{x:15,y:470,width:400,height:190}],['coco','ballena licor coco tequila garrafa',{x:10,y:700,width:660,height:200}],['mor','licor ballena morango com tequila 750ml',{x:10,y:250,width:600,height:230}]];
for (const [k,q,clip] of jobs){ const p=await ctx.newPage();
  await p.goto('https://www.bing.com/images/search?q='+encodeURIComponent(q)+(k==='coco'?'&qft=+filterui:imagesize-large':''),{waitUntil:'domcontentloaded'}); await p.waitForTimeout(3500);
  await p.screenshot({path:`out/refz-${k}.png`,clip}); await p.close(); }
await b.close();
