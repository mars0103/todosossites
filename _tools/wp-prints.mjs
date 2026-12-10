// Prints finais da wepink: node wp-prints.mjs 1440|1920 [estado]
import { chromium } from 'playwright';
const W = +(process.argv[2] || 1440), H = W === 1920 ? 1080 : 900, only = process.argv[3];
const OUT = 'D:/sites/wepink/prints';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: W, height: H } });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ' ' + m.text()); });
const shot = async n => { await p.screenshot({ path: `${OUT}/${W}-${n}.png` }); console.log('  ', n); };
const ev = (f, a) => p.evaluate(f, a);
const wait = ms => p.waitForTimeout(ms);
let SEC;
async function load() { await p.goto('http://localhost:5174/wepink/?nosplash=1'); await p.waitForFunction('window.__wp && window.__wp.ready', null, { timeout: 30000 }); await wait(2400); SEC = await ev(() => { window.__wp.measure(); return window.__wp.SEC; }); }
const scrollTo = async (y, ms = 1100) => { await ev(y => window.__wp.lenis.scrollTo(y, { immediate: true }), y); await wait(ms); };
const front = (off = -.3) => ev(off => { const S = window.__wp.S; S.spinV = 0; const k = Math.round(S.ang / 6.2832) * 6.2832 + off; S.free = k - S.drag.rot; S.ang = k; }, off);
const rot = async k => { await scrollTo(SEC.rotulos.top + (SEC.rotulos.h - H) * ((k + .62) / 10), 1900); };
const teste = async id => { await scrollTo(SEC.teste.top, 900); await ev(id => window.__wp.pickTeste(id), id); await wait(1400); };
const spray = async ms => { await ev(() => window.__wp.sprayOn()); await wait(ms); };

const S = {
  async splash() {
    const c2 = await b.newContext({ viewport: { width: W, height: H } }); const p2 = await c2.newPage();
    await p2.goto('http://localhost:5174/wepink/'); await p2.waitForFunction(() => performance.now() > 1500); await p2.screenshot({ path: `${OUT}/${W}-01-splash.png` }); console.log('   01-splash');
    const t = await p2.evaluate(() => new Promise(r => { if (window.__splash.done) r(-1); else document.addEventListener('splash:done', () => r(performance.now()), { once: true }); }));
    console.log('   splash:done em', Math.round(t), 'ms');
    await c2.close();
  },
  async hero() {
    await load(); await front(-.25); await wait(300); await shot('02-hero');
    await ev(() => { document.querySelector('#hero-chips .chip[data-id="bomb-one"]').click(); }); await wait(520); await shot('03-hero-troca-de-rotulo');
    await wait(1600); await front(-.2); await wait(400); await shot('04-hero-bomb-one');
  },
  async rotulos() {
    await load();
    const list = [[0, 'fatal-pink'], [3, 'vf'], [4, 'vf-golden'], [5, 'obsessed'], [6, 'heaven-v'], [7, 'fatal-black'], [9, 'haylas-vanille']];
    let n = 5; for (const [k, id] of list) { await rot(k); await shot(String(n++).padStart(2, '0') + '-rotulos-' + id); }
  },
  async teste() {
    await load();
    await teste('fatal-pink'); await shot('12-teste-aromas');
    await spray(1500); await shot('13-teste-borrifando-saida');
    await wait(3400); await shot('14-teste-piramide-completa'); await ev(() => window.__wp.sprayOff());
    await teste('ruby-rhodolite'); await spray(4800); await shot('15-teste-caminho-olfativo'); await ev(() => window.__wp.sprayOff());
    await teste('infinity'); await spray(4600); await shot('16-teste-lista-de-notas'); await ev(() => window.__wp.sprayOff());
    await teste('heaven-v'); await spray(1800); await shot('17-teste-sem-notas-oficiais'); await ev(() => window.__wp.sprayOff());
  },
  async quiz() {
    await load(); await teste('fatal-pink');
    await ev(() => window.__wp.openQuiz()); await wait(900); await shot('18-quiz-pergunta');
    for (let i = 0; i < 3; i++) { await ev(i => document.querySelectorAll('#quiz-body [data-o]')[i % 2].click(), i); await wait(700); }
    await wait(600); await shot('19-quiz-resultado');
  },
  async virginia() {
    await load(); await scrollTo(SEC.virginia.top + 40, 1200); await shot('20-virginia');
    await scrollTo(SEC.virginia.top + SEC.virginia.h - H, 1200); await shot('21-virginia-fundadores');
  },
  async kit() {
    await load(); await scrollTo(SEC.kit.top, 1500); await shot('22-kit-vazio');
    await ev(() => window.__wp.addToKit('bs', 'fatal-pink')); await wait(450); await shot('23-kit-produto-voando');
    await wait(1400);
    await ev(() => window.__wp.addToKit('bc', 'bc-obsessed')); await wait(1300);
    await ev(() => window.__wp.addToKit('pf', 'pf-bomb-one')); await wait(1300);
    await ev(() => window.__wp.addToKit('bs', 'vf-golden')); await wait(1800); await shot('24-kit-montado');
    await ev(() => window.__wp.addToKit('bs', 'haylas-vanille')); await wait(1600); await ev(() => document.querySelector('#shelf .add:not([disabled])') ? 0 : 0); await shot('25-kit-cheio');
    await p.click('#kc-finish'); await wait(2600); await shot('26-kit-finalizado');
  },
  async footer() {
    await load(); await ev(() => window.__wp.lenis.scrollTo(document.body.scrollHeight, { immediate: true })); await wait(1200); await shot('27-rodape');
  }
};
for (const k of Object.keys(S)) { if (only && only !== k) continue; console.log(k); await S[k](); }
console.log(errs.length ? errs.slice(0, 30).join('\n') : 'sem erros no console');
await b.close();
