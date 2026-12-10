import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', headless:false });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const fonts=[]; p.on('response',async r=>{ if(r.request().resourceType()==='stylesheet'){ try{const t=await r.text(); const m=t.match(/@font-face\{[^}]*\}/g)||[]; fonts.push(...m.map(x=>x.slice(0,300)));}catch(e){} }});
await p.goto('https://jjettas.com/',{waitUntil:'networkidle',timeout:90000});
await p.waitForTimeout(4000);
console.log(fonts.join('\n'));
const info = await p.evaluate(()=>{
  const pick = sel=>[...document.querySelectorAll(sel)].slice(0,6).map(e=>{const c=getComputedStyle(e);return `${e.tagName}.${(e.className+'').slice(0,40)} | ${c.fontFamily.slice(0,40)} ${c.fontSize} w${c.fontWeight} ls${c.letterSpacing} lh${c.lineHeight} tt${c.textTransform} col${c.color} | ${e.textContent.trim().slice(0,50)}`});
  return {h:pick('h1,h2,h3'), p:pick('p'), a:pick('a,button'), varsettings:[...document.querySelectorAll('h1,h2,h3')].slice(0,6).map(e=>getComputedStyle(e).fontVariationSettings+' '+getComputedStyle(e).fontStretch), bodybg:getComputedStyle(document.body).backgroundColor, cssvars:[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(e){return []}}).filter(r=>r.selectorText===':root').map(r=>r.cssText.slice(0,1500))};
});
console.log(JSON.stringify(info,null,1));
// footer + late sections
const H=await p.evaluate(()=>document.documentElement.scrollHeight);
for (const f of [0.80,0.86,0.92,1.0]) { const y=(H-900)*f; for(let k=0;k<10;k++){await p.mouse.wheel(0,(y-await p.evaluate(()=>scrollY))/5);await p.waitForTimeout(70);} await p.waitForTimeout(1500); await p.screenshot({path:`njr-ref/jj-end-${Math.round(f*100)}.png`}); }
// menu
await p.click('button[aria-label*="enu" i], [class*=menu] button, header button').catch(()=>{});
await p.waitForTimeout(1500); await p.screenshot({path:'njr-ref/jj-menu.png'});
await b.close();
