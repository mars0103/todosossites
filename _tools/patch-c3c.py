import os
p = os.path.join('D:' + os.sep, 'sites', 'coca3d', 'main.js'); j = open(p, encoding='utf-8').read()

# ---- geada na lata ----
j = j.replace("const PROFILE = [", """const frostTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,255,255,${(.5 + Math.random() * .5).toFixed(2)})`; c.beginPath(); c.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 7, 0, 7); c.fill(); }
  for (let i = 0; i < 60; i++) { c.clearRect(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 26, 6 + Math.random() * 18); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const PROFILE = [""", 1)
j = j.replace("  g.add(outlineOf(lathe, 0.016));\n", """  g.add(outlineOf(lathe, 0.016));
  const frost = new THREE.Mesh(lathe, new THREE.MeshBasicMaterial({ map: frostTex, transparent: true, opacity: 0, depthWrite: false, color: 0xe8f6ff }));
  frost.scale.setScalar(1.012); frost.renderOrder = 2; g.add(frost); g.userData.frost = frost;
""", 1)

# ---- ambiente: cores do chao e fundo ----
j = j.replace("""  const f = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.14, 64), toon({ color: 0xffe9f4 })); f.position.y = -0.07; world.add(f);""",
"""  const f = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.14, 64), toon({ color: 0xffe9f4 })); f.position.y = -0.07; world.add(f); floorMats.push([f.material, new THREE.Color(0xffe9f4), new THREE.Color(0xd2ecff)]);""", 1)
j = j.replace("ring.scale.set(1.012, .94, 1.012);", "ring.scale.set(1.012, .94, 1.012); floorMats.push([ring.material, new THREE.Color(0xf5b6d6), new THREE.Color(0x9fd3f7)]);", 1)
j = j.replace("inner.position.y = -0.068; world.add(inner);", "inner.position.y = -0.068; world.add(inner); floorMats.push([inner.material, new THREE.Color(0xfff3c4), new THREE.Color(0xeaf7ff)]);", 1)
j = j.replace("// chão arredondado\n", "// chão arredondado\nconst floorMats = [];\n", 1)

# ---- gelando: frio, neve e geada ----
j = j.replace("  S.frio = clamp(S.frio + (S.seg ? dt / 1.8 : -dt / 3.5), 0, 1); atualizaPay();",
"""  S.frio = clamp(S.frio + (S.seg ? dt / 1.8 : -dt / 3.5), 0, 1); atualizaPay(); S.coldT = S.frio; c.userData.frost.material.opacity = S.frio * .85;
  if (S.frio > .05 && Math.random() < S.frio * 1.2) bit(new THREE.Vector3(rnd(-4, 4), rnd(4, 5.2), rnd(-1, 4.5)), new THREE.Vector3(rnd(-.3, .3), -rnd(.5, 1.1), 0), rnd(.03, .07), 0xffffff, 6, -.12);""", 1)
j = j.replace("cPay.hidden = true; $('#c-back').hidden = true; toast('Geladinha!');", "cPay.hidden = true; $('#c-back').hidden = true; toast('Geladinha!'); S.coldT = 1; canOf(f).userData.frost.material.opacity = .85;", 1)

# ---- sai de frente para o usuario ----
j = j.replace("const from = c.position.clone(), o = { p: 0 }, to = new THREE.Vector3(-1.8, 1.15, 3.2);\n  gsap.to(o, { p: 1, duration: REDUZIDO ? .01 : 1.3, ease: 'power2.inOut', onUpdate() { c.position.lerpVectors(from, to, o.p); c.position.y += Math.sin(o.p * Math.PI) * 1.3; c.scale.setScalar(1 + .9 * o.p); c.rotation.y += .14; c.rotation.z = 0; }",
"const from = c.position.clone(), o = { p: 0 }, to = new THREE.Vector3(-1.8, 1.15, 3.2), ry0 = c.rotation.y % (Math.PI * 2);\n  gsap.to(o, { p: 1, duration: REDUZIDO ? .01 : 1.3, ease: 'power2.inOut', onUpdate() { c.position.lerpVectors(from, to, o.p); c.position.y += Math.sin(o.p * Math.PI) * 1.3; c.scale.setScalar(1 + .9 * o.p); c.rotation.y = ry0 * (1 - o.p) + Math.PI * 2 * o.p * (ry0 > 0 ? 0 : 1) * 0 + (ry0 > 0 ? Math.PI * 2 - ry0 : 0) * 0; c.rotation.z = 0; }", 1)

# ---- reset do frio ao voltar / escolher outra ----
j = j.replace("function voltaGeladeira() { S.fase = 'geladeira'; S.sel = null;", "function voltaGeladeira() { S.coldT = 0; cans.forEach(c => { c.userData.frost.material.opacity = 0; }); S.fase = 'geladeira'; S.sel = null;", 1)
j = j.replace("S.pose = name;", "S.pose = name;", 1)

# ---- loop: ambiente segue o frio ----
j = j.replace("  atualizaLatas(S.t); atualizaBits(dt); gelando(dt);", """  atualizaLatas(S.t); atualizaBits(dt); gelando(dt);
  S.cold += ((S.coldT || 0) - S.cold) * Math.min(1, dt * 3);
  floorMats.forEach(([m, a, b]) => m.color.copy(a).lerp(b, S.cold)); document.documentElement.style.setProperty('--cold', S.cold.toFixed(3));
  ambient.color.setRGB(1 - S.cold * .14, 1 - S.cold * .03, 1);""", 1)
j = j.replace("scene.add(new THREE.AmbientLight(0xffffff, 1.35));", "const ambient = new THREE.AmbientLight(0xffffff, 1.35); scene.add(ambient);", 1)
j = j.replace("const S = { fase: 'intro',", "const S = { cold: 0, coldT: 0, fase: 'intro',", 1)
open(p, 'w', encoding='utf-8').write(j)

# rotacao simples e correta: de ry0 para 0 (de frente)
j = open(p, encoding='utf-8').read()
import re
j = re.sub(r"c\.rotation\.y = ry0 \* \(1 - o\.p\) \+ [^;]*;", "c.rotation.y = ry0 * (1 - o.p);", j, count=1)
j = j.replace("ry0 = c.rotation.y % (Math.PI * 2);", "ry0 = ((c.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;", 1)
open(p, 'w', encoding='utf-8').write(j)

# CSS: fundo azulado
p = os.path.join('D:' + os.sep, 'sites', 'coca3d', 'style.css'); c = open(p, encoding='utf-8').read()
c += """
.bgfx::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 60% 40%,#e9f7ff 0,#b9defa 60%,#9ccdf5 100%);opacity:var(--cold,0);pointer-events:none}
.bgfx .d{transition:filter .5s}
:root{--cold:0}
"""
open(p, 'w', encoding='utf-8').write(c)
print('ok')
