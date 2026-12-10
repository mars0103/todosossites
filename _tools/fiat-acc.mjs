import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.connectOverCDP('http://localhost:9341');
const p = b.contexts()[0].pages()[0];
await p.goto('https://strada.fiat.com.br/monte.html#versao',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(5000);
const j = await p.evaluate(async()=>{const r=await fetch('https://part-service.k8s.fcalatam.com.br/accessory?market=pt-BR&brand=fiat&allAccessories=true&mvsCode=281AJP1&year=2027');return await r.text()});
fs.writeFileSync('fiat-raw/acc-281AJP1.json',j);
console.log(j.length, j.slice(0,2500));
// also html
const html = await p.content(); fs.writeFileSync('fiat-raw/strada-monte.html',html);
process.exit(0);
