import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import fs from 'fs';
const file = process.argv[2];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const doc = await io.read(file);
const root = doc.getRoot();
console.log('file', file, (fs.statSync(file).size / 1e6).toFixed(1) + ' MB', 'extensions', root.listExtensionsUsed().map(e => e.extensionName).join(','));
const scene = root.listScenes()[0];
let totalTris = 0;
function tris(mesh) { let t = 0; for (const p of mesh.listPrimitives()) { const i = p.getIndices(); t += i ? i.getCount() / 3 : p.getAttribute('POSITION').getCount() / 3; } return t; }
function walk(n, d, parentName) {
  const m = n.getMesh(); let info = '';
  if (m) { const t = tris(m); totalTris += t; const mats = m.listPrimitives().map(p => p.getMaterial() && p.getMaterial().getName()); info = ` mesh=${m.getName()} tris=${Math.round(t)} mats=[${[...new Set(mats)].join('|')}]`; }
  const tr = n.getTranslation().map(x => +x.toFixed(3)), s = n.getScale().map(x => +x.toFixed(3)), r = n.getRotation().map(x => +x.toFixed(3));
  console.log('  '.repeat(d) + `- ${n.getName()} t=${tr} r=${r} s=${s}${info}`);
  n.listChildren().forEach(c => walk(c, d + 1));
}
scene.listChildren().forEach(c => walk(c, 0));
console.log('TOTAL tris', Math.round(totalTris));
const b = getBounds(scene); console.log('bounds', b.min.map(x => +x.toFixed(3)), b.max.map(x => +x.toFixed(3)));
console.log('materials:');
for (const m of root.listMaterials()) {
  const tex = ['getBaseColorTexture', 'getNormalTexture', 'getMetallicRoughnessTexture', 'getEmissiveTexture', 'getOcclusionTexture'].map(f => m[f] && m[f]() ? m[f]().getURI() || m[f]().getName() : null).filter(Boolean);
  console.log(`  ${m.getName()} base=${m.getBaseColorFactor().map(x => +x.toFixed(2))} met=${m.getMetallicFactor().toFixed(2)} rough=${m.getRoughnessFactor().toFixed(2)} alpha=${m.getAlphaMode()} emis=${m.getEmissiveFactor().map(x => +x.toFixed(2))} tex=${tex.length}`);
}
console.log('textures:');
for (const t of root.listTextures()) { const img = t.getImage(); console.log('  ', t.getName(), t.getMimeType(), img ? (img.byteLength / 1e6).toFixed(2) + 'MB' : '', t.getSize()); }
