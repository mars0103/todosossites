import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,500)));
await p.goto('http://localhost:5174/gillette/index.html'); await p.waitForFunction(()=>window.__gil&&window.__gil.ready);
const r = await p.evaluate(()=>{ const g=window.__gil, h=g.head; const T=h.group.position.constructor; const ex=new T(1,0,0), ey=new T(0,-1,0);
 const hit={u:0.4,v:0.5}; h.newStroke(); const res=h.stampRazor(hit,ex,ey,{hw:0.18,hl:0.03,eff:0.9,floor:0,irr:1,against:false,speed:1,clog:0,sens:1,comfort:1});
 let minx=1e9,maxx=-1,miny=1e9,maxy=-1,n=0; const A=h.maskA; for(let i=0;i<1024*512;i++){ if(A[i*4]<255){ const x=i%1024,y=(i/1024)|0; minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y);n++; } }
 // len map and trim at a cut texel
 const idx=((miny+maxy)>>1)*1024+((minx+maxx)>>1);
 // uv of nearest strand? print sample first strand values
 const st=h.beard.at; const k=0; 
 return {res,minx,maxx,miny,maxy,n,lm:h.lenMap[idx],tr:A[idx*4], strand0:[...st.p.array.slice(0,4)], uv0:[...st.uv.array.slice(0,4)], cnt:h.beard.geo.instanceCount, hairU:Object.keys(h.hairMat.uniforms).join(',')}; });
console.log(JSON.stringify(r)); await b.close();
