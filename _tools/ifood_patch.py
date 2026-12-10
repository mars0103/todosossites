import re
p = 'D:/sites/ifood/js/main.js'
s = open(p, encoding='utf-8').read()

def rep(a, b, count=1):
    global s
    if a not in s:
        raise SystemExit('NOT FOUND: ' + a[:80])
    s = s.replace(a, b) if count == 0 else s.replace(a, b, count)

# ---- cabeçalho, imports, marca
rep("   ATACADÃO 3D (conceito não oficial) | main.js", "   iFOOD MERCADO 3D (conceito não oficial) | main.js")
rep("import { PRODUCTS, AISLES, I18N } from './data.js';", "import { PRODUCTS, AISLES, I18N } from './data.js';\nimport { SVGLoader } from '../vendor/SVGLoader.js';")
rep("const BRAND = { blue: '#0B3C8C', blueD: '#072A66', blueDD: '#041A44', orange: '#FF8A00', amber: '#FFB000' };",
    "const BRAND = { blue: '#EA1D2C', blueD: '#B8101E', blueDD: '#8A0B16', orange: '#FFC83D', amber: '#FFC83D' };")
rep("""const ISLANDS = [{ x: -9, z: 2, types: ['cerveja', 'refri'], sign: 'SUPER OFERTAS' },
                 { x: 0, z: 2, types: ['fralda', 'cafe'], sign: 'PREÇO BAIXO TODO DIA' },
                 { x: 9, z: 2, types: ['chocolate', 'detergente'], sign: 'SUPER OFERTAS' }];""",
    """const ISLANDS = [{ x: -9, z: 2, types: ['cerveja', 'refri'], sign: 'Entrega rápida' },
                 { x: 0, z: 2, types: ['fralda', 'cafe'], sign: 'Pede iFood já' },
                 { x: 9, z: 2, types: ['chocolate', 'detergente'], sign: 'Cupom de até R$30' }];""")
rep("const CATS = ['Cervejas', 'Limpeza', 'Chocolates', 'Bebês', 'Leites', 'Cafés', 'Higiene e perfumaria', 'Biscoitos', 'Super Ofertas'];",
    "const CATS = ['Pede iFood já', 'Cupom de até R$30', 'Entrega rápida', 'Cervejas', 'Chocolates', 'Leites', 'Cafés', 'Biscoitos', 'Super Ofertas', 'Higiene e perfumaria'];\nconst FEE = 7.9, FREE_FROM = 49;\nconst couponValue = (sub) => (sub >= 30 ? Math.min(30, Math.round(sub * 20) / 100) : 0);")

# ---- cores
for a, b in [("'#dfe7f3'", "'#fbe4e6'"), ("'#b9c6dd'", "'#e8bcc2'"), ("'#9fb0cc'", "'#d9a6ad'"), ("'#9db0cf'", "'#e9c3c8'"),
             ("'#c4cfe0'", "'#f3dfe1'"), ("'#33405c'", "'#5a2a30'"), ("'#e6ecf6'", "'#fdeff0'"), ("'#f4f6fb'", "'#ffffff'"),
             ("'#1a56b8'", "'#B8101E'"), ("'#eef2f8'", "'#fff6f6'"), ("'#cdd7e8'", "'#ffd9dd'"),
             ("11,60,140", "234,29,44"), ("255,138,0", "255,200,61"), ("7,42,102", "138,11,22"), ("233,238,247", "255,233,235"),
             ("'#e9edf3'", "'#fdf0f1'"), ("80,100,140", "170,70,80"),
             ('"Bricolage Grotesque"', '"Baloo 2"'), ("Manrope", "Nunito")]:
    rep(a, b, 0)
rep("mg.fillStyle = '#fff'; mg.font = '800 17px Nunito", "mg.fillStyle = BRAND.blueD; mg.font = '800 17px Nunito")
rep("mg.fillStyle = BRAND.orange; mg.strokeStyle = '#fff'; mg.lineWidth = 3;", "mg.fillStyle = BRAND.blue; mg.strokeStyle = '#fff'; mg.lineWidth = 3;")

# ---- texturas de placas e banners
i0 = s.index("function aisleSignTex(i)")
i1 = s.index("function floorTex()")
new_tex = r'''let logoImg = null; // logo branco (Image) para canvas
function drawLogo(g, cx, cy, w) { if (!logoImg) return; const h = w * 1106 / 2093; g.drawImage(logoImg, cx - w / 2, cy - h / 2, w, h); }
function redGrad(g, w, h, vertical) {
  const gr = vertical ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, '#f2303f'); gr.addColorStop(1, '#c8121f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
function aisleSignTex(i) {
  return makeSign(1024, 256, (g, w, h) => {
    redGrad(g, w, h);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill();
    g.fillStyle = BRAND.blue; g.font = '800 120px "Baloo 2", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(AISLES[i].n, 128, 138);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '800 104px "Baloo 2", Arial, sans-serif'; g.fillText(AISLES[i].name, 262, 140, 720);
    g.fillStyle = BRAND.amber; g.fillRect(262, 214, 120, 10);
  });
}
function endcapTex(i) {
  return makeSign(512, 512, (g, w, h) => {
    redGrad(g, w, h, true);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(256, 190, 140, 0, 7); g.fill();
    g.fillStyle = BRAND.blue; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 190px "Baloo 2", Arial, sans-serif'; g.fillText(AISLES[i].n, 256, 205);
    g.fillStyle = '#fff'; g.font = '800 66px "Baloo 2", Arial, sans-serif'; g.fillText(AISLES[i].name, 256, 392, 470);
    g.fillStyle = BRAND.amber; g.fillRect(196, 440, 120, 12);
  });
}
function promoSignTex(text, big) {
  return makeSign(1536, big ? 320 : 256, (g, w, h) => {
    redGrad(g, w, h);
    g.fillStyle = BRAND.amber; g.fillRect(0, h - 22, w, 22);
    g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(w - 60, 20, 200, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${big ? 170 : 130}px "Baloo 2", Arial, sans-serif`;
    g.fillText(text, w / 2, h / 2 - 8, w - 120);
  });
}
function plateTex() {
  return makeSign(512, 128, (g, w, h) => { redGrad(g, w, h); drawLogo(g, w / 2, h / 2, 190); });
}
function bannerTex(text) {
  return makeSign(768, 384, (g, w, h) => {
    redGrad(g, w, h, true);
    g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.arc(w - 40, 40, 190, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 96px "Baloo 2", Arial, sans-serif';
    const lines = wrapText(g, text, w - 90); lines.forEach((l, i) => g.fillText(l, w / 2, (h - 76) / 2 + (i - (lines.length - 1) / 2) * 98, w - 80));
    g.fillStyle = BRAND.amber; g.fillRect(0, h - 76, w, 76);
    g.fillStyle = BRAND.blueDD; g.font = '800 42px "Baloo 2", Arial, sans-serif'; g.fillText('iFood Mercado', w / 2, h - 36);
  });
}
function backWallTex() {
  return makeSign(2048, 512, (g, w, h) => {
    redGrad(g, w, h, true);
    g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.arc(300, 520, 360, 0, 7); g.arc(1750, -40, 330, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '800 170px "Baloo 2", Arial, sans-serif'; g.fillText('Pede iFood já', 90, 170);
    g.fillStyle = BRAND.amber; g.beginPath(); g.roundRect(90, 300, 640, 110, 55); g.fill();
    g.fillStyle = BRAND.blueDD; g.font = '800 64px "Baloo 2", Arial, sans-serif'; g.fillText('cupom de até R$30', 130, 358);
    g.fillStyle = '#fff'; g.font = '800 58px "Baloo 2", Arial, sans-serif'; g.fillText('entrega rápida  ·  25 a 35 min', 90, 462);
  });
}
'''
s = s[:i0] + new_tex + s[i1:]

# ---- paredes: banners, frente
rep("const left = i % 2 === 0, z = 2 - Math.floor(i / 2) * 9.5 - (left ? 0 : 4.5);", "const left = i % 2 === 0, z = 2 - Math.floor(i / 2) * 8.5 - (left ? 0 : 4.2);")
rep("""  const fw = new THREE.Mesh(new THREE.PlaneGeometry(14, 3), new THREE.MeshBasicMaterial({ map: promoSignTex('Atacadão', true) }));
  fw.position.set(0, 2.6, WORLD.z1 - 0.15); fw.rotation.y = Math.PI; scene.add(fw);""",
    """  const fw = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.4), new THREE.MeshBasicMaterial({ map: promoSignTex('iFood Mercado', true) }));
  fw.position.set(0, 3.0, WORLD.z1 - 0.15); fw.rotation.y = Math.PI; scene.add(fw);""")

# ---- placas suspensas arredondadas
rep("""      const tx = aisleSignTex(ai);
      const side = stdMat(BRAND.blueD);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.775, 0.08), [side, side, side, side, new THREE.MeshBasicMaterial({ map: tx }), new THREE.MeshBasicMaterial({ map: tx })]);
      sign.position.set(gx, 4.55, sz); scene.add(sign);""",
    "      hangSign(gx, 4.55, sz, 3.1, 0.78, aisleSignTex(ai));")
rep("""    const sd = stdMat(BRAND.blueD);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.1), [sd, sd, sd, sd, new THREE.MeshBasicMaterial({ map: tx }), new THREE.MeshBasicMaterial({ map: tx })]);
    sign.position.set(is.x, 4.05, is.z); scene.add(sign);""",
    "    hangSign(is.x, 4.05, is.z, sw, sh, tx);")
rep("    // placa PREÇO BAIXO TODO DIA", "    // placa promocional arredondada")

helpers = r'''
/* ---- Placas arredondadas (corpo extrudado + frente e verso texturizados) ---- */
function roundedShape(w, h, r) {
  const sh = new THREE.Shape(), x = -w / 2, y = -h / 2;
  sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh;
}
function hangSign(x, y, z, w, h, tex) {
  const r = Math.min(h * 0.5, 0.4), shape = roundedShape(w, h, r);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false, curveSegments: 6 }), stdMat(BRAND.blueD, { roughness: 0.5 }));
  body.position.set(x, y, z - 0.05); body.castShadow = true; scene.add(body);
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  [1, -1].forEach((sd) => {
    const g = new THREE.ShapeGeometry(shape, 6), pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z + sd * 0.052); if (sd < 0) m.rotation.y = Math.PI; scene.add(m);
  });
}

/* ---- Logo 3D extrudado a partir do SVG oficial fornecido ---- */
let logoGeo = null;
async function loadLogoAssets() {
  const svg = await (await fetch('img/logo-ifood.svg')).text();
  const data = new SVGLoader().parse(svg), geos = [];
  data.paths.forEach((pth) => SVGLoader.createShapes(pth).forEach((sh) => geos.push(new THREE.ExtrudeGeometry(sh, { depth: 90, bevelEnabled: true, bevelThickness: 16, bevelSize: 11, bevelSegments: 3, curveSegments: 9 }))));
  let n = 0; geos.forEach((g) => (n += g.attributes.position.count));
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  geos.forEach((g) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.translate(-2093 / 2, -1106 / 2, -45); geo.scale(1 / 2093, -1 / 2093, 1 / 2093);
  // o espelhamento em Y inverte a ordem dos triângulos: corrige o winding
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
  for (let i = 0; i < P.count; i += 3) for (const A of [P, N, U]) { const a = A.itemSize, t1 = [], t2 = []; for (let k = 0; k < a; k++) { t1.push(A.array[(i + 1) * a + k]); t2.push(A.array[(i + 2) * a + k]); } for (let k = 0; k < a; k++) { A.array[(i + 1) * a + k] = t2[k]; A.array[(i + 2) * a + k] = t1[k]; } }
  logoGeo = geo;
  await new Promise((res) => { logoImg = new Image(); logoImg.onload = res; logoImg.onerror = res; logoImg.src = 'img/logo-ifood-branco.svg'; });
}
let hangLogo = null;
function buildLogos() {
  const red = new THREE.MeshPhysicalMaterial({ color: BRAND.blue, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, emissive: BRAND.blue, emissiveIntensity: 0.22, envMap: envTex, envMapIntensity: 0.9 });
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.45 });
  const place = (mat, w, x, y, z, ry, dyn) => { const m = new THREE.Mesh(logoGeo, mat); m.scale.setScalar(w); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = !dyn ? false : true; m.userData.keep = true; scene.add(m); return m; };
  // grande logo pendurado no teto, no centro do galpão
  hangLogo = place(red, 6.2, 0, 4.15, -18, 0, true); hangLogo.userData.dynamic = true;
  [-1, 1].forEach((sx) => { const rod = box(0.05, 1.6, 0.05, stdMat('#5a2a30'), sx * 2.2, 5.3, -18, scene, false); rod.userData.keep = false; });
  // letreiros em volume nas paredes
  [2, -7, -16, -25, -34].forEach((z) => { place(red, 2.3, WORLD.x0 + 0.25, 2.15, z - 2.2, Math.PI / 2, false); place(red, 2.3, WORLD.x1 - 0.25, 2.15, z - 6.4, -Math.PI / 2, false); });
  place(white, 6, 6.4, 2.9, WORLD.z0 + 0.3, 0, false);
  place(white, 4.6, 0, 3.0, WORLD.z1 - 0.35, Math.PI, false);
}
'''
rep("/* ---------- 06 Mundo: galpão ---------- */", "/* ---------- 06 Mundo: galpão ---------- */" + helpers)
rep("  // limites de colisão\n  colliders.push();\n", "  buildLogos();\n")

# ---- carrinho vermelho
rep("const org = new THREE.MeshStandardMaterial({ color: BRAND.orange, roughness: 0.4 });", "const org = new THREE.MeshStandardMaterial({ color: BRAND.blue, roughness: 0.35 });")
rep("new THREE.MeshBasicMaterial({ map: promoSignTex('Atacadão', false) }));\n  plate.position.set(0, rimY + 0.0, bd / 2 + 0.05);", "new THREE.MeshBasicMaterial({ map: plateTex() }));\n  plate.position.set(0, rimY + 0.0, bd / 2 + 0.05);")

# ---- dinheiro: cupom, taxa, painel
rep("const cartSavings =", "const orderFee = () => (cartTotal() >= FREE_FROM || cartCount() === 0 ? 0 : FEE);\nconst orderTotal = () => cartTotal() - couponValue(cartTotal()) + orderFee();\nconst cartSavings =")
rep("  $('#checkoutBtn').disabled = n === 0;",
    """  $('#checkoutBtn').disabled = n === 0;
  const left = Math.max(0, FREE_FROM - tot);
  $('#cpInfo').innerHTML = `<div class="eta"><span>${t('eta')}</span>${n ? `<span>${left > 0 ? t('freeLeft').replace('{v}', money(left)) : t('freeOk')}</span>` : ''}</div><div class="bar"><i style="width:${Math.min(100, tot / FREE_FROM * 100)}%"></i></div>`;""")
rep("""    <div class="md-rows">${rows}</div>
    ${sv > 0 ? `<div class="md-save">${t('savings')}: ${money(sv)}</div>` : ''}
    <div class="md-sum"><span>${t('items')}: ${cartCount()}</span><strong>${money(cartTotal())}</strong></div>""",
    """    <div class="md-eta">${t('eta')}</div>
    <div class="md-rows">${rows}</div>
    <div class="md-row sm"><span>${t('subtotal')} (${cartCount()} ${t('items').toLowerCase()})</span><b>${money(cartTotal())}</b></div>
    ${couponValue(cartTotal()) > 0 ? `<div class="md-row sm cp"><span>${t('coupon')}</span><b>- ${money(couponValue(cartTotal()))}</b></div>` : ''}
    <div class="md-row sm"><span>${t('delivery')}</span><b>${orderFee() ? money(orderFee()) : t('free')}</b></div>
    ${sv > 0 ? `<div class="md-save">${t('savings')}: ${money(sv)}</div>` : ''}
    <div class="md-sum"><span>${t('total')}</span><strong>${money(orderTotal())}</strong></div>""")

# ---- loop: não renderiza antes de entrar
rep("""  } else { // pré-entrada: câmera lenta flutuando
    camera.position.set(Math.sin(now / 5000) * 1.2, 2.6, 9); camera.rotation.set(-0.1, Math.sin(now / 7000) * 0.2, 0);
  }
  updateCartRoot(dt);""", """  } else if (!state.started) return; // tela inicial cobre o mercado: não gasta GPU
  if (hangLogo) { hangLogo.rotation.y = Math.sin(now / 2600) * 0.35; hangLogo.rotation.x = Math.sin(now / 3100) * 0.04; hangLogo.updateMatrix(); hangLogo.updateMatrixWorld(); }
  updateCartRoot(dt);""")
rep("scene.traverse((o) => { if (o !== sun.target && !o.isLight) { o.matrixAutoUpdate = false; } });", "scene.traverse((o) => { if (o !== sun.target && !o.isLight && !o.userData.dynamic) { o.matrixAutoUpdate = false; } });")

# ---- boot / home / transição
j = s.index("let shown = 0;")
k = s.index("/* Hooks de teste/depuração")
home = r'''/* ---------- 16 Tela inicial (logo 3D) e transição ---------- */
let homeR = null, homeScene = null, homeCam = null, homeLogoMesh = null, homeShadow = null, homeRaf = 0, homeEnv = null;
const homeMouse = { x: 0, y: 0, tx: 0, ty: 0 };
function initHome() {
  const cv = $('#homeGl');
  homeR = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  homeR.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); homeR.toneMapping = THREE.ACESFilmicToneMapping; homeR.toneMappingExposure = 1.05;
  homeScene = new THREE.Scene(); homeCam = new THREE.PerspectiveCamera(28, 1.18, 0.1, 50); homeCam.position.set(0, 0.1, 9);
  const es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.BoxGeometry(40, 20, 40), new THREE.MeshBasicMaterial({ color: '#b86a72', side: THREE.BackSide })));
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) });
  [[0, 9, 0, 14, 0.3, 3], [-14, 2, 2, 0.3, 8, 6], [14, 3, -2, 0.3, 6, 8], [0, 0, 14, 12, 4, 0.3]].forEach(([x, y, z, w, h, d]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), strip); m.position.set(x, y, z); es.add(m); });
  const pm = new THREE.PMREMGenerator(homeR); homeEnv = pm.fromScene(es, 0.04).texture; pm.dispose();
  homeScene.add(new THREE.HemisphereLight('#ffffff', '#ffb3ba', 1.2));
  const key = new THREE.DirectionalLight('#ffffff', 1.4); key.position.set(3, 5, 6); homeScene.add(key);
  const mat = new THREE.MeshPhysicalMaterial({ color: BRAND.blue, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, envMap: homeEnv, envMapIntensity: 1.25, emissive: '#c8121f', emissiveIntensity: 0.12 });
  homeLogoMesh = new THREE.Mesh(logoGeo, mat); homeLogoMesh.scale.setScalar(5.2); homeScene.add(homeLogoMesh);
  // sombra suave sob o logo
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const g = sc.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(120,10,20,.42)'); gr.addColorStop(1, 'rgba(120,10,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  homeShadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  homeShadow.position.set(0, -1.75, 0); homeShadow.rotation.x = -Math.PI / 2 + 0.25; homeScene.add(homeShadow);
  const fit = () => { const st = cv.parentElement.getBoundingClientRect(); if (!st.width) return; homeR.setSize(st.width, st.height, false); homeCam.aspect = st.width / st.height; homeCam.updateProjectionMatrix(); };
  fit(); new ResizeObserver(fit).observe(cv.parentElement);
  addEventListener('pointermove', (e) => { homeMouse.tx = (e.clientX / innerWidth - 0.5) * 2; homeMouse.ty = (e.clientY / innerHeight - 0.5) * 2; });
  const loop = (now) => {
    homeRaf = requestAnimationFrame(loop);
    homeMouse.x += (homeMouse.tx - homeMouse.x) * 0.06; homeMouse.y += (homeMouse.ty - homeMouse.y) * 0.06;
    const tt = now / 1000, bob = Math.sin(tt * 1.5) * 0.14;
    homeLogoMesh.position.y = 0.05 + bob; homeLogoMesh.rotation.y = Math.sin(tt * 0.7) * 0.45 + homeMouse.x * 0.55; homeLogoMesh.rotation.x = homeMouse.y * 0.28 + Math.sin(tt * 0.9) * 0.05; homeLogoMesh.rotation.z = Math.sin(tt * 0.6) * 0.03;
    homeShadow.scale.setScalar(1 - bob * 0.5); homeShadow.material.opacity = 0.85 - bob * 0.8;
    homeR.render(homeScene, homeCam);
  };
  homeRaf = requestAnimationFrame(loop);
}
function stopHome() { cancelAnimationFrame(homeRaf); if (homeR) { homeR.dispose(); homeR.forceContextLoss && homeR.forceContextLoss(); } }

let ready = false, entering = false;
function progress(v) {
  gsap.to({ v: shown }, { v, duration: 0.35, ease: 'power1.out', onUpdate() { shown = this.targets()[0].v; $('#goFill').style.width = shown + '%'; $('#goPct').textContent = Math.round(shown) + '%'; } });
}
let shown = 0;
function markReady() {
  ready = true; const b = $('#goMarket'); b.disabled = false;
  const tx = $('#goTxt'); tx.dataset.i18n = 'enter'; tx.textContent = t('enter'); $('#goPct').style.display = 'none';
  gsap.fromTo(b, { scale: 0.96 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1,0.4)' });
  gsap.to('#goFill', { opacity: 0, duration: 0.5 });
}
function enterMarket(ev) {
  if (!ready || entering) return; entering = true;
  initAudio(); tryLock(); // gesto do usuário
  const cx = ev && ev.clientX ? (ev.clientX / innerWidth) * 100 : 50, cy = ev && ev.clientY ? (ev.clientY / innerHeight) * 100 : 50;
  const cur = $('#curtain'), img = cur.querySelector('img');
  gsap.set(cur, { visibility: 'visible', clipPath: `circle(0% at ${cx}% ${cy}%)` }); gsap.set(img, { opacity: 0, scale: 0.5 });
  gsap.timeline()
    .to(cur, { clipPath: `circle(150% at ${cx}% ${cy}%)`, duration: 0.8, ease: 'power3.in' })
    .to(img, { opacity: 1, scale: 1, duration: 0.8, ease: 'elastic.out(1,0.5)' }, '-=0.25')
    .add(() => {
      $('#home').style.display = 'none'; stopHome();
      document.body.classList.add('in'); dom.hud.hidden = false;
      state.started = true; state.playing = true; state.shownLockHint = true; state.pos.set(0, EYE, 9); state.yaw = 0; state.pitch = -0.04;
      last = performance.now();
      setTimeout(() => { dom.hint.classList.add('off'); }, 14000);
      if (!isTouch) setTimeout(() => { dom.lockhint.hidden = state.locked; setTimeout(() => (dom.lockhint.hidden = true), 5000); }, 1600);
    }, '+=0.2')
    .to(img, { scale: 1.7, opacity: 0, duration: 0.5, ease: 'power2.in' }, '+=0.45')
    .to(cur, { clipPath: 'circle(0% at 50% 50%)', duration: 0.95, ease: 'expo.inOut' }, '<0.1')
    .set(cur, { visibility: 'hidden' });
}
$('#goMarket').addEventListener('click', enterMarket);
$('#tabMarket').addEventListener('click', enterMarket);

async function boot() {
  applyLang('pt'); progress(4);
  try { await Promise.race([Promise.all([document.fonts.load('800 40px "Baloo 2"'), document.fonts.load('700 20px Nunito')]), new Promise((r) => setTimeout(r, 2500))]); } catch (_) {}
  await loadLogoAssets(); initHome(); progress(10); await tick();
  resize(); await tick();
  buildEnv(); progress(18); await tick();
  makeKinds(); progress(32); await tick();
  buildShell(); progress(55); await tick();
  buildGondolas(); progress(70); await tick();
  buildIslands(); progress(80); await tick();
  buildInstances(); pickables = [...kinds.map((k) => k.mesh), ...occluders]; progress(92); await tick();
  buildCart(); renderCart();
  mergeStatic();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o !== sun.target && !o.isLight && !o.userData.dynamic) { o.matrixAutoUpdate = false; } });
  hlOutline.matrixAutoUpdate = hlGlow.matrixAutoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  progress(100); await tick();
  running = true; raf = requestAnimationFrame(frame);
  setTimeout(markReady, 450);
}

'''
s = s[:j] + home + s[k:]
rep("window.__atacadao = {", "window.__ifood = {\n  enter: () => enterMarket(null), isReady: () => ready,")
rep("""if (!window.WebGLRenderingContext) { $('#ldTxt').textContent = 'WebGL indisponível'; }
else boot().catch((e) => { console.error(e); $('#ldTxt').textContent = 'Erro ao carregar'; });""",
    """if (!window.WebGLRenderingContext) { $('#goTxt').textContent = 'WebGL indisponível'; }
else boot().catch((e) => { console.error(e); $('#goTxt').textContent = 'Erro ao carregar'; });""")
rep("started: false,", "started: false,") if "started: false," in s else rep("playing: false,", "playing: false, started: false,")
rep("total: cartTotal(),", "total: cartTotal(), orderTotal: orderTotal(),")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
