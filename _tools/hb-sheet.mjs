import { chromium } from 'playwright'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const dir=process.argv[2]; const fl=fs.readdirSync(dir).filter(f=>/\.(png|webp)$/.test(f)).sort();
const html=`<body style="margin:0;background:#444;display:grid;grid-template-columns:repeat(5,300px);gap:4px">`+fl.map(f=>`<figure style="margin:0;position:relative;width:300px;height:230px;background:#2a2a2a"><img src="${pathToFileURL(path.resolve(dir,f)).href}" style="width:300px;height:230px;object-fit:contain"><figcaption style="position:absolute;left:4px;top:4px;color:#fff;background:#000a;font:12px sans-serif;padding:2px 5px">${f}</figcaption></figure>`).join('');
fs.writeFileSync('hb-sheet.html',html);
const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:1520,height:1200}});
await p.goto(pathToFileURL(path.resolve('hb-sheet.html')).href);await p.waitForTimeout(1500);
await p.screenshot({path:'out/hb-sheet.jpg',type:'jpeg',quality:85,fullPage:true});await b.close();
