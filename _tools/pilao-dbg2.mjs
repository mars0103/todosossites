import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('PE',(e.message)));
p.on('console',m=>console.log(m.type(),m.text().slice(0,600)));
await p.goto('http://localhost:5174/pilao/'); await p.waitForTimeout(4000);
const r = await p.evaluate(async()=>{
  const st=window.__pl.stage; const out=[]; const R=st.renderer;
  const gl=R.getContext(); out.push('lost '+gl.isContextLost());
  const vis=st.rig.children.map(c=>c.visible);
  for(let i=0;i<st.rig.children.length;i++){
    st.rig.children.forEach((c,j)=>c.visible=(i==j));
    try{ R.render(st.scene,st.camera); out.push(i+' ok '+gl.getError()); }catch(e){ out.push(i+' ERR '+e.message); }
  }
  return out;
});
console.log(r.join('\n')); await b.close();
