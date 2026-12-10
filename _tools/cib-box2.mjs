import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', headless:true, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist'] });
const variants = {
  none: '',
  noRays: '#rays{display:none!important}',
  noConf: '#confetti{display:none!important}',
  noPlush: '.box__plush{display:none!important}',
  noReveal: '#reveal{display:none!important}',
  noShelf: '#shelfSlots{display:none!important}',
};
for (const [k, css] of Object.entries(variants)) {
  const res = [];
  for (let r = 0; r < 2; r++) {
    const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
    await p.goto('http://localhost:5174/chinainbox/',{waitUntil:'load'}); await p.waitForTimeout(4300);
    if (css) await p.addStyleTag({ content: css });
    await p.evaluate(()=>window.__lenis.scrollTo(document.querySelector('#caixa').getBoundingClientRect().top+scrollY,{immediate:true,force:true})); await p.waitForTimeout(1500);
    const bb=await (await p.$('#box')).boundingBox();
    await p.evaluate(()=>{window.__long=[];let l=performance.now(),t0=l;const f=t=>{if(t-l>17)window.__long.push([Math.round(t-l),Math.round(t-t0)]);l=t;window.__raf=requestAnimationFrame(f)};window.__raf=requestAnimationFrame(f)});
    await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2); await p.waitForTimeout(2400);
    res.push(JSON.stringify(await p.evaluate(()=>window.__long)));
    await p.context().close();
  }
  console.log(k, res.join(' | '));
}
await b.close();
