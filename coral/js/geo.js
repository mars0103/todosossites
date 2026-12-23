import * as THREE from 'three';

// caixa com cantos arredondados (normais suaves)
export function RoundedBoxGeometry(w, h, d, r, seg = 4) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const n = seg * 2 + 1;
  const geo = new THREE.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed();
  const p = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  const half = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  const axis = k => {
    // distribui os vértices: metade dos segmentos em cada canto, um no trecho reto
    const i = Math.round((k + 0.5) * n);
    return i <= seg ? { core: -1, t: -(1 - i / seg) } : { core: 1, t: (i - seg - 1) / seg };
  };
  for (let i = 0; i < p.count; i++) {
    const ax = axis(p.getX(i)), ay = axis(p.getY(i)), az = axis(p.getZ(i));
    c.set(ax.core * half.x, ay.core * half.y, az.core * half.z);
    v.set(Math.tan(ax.t * Math.PI / 4), Math.tan(ay.t * Math.PI / 4), Math.tan(az.t * Math.PI / 4));
    const fn = new THREE.Vector3().fromBufferAttribute(nor, i);
    if (Math.abs(fn.x) > 0.5) v.x = Math.sign(fn.x);
    if (Math.abs(fn.y) > 0.5) v.y = Math.sign(fn.y);
    if (Math.abs(fn.z) > 0.5) v.z = Math.sign(fn.z);
    v.normalize();
    nor.setXYZ(i, v.x, v.y, v.z);
    v.multiplyScalar(r).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
    uv.setXY(i, (Math.abs(fn.x) > 0.5 ? v.z : v.x), (Math.abs(fn.y) > 0.5 ? v.z : v.y));
  }
  return geo;
}
