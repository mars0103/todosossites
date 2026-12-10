import re, os
D = os.path.join('D:' + os.sep, 'sites', 'coca3d')

# ---------------- HTML ----------------
p = os.path.join(D, 'index.html'); h = open(p, encoding='utf-8').read()
h = h.replace("Escolha o sabor, pague com moedinhas, abra e sirva no copo.", "Escolha o sabor, gele na hora, abra e sirva no copo.")
h = h.replace("escolha a lata, pague com moedinhas, abra e sirva no copo.", "escolha a lata, gele na hora, abra e sirva no copo.")
h = h.replace("<h3>Pague</h3><p>Jogue as moedinhas no cofrinho até completar o valor.</p>", "<h3>Gele na hora</h3><p>Segure o botão até a latinha ficar bem geladinha.</p>")
a = h.index('  <div class="price">'); b = h.index('  <div class="c-actions"')
h = h[:a] + '''  <div id="c-pay">
    <div class="piggy"><div class="p-bar"><i id="p-fill"></i></div><span id="p-txt">Temperatura: 24°C</span></div>
    <button class="btn mint hold" id="hold" type="button">Segure para gelar</button>
  </div>
''' + h[b:]
open(p, 'w', encoding='utf-8').write(h)

# ---------------- CSS ----------------
p = os.path.join(D, 'style.css'); c = open(p, encoding='utf-8').read()
c += '''
.p-bar i{background:repeating-linear-gradient(45deg,#8EC9FF 0 10px,#c8e6ff 10px 20px)}
.hold{width:100%;height:60px;margin-top:16px;font-size:20px;user-select:none;touch-action:none}
.hold.on{transform:translate(4px,4px);box-shadow:1px 1px 0 var(--ink);background:var(--blue)}
'''
open(p, 'w', encoding='utf-8').write(c)

# ---------------- JS ----------------
p = os.path.join(D, 'main.js'); j = open(p, encoding='utf-8').read()
j = re.sub(r"preco: [0-9.]+, ", "", j)
j = j.replace("const TW = 1024, TH = 340;", "const TW = 1024, TH = 510;")
j = j.replace("c.lineTo(TW, TH); c.lineTo(0, TH);", "c.lineTo(TW + 600, 1200); c.lineTo(-600, 1200);")
j = j.replace("c.moveTo(0, y); for (let x = 0; x <= TW; x += 8)", "c.moveTo(-600, y); for (let x = -600; x <= TW + 600; x += 8)")
j = j.replace("c.save(); c.beginPath(); c.rect(x - 256, 0, 512, TH); c.clip();", "c.save(); c.beginPath(); c.rect(x - 256, 0, 512, TH); c.clip(); c.translate(x, TH / 2); c.scale(.74, .74); c.translate(-x, -170);")

a = j.index("const R = 0.235, BH = 0.46, CAN_H = 0.56;"); b = j.index("/* ---------- carregamento ---------- */")
nova = '''const R = 0.16, BH = 0.5, CAN_H = 0.05 + BH + 0.07;
const silver = toon({ color: 0xe4eaef }), silver2 = toon({ color: 0xc3ccd4 });
/* contorno que acompanha o formato da lata: o mesmo perfil, empurrado para fora pelas normais */
function outlineOf(geo, t) {
  const g = geo.clone(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * t, p.getY(i) + n.getY(i) * t, p.getZ(i) + n.getZ(i) * t);
  return new THREE.Mesh(g, INKB);
}
const PROFILE = [[0, 0], [.76, 0], [.9, .018], [.98, .06], [1, .09], [1, 1 - .13], [.92, 1 - .08], [.82, 1 - .03], [.82, 1], [0, 1]];
function makeCan(f, logoW) {
  const g = new THREE.Group(); g.userData.f = f;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, BH, 48, 1, true), toon({ map: drawLabel(f, logoW, TW / 2) }));
  body.position.y = 0.05 + BH / 2; body.rotation.y = Math.PI; g.add(body);
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(R * .8, R * .96, 0.05, 40), silver); bot.position.y = 0.025; g.add(bot);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(R * .84, R, 0.07, 40), silver); top.position.y = 0.05 + BH + 0.035; g.add(top);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(R * .72, R * .72, 0.02, 40), silver2); lid.position.y = CAN_H + 0.008; g.add(lid);
  const tab = new THREE.Group(); tab.position.set(0, CAN_H + 0.025, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 8, 20), silver2); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0, 0.05); tab.add(ring);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.11), silver2); bar.position.set(0, 0, -0.015); tab.add(bar); g.add(tab); g.userData.tab = tab;
  const lathe = new THREE.LatheGeometry(PROFILE.map(q => new THREE.Vector2(q[0] * R, q[1] * CAN_H)), 40);
  g.add(outlineOf(lathe, 0.016));
  const foam = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), toon({ color: f.foam })); foam.scale.set(1, .4, 1); foam.position.y = CAN_H + 0.015; foam.visible = false; g.add(foam); g.userData.foam = foam;
  g.userData.hit = body;
  return g;
}

'''
j = j[:a] + nova + j[b:]

j = j.replace("const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.14, 64), INKB); ring.scale.set(1.006, 1.02, 1.006);", "const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.14, 64), toon({ color: 0xf5b6d6 })); ring.scale.set(1.012, .94, 1.012);")
j = j.replace(" $('#c-preco').textContent = brl(f.preco);", "")

a = j.index("function escolhe(f) {"); b = j.index("$('#c-back').addEventListener")
novo2 = '''function escolhe(f) {
  if (S.fase !== 'geladeira') return; S.fase = 'pagando'; S.sel = f; S.frio = 0; S.seg = false; document.body.classList.add('lock'); $('#hud').classList.remove('on');
  const c = canOf(f); c.userData.state = 'pega'; gsap.to(c.position, { y: c.position.y + .5, duration: .3, ease: 'back.out(2)' });
  $('#c-frase').textContent = 'Segure o botão para gelar a latinha.';
  mostraCard(f); cPay.hidden = false; cAct.innerHTML = ''; $('#c-back').hidden = false; atualizaPay();
}
function atualizaPay() { $('#p-fill').style.width = clamp(S.frio * 100, 0, 100) + '%'; $('#p-txt').textContent = 'Temperatura: ' + Math.round(24 - 21 * clamp(S.frio, 0, 1)) + '°C'; }
const hold = $('#hold');
const seg = v => { if (S.fase !== 'pagando') return; S.seg = v; hold.classList.toggle('on', v); };
hold.addEventListener('pointerdown', e => { e.preventDefault(); seg(true); }); addEventListener('pointerup', () => seg(false)); hold.addEventListener('pointerleave', () => seg(false));
hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); seg(true); } }); hold.addEventListener('keyup', () => seg(false));
function gelando(dt) {
  if (S.fase !== 'pagando' || !S.sel) return; const c = canOf(S.sel);
  S.frio = clamp(S.frio + (S.seg ? dt / 1.8 : -dt / 3.5), 0, 1); atualizaPay();
  if (S.seg) { c.rotation.z = Math.sin(S.t * 40) * .05; c.rotation.y += dt * 2.2; if (Math.random() < .6) { const p = c.position.clone().add(new THREE.Vector3(rnd(-.35, .35), rnd(.1, .7), rnd(-.35, .35))); bit(p, new THREE.Vector3(rnd(-.4, .4), rnd(.3, 1.2), rnd(-.4, .4)), rnd(.02, .045), Math.random() < .5 ? 0xffffff : 0x8EC9FF, rnd(.6, 1.1), -1.5); } }
  else c.rotation.z *= .9;
  if (S.frio >= 1) pagou();
}
function pagou() {
  if (S.fase !== 'pagando') return; S.fase = 'saindo'; const f = S.sel;
  cPay.hidden = true; $('#c-back').hidden = true; toast('Geladinha!'); const cc = canOf(f); fizz(cc.position.clone().add(new THREE.Vector3(0, .5, 0)), 0x8EC9FF, 24, .6);
  const c = cc, u = c.userData; u.state = 'fora'; goPose('stage', 1.5);
  const from = c.position.clone(), o = { p: 0 }, to = new THREE.Vector3(-1.8, 1.15, 3.2);
  gsap.to(o, { p: 1, duration: REDUZIDO ? .01 : 1.3, ease: 'power2.inOut', onUpdate() { c.position.lerpVectors(from, to, o.p); c.position.y += Math.sin(o.p * Math.PI) * 1.3; c.scale.setScalar(1 + .9 * o.p); c.rotation.y += .14; c.rotation.z = 0; }, onComplete() { S.fase = 'fora'; $('#c-frase').textContent = 'Geladinha! Agora é só abrir.'; cAct.innerHTML = '<button class="btn red" id="b-abrir" type="button">Abrir a lata</button>'; $('#b-abrir').addEventListener('click', abreLata); } });
}
'''
j = j[:a] + novo2 + j[b:]
j = re.sub(r"const COINS = .*?\n", "", j)
j = re.sub(r"COINS\.forEach\(k => \{.*?\}\);\n", "", j, flags=re.S)
j = j.replace("atualizaLatas(S.t); atualizaBits(dt);", "atualizaLatas(S.t); atualizaBits(dt); gelando(dt);")
j = j.replace("to = new THREE.Vector3(gp.x + .8, 2.15, gp.z)", "to = new THREE.Vector3(gp.x + .75, 2.2, gp.z)")
j = j.replace("c.localToWorld(new THREE.Vector3(0, CAN_H + .08, 0))", "c.localToWorld(new THREE.Vector3(0, CAN_H + .06, 0))")
open(p, 'w', encoding='utf-8').write(j)
print('ok', 'COINS' in j, 'moeda' in j, 'preco' in j)
