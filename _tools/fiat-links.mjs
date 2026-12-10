import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0];
await p.goto('https://www.fiat.com.br/',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(4000);
const l = await p.evaluate(()=>[...document.querySelectorAll('a')].map(a=>a.innerText.trim().replace(/\n/g,' ')+' | '+a.href).filter(x=>/strada|pulse|mobi|monte|configur/i.test(x)));
console.log([...new Set(l)].join('\n'));
process.exit(0);
