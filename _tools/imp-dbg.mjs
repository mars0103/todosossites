import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
p.on('console', m => console.log('C', m.text()));
await p.goto('http://localhost:5174/imperio/?nosplash=1'); await p.waitForFunction('window.__imp && window.__imp.ready'); await p.waitForTimeout(2000);
await p.evaluate(() => { const a = window.__imp; a.pickPiece('solitario'); a.set({ stone: 'diamante' }); a.startFab(); });
await p.waitForTimeout(3200);
for (const [st, ph] of [['materia',0],['fundicao',0],['laminacao',0],['modelagem',0]]) { await p.evaluate(([s, ph]) => window.__imp.jump(s, ph, 0.5), [st, ph]); await p.waitForTimeout(800); }
await p.evaluate(() => window.__imp.jump('cravacao', 0, 0.5)); await p.waitForTimeout(1000);
console.log(await p.evaluate(() => {
  const a = window.__imp; const w = a.fab.st.group; let out = [];
  w.traverse(o => { if (o.isMesh && typeof o.userData.gem === 'string') { const v = new o.position.constructor(); o.getWorldPosition(v); let vis = true, q = o; while (q) { vis = vis && q.visible; q = q.parent; } out.push(['gem', v.x.toFixed(2), v.y.toFixed(2), v.z.toFixed(2), 'vis', vis, o.material.type, o.geometry.attributes.position.count]); } });
  return JSON.stringify(out) + ' state.stone=' + a.state.stone;
}));
await p.evaluate(() => { const a = window.__imp; a.fab.st.group.traverse(o => { if (o.isMesh && typeof o.userData.gem === 'string') { o.material.uniforms.uBoost.value = 1; window.__g = o; } }); });
await p.screenshot({ path: 'C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/scratchpad/dbg1.png' });
console.log(await p.evaluate(() => { const g = window.__g; const m = g.material; return [m.uniforms.uCube.value && m.uniforms.uCube.value.isTexture, m.uniforms.uTint.value.toArray().join(','), g.scale.toArray().join(','), g.parent.visible, g.parent.parent && g.parent.parent.type, g.frustumCulled, g.renderOrder, m.visible, m.side].join(' | '); }));
await b.close();
