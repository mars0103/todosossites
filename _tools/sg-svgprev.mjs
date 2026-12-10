import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1000, height: 420 } });
await p.setContent(`<body style="margin:0;background:#003A78;display:flex;gap:20px;align-items:center;padding:20px">
<div style="background:#F5F3F1;padding:20px"><img src="http://localhost:5174/suggar/assets/brand/logo-bb-blue.svg" width="260"><br><br><img src="http://localhost:5174/suggar/assets/brand/logo-blue.svg" width="260"></div>
<img src="http://localhost:5174/suggar/assets/brand/logo-bb-white.svg" width="260">
<img src="http://localhost:5174/suggar/assets/brand/letters-cover.svg" width="380" style="background:#003A78">
<img src="http://localhost:5174/suggar/assets/brand/letters-stack.svg" height="360" style="background:#F5F3F1">
</body>`);
await p.waitForTimeout(500);
await p.screenshot({ path: process.argv[2] });
await b.close();
