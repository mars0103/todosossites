import { chromium } from 'playwright';
// uso: node cx-run.mjs <w> <h> <tag> [pontos separados por virgula em 0..1 do scroll] 
const [W,H,tag,pts] = [Number(process.argv[2]||1440),Number(process.argv[3]||900),process.argv[4]||'d',process.argv[5]];
const b = await chromium.launch({ channel:'chrome', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const mobile = W<700;
const ctx = await b.newContext({ viewport:{width:W,height:H}, deviceScaleFactor: mobile?2:1, hasTouch:mobile, isMobile:mobile });
const p = await ctx.newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PE '+e.message)); p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.type()+' '+m.text())}); p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url())});
await p.goto('http://localhost:5174/caixa/'); await p.waitForTimeout(6500);
const info = await p.evaluate(()=>({H:document.documentElement.scrollHeight-innerHeight, hs:document.documentElement.scrollWidth>innerWidth, gl:window.__cx&&window.__cx.usingGL, stops:window.__cx.STOPS.map(s=>[s.id,Math.round(s.y0),Math.round(s.y1)])}));
console.log(JSON.stringify(info));
const ids = (pts||'').split(',').filter(Boolean);
const list = ids.length? ids : ['hero'];
for (const id of list) {
  let y;
  if (id.startsWith('mid:')) { const [,a,b]=id.split(':'); const A=info.stops.find(s=>s[0]===a),B=info.stops.find(s=>s[0]===b); y=Math.round((A[2]+B[1])/2); }
  else if (/^\d/.test(id)) y = Math.round(info.H*Number(id));
  else { const s = info.stops.find(s=>s[0]===id); y = Math.round((s[1]+s[2])/2); }
  await p.evaluate(v=>{ if(window.__cx.lenis) window.__cx.lenis.scrollTo(v,{immediate:true}); else scrollTo(0,v); }, y);
  await p.waitForTimeout(2600);
  await p.screenshot({path:`out/${process.env.PFX||'cxs'}-${tag}-${id.replace(/:/g,'_')}.png`});
}
console.log('ERRS', errs); await b.close();
