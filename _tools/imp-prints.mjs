// Prints finais: node imp-prints.mjs 1440|1920 [only]
import { chromium } from 'playwright';
const W = +(process.argv[2] || 1440), H = W === 1920 ? 1080 : 900, only = process.argv[3];
const OUT = 'D:/sites/imperio/prints';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: W, height: H } });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ' ' + m.text()); });
const shot = async n => { await p.screenshot({ path: `${OUT}/${W}-${n}.png` }); console.log('  ', n); };
const ev = (f, a) => p.evaluate(f, a);
const wait = ms => p.waitForTimeout(ms);
const CX = Math.round(W * 0.56), CY = Math.round(H * 0.46);
async function load(q = '?nosplash=1') { await p.goto('http://localhost:5174/imperio/' + q); await p.waitForFunction('window.__imp && window.__imp.ready', null, { timeout: 30000 }); await wait(2600); }
async function fab(piece, st) { await load(); await ev(([k, s]) => { const a = window.__imp; a.pickPiece(k); a.set(s); a.startFab(); }, [piece, st]); await wait(3200); }
const jump = (s, ph, pr) => ev(([s, ph, pr]) => window.__imp.jump(s, ph, pr), [s, ph, pr]);
async function hold(ms) { await p.mouse.move(CX, CY); await p.mouse.down(); await wait(ms); }
async function drag(n, dx, dy, x0 = CX, y0 = CY - 120) { await p.mouse.move(x0, y0); await p.mouse.down(); for (let i = 0; i < n; i++) { await p.mouse.move(x0 + dx * i, y0 + dy * i); await wait(16); } }
async function clickHot(i) { const h = await p.$$('#hots .hot:not(.hit)'); if (h[i]) { const bb = await h[i].boundingBox(); await p.mouse.click(bb.x, bb.y); } }

const S = {
  async splash() {
    // o splash é HTML/CSS estático; com o JS desligado a captura não fica presa atrás do carregamento do WebGL
    const c2 = await b.newContext({ viewport: { width: W, height: H }, javaScriptEnabled: false }); const p2 = await c2.newPage();
    await p2.goto('http://localhost:5174/imperio/'); await p2.waitForTimeout(1700); await p2.screenshot({ path: `${OUT}/${W}-01-splash.png` }); console.log('   01-splash'); await c2.close();
  },
  async select() {
    await load(); await shot('02-escolha-corrente');
    await ev(() => window.__imp.pickPiece('solitario')); await wait(2200); await shot('03-escolha-solitario');
  },
  async custom() {
    await load(); await ev(() => window.__imp.pickPiece('solitario')); await wait(1200);
    await p.click('#to-custom'); await wait(600);
    await p.click('#o-gold .sw[data-v="rose"]'); await wait(200);
    await p.click('#o-stone .sw[data-v="rubi"]'); await wait(200);
    await p.fill('#eng', 'Ana & Leo'); await p.dispatchEvent('#eng', 'input'); await wait(2200);
    await shot('04-personalizacao');
  },
  async ring() {
    const st = { gold: 'amarelo', stone: 'diamante', engraving: 'Ana & Leo', size: 2 };
    await fab('solitario', st);
    await jump('materia', 0, 0.45); await wait(1700); await hold(700); await shot('05-materia-prima-pesando'); await p.mouse.up();
    await jump('materia', 1, 0.3); await wait(1500); await hold(600); await shot('06-materia-prima-liga'); await p.mouse.up();
    await jump('fundicao', 0, 0.62); await wait(1700); await hold(900); await shot('07-fundicao-aquecendo'); await p.mouse.up();
    await jump('fundicao', 1, 0.42); await wait(1700); await drag(14, 0, 4); await shot('08-fundicao-vertendo'); await p.mouse.up();
    await jump('laminacao', 0, 0.42); await wait(1700); await drag(20, 9, 6); await shot('09-laminacao'); await p.mouse.up();
    await jump('modelagem', 0, 0.55); await wait(1700); await drag(12, 8, 3); await shot('10-modelagem-curvando'); await p.mouse.up();
    await jump('modelagem', 1, 0); await wait(1700); await clickHot(0); await wait(140); await shot('11-modelagem-soldando');
    await wait(4500);
    await jump('cravacao', 0, 0.6); await wait(1700); await drag(6, 0, 3); await shot('12-cravacao-assentando'); await p.mouse.up();
    await jump('cravacao', 1, 0); await wait(1700); await clickHot(0); await wait(300); await clickHot(0); await wait(250); await shot('13-cravacao-garras');
    await wait(1200);
    await jump('acabamento', 0, 0.45); await wait(1700); await drag(16, 10, -4, CX - 80, CY); await shot('14-acabamento-lixando'); await p.mouse.up();
    await jump('acabamento', 1, 0.5); await wait(1800); await hold(900); await shot('15-acabamento-polindo'); await p.mouse.up();
    await jump('acabamento', 2, 0.55); await wait(1800); await hold(500); await shot('16-acabamento-gravando'); await p.mouse.up();
    await jump('final', 0, 0.35); await wait(1700); for (let i = 0; i < 14; i++) { await p.mouse.move(CX - 60 + i * 6, CY - 20 + i * 2); await wait(30); } await wait(150); await shot('17-refinamento-lupa');
    await jump('final', 1, 0); await wait(1900); await clickHot(0); await wait(180); await shot('18-refinamento-contraste-750');
    await wait(2000); await ev(() => window.__imp.reveal()); await wait(5200); await shot('19-revelacao-resumo');
  },
  async chain() {
    await fab('corrente', { gold: 'amarelo', size: 1, engraving: 'Família' });
    await jump('modelagem', 0, 0.5); await wait(1700); await hold(800); await shot('20-corrente-enrolando-elos'); await p.mouse.up();
    await jump('modelagem', 1, 0); await wait(1700); await clickHot(0); await wait(300); await clickHot(0); await wait(120); await shot('21-corrente-soldando-elos');
    await wait(4500);
    await jump('acabamento', 1, 0.5); await wait(1800); await hold(900); await shot('22-corrente-polindo'); await p.mouse.up();
    await jump('acabamento', 2, 0.6); await wait(1800); await hold(500); await shot('23-corrente-gravando-plaquinha'); await p.mouse.up();
    await ev(() => window.__imp.reveal()); await wait(5200); await shot('24-corrente-revelacao');
  },
  async pendant() {
    await fab('pingente', { gold: 'branco', stone: 'esmeralda', size: 1, engraving: 'Sempre' });
    await jump('modelagem', 0, 0.55); await wait(1700); await hold(700); await shot('25-pingente-serrando'); await p.mouse.up();
    await jump('acabamento', 2, 0.3); await wait(1500); await shot('26-pingente-banho-rodio');
    await ev(() => window.__imp.reveal()); await wait(5200); await shot('27-pingente-revelacao');
  },
  async others() {
    await fab('pulseira', { gold: 'rose', size: 1 }); await ev(() => window.__imp.reveal()); await wait(5200); await shot('28-pulseira-revelacao');
    await fab('alianca', { gold: 'amarelo', size: 1, engraving: 'Para sempre' }); await ev(() => window.__imp.reveal()); await wait(5200); await shot('29-alianca-revelacao');
  },
};
for (const k of Object.keys(S)) { if (only && only !== k) continue; console.log(k); await S[k](); }
console.log(errs.join('\n') || 'no errors'); await b.close();
