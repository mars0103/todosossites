import os
B = os.path.join('D:' + os.sep, 'sites', 'neymar')
def sub(p, a, b):
    p = os.path.join(B, p)
    s = open(p, encoding='utf8').read(); assert a in s, (p, a[:60]); s = s.replace(a, b, 1); open(p, 'w', encoding='utf8').write(s)

# ---- data
sub('js/data.js', "export const CREDITS", """NEYMARS.push({ id: 'street', era: 'Kings Street', year: 'camiseta grafite + boné', photo: null, art: 'street', isNew: true,
  kit: { type: 'street', shirt: '#f1f1f4', trim: '#0b0b0e', shorts: '#0b0b0e', socks: '#f4f4f6', num: '#0b0b0e', cap: true, oversize: true, stripe: true, boot: '#f2f2f5', band: true } });

export const CREDITS""")
sub('js/data.js', "  { title: 'Neymar Santos 2011.jpg'", "  { title: 'Skin Kings Street (card ilustrado)', author: 'Arte procedural (canvas/SVG) do projeto', license: 'Sem foto de terceiros', licenseUrl: '#', page: '#', use: 'Card Kings Street' },\n  { title: 'Neymar Santos 2011.jpg'")

# ---- player
P = 'js/player.js'
sub(P, "  if (kit.type === 'psg' && !back)", """  if (kit.type === 'street') {
    let s = back ? 77 : 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.strokeStyle = kit.trim; g.lineCap = 'butt'; g.lineJoin = 'miter';
    for (let i = 0; i < 17; i++) {
      g.lineWidth = 12 + r() * 20; g.beginPath(); const x = r() * 256, y = r() * 256, a = (r() - 0.5) * 1.2 + (r() < 0.5 ? 0 : 1.57);
      g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (60 + r() * 90), y + Math.sin(a) * (60 + r() * 90));
      if (r() < 0.55) g.lineTo(x + Math.cos(a) * 70 + Math.cos(a + 2.2) * (40 + r() * 50), y + Math.sin(a) * 70 + Math.sin(a + 2.2) * (40 + r() * 50));
      g.stroke();
    }
    g.lineWidth = 5; for (let i = 0; i < 14; i++) { g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 70, y + (r() - 0.5) * 70); g.stroke(); }
    g.fillStyle = kit.trim; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 3, 0, 7); g.fill(); }
  }
  if (kit.type === 'psg' && !back)""")
sub(P, "  if (!back) { // gola em V", "  if (!back && kit.type !== 'street') { // gola em V")
sub(P, "  } else {\n    g.textAlign = 'center';", "  } else if (back && kit.type !== 'street') {\n    g.textAlign = 'center';")
sub(P, "tr.position.y = 0.34; this.torso.add(tr);\n    box(0.57, 0.14, 0.31, M.shorts, 0, 0.0, 0, this.torso);", "tr.position.y = 0.34; this.torso.add(tr); this.trMesh = tr;\n    this.hem = box(0.57, 0.14, 0.31, M.shorts, 0, 0.0, 0, this.torso);")
sub(P, "      box(0.17, 0.3, 0.17, M.sleeve, 0, -0.13, 0, sh);", "      const sl = box(0.17, 0.3, 0.17, M.sleeve, 0, -0.13, 0, sh); if (s > 0) this.sleeveR = sl; else this.sleeveL = sl;")
sub(P, "      box(0.125, 0.04, 0.125, M.white, 0, -0.01, 0, el);", "      box(0.125, 0.04, 0.125, M.white, 0, -0.01, 0, el);\n      if (s > 0) { const bd = box(0.135, 0.05, 0.135, M.pink, 0, -0.26, 0, el); bd.visible = false; this.band = bd; }")
sub(P, "      box(0.21, 0.36, 0.24, M.shorts, 0, -0.17, 0, g);", "      box(0.21, 0.36, 0.24, M.shorts, 0, -0.17, 0, g); this.stripes = this.stripes || [];\n      for (const zz of [-0.04, 0.04]) { const st = box(0.012, 0.34, 0.03, M.white, s * 0.108, -0.17, zz, g); st.visible = false; this.stripes.push(st); }")
sub(P, "    // orelhas + brinco", """    this.hair = [cap, quiff, fq, ...H.children.filter(o => o.geometry && o.geometry.type === 'ConeGeometry')];
    this.capG = new THREE.Group(); this.capG.visible = false; H.add(this.capG);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.295, 22, 14, 0, Math.PI * 2, 0, 1.5), M.cap); dome.position.set(0, 0.03, -0.012); dome.rotation.x = -0.1; this.capG.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 24, 1, false, -Math.PI / 2 + 0.15, Math.PI - 0.3), M.cap); brim.position.set(0, 0.1, 0.14); brim.rotation.x = 0.18; this.capG.add(brim);
    const brimTip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 6, 20, Math.PI), M.cap); brimTip.rotation.set(Math.PI / 2 + 0.18, 0, 0); brimTip.position.set(0, 0.075, 0.37); brimTip.scale.set(1, 0.7, 1); this.capG.add(brimTip);
    // orelhas + brinco""")
sub(P, "M.pink = new THREE.MeshStandardMaterial", "M.cap = this._m('#0d0d11', 0.7); M.pink = new THREE.MeshStandardMaterial")
sub(P, "M.socks.color.set(kit.socks);", """M.socks.color.set(kit.socks); M.boot.color.set(kit.boot || '#101014');
    M.sleeve.map = kit.type === 'street' ? M.shirtSide.map : null; M.sleeve.needsUpdate = true;
    this.hair.forEach(h => h.visible = !kit.cap); this.capG.visible = !!kit.cap; this.stripes.forEach(s => s.visible = !!kit.stripe); this.band.visible = !!kit.band;
    const o = kit.oversize; this.trMesh.scale.set(o ? 1.3 : 1, o ? 1.08 : 1, o ? 1.4 : 1); this.hem.scale.set(o ? 1.32 : 1, 1, o ? 1.4 : 1); this.trMesh.position.y = o ? 0.31 : 0.34;
    this.sleeveL.scale.set(o ? 1.6 : 1, o ? 1.1 : 1, o ? 1.6 : 1); this.sleeveR.scale.copy(this.sleeveL.scale); this.armL.sh.position.x = o ? -0.45 : -0.37; this.armR.sh.position.x = o ? 0.45 : 0.37;""")

# ---- ui
U = 'js/ui.js'
sub(U, "    this.snd = safe(", "    const saved = safe(() => localStorage.getItem('nk-ney'), null); if (saved) { const f = NEYMARS.find(x => x.id === saved); if (f) this.sel.ney = f; }\n    this.snd = safe(")
sub(U, "const n = NEYMARS.find(x => x.id === id); this.sel.ney = n;", "const n = NEYMARS.find(x => x.id === id); this.sel.ney = n; safe(() => localStorage.setItem('nk-ney', id));")
sub(U, "  _cardBg(n) {", "  _cardBg(n) {\n    if (!n.photo) return '';")
sub(U, '<div class="ph" style="${this._cardBg(n)}"></div>', '<div class="ph${n.art ? \' art\' : \'\'}" style="${this._cardBg(n)}"></div>${n.isNew ? \'<em class="new">NOVA SKIN</em>\' : \'\'}')
sub(U, "NEYMARS.forEach(n => { const im", "NEYMARS.filter(n => n.photo).forEach(n => { const im")
sub(U, "$('#ney-kit').textContent = `${n.year} · camisa do modelo 3D só em cores e listras`;", "$('#ney-kit').textContent = n.art ? `${n.year} · oversized com grafite procedural` : `${n.year} · camisa do modelo 3D só em cores e listras`;")

svg = ("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 400'><rect width='300' height='400' fill='%23f1f1f4'/>"
       "<g stroke='%230b0b0e' fill='none'><path d='M60 90 L120 300' stroke-width='26'/><path d='M120 300 L210 230' stroke-width='18'/><path d='M170 70 L250 260' stroke-width='30'/>"
       "<path d='M40 220 L150 160' stroke-width='16'/><path d='M200 330 L270 180' stroke-width='22'/><path d='M90 40 L130 120' stroke-width='12'/></g>"
       "<path d='M70 20 Q150 -10 230 20 L225 75 Q150 95 75 75Z' fill='%230b0b0e'/><path d='M150 70 Q150 105 255 98 L250 80Z' fill='%230b0b0e'/></svg>")
open(os.path.join(B, 'style.css'), 'a', encoding='utf8').write("""
.ncard .ph.art{background:#f1f1f4 url("%s") center/cover no-repeat;filter:none;mix-blend-mode:normal}
.ncard .ph.art~.kit{border-color:#0b0b0e}
.ncard .new{position:absolute;left:8px;top:9px;z-index:4;font-style:normal;font-family:var(--disp);font-size:11px;letter-spacing:.1em;background:var(--yellow);color:#12040a;padding:.25em .6em;border-radius:999px}
.ncard.sel .ph.art{filter:none}
""" % svg)
print('ok')
