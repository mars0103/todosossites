import fs from 'fs';
const p = 'D:/sites/bloomfi/js/hero.js';
let s = fs.readFileSync(p, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) console.log('MISSING', a.slice(0, 50)); s = s.replace(a, b); };
rep(`    { geo: bl(0.13, 0, 1.0, 0), part: 1 },
    { geo: bl(0.105, 0.07, 0.86, 0.04), part: 1 },
    { geo: bl(0.095, -0.06, 0.74, -0.05), part: 1 },`, `    { geo: bl(0.075, 0, 1.0, 0), part: 1 },
    { geo: bl(0.065, 0.05, 0.9, 0.03), part: 1 },
    { geo: bl(0.065, -0.05, 0.82, -0.03), part: 1 },
    { geo: bl(0.06, 0.03, 0.72, -0.05), part: 1 },
    { geo: bl(0.055, -0.04, 0.62, 0.04), part: 1 },`);
rep('isMobile ? 1500 : 3800, NG = isMobile ? 500 : 1400', 'isMobile ? 2600 : 6500, NG = isMobile ? 700 : 1800');
rep(`const x = (rnd() - 0.5) * 38;
      const z = -10 + Math.pow(rnd(), 0.8) * 20;`, `const x = (rnd() - 0.5) * 40;
      const z = -11 + Math.pow(rnd(), 0.9) * 16;`);
rep('const s = lerp(sMin, sMax, rnd()) * (z > 3 ? 1.25 : 1);', 'const s = lerp(sMin, sMax, rnd());');
rep(`place(flowers, NF, pal, 0.75, 1.5);
  place(grass, NG, gold, 0.8, 1.6);`, `place(flowers, NF, pal, 0.5, 1.0);
  place(grass, NG, gold, 0.6, 1.3);`);
rep("{ color: '#8e92de', metalness: 1, roughness: 0.24, envMapIntensity: 1.5 }", "{ color: '#b3b7f7', metalness: 1, roughness: 0.28, envMapIntensity: 2.4, emissive: '#2b2a78', emissiveIntensity: 0.5 }");
rep("color: '#6f74c8', metalness: 1, roughness: 0.35, flatShading: true, envMapIntensity: 1.3", "color: '#8d92e4', metalness: 1, roughness: 0.35, flatShading: true, envMapIntensity: 2.0");
rep('(narrow ? 3.4 : 2.7)', '(narrow ? 3.4 : 2.3)');
rep('(narrow ? 1.7 : 1.5)', '(narrow ? 2.4 : 2.9)');
fs.writeFileSync(p, s);

// coin.js
const q = 'D:/sites/bloomfi/js/coin.js';
s = fs.readFileSync(q, 'utf8');
rep("makeRenderer(canvas, { exposure: 1.1 })", "makeRenderer(canvas, { exposure: 1.3 })");
rep("envMapIntensity: 1.4, ...extra", "envMapIntensity: 2.2, ...extra");
rep("new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.6, 0.92)", "new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 0.95)");
rep("d: [-150, -110]", "d: [70, -150]");
rep("d: [150, -95]", "d: [150, -60]");
rep("steel('#8d90dc', 0.3,", "steel('#b0b3f5', 0.34,");
rep("steel('#6b70c9', 0.32)", "steel('#8c91e6', 0.34)");
rep("steel('#7f83d2', 0.32,", "steel('#a1a5f0', 0.34,");
rep("'#a49fee', 0.22", "'#c0bcff', 0.26");
rep("'#7d78d8', 0.28", "'#9e9af0', 0.3");
s = s.replace(/glowMat\(1\.3, 1\.1, 2\.0\)/g, 'glowMat(0.8, 0.7, 1.3)').replace(/glowMat\(1\.1, 0\.9, 2\.2\)/g, 'glowMat(0.7, 0.6, 1.3)').replace(/glowMat\(1\.5, 1\.1, 2\.6\)/g, 'glowMat(0.9, 0.7, 1.5)').replace(/glowMat\(1\.8, 1\.4, 3\.0\)/g, 'glowMat(1.0, 0.8, 1.7)').replace(/glowMat\(1\.6, 1\.1, 3\.2\)/g, 'glowMat(1.4, 1.0, 2.6)');
fs.writeFileSync(q, s);

// test: mouse longe
const t = 'D:/sites/_tools/bloomfi-test.mjs';
s = fs.readFileSync(t, 'utf8');
rep("await st(0.0, 3500); await sh('4-coin-0');", "await p.mouse.move(720,885); await st(0.0, 3500); await sh('4-coin-0');");
fs.writeFileSync(t, s);
