// Geometrias das peças (1 unidade = 1 cm) e expositores (busto de veludo, estojos).
import { T, core, gemMaterial, GEMS, velvet, matte, textCanvas, blob } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------- catálogo
export const PIECES = {
  corrente: {
    name: 'Corrente Cartier', short: 'Corrente', tag: 'Elos ovais, o clássico da casa',
    sizeLabel: 'Espessura do elo', sizes: ['Fina 4 mm', 'Média 6 mm', 'Grossa 8 mm'], sizeDef: 1,
    grams: [12, 22, 38], stone: false, engraveWhere: 'na plaquinha do fecho', form: 'chain',
  },
  solitario: {
    name: 'Anel Solitário', short: 'Solitário', tag: 'Uma pedra, quatro garras',
    sizeLabel: 'Aro', sizes: ['14', '16', '18', '20', '22'], sizeDef: 2,
    grams: [3.1, 3.3, 3.5, 3.7, 3.9], stone: 'required', engraveWhere: 'por dentro do aro', form: 'ring',
  },
  alianca: {
    name: 'Aliança', short: 'Aliança', tag: 'Anatômica, polida a espelho',
    sizeLabel: 'Largura', sizes: ['3 mm', '5 mm', '7 mm'], sizeDef: 1,
    grams: [4, 6.5, 9], stone: false, engraveWhere: 'por dentro do aro', form: 'ring',
  },
  pulseira: {
    name: 'Pulseira Cartier', short: 'Pulseira', tag: 'Os elos da corrente, no pulso',
    sizeLabel: 'Espessura do elo', sizes: ['Fina 4 mm', 'Média 6 mm', 'Grossa 8 mm'], sizeDef: 1,
    grams: [8, 14, 22], stone: false, engraveWhere: 'na plaquinha do fecho', form: 'chain',
  },
  pingente: {
    name: 'Pingente Losango', short: 'Pingente', tag: 'O símbolo da Império, em ouro',
    sizeLabel: 'Tamanho', sizes: ['P 1,8 cm', 'M 2,4 cm', 'G 3 cm'], sizeDef: 1,
    grams: [3, 4.6, 6.4], stone: 'optional', engraveWhere: 'no verso', form: 'pendant',
  },
};
export const LINK = [
  { L: 0.46, W: 0.29, r: 0.055 },
  { L: 0.66, W: 0.41, r: 0.078 },
  { L: 0.86, W: 0.54, r: 0.1 },
];

// ---------------------------------------------------------------- elo (estádio)
class Stadium extends T.Curve {
  constructor(L, W, t0 = 0, t1 = 1) {
    super(); this.a = (L - W) / 2; this.r = W / 2; this.t0 = t0; this.t1 = t1;
    this.total = 4 * this.a + 2 * Math.PI * this.r;
  }
  getPoint(t, out = new T.Vector3()) {
    const { a, r, total } = this;
    let u = ((this.t0 + (this.t1 - this.t0) * t) * total + a) % total;
    if (u < 2 * a) return out.set(-a + u, -r, 0); u -= 2 * a;
    if (u < Math.PI * r) { const f = -Math.PI / 2 + u / r; return out.set(a + Math.cos(f) * r, Math.sin(f) * r, 0); } u -= Math.PI * r;
    if (u < 2 * a) return out.set(a - u, r, 0); u -= 2 * a;
    const f = Math.PI / 2 + u / r; return out.set(-a + Math.cos(f) * r, Math.sin(f) * r, 0);
  }
}
const linkCache = {};
export function linkGeo(d, open = 0) {
  const k = d.L + '_' + open;
  if (linkCache[k]) return linkCache[k];
  const g = open ? new T.TubeGeometry(new Stadium(d.L, d.W, open, 1 - open), 64, d.r, 10, false)
    : new T.TubeGeometry(new Stadium(d.L, d.W), 72, d.r, 10, true);
  g.scale(1, 1, 0.82);
  return (linkCache[k] = g);
}

// corrente ao longo de uma curva; normalFn(u, p) devolve a normal da superfície
export function chainAlong(curve, d, mat, opts = {}) {
  const len = curve.getLength();
  const pitch = d.L - 2.15 * d.r;
  let n = Math.floor(len / pitch); if (opts.closed && n % 2) n--;
  const mesh = new T.InstancedMesh(linkGeo(d), mat, n);
  const m = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), N = new T.Vector3(), P = new T.Vector3();
  const nf = opts.normalFn || (() => new T.Vector3(0, 1, 0));
  for (let i = 0; i < n; i++) {
    const u = opts.closed ? i / n : (i + 0.5) / n * (n * pitch / len);
    curve.getPointAt(Math.min(u, 1), P); curve.getTangentAt(Math.min(u, 1), X);
    N.copy(nf(u, P)); N.sub(X.clone().multiplyScalar(N.dot(X))).normalize();
    if (i % 2) { Z.copy(N).cross(X).normalize(); } else Z.copy(N);
    Y.copy(Z).cross(X).normalize();
    m.makeBasis(X, Y, Z); m.setPosition(P);
    mesh.setMatrixAt(i, m);
  }
  mesh.castShadow = true;
  mesh.userData.count = n;
  return mesh;
}

// ---------------------------------------------------------------- lapidação brilhante
export function brilliant(R = 1) {
  const V = [], tri = (a, b, c) => V.push(...a, ...b, ...c);
  const ring = (n, r, y, off) => Array.from({ length: n }, (_, k) => { const a = off + k * 2 * Math.PI / n; return [Math.cos(a) * r * R, y * R, Math.sin(a) * r * R]; });
  const A = ring(8, .53, .16, Math.PI / 8), B = ring(8, .8, .085, 0), C = ring(16, 1, 0, 0), C2 = ring(16, 1, -.025, 0), D = ring(8, .46, -.22, 0);
  const top = [0, .16 * R, 0], cul = [0, -.43 * R, 0];
  for (let k = 0; k < 8; k++) {
    const k1 = (k + 1) % 8, km = (k + 7) % 8;
    tri(top, A[k1], A[k]);
    tri(A[km], A[k], B[k]);
    tri(A[k], C[2 * k + 1], B[k]); tri(A[k], B[k1], C[2 * k + 1]);
    tri(B[k], C[2 * k + 1], C[2 * k]); tri(B[k1], C[(2 * k + 2) % 16], C[2 * k + 1]);
  }
  for (let i = 0; i < 16; i++) { const j = (i + 1) % 16; tri(C[i], C[j], C2[j]); tri(C[i], C2[j], C2[i]); }
  for (let k = 0; k < 8; k++) {
    const k1 = (k + 1) % 8, i0 = (2 * k + 15) % 16;
    tri(C2[i0], D[k], C2[2 * k]); tri(C2[2 * k], D[k], C2[2 * k + 1]);
    tri(D[k], D[k1], C2[2 * k + 1]); tri(C2[2 * k + 1], D[k1], C2[(2 * k + 2) % 16]);
    tri(D[k], cul, D[k1]);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3));
  g.computeVertexNormals();
  return g;
}
export function makeGem(kind, R) {
  const g = GEMS[kind] || GEMS.diamante;
  const m = new T.Mesh(brilliant(R), gemMaterial(g.tint, g.disp));
  m.userData.gem = kind; return m;
}

// ---------------------------------------------------------------- texto gravado
export function engraving(text, w = 1024, h = 160, font = '500 86px "Inter"') {
  const t = textCanvas(w, h);
  t.text = text; t.prog = 1;
  t.draw = (p = t.prog) => {
    t.prog = p; const g = t.g;
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 0, w * p, h); g.clip();
    g.fillStyle = '#fff'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t.text, w / 2, h / 2 + 6);
    g.restore(); t.tex.needsUpdate = true;
  };
  t.draw(1);
  t.mat = new T.MeshStandardMaterial({ color: 0xd9b27a, emissive: 0x2a1c0c, metalness: 0.25, roughness: 0.85, alphaMap: t.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  return t;
}
export function hallmark() {
  const t = textCanvas(512, 128);
  const g = t.g; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#fff'; g.font = '700 70px Syncopate'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('750', 256, 66); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(118, 14, 276, 100);
  t.tex.needsUpdate = true;
  t.mat = new T.MeshStandardMaterial({ color: 0xd9b27a, emissive: 0x2a1c0c, metalness: .25, roughness: .85, alphaMap: t.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, opacity: 0 });
  return t;
}

// ---------------------------------------------------------------- anel / aliança
export function ringDims(state) {
  const P = PIECES[state.piece];
  const ri = 0.78 + state.size * 0.035 * (state.piece === 'solitario' ? 1 : 0) + (state.piece === 'alianca' ? 0.07 : 0);
  if (state.piece === 'alianca') return { ri, w: [0.3, 0.5, 0.7][state.size], t: 0.17 };
  return { ri, w: 0.22, t: 0.15, P };
}
export function bandGeo(ri, w, t, seg = 128) {
  const pts = [];
  const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0; i <= 48; i++) {
    const f = i / 48 * Math.PI * 2;
    const c = Math.cos(f), s = Math.sin(f);
    const outer = c > 0;
    const x = ri + t / 2 + (t / 2) * sp(c, outer ? 0.75 : 0.35);
    const y = (w / 2) * sp(s, outer ? 0.55 : 0.25);
    pts.push(new T.Vector2(x, y));
  }
  const g = new T.LatheGeometry(pts, seg);
  g.rotateX(Math.PI / 2); // eixo do anel em Z
  return g;
}
export function buildRing(state, mat) {
  const grp = new T.Group();
  const { ri, w, t } = ringDims(state);
  const band = new T.Mesh(bandGeo(ri, w, t), mat); band.castShadow = true; grp.add(band);
  grp.userData = { ri, w, t, band };
  if (state.piece === 'solitario') {
    const head = buildHead(state, mat, ri + t);
    grp.add(head); grp.userData.head = head;
  }
  // gravação interna
  const eng = engraving(state.engraving || '');
  const eg = new T.CylinderGeometry(ri - 0.004, ri - 0.004, Math.min(w * 0.75, 0.22), 64, 1, true, Math.PI * 0.72, Math.PI * 0.56);
  eg.rotateX(Math.PI / 2);
  const em = new T.Mesh(eg, eng.mat); em.material.side = T.BackSide; eng.tex.repeat.x = -1; eng.tex.wrapS = T.RepeatWrapping; eng.tex.offset.x = 1;
  em.visible = !!state.engraving; grp.add(em);
  grp.userData.eng = eng; grp.userData.engMesh = em;
  // contraste 750 (lado oposto)
  const hm = hallmark();
  const hg = new T.CylinderGeometry(ri - 0.005, ri - 0.005, Math.min(w * .6, 0.12), 24, 1, true, -Math.PI * 0.62 - 0.17, 0.34);
  hg.rotateX(Math.PI / 2);
  const hmm = new T.Mesh(hg, hm.mat); hmm.material.side = T.BackSide; hm.tex.repeat.x = -1; hm.tex.wrapS = T.RepeatWrapping; hm.tex.offset.x = 1;
  grp.add(hmm); grp.userData.hall = hm;
  return grp;
}
export function buildHead(state, mat, top) {
  const head = new T.Group();
  const g = 0.27, gy = top + 0.26;
  const gem = makeGem(state.stone || 'diamante', g); gem.position.y = gy; head.add(gem);
  const gal = new T.Mesh(new T.TorusGeometry(g * 0.72, 0.03, 10, 40), mat); gal.rotation.x = Math.PI / 2; gal.position.y = gy - 0.13; head.add(gal);
  const gal2 = new T.Mesh(new T.TorusGeometry(g * 0.38, 0.025, 8, 32), mat); gal2.rotation.x = Math.PI / 2; gal2.position.y = top + 0.02; head.add(gal2);
  const tips = [];
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    const cv = new T.CatmullRomCurve3([
      new T.Vector3(c * 0.12, top - 0.04, s * 0.12),
      new T.Vector3(c * 0.2, top + 0.1, s * 0.2),
      new T.Vector3(c * (g + 0.01), gy - 0.09, s * (g + 0.01)),
      new T.Vector3(c * (g + 0.035), gy + 0.01, s * (g + 0.035)),
    ]);
    const pr = new T.Mesh(new T.TubeGeometry(cv, 20, 0.032, 8, false), mat); pr.castShadow = true; head.add(pr);
    const piv = new T.Group(); piv.position.set(c * (g + 0.035), gy + 0.01, s * (g + 0.035));
    piv.rotation.y = -a; // eixo local X aponta para fora
    const tip = new T.Mesh(new T.CapsuleGeometry(0.032, 0.07, 4, 8), mat); tip.position.y = 0.05; piv.add(tip);
    const tilt = new T.Group(); tilt.add(tip); piv.add(tilt);
    head.add(piv); tips.push(tilt);
  }
  head.userData = { gem, tips, gy, g };
  setProngs(head, 1);
  return head;
}
// 0 = garras abertas, 1 = fechadas
export function setProngs(head, f, idx) {
  head.userData.tips.forEach((t, i) => { if (idx === undefined || idx === i) t.rotation.z = T.MathUtils.lerp(-0.55, 0.62, f); });
}

// ---------------------------------------------------------------- pingente losango
export function markPts(H) {
  const s = H / 207, P = (x, y) => new T.Vector2((x - 100) * s, (103.5 - y) * s);
  return { s, T: P(100, 0), R: P(200, 104.5), B: P(100, 207), L: P(0, 104.5), BL: P(52, 156.5), BR: P(148, 156.5), X: P(100, 139.6), P };
}
export function buildPendant(state, mat) {
  const H = [1.8, 2.4, 3.0][state.size];
  const k = markPts(H), grp = new T.Group();
  const sh = new T.Shape([k.T, k.R, k.B, k.L]);
  const depth = 0.07;
  // chapa acetinada (fosco suave) contrastando com aro e linhas polidos
  const pm = mat.clone();
  const plate = new T.Mesh(new T.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 2 }), pm);
  plate.onBeforeRender = () => { pm.color.copy(mat.color); pm.roughness = Math.max(mat.roughness, 0.34); pm.clearcoat = 0; };
  plate.position.z = -depth; plate.castShadow = true; grp.add(plate);
  // relevo frontal: aro, linhas e Λ
  const tube = (a, b, r) => new T.Mesh(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(a.x, a.y, 0.03), new T.Vector3(b.x, b.y, 0.03)), 1, r, 6, false), mat);
  const front = new T.Group(); grp.add(front);
  const rim = new T.Group(); [[k.T, k.R], [k.R, k.B], [k.B, k.L], [k.L, k.T]].forEach(([a, b]) => rim.add(tube(a, b, 0.045 * H / 2.4)));
  [k.T, k.R, k.B, k.L].forEach(p => { const s = new T.Mesh(new T.SphereGeometry(0.045 * H / 2.4, 10, 8), mat); s.position.set(p.x, p.y, 0.03); rim.add(s); });
  front.add(rim);
  const lines = new T.Group(); [[k.T, k.BL], [k.T, k.BR], [k.L, k.BR], [k.R, k.BL], [k.BL, k.BR]].forEach(([a, b]) => lines.add(tube(a, b, 0.022 * H / 2.4)));
  front.add(lines);
  const lam = new T.Shape([k.P(100, 31.5), k.P(130.5, 115), k.P(115.2, 115), k.P(100, 72.5), k.P(84.8, 115), k.P(69.5, 115)]);
  const lamM = new T.Mesh(new T.ExtrudeGeometry(lam, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }), mat);
  front.add(lamM);
  // argola
  const bail = new T.Mesh(new T.TorusGeometry(0.16 * H / 2.4, 0.035, 10, 32), mat);
  bail.position.set(0, k.T.y + 0.17 * H / 2.4, -0.03); bail.rotation.y = Math.PI / 2; grp.add(bail);
  grp.userData = { H, k, plate, rim, lines, lam: lamM, bail, depth };
  if (state.stone) {
    const head = new T.Group(); const g = 0.16 * H / 2.4;
    const gem = makeGem(state.stone, g); gem.rotation.x = Math.PI / 2; head.add(gem);
    const tips = [];
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const piv = new T.Group(); piv.position.set(Math.cos(a) * (g + 0.02), Math.sin(a) * (g + 0.02), 0);
      piv.rotation.z = a - Math.PI / 2;
      const tilt = new T.Group(); const tip = new T.Mesh(new T.CapsuleGeometry(0.024, 0.04, 4, 8), mat); tip.rotation.x = Math.PI / 2; tip.position.z = 0.04; tilt.add(tip); piv.add(tilt);
      head.add(piv); tips.push(tilt);
    }
    const cup = new T.Mesh(new T.CylinderGeometry(g * 0.95, g * 0.6, 0.08, 24, 1, true), mat); cup.rotation.x = Math.PI / 2; cup.position.z = -0.0; head.add(cup);
    head.position.set(k.X.x, k.X.y, 0.12);
    head.userData = { gem, tips, pendant: true };
    head.userData.setTips = f => tips.forEach(t => t.rotation.x = T.MathUtils.lerp(0.6, -0.55, f));
    head.userData.setTips(1);
    grp.add(head); grp.userData.head = head;
  }
  // verso: gravação + contraste
  const eng = engraving(state.engraving || '', 1024, 200, '500 100px "Inter"');
  const em = new T.Mesh(new T.PlaneGeometry(H * 0.62, H * 0.62 * 200 / 1024), eng.mat);
  em.position.set(0, 0.08 * H, -depth - 0.026); em.rotation.y = Math.PI; em.visible = !!state.engraving; grp.add(em);
  const hm = hallmark();
  const hmm = new T.Mesh(new T.PlaneGeometry(H * 0.2, H * 0.05), hm.mat); hmm.position.set(0, -0.3 * H, -depth - 0.026); hmm.rotation.y = Math.PI; grp.add(hmm);
  Object.assign(grp.userData, { eng, engMesh: em, hall: hm });
  return grp;
}

// ---------------------------------------------------------------- plaquinha (corrente/pulseira)
export function buildTag(state, mat, d) {
  const grp = new T.Group();
  const w = 1.5 + d.L * 0.6, h = 0.42 + d.L * 0.12;
  const plate = new T.Mesh(new T.BoxGeometry(w, h, 0.07, 1, 1, 1), mat); plate.castShadow = true; grp.add(plate);
  const ringL = new T.Mesh(new T.TorusGeometry(h * 0.28, d.r * 0.8, 8, 20), mat); ringL.position.x = -w / 2 - h * 0.2; grp.add(ringL);
  const ringR = ringL.clone(); ringR.position.x = w / 2 + h * 0.2; grp.add(ringR);
  const eng = engraving(state.engraving || '', 1024, 200, '500 98px "Inter"');
  const em = new T.Mesh(new T.PlaneGeometry(w * 0.66, w * 0.66 * 200 / 1024), eng.mat); em.position.set(-0.13 * w, 0, 0.0355); em.visible = !!state.engraving; grp.add(em);
  const hm = hallmark();
  const hmm = new T.Mesh(new T.PlaneGeometry(w * 0.2, w * 0.05), hm.mat); hmm.position.set(0.34 * w, 0, 0.0355); grp.add(hmm);
  grp.userData = { w, h, eng, engMesh: em, hall: hm };
  return grp;
}

// ---------------------------------------------------------------- expositores
const bustProfile = [[0.01, 23.9], [1.7, 23.8], [2.3, 23.45], [2.5, 22.9], [2.55, 21.5], [2.68, 19.2], [3.3, 18.0], [5.0, 17.1], [7.2, 16.0], [8.7, 14.4], [9.4, 12.2], [9.6, 9.5], [9.3, 5.5], [9.0, 2.2], [8.9, 0.6], [0.01, 0.6]];
const ZS = 0.5;
export function bustR(y) {
  for (let i = 1; i < bustProfile.length - 1; i++) {
    const [r0, y0] = bustProfile[i - 1], [r1, y1] = bustProfile[i];
    if (y <= y0 && y >= y1) return T.MathUtils.lerp(r0, r1, (y0 - y) / (y0 - y1));
  }
  return 11;
}
export function buildBust() {
  const grp = new T.Group();
  const pts = bustProfile.map(([r, y]) => new T.Vector2(r, y));
  const geo = new T.LatheGeometry(new T.SplineCurve(pts).getPoints(120), 96); geo.scale(1, 1, ZS);
  const vm = velvet(0x0d0d10); vm.sheenColor.set(0x5a5466); vm.sheenRoughness = 0.45;
  const m = new T.Mesh(geo, vm); m.castShadow = m.receiveShadow = true; grp.add(m);
  const base = new T.Mesh(new T.CylinderGeometry(9.4, 9.8, 0.8, 64), matte(0x0c0c0e, 0.4)); base.scale.z = ZS * 1.08; base.position.y = 0.3; base.receiveShadow = true; grp.add(base);
  grp.add(blob(24, 15, 0.8));
  return grp;
}
// curva do colar em volta do pescoço
export function neckCurve(yBack, drop, out = 0.12) {
  const P = [];
  for (let i = 0; i < 96; i++) {
    const th = i / 96 * Math.PI * 2;
    const c = Math.cos(th), f = Math.pow((1 + c) / 2, 2.2);
    const y = yBack - drop * f;
    const x = Math.sin(th) * (2.75 + out + 1.9 * Math.pow(f, 0.6));
    const r = bustR(y) + out;
    const zz = Math.sqrt(Math.max(r * r - x * x, 0.6)) * ZS;
    P.push(new T.Vector3(x, y, Math.max(-1, Math.min(1, c * 2.5)) * zz + out * 0.4));
  }
  return new T.CatmullRomCurve3(P, true, 'centripetal');
}
export function neckNormal(u, p) { return new T.Vector3(p.x, 0.9, p.z / ZS).normalize(); }

let logoTexP = null;
export function logoTexture() {
  if (logoTexP) return logoTexP;
  logoTexP = new Promise(res => {
    const img = new Image(); img.onload = () => {
      // logo oficial em resolução nativa (sem ampliar)
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; res({ tex: t, aspect: c.height / c.width });
    };
    img.src = 'img/logo-imperio.png';
  });
  return logoTexP;
}

export function buildBox(kind = 'ring') {
  const grp = new T.Group();
  // estojo todo forrado de veludo preto (fora um pouco mais fechado, dentro almofadas fofas)
  const leather = velvet(0x09090b); leather.sheenColor.set(0x2e2a33);
  const vel = velvet(0x050506);
  const [W, D, H] = kind === 'ring' ? [7, 7, 3.4] : [13.5, 7.6, 2.6];
  const shell = new T.Group(); grp.add(shell);
  const wall = 0.35;
  const add = (w, h, d, x, y, z, m = leather, r = 0.1) => { const b = new T.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.05, h / 2.05, d / 2.05)), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; shell.add(b); return b; };
  add(W, 0.3, D, 0, 0.15, 0);
  add(W, H, wall, 0, H / 2, D / 2 - wall / 2); add(W, H, wall, 0, H / 2, -D / 2 + wall / 2);
  add(wall, H, D, W / 2 - wall / 2, H / 2, 0); add(wall, H, D, -W / 2 + wall / 2, H / 2, 0);
  // almofada de veludo
  if (kind === 'ring') {
    const a = add(W - wall * 2, H - 0.6, (D - wall * 2) / 2 - 0.05, 0, (H - 0.6) / 2 + 0.3, (D - wall * 2) / 4 + 0.025, vel, 0.42);
    const b = add(W - wall * 2, H - 0.6, (D - wall * 2) / 2 - 0.05, 0, (H - 0.6) / 2 + 0.3, -(D - wall * 2) / 4 - 0.025, vel, 0.42);
    a.userData.v = b.userData.v = 1;
  } else add(W - wall * 2, H - 0.7, D - wall * 2, 0, (H - 0.7) / 2 + 0.3, 0, vel, 0.3);
  // tampa aberta
  const lid = new T.Group(); lid.position.set(0, H, -D / 2); grp.add(lid);
  const lidIn = new T.Group(); lid.add(lidIn);
  const lb = new T.Mesh(new RoundedBoxGeometry(W, 0.5, D, 4, 0.12), leather); lb.position.set(0, 0.25, D / 2); lb.castShadow = true; lidIn.add(lb);
  const lv = new T.Mesh(new T.PlaneGeometry(W - 0.6, D - 0.6), vel); lv.rotation.x = Math.PI / 2; lv.position.set(0, -0.005, D / 2); lidIn.add(lv);
  lid.rotation.x = -Math.PI * 0.56;
  logoTexture().then(({ tex, aspect }) => {
    const lw = Math.min(W * 0.42, 3.4);
    const foil = new T.Mesh(new T.PlaneGeometry(lw, lw * aspect), new T.MeshStandardMaterial({ map: tex, transparent: true, metalness: 0.25, roughness: 0.45, depthWrite: false, alphaTest: 0.02 }));
    foil.rotation.x = Math.PI / 2; foil.position.set(0, -0.012, D / 2);
    lidIn.add(foil);
  });
  grp.add(blob(W * 1.7, D * 1.6, 0.85));
  grp.userData = { W, D, H };
  return grp;
}
