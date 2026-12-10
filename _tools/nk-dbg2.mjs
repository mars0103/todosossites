import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await b.newPage({viewport:{width:1440,height:900}});
await p.goto('http://localhost:5174/nike/index.html'); await p.waitForFunction(()=>window.__nk&&window.__nk.ready); await p.waitForTimeout(3500);
await p.evaluate(()=>{const s=__nk.shoe,o=s.orbit;window.gsap.killTweensOf(o);o.busy=false;o.auto=false;o.ty=o.yaw=-0.6;o.tp=o.pitch=0.45;o.tz=o.zoom=1.25;
 __nk.state.t.txt='MATHEUS 10';s.setEmbroidery({txt:'MATHEUS 10',place:'ambos',thread:'#ff5a12',font:'bloco'});
  });
await p.waitForTimeout(800);await p.locator('#stage').screenshot({path:'out/nike-dbg2.png'});
await b.close();
