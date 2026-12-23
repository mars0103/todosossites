// Ferramentas 3D. Convenção: a ponta de contato fica na origem, o cabo sobe em +Y, a largura corre em X.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './geo.js';

const metal = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.95, roughness: 0.28 });
const wood = new THREE.MeshPhysicalMaterial({ color: 0xc08a52, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 });
const navy = new THREE.MeshPhysicalMaterial({ color: 0x0d4fa0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });

export const toolUniforms = {
  uPaint: { value: new THREE.Color('#D9C15B') },
  uBend: { value: new THREE.Vector3() },       // arrasto das cerdas, mundo
  uPlaneP: { value: new THREE.Vector3(0, 0, -999) },
  uPlaneN: { value: new THREE.Vector3(0, 0, 1) },
  uPress: { value: 0 },
};

function bristleMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.2, color: 0xffffff });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, toolUniforms);
    sh.vertexShader = `uniform vec3 uBend, uPlaneP, uPlaneN; uniform float uPress; varying float vTip; varying float vShade;\n` +
      sh.vertexShader.replace('#include <project_vertex>', `
        vec4 wp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        float t = clamp(0.5 - position.y, 0.0, 1.0);
        vTip = t; vShade = fract(float(gl_InstanceID) * 0.6180339);
        wp.xyz += uBend * t * t * (0.85 + vShade * 0.3);
        // o que atravessaria a parede deita sobre ela, arrastado
        float d = dot(wp.xyz - uPlaneP, uPlaneN) - 0.004 - vShade * 0.006;
        if (d < 0.0) { wp.xyz -= uPlaneN * d; wp.xyz += normalize(uBend + vec3(1e-5)) * (-d) * 0.9; }
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = 'uniform vec3 uPaint; varying float vTip; varying float vShade;\n' +
      sh.fragmentShader.replace('#include <color_fragment>', `
        vec3 hair = mix(vec3(0.16, 0.10, 0.055), vec3(0.55, 0.38, 0.2), vShade);
        float load = smoothstep(0.34, 0.5, vTip + (vShade - 0.5) * 0.16);
        diffuseColor.rgb = mix(hair, uPaint * (0.88 + vShade * 0.24), load);`);
  };
  m.customProgramCacheKey = () => 'coral-bristle';
  return m;
}

function handleGeo() {
  const pts = [[0, 0], [0.022, 0], [0.02, 0.05], [0.014, 0.09], [0.017, 0.17], [0.023, 0.23], [0.02, 0.262], [0.009, 0.276], [0, 0.278]]
    .map(p => new THREE.Vector2(...p));
  return new THREE.LatheGeometry(pts, 32);
}

export function makeBrush(width) {
  const g = new THREE.Group();
  const BL = 0.085, depth = 0.03;
  const n = Math.round(width * 1500) + 60;
  const geo = new THREE.CylinderGeometry(0.0016, 0.00045, 1, 5, 6, false);
  const inst = new THREE.InstancedMesh(geo, bristleMaterial(), n);
  inst.frustumCulled = false;
  const mtx = new THREE.Matrix4(), rows = 6, per = Math.ceil(n / rows);
  for (let i = 0; i < n; i++) {
    const col = i % per, row = Math.floor(i / per);
    const x = (col / (per - 1) - 0.5) * (width - 0.006) + (Math.random() - 0.5) * 0.004;
    const z = (row / (rows - 1) - 0.5) * (depth - 0.006) + (Math.random() - 0.5) * 0.003;
    const len = BL * (0.92 + Math.random() * 0.1);
    mtx.makeScale(1.35, len, 1.35).setPosition(x, BL - len / 2, z);
    inst.setMatrixAt(i, mtx);
  }
  g.add(inst);
  const ferr = new THREE.Mesh(RoundedBoxGeometry(width + 0.006, 0.055, depth + 0.006, 0.006), metal);
  ferr.position.y = BL + 0.024; g.add(ferr);
  for (const y of [0.012, 0.04]) {
    const band = new THREE.Mesh(RoundedBoxGeometry(width + 0.01, 0.005, depth + 0.01, 0.002), metal);
    band.position.y = BL + y; g.add(band);
  }
  // pescoço de madeira em forma de pá
  const s = new THREE.Shape(), w = width / 2;
  s.moveTo(-w, 0); s.lineTo(w, 0); s.bezierCurveTo(w, 0.05, 0.022, 0.04, 0.018, 0.1);
  s.lineTo(-0.018, 0.1); s.bezierCurveTo(-0.022, 0.04, -w, 0.05, -w, 0);
  const neck = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelSize: 0.004, bevelThickness: 0.005, bevelSegments: 3 }), wood);
  neck.position.set(0, BL + 0.05, -0.007); g.add(neck);
  const h = new THREE.Mesh(handleGeo(), navy); h.position.y = BL + 0.13; h.scale.set(1.05, 0.85, 0.75); g.add(h);
  return g;
}

export function makeRoller(width) {
  const g = new THREE.Group();
  const R = 0.052;
  const spin = new THREE.Group(); spin.position.y = 0;
  const geo = new THREE.CylinderGeometry(R, R, width, 72, 60, true).rotateZ(Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (Math.sin(x * 910 + y * 1370) * Math.sin(z * 1130 - x * 730)) * 0.045;
    p.setXYZ(i, x, y * k, z * k);
  }
  geo.computeVertexNormals();
  const fabric = new THREE.MeshPhysicalMaterial({ roughness: 0.5, sheen: 1, sheenRoughness: 0.5, clearcoat: 0.3 });
  fabric.color = toolUniforms.uPaint.value;
  spin.add(new THREE.Mesh(geo, fabric));
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.86, R * 0.86, 0.018, 32).rotateZ(Math.PI / 2), navy);
    cap.position.x = s * (width / 2 + 0.007); spin.add(cap);
  }
  g.add(spin);
  const w = width / 2 + 0.03;
  const curve = new THREE.CatmullRomCurve3([
    [width / 2 - 0.02, 0, 0], [w, 0, 0], [w, 0.05, 0.02], [w * 0.55, 0.11, 0.045], [0, 0.135, 0.06], [0, 0.2, 0.07],
  ].map(v => new THREE.Vector3(...v)), false, 'catmullrom', 0.12);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.006, 10), metal));
  const h = new THREE.Mesh(handleGeo(), navy); h.position.set(0, 0.19, 0.07); h.scale.setScalar(1.15); g.add(h);
  g.userData.spin = spin; g.userData.radius = R;
  return g;
}

export function makeEraser() {
  const g = new THREE.Group();
  const sponge = new THREE.Mesh(RoundedBoxGeometry(0.26, 0.07, 0.1, 0.022), new THREE.MeshStandardMaterial({ color: 0xf2e7c4, roughness: 0.95 }));
  sponge.position.y = 0.035; g.add(sponge);
  const grip = new THREE.Mesh(RoundedBoxGeometry(0.24, 0.04, 0.085, 0.016), navy);
  grip.position.y = 0.088; g.add(grip);
  return g;
}

export function makeBucket() {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.15, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }));
  const paintMat = new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1 });
  paintMat.color = toolUniforms.uPaint.value;
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.081, 40).rotateX(-Math.PI / 2), paintMat);
  top.position.y = 0.056;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.005, 10, 48).rotateX(Math.PI / 2), metal); rim.position.y = 0.075;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0035, 8, 40, Math.PI), metal); handle.position.y = 0.06;
  const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.07, 6, 12), paintMat); drip.position.set(-0.084, 0.035, 0); drip.scale.z = 1.6;
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.072, 32).rotateX(Math.PI / 2), metal); base.position.y = -0.075;
  inner.add(body, top, rim, handle, drip, base);
  inner.rotation.z = 0.7; inner.position.set(0.09, 0.07, 0);
  g.add(inner);
  return g;
}
