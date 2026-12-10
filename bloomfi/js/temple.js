import * as THREE from 'three';
import { makeRenderer, makeEnv, loopWhenVisible, isMobile, reduced, clamp } from './common.js';

export function initTemple(canvas, host) {
  const renderer = makeRenderer(canvas, { alpha: true, exposure: 1.05 });
  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  scene.add(new THREE.HemisphereLight('#f0ecff', '#8f86d6', 1.0));
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(-4, 7, 6); scene.add(key);
  const fill = new THREE.DirectionalLight('#a99cff', 1.0); fill.position.set(6, 2, 3); scene.add(fill);

  const tint = new THREE.Color('#b9b2f0');
  const stone = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.42, metalness: 0.12, envMapIntensity: 1.0 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: '#9a92e0', roughness: 0.5, metalness: 0.1, envMapIntensity: 0.8 });

  const temple = new THREE.Group(); scene.add(temple);
  const box = (w, h, d, y, m = stone) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.y = y; temple.add(mesh); return mesh; };
  box(7.0, 0.2, 3.6, 0.1); box(6.6, 0.2, 3.3, 0.3); box(6.2, 0.2, 3.0, 0.5);
  box(4.4, 2.3, 1.9, 1.75, stoneDark);
  const colH = 2.2, y0 = 0.6;
  const colG = new THREE.CylinderGeometry(0.19, 0.22, colH, 18, 1);
  const baseG = new THREE.BoxGeometry(0.6, 0.12, 0.6), capG = new THREE.BoxGeometry(0.62, 0.14, 0.62);
  const n = 6;
  for (const zz of [1.2, -1.2]) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 1.08;
    const c = new THREE.Mesh(colG, stone); c.position.set(x, y0 + colH / 2 + 0.06, zz);
    const b = new THREE.Mesh(baseG, stone); b.position.set(x, y0 + 0.06, zz);
    const cp = new THREE.Mesh(capG, stone); cp.position.set(x, y0 + colH + 0.12, zz);
    temple.add(c, b, cp);
  }
  const ey = y0 + colH + 0.19;
  box(6.1, 0.32, 3.0, ey + 0.16);
  box(6.3, 0.1, 3.2, ey + 0.37);
  const tri = new THREE.Shape(); tri.moveTo(-3.15, 0); tri.lineTo(3.15, 0); tri.lineTo(0, 1.05); tri.closePath();
  const pg = new THREE.ExtrudeGeometry(tri, { depth: 3.0, bevelEnabled: false }); pg.translate(0, 0, -1.5);
  const ped = new THREE.Mesh(pg, stone); ped.position.y = ey + 0.42; temple.add(ped);
  const tri2 = new THREE.Shape(); tri2.moveTo(-2.6, 0.02); tri2.lineTo(2.6, 0.02); tri2.lineTo(0, 0.82); tri2.closePath();
  const pg2 = new THREE.ExtrudeGeometry(tri2, { depth: 0.05, bevelEnabled: false });
  for (const zz of [1.5, -1.55]) { const p2 = new THREE.Mesh(pg2, stoneDark); p2.position.set(0, ey + 0.42, zz); temple.add(p2); }
  temple.position.y = -2.3;

  // flores ao redor da base
  const fl = new THREE.Group(); scene.add(fl); fl.position.y = -2.3;
  const stemG = new THREE.CylinderGeometry(0.01, 0.015, 1, 4); stemG.translate(0, 0.5, 0);
  const bloomG = new THREE.IcosahedronGeometry(0.07, 1);
  const N = isMobile ? 90 : 220;
  const stems = new THREE.InstancedMesh(stemG, new THREE.MeshStandardMaterial({ color: '#3a2f7d', roughness: 0.8 }), N);
  const blooms = new THREE.InstancedMesh(bloomG, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.5, emissive: '#2a1d70', emissiveIntensity: 0.4 }), N * 2);
  const d = new THREE.Object3D(); const cols = ['#6a50d4', '#8a70e6', '#a995f2', '#5a43b8'].map(c => new THREE.Color(c));
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    let x, z; do { x = (rnd() - 0.5) * 11; z = (rnd() - 0.5) * 6; } while (Math.abs(x) < 3.6 && Math.abs(z) < 1.9);
    const s = 0.3 + rnd() * 0.6;
    d.position.set(x, 0, z); d.rotation.set((rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4); d.scale.set(1, s, 1); d.updateMatrix(); stems.setMatrixAt(i, d.matrix);
    for (let j = 0; j < 2; j++) {
      d.position.set(x + d.rotation.z * -s, s - j * 0.12, z); d.scale.setScalar(0.8 + rnd() * 0.8); d.updateMatrix(); blooms.setMatrixAt(i * 2 + j, d.matrix); blooms.setColorAt(i * 2 + j, cols[(rnd() * 4) | 0]);
    }
  }
  fl.add(stems, blooms);

  let tx = 0, hov = false, yaw = 0.5, spinBoost = 0;
  host.addEventListener('pointerenter', () => hov = true);
  host.addEventListener('pointerleave', () => { hov = false; tx = 0; });
  host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 2; });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const dist = w / h < 1.2 ? 24 : 17.5; camera.position.set(0, 4.2, dist); camera.lookAt(0, 0.4, 0); camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  let T = 0;
  loopWhenVisible(host, dt => {
    T += dt;
    const target = 0.55 + (hov ? tx * 0.9 : Math.sin(T * 0.35) * 0.25) + spinBoost;
    yaw += (target - yaw) * 0.05;
    temple.rotation.y = yaw; fl.rotation.y = yaw;
    spinBoost *= 0.96;
    renderer.render(scene, camera);
  });
  return {
    setTint(hex) { tint.set(hex); stone.color.copy(tint); stoneDark.color.copy(tint).multiplyScalar(0.88); spinBoost = Math.PI * 0.5; },
  };
}
