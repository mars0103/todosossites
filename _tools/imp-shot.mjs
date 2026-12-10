// node imp-shot.mjs <script.json-ish steps via argv> ; uso livre: W H outPrefix scenario
import { chromium } from 'playwright';
const W = +(process.argv[2] || 1440), H = +(process.argv[3] || 900), scen = process.argv[4] || 'basic', out = process.argv[5] || 'C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/scratchpad/s';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ' ' + m.text()); });
const shot = async n => { await p.screenshot({ path: `${out}-${W}-${n}.png` }); console.log('shot', n); };
const ev = (f, a) => p.evaluate(f, a);
const go = async (q = '?nosplash=1') => { await p.goto('http://localhost:5174/imperio/' + q); await p.waitForFunction('window.__imp && window.__imp.ready', null, { timeout: 30000 }); await p.waitForTimeout(2500); };
const S = {
  async basic() { await go(); await shot('select'); },
  async splash() { await p.goto('http://localhost:5174/imperio/'); await p.waitForTimeout(1500); await shot('splash'); },
  async pieces() {
    await go();
    for (const k of ['corrente', 'solitario', 'alianca', 'pulseira', 'pingente']) {
      await ev(k => window.__imp.pickPiece(k), k); await p.waitForTimeout(1800); await shot('sel-' + k);
    }
  },
  async custom() {
    await go();
    const [piece, extra] = (process.argv[6] || 'solitario,{}').split(';');
    await ev(([k, e]) => { window.__imp.pickPiece(k); window.__imp.custom(); window.__imp.set(JSON.parse(e)); }, [piece, extra || '{}']);
    await p.waitForTimeout(2200); await shot('custom-' + piece);
  },
  async final() {
    await go();
    const [piece, extra] = (process.argv[6] || 'corrente;{}').split(';');
    await ev(([k, e]) => { const a = window.__imp; a.pickPiece(k); a.set(JSON.parse(decodeURIComponent(e))); a.startFab(); }, [piece, extra || '%7B%7D']);
    await p.waitForTimeout(2600); await ev(() => window.__imp.reveal()); await p.waitForTimeout(+(process.argv[7] || 4500)); await shot('final-' + piece);
  },
  async jump() {
    const [piece, step, ph, pr, extra] = (process.argv[6] || 'corrente,materia,0,0.5').split(',');
    await go();
    await ev(([piece, extra]) => { const a = window.__imp; a.pickPiece(piece); a.set(extra ? JSON.parse(decodeURIComponent(extra)) : {}); a.startFab(); }, [piece, extra]);
    await p.waitForTimeout(2600);
    await ev(([s, ph, pr]) => window.__imp.jump(s, +ph, +pr), [step, ph, pr]);
    await p.waitForTimeout(+(process.argv[7] || 1500));
    await shot(`${piece}-${step}-${ph}`);
  },
};
await S[scen]();
console.log(errs.join('\n') || 'no errors'); await b.close();
