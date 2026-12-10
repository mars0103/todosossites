import fs from 'fs';
const p = 'D:/sites/bloomfi/js/coin.js';
let s = fs.readFileSync(p, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) console.log('MISSING', a.slice(0, 60)); s = s.replace(a, b); };
rep("lerp(10.5, 17, e) : lerp(11.5, 15, e)", "lerp(13, 18.5, e) : lerp(11.5, 15, e)");
rep("camera.lookAt(0, S.tz, 0);", "camera.lookAt(0, S.tz + 1.1, 0);");
rep("v.set(d.anchor[0], d.anchor[1], L[k].z * ex); root.localToWorld(v);", "v.set(narrow ? 0 : d.anchor[0], narrow ? 0 : d.anchor[1], L[k].z * ex); root.localToWorld(v);");
rep("* 62;", "* 56;");
fs.writeFileSync(p, s);
