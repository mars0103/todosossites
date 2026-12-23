// O estúdio em three.js, montado a partir das fotos do estúdio real. Sem personagens.
import * as THREE from 'three';
import * as A from './screens.js';
import { AGENDA, QUADROS, LINKS } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildStudio(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c0b0a');
  const loader = new THREE.TextureLoader(), manager = [];
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (file, rx = 1, ry = 1, srgb = true) => {
    let done; manager.push(new Promise(r => done = r));
    const t = loader.load(`assets/tex/${file}.jpg`, done, undefined, done);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const ctex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const std = (color, rough = .7, metal = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  const basic = (map, extra) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...extra });
  const M = {
    preto: std('#17171a', .55, .3), fosco: std('#121214', .85), metal: std('#6d7076', .4, .8), prata: std('#b9bcc2', .3, .9),
    espuma: std('#1b1b1d', .95), couro: std('#0f0f11', .6),
  };

  function mesh(geo, mat, parent = scene, x = 0, y = 0, z = 0, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m);
    return m;
  }
  const box = (w, h, d, mat, parent, x, y, z, cast) => mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z, cast);
  const cyl = (r, h, mat, parent, x, y, z, r2 = r, seg = 20) => mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat, parent, x, y, z);
  const tube = (pts, r, mat, parent = scene, seg = 24) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .15), seg, r, 8), mat, parent);
  const group = (x = 0, y = 0, z = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const hit = {};
  const pickable = (obj, data) => { obj.traverse(o => { if (o.isMesh) o.userData.pick = data; }); return obj; };

  /* sala */
  const floor = mesh(new THREE.PlaneGeometry(7, 9), std('#ffffff', .55, 0, { map: tex('wood_floor_diff', 3.2, 4), normalMap: tex('wood_floor_nor_gl', 3.2, 4, false) }), scene, 0, 0, 1, false);
  floor.rotation.x = -Math.PI / 2;
  const wallMat = std('#bdbbb5', .92, 0, { normalMap: tex('concrete_wall_008_nor_gl', 2, 1.2, false) });
  wallMat.normalScale.set(.6, .6);
  mesh(new THREE.PlaneGeometry(6, 3.3), wallMat, scene, -.1, 1.65, -3.4, false);
  box(5.7, .1, .03, M.fosco, scene, -.1, .05, -3.38);
  const left = mesh(new THREE.PlaneGeometry(9, 3.3), std('#22211f', .95), scene, -2.93, 1.65, 1, false); left.rotation.y = Math.PI / 2;

  // cortina preta à direita, com pregas na própria geometria
  const cur = new THREE.PlaneGeometry(7.4, 3.2, 300, 1);
  const cp = cur.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i); cp.setZ(i, Math.sin(x * 23) * .065 + Math.sin(x * 9.7 + 1) * .025); }
  cur.computeVertexNormals();
  const curtain = mesh(cur, std('#232326', .9), scene, 2.72, 1.6, .3, false); curtain.rotation.y = -Math.PI / 2;

  // teto preto, eletrocalhas perfuradas, painéis de luz
  const ceil = mesh(new THREE.PlaneGeometry(7, 9), std('#0b0b0c', 1), scene, 0, 3.25, 1, false); ceil.rotation.x = Math.PI / 2;
  const [hc, hg] = A.canvas(64, 32);
  hg.fillStyle = '#8d9097'; hg.fillRect(0, 0, 64, 32); hg.clearRect(10, 11, 30, 10);
  const holes = ctex(hc); holes.wrapS = holes.wrapT = THREE.RepeatWrapping; holes.repeat.set(36, 1);
  const trayMat = std('#77797f', .45, .7, { map: holes, alphaTest: .5, side: THREE.DoubleSide });
  for (const x of [-1.9, -.65, .65, 1.9]) { const t = mesh(new THREE.PlaneGeometry(7, .14), trayMat, scene, x, 3.08, .1, false); t.rotation.set(Math.PI / 2, 0, Math.PI / 2); box(.02, .06, 7, M.preto, scene, x - .08, 3.1, .1, false); box(.02, .06, 7, M.preto, scene, x + .08, 3.1, .1, false); }
  for (const z of [-2.6, -.8, 1.4]) box(5.7, .05, .07, M.preto, scene, -.1, 3.17, z, false);
  const panelMat = new THREE.MeshBasicMaterial({ color: '#d8d6d0', toneMapped: false });
  for (const [x, z] of [[-1.3, -1.6], [1.3, -1.6], [-1.3, .7], [1.3, .7]]) box(.5, .02, .16, panelMat, scene, x, 3.14, z, false);

  // softboxes nos cantos do fundo
  const softMat = new THREE.MeshBasicMaterial({ color: '#e9e6de', toneMapped: false });
  const [gc, gg] = A.canvas(128, 128);
  const rg = gg.createRadialGradient(64, 64, 6, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,240,214,.55)'); rg.addColorStop(1, 'rgba(255,240,214,0)');
  gg.fillStyle = rg; gg.fillRect(0, 0, 128, 128);
  const glowMat = new THREE.SpriteMaterial({ map: ctex(gc), blending: THREE.AdditiveBlending, depthWrite: false, opacity: .25 });
  for (const s of [-1, 1]) {
    const g = group(s * 1.85 - .05, 2.6, -2.85);
    g.lookAt(0, 1.0, .2);
    box(.42, .42, .16, M.fosco, g, 0, 0, -.06, false);
    mesh(new THREE.PlaneGeometry(.36, .36), softMat, g, 0, 0, .025, false);
    const sp = new THREE.Sprite(glowMat); sp.scale.set(1.3, 1.3, 1); sp.position.set(0, 0, .12); g.add(sp);
    box(.04, .5, .04, M.preto, scene, s * 1.85 - .05, 2.98, -2.95);
  }

  // câmeras penduradas e cabos
  function camRig(x, y, z, look) {
    const g = group(x, y, z); g.lookAt(look);
    box(.13, .12, .2, M.preto, g, 0, 0, 0);
    const l = cyl(.05, .13, M.fosco, g, 0, 0, .16); l.rotation.x = Math.PI / 2;
    const r = cyl(.054, .02, M.metal, g, 0, 0, .21); r.rotation.x = Math.PI / 2;
    box(.02, 3.2 - y, .02, M.preto, scene, x, (3.2 + y) / 2, z - .02);
    tube([V(x, 3.2, z - .1), V(x + .08, (y + 3.2) / 2, z - .02), V(x, y + .05, z - .08)], .005, M.fosco);
  }
  camRig(2.4, 2.05, -1.2, V(0, 1, -.4)); camRig(2.42, 1.85, -.3, V(0, 1, -.8)); camRig(-2.2, 2.55, .9, V(0, 1, -1));

  /* fitas na parede */
  const fitas = group();
  const textos = ['PODPAH   PODPAH', 'IGÃO & MÍTICO', 'ATENÇÃO', ''];
  const tapeMats = textos.map(t => std('#ffffff', .6, 0, { map: ctex(A.tape(t)) }));
  [[1.2, .035, 0], [1.08, -.045, 3], [.98, .012, 1], [.86, .06, 0], [.76, -.008, 1], [.66, -.05, 2], [.55, .028, 3], [.45, -.015, 1], [.34, .045, 2], [.26, 0, 3]]
    .forEach(([y, a, t], i) => {
      const m = mesh(new THREE.PlaneGeometry(5.7, .072), tapeMats[t].clone(), fitas, -.1, y, -3.385 + i * .0012, false);
      m.material.map = m.material.map.clone(); m.material.map.wrapS = THREE.RepeatWrapping; m.material.map.repeat.x = 5.5; m.material.map.offset.x = i * .37;
      m.rotation.z = a * .6;
    });
  pickable(fitas, { area: 'fitas' });
  const placas = group();
  const plates = LINKS.map((l, i) => {
    const g = group(1.3 + (i % 3) * .465, 1.42 - Math.floor(i / 3) * .46, -3.33, placas);
    g.rotation.z = [-.03, .02, -.015, .025, -.02, .03][i % 6];
    box(.45, .29, .02, M.fosco, g, 0, 0, -.006);
    mesh(new THREE.PlaneGeometry(.43, .27), std('#ffffff', .55, 0, { map: ctex(A.linkPlate(l)) }), g, 0, 0, .006);
    pickable(g, { area: 'fitas', link: l.id });
    return g;
  });

  /* telão */
  const tv = group(0, 1.83, -3.33);
  box(2.06, 1.19, .05, M.preto, tv, 0, 0, 0);
  const [tc, tg] = A.canvas(2048, 1152);
  const tvTex = ctex(tc);
  const tvScreen = mesh(new THREE.PlaneGeometry(2.0, 1.125), basic(tvTex), tv, 0, 0, .027, false);
  pickable(tv, { area: 'agenda' });
  const [lc, lg] = A.canvas(1280, 720);
  const loopTex = ctex(lc);

  /* placa "no ar" */
  const signOff = ctex(A.textSign('NO AR', '#2a1412', '#6e3a34')), signOn = ctex(A.textSign('NO AR', '#d81f14', '#ffffff'));
  box(.5, .18, .06, M.preto, scene, 0, 2.62, -3.37);
  const sign = mesh(new THREE.PlaneGeometry(.46, .144), basic(signOff), scene, 0, 2.62, -3.335, false);
  pickable(sign, { area: 'noar' });

  /* mesa de madeira com borda natural */
  const mesa = group();
  const top = new THREE.BoxGeometry(1.12, .085, 2.9, 6, 1, 110);
  const tp = top.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i);
    if (Math.abs(x) > .55) {
      const s = Math.sign(x), n = Math.sin(z * 5.3 + s * 2) * .018 + Math.sin(z * 13 + s) * .006;
      tp.setX(i, x + s * (n - (y < 0 ? .035 : 0)));
    }
  }
  top.computeVertexNormals();
  const woodTop = std('#efd9c4', .42, 0, { map: tex('oak_veneer_01_diff', 1, 1.6), normalMap: tex('oak_veneer_01_nor_gl', 1, 1.6, false) });
  const woodEdge = std('#a8744a', .85, 0, { map: tex('wood_table_001_diff', 3, .2), normalMap: tex('wood_table_001_nor_gl', 3, .2, false) });
  mesh(top, [woodEdge, woodEdge, woodTop, woodEdge, woodEdge, woodEdge], mesa, 0, .745, -.25);
  for (const z of [-1.45, .95]) {
    for (const x of [-.4, .4]) box(.07, .7, .07, M.preto, mesa, x, .35, z);
    box(.87, .06, .08, M.preto, mesa, 0, .03, z); box(.87, .05, .08, M.preto, mesa, 0, .68, z);
  }
  const TOP = .788;
  const burn = mesh(new THREE.PlaneGeometry(.42, .41), std('#ffffff', .5, 0, { map: ctex(A.burnedLogo()), transparent: true, depthWrite: false }), mesa, -.02, TOP + .001, .42, false);
  burn.rotation.x = -Math.PI / 2;

  /* microfones, fones, mesa de controle */
  const mics = group();
  function micHead(g, pos, aim) {
    const h = group(pos.x, pos.y, pos.z, g); h.lookAt(aim);
    const b = cyl(.032, .13, M.preto, h, 0, 0, -.03); b.rotation.x = Math.PI / 2;
    const f = cyl(.04, .085, M.espuma, h, 0, 0, .075); f.rotation.x = Math.PI / 2;
    const ball = mesh(new THREE.SphereGeometry(.04, 20, 10), M.espuma, h, 0, 0, .117);
    ball.scale.z = .6;
    const r = mesh(new THREE.TorusGeometry(.034, .006, 8, 24), M.metal, h, 0, 0, .03);
    r.castShadow = false;
  }
  const perto = []; // microfones que saem de quadro quando se senta na cadeira
  for (const [x, z, s] of [[-.32, .12, -1], [.32, -.02, 1], [-.3, -.82, -1], [.3, -.9, 1]]) {
    const g = group(0, 0, 0, mics); if (x > 0) perto.push(g);
    cyl(.075, .02, M.preto, g, x, TOP + .012, z);
    cyl(.009, .24, M.preto, g, x, TOP + .13, z);
    micHead(g, V(x, TOP + .27, z), V(x + s * .7, TOP + .3, z + .05));
  }
  for (const s of [-1, 1]) {
    const base = V(s * .2, TOP, -1.6), elbow = V(s * .34, 1.24, -1.62), end = V(s * .2, 1.13, -1.28);
    cyl(.035, .05, M.preto, mics, base.x, TOP + .025, base.z);
    for (const o of [-.016, .016]) {
      tube([V(base.x + o, TOP + .04, base.z), V(elbow.x + o, elbow.y, elbow.z)], .008, M.preto, mics, 2);
      tube([V(elbow.x + o, elbow.y, elbow.z), V(end.x + o, end.y + .03, end.z)], .008, M.preto, mics, 2);
    }
    mesh(new THREE.SphereGeometry(.028, 12, 8), M.metal, mics, elbow.x, elbow.y, elbow.z);
    micHead(mics, end, V(s * .75, 1.05, -.7));
  }
  function headphone(x, z, rot) {
    const g = group(x, TOP + .03, z, mics); g.rotation.y = rot;
    const band = mesh(new THREE.TorusGeometry(.088, .013, 10, 30, Math.PI), M.couro, g, 0, 0, 0);
    band.rotation.x = -Math.PI / 2 + .25;
    for (const s of [-1, 1]) {
      const c = cyl(.045, .045, M.preto, g, s * .088, .006, .01); c.rotation.z = Math.PI / 2;
      const p = mesh(new THREE.TorusGeometry(.031, .014, 10, 24), M.couro, g, s * .062, .006, .01); p.rotation.y = Math.PI / 2;
      const d = cyl(.02, .006, M.prata, g, s * .113, .006, .01); d.rotation.z = Math.PI / 2;
    }
  }
  headphone(-.36, .36, .5); headphone(.37, .2, -.7); headphone(-.14, -.98, .1); headphone(.17, -1.12, -.4);
  tube([V(-.36, TOP + .01, .36), V(-.2, TOP + .006, .12), V(-.06, TOP + .006, -.2), V(0, TOP + .006, -.4)], .004, M.fosco, mics);
  tube([V(.37, TOP + .01, .2), V(.22, TOP + .006, -.1), V(.08, TOP + .006, -.4)], .004, M.fosco, mics);
  pickable(mics, { area: 'episodios' });
  const mixer = group(0, TOP, -.45, mesa);
  box(.42, .03, .12, M.preto, mixer, 0, .015, 0);
  for (let i = 0; i < 8; i++) { cyl(.012, .025, i === 7 ? std('#c32117', .4) : M.prata, mixer, -.17 + i * .048, .042, -.02); box(.008, .006, .045, M.metal, mixer, -.17 + i * .048, .033, .025); }

  // leds da mesa de controle, piscando como medidor de áudio
  const leds = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
    const l = mesh(new THREE.BoxGeometry(.014, .006, .007), new THREE.MeshBasicMaterial({ color: '#222', toneMapped: false }), mixer, -.17 + i * .048, .032, .056 - j * .01, false);
    l.userData = { i, j, cor: new THREE.Color(j < 2 ? '#37e06a' : j === 2 ? '#fbc02d' : '#ff3a24') };
    leds.push(l);
  }

  /* celular sobre a mesa */
  const phone = group(.17, TOP, .76);
  const pg = new THREE.Shape(); const rr = (w, h, r) => { pg.moveTo(-w / 2 + r, -h / 2); pg.lineTo(w / 2 - r, -h / 2); pg.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); pg.lineTo(w / 2, h / 2 - r); pg.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); pg.lineTo(-w / 2 + r, h / 2); pg.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); pg.lineTo(-w / 2, -h / 2 + r); pg.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); };
  rr(.11, .226, .016);
  const body = mesh(new THREE.ExtrudeGeometry(pg, { depth: .01, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 2 }), std('#2a2b2f', .3, .8), phone, 0, .003, 0);
  body.rotation.x = -Math.PI / 2;
  const phoneFace = mesh(new THREE.PlaneGeometry(.1, .211), basic(ctex(A.phoneScreen())), phone, 0, .0157, 0, false);
  phoneFace.rotation.x = -Math.PI / 2;
  pickable(phone, { area: 'reels' });

  /* cadeiras de tela */
  const [mc, mg] = A.canvas(256, 256);
  mg.strokeStyle = '#3b3c41'; mg.lineWidth = 5;
  for (let i = 0; i <= 16; i++) { mg.beginPath(); mg.moveTo(i * 16, 0); mg.bezierCurveTo(i * 16 + (8 - i) * 3, 90, i * 16 + (8 - i) * 3, 170, i * 16, 256); mg.stroke(); }
  for (let i = 0; i <= 18; i++) { mg.beginPath(); mg.moveTo(0, i * 15); mg.quadraticCurveTo(128, i * 15 + 14, 256, i * 15); mg.stroke(); }
  const meshMat = std('#9a9ba2', .6, .2, { map: ctex(mc), transparent: true, alphaTest: .2, side: THREE.DoubleSide });
  function chair(x, z, rot) {
    const g = group(x, 0, z); g.rotation.y = rot; // a cadeira olha para +z local
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + .3;
      tube([V(0, .13, 0), V(Math.sin(a) * .16, .105, Math.cos(a) * .16), V(Math.sin(a) * .32, .07, Math.cos(a) * .32)], .022, M.preto, g, 6);
      const w = mesh(new THREE.CylinderGeometry(.033, .033, .045, 14), M.fosco, g, Math.sin(a) * .32, .033, Math.cos(a) * .32); w.rotation.z = Math.PI / 2; w.rotation.y = a;
    }
    cyl(.032, .3, M.preto, g, 0, .27, 0); cyl(.02, .1, M.metal, g, 0, .42, 0);
    box(.2, .05, .24, M.preto, g, 0, .45, 0);
    const seat = mesh(new THREE.BoxGeometry(.46, .065, .44, 8, 1, 8), M.couro, g, 0, .5, .02);
    const sp = seat.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) { const px = sp.getX(i), pz = sp.getZ(i); if (sp.getY(i) > 0) sp.setY(i, sp.getY(i) - .014 * Math.cos(px * 6) * Math.cos(pz * 6) + .008); }
    seat.geometry.computeVertexNormals();
    // encosto: tela curva, mais larga em cima
    const bg = new THREE.PlaneGeometry(1, 1, 14, 16), bp = bg.attributes.position;
    const halfW = t => .15 + .085 * Math.sin(t * 2.2) , zAt = (t, u) => -.2 - .1 * t - .045 * (1 - 4 * u * u) + .03 * Math.sin(t * Math.PI);
    for (let i = 0; i < bp.count; i++) {
      const u = bp.getX(i), t = bp.getY(i) + .5;
      bp.setXYZ(i, u * 2 * halfW(t), .6 + t * .48, zAt(t, u));
    }
    bg.computeVertexNormals();
    mesh(bg, meshMat, g);
    const edge = [];
    for (const u of [-.5, .5]) for (let k = 0; k <= 8; k++) { const t = u < 0 ? k / 8 : 1 - k / 8; edge.push(V(u * 2 * halfW(t), .6 + t * .48, zAt(t, u))); }
    edge.splice(9, 0, V(0, 1.095, zAt(1, 0)));
    edge.push(V(0, .59, zAt(0, 0)), edge[0].clone());
    tube(edge, .014, M.preto, g, 80);
    tube([V(0, .46, -.08), V(0, .52, -.27), V(0, .72, -.28), V(0, .86, -.29)], .02, M.preto, g, 16);
    for (const s of [-1, 1]) {
      tube([V(s * .2, .47, -.04), V(s * .29, .5, -.05), V(s * .29, .66, -.05)], .016, M.preto, g, 12);
      box(.07, .03, .26, M.couro, g, s * .29, .675, .0);
    }
    return g;
  }
  const chairs = [
    chair(-.82, -.95, Math.PI / 2 + .12), chair(-.84, .12, Math.PI / 2 - .1),
    chair(.82, -.95, -Math.PI / 2 - .08), chair(.96, .3, -Math.PI / 2 + .42),
  ];
  const guest = chairs[3];
  pickable(guest, { area: 'convidados' });
  const ring = mesh(new THREE.RingGeometry(.43, .462, 64), new THREE.MeshBasicMaterial({ color: A.AMBAR, toneMapped: false }), scene, guest.position.x, .006, guest.position.z, false);
  ring.rotation.x = -Math.PI / 2;

  /* placas dos próximos convidados (aparecem quando se senta) */
  const tents = group(); tents.visible = false;
  const hoje = A.hojeISO();
  const prox = AGENDA.itens.filter(i => i.data >= hoje).slice(0, 3);
  const eye = V(1.02, 1.55, .72), aimG = V(-.05, 1.0, -.42);
  const dir = aimG.clone().sub(eye).setY(0).normalize(), side = V(-dir.z, 0, dir.x);
  prox.forEach((it, i) => {
    const k = i - (prox.length - 1) / 2;
    const p = aimG.clone().addScaledVector(side, k * .36).addScaledVector(dir, -Math.abs(k) * .02);
    const g = group(p.x, 0, p.z, tents); g.lookAt(eye.x, 0, eye.z);
    cyl(.07, .012, M.preto, g, 0, TOP + .006, 0); cyl(.007, .15, M.preto, g, 0, TOP + .08, 0);
    const card = group(0, TOP + .27, 0, g); card.rotation.x = -.2;
    box(.335, .265, .008, M.fosco, card, 0, 0, -.006);
    mesh(new THREE.PlaneGeometry(.325, .254), basic(ctex(A.guestCard(it))), card, 0, 0, 0, false);
    pickable(g, { area: 'convidados', item: AGENDA.itens.indexOf(it) });
    g.userData.i = i;
  });

  /* estante preta */
  const estante = group(-2.9, 0, 0);
  const x0 = .2; // centro da profundidade
  const zs = [...Array(8)].map((_, i) => -3.16 + i * .55), ys = [.06, .6, 1.14, 1.68, 2.22];
  const sh = std('#161619', .6, .25);
  for (const y of ys) box(.4, .028, zs[7] - zs[0] + .028, sh, estante, x0, y, (zs[0] + zs[7]) / 2);
  for (const z of zs) box(.4, ys[4] - ys[0], .024, sh, estante, x0, (ys[0] + ys[4]) / 2, z);
  box(.02, ys[4] - ys[0], zs[7] - zs[0], std('#0d0d0f', .9), estante, .015, (ys[0] + ys[4]) / 2, (zs[0] + zs[7]) / 2, false);
  const cell = (col, row) => V(x0, ys[row] + .014, (zs[col] + zs[col + 1]) / 2);
  const quadros = {};
  [['rango', 3, 2], ['visita', 2, 2], ['funkbol', 1, 2], ['falha', 3, 1], ['bate', 2, 1], ['podpah', 1, 1]].forEach(([k, col, row]) => {
    const c = cell(col, row);
    const g = group(c.x + .1, c.y, c.z, estante); g.rotation.y = Math.PI / 2;
    const card = group(0, .215, 0, g); card.rotation.x = -.07;
    box(.45, .4, .025, M.fosco, card, 0, 0, -.016);
    mesh(new THREE.PlaneGeometry(.43, .376), basic(ctex(A.quadroCard(k)), { color: '#e6e6e6' }), card, 0, 0, 0, false);
    pickable(g, { area: 'estante', quadro: k });
    quadros[k] = g;
  });
  // objetos simples: bola, skate, livros, caixas, planta
  const [bc, bg2] = A.canvas(256, 128);
  bg2.fillStyle = '#d9d7d0'; bg2.fillRect(0, 0, 256, 128); bg2.fillStyle = '#1a1a1a';
  for (const [u, v] of [[20, 40], [70, 88], [120, 40], [170, 88], [220, 40], [45, 12], [145, 12], [95, 116], [195, 116]]) { bg2.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; bg2.lineTo(u + Math.cos(a) * 13 / Math.max(.35, Math.sin(v / 128 * Math.PI)), v + Math.sin(a) * 13); } bg2.fill(); }
  const ball = (col, row, dz = 0) => { const c = cell(col, row); mesh(new THREE.SphereGeometry(.13, 32, 20), std('#ffffff', .5, 0, { map: ctex(bc) }), estante, c.x + .05, c.y + .13, c.z + dz).rotation.set(.4, .7, .2); };
  ball(4, 1); ball(0, 0, .02);
  function books(col, row, n, cores, dz = 0) {
    const c = cell(col, row); let z = c.z - .2 + dz;
    for (let i = 0; i < n; i++) { const w = .035 + (i * 7 % 3) * .012, h = .28 + (i * 5 % 4) * .028; box(.24, h, w, std(cores[i % cores.length], .7), estante, c.x, c.y + h / 2, z + w / 2); z += w + .004; }
  }
  const cores = ['#f7bd22', '#1d1d20', '#d8d4ca', '#8e2a20', '#2b4a6f'];
  books(4, 2, 7, cores); books(0, 1, 6, cores.slice().reverse()); books(5, 3, 5, cores, .1); books(1, 3, 8, cores); books(2, 0, 6, cores, .08); books(5, 0, 4, cores);
  function stack(col, row, cs) { const c = cell(col, row); cs.forEach((co, i) => box(.28, .06, .36 - i * .04, std(co, .75), estante, c.x, c.y + .031 + i * .064, c.z)); }
  stack(3, 3, ['#f7bd22', '#1d1d20', '#d8d4ca']); stack(4, 0, ['#2a2a2e', '#3a3a40']); stack(6, 2, ['#8e2a20', '#d8d4ca']); stack(1, 0, ['#1d1d20', '#f7bd22']);
  for (const [col, row] of [[2, 3], [5, 2], [6, 1], [3, 0]]) { const c = cell(col, row); box(.26, .2, .3, std('#232327', .8), estante, c.x, c.y + .1, c.z); box(.005, .05, .16, std('#f7bd22', .6), estante, c.x + .133, c.y + .12, c.z, false); }
  for (const [col, row] of [[0, 3], [6, 3], [5, 1]]) {
    const c = cell(col, row);
    cyl(.07, .11, std('#d8d4ca', .7), estante, c.x, c.y + .055, c.z, .055);
    for (let i = 0; i < 11; i++) { const a = i * 2.4; const l = mesh(new THREE.ConeGeometry(.018, .22, 4), std('#3c6b34', .8), estante, c.x + Math.sin(a) * .035, c.y + .2, c.z + Math.cos(a) * .035); l.rotation.set(Math.cos(a) * .5, 0, -Math.sin(a) * .5); }
  }
  pickable(estante, { area: 'estante' });
  Object.entries(quadros).forEach(([k, g]) => pickable(g, { area: 'estante', quadro: k }));
  // skate encostado no fim da estante
  const sk = group(-2.6, .47, -3.27); sk.rotation.set(-.08, .1, .05);
  const deck = new THREE.Shape(); deck.absarc(0, .31, .11, 0, Math.PI); deck.absarc(0, -.31, .11, Math.PI, Math.PI * 2);
  mesh(new THREE.ExtrudeGeometry(deck, { depth: .018, bevelEnabled: false }), std('#f7bd22', .5), sk);
  box(.224, .07, .004, M.preto, sk, 0, .1, .021); box(.224, .03, .004, M.preto, sk, 0, 0, .021);
  for (const y of [-.27, .27]) { box(.19, .03, .03, M.metal, sk, 0, y, .045); for (const x of [-.11, .11]) { const w = cyl(.03, .035, std('#e4e1da', .5), sk, x, y, .065); w.rotation.z = Math.PI / 2; } }
  pickable(sk, { area: 'estante' });

  /* luzes */
  const hemi = new THREE.HemisphereLight('#fff8f0', '#6a5a4c', 1.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff2e0', 1.25);
  sun.position.set(.9, 3.1, 1.6); sun.target.position.set(-.2, 0, -.9);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0003; sun.shadow.normalBias = .015; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: .3, far: 8 });
  scene.add(sun, sun.target);
  const softs = [-1, 1].map(s => {
    const l = new THREE.SpotLight('#ffdcae', 3, 8, .85, .7, 1.4);
    l.position.set(s * 1.75, 2.55, -2.65); l.target.position.set(-s * .2, .6, -.2); scene.add(l, l.target);
    return l;
  });
  const tvGlow = new THREE.PointLight('#ffd75a', .5, 2.6, 1.6); tvGlow.position.set(0, 1.6, -2.95); scene.add(tvGlow);
  const estanteLuz = new THREE.PointLight('#ffe2bd', 1.6, 3.4, 1.6); estanteLuz.position.set(-1.5, 2.3, -1.4); scene.add(estanteLuz);
  const red = new THREE.PointLight('#ff2a14', 0, 2.2, 1.6); red.position.set(0, 2.6, -3.0); scene.add(red);

  // k vai de 0 (luz do estúdio) a 1 (no ar)
  function setAir(k) {
    hemi.intensity = 1.55 - 1.33 * k;
    sun.intensity = 1.5 - 1.25 * k;
    softs.forEach(l => l.intensity = 3 + 13 * k);
    red.intensity = 1.6 * k;
    panelMat.color.set('#d8d6d0').multiplyScalar(1 - .92 * k);
    softMat.color.set('#a8a59d').lerp(new THREE.Color('#fff6e6'), k);
    glowMat.opacity = .08 + .8 * k;
    sign.material.map = k > .5 ? signOn : signOff;
  }
  setAir(0);

  const ready = Promise.all(manager);
  return {
    scene, ready, setAir, chairs, guest, ring, tents, mics, plates, perto,
    tv: { ctx: tg, tex: tvTex, mesh: tvScreen, w: 2.0, h: 1.125 },
    loop: { ctx: lg, tex: loopTex }, leds,
    phoneFace,
    shadows: () => renderer.shadowMap.needsUpdate = true,
  };
}
