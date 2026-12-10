import { open } from './zm-lib.mjs';
const { b, p, errs } = await open({});
await p.screenshot({ path: 'out/zm-intro-d.png' });
console.log(errs.join('\n') || 'sem erros');
await b.close();
