import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(process.argv[2]);
const S = 100;
const f = a => a.map(x => (x * S).toFixed(2)).join(',');
function tris(mesh) { let t = 0; for (const p of mesh.listPrimitives()) { const i = p.getIndices(); t += i ? i.getCount() / 3 : p.getAttribute('POSITION').getCount() / 3; } return t; }
const rows = [];
doc.getRoot().listNodes().forEach(n => {
  const m = n.getMesh(); if (!m) return;
  const b = getBounds(n); const mats = [...new Set(m.listPrimitives().map(p => p.getMaterial() && p.getMaterial().getName()))].join('|');
  rows.push([n.getName().slice(-48), Math.round(tris(m)), mats.slice(0, 34), f(b.min), f(b.max)]);
});
rows.sort((a, b) => b[1] - a[1]);
for (const r of rows) console.log(r.join(' ; '));
