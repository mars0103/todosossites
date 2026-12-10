import re
base = 'D:/sites/ifood/'
p = base + 'js/main.js'
s = open(p, encoding='utf-8').read()
def rep(a, b):
    global s
    if a not in s: raise SystemExit('NOT FOUND: ' + a[:90])
    s = s.replace(a, b, 1)

# ---- ilhas: tipos vêm do campo isl dos produtos
rep("const CATS = [", "ISLANDS.forEach((is, n) => { is.types = PRODUCTS.filter((q) => q.isl === n).map((q) => q.id); });\nconst CATS = [")
rep("const typeIndex = Object.fromEntries(PRODUCTS.map((p, i) => [p.id, i]));", "const typeIndex = Object.fromEntries(PRODUCTS.map((p, i) => [p.id, i]));\nconst EXTRA_PHOTO = true;")

# ---- makeKinds com fotos reais
i0 = s.index("function makeKinds() {")
i1 = s.index("function buildGondolas() {")
new_make = r'''/* Fotos reais (Open Food Facts, sem fundo) viram embalagens finas:
   caixas retangulares = BoxGeometry; garrafas, latas e pacotes irregulares = pilha de planos recortados (alphaTest).
   Uma geometria e um material por produto, para manter InstancedMesh. */
const texLoader = new THREE.TextureLoader();
function loadTex(url) {
  return new Promise((res) => texLoader.load(url, (tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; res(tx); }, undefined, () => res(null)));
}
function badgeTex() {
  return canvasTex(128, 128, (g) => {
    g.translate(64, 64); g.rotate(0.2); g.fillStyle = '#E11D2E'; g.beginPath();
    for (let i = 0; i < 24; i++) { const r = i % 2 ? 50 : 62, a = i * Math.PI / 12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
    g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = '800 27px "Baloo 2", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OFERTA', 0, 2);
  });
}
function makeGeo(p) {
  const H = p.h, W = p.h * p.aspect, D = p.d;
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const quad = (z, c, flip, nz, u0, v0, u1, v1) => {
    const o = pos.length / 3, x = W / 2, y = H / 2;
    const xs = flip ? [x, -x, -x, x] : [-x, x, x, -x];
    [[xs[0], -y, u0, v0], [xs[1], -y, u1, v0], [xs[2], y, u1, v1], [xs[3], y, u0, v1]].forEach(([px, py, u, v]) => { pos.push(px, py, z); nor.push(0, 0, nz); uv.push(u, v); col.push(c, c, c); });
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  if (p.rect) {
    const g = new THREE.BoxGeometry(W, H, D), P = g.attributes.position, U = g.attributes.uv, C = new Float32Array(P.count * 3);
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k, front = f === 4 || f === 5;
      if (!front) U.setXY(i, p.sideUV[0], p.sideUV[1]);
      const c = front ? 1 : 0.7; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = c;
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
  }
  quad(D / 2, 1, false, 1, 0, 0, 1, 1);
  for (let k = 1; k <= 5; k++) quad(D / 2 - D * k / 6, 0.62, false, 1, 0, 0, 1, 1);
  quad(-D / 2, 0.85, true, -1, 1, 0, 0, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
async function makeKinds(onTick) {
  const bt = badgeTex();
  let done = 0;
  const texs = await Promise.all(PRODUCTS.map((p) => loadTex(p.img).then((t) => { onTick && onTick(++done / PRODUCTS.length); return t; })));
  PRODUCTS.forEach((p, i) => {
    const map = texs[i];
    const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.5, roughness: 0.55, metalness: 0, side: p.rect ? THREE.FrontSide : THREE.DoubleSide });
    const geo = makeGeo(p), W = p.h * p.aspect;
    kinds[i] = { def: p, geo, mats: mat, tex: map, mesh: null, badge: null, items: [], halfH: p.h / 2, w: W, d: p.rect ? p.d : Math.min(p.d, 0.07) };
    if (p.offer) kinds[i].badgeTex = bt;
  });
}
function silMat(tex, glow) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, col: { value: new THREE.Vector3(1, 0.78, 0.24) }, op: { value: glow ? 0.14 : 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 col; uniform float op; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(col, op); }',
    side: glow ? THREE.FrontSide : THREE.BackSide, transparent: !!glow, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !glow,
  });
}

'''
s = s[:i0] + new_make + s[i1:]

# ---- badges nas ofertas
rep("    kd.mesh.setMatrixAt(id, m); kd.items[id] = { m: m.clone(), taken: false };\n  });",
    """    kd.mesh.setMatrixAt(id, m); kd.items[id] = { m: m.clone(), taken: false };
    if (kd.def.offer) { const bm = m.clone().multiply(new THREE.Matrix4().makeTranslation(kd.w * 0.3, kd.def.h * 0.3, kd.d / 2 + 0.012)); kd.items[id].bm = bm; kd.badgeM = kd.badgeM || []; kd.badgeM[id] = bm; }
  });
  kinds.forEach((kd) => {
    if (!kd.def.offer) return;
    const bg = new THREE.PlaneGeometry(0.11, 0.11), bmat = new THREE.MeshBasicMaterial({ map: kd.badgeTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    kd.badge = new THREE.InstancedMesh(bg, bmat, Math.max(1, kd.items.length));
    kd.items.forEach((it, i) => kd.badge.setMatrixAt(i, it.bm)); kd.badge.count = kd.items.length || 1; kd.badge.instanceMatrix.needsUpdate = true; kd.badge.computeBoundingSphere(); scene.add(kd.badge);
  });""")
rep("  const z = new THREE.Matrix4().compose(_p, new THREE.Quaternion(), new THREE.Vector3(0, 0, 0));\n  a.kd.mesh.setMatrixAt(a.id, z); a.kd.mesh.instanceMatrix.needsUpdate = true;",
    "  const z = new THREE.Matrix4().compose(_p, new THREE.Quaternion(), new THREE.Vector3(0, 0, 0));\n  a.kd.mesh.setMatrixAt(a.id, z); a.kd.mesh.instanceMatrix.needsUpdate = true;\n  if (a.kd.badge) { a.kd.badge.setMatrixAt(a.id, z); a.kd.badge.instanceMatrix.needsUpdate = true; }")

# ---- destaque com silhueta recortada
rep("const hlOutline = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: BRAND.amber, side: THREE.BackSide, fog: false }));\nconst hlGlow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffb000', transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));",
    "const hlOutline = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());\nconst hlGlow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());")
rep("    hlOutline.geometry = a.kd.geo; hlGlow.geometry = a.kd.geo;",
    "    hlOutline.geometry = a.kd.geo; hlGlow.geometry = a.kd.geo;\n    if (!a.kd.hlO) { a.kd.hlO = silMat(a.kd.tex, false); a.kd.hlG = silMat(a.kd.tex, true); }\n    hlOutline.material = a.kd.hlO; hlGlow.material = a.kd.hlG;")
rep("new THREE.Matrix4().makeScale(1.07, 1.07, 1.07)", "new THREE.Matrix4().makeScale(1.08, 1.06, 1.3)")
rep("hlOutline.material.color.setHSL(0.11, 1, 0.5 + Math.sin(now / 160) * 0.08);", "if (hlOutline.material.uniforms) hlOutline.material.uniforms.col.value.set(1, 0.72 + Math.sin(now / 160) * 0.1, 0.2);")

# ---- tooltip com marca
rep("  tip.querySelector('.tip-name').textContent = def.name;", "  tip.querySelector('.tip-name').textContent = def.name;\n  let br = tip.querySelector('.tip-brand'); if (!br) { br = document.createElement('div'); br.className = 'tip-brand'; tip.insertBefore(br, tip.querySelector('.tip-name')); } br.textContent = def.brand;")

# ---- miniaturas na sacola e no modal
i0 = s.index("function swatch(p)")
i1 = s.index("function renderCart()")
s = s[:i0] + "const thumb = (p, c) => `<img class=\"${c}\" src=\"${p.img}\" alt=\"\" loading=\"lazy\" decoding=\"async\">`;\n" + s[i1:]
rep("""    const p = PRODUCTS[typeIndex[id]], light = lum(p.bg) > 0.72;
    return `<div class="ln" data-id="${id}"><div class="ln-sw" style="background:${p.bg};color:${light ? BRAND.blue : '#fff'}">${swatch(p)}</div>""",
    """    const p = PRODUCTS[typeIndex[id]];
    return `<div class="ln" data-id="${id}"><div class="ln-sw">${thumb(p, 'ln-img')}</div>""")
rep("""return `<div class="md-row"><span>${q}× ${p.name} <small style="color:#5b6b88">${p.weight}</small></span><b>${money(p.price * q)}</b></div>`;""",
    """return `<div class="md-row"><span class="md-it">${thumb(p, 'md-th')}<span>${q}× ${p.name} <small style="color:#7d6b6e">${p.weight}</small></span></span><b>${money(p.price * q)}</b></div>`;""")

# ---- créditos
rep("function renderModal(stage) {\n  modalStage = stage;",
    """function renderModal(stage) {
  modalStage = stage;
  if (stage === 'credits') {
    dom.mdBody.innerHTML = `<h3 id="mdTitle">${t('creditsTitle')}</h3><p class="md-sub">${t('disclaimer')}</p>
      <ul class="md-credits"><li>${t('creditsPhotos')} <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> / <a href="https://br.openbeautyfacts.org" target="_blank" rel="noopener">Open Beauty Facts</a> (CC BY-SA 4.0).</li>
      <li>${t('creditsBrands')}</li><li>${t('creditsPrices')}</li><li>${t('creditsNoPay')}</li></ul>
      <div class="md-actions"><button class="btn-primary" id="mdCloseC">${t('close')}</button></div>`;
    $('#mdCloseC').addEventListener('click', closeModal); return;
  }""")
rep("function openModal() { renderModal('summary');", "function openModal(stage) { renderModal(stage || 'summary');")
rep("$('#checkoutBtn').addEventListener('click', () => { if (cartCount()) openModal(); });", "$('#checkoutBtn').addEventListener('click', () => { if (cartCount()) openModal('summary'); });\ndocument.addEventListener('click', (e) => { if (e.target.closest('.credits-link')) openModal('credits'); });")
rep("if (dom.modal.classList.contains('on')) renderModal(modalStage);", "if (dom.modal.classList.contains('on')) renderModal(modalStage);")

# ---- boot: carregar texturas reais
rep("  makeKinds(); progress(32); await tick();", "  await makeKinds((f) => progress(18 + f * 18)); progress(36); await tick();")
open(p, 'w', encoding='utf-8').write(s)

# ---- HTML / CSS / dados
h = open(base + 'index.html', encoding='utf-8').read()
h = h.replace('<div id="foot" data-i18n="disclaimer">Conceito não oficial, projeto de demonstração. iFood é marca de seus titulares.</div>',
              '<div id="foot"><span data-i18n="disclaimer">Conceito não oficial, projeto de demonstração. iFood é marca de seus titulares.</span> · <button class="credits-link" type="button" data-i18n="credits">Créditos</button></div>')
h = h.replace('<p class="cp-note" data-i18n="disclaimer">Conceito não oficial, projeto de demonstração. iFood é marca de seus titulares.</p>',
              '<p class="cp-note"><span data-i18n="disclaimer">Conceito não oficial, projeto de demonstração. iFood é marca de seus titulares.</span> <button class="credits-link dark" type="button" data-i18n="credits">Créditos</button></p>')
h = h.replace('<footer class="h-foot" data-i18n="disclaimer">Conceito não oficial, projeto de demonstração. iFood é marca de seus titulares.</footer>',
              '<footer class="h-foot"><span data-i18n="disclaimer">Conceito não oficial, projeto de demonstração. iFood é marca de seus titulares.</span> · <button class="credits-link" type="button" data-i18n="credits">Créditos</button></footer>')
open(base + 'index.html', 'w', encoding='utf-8').write(h)

c = open(base + 'style.css', encoding='utf-8').read()
c += """
/* ---------- Produtos reais: miniaturas, marca, créditos ---------- */
.ln-sw{background:var(--pink);padding:5px}
.ln-img{width:100%;height:100%;object-fit:contain}
.md-it{display:flex;align-items:center;gap:10px}
.md-th{width:38px;height:38px;object-fit:contain;border-radius:12px;background:var(--pink);padding:3px;flex:none}
.tip-brand{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--yellow);margin-bottom:2px}
.credits-link{pointer-events:auto;color:inherit;font:inherit;font-weight:800;text-decoration:underline;text-underline-offset:3px;padding:6px 4px}
#foot{pointer-events:none}
#foot .credits-link{pointer-events:auto}
.credits-link.dark{color:var(--red)}
.md-credits{margin:4px 0 18px 18px;display:grid;gap:8px;font-size:14px}
.md-credits a{color:var(--red);font-weight:800}
"""
open(base + 'style.css', 'w', encoding='utf-8').write(c)

d = open(base + 'js/data.js', encoding='utf-8').read()
add = {
 'pt': dict(credits='Créditos', creditsTitle='Créditos', creditsPhotos='Fotos de produtos:', creditsBrands='Marcas e embalagens pertencem a seus titulares. Nenhuma marca patrocina ou endossa este conceito.', creditsPrices='Preços ilustrativos, criados apenas para a demonstração.', creditsNoPay='Conceito não oficial, projeto de demonstração. Sem pagamento real.'),
 'en': dict(credits='Credits', creditsTitle='Credits', creditsPhotos='Product photos:', creditsBrands='Brands and packaging belong to their owners. No brand sponsors or endorses this concept.', creditsPrices='Prices are illustrative, made up for the demo only.', creditsNoPay='Unofficial concept, demo project. No real payment.'),
 'es': dict(credits='Créditos', creditsTitle='Créditos', creditsPhotos='Fotos de productos:', creditsBrands='Las marcas y los envases pertenecen a sus titulares. Ninguna marca patrocina ni respalda este concepto.', creditsPrices='Precios ilustrativos, creados solo para la demostración.', creditsNoPay='Concepto no oficial, proyecto de demostración. Sin pago real.'),
}
import json
for lang, kv in add.items():
    body = ''.join(f',\n    {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in kv.items())
    # insere antes do fechamento do bloco da língua
    marker = f'  {lang}: {{'
    i = d.index(marker)
    j = d.index(chr(10) + '}', i)
    d = d[:j] + body + d[j:]
open(base + 'js/data.js', 'w', encoding='utf-8').write(d)
print('patched')
