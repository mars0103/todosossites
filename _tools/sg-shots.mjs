// node sg-shots.mjs 1440 900 [tag]
import { chromium } from 'playwright';
import fs from 'node:fs';
const W = +process.argv[2] || 1440, H = +process.argv[3] || 900, tag = process.argv[4] || `${W}`;
const OUT = 'D:/sites/suggar/prints';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, acceptDownloads: true });
const p = await ctx.newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('requestfailed', r => errs.push('reqfail: ' + r.url()));
p.on('response', r => { if (r.status() >= 400) errs.push('http ' + r.status() + ' ' + r.url()); });
const wait = ms => p.waitForTimeout(ms);
const shot = async n => { await p.screenshot({ path: `${OUT}/${tag}-${n}.png` }); console.log('shot', n); };
const ev = (s) => p.evaluate(s);

await p.goto('http://localhost:5174/suggar/', { waitUntil: 'domcontentloaded' });
await wait(1500); await shot('00-splash');
await wait(2100); await p.click('#shSkip'); await wait(2700); await shot('01-empty-scene');
const resetFps = () => ev('__stage.frameTimes.length = 0');
const fps = async label => { const s = await ev('__stage.fpsStats()'); console.log('FPS', label, JSON.stringify(s)); return s; };
await resetFps(); await wait(3000); await fps('idle-overview');

// fogão
await resetFps();
await ev("__app.focusSlot('cooker')"); await wait(650); await shot('02a-camera-flying-to-cooker');
await wait(1300); await shot('02b-zoom-cooker-empty');
await ev("__app.chooseFamily('cooker','neo')"); await wait(380); await shot('03a-cooker-dropping');
await wait(1500); await shot('03b-cooker-placed');
await ev("__app.update('cooker',{size:'5'})"); await wait(330); await shot('04a-variant-switch-wipe');
await wait(1100); await ev("__app.update('cooker',{color:'prix'})"); await wait(1300); await shot('04b-variant-5bocas-prix');
await fps('cooker-sequence');
// depurador
await resetFps();
await ev("__app.focusSlot('hood')"); await wait(1900); await shot('05a-zoom-hood-empty');
await ev("__app.chooseFamily('hood','dth')"); await wait(1700);
await ev("__app.update('hood',{size:'80'})"); await wait(1200); await shot('05b-hood-placed');
await p.click('[data-act=hood]'); await wait(1800); await shot('05c-hood-light-on');
await fps('hood-sequence');
// forno
await ev("__app.focusSlot('oven')"); await wait(1900); await shot('06a-zoom-oven-empty');
await ev("__app.chooseFamily('oven','fe')"); await wait(1600);
await ev("__app.update('oven',{size:'60'})"); await wait(1200);
await p.click('[data-act=oven]'); await wait(1200); await shot('06b-oven-placed-on');
// tanquinho
await resetFps();
await ev("__app.focusSlot('tanq')"); await wait(1900); await shot('07a-zoom-tanq-empty');
await ev("__app.chooseFamily('tanq','le')"); await wait(450); await shot('07b-tanq-dropping');
await wait(2600); await shot('07c-timer-opened');
await ev("__app.timer.setMode('intenso')"); await wait(700);
await p.click('#tRun'); await wait(2600); await shot('08a-timer-com-molho-running');
await wait(3500); await shot('08b-timer-molho-phase');
await ev("__app.timer.stop(); __app.timer.setMode('sem')"); await wait(700);
await p.click('#tRun'); await wait(1500); await shot('08c-timer-sem-molho');
await fps('tanq-timer-sequence');
await ev("__app.closeTimer(false)"); await wait(1300); await shot('09-tanq-placed-panel');
// carrinho
await p.click('#btnCart'); await wait(1000); await shot('10-cart');
await p.click('#cartClose'); await wait(400);
// visão geral com tudo
await ev("__app.overview()"); await wait(2000); await shot('11-overview-complete');
// resumo
await resetFps();
await ev("__app.enterSummary()"); await wait(2400); await shot('12-final-summary');
await fps('summary');
const dl = p.waitForEvent('download', { timeout: 15000 }).catch(() => null);
await p.click('#btnExport');
const d = await dl; if (d) { await d.saveAs(`${OUT}/${tag}-13-export-meu-cenario.jpg`); console.log('export saved'); } else console.log('NO DOWNLOAD');
console.log('ERRORS', errs.length); errs.forEach(e => console.log('  ', e));
await b.close();
