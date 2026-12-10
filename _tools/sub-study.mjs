import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--disable-blink-features=AutomationControlled'] });
const urls = process.argv.slice(2);
for (const url of urls) {
  const p = await b.newPage({ viewport:{width:1440,height:900} });
  try { const r = await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000}); console.log(url, r.status()); await p.waitForTimeout(5000); } catch(e){ console.log('err',url,String(e).slice(0,150)); }
  const name = url.replace(/[^a-z0-9]/gi,'_').slice(-40);
  await p.screenshot({path:`out/sub/${name}.jpg`,type:'jpeg',quality:70});
  console.log((await p.evaluate(()=>document.title+' | '+document.body.innerText.slice(0,1500))));
  await p.close();
}
await b.close();
