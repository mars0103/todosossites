import { chromium } from 'playwright';
const [m='front', out='lab', W='1600', H='1000', extra=''] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome' });
const p = await (await b.newContext({ viewport: { width: +W, height: +H } })).newPage();
p.on('pageerror', e => console.log('PE', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text()); });
await p.goto(`http://localhost:5174/wepink/_src/test/labels.html?m=${m}${extra}`); await p.waitForFunction('window.__done', null, { timeout: 30000 });
await p.screenshot({ path: `D:/sites/wepink/_src/test/${out}.png`, fullPage: true }); await b.close();
