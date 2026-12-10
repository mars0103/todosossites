import fs from 'fs';
const p = 'D:/sites/bloomfi/js/coin.js';
let s = fs.readFileSync(p, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) console.log('MISSING', a.slice(0, 60)); s = s.replace(a, b); };
rep(`    const yaw = lerp(0.28, narrow ? 0.62 : 1.0, e) + S.yaw;
    const pitch = lerp(0.14, 0.26, e) + S.pitch;
    let dist = narrow ? lerp(19, 30, e) : lerp(11.5, 15, e);`, `    root.rotation.x = narrow ? -Math.PI / 2 : 0; // mobile: empilha as camadas na vertical
    const yaw = narrow ? 0.5 + S.yaw : lerp(0.28, 1.0, e) + S.yaw;
    const pitch = narrow ? lerp(0.95, 0.3, e) + S.pitch : lerp(0.14, 0.26, e) + S.pitch;
    let dist = narrow ? lerp(10.5, 17, e) : lerp(11.5, 15, e);`);
rep(`    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * S.dist, Math.sin(pitch) * S.dist, S.tz + Math.cos(yaw) * Math.cos(pitch) * S.dist);
    camera.lookAt(0, 0, S.tz);`, `    if (narrow) {
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * S.dist, S.tz + Math.sin(pitch) * S.dist, Math.cos(yaw) * Math.cos(pitch) * S.dist);
      camera.lookAt(0, S.tz, 0);
    } else {
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * S.dist, Math.sin(pitch) * S.dist, S.tz + Math.cos(yaw) * Math.cos(pitch) * S.dist);
      camera.lookAt(0, 0, S.tz);
    }
    root.updateMatrixWorld(true);`);
rep(`      v.set(d.anchor[0], d.anchor[1], L[k].z * ex).project(camera);`, `      v.set(d.anchor[0], d.anchor[1], L[k].z * ex); root.localToWorld(v); v.project(camera);`);
rep(`      if (narrow) dx = (sx > w / 2 ? -1 : 1) * Math.abs(dx);`, `      if (narrow) dx = (ORDER.indexOf(k) % 2 ? -1 : 1) * 62;`);
rep(`const dy = d.d[1] * sc;`, `const dy = narrow ? -6 : d.d[1] * sc;`);
fs.writeFileSync(p, s);
