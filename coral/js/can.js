// Lata de tinta modelada em código, com rótulo desenhado em canvas a partir do logo oficial.
import * as THREE from 'three';
import { toolUniforms } from './tools.js';

export const CAN_R = 0.55, CAN_H = 1.15;

const tin = new THREE.MeshStandardMaterial({ color: 0xd4d8de, metalness: 0.95, roughness: 0.27 });
const tinIn = new THREE.MeshStandardMaterial({ color: 0xaab0ba, metalness: 0.9, roughness: 0.35, side: THREE.BackSide });

export const paintGloss = new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
paintGloss.color = toolUniforms.uPaint.value;

export const loadImage = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// recorta o branco em volta do logo de 600 px
function cropLogo(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4;
    if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  const out = document.createElement('canvas'); out.width = x1 - x0 + 9; out.height = y1 - y0 + 9;
  out.getContext('2d').drawImage(c, x0 - 4, y0 - 4, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}
function tinted(img, w, color) {
  const h = w * img.height / img.width;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, w, h);
  return c;
}

export function makeLabel(logo600, wordmark) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 610;
  const g = c.getContext('2d');
  const logo = cropLogo(logo600);
  const white = tinted(wordmark, 320, '#ffffff');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;

  const draw = (hex, name) => {
    const W = c.width, H = c.height;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0f57ad'); bg.addColorStop(1, '#0a2f6e');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // onda de tinta na cor escolhida, dando a volta na lata
    const wave = (y, amp, ph, fill) => {
      g.fillStyle = fill; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / W * Math.PI * 6 + ph) * amp + Math.sin(x / W * Math.PI * 14 + ph * 2) * amp * 0.3);
      g.lineTo(W, H); g.fill();
    };
    wave(448, 30, 0.6, 'rgba(255,255,255,.92)');
    wave(470, 34, 1.1, hex);
    // painel da frente
    g.fillStyle = '#f4f1ea';
    g.beginPath(); g.roundRect(W / 2 - 340, 26, 680, 398, 44); g.fill();
    const lw = 500, lh = lw * logo.height / logo.width;
    g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high';
    g.drawImage(logo, W / 2 - lw / 2, 46, lw, lh); g.restore();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#16255c'; g.font = '600 34px Nunito';
    g.fillText('Tinta acrílica  ·  3,6 L', W / 2, 398);
    g.fillStyle = '#fff'; g.font = '800 46px Nunito';
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10;
    g.fillText(name, W / 2, 570); g.shadowBlur = 0;
    // laterais e verso
    for (const x of [W * 0.16, W * 0.84]) {
      g.drawImage(white, x - 160, 120);
      g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '600 30px Nunito';
      g.fillText(name, x, 300);
      g.fillStyle = hex; g.beginPath(); g.arc(x, 370, 38, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
    }
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

function ring(r, tube, y) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 96).rotateX(Math.PI / 2), tin);
  m.position.y = y; return m;
}

// escorrido sobre a lateral da lata
export function makeDrip(theta, maxLen, width) {
  const SEG = 28, RAD = 10;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array((SEG + 1) * (RAD + 1) * 3), idx = [];
  for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) {
    const a = i * (RAD + 1) + j, b = a + RAD + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mesh = new THREE.Mesh(geo, paintGloss); mesh.frustumCulled = false;
  let last = -1;
  mesh.userData.set = k => {
    k = Math.max(0, Math.min(1, k));
    if (Math.abs(k - last) < 0.002) return;
    last = k; mesh.visible = k > 0.01;
    const len = maxLen * k;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, y = CAN_H / 2 + 0.012 - t * len;
      const bulb = Math.exp(-((t - 0.88) ** 2) / 0.006) * 0.55;
      let w = width * (1.25 - 0.75 * Math.min(1, t * 2.2) + 0.12 * Math.sin(t * 17 + theta * 9) + bulb);
      if (t > 0.9) w *= Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.1) ** 2));
      const th = theta + Math.sin(t * 5 + theta * 3) * 0.018;
      for (let j = 0; j <= RAD; j++) {
        const a = j / RAD * Math.PI * 2;
        const side = Math.cos(a) * w, out = Math.sin(a) * w * 0.42;
        const r = CAN_R + 0.008 + 0.02 * Math.max(0, 1 - t * 7) + out, ang = th + side / CAN_R;
        pos.set([Math.sin(ang) * r, y, Math.cos(ang) * r], (i * (RAD + 1) + j) * 3);
      }
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  mesh.userData.set(0);
  return mesh;
}

export function makeCan(label) {
  const group = new THREE.Group();
  const R = CAN_R, H = CAN_H;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H - 0.07, 128, 1, true, Math.PI),
    new THREE.MeshPhysicalMaterial({ map: label.tex, roughness: 0.34, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.2 }));
  group.add(body);
  for (const s of [-1, 1]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.035, 128, 1, true), tin);
    band.position.y = s * (H / 2 - 0.0175); group.add(band);
    group.add(ring(R + 0.004, 0.016, s * (H / 2 - 0.035)), ring(R, 0.02, s * H / 2));
  }
  group.add(ring(R - 0.045, 0.012, H / 2 - 0.004));
  const lipShape = new THREE.Mesh(new THREE.RingGeometry(R - 0.05, R, 128).rotateX(-Math.PI / 2), tin);
  lipShape.position.y = H / 2; group.add(lipShape);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.05, R - 0.05, H - 0.02, 96, 1, true), tinIn);
  group.add(inner);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(R, 96).rotateX(Math.PI / 2), tin);
  bottom.position.y = -H / 2; group.add(bottom);

  // superfície da tinta, com redemoinho leve
  const surfGeo = new THREE.RingGeometry(0.001, R - 0.052, 96, 24).rotateX(-Math.PI / 2);
  const sp = surfGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), z = sp.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
    sp.setY(i, Math.sin(r * 26 - a * 2) * 0.011 * Math.min(1, r * 5) * (1 - r / R));
  }
  surfGeo.computeVertexNormals();
  const surface = new THREE.Mesh(surfGeo, paintGloss); surface.position.y = H / 2 - 0.085; group.add(surface);

  // alça de arame com pega de madeira
  const handle = new THREE.Group(); handle.position.y = H / 2 - 0.19;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(R + 0.05, 0.011, 8, 96, Math.PI), tin);
  arc.rotation.x = Math.PI; handle.add(arc);
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 8, 16).rotateZ(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: 0x0d4fa0, roughness: 0.35, clearcoat: 1 }));
  grip.position.y = -(R + 0.05); handle.add(grip);
  handle.rotation.x = -0.32;
  group.add(handle);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 24).rotateZ(Math.PI / 2), tin);
    ear.position.set(s * (R + 0.022), H / 2 - 0.19, 0); group.add(ear);
  }

  // tampa
  const prof = [[0, 0.028], [R * 0.66, 0.028], [R * 0.7, 0.044], [R * 0.76, 0.044], [R * 0.8, 0.02], [R - 0.07, 0.02],
    [R - 0.055, 0.05], [R - 0.012, 0.05], [R, 0.036], [R, 0.004], [R - 0.012, 0.012], [R - 0.05, 0.012]].map(p => new THREE.Vector2(...p));
  const lid = new THREE.Group();
  const lidTop = new THREE.Mesh(new THREE.LatheGeometry(prof.slice().reverse(), 128),
    new THREE.MeshStandardMaterial({ color: 0xd4d8de, metalness: 0.95, roughness: 0.24, side: THREE.DoubleSide }));
  const under = new THREE.Mesh(new THREE.CircleGeometry(R - 0.09, 64).rotateX(Math.PI / 2), paintGloss);
  under.position.y = 0.012;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(R * 0.34, 64).rotateX(-Math.PI / 2), paintGloss);
  dot.position.y = 0.0295;
  lid.add(lidTop, under, dot);
  lid.position.y = H / 2;
  group.add(lid);

  const drips = [makeDrip(-0.42, 0.5, 0.05), makeDrip(0.62, 0.34, 0.038), makeDrip(1.28, 0.8, 0.062), makeDrip(-1.5, 0.28, 0.035)];
  group.add(...drips);
  group.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return { group, lid, drips, surface, handle };
}

// ---------- derramamento: fio de tinta, poça e respingos ----------
export function makePour(floorY) {
  const group = new THREE.Group();
  const SEG = 90, RAD = 24;
  const sGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array((SEG + 1) * (RAD + 1) * 3), idx = [];
  for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) {
    const a = i * (RAD + 1) + j, b = a + RAD + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  sGeo.setIndex(idx); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const stream = new THREE.Mesh(sGeo, paintGloss); stream.frustumCulled = false; group.add(stream);

  const PR = 40, PT = 128;
  const pGeo = new THREE.RingGeometry(0.0001, 1, PT, PR).rotateX(-Math.PI / 2);
  const base = pGeo.attributes.position.array.slice();
  const pool = new THREE.Mesh(pGeo, paintGloss); pool.frustumCulled = false; pool.receiveShadow = false; group.add(pool);

  const ND = 70;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), paintGloss, ND);
  drops.frustumCulled = false; group.add(drops);
  const d = Array.from({ length: ND }, () => ({ life: Math.random(), vx: 0, vy: 0, vz: 0, s: 0 }));
  const M = new THREE.Matrix4(), impact = new THREE.Vector3();

  group.userData.update = (t, dt, lip, dir, head, tail, grow) => {
    // fio
    const v0x = dir.x * 0.75, v0y = Math.min(dir.y * 0.5, -0.1), g = 4.2;
    const fall = lip.y - floorY;
    const T = (v0y + Math.sqrt(v0y * v0y + 2 * g * fall)) / g;
    impact.set(lip.x + v0x * T, floorY, lip.z);
    stream.visible = head > 0.001 && tail < 0.999;
    if (stream.visible) {
      for (let i = 0; i <= SEG; i++) {
        const k = tail + (head - tail) * i / SEG, tt = k * T;
        const x = lip.x + v0x * tt, y = lip.y + v0y * tt - g * tt * tt / 2, z = lip.z;
        let dx = v0x, dy = v0y - g * tt; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
        const wob = Math.sin(k * 23 - t * 9) * 0.09 + Math.sin(k * 51 - t * 15) * 0.05;
        const end = Math.min(1, Math.sin(Math.PI * Math.min(0.5, Math.min(i, SEG - i) / SEG * 9)));
        const rz = (0.15 - 0.09 * Math.sqrt(k)) * (1 + wob) * (0.25 + 0.75 * end);
        const rn = (0.05 + 0.015 * Math.sqrt(k)) * (1 - wob) * (0.25 + 0.75 * end);
        for (let j = 0; j <= RAD; j++) {
          const a = j / RAD * Math.PI * 2, c = Math.cos(a) * rn, s = Math.sin(a) * rz;
          sPos.set([x - dy * c, y + dx * c, z + s + Math.sin(k * 9 - t * 4) * 0.012 * k], (i * (RAD + 1) + j) * 3);
        }
      }
      sGeo.attributes.position.needsUpdate = true; sGeo.computeVertexNormals();
    }
    // poça
    pool.visible = grow > 0.002;
    if (pool.visible) {
      const R = 1.45 * Math.sqrt(grow), p = pGeo.attributes.position.array;
      const flowing = head > 0.98 && tail < 0.9 ? 1 : 0;
      for (let i = 0; i < p.length; i += 3) {
        const bx = base[i], bz = base[i + 2], r = Math.hypot(bx, bz), a = Math.atan2(bz, bx);
        const edge = R * (1 + 0.17 * Math.sin(a * 3 + 1.3) + 0.1 * Math.sin(a * 5 + 4 + t * 0.25) + 0.05 * Math.sin(a * 11));
        const x = impact.x + 0.12 + bx / (r || 1) * r * edge, z = impact.z + bz / (r || 1) * r * edge * 0.72;
        const dist = Math.hypot(x - impact.x, z - impact.z);
        const dome = Math.pow(Math.max(0, 1 - Math.pow(r, 6)), 0.5) * 0.05 * Math.min(1, grow * 8);
        const rip = flowing * Math.sin(dist * 30 - t * 11) * 0.012 * Math.exp(-dist * 3);
        const mound = flowing * Math.exp(-dist * dist * 60) * 0.07;
        p[i] = x; p[i + 1] = floorY + dome + (rip + mound) * (1 - r * r); p[i + 2] = z;
      }
      pGeo.attributes.position.needsUpdate = true; pGeo.computeVertexNormals();
    }
    // respingos
    const emit = head > 0.98 && tail < 0.8;
    for (let i = 0; i < ND; i++) {
      const q = d[i];
      q.life += dt * 1.9;
      if (q.life > 1) {
        if (!emit) { M.makeScale(0, 0, 0); drops.setMatrixAt(i, M); continue; }
        q.life = Math.random() * 0.2;
        const a = Math.random() * Math.PI * 2, sp = 0.25 + Math.random() * 0.8;
        q.vx = Math.cos(a) * sp + 0.25; q.vz = Math.sin(a) * sp * 0.6; q.vy = 0.5 + Math.random() * 1.3;
        q.s = 0.008 + Math.random() ** 2 * 0.026;
      }
      const l = q.life * 0.55, y = floorY + q.vy * l - 2.1 * l * l;
      const s = y > floorY - 0.01 && q.s ? q.s : 0;
      M.makeScale(s, s * 1.25, s).setPosition(impact.x + q.vx * l, y, impact.z + q.vz * l);
      drops.setMatrixAt(i, M);
    }
    drops.instanceMatrix.needsUpdate = true;
    return impact;
  };
  return group;
}
