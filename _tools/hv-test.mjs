import { chromium } from 'playwright';
const [,, w='1440', h='900', tag='a'] = process.argv;
const b = await chromium.launch({ channel:'chrome' });
const p = await (await b.newContext({ viewport:{ width:+w, height:+h } })).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,150))});
await p.goto('http://127.0.0.1:5174/havaianas/',{waitUntil:'domcontentloaded'});
const sh = n => p.screenshot({path:`out/hv-${tag}-${n}.png`});
await p.waitForTimeout(700); await sh('0-splash');
await p.waitForFunction('window.__hv',{timeout:30000}); await p.waitForTimeout(4200); await sh('1-hero');
await p.evaluate(()=>document.querySelector('#loja').scrollIntoView()); await p.waitForTimeout(1600); await sh('2-loja');
await p.evaluate(()=>window.scrollTo(0,document.querySelector('.lab').getBoundingClientRect().top+scrollY-100)); await p.waitForTimeout(1500); await sh('3-studio');
// arrastar pins
const stage=await p.locator('#stage').boundingBox();
const slots=p.locator('.slot'); 
for (const [i,dx,dy] of [[0,.36,.32],[2,.62,.30],[5,.40,.45],[8,.58,.46]]) { const s=await slots.nth(i).boundingBox(); await p.mouse.move(s.x+s.width/2,s.y+s.height/2); await p.mouse.down(); await p.mouse.move(s.x+s.width/2+30,s.y+s.height/2+10,{steps:3}); await p.mouse.move(stage.x+stage.width*dx,stage.y+stage.height*dy,{steps:12}); await p.mouse.up(); await p.waitForTimeout(500); }
await p.click('#trayTabs button:text-is("charms")'); await p.waitForTimeout(500); await p.click('.slot >> nth=1'); await p.waitForTimeout(600);
await sh('4-montado');
await p.click('#pfloat [data-a=rot-r]'); await p.waitForTimeout(500);
await p.click('.swatches .sw >> nth=3'); await p.waitForTimeout(900); await sh('5-outra-cor');
await p.click('#sizes button >> nth=3'); await p.click('#addBtn'); await p.waitForTimeout(1200); await sh('6-sacola');
console.log('pins',await p.evaluate(()=>window.__hv.S.placed.length),'cart',await p.evaluate(()=>window.__hv.S.cart.length));
console.log('erros',JSON.stringify(errs.slice(0,6)),'hscroll',await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
await b.close();
