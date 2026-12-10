import { chromium } from 'playwright';
const q = process.argv[2] || '0';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://localhost:5174/neymar/?q=${q}&lock=1&skip=1&dtmax=0.3`); await p.waitForFunction(() => window.__game, null, { timeout: 60000 }).catch(() => console.log('no game', errs));
await p.evaluate(() => window.__game.start({ team: 'furia', ney: 'psg' }));
const log = async (n) => { for (let i = 0; i < n; i++) { await p.waitForTimeout(1000); console.log(await p.evaluate(() => { const g = window.__game.game; return `${g.state} ts=${g.ts.toFixed(2)} shots=${g.session.shots.join(',')} ball=${g.stage.ball.position.toArray().map(v => v.toFixed(1))} timers=${g.timers.length} shotdone=${g.shot && g.shot.done} t=${g.shot && g.shot.t.toFixed(2)}`; })); } };
const until = async (s, to = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < to) { if ((await p.evaluate(() => window.__game.state)) === s) return true; await p.waitForTimeout(150); } return false; };


console.log(await p.evaluate(async () => JSON.stringify({ capim: await window.__game.stats('capim', 300), furia: await window.__game.stats('furia', 300), loud: await window.__game.stats('loud', 300) })));
console.log([...new Set(errs)].filter(e => !e.includes('GL Driver')).slice(0, 15)); await b.close();
