// Rodelas de laranja 3D flutuando em volta da garrafa (gomos translucidos, veios radiais, casca, pith).
import * as THREE from 'three';

function cnv(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function drawSlice(N = 512, seed = 1) {
  const c = cnv(N), x = c.getContext('2d'), k = N / 512, C = N / 2;
  let s = seed * 9301 + 49297; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let g = x.createRadialGradient(C, C, 226 * k, C, C, 254 * k); g.addColorStop(0, '#ff8c12'); g.addColorStop(1, '#e85a00');
  x.fillStyle = g; x.beginPath(); x.arc(C, C, 254 * k, 0, 7); x.fill();
  x.fillStyle = '#fff1d2'; x.beginPath(); x.arc(C, C, 234 * k, 0, 7); x.fill();
  x.fillStyle = '#ffa418'; x.beginPath(); x.arc(C, C, 220 * k, 0, 7); x.fill();
  const seg = 10, gap = 0.035;
  for (let i = 0; i < seg; i++) {
    const a0 = i * Math.PI * 2 / seg + gap, a1 = (i + 1) * Math.PI * 2 / seg - gap, am = (a0 + a1) / 2;
    x.save(); x.beginPath(); x.moveTo(C + Math.cos(am) * 30 * k, C + Math.sin(am) * 30 * k);
    x.arc(C, C, 212 * k, a0, a1); x.closePath();
    const gg = x.createRadialGradient(C, C, 30 * k, C, C, 212 * k); gg.addColorStop(0, '#ffcf45'); gg.addColorStop(0.6, '#ffa012'); gg.addColorStop(1, '#ff7a00');
    x.fillStyle = gg; x.fill(); x.clip();
    for (let v = 0; v < 26; v++) { const a = a0 + (a1 - a0) * r(); x.strokeStyle = `rgba(255,238,160,${0.18 + r() * 0.3})`; x.lineWidth = (0.8 + r() * 1.6) * k; x.beginPath(); x.moveTo(C + Math.cos(a) * 36 * k, C + Math.sin(a) * 36 * k); for (let t = 1; t <= 6; t++) { const rr = (36 + t * 30) * k, aa = a + (r() - 0.5) * 0.03; x.lineTo(C + Math.cos(aa) * rr, C + Math.sin(aa) * rr); } x.stroke(); }
    for (let v = 0; v < 160; v++) { const a = a0 + (a1 - a0) * r(), rr = (50 + r() * 150) * k; x.fillStyle = `rgba(255,${200 + (r() * 40) | 0},70,${0.25 + r() * 0.3})`; x.save(); x.translate(C + Math.cos(a) * rr, C + Math.sin(a) * rr); x.rotate(a); x.beginPath(); x.ellipse(0, 0, (5 + r() * 7) * k, (1.6 + r() * 1.6) * k, 0, 0, 7); x.fill(); x.restore(); }
    x.restore();
    x.strokeStyle = '#fff0cc'; x.lineWidth = 5 * k; x.beginPath(); x.moveTo(C + Math.cos(a0 - gap) * 24 * k, C + Math.sin(a0 - gap) * 24 * k); x.lineTo(C + Math.cos(a0 - gap) * 214 * k, C + Math.sin(a0 - gap) * 214 * k); x.stroke();
  }
  x.fillStyle = '#fff3d6'; x.beginPath(); x.arc(C, C, 24 * k, 0, 7); x.fill();
  for (let i = 0; i < 22; i++) { const a = r() * 6.283, rr = (50 + r() * 170) * k, d = (3 + r() * 7) * k; x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.arc(C + Math.cos(a) * rr, C + Math.sin(a) * rr, d, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(C + Math.cos(a) * rr - d * 0.3, C + Math.sin(a) * rr - d * 0.3, d * 0.3, 0, 7); x.fill(); }
  return c;
}
function blurred(src) { const N = src.width, c = cnv(N), x = c.getContext('2d'); x.filter = 'blur(' + (N / 13) + 'px)'; x.drawImage(src, 0, 0); x.filter = 'none'; return c; }
function softAlpha(N = 256) { const c = cnv(N), x = c.getContext('2d'), g = x.createRadialGradient(N / 2, N / 2, N * 0.18, N / 2, N / 2, N / 2); g.addColorStop(0, '#fff'); g.addColorStop(0.72, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, N, N); return new THREE.CanvasTexture(c); }

export function createSlices({ mobile, B }) {
  const group = new THREE.Group();
  const faceC = drawSlice(mobile ? 384 : 512, 3);
  const face = new THREE.CanvasTexture(faceC); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 8;
  const blurTex = new THREE.CanvasTexture(blurred(faceC)); blurTex.colorSpace = THREE.SRGBColorSpace;
  const alpha = softAlpha();
  const faceMat = new THREE.MeshPhysicalMaterial({ map: face, bumpMap: face, bumpScale: 1.4, emissiveMap: face, emissive: 0xff6a00, emissiveIntensity: 0.32, roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.4 });
  const rindMat = new THREE.MeshStandardMaterial({ color: 0xff7410, roughness: 0.5, emissive: 0xc83c00, emissiveIntensity: 0.25 });
  const cutMat = new THREE.MeshStandardMaterial({ color: 0xfff0cf, roughness: 0.6 });
  const wholeGeo = new THREE.CylinderGeometry(1, 1, 0.13, 56);
  const halfGeo = new THREE.CylinderGeometry(1, 1, 0.13, 40, 1, false, 0, Math.PI);
  const cutGeo = new THREE.BoxGeometry(0.006, 0.13, 2);
  const blurGeo = new THREE.CircleGeometry(1, 48);
  // [x, y, z (rel. B), raio, tipo, df]
  const defs = [
    [-3.4, -0.8, 3.6, 1.3, 'b', 1.4], [3.6, 1.1, 3.2, 1.15, 'b', 1.3], [-1.4, -2.1, 4.1, 0.7, 'b', 1.5],
    [2.5, -0.5, 0.6, 0.9, 'w', 1.0], [-2.3, 1.5, 0.4, 0.75, 'h', 1.0], [2.0, 2.0, -0.5, 0.6, 'w', 0.9],
    [-3.7, 1.0, -3, 1.0, 'w', 0.7], [4.3, 0.2, -3.5, 1.2, 'h', 0.7], [3.0, -2.5, -4.5, 1.0, 'w', 0.5],
    [-5.6, -0.3, -6, 1.6, 'w', 0.4], [5.8, 2.3, -6, 1.1, 'h', 0.4], [-2.2, -1.3, -4, 0.8, 'w', 0.6],
  ];
  const list = [];
  const use = mobile ? [3, 4, 6, 7, 11] : defs.map((_, i) => i);
  use.forEach((di, n) => {
    const [x, y, z, r, type, df] = defs[di]; const g = new THREE.Group();
    if (type === 'b') { const m = new THREE.Mesh(blurGeo, new THREE.MeshBasicMaterial({ map: blurTex, alphaMap: alpha, transparent: true, depthWrite: false, opacity: 0.8, toneMapped: false })); g.add(m); }
    else if (type === 'w') { g.add(new THREE.Mesh(wholeGeo, [rindMat, faceMat, faceMat])); }
    else { g.add(new THREE.Mesh(halfGeo, [rindMat, faceMat, faceMat])); g.add(new THREE.Mesh(cutGeo, cutMat)); }
    g.rotation.order = 'XZY'; g.userData = { x, y, z, r, df, type, ph: n * 1.7 + 0.3, sp: (0.08 + (n % 5) * 0.05) * (n % 2 ? 1 : -1) };
    group.add(g); list.push(g);
  });
  return {
    group,
    update(t, dt, wgt, mx, my, p, asp = 1.78) {
      const ax = Math.min(1, asp / 1.3);
      group.visible = wgt > 0.01;
      if (!group.visible) return;
      for (const g of list) {
        const u = g.userData, sc = u.r * wgt * (ax < 1 ? 0.62 : 1);
        g.position.set(B.x + u.x * ax + mx * u.df * 0.9 + Math.sin(t * 0.21 + u.ph) * 0.2, B.y + u.y - my * u.df * 0.5 + Math.sin(t * 0.5 + u.ph) * 0.16 + p * 5.5 * u.df * (u.type === 'b' ? 0.6 : 1) - 0.0, B.z + u.z + Math.cos(t * 0.17 + u.ph) * 0.2);
        g.scale.setScalar(Math.max(sc, 0.0001));
        if (u.type === 'b') { g.rotation.set(Math.sin(t * 0.2 + u.ph) * 0.18, Math.cos(t * 0.17 + u.ph) * 0.18, t * u.sp * 0.5); }
        else g.rotation.set(Math.PI / 2 + Math.sin(t * 0.31 + u.ph) * 0.65, t * u.sp * 2, Math.sin(t * 0.23 + u.ph * 1.3) * 0.5);
      }
    },
  };
}
