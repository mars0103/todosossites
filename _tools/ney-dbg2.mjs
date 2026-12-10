import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message));
await p.goto(`http://localhost:5174/neymar/?q=0&lock=1&skip=1`); await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
console.log(await p.evaluate(async () => {
  const { game, keeper, THREE } = window.__game; const { Shot } = await import('./js/physics.js');
  game.session = { team: { diff: 0.9 } }; game.history = [];
  const plan = { start: new THREE.Vector3(0, 0.15, 11), aim: {}, target: { x: -1.5, y: 0.9 }, power: 0.8, curve: 0, seed: 5 };
  plan.keeper = { dir: -1, tx: -1.5, ty: 0.9, delay: 0.08, dur: 0.3 };
  keeper.reset(); keeper.startDive(plan.keeper); const s = new Shot(plan, keeper, {});
  const log = [];
  for (let k = 0; k < 400 && !s.outcome; k++) { const z0 = s.p.z; s.step(1 / 240); if (z0 > 0.35 && s.p.z <= 0.35) log.push(JSON.stringify({ t: s.t, p: s.p.toArray(), r: keeper.reach(s.t), saved: s.flags.saved })); }
  return log.join('\n') + ' outcome=' + s.outcome + ' tf=' + s.tf;
}));
console.log(errs); await b.close();
