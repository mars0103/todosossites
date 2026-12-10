import { open } from './zm-lib.mjs';
import { execSync } from 'child_process';
const { b, p, errs } = await open({});
await p.evaluate(() => { __zm.go('manga', { instant: true }); __zm.stage.reduced = true; });
await p.waitForTimeout(2800);
const names = ['verde', 'palmer', 'tommy', 'espada'], angs = [['frente', 0], ['lado', 1.57], ['costas', 3.14]];
for (let i = 0; i < 4; i++) for (const [an, ang] of angs) {
  await p.evaluate(async ([i, ang]) => { const cfg = await import('./js/config.js'); const m = __zm.stage.mango; __zm.stage.setMango(cfg.MANGAS[i]); m.pivot.rotation.set(0, ang, 0); __zm.stage.invalidate(); }, [i, ang]);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `out/zm-manga-${names[i]}-${an}.png`, clip: { x: 250, y: 200, width: 480, height: 620 } });
}
execSync(`python -c "
from PIL import Image
n=['verde','palmer','tommy','espada']; a=['frente','lado','costas']
S=Image.new('RGB',(3*320,4*413))
for r,x in enumerate(n):
  for c,y in enumerate(a): S.paste(Image.open('out/zm-manga-%s-%s.png'%(x,y)).resize((320,413)),(c*320,r*413))
S.save('out/zm-manga-folha.png')"`);
console.log([...new Set(errs)].slice(0, 3).join('\n').slice(0, 500) || 'ok'); await b.close();
