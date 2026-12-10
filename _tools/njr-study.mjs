import { chromium } from 'playwright';
const out='D:/sites/_tools/njr-ref/';
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
for (const [name,url] of [['jj','https://jjettas.com/'],['lando','https://landonorris.com/']]) {
  const ctx = await b.newContext({viewport:{width:1440,height:900}});
  const p = await ctx.newPage();
  const scripts=[]; p.on('request',r=>{const u=r.url(); if(/\.(js|glb|gltf|woff2?|mp4|webm|ktx2|hdr|riv|json)(\?|$)/.test(u)) scripts.push(r.resourceType()+' '+u.slice(0,160))});
  try { await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000}); } catch(e){console.log(name,'goto',e.message)}
  for (const t of [300,1200,2500,5000]) { await p.waitForTimeout(t===300?300:t-[300,1200,2500,5000][[300,1200,2500,5000].indexOf(t)-1]); await p.screenshot({path:`${out}${name}-load-${t}.png`}); }
  await p.waitForTimeout(3000);
  await p.mouse.move(700,450);
  const H = await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log(name,'scrollHeight',H);
  const info = await p.evaluate(()=>{
    const fonts=[...new Set([...document.querySelectorAll('h1,h2,h3,p,a,span,div')].slice(0,800).map(e=>getComputedStyle(e).fontFamily))].slice(0,12);
    const cs=getComputedStyle(document.body);
    return {title:document.title, fonts, bg:cs.backgroundColor, color:cs.color, canvases:document.querySelectorAll('canvas').length, videos:document.querySelectorAll('video').length, svgs:document.querySelectorAll('svg').length, lenis:!!document.documentElement.className.match(/lenis/), htmlClass:document.documentElement.className, gens:[...document.querySelectorAll('meta[name=generator]')].map(m=>m.content), headings:[...document.querySelectorAll('h1,h2,h3')].slice(0,30).map(h=>h.textContent.trim().replace(/\s+/g,' ').slice(0,80))};
  });
  console.log(JSON.stringify(info,null,1));
  let i=0; const steps=14;
  for (let s=0;s<=steps;s++){
    const y=Math.round((H-900)*s/steps);
    for(let k=0;k<12;k++){ await p.mouse.wheel(0,(y-(await p.evaluate(()=>scrollY)))/6); await p.waitForTimeout(60); }
    await p.waitForTimeout(900);
    await p.screenshot({path:`${out}${name}-s${String(s).padStart(2,'0')}.png`});
  }
  const H2 = await p.evaluate(()=>[document.documentElement.scrollHeight, scrollY]); console.log(name,'after',H2);
  console.log(scripts.slice(0,60).join('\n'));
  await ctx.close();
}
await b.close();
