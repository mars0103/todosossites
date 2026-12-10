import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p=await (await b.newContext({ viewport:{width:1920,height:1080}, locale:'pt-BR'})).newPage();
for (const u of ['https://www.wepink.com.br/','https://www.wepink.com.br/vf?map=ft&_q=vf','https://www.wepink.com.br/kits']) {
 await p.goto(u,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(5000);
 const r=await p.evaluate(()=>{ const out=[]; for(const i of document.querySelectorAll('img')) out.push((i.alt||'')+' | '+(i.title||'')+' | '+(i.currentSrc||i.src).slice(-60)); const h=document.documentElement.innerHTML; const m=[...h.matchAll(/.{0,120}virg[ií]nia.{0,120}/gi)].map(x=>x[0]); return {alts:out.filter(s=>/file-manager/.test(s)), m:m.slice(0,15)}; });
 console.log('==',u); console.log(r.alts.join('\n')); console.log(r.m.join('\n---\n'));
}
await b.close();
