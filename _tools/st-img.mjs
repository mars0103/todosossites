import fs from 'node:fs';
const all=JSON.parse(fs.readFileSync('st-raw/all.json'));
const q=all.filter(p=>/^(copo-quencher|quencher|stan-adv)/.test(p.handle)&&p.variants[0].available);
let n=0;
await Promise.all(q.map(async p=>{const u=p.images[0].src.split('?')[0]+'?width=400';const r=await fetch(u);fs.writeFileSync('st-raw/img/'+p.handle+'.png',Buffer.from(await r.arrayBuffer()));n++}));
console.log(n);
