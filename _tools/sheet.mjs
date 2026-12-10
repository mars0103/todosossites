import { chromium } from 'playwright'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const fl=fs.readdirSync('figma-imgs').filter(f=>/^n\d+\./.test(f)).sort();
const html=`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(5,300px);gap:4px">`+fl.map(f=>`<figure style="margin:0;position:relative;width:300px;height:300px;background:#333"><img src="${pathToFileURL(path.resolve('figma-imgs',f)).href}" style="width:300px;height:300px;object-fit:contain"><figcaption style="position:absolute;left:4px;top:4px;color:#fff;background:#000a;font:12px sans-serif;padding:2px 5px">${f}</figcaption></figure>`).join('');
fs.writeFileSync('figma-imgs/_sheet.html',html);
const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:1520,height:920}});
await p.goto(pathToFileURL(path.resolve('figma-imgs/_sheet.html')).href);await p.waitForTimeout(1500);
await p.screenshot({path:'figma-imgs/_sheet.jpg',type:'jpeg',quality:85});await b.close();
