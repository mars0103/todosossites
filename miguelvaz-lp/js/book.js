import * as THREE from 'three';

export const TAU = Math.PI * 2;
const W = 1, H = 1.56, D = 0.2, FOV = 28, DIST = 10;

const loader = new THREE.TextureLoader();
const tex = (url, aniso) => new Promise((res, rej) => loader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; res(t); }, undefined, rej));

/* ---------- texturas de papel desenhadas em canvas (pequenas) ---------- */
const CREAM = '#F4EEDD', GREEN = '#1E9B2F', DEEP = '#0B4A1B', INK = '#111';
function canvasTex(w, h, draw, aniso) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
function rings(g, cx, cy, n, r0, step, col, lw, sx = 1, sy = 1.25) {
  g.strokeStyle = col; g.lineWidth = lw;
  for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(cx, cy, (r0 + i * step) * sx, (r0 + i * step) * sy, 0, 0, TAU); g.stroke(); }
}
const TITLES = ['o pombo', 'a janela', 'a chinela', 'a louça', 'a chuva', 'o vento', 'o mar'];
function pageTex(i, side, aniso) {
  return canvasTex(512, 800, (g, w, h) => {
    // papel
    g.fillStyle = CREAM; g.fillRect(0, 0, w, h);
    // sombra da dobra (lombada) — lado interno
    const gr = g.createLinearGradient(side === 'L' ? w : 0, 0, side === 'L' ? w - 90 : 90, 0);
    gr.addColorStop(0, 'rgba(60,50,20,.22)'); gr.addColorStop(1, 'rgba(60,50,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = INK; g.textAlign = 'left';
    const pad = 62;
    g.font = '600 15px Figtree, sans-serif'; g.fillStyle = '#6b6650';
    g.fillText('CONVERSA ' + String(i * 2 + (side === 'L' ? 1 : 2)).padStart(2, '0'), pad, 86);
    g.fillStyle = INK; g.font = '900 54px Fraunces, serif';
    const t = TITLES[(i * 2 + (side === 'L' ? 0 : 1)) % TITLES.length];
    g.fillText('com', pad, 160); g.fillText(t + '.', pad, 218);
    // anéis (marca do livro)
    g.save(); g.beginPath(); g.rect(pad, 262, w - pad * 2, 118); g.clip();
    rings(g, w / 2, 410, 6, 26, 24, GREEN, 5, 1.7, 1); g.restore();
    // "texto"
    g.fillStyle = '#cfc8b0';
    let y = 420; const lens = [1, .96, .99, .9, .97, .62, 0, 1, .94, .98, .88, .55];
    for (const L of lens) { if (L) g.fillRect(pad, y, (w - pad * 2) * L, 8); y += 22; }
    g.fillStyle = '#8c866c'; g.font = '600 14px Figtree, sans-serif';
    g.textAlign = side === 'L' ? 'left' : 'right';
    g.fillText(String(12 + i * 2 + (side === 'L' ? 0 : 1)), side === 'L' ? pad : w - pad, h - 44);
  }, aniso);
}
function innerCoverTex(aniso) { // guarda: verde com ondas
  return canvasTex(512, 800, (g, w, h) => {
    g.fillStyle = GREEN; g.fillRect(0, 0, w, h);
    rings(g, w * 0.5, h * 0.55, 12, 40, 34, 'rgba(244,238,221,.55)', 6, 1.1, 1.3);
    const gr = g.createLinearGradient(w, 0, w - 80, 0); gr.addColorStop(0, 'rgba(0,40,10,.35)'); gr.addColorStop(1, 'rgba(0,40,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, aniso);
}
function titlePageTex(aniso) {
  return canvasTex(512, 800, (g, w, h) => {
    g.fillStyle = CREAM; g.fillRect(0, 0, w, h);
    g.fillStyle = INK; g.textAlign = 'center';
    g.font = '900 62px Fraunces, serif'; g.fillText('Conversa', w / 2, 300); g.fillText('de Doido', w / 2, 366);
    g.font = '600 16px Figtree, sans-serif'; g.fillStyle = '#6b6650';
    g.fillText('M I G U E L   V A Z', w / 2, 430);
    rings(g, w / 2, 560, 4, 16, 18, GREEN, 5, 1.3, 1.5);
  }, aniso);
}
function edgeTex(vertical, aniso) { // bordas das folhas
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#efe8d3'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const p = Math.random() * 256, a = 0.06 + Math.random() * 0.14;
      g.fillStyle = `rgba(120,105,60,${a})`;
      if (vertical) g.fillRect(p, 0, 1 + Math.random(), h); else g.fillRect(0, p, w, 1 + Math.random());
    }
  }, aniso);
}
function shadowTex() {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }, 1);
}

/* ---------- livro ---------- */
export async function createBook(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    if (!renderer.getContext()) throw new Error('nogl');
  } catch (e) { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 40); camera.position.set(0, 0, DIST);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6f2e0, 1.85));
  const key = new THREE.DirectionalLight(0xfff3dc, 1.45); key.position.set(-3, 4, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfffd0, 0.7); rim.position.set(4, 1, -3); scene.add(rim);

  const [front, back, spine] = await Promise.all([tex('assets/tex-front.webp', aniso), tex('assets/tex-back.webp', aniso), tex('assets/tex-spine.webp', aniso)]);
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, ...o });

  const root = new THREE.Group();   // pose da tela
  const inner = new THREE.Group();  // deslocamento do livro aberto
  root.add(inner); scene.add(root);

  // sombra suave atrás
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.9), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.3 }));
  scene.add(sh);

  const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  // bloco de páginas
  const eV = edgeTex(true, aniso), eH = edgeTex(false, aniso);
  const pageEdge = [std({ map: eV }), std({ color: 0x777777 }), std({ map: eH }), std({ map: eH }), std({ map: null, color: CREAM }), std({ color: CREAM })];
  const lastPage = titlePageTex(aniso);
  pageEdge[4] = std({ map: lastPage });
  const block = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, H - 0.05, D - 0.03), pageEdge);
  block.position.x = 0.012; inner.add(block);

  // capa traseira
  const bk = plane(W, H, std({ map: back })); bk.position.z = -D / 2; bk.rotation.y = Math.PI; inner.add(bk);
  const bkIn = plane(W, H, std({ color: GREEN })); bkIn.position.z = -D / 2 + 0.002; inner.add(bkIn);
  // lombada
  const sp = plane(D + 0.004, H, std({ map: spine })); sp.position.x = -W / 2; sp.rotation.y = -Math.PI / 2; inner.add(sp);

  // capa frontal articulada
  const coverPivot = new THREE.Group(); coverPivot.position.set(-W / 2, 0, D / 2); inner.add(coverPivot);
  const cf = plane(W, H, std({ map: front })); cf.position.x = W / 2; coverPivot.add(cf);
  const cin = plane(W, H, std({ map: innerCoverTex(aniso) })); cin.position.x = W / 2; cin.position.z = -0.002; cin.rotation.y = Math.PI; coverPivot.add(cin);

  // folhas
  const leaves = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Group(); p.position.set(-W / 2 + 0.012, 0, D / 2 - 0.045 - i * 0.012); inner.add(p);
    const a = plane(W - 0.04, H - 0.07, std({ map: pageTex(i, 'R', aniso) })); a.position.x = (W - 0.04) / 2; p.add(a);
    const b = plane(W - 0.04, H - 0.07, std({ map: pageTex(i, 'L', aniso) })); b.position.x = (W - 0.04) / 2; b.position.z = -0.001; b.rotation.y = Math.PI; p.add(b);
    leaves.push(p);
  }

  /* ---------- pose ---------- */
  let vw = 1, vh = 1, wpp = 1, pr = Math.min(devicePixelRatio, 1.5), maxPr = pr;
  const pose = { sx: 0, sy: 0, h: 0.6, rx: 0, ry: 0, rz: 0, open: 0, l: [0, 0, 0], a: 1, ox: 0, oy: 0 };
  const user = { yaw: 0, pitch: 0 };
  const screen = { x: 0, y: 0, w: 0, h: 0 }; // retângulo do livro em px (para hit area/fallback)

  function resize(w, h) {
    vw = w; vh = h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    wpp = 2 * Math.tan(FOV * Math.PI / 360) * DIST / h;
  }
  function setPR(v) { pr = Math.max(0.75, Math.min(maxPr, v)); renderer.setPixelRatio(pr); renderer.setSize(vw, vh, false); }

  function apply() {
    const s = (pose.h * vh * wpp) / H;
    root.scale.setScalar(Math.max(s * pose.a, 0.0001));
    root.visible = pose.a > 0.01;
    root.position.set(pose.sx * vw * wpp, -pose.sy * vh * wpp, 0);
    root.rotation.set(pose.rx + user.pitch, pose.ry + user.yaw, pose.rz);
    inner.position.x = pose.open * W * 0.5 * 0.95;
    coverPivot.rotation.y = -Math.PI * 0.96 * pose.open;
    for (let i = 0; i < 3; i++) {
      const l = pose.l[i], zc = D / 2 - 0.03 - i * 0.01, zo = D / 2 + 0.012 * (i + 1);
      leaves[i].rotation.y = -Math.PI * (0.955 + i * 0.004) * l;
      leaves[i].position.z = zc + (zo - zc) * Math.min(1, l * 2.2);
    }
    sh.material.opacity = 0.32 * Math.min(1, pose.a) * (1 - pose.open * 0.5);
    sh.position.set(root.position.x + 0.05 * s, root.position.y - 0.62 * s, -1.2); sh.scale.setScalar(Math.max(s * pose.a, 0.0001));
    const sw = s * pose.a;
    screen.w = (W * (1 + pose.open)) * sw / wpp * 0.9; screen.h = H * sw / wpp;
    screen.x = vw / 2 + pose.sx * vw; screen.y = vh / 2 + pose.sy * vh;
  }
  function render() { apply(); renderer.render(scene, camera); }

  return { renderer, pose, user, screen, resize, render, setPR, get pr() { return pr; }, dispose() { renderer.dispose(); } };
}
