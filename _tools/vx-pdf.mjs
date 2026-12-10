import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
async function open(css) {
  const p = await b.newPage();
  await p.goto('file:///D:/sites/out/vx/cat/catalogo.html', { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => [...document.images].every(i => i.complete));
  await p.addStyleTag({ content: css }); return p;
}
const c = await open('@page{margin:0!important} body>*:not(.cover){display:none!important}');
await c.pdf({ path: 'D:/sites/out/vx/cat/cover.pdf', format: 'A4', printBackground: true, pageRanges: '1' });
const p = await open('.cover{display:none!important} .sec:first-of-type{page-break-before:auto}');
await p.pdf({ path: 'D:/sites/out/vx/cat/body.pdf', format: 'A4', printBackground: true,
  displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="font-size:7px;color:#6b7c90;width:100%;padding:0 13mm;display:flex;justify-content:space-between;font-family:sans-serif"><span>Conceito de design, sem vínculo oficial com a Vonixx. Marcas e imagens pertencem aos titulares.</span><span class="pageNumber"></span></div>',
  margin: { top: '14mm', bottom: '15mm', left: '13mm', right: '13mm' } });
await b.close(); console.log('ok');
