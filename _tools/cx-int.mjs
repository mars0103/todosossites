import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5174/caixa/'); await p.waitForTimeout(6500);
const rect=()=>p.evaluate(()=>{const r=document.getElementById('cardhit').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,on:document.getElementById('cardhit').classList.contains('on')}});
let r=await rect(); console.log('hero hit',r);
// arrastar
await p.mouse.move(r.x,r.y); await p.mouse.down(); for(let i=1;i<=12;i++){await p.mouse.move(r.x+i*14,r.y+i*2);await p.waitForTimeout(30)} await p.mouse.up();
await p.waitForTimeout(300); console.log('yaw',await p.evaluate(()=>window.__cx.S.userYaw)); await p.screenshot({path:'out/cxs-int-drag.png'});
await p.waitForTimeout(4500); console.log('yaw after settle',await p.evaluate(()=>window.__cx.S.userYaw));
// clique = virar
r=await rect(); await p.mouse.click(r.x,r.y); await p.waitForTimeout(1500); console.log('flip',await p.evaluate(()=>window.__cx.S.flip)); await p.screenshot({path:'out/cxs-int-flip.png'});
await p.mouse.click(r.x,r.y); await p.waitForTimeout(1300);
// peça o seu
await p.evaluate(()=>{const s=window.__cx.STOPS.find(s=>s.id==='peca');window.__cx.lenis.scrollTo(document.getElementById('cfg').getBoundingClientRect().top+scrollY-560,{immediate:true})});
await p.waitForTimeout(2500);
await p.fill('#nm','Matheus Silva'); await p.click('#sw button:nth-child(3)'); await p.waitForTimeout(1800);
await p.screenshot({path:'out/cxs-int-peca.png'});
await p.click('#flip'); await p.waitForTimeout(1500); await p.screenshot({path:'out/cxs-int-peca-verso.png'});
await p.click('#open'); await p.waitForTimeout(500); console.log('toast',await p.textContent('#toast'));
await p.click('#credBtn'); await p.waitForTimeout(500); await p.screenshot({path:'out/cxs-int-credits.png'}); await p.click('#credClose');
console.log('hscroll',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
console.log('ERRS',errs); await b.close();
