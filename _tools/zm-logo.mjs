import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
import { sealFile } from '../ze-da-manga/js/brand.js';
writeFileSync('D:/sites/ze-da-manga/assets/logo.svg', sealFile());
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:660,height:520}});
await p.goto('http://localhost:5174/ze-da-manga/_t.html'); await p.waitForTimeout(400); await p.screenshot({path:'out/zm-logo.png'}); await b.close();
