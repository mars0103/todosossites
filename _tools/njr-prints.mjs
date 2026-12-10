import { chromium } from 'playwright';
const W=+process.argv[2]||1440,H=+process.argv[3]||900, only=process.argv[4]&&process.argv[4]!=='-'?process.argv[4]:null;
const out = process.argv[5] || 'D:/sites/neymar/prints/';
const b = await chromium.launch({ channel:'chrome', headless:false, args:['--use-angle=d3d11','--enable-gpu-rasterization','--ignore-gpu-blocklist',`--window-size=${W+20},${H+140}`] });
const p = await (await b.newContext({viewport:{width:W,height:H}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+' '+m.text().slice(0,300))});
p.on('requestfailed',r=>errs.push('REQFAIL '+r.url()));
p.on('response',r=>{ if(r.status()>=400) errs.push('HTTP '+r.status()+' '+r.url()); });
await p.goto('http://localhost:5174/neymar/',{waitUntil:'commit'});
const shot = async (n,name)=>{ if(only && !only.split(',').includes(n)) return; await p.screenshot({path:`${out}${W}-${n}-${name}.png`}); console.log('shot',n,name); };
await p.waitForTimeout(1300); await shot('01','loader');
await p.waitForTimeout(4600); await shot('02','hero');
const go = async (y, wait=1600)=>{ if(typeof y==='string') y=await p.evaluate(y); await p.evaluate(y=>{__njr.lenis.scrollTo(y,{immediate:true,force:true});}, y); await p.waitForTimeout(wait); return y; };
const top = sel => `(()=>{const e=document.querySelector('${sel}');return e.getBoundingClientRect().top+scrollY})()`;
const st = async k => p.evaluate(k=>({s:__njr[k].start,e:__njr[k].end}),k);
const burst = (k)=>p.evaluate(k=>__njr.iris.freeze(2.4+.15*k+.07),k);
await burst(2); await p.waitForTimeout(300); await shot('03','hero-iris');
await go(`innerHeight*.45`,1500); await burst(4); await p.waitForTimeout(300); await shot('04','hero-zoom');
await p.evaluate(()=>__njr.iris.freeze(null));
await go(`innerHeight*.9`); await shot('05','hero-blade');
const L = await st('lancesST');
for (const [i,f] of [[6,0],[7,.28],[8,.6],[9,1]]) { await go(L.s+(L.e-L.s)*f,1700); await shot('0'+i,'lances-'+Math.round(f*100)); }
const M = await st('mfST');
await go(M.s+(M.e-M.s)*.45,1500); await shot('10','manifesto');
await go(M.e,1500); await shot('11','manifesto-fotos');
const C = await st('careerST'); const SPAN = await p.evaluate(()=>__njr.kitSpan);
const names=['santos-2011','barcelona-2014-15','psg-2017-18','al-hilal-2023-24','santos-2025','selecao-2022'];
for (let i=0;i<6;i++){ await go(C.s+(C.e-C.s)*((i+.1)/SPAN),1900); await shot(String(12+i),'camisas-'+names[i]); }
await go(C.s+(C.e-C.s)*(2.53/SPAN),1900); await shot('18','camisas-costas');
await go(`${top("#instituto")}+innerHeight*.22`,2200); await shot('19','instituto');
await go(`${top('#selecao')}-innerHeight*.12`,2200); await shot('20','selecao');
const total = await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
await go(`${top('#foot')}+innerHeight*.05`,2200); await shot('21','footer-collage');
await go(total,2400); await shot('22','footer');
if(!only || only.split(',').includes('23')){ await p.click('#creditsLink'); await p.waitForTimeout(900); await shot('23','creditos'); await p.keyboard.press('Escape'); await p.waitForTimeout(600); }
if(!only || only.split(',').includes('24')){ await p.click('#burger'); await p.waitForTimeout(2600); await shot('24','menu'); await p.click('#burger'); await p.waitForTimeout(800); }
console.log('errors:', errs.length? errs.join('\n') : 'none'); await b.close();
