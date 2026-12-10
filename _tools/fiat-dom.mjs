import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(6000);
await p.goto(process.argv[2],{waitUntil:'domcontentloaded'}); await p.waitForTimeout(6000);
const v=p.getByText('voltar',{exact:true}); if(await v.count()){await v.first().click({force:true}).catch(()=>{});await p.waitForTimeout(1500)}
const out = await p.evaluate(()=>{
  const el=[...document.querySelectorAll('*')].filter(e=>/^STRADA VOLCANO CABINE DUPLA 1.3 FLEX|^PULSE|^MOBI/i.test(e.innerText||'')&&e.children.length<6&&e.innerText.length<80);
  return el.slice(0,4).map(e=>{let s='';let n=e;for(let i=0;i<6&&n;i++){s+=n.tagName+'.'+(n.className||'').toString().slice(0,60)+' > ';n=n.parentElement}return e.innerText.replace(/\n/g,'/')+' :: '+s});
});
console.log(out.join('\n'));
process.exit(0);
