import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.on('pageerror',e=>console.log('PE',e.message));
await p.goto('http://localhost:5174/stanley/',{waitUntil:'load'}); await p.waitForTimeout(4500);
await p.evaluate(()=>{__st.stage.autoOff(); __st.st.body={id:'hydrangea',hex:'#96a8db'}; __st.syncAll();});
await p.click('#steps [data-tab=gravar]'); await p.click('[data-add=text]'); await p.fill('#t-text','Mateus'); await p.waitForTimeout(1500);
const before=await p.evaluate(()=>JSON.stringify(__st.st.layers.map(l=>[l.id,l.u.toFixed(3),l.v.toFixed(3)])));
// o texto fica perto do centro; arrastar
const pos=await p.evaluate(()=>{const s=__st.stage; const L=__st.st.layers.find(l=>l.type==='text'); return [L.u,L.v]});
await p.mouse.move(488,450); await p.mouse.down(); for(let i=1;i<=20;i++){ await p.mouse.move(488+i*4,450+i*3); await p.waitForTimeout(20);} await p.mouse.up(); await p.waitForTimeout(800);
const after=await p.evaluate(()=>JSON.stringify(__st.st.layers.map(l=>[l.id,l.u.toFixed(3),l.v.toFixed(3)])));
console.log(before,'\n',after);
console.log('hash',(await p.evaluate(()=>location.hash)).slice(0,60));
await p.screenshot({path:'out/st-35-drag.png'});
// reload com hash
const h=await p.evaluate(()=>location.hash); await p.waitForTimeout(500);
await p.goto('http://localhost:5174/stanley/'+h,{waitUntil:'load'}); await p.waitForTimeout(4600);
console.log('restored', await p.evaluate(()=>JSON.stringify([__st.st.body.id,__st.st.layers.length])));
await p.screenshot({path:'out/st-36-hash-restored.png'});
await b.close();
