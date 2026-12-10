import { chromium } from 'playwright';
const [,, w='1440', h='900', ...ys] = process.argv;
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport:{ width:+w, height:+h } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5173/barbearia/', { waitUntil:'networkidle' });
await p.waitForTimeout(4500);
for (const y of ys) {
  const sel = y.startsWith('#') ? y : null;
  await p.evaluate(v=>{ if(typeof v==='string'&&v[0]==='#'){ const el=document.querySelector(v); window.scrollTo(0, el.getBoundingClientRect().top+scrollY);} else window.scrollTo(0,+v); }, y);
  await p.waitForTimeout(4500);
  await p.screenshot({ path:`D:/sites/_tools/out/bar-${w}-${y.replace('#','')}.png` });
  const info = await p.evaluate(()=>[...document.querySelectorAll('.step')].map(s=>[s.querySelector('.mask>span').style.transform, getComputedStyle(s.querySelector('p')).opacity]));
  console.log(y, JSON.stringify(info));
}
console.log('errs', JSON.stringify(errs));
await b.close();
