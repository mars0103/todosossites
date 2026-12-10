import fs from 'fs';
let s, p;
const load = f => { p = f; s = fs.readFileSync(f, 'utf8'); };
const save = () => fs.writeFileSync(p, s);
const rep = (a, b) => { if (!s.includes(a)) console.log('MISSING', p.split('/').pop(), a.slice(0, 60)); s = s.replace(a, b); };

load('D:/sites/bloomfi/js/hero.js');
rep("holder.userData = { baseY: holder.position.y,", "holder.userData = { baseX: x, baseS: s * 1.05, baseY: holder.position.y,");
rep("    camera.fov = w / h < 0.9 ? 52 : 36;", "    camera.fov = w / h < 0.9 ? 52 : 36;\n    const nr = w / h < 0.9;\n    for (const c of coins) { c.position.x = c.userData.baseX * (nr ? 0.42 : 1); c.scale.setScalar(c.userData.baseS * (nr ? 0.8 : 1)); }");
save();

load('D:/sites/bloomfi/js/coin.js');
rep("lerp(15, 22, e) : lerp(11.5, 15, e)", "lerp(19, 30, e) : lerp(11.5, 15, e)");
rep("const dx = d.d[0] * sc * (narrow ? 0.62 : 1), dy = d.d[1] * sc;", "let dx = d.d[0] * sc * (narrow ? 0.62 : 1); const dy = d.d[1] * sc;\n      if (narrow) dx = (sx > w / 2 ? -1 : 1) * Math.abs(dx);");
save();

load('D:/sites/bloomfi/style.css');
rep("  .coin-card p{display:none}", "  .coin-card p{display:none}\n  .coin-card:not(.on){display:none}");
rep("  .flower-art{width:80%}", "  .flower-art{width:58%}\n  .card-foot p{max-width:none}");
save();
