import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:5174/suggar/'); await p.waitForTimeout(3600);
await p.evaluate('__show.AUTO_S=9999; __show.go(1)'); await p.waitForTimeout(1800);
console.log(await p.evaluate(`JSON.stringify({p: __show.p, els: document.elementsFromPoint(1430, 450).map(e => e.tagName + '.' + e.className + ' ' + getComputedStyle(e).backgroundColor)})`));
for (const sel of ['.sh-name', '.sh-prod', '.sh-pill', '.sh-copy', '.sh-sign', '#shade']) {
  await p.evaluate(s => document.querySelectorAll(s).forEach(e => e.style.display = 'none'), sel);
  await p.screenshot({ path: `C:/Users/Matheus/AppData/Local/Temp/claude/95521e009f915926/55db9fdc-bdca-4c0c-b5bb-aa55d7f3d4e5/scratchpad/dbg-${sel.slice(1)}.png`, clip: { x: 1340, y: 300, width: 100, height: 200 } });
}
await b.close();
