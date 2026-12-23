// Cartão de embarque: textura desenhada em canvas (também usada para salvar PNG) e cena 3D da impressora.
import * as THREE from 'three';
import { loadImg, ASSET } from './plane.js';
import { hash, rng } from './data.js';

export const TW = 2400, TH = 960;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

export async function drawTicket(cv, d) {
  cv.width = TW; cv.height = TH;
  const c = cv.getContext('2d');
  const [word, wordW, mosaic] = await Promise.all([loadImg(ASSET + 'azul-word.svg'), loadImg(ASSET + 'azul-word-white.svg'), loadImg(ASSET + 'azul-mosaic.svg')]);
  c.clearRect(0, 0, TW, TH);
  const SPL = 1700; // início do canhoto
  // corpo com furos laterais no corte
  c.save();
  rr(c, 0, 0, TW, TH, 52); c.clip();
  c.fillStyle = '#f3f6fb'; c.fillRect(0, 0, TW, TH);
  // faixa superior
  const g = c.createLinearGradient(0, 0, TW, 0); g.addColorStop(0, '#07245f'); g.addColorStop(0.6, '#0b3aa0'); g.addColorStop(1, '#0a2f86');
  c.fillStyle = g; c.fillRect(0, 0, TW, 168);
  // mosaico de marca na faixa
  c.globalAlpha = 0.9; c.drawImage(mosaic, 1010, -34, 235, 230); c.globalAlpha = 1;
  c.drawImage(wordW, 70, 34, 300, 123);
  c.fillStyle = '#ffffff'; c.font = '600 44px Figtree, sans-serif'; c.textBaseline = 'middle';
  c.fillText('Cartão de embarque', 440, 96);
  c.fillStyle = 'rgba(255,255,255,.7)'; c.font = '500 30px Figtree, sans-serif'; c.textAlign = 'right';
  c.fillText('Conceito de design', SPL - 60 + 0, 96); c.textAlign = 'left';
  c.fillStyle = '#f6a124'; c.fillRect(0, 168, TW, 8);
  // marca d'água
  c.globalAlpha = 0.07; c.drawImage(mosaic, 700, 230, 780, 764); c.globalAlpha = 1;

  // rota
  const dark = '#0a1f4e', mute = '#5d6b8a';
  c.textBaseline = 'alphabetic';
  c.fillStyle = mute; c.font = '500 32px Figtree, sans-serif'; c.fillText('De', 70, 248); c.fillText('Para', 770, 248);
  c.fillStyle = dark; c.font = '700 118px Figtree, sans-serif';
  const fit = (t, max, size) => { c.font = `700 ${size}px Figtree, sans-serif`; while (c.measureText(t).width > max && size > 50) { size -= 4; c.font = `700 ${size}px Figtree, sans-serif`; } };
  fit(d.from.name, 640, 118); c.fillText(d.from.name, 70, 372);
  fit(d.to.name, 760, 118); c.fillText(d.to.name, 770, 372);
  c.fillStyle = mute; c.font = '500 34px Figtree, sans-serif'; c.fillText(`${d.from.code}  ${d.from.apt}`, 70, 424); c.fillText(`${d.to.code}  ${d.to.apt}`, 770, 424);
  // avião entre as cidades
  c.save(); c.translate(690, 322); c.fillStyle = '#0b3aa0'; c.beginPath(); c.moveTo(46, 0); c.quadraticCurveTo(40, -8, 18, -8); c.lineTo(-6, -40); c.lineTo(-18, -40); c.lineTo(-8, -8); c.lineTo(-34, -8); c.lineTo(-44, -20); c.lineTo(-52, -20); c.lineTo(-46, 0); c.lineTo(-52, 20); c.lineTo(-44, 20); c.lineTo(-34, 8); c.lineTo(-8, 8); c.lineTo(-18, 40); c.lineTo(-6, 40); c.lineTo(18, 8); c.quadraticCurveTo(40, 8, 46, 0); c.closePath(); c.fill(); c.restore();
  c.save(); c.strokeStyle = '#c3cde2'; c.lineWidth = 3; c.setLineDash([2, 14]); c.lineCap = 'round'; c.beginPath(); c.moveTo(70, 470); c.lineTo(SPL - 70, 470); c.stroke(); c.restore();

  // campos
  const field = (x, y, label, val, size = 50) => {
    c.fillStyle = mute; c.font = '500 30px Figtree, sans-serif'; c.fillText(label, x, y);
    c.fillStyle = dark; c.font = `700 ${size}px Figtree, sans-serif`; c.fillText(val, x, y + (size > 60 ? 80 : 58));
  };
  c.fillStyle = mute; c.font = '500 30px Figtree, sans-serif'; c.fillText('Passageiro', 70, 536);
  c.fillStyle = dark; fit(d.name, 960, 70); c.fillText(d.name, 70, 604);
  field(70, 676, 'Voo', d.fnum); field(380, 676, 'Data', d.date); field(70, 810, 'Embarque', d.board); field(380, 810, 'Portão', d.gate);
  field(790, 676, 'Assento', d.seat, 84); field(790, 810, 'Tarifa', d.fare, 50);
  if (d.extra) { c.fillStyle = mute; c.font = '500 28px Figtree, sans-serif'; c.fillText(d.extra, 1120, 726); }
  // código de barras decorativo
  const r = rng(hash(d.name + d.fnum)); let x = 1120;
  c.fillStyle = dark; while (x < SPL - 70) { const w = 3 + Math.floor(r() * 7); c.fillRect(x, 770, w, 118); x += w + 3 + Math.floor(r() * 6); }
  c.fillStyle = mute; c.font = '500 24px Figtree, sans-serif'; c.fillText('Código decorativo, sem validade', 1120, 922);

  // perfuração e canhoto
  c.fillStyle = '#e4eaf5'; c.fillRect(SPL, 176, TW - SPL, TH - 176);
  c.fillStyle = g; c.fillRect(SPL, 0, TW - SPL, 168);
  c.drawImage(wordW, SPL + 70, 42, 270, 110);
  c.fillStyle = '#f6a124'; c.fillRect(SPL, 168, TW - SPL, 8);
  c.fillStyle = mute; c.font = '500 28px Figtree, sans-serif'; c.fillText('Assento', SPL + 70, 256);
  c.fillStyle = dark; c.font = '700 120px Figtree, sans-serif'; c.fillText(d.seat, SPL + 70, 372);
  c.font = '500 28px Figtree, sans-serif'; c.fillStyle = mute; c.fillText('Voo', SPL + 70, 440); c.fillText('Portão', SPL + 330, 440);
  c.fillStyle = dark; c.font = '700 44px Figtree, sans-serif'; c.fillText(d.fnum, SPL + 70, 490); c.fillText(d.gate, SPL + 330, 490);
  c.fillStyle = mute; c.font = '500 28px Figtree, sans-serif'; c.fillText(`${d.from.code} para ${d.to.code}`, SPL + 70, 556);
  c.fillText(d.date + '  ' + d.board, SPL + 70, 600);
  c.fillStyle = dark; fit(d.name, TW - SPL - 120, 38); c.fillText(d.name, SPL + 70, 660);
  // QR decorativo (não codifica nada)
  const qx = SPL + 160, qy = 710, q = 200, n = 21, cs = q / n; const r2 = rng(hash(d.name) + 7);
  c.fillStyle = '#ffffff'; c.fillRect(qx - 12, qy - 12, q + 24, q + 24); c.fillStyle = dark;
  const finder = (fx, fy) => { c.fillRect(fx, fy, cs * 7, cs * 7); c.fillStyle = '#fff'; c.fillRect(fx + cs, fy + cs, cs * 5, cs * 5); c.fillStyle = dark; c.fillRect(fx + cs * 2, fy + cs * 2, cs * 3, cs * 3); };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const inF = (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9); if (!inF && r2() > 0.5) c.fillRect(qx + i * cs, qy + j * cs, cs, cs); }
  finder(qx, qy); finder(qx + (n - 7) * cs, qy); finder(qx, qy + (n - 7) * cs);
  c.fillStyle = mute; c.font = '500 22px Figtree, sans-serif'; c.fillText('Imagem decorativa', qx + 8, qy + q + 40);
  // linha pontilhada de corte
  c.save(); c.strokeStyle = '#9fb0d1'; c.lineWidth = 4; c.setLineDash([14, 14]); c.beginPath(); c.moveTo(SPL, 190); c.lineTo(SPL, TH - 20); c.stroke(); c.restore();
  c.restore();
  // entalhes do canhoto (transparentes)
  c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(SPL, 0, 26, 0, 7); c.arc(SPL, TH, 26, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
  // texto legal
  return cv;
}

function backCanvas() {
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 480; const c = cv.getContext('2d');
  rr(c, 0, 0, 1200, 480, 26); c.clip();
  const g = c.createLinearGradient(0, 0, 1200, 480); g.addColorStop(0, '#0a2f86'); g.addColorStop(1, '#051a4e'); c.fillStyle = g; c.fillRect(0, 0, 1200, 480);
  return cv;
}

export async function createTicketScene(renderer) {
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 100);
  const api = { scene, camera, enabled: false, canvas: document.createElement('canvas'), t: 0, playing: false, done: false, onDone: null, mx: 0, my: 0 };
  // fundo
  { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const c = cv.getContext('2d'); const g = c.createRadialGradient(512, 470, 30, 512, 512, 760); g.addColorStop(0, '#1d4fc0'); g.addColorStop(0.4, '#0d3290'); g.addColorStop(0.75, '#06205f'); g.addColorStop(1, '#030f33'); c.fillStyle = g; c.fillRect(0, 0, 1024, 1024);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  const mosaic = await loadImg(ASSET + 'azul-mosaic.svg');
  // quadradinhos flutuantes (mosaico)
  const pal = ['#16b9e7', '#5162aa', '#3370b6', '#f6a124', '#92c144', '#199bd6', '#e75027'];
  const sq = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.35 }), 70);
  const sqD = []; { let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const col = new THREE.Color();
    for (let i = 0; i < 70; i++) { sqD.push({ x: (rnd() - .5) * 16, y: (rnd() - .5) * 8, z: -3 - rnd() * 6, s: 0.15 + rnd() * 0.5, sp: 0.05 + rnd() * 0.15, ph: rnd() * 6 }); sq.setColorAt(i, col.set(pal[i % pal.length])); } }
  scene.add(sq);
  // piso espelhado
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: '#0a2160', roughness: 0.35, metalness: 0.55 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.05; scene.add(floor);
  scene.add(new THREE.HemisphereLight('#bcd2ff', '#0a1c50', 1.1));
  const key = new THREE.SpotLight('#fff1dc', 90, 30, 0.5, 0.6, 1.4); key.position.set(-3, 5, 5); key.target.position.set(0, 0, 0); scene.add(key, key.target);
  const rim = new THREE.PointLight('#4d8dff', 30, 20, 1.5); rim.position.set(4, 2, -3); scene.add(rim);
  // impressora
  const pr = new THREE.Group(); scene.add(pr);
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.15, 1.7), new THREE.MeshPhysicalMaterial({ color: '#0b2a70', roughness: 0.28, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 })); body.position.y = -0.45; pr.add(body);
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.22, 1.7), new THREE.MeshPhysicalMaterial({ color: '#f1f4fa', roughness: 0.3, clearcoat: 1 })); top.position.y = 0.2; pr.add(top);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.07, 0.06), new THREE.MeshBasicMaterial({ color: '#02050f' })); slot.position.set(0, -0.12, 0.86); pr.add(slot);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: '#58ff9a' })); led.position.set(1.3, -0.45, 0.86); pr.add(led);
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#0b2a70'; c.fillRect(0, 0, 512, 256); c.drawImage(mosaic, 160, 30, 190, 186);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const dec = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshBasicMaterial({ map: t })); dec.rotation.x = -Math.PI / 2; dec.position.set(-0.8, 0.312, 0.1); pr.add(dec); }
  // bilhete
  const tc = api.canvas;
  const ticketTex = new THREE.CanvasTexture(tc); ticketTex.colorSpace = THREE.SRGBColorSpace; ticketTex.anisotropy = 16;
  const bk = new THREE.CanvasTexture(backCanvas()); bk.colorSpace = THREE.SRGBColorSpace;
  const TWm = 2.5, THm = TWm * TH / TW;
  const faceMat = new THREE.MeshStandardMaterial({ map: ticketTex, transparent: true, alphaTest: 0.05, roughness: 0.55, emissive: '#ffffff', emissiveMap: ticketTex, emissiveIntensity: 0.22 });
  const ticket = new THREE.Group(); scene.add(ticket);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(TWm, THm), faceMat); front.position.z = 0.006; ticket.add(front);
  const backM = new THREE.Mesh(new THREE.PlaneGeometry(TWm, THm), new THREE.MeshStandardMaterial({ map: bk, roughness: 0.5, transparent: true })); backM.rotation.y = Math.PI; backM.position.z = -0.006; ticket.add(backM);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(TWm - 0.07, THm - 0.07, 0.01), new THREE.MeshStandardMaterial({ color: '#e9eef8', roughness: 0.6 })); ticket.add(slab);
  const shadow = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'); const g = c.createRadialGradient(128, 64, 0, 128, 64, 120); g.addColorStop(0, 'rgba(0,0,10,.55)'); g.addColorStop(1, 'rgba(0,0,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 128); const t = new THREE.CanvasTexture(cv); const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = -1.03; scene.add(m); return m; })();

  api.setData = async d => { await drawTicket(tc, d); ticketTex.needsUpdate = true; };
  api.play = () => { api.t = 0; api.playing = true; api.done = false; };
  api.reset = () => { api.t = 0; api.playing = false; api.done = false; };
  const pose = t => {
    // fases: 0-1.0 impressora vibra; 1.0-3.4 sai horizontal; 3.4-4.8 levanta e vem pra frente
    const e = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
    const out = e((t - 0.9) / 2.4), up = e((t - 3.4) / 1.5);
    const z0 = -0.2 + out * 1.55; // sai da fenda
    const rise = e((t - 3.4) / 1.5);
    ticket.position.set(0, -0.12 + rise * 0.78, z0 + rise * 0.95);
    ticket.rotation.x = -Math.PI / 2 * (1 - rise);
    const sc = 1 + rise * 0.18; ticket.scale.setScalar(sc);
    pr.position.set(0, 0, -0.15 + out * 0); pr.position.y = rise * -0.45;
    const buzz = t < 3.3 && t > 0.7 ? Math.sin(t * 90) * 0.004 : 0; pr.position.x = buzz;
    led.material.color.set(t < 3.4 ? ((t * 6 | 0) % 2 ? '#58ff9a' : '#0b3a22') : '#58ff9a');
    return rise;
  };
  api.update = (dt, time) => {
    if (api.playing) { api.t += dt; if (api.t > 4.9 && !api.done) { api.done = true; api.onDone && api.onDone(); } }
    const rise = pose(api.playing || api.done ? api.t : 0);
    const k = Math.min(1, rise);
    // flutuar e inclinar com o mouse
    const fl = Math.sin(time * 1.1) * 0.03 * k;
    ticket.position.y += fl; ticket.rotation.y += ((api.mx * 0.35) - ticket.rotation.y) * Math.min(1, dt * 4) * k;
    const asp = innerWidth / innerHeight; const need = (TWm * 1.18) / (2 * Math.tan(camera.fov * Math.PI / 360) * asp);
    const dist = Math.max(need * 1.12, 4.2);
    camera.position.set(0, 0.55 + 0.1 * (1 - k), lerpC(7.4, dist + 0.2, k));
    camera.lookAt(0, 0.08 + k * 0.25, 0.4);
    sq.rotation.z = time * 0.01;
    sqD.forEach((s, i) => { const m = new THREE.Matrix4(); m.compose(new THREE.Vector3(s.x + Math.sin(time * s.sp + s.ph) * 0.4, s.y + Math.cos(time * s.sp * 1.2 + s.ph) * 0.3, s.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, time * s.sp + s.ph)), new THREE.Vector3(s.s, s.s, 1)); sq.setMatrixAt(i, m); }); sq.instanceMatrix.needsUpdate = true;
    shadow.material.opacity = 1 - k * 0.4;
  };
  const lerpC = (a, b, t) => a + (b - a) * t;
  api.resize = (w, h) => { camera.aspect = w / h; camera.updateProjectionMatrix(); };
  api.finalPose = () => { api.t = 5; api.playing = true; api.done = true; };
  return api;
}
