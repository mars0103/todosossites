// Estações de fabricação. Cada estação monta seus objetos e devolve uma lista de fases interativas.
import { T, core, GOLD, makeGold, setFinish, steel, matte, moltenMaterial, blob, grain, textCanvas, clamp01, lerp, smooth } from './core.js';
import { PIECES, LINK, linkGeo, chainAlong, buildRing, buildPendant, buildTag, bandGeo, ringDims, setProngs, makeGem } from './pieces.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const fmt = (v, d = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const MELT = { amarelo: 920, rose: 890, branco: 1010 };
const ALLOY = {
  amarelo: [['Prata', '#d9d9de', 0.5], ['Cobre', '#d27d4f', 0.5]],
  rose: [['Cobre', '#d27d4f', 0.8], ['Prata', '#d9d9de', 0.2]],
  branco: [['Paládio', '#c9c6c0', 0.6], ['Prata', '#d9d9de', 0.4]],
};
export { ALLOY, MELT };

function heatColor(h, out = new T.Color()) {
  // 0 frio, 1 branco-amarelado
  if (h < 0.35) return out.setRGB(h / 0.35 * 0.9, 0.02, 0);
  if (h < 0.7) return out.setRGB(0.9 + (h - 0.35) * 2, (h - 0.35) / 0.35 * 0.45, 0.02);
  return out.setRGB(1.6, 0.45 + (h - 0.7) / 0.3 * 0.9, 0.05 + (h - 0.7) * 1.2);
}

function flameMesh(len = 3, rad = 0.35) {
  const mk = (l, r, inner) => {
    const g = new T.ConeGeometry(r, l, 20, 10, true); g.translate(0, l / 2, 0);
    const m = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uLen: { value: l } },
      vertexShader: `uniform float uTime,uLen; varying float vK; varying vec3 vN; varying vec3 vV;
        void main(){ vec3 p=position; float k=p.y/uLen; vK=k;
          p.xz *= 1. + .22*sin(uTime*38. + p.y*7.)*k + .1*sin(uTime*21.+p.y*3.);
          p.x += sin(uTime*17.+k*5.)*.06*k;
          vec4 mv=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uOn; varying float vK; varying vec3 vN; varying vec3 vV;
        void main(){ float f=abs(dot(normalize(vN),normalize(vV)));
          vec3 c = ${inner ? 'mix(vec3(.5,.9,3.2), vec3(.2,.35,1.4), vK)' : 'mix(vec3(.35,.55,2.4), vec3(2.6,.9,.25), smoothstep(.15,.8,vK))'};
          float a = pow(1.-vK, ${inner ? '1.5' : '1.1'}) * smoothstep(0.,.08,vK+.02) * pow(f,1.2) * uOn;
          gl_FragColor=vec4(c*a, a); }`,
    });
    return new T.Mesh(g, m);
  };
  const grp = new T.Group();
  const outer = mk(len, rad, false), inner = mk(len * 0.38, rad * 0.45, true);
  grp.add(outer, inner);
  grp.userData.mats = [outer.material, inner.material];
  grp.userData.set = (on, t) => grp.userData.mats.forEach(m => { m.uniforms.uOn.value = on; m.uniforms.uTime.value = t; });
  return grp;
}

function torchBody(mat) {
  const g = new T.Group();
  const brass = new T.MeshStandardMaterial({ color: 0xb08a4a, metalness: 1, roughness: 0.3 });
  const h = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 5, 20), matte(0x16181d, 0.45, 0.2)); h.position.y = -3.4; g.add(h);
  const n = new T.Mesh(new T.CylinderGeometry(0.16, 0.3, 1.6, 20), brass); n.position.y = -0.4; g.add(n);
  const r = new T.Mesh(new T.TorusGeometry(0.44, 0.08, 8, 24), brass); r.rotation.x = Math.PI / 2; r.position.y = -1.2; g.add(r);
  g.traverse(o => o.castShadow = true);
  return g;
}

function glowSprite(size = 1, col = [3, 1.4, 0.4]) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const m = new T.SpriteMaterial({ map: new T.CanvasTexture(c), color: new T.Color(...col), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  const s = new T.Sprite(m); s.scale.setScalar(size); s.renderOrder = 6; return s;
}

function gearGeo(R, teeth = 18, depth = 0.35) {
  const s = new T.Shape();
  for (let i = 0; i <= teeth * 4; i++) {
    const a = i / (teeth * 4) * Math.PI * 2, r = (i % 4 < 2) ? R : R * 0.86;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const hole = new T.Path(); hole.absarc(0, 0, R * 0.22, 0, Math.PI * 2, true); s.holes.push(hole);
  return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1, curveSegments: 4 });
}

// ======================================================================
// Peça em trabalho (usada da modelagem em diante)
// ======================================================================
export function buildWork(state, mat) {
  const P = PIECES[state.piece], root = new T.Group(), w = { root, form: P.form, mat };
  if (P.form === 'ring') {
    const ring = buildRing(state, mat); root.add(ring);
    const { ri, t } = ring.userData; const cy = ri + t + 0.02;
    ring.position.y = cy;
    Object.assign(w, { polishPt: V(ri + t + 0.01, cy, 0), polishDir: V(1, 0, 0), piece: ring, ri, t, center: V(0, cy, 0), engrave: V(0, cy + ri * 0.95, 0), hall: V(-0.92 * ri, cy + 0.38 * ri, 0), radius: 2.1 });
    root.add(blob(3.4, 1.2, 0.7));
    const bw = ring.userData.w, py = bw / 2 + 0.03, rr = ri * 0.975;
    w.pose = (on, dur = 1.1) => { gsap.to(ring.rotation, { x: on ? -Math.PI / 2 : 0, duration: dur, ease: 'power3.inOut' }); gsap.to(ring.position, { y: on ? py : cy, duration: dur, ease: 'power3.inOut' }); };
    const flatW = th => V(rr * Math.sin(th), py, rr * Math.cos(th));
    w.engW = pr => flatW(Math.PI * (0.72 + 0.56 * pr));
    w.hallW = () => flatW(Math.PI * 1.38);
    w.hallUp = () => V(-w.hallW().x, 2.2, -w.hallW().z).normalize();
    w.engCam = () => { const t = w.engW(0.5); return { p: [t.x + 0.3, t.y + 2.3, t.z + 3.3], t: [t.x, t.y, t.z] }; };
    w.hallCam = () => { const t = w.hallW(); return { p: [t.x + 1.4, t.y + 3.0, t.z + 4.2], t: [t.x * 0.6, t.y, t.z * 0.6] }; };
  } else if (P.form === 'pendant') {
    const pd = buildPendant(state, mat); root.add(pd);
    const H = pd.userData.H, TL = -0.26; pd.position.set(0, H / 2 + 0.25, 0.2); pd.rotation.x = TL;
    const stand = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, H + 0.9, 12), steel(0.3, 0x6a6e76)); stand.position.set(0, (H + 0.9) / 2, -0.35); root.add(stand);
    const arm = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.36, 10), steel(0.3, 0x6a6e76)); arm.rotation.x = Math.PI / 2; arm.position.set(0, H + 0.25 + 0.25 * H / 2.4 * 0.7, -0.17); root.add(arm);
    const foot = new T.Mesh(new T.CylinderGeometry(0.9, 1, 0.12, 32), matte(0x111216, 0.35, 0.3)); foot.position.set(0, 0.06, -0.35); root.add(foot);
    Object.assign(w, { polishPt: V(H * 0.5 + 0.04, H / 2 + 0.25, 0), polishDir: V(1, 0, 0), piece: pd, H, center: V(0, H / 2 + 0.25, 0.2), engrave: V(0, H / 2 + 0.25 + 0.08 * H, -0.1), hall: V(0, H / 2 + 0.25 - 0.3 * H, -0.1), radius: H * 1.3 });
    root.add(blob(H * 1.6, H * 0.8, 0.6));
    const dep = pd.userData.depth + 0.03, pcy = H / 2 + 0.25;
    w.pose = (on, dur = 1.1) => gsap.to(pd.rotation, { y: on ? Math.PI : 0, duration: dur, ease: 'power3.inOut' });
    const backW = (x, y) => V(-x, pcy + y * Math.cos(TL) - dep * Math.sin(TL), 0.2 + y * Math.sin(TL) + dep * Math.cos(TL));
    w.engW = pr => backW((0.5 - pr) * 0.46 * H, 0.08 * H);
    w.hallW = () => backW(0, -0.3 * H);
    w.hallUp = () => V(0.3, 0.5, 1).normalize();
    w.engCam = () => { const t = w.engW(0.5); return { p: [t.x + 0.4, t.y + 0.7, t.z + 5.4 * H / 2.4], t: [t.x, t.y - 0.25, t.z] }; };
    w.hallCam = () => { const t = w.hallW(); return { p: [t.x + 0.6, t.y + 1.0, t.z + 5.0 * H / 2.4], t: [t.x, t.y + 0.35, t.z] }; };
  } else {
    const d = LINK[state.size], k = d.L / 0.66;
    const isP = state.piece === 'pulseira';
    const pts = []; const n = isP ? 26 : 34;
    for (let i = 0; i <= n; i++) { const u = i / n; const a = u * Math.PI * (isP ? 1.7 : 1.55) - Math.PI * 0.35; pts.push(V(Math.sin(a) * 4.2 * k + (isP ? 0 : u * 1.5 * k), d.W / 2 + 0.01, Math.cos(a) * 2.6 * k - 1)); }
    const cv = new T.CatmullRomCurve3(pts);
    const ch = chainAlong(cv, d, mat, { normalFn: () => V(0, 1, 0) }); root.add(ch);
    const tag = buildTag(state, mat, d);
    const e = cv.getPointAt(0), tn = cv.getTangentAt(0);
    tag.position.copy(e).addScaledVector(tn, -(tag.userData.w / 2 + 0.25)); tag.position.y = 0.04 + 0.035;
    tag.rotation.set(-Math.PI / 2, 0, -Math.atan2(tn.z, tn.x) * -1); tag.rotation.order = 'YXZ';
    tag.rotation.set(-Math.PI / 2, -Math.atan2(tn.z, tn.x), 0);
    root.add(tag);
    root.add(blob(13 * k, 9 * k, 0.55));
    tag.updateMatrixWorld(true);
    const tw = tag.userData.w;
    Object.assign(w, { polishPt: cv.getPointAt(0.55).setY(d.W + 0.02), polishDir: V(0, 1, 0), piece: ch, tag, d, center: V(0, 0.3, 0), engrave: tag.localToWorld(V(-0.13 * tw, 0, 0.04)), hall: tag.localToWorld(V(0.34 * tw, 0, 0.04)), radius: 5 * k, k });
    w.tagObj = tag;
    w.pose = () => { };
    w.engW = pr => tag.localToWorld(V((-0.13 + (pr - 0.5) * 0.58) * tw, 0, 0.04));
    w.hallW = () => w.hall.clone();
    w.hallUp = () => V(0, 1, 0);
    w.engCam = () => { const E = w.engW(0.5); return { p: [E.x + 0.5, 4.6 * k, E.z + 2.6 * k], t: [E.x + 0.2, 0.1, E.z] }; };
    w.hallCam = () => { const H = w.hall; return { p: [H.x + 1.4, 4.2 * k, H.z + 4.6 * k], t: [H.x - 0.3, 0.1, H.z] }; };
  }
  const holder = w.form === 'chain' ? w.tag : w.piece;
  w.eng = holder.userData.eng; w.engMesh = holder.userData.engMesh; w.hm = holder.userData.hall;
  return w;
}

// ======================================================================
// 1. Matéria-prima
// ======================================================================
export function stMateria(ctx) {
  const { state } = ctx; const grp = new T.Group();
  const W = PIECES[state.piece].grams[state.size];
  const body = new T.Mesh(new RoundedBoxGeometry(13, 2.2, 13, 4, 0.5), new T.MeshPhysicalMaterial({ color: 0x0d0f14, roughness: 0.35, metalness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.2 }));
  body.position.y = 1.1; body.castShadow = body.receiveShadow = true; grp.add(body);
  const pan = new T.Mesh(new T.CylinderGeometry(5.2, 5.0, 0.22, 64), steel(0.22, 0xb8bcc4)); pan.position.y = 2.5; pan.castShadow = pan.receiveShadow = true; grp.add(pan);
  const lip = new T.Mesh(new T.TorusGeometry(5.2, 0.1, 8, 64), steel(0.2, 0xc8ccd4)); lip.rotation.x = Math.PI / 2; lip.position.y = 2.62; grp.add(lip);
  // mostrador
  const disp = textCanvas(512, 128);
  const dm = new T.Mesh(new T.PlaneGeometry(6, 1.5), new T.MeshBasicMaterial({ map: disp.tex, toneMapped: false }));
  disp.tex.colorSpace = T.SRGBColorSpace;
  dm.position.set(0, 1.25, 6.52); grp.add(dm);
  let last = '';
  const drawDisp = g => {
    const s = fmt(g, 2) + ' g'; if (s === last) return; last = s;
    const c = disp.g; c.fillStyle = '#0a0703'; c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#2a1a08'; c.font = '700 64px Syncopate'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('88,88 g', 490, 68);
    c.fillStyle = '#ffc56a'; c.fillText(s, 490, 68);
    c.font = '400 18px Syncopate'; c.textAlign = 'left'; c.fillStyle = '#c99a4a'; c.fillText('IMPÉRIO · 0,01 g', 22, 22);
    disp.tex.needsUpdate = true;
  };
  drawDisp(0);
  grp.add(blob(22, 22, 0.75));
  // concha (scoop)
  const scoop = new T.Group();
  const sg = new T.CylinderGeometry(1.1, 1.1, 4.2, 24, 1, true, Math.PI * 0.5, Math.PI); sg.rotateZ(Math.PI / 2);
  const sm = new T.Mesh(sg, steel(0.25, 0xc0c4cc)); sm.material.side = T.DoubleSide; scoop.add(sm);
  const hd = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 4, 12), matte(0x2a1a10, 0.6)); hd.rotation.z = Math.PI / 2; hd.position.x = -4; scoop.add(hd);
  scoop.position.set(-2.6, 8.2, 0); scoop.rotation.z = -0.32; scoop.scale.setScalar(0.7); grp.add(scoop);
  // grãos
  const N = 230, NA = 70;
  const gGeo = new T.IcosahedronGeometry(0.3, 1);
  const goldGrain = new T.MeshStandardMaterial({ color: 0xf2bd48, metalness: 1, roughness: 0.32 });
  const al = ALLOY[state.gold];
  const alMats = al.map(a => new T.MeshStandardMaterial({ color: new T.Color(a[1]), metalness: 1, roughness: 0.34 }));
  const gIM = new T.InstancedMesh(gGeo, goldGrain, N); gIM.castShadow = true;
  const aIM = [new T.InstancedMesh(gGeo, alMats[0], NA), new T.InstancedMesh(gGeo, alMats[1], NA)];
  grp.add(gIM, ...aIM);
  const grains = [];
  const total = N + NA * 2;
  const mk = (im, i, idx) => {
    const r = 3.3 * Math.sqrt(Math.random()), a = Math.random() * Math.PI * 2;
    const y = 2.72 + 1.9 * (idx / total) * Math.max(0, 1 - r / 3.6) * (0.65 + 0.35 * Math.random()) + 0.12;
    const s = 0.7 + Math.random() * 0.6;
    return { im, i, rest: V(Math.cos(a) * r, y, Math.sin(a) * r), start: V(-1.3 + Math.random() * 0.5, 7.8, (Math.random() - .5) * 0.7), t: -1, rot: new T.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), sc: V(s, s * (0.7 + Math.random() * 0.4), s) };
  };
  for (let i = 0; i < N; i++) grains.push(mk(gIM, i, i));
  const alG = [];
  for (let i = 0; i < NA * 2; i++) { const which = i % 2, im = aIM[which]; const g = mk(im, i >> 1, N + i); alG.push(g); }
  const M = new T.Matrix4(), Q = new T.Quaternion(), Z = V(0, 0, 0);
  const hideAll = () => { [gIM, ...aIM].forEach(im => { for (let i = 0; i < im.count; i++) { M.makeScale(0, 0, 0); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; }); };
  hideAll();
  const place = (g, p) => { Q.setFromEuler(g.rot); M.compose(p, Q, g.sc); g.im.setMatrixAt(g.i, M); g.im.instanceMatrix.needsUpdate = true; };
  let spawned = 0, spawnedA = 0;
  const live = [];
  const P = new T.Vector3();
  let goldG = 0, alloyG = 0;
  const hud = () => {
    const tot = goldG + alloyG;
    const pg = tot ? goldG / tot * 100 : 0;
    ctx.hud({
      label: 'Balança de precisão', value: fmt(tot) + ' g', rows: [
        ['Ouro puro 24k', fmt(goldG) + ' g'], [al[0][0], fmt(alloyG * al[0][2]) + ' g'], [al[1][0], fmt(alloyG * al[1][2]) + ' g'],
      ], bar: tot ? [[pg, '#E9C46A'], [100 - pg, '#b86a43']] : null, foot: tot ? `Teor atual: ${fmt(pg, 1)}% de ouro` : 'Meta: 75% de ouro (18k)',
    });
  };
  hud();
  const phases = [
    {
      hint: 'Segure para pesar o ouro puro', kind: 'hold', need: 3.2,
      cam: { p: [-0.5, 16, 30], t: [-2.6, 1.2, 1] },
      progress(p) { const want = Math.floor(p * N); while (spawned < want) { const g = grains[spawned++]; g.t = 0; live.push(g); } goldG = W * 0.75 * p; drawDisp(goldG + alloyG); hud(); },
    },
    {
      hint: 'Segure para adicionar a liga', kind: 'hold', need: 2.2,
      progress(p) { const want = Math.floor(p * NA * 2); while (spawnedA < want) { const g = alG[spawnedA++]; g.t = 0; live.push(g); } alloyG = W * 0.25 * p; drawDisp(goldG + alloyG); hud(); },
      done() { ctx.toast(`Liga 18k pronta: 750 partes de ouro em 1000`); },
    },
  ];
  return {
    group: grp, phases,
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const g = live[i]; g.t += dt;
        const fall = 0.5 * 26 * g.t * g.t;
        const y = g.start.y - fall;
        const k = clamp01(g.t / 0.62);
        P.set(lerp(g.start.x, g.rest.x, k), Math.max(g.rest.y, y), lerp(g.start.z, g.rest.z, k));
        g.rot.x += dt * 6; g.rot.z += dt * 4;
        place(g, P);
        if (y <= g.rest.y) { live.splice(i, 1); if (Math.random() < .25) ctx.sparks.emit(g.rest, 2, { speed: 3, color: [1.4, 1.1, .5], size: .12, life: .25 }); }
      }
    },
  };
}

// ======================================================================
// 2. Fundição
// ======================================================================
export function stFundicao(ctx) {
  const { state } = ctx; const grp = new T.Group();
  const Tm = MELT[state.gold];
  // tijolo refratário escurecido de fuligem, cadinho de grafite, lingoteira de aço
  const refr = new T.MeshStandardMaterial({ color: 0x2b231d, roughness: 0.95, bumpMap: grain(), bumpScale: 1.2 });
  const refr2 = refr.clone(); refr2.color.set(0x191512);
  const brick = new T.Mesh(new RoundedBoxGeometry(5.4, 2, 5.4, 2, 0.12), refr); brick.position.set(-2.05, 1, 0); brick.castShadow = brick.receiveShadow = true; grp.add(brick);
  const brick2 = new T.Mesh(new RoundedBoxGeometry(5.2, 1.4, 2.6, 2, 0.12), refr2); brick2.position.set(-2.6, 0.7, -4.2); brick2.castShadow = true; grp.add(brick2);
  const pivot = new T.Group(); pivot.position.set(0.55, 2 + 3.2, 0); grp.add(pivot);
  const cru = new T.Group(); cru.position.set(-2.1, -3.2, 0); pivot.add(cru);
  const prof = [[0.01, 0], [1.5, 0], [1.85, 0.35], [2.1, 3.2], [1.88, 3.24], [1.66, 0.62], [0.01, 0.62]].map(([x, y]) => new T.Vector2(x, y));
  const cruMat = new T.MeshStandardMaterial({ color: 0x3b3936, roughness: 0.55, metalness: 0.35, bumpMap: grain(), bumpScale: 0.8, emissive: 0xff4a0a, emissiveIntensity: 0 });
  const cm = new T.Mesh(new T.LatheGeometry(prof, 48), cruMat);
  // borda incandescente do cadinho
  const rimMat = new T.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  const rim = new T.Mesh(new T.TorusGeometry(1.99, 0.07, 8, 64), rimMat); rim.rotation.x = Math.PI / 2; rim.position.y = 3.22;
  cm.castShadow = cm.receiveShadow = true; cru.add(cm, rim);
  const glowIn = new T.PointLight(0xff7a2a, 0, 14, 2); glowIn.position.set(0, 2.2, 0); cru.add(glowIn);
  // grãos no cadinho
  const NG = 70; const gGeo = new T.IcosahedronGeometry(0.3, 1);
  const gMat = new T.MeshStandardMaterial({ color: 0xe7b54c, metalness: 1, roughness: 0.4, emissive: 0x000000 });
  const gIM = new T.InstancedMesh(gGeo, gMat, NG); cru.add(gIM);
  const gp = []; const M = new T.Matrix4(), Q = new T.Quaternion();
  for (let i = 0; i < NG; i++) { const r = 1.25 * Math.sqrt(Math.random()), a = Math.random() * 6.283; gp.push({ p: V(Math.cos(a) * r, 0.85 + Math.random() * 0.45 * (1 - r / 1.6), Math.sin(a) * r), q: new T.Quaternion().setFromEuler(new T.Euler(Math.random() * 6, Math.random() * 6, 0)), s: 0.8 + Math.random() * 0.5 }); }
  const setGrains = melt => { gp.forEach((g, i) => { const s = g.s * clamp01(1 - melt * 1.15 + (i % 7) * 0.02); M.compose(V(g.p.x, g.p.y - melt * 0.5, g.p.z), g.q, V(s, s * .8, s)); gIM.setMatrixAt(i, M); }); gIM.instanceMatrix.needsUpdate = true; };
  setGrains(0);
  const molten = moltenMaterial(); const pool = new T.Mesh(new T.CircleGeometry(1, 48), molten); pool.rotation.x = -Math.PI / 2; cru.add(pool);
  const setPool = (lvl, vis) => { pool.visible = vis > 0.01; const y = 0.66 + lvl * 0.9; pool.position.y = y; const r = 1.66 + (y - 0.62) * 0.165; pool.scale.setScalar(r * Math.min(1, vis * 1.4)); };
  setPool(0.8, 0);
  // maçarico
  const torch = new T.Group(); torch.add(torchBody());
  const flame = flameMesh(3.4, 0.42); flame.position.y = 0.4; torch.add(flame);
  torch.position.set(-5.6, 7.7, 1.6); torch.lookAt(-1.4, 2.4, 0); torch.rotateX(Math.PI / 2);
  grp.add(torch);
  const flameLight = new T.PointLight(0x7aa0ff, 0, 10, 2); flameLight.position.set(-3.2, 5, 1); grp.add(flameLight);
  // lingoteira
  const mold = new T.Group(); mold.position.set(1.85, 0, 0); grp.add(mold);
  const ms = steel(0.32, 0x4a4d54); ms.bumpMap = grain(); ms.bumpScale = 0.5; ms.roughnessMap = grain();
  const mb = (w, h, d, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), ms); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; mold.add(b); };
  mb(2.4, 0.5, 5.6, 0, 0.25, 0); mb(0.6, 1.0, 5.6, -0.9, 1.0, 0); mb(0.6, 1.0, 5.6, 0.9, 1.0, 0); mb(1.2, 1.0, 0.4, 0, 1.0, 2.6); mb(1.2, 1.0, 0.4, 0, 1.0, -2.6);
  const ingMat = new T.MeshPhysicalMaterial({ color: new T.Color(GOLD[state.gold].color), metalness: 1, roughness: 0.42, emissive: 0xff5a10, emissiveIntensity: 0 });
  const ingot = new T.Mesh(new RoundedBoxGeometry(1.2, 1, 4.8, 2, 0.08), ingMat); ingot.position.set(0, 0.5, 0); ingot.scale.y = 0.001; ingot.visible = false; mold.add(ingot);
  const ingTop = new T.Mesh(new T.PlaneGeometry(1.18, 4.78), moltenMaterial()); ingTop.rotation.x = -Math.PI / 2; mold.add(ingTop); ingTop.visible = false;
  // jato
  const streamCurve = new T.QuadraticBezierCurve3(V(0.62, 5.15, 0), V(1.45, 5.0, 0), V(1.85, 1.1, 0));
  const streamMat = moltenMaterial({ flow: 3, transparent: true });
  const stream = new T.Mesh(new T.TubeGeometry(streamCurve, 24, 0.12, 10, false), streamMat); stream.visible = false; grp.add(stream);
  grp.add(blob(16, 12, 0.7));
  const smoke = [];
  let heat = 0, temp = 25, pourP = 0, cool = 0, phase = 0;
  const hud = () => ctx.hud({
    label: 'Temperatura da liga', value: fmt(temp, 0) + ' °C', rows: [['Ponto de fusão 18k', '≈ ' + fmt(Tm, 0) + ' °C'], ['Estado', temp < Tm * 0.97 ? 'Sólido' : (pourP > 0.98 ? (cool > 0.95 ? 'Lingote' : 'Solidificando') : 'Líquido')]],
    bar: [[Math.min(100, temp / (Tm * 1.08) * 100), '#ff8a3a']], foot: 'O ouro puro funde a 1.064 °C; a liga 18k, um pouco abaixo.',
  });
  hud();
  const phases = [
    {
      hint: 'Segure para aquecer com o maçarico', kind: 'hold', need: 4.6,
      cam: { p: [-4.5, 13, 24], t: [-0.9, 2.9, 0] },
      progress(p) { heat = p; temp = 25 + (Tm + 40 - 25) * Math.pow(p, 1.15); hud(); },
      done() { ctx.toast('Ponto de fusão atingido'); },
    },
    {
      hint: 'Arraste para baixo para verter', kind: 'drag', dir: 'down', need: 340,
      cam: { p: [4.5, 11, 24], t: [0.5, 2.7, 0] },
      progress(p) { pourP = p; hud(); },
      done() { phase = 2; ctx.toast('Lingote vertido'); },
      after: 2.4,
    },
  ];
  const tmpC = new T.Color();
  return {
    group: grp, phases,
    update(dt, t) {
      const holding = ctx.active && ctx.phaseIndex === 0 && ctx.holding;
      const on = holding ? 1 : 0;
      flame.userData.on = lerp(flame.userData.on || 0, on, 1 - Math.exp(-dt * 12));
      flame.userData.set(flame.userData.on, t);
      flameLight.intensity = flame.userData.on * 60 * (0.8 + 0.2 * Math.sin(t * 40));
      if (holding && Math.random() < 0.5) ctx.sparks.emit(V(-1.5, 3.6, 0.4), 1, { speed: 3, color: [2.4, 1, .3], size: .12, life: .4 });
      if (ctx.phaseIndex === 0 && !holding && heat < 1) { heat = Math.max(0, heat - dt * 0.02); }
      // calor
      const melt = smooth(0.45, 0.95, heat);
      setGrains(melt);
      heatColor(heat, tmpC); gMat.emissive.copy(tmpC).multiplyScalar(smooth(0.1, 0.6, heat) * 1.4);
      gMat.roughness = 0.4;
      const lvl = 1 - pourP;
      setPool(0.25 + 0.75 * melt * lvl, melt * (pourP < 0.995 ? 1 : 0));
      molten.uniforms.uTime.value = t; molten.uniforms.uHeat.value = 0.55 + heat * 0.5;
      glowIn.intensity = melt * 7 * (0.9 + 0.1 * Math.sin(t * 9)) * (pourP < 0.99 ? 1 : 0.2);
      const hot = smooth(0.15, 0.8, heat) * (1 - 0.6 * smooth(0.9, 1, pourP));
      cruMat.emissiveIntensity = hot * 0.012; rimMat.opacity = hot; rimMat.color.setRGB(3.2 * hot, 0.95 * hot, 0.12 * hot);
      // verter
      const tilt = smooth(0, 1, pourP) * 1.72;
      pivot.rotation.z = -tilt;
      const pouring = pourP > 0.18 && pourP < 0.995;
      stream.visible = pouring || (streamMat.uniforms.uAlpha.value > 0.02);
      streamMat.uniforms.uAlpha.value = lerp(streamMat.uniforms.uAlpha.value, pouring ? 1 : 0, 1 - Math.exp(-dt * 10));
      streamMat.uniforms.uTime.value = t; streamMat.uniforms.uHeat.value = 1;
      const fill = smooth(0.2, 1, pourP);
      ingot.visible = ingTop.visible = fill > 0.002;
      ingot.scale.y = Math.max(0.001, fill * 0.85); ingot.position.y = 0.5 + ingot.scale.y / 2;
      ingTop.position.y = 0.5 + ingot.scale.y + 0.004;
      if (pouring && Math.random() < 0.7) ctx.sparks.emit(V(1.85, 0.6 + ingot.scale.y, (Math.random() - .5) * 2), 2, { speed: 4, color: [2.6, 1.1, .3], size: .14, life: .45 });
      if (phase === 2) { cool = Math.min(1, cool + dt / 2.2); temp = lerp(Tm, 520, cool); hud(); }
      const ingHeat = phase === 2 ? 1 - cool : (fill > 0 ? 1 : 0);
      ingTop.material.uniforms.uHeat.value = ingHeat * 0.9; ingTop.material.uniforms.uTime.value = t;
      ingTop.material.uniforms.uAlpha.value = 1; ingTop.visible = fill > 0.002 && ingHeat > 0.05;
      heatColor(ingHeat * 0.8, ingMat.emissive); ingMat.emissiveIntensity = ingHeat * 1.6;
      core.bloom.strength = 0.3 + melt * 0.3;
    },
    exit() { core.bloom.strength = 0.3; },
  };
}

// ======================================================================
// 3. Laminação
// ======================================================================
export function stLaminacao(ctx) {
  const { state } = ctx; const grp = new T.Group();
  const chain = PIECES[state.piece].form === 'chain';
  const paint = new T.MeshPhysicalMaterial({ color: 0x1a2030, roughness: 0.42, metalness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const pol = steel(0.14, 0xc9cdd4);
  const add = (geo, m, x, y, z, parent = grp) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const CY = 4.4, RR = 1.35;
  add(new RoundedBoxGeometry(5.5, 1.0, 9.5, 2, 0.15), paint, 0, 0.5, 0);
  for (const z of [-3.1, 3.1]) for (const x of [-1.45, 1.45]) add(new RoundedBoxGeometry(0.75, 8.6, 0.9, 2, 0.15), paint, x, 4.8, z);
  for (const z of [-3.1, 3.1]) for (const r of [CY + RR + 0.4, CY - RR - 0.4]) { const hub = add(new T.CylinderGeometry(0.75, 0.75, 1.0, 24), paint, 0, r, z); hub.rotation.x = Math.PI / 2; }
  add(new RoundedBoxGeometry(3.6, 0.8, 7.1, 2, 0.15), paint, 0, 9.2, 0);
  const screw = add(new T.CylinderGeometry(0.28, 0.28, 2.2, 16), pol, 0, 10.4, 0);
  const wheel = add(new T.TorusGeometry(1.1, 0.12, 8, 32), pol, 0, 11.5, 0); wheel.rotation.x = Math.PI / 2;
  const rollGeo = new T.CylinderGeometry(RR, RR, 5.3, 48); rollGeo.rotateX(Math.PI / 2);
  const rTop = add(rollGeo, pol, 0, CY + RR + 0.4, 0), rBot = add(rollGeo, pol, 0, CY - RR - 0.4, 0);
  if (chain) {
    // ranhuras do laminador de fio
    for (const r of [rTop, rBot]) for (let i = 0; i < 6; i++) { const gr = new T.Mesh(new T.TorusGeometry(RR + 0.005, 0.05, 6, 48), matte(0x2a2d33, 0.5, 0.8)); gr.position.z = -2 + i * 0.8; r.add(gr); }
  }
  const gTop = add(gearGeo(1.75, 22), matte(0x8c6b3a, 0.35, 1), 0, CY + RR + 0.4, -3.95), gBot = add(gearGeo(1.75, 22), matte(0x8c6b3a, 0.35, 1), 0, CY - RR - 0.4, -3.95);
  // manivela
  const crank = new T.Group(); crank.position.set(0, CY - RR - 0.4, 4.3); grp.add(crank);
  add(new T.CylinderGeometry(0.25, 0.25, 1.2, 12), pol, 0, 0, 0, crank).rotation.x = Math.PI / 2;
  add(new RoundedBoxGeometry(0.5, 4.6, 0.35, 2, 0.12), pol, 0, -2.2, 0.4, crank);
  const knob = add(new T.CylinderGeometry(0.3, 0.34, 1.7, 16), matte(0x1a120c, 0.5), 0, -4.3, 1.2, crank); knob.rotation.x = Math.PI / 2;
  // mesa de entrada/saída
  add(new T.BoxGeometry(6, 0.18, 2.4), steel(0.35, 0x7d8189), 4.6, CY - 0.55, 0);
  add(new T.BoxGeometry(6, 0.18, 2.4), steel(0.35, 0x7d8189), -4.6, CY - 0.55, 0);
  // barra
  const barMat = makeGold(state.gold); setFinish(barMat, 0.28);
  const bin = new T.Mesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.06), barMat), bout = new T.Mesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.04), barMat);
  bin.castShadow = bout.castShadow = true; grp.add(bin, bout);
  const TH = chain ? [0.8, 0.48, 0.28, 0.16] : [0.8, 0.52, 0.34, 0.2];
  const WD = chain ? TH.map(t => Math.max(t, 0.16)) : [1.0, 1.06, 1.1, 1.12];
  const L0 = 3.4, A0 = L0 * TH[0] * WD[0];
  const lenOf = i => A0 / (TH[i] * WD[i]);
  grp.add(blob(16, 10, 0.75));
  let pass = 0, q = 0, ang = 0;
  const setBar = () => {
    const t0 = TH[pass], t1 = TH[pass + 1] ?? TH[pass], w0 = WD[pass], w1 = WD[pass + 1] ?? WD[pass];
    const Lin = lenOf(pass) * (1 - q), Lout = Math.min(26, lenOf(pass + 1 > 3 ? 3 : pass + 1) * q);
    const yb = CY - 0.46;
    bin.visible = Lin > 0.02; bin.scale.set(Math.max(Lin, 0.01), t0, w0); bin.position.set(Lin / 2 + 0.02, yb + t0 / 2, 0);
    bout.visible = Lout > 0.02; bout.scale.set(Math.max(Lout, 0.01), t1, w1); bout.position.set(-Lout / 2, yb + t1 / 2, 0);
    const gap = lerp(t0, t1, 0.9);
    rTop.position.y = CY - 0.46 + gap + RR; gTop.position.y = rTop.position.y;
  };
  setBar();
  const hud = () => {
    const cur = q > 0.5 ? TH[Math.min(pass + 1, 3)] : TH[pass];
    ctx.hud({
      label: chain ? 'Laminador de fio' : 'Laminador', value: fmt(cur * 10, 1) + ' mm', rows: [['Passe', `${Math.min(pass + 1, 3)} de 3`], ['Comprimento', fmt(Math.min(lenOf(pass) * (1 - q) + lenOf(Math.min(pass + 1, 3)) * q, 99), 1) + ' cm'], ['Peso', 'o mesmo, nenhum grama a menos']],
      bar: [[(pass + q) / 3 * 100, '#E9C46A']], foot: chain ? 'O lingote vira um fio quadrado e fino, pronto para virar elos.' : 'O lingote vira uma fita fina e regular.',
    });
  };
  hud();
  const phases = [{
    hint: 'Arraste para girar a manivela', kind: 'drag', dir: 'any', need: 1500,
    cam: { p: [-12.5, 13, 21], t: [-3, 4.4, 0] },
    progress(p) {
      const v = p * 3; const np = Math.min(2, Math.floor(v)); const nq = v - np;
      if (np !== pass) { pass = np; ctx.toast(`Passe ${pass + 1} de 3`); }
      q = p >= 1 ? 1 : nq; ang = p * 3 * Math.PI * 2 * 1.5; setBar(); hud();
    },
    done() { ctx.toast(chain ? 'Fio pronto' : 'Fita pronta'); },
  }];
  return {
    group: grp, phases,
    update(dt, t) {
      crank.rotation.z = -ang; rBot.rotation.z = -ang; rTop.rotation.z = ang; gBot.rotation.z = -ang; gTop.rotation.z = ang;
      screw.rotation.y = pass * 1.2 + q * 0.3; wheel.rotation.z = pass * 1.2;
      if (ctx.dragging && ctx.phaseIndex === 0 && Math.random() < 0.3) ctx.sparks.emit(V(-0.1, CY - 0.3, (Math.random() - .5) * 0.8), 1, { speed: 2, color: [1.5, 1.2, .6], size: .08, life: .3 });
    },
  };
}

// ======================================================================
// 4. Modelagem
// ======================================================================
class Helix extends T.Curve {
  constructor(a, b, turns, len) { super(); Object.assign(this, { a, b, turns, len }); }
  getPoint(t, o = new T.Vector3()) { const an = t * this.turns * Math.PI * 2; return o.set(-this.len / 2 + t * this.len, Math.cos(an) * this.a, Math.sin(an) * this.b); }
}
export function stModelagem(ctx) {
  const { state, mat } = ctx; const P = PIECES[state.piece]; const grp = new T.Group();
  const phases = []; let upd = () => { };
  if (P.form === 'chain') {
    const d = LINK[state.size], k = d.L / 0.66;
    setFinish(mat, 0.25);
    // --- bobina no mandril
    const coilG = new T.Group(); coilG.position.set(0, 2.6 * k, -2.2 * k); grp.add(coilG);
    const vise = new T.Mesh(new RoundedBoxGeometry(1.4 * k, 2.6 * k, 1.6 * k, 2, 0.1 * k), new T.MeshPhysicalMaterial({ color: 0x1a2030, roughness: .42, metalness: .35, clearcoat: .5 }));
    vise.position.set(-4.2 * k, 1.3 * k, -2.2 * k); vise.castShadow = true; grp.add(vise);
    const a = (d.W / 2), b = (d.L / 2) * 0.62;
    const mand = new T.Mesh(new T.CylinderGeometry(1, 1, 8.5 * k, 32), steel(0.15, 0xc8ccd4)); mand.rotation.z = Math.PI / 2; mand.scale.set(a - d.r, 1, b - d.r); coilG.add(mand);
    const turns = 13, len = turns * d.r * 2.25;
    const hel = new Helix(a, b, turns, len);
    const coil = new T.Mesh(new T.TubeGeometry(hel, turns * 40, d.r, 8, false), mat); coil.castShadow = true; coilG.add(coil);
    const totalIdx = coil.geometry.index.count; coil.geometry.setDrawRange(0, 0);
    const feed = new T.Mesh(new T.CylinderGeometry(d.r, d.r, 6 * k, 8), mat); coilG.add(feed);
    // --- elos sobre o bloco de carvão
    const block = new T.Mesh(new RoundedBoxGeometry(9 * k, 0.8 * k, 3.2 * k, 2, 0.08 * k), matte(0x1b1b1d, 0.95)); block.position.set(0, 0.4 * k, 1.4 * k); block.receiveShadow = true; grp.add(block);
    const n = 12, pitch = d.L - 2.15 * d.r, y0 = 0.8 * k;
    const links = [];
    const hot = [];
    for (let i = 0; i < n; i++) {
      const open = i >= 6;
      const m = new T.Mesh(open ? linkGeo(d, 0.06) : linkGeo(d), mat); m.castShadow = true;
      const x = (i - (n - 1) / 2) * pitch;
      if (i % 2) { m.rotation.x = Math.PI / 2; m.position.set(x, y0 + d.r * 0.82, 1.4 * k); }
      else { m.position.set(x, y0 + d.W / 2 + d.r, 1.4 * k); }
      if (open) m.rotation.z = (i % 2 ? 1 : -1) * 0;
      m.visible = false; grp.add(m); links.push(m);
      if (open) hot.push({ m, i });
    }
    const glows = hot.map(h => { const s = glowSprite(0.7 * k); s.position.copy(h.m.position); s.position.y += h.i % 2 ? 0.05 : -d.W / 2 + 0.03; grp.add(s); return s; });
    let coilP = 0;
    phases.push({
      hint: 'Segure para enrolar o fio no mandril', kind: 'hold', need: 3,
      cam: { p: [2.5 * k, 6.5 * k, 7 * k], t: [0, 2.3 * k, -1.2 * k] },
      progress(p) { coilP = p; ctx.hud({ label: 'Mandril', value: Math.round(p * 120) + ' espiras', rows: [['Formato do elo', 'Oval Cartier'], ['Fio', fmt(d.r * 20, 1) + ' mm']], bar: [[p * 100, '#E9C46A']], foot: 'Cada volta do fio vira um elo depois de cortada.' }); },
      done() { ctx.toast('Espiral cortada em elos'); links.forEach(l => l.visible = true); },
    });
    let solder = 0;
    phases.push({
      hint: 'Clique nos elos abertos para soldar', kind: 'hotspots',
      cam: { p: [-0.6 * k, 7.2 * k, 8.2 * k], t: [-0.6 * k, 0.6 * k, 1.2 * k] },
      targets: hot.map((h, j) => ({
        pos: () => glows[j].position, label: 'Soldar elo',
        hit() {
          h.m.geometry = linkGeo(d); solder++;
          ctx.sparks.emit(glows[j].position, 70, { speed: 6 * k, color: [3, 1.5, .45], size: .16 * k, life: .6, spread: 1.2 });
          glows[j].material.opacity = 1;
          ctx.hud({ label: 'Soldagem', value: `${solder} de ${hot.length}`, rows: [['Solda', 'Ouro 18k, mesmo teor'], ['Ponto', '≈ 0,2 s de chama']], bar: [[solder / hot.length * 100, '#ff9a4a']], foot: 'A solda tem o mesmo teor da peça: a corrente é 18k inteira.' });
        },
      })),
      start() { ctx.hud({ label: 'Soldagem', value: `0 de ${hot.length}`, rows: [['Solda', 'Ouro 18k, mesmo teor']], bar: [[0, '#ff9a4a']], foot: 'A solda tem o mesmo teor da peça: a corrente é 18k inteira.' }); },
      done() { ctx.toast('Elos fechados, a corrente toma forma'); },
    });
    upd = (dt, t) => {
      const on = ctx.phaseIndex === 0 && ctx.holding;
      if (on) mand.rotation.x += dt * 9;
      coil.geometry.setDrawRange(0, Math.floor(totalIdx * coilP / 6) * 6);
      const u = Math.max(coilP, 0.001), e = hel.getPoint(u), tg = hel.getTangent(u);
      feed.position.copy(e).addScaledVector(tg, -3 * k); feed.quaternion.setFromUnitVectors(V(0, 1, 0), tg);
      feed.visible = coilP < 0.999;
      glows.forEach(g => { g.material.opacity = Math.max(0, g.material.opacity - dt * 1.2); });
    };
  } else if (P.form === 'ring') {
    setFinish(mat, 0.25);
    const { ri, w, t } = ringDims(state);
    const rc = ri + t / 2, CY = 3.0;
    // cone: ponta (z=+1.5) raio 0.88ri, base (z=-8.5) raio 1.7ri; no z=0 o raio é ~ri
    const cone = new T.Mesh(new T.CylinderGeometry(ri * 0.88, ri * 1.7, 10, 48), steel(0.1, 0xd4d8de));
    cone.rotation.x = Math.PI / 2; cone.position.set(0, CY, -3.5);
    grp.add(cone); cone.castShadow = true;
    const handle = new T.Mesh(new T.CylinderGeometry(ri * 1.6, ri * 1.4, 3.5, 24), matte(0x2a1a10, 0.55)); handle.rotation.x = Math.PI / 2; handle.position.set(0, CY, -10.2); grp.add(handle);
    const L = Math.PI * 2 * rc * 0.985;
    const sg = new T.BoxGeometry(L, t, w, 180, 1, 1);
    const base = sg.attributes.position.array.slice();
    const strip = new T.Mesh(sg, mat); strip.castShadow = true; grp.add(strip);
    const bendTo = bf => {
      const pa = sg.attributes.position.array; const k = Math.max(0.0005, bf) / rc;
      for (let i = 0; i < pa.length; i += 3) {
        const s = base[i], n = base[i + 1], z = base[i + 2];
        const rho = 1 / k, ph = s * k;
        pa[i] = (rho + n) * Math.sin(ph); pa[i + 1] = CY + rc - rho + (rho + n) * Math.cos(ph); pa[i + 2] = z;
      }
      sg.attributes.position.needsUpdate = true; sg.computeVertexNormals();
    };
    bendTo(0);
    const band = new T.Mesh(bandGeo(ri, w, t), mat); band.position.set(0, CY, 0); band.visible = false; band.castShadow = true; grp.add(band);
    const glow = glowSprite(0.9); glow.position.set(0, CY - rc - 0.02, 0.05); grp.add(glow);
    const mallet = new T.Group();
    const mh = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 1.8, 24), matte(0x5b3a22, 0.6)); mh.rotation.x = Math.PI / 2; mallet.add(mh);
    const ms = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 5, 12), matte(0x3a2614, 0.6)); ms.position.y = 2.6; mallet.add(ms);
    mallet.position.set(1.8, CY + 3.2, 0.3); mallet.rotation.z = -0.5; grp.add(mallet);
    let bend = 0;
    phases.push({
      hint: 'Arraste para curvar a fita no tribulê', kind: 'drag', dir: 'any', need: 620,
      cam: { p: [3.4, CY + 2.4, 6.4], t: [0, CY - 0.2, -0.6] },
      progress(p) { bend = p; bendTo(smooth(0, 1, p)); ctx.hud({ label: 'Tribulê', value: 'Aro ' + (state.piece === 'solitario' ? PIECES.solitario.sizes[state.size] : '18'), rows: [['Curvatura', Math.round(p * 360) + '°'], ['Diâmetro interno', fmt(ri * 20, 1) + ' mm']], bar: [[p * 100, '#E9C46A']], foot: 'O tribulê é o cone de aço que define a medida do aro.' }); },
    });
    phases.push({
      hint: 'Clique na junta para soldar', kind: 'hotspots',
      cam: { p: [4.4, CY + 2.6, 8.6], t: [-1.4, CY - 0.5, -0.8] },
      targets: [{ pos: () => glow.position, label: 'Soldar junta', hit() { glow.material.opacity = 1.3; ctx.sparks.emit(glow.position, 90, { speed: 5, color: [3, 1.5, .45], size: .13, life: .6, spread: 1.2 }); strip.visible = false; band.visible = true; } }],
      done() { ctx.toast('Aro fechado e soldado'); },
    });
    upd = (dt, t) => {
      glow.material.opacity = Math.max(0, glow.material.opacity - dt * 0.9);
      const hit = ctx.dragging && ctx.phaseIndex === 0;
      mallet.rotation.z = -0.5 + (hit ? Math.max(0, Math.sin(t * 16)) * 0.45 : 0);
    };
  } else {
    // pingente: serrar a chapa e soldar o símbolo
    setFinish(mat, 0.3);
    const pd = buildPendant(state, mat);
    const { H, k, rim, lines, lam, bail, head } = pd.userData;
    pd.rotation.x = -Math.PI / 2; pd.position.y = 0.6; grp.add(pd);
    [rim, lines, lam].forEach(o => o.scale.setScalar(0.0001));
    if (head) head.visible = false;
    bail.visible = false;
    const pin = new T.Mesh(new RoundedBoxGeometry(H * 2.6, 0.5, H * 2.6, 2, 0.06), matte(0x2e2016, 0.75)); pin.position.y = 0.25; pin.receiveShadow = true; grp.add(pin);
    // sobra de chapa (com furo)
    const S = H * 0.78;
    const sq = new T.Shape([new T.Vector2(-S, -S), new T.Vector2(S, -S), new T.Vector2(S, S), new T.Vector2(-S, S)]);
    sq.holes.push(new T.Path([k.T, k.L, k.B, k.R]));
    const scrap = new T.Mesh(new T.ExtrudeGeometry(sq, { depth: 0.07, bevelEnabled: false }), makeGold(state.gold)); setFinish(scrap.material, 0.3);
    scrap.rotation.x = -Math.PI / 2; scrap.position.y = 0.53; scrap.castShadow = true; grp.add(scrap);
    // linha de corte
    const per = new T.CurvePath(); [[k.T, k.R], [k.R, k.B], [k.B, k.L], [k.L, k.T]].forEach(([a, b]) => per.add(new T.LineCurve3(V(a.x, a.y, 0), V(b.x, b.y, 0))));
    const cut = new T.Mesh(new T.TubeGeometry(per, 200, 0.018, 4, false), new T.MeshBasicMaterial({ color: new T.Color(2.2, 0.9, 0.25) }));
    cut.rotation.x = -Math.PI / 2; cut.position.y = 0.62; grp.add(cut);
    const cutN = cut.geometry.index.count; cut.geometry.setDrawRange(0, 0);
    // serra
    const saw = new T.Group();
    const fr = steel(0.3, 0x8a8e96);
    const sb = new T.Mesh(new T.BoxGeometry(0.03, 3.2, 0.08), steel(0.2, 0xd0d4da)); saw.add(sb);
    const top = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 3, 10), fr); top.rotation.x = Math.PI / 2; top.position.set(0, 1.6, -1.5); saw.add(top);
    const back = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 3.2, 10), fr); back.position.set(0, 0, -3); saw.add(back);
    const bot = top.clone(); bot.position.y = -1.6; saw.add(bot);
    const hnd = new T.Mesh(new T.CylinderGeometry(0.2, 0.17, 1.6, 14), matte(0x3a2614, 0.6)); hnd.position.set(0, -2.4, -3); saw.add(hnd);
    saw.scale.setScalar(H / 2.4); grp.add(saw);
    let sawP = 0;
    phases.push({
      hint: 'Segure para serrar o contorno', kind: 'hold', need: 3.8,
      cam: { p: [0.3 * H, 3.6 * H, 2.8 * H], t: [0, 0.4, 0.1 * H] },
      progress(p) { sawP = p; cut.geometry.setDrawRange(0, Math.floor(cutN * p / 6) * 6); ctx.hud({ label: 'Serra de joalheiro', value: Math.round(p * 100) + '%', rows: [['Contorno', 'Losango Império'], ['Lâmina', 'nº 2/0']], bar: [[p * 100, '#E9C46A']], foot: 'A lâmina fina corta a chapa seguindo o risco do desenho.' }); },
      done() { gsap.to(scrap.position, { x: H * 3.4, duration: 1.1, ease: 'power3.in' }); gsap.to(cut.material.color, { r: 0.2, g: 0.15, b: 0.1, duration: 0.6 }); gsap.to(saw.position, { y: 3, duration: 0.6 }); ctx.toast('Losango recortado'); },
      after: 1.1,
    });
    const parts = [[rim, 'Soldar aro'], [lines, 'Soldar fios'], [lam, 'Soldar Λ']];
    const glow = glowSprite(H * 0.6); grp.add(glow);
    phases.push({
      hint: 'Clique para soldar cada parte do símbolo', kind: 'hotspots',
      cam: { p: [0, 3.4 * H, 1.6 * H], t: [0, 0.4, 0] },
      start() { cut.visible = false; },
      targets: parts.map(([o, label], j) => {
        const pos = j === 0 ? V(k.R.x * 0.98, 0.72, -k.R.y) : j === 1 ? V(k.X.x, 0.72, -k.X.y + 0.25 * H) : V(0, 0.72, -k.P(100, 70).y);
        return {
          pos: () => pos, label, hit() {
            gsap.to(o.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'back.out(2)' });
            glow.position.copy(pos); glow.material.opacity = 1.4;
            ctx.sparks.emit(pos, 70, { speed: 4 * H / 2.4, color: [3, 1.5, .45], size: .1 * H / 2.4, life: .5, spread: 1.2 });
          },
        };
      }),
      done() { bail.visible = true; ctx.toast('Símbolo soldado sobre a chapa'); },
    });
    upd = (dt, t) => {
      const p = per.getPointAt(Math.min(0.999, sawP));
      const holding = ctx.holding && ctx.phaseIndex === 0;
      if (ctx.phaseIndex === 0) saw.position.set(p.x, 0.62 + 1.2 * H / 2.4 + (holding ? Math.sin(t * 30) * 0.18 : 0), -p.y);
      if (holding && Math.random() < 0.6) ctx.sparks.emit(V(p.x, 0.65, -p.y), 2, { speed: 1.5, color: [1.3, 1, .45], size: .05, life: .5, grav: .6 });
      glow.material.opacity = Math.max(0, glow.material.opacity - dt * 1.4);
    };
  }
  return { group: grp, phases, update: (dt, t) => upd(dt, t), exit() { } };
}

// ======================================================================
// 5. Cravação
// ======================================================================
export function stCravacao(ctx) {
  const { state, mat, work } = ctx; const grp = new T.Group();
  setFinish(mat, 0.45);
  grp.add(work.root); work.root.position.set(0, 0, 0); work.root.rotation.set(0, 0, 0);
  const isRing = work.form === 'ring';
  const head = isRing ? work.piece.userData.head : work.piece.userData.head;
  head.visible = true;
  const gem = head.userData.gem;
  // posição de assento guardada uma vez (a estação pode ser recriada sobre a mesma peça)
  const seat = (gem.userData.seat ||= gem.position.clone()).clone();
  const lift = isRing ? 1.15 : 1.4;
  const tips = head.userData.tips;
  const setTip = (i, f) => { if (isRing) setProngs(head, f, i); else tips[i].rotation.x = lerp(0.6, -0.55, f); };
  for (let i = 0; i < 4; i++) setTip(i, 0);
  // pinça
  const tw = new T.Group();
  const arm = (s) => { const g = new T.BoxGeometry(0.05, 3, 0.16); const m = new T.Mesh(g, steel(0.2, 0xb0b4bc)); m.position.set(s * 0.12, 1.5, 0); m.rotation.z = s * -0.06; return m; };
  tw.add(arm(1), arm(-1)); grp.add(tw);
  if (!isRing) { work.root.rotation.y = 0; }
  const wpos = () => { const p = new T.Vector3(); gem.getWorldPosition(p); return p; };
  let drop = 0;
  const setGem = p => { gem.position.copy(seat); if (isRing) gem.position.y += (1 - p) * lift; else gem.position.z += (1 - p) * lift; gem.rotation.y = (1 - p) * 2.5; };
  setGem(0);
  const c = work.center, foc = isRing ? V(0, c.y + work.ri + 0.4, 0) : c.clone();
  const tipPos = i => () => { const p = new T.Vector3(); tips[i].children[0].getWorldPosition(p); return p; };
  const done = [0, 0, 0, 0];
  const hud = () => ctx.hud({ label: 'Engaste de 4 garras', value: GEMS_NAME(state.stone), rows: [['Garras fechadas', done.filter(Boolean).length + ' de 4'], ['Lapidação', 'Brilhante, 57 facetas']], bar: [[done.filter(Boolean).length / 4 * 100, '#E9C46A']], foot: 'As garras abraçam a coroa da pedra sem tampar o brilho.' });
  const phases = [
    {
      hint: 'Arraste para baixo para assentar a pedra', kind: 'drag', dir: 'down', need: 300,
      cam: isRing ? { p: [1.3, foc.y + 2.1, 5.6], t: [0, foc.y + 0.75, 0] } : { p: [0.4, c.y + 0.6, 4.2 + work.H], t: [0, c.y - 0.1, 0] },
      start: hud,
      progress(p) { drop = p; setGem(smooth(0, 1, p)); },
      done() { const p = wpos(); ctx.sparks.emit(p, 30, { speed: 2, color: [1.6, 1.6, 2], size: .06, life: .5, grav: .2 }); ctx.toast('Pedra assentada'); },
    },
    {
      hint: 'Clique nas 4 garras para fechar', kind: 'hotspots',
      cam: isRing ? { p: [0.8, foc.y + 1.6, 3.4], t: [0, foc.y + 0.2, 0] } : { p: [0.3, c.y + 0.4, 3.0 + work.H * 0.6], t: [0, c.y - 0.15, 0] },
      targets: [0, 1, 2, 3].map(i => ({
        pos: tipPos(i), label: 'Fechar garra', hit() {
          gsap.to({ f: 0 }, { f: 1, duration: 0.45, ease: 'power2.out', onUpdate() { setTip(i, this.targets()[0].f); } });
          done[i] = 1; hud(); ctx.sparks.emit(tipPos(i)(), 12, { speed: 1.5, color: [1.6, 1.4, 1], size: .04, life: .35, grav: .3 });
        },
      })),
      done() { gem.material.uniforms.uBoost.value = 1; gsap.fromTo(gem.material.uniforms.uBoost, { value: 2.6 }, { value: 1, duration: 1.4 }); ctx.toast('Pedra cravada'); },
      after: 1.2,
    },
  ];
  return {
    group: grp, phases,
    update(dt, t) {
      const p = wpos();
      tw.visible = isRing && ctx.phaseIndex === 0 && drop < 0.98;
      tw.position.copy(p); tw.position.y += isRing ? 0.25 : 0; if (!isRing) tw.position.z += 0.2;
      tw.rotation.set(isRing ? 0 : Math.PI / 2, 0, isRing ? 0.25 : 0);
      if (ctx.phaseIndex === 0) gem.rotation.y += dt * 0.6 * (1 - drop);
    },
    exit() { },
  };
}
function GEMS_NAME(k) { return ({ diamante: 'Diamante', esmeralda: 'Esmeralda', rubi: 'Rubi', safira: 'Safira' })[k] || 'Pedra'; }

// ======================================================================
// 6. Acabamento e polimento (+ ródio, + gravação)
// ======================================================================
export function stAcabamento(ctx) {
  const { state, mat, work } = ctx; const grp = new T.Group();
  grp.add(work.root); work.root.position.set(0, 0, 0); work.root.rotation.set(0, 0, 0);
  if (work.piece.userData.head) work.piece.userData.head.visible = true;
  let fin = 0.3; setFinish(mat, fin);
  const isW = state.gold === 'branco';
  const c = work.center, R = work.radius;
  // lixa
  const stick = new T.Group();
  const sw = new T.Mesh(new T.BoxGeometry(0.34, 0.1, 3.4), matte(0x7a5434, 0.7)); stick.add(sw);
  const sp = new T.Mesh(new T.BoxGeometry(0.35, 0.03, 2.4), matte(0x5c5850, 1)); sp.position.y = -0.065; sp.position.z = -0.4; stick.add(sp);
  stick.scale.setScalar(Math.max(0.5, R / 3)); stick.visible = false; grp.add(stick);
  // politriz
  const pol = new T.Group();
  const buffC = document.createElement('canvas'); buffC.width = buffC.height = 256; const bg = buffC.getContext('2d');
  bg.fillStyle = '#e8dfcf'; bg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) { bg.strokeStyle = `rgba(${150 + Math.random() * 60},${120 + Math.random() * 50},${90 + Math.random() * 40},.35)`; bg.beginPath(); bg.arc(128, 128, 20 + Math.random() * 108, Math.random() * 6, Math.random() * 6); bg.stroke(); }
  const buffT = new T.CanvasTexture(buffC); buffT.colorSpace = T.SRGBColorSpace;
  const bufR = work.form === 'chain' ? 1.6 : 1.1;
  const buff = new T.Mesh(new T.CylinderGeometry(bufR, bufR, bufR * 0.4, 48, 3), new T.MeshStandardMaterial({ map: buffT, roughness: 1, color: 0xd8ccb8 }));
  buff.rotation.x = Math.PI / 2; pol.add(buff);
  const shaft = new T.Mesh(new T.CylinderGeometry(bufR * 0.08, bufR * 0.08, bufR * 3, 16), steel(0.2)); shaft.rotation.x = Math.PI / 2; shaft.position.z = -bufR * 1.4; pol.add(shaft);
  const motor = new T.Mesh(new RoundedBoxGeometry(bufR * 1.4, bufR * 1.4, bufR * 1.6, 3, bufR * 0.2), new T.MeshPhysicalMaterial({ color: 0x1a2030, roughness: 0.4, metalness: 0.4, clearcoat: 0.5 })); motor.position.z = -bufR * 2.9; pol.add(motor);
  const PP = work.polishPt, PD = work.polishDir;
  const polBase = PP.clone().addScaledVector(PD, bufR + 0.03);
  pol.position.copy(polBase); pol.visible = false; grp.add(pol);
  const ps = work.form === 'chain' ? 1 : 0.8;
  // laser
  const laser = new T.Group();
  const lh = new T.Mesh(new RoundedBoxGeometry(1.4, 2.2, 1.4, 2, 0.15), new T.MeshPhysicalMaterial({ color: 0x14171f, roughness: .35, metalness: .4, clearcoat: .6 })); lh.position.y = 1.1; laser.add(lh);
  const beam = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 6), new T.MeshBasicMaterial({ color: new T.Color(4, 1.2, 0.6), transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  laser.visible = false; grp.add(laser); grp.add(beam); beam.visible = false;
  const dot = glowSprite(0.35, [4, 1.6, .6]); grp.add(dot);
  // plano para a lixa
  const plane = new T.Plane();
  const hitP = new T.Vector3();
  let sandP = 0;
  const hudF = (lbl, v) => ctx.hud({ label: lbl, value: v, rows: [['Rugosidade', fmt(mat.roughness, 2)], ['Etapa', ['Lixa 400', 'Lixa 1200', 'Politriz'][fin < 0.4 ? 0 : fin < 0.55 ? 1 : 2]]], bar: [[fin * 100, '#F3D98B']], foot: 'Quanto menor a rugosidade, mais o ouro reflete como espelho.' });
  const phases = [
    {
      hint: 'Arraste sobre a peça para lixar', kind: 'drag', dir: 'any', need: 1500,
      cam: { p: [0.4 * R, c.y + R * 1.3, R * 2.6], t: [c.x, c.y, c.z] },
      start() { stick.visible = true; hudF('Lixamento', '0%'); },
      progress(p) { sandP = p; fin = lerp(0.3, 0.55, p); setFinish(mat, fin); hudF('Lixamento', Math.round(p * 100) + '%'); },
      done() { stick.visible = false; ctx.toast('Marcas removidas'); },
    },
    {
      hint: 'Segure para polir na politriz', kind: 'hold', need: 3.6,
      cam: work.form === 'chain' ? { p: [PP.x + 2, PP.y + 13, PP.z + 15], t: [PP.x + 0.6, PP.y + bufR * 0.8, PP.z] } : { p: [PP.x - 2.2, PP.y + 2.6, PP.z + 10.5], t: [PP.x + bufR * 0.2, PP.y, PP.z] },
      start() { pol.visible = true; pol.scale.setScalar(0.001); gsap.to(pol.scale, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'power3.out' }); hudF('Polimento', '0%'); },
      progress(p) { fin = lerp(0.55, 1, p); setFinish(mat, fin); if (isW) mat.color.lerp(new T.Color('#E6DCC2'), 0.6); hudF('Polimento', Math.round(p * 100) + '%'); },
      done() { ctx.toast('Brilho espelhado'); gsap.to(pol.position, { x: polBase.x + PD.x * 6, y: polBase.y + PD.y * 6 + 2, duration: 0.8, ease: 'power3.in', onComplete: () => pol.visible = false }); },
    },
  ];
  if (isW) phases.push({
    hint: 'Banho de ródio', kind: 'auto', need: 2.2,
    cam: { p: [0.2 * R, c.y + R * 1.0, R * 3.3], t: [c.x, c.y, c.z] },
    start() { ctx.hud({ label: 'Banho de ródio', value: 'Ródio', rows: [['Camada', '≈ 0,5 µm'], ['Efeito', 'Branco frio e brilhante']], bar: [[100, '#e9e8e4']], foot: 'O ouro branco recebe um banho de ródio para o tom branco intenso.' }); },
    progress(p) { setFinish(mat, 1); mat.color.copy(new T.Color('#E6DCC2')).lerp(new T.Color(GOLD.branco.color), p); },
  });
  const eng = work.eng;
  if (state.engraving) {
    const E = work.engW(0.5);
    phases.push({
      hint: 'Segure para gravar a laser', kind: 'hold', need: 3.2,
      cam: work.engCam(),
      start() { eng.draw(0); work.engMesh.visible = true; work.pose(true); laser.visible = true; laser.position.set(E.x, E.y + 2.4, E.z + (work.form === 'pendant' ? 1.2 : 0.3)); laser.scale.setScalar(work.form === 'chain' ? 1 : 0.45); },
      progress(p) {
        eng.draw(p);
        ctx.hud({ label: 'Gravação a laser', value: '“' + state.engraving + '”', rows: [['Onde', PIECES[state.piece].engraveWhere], ['Profundidade', '0,05 mm']], bar: [[p * 100, '#ff9a4a']], foot: 'O feixe vaporiza uma camada finíssima de ouro, letra por letra.' });
      },
      done() { laser.visible = false; beam.visible = false; ctx.toast('Gravação concluída'); },
    });
  }
  let spinW = 0;
  const tmp = new T.Vector3();
  return {
    group: grp, phases,
    update(dt, t) {
      const ph = ctx.phaseIndex, holding = ctx.holding;
      // gira a peça devagar durante o lixamento
      if (ph === 0) work.root.rotation.y = Math.sin(t * 0.4) * 0.5;
      else work.root.rotation.y = lerp(work.root.rotation.y, 0, 1 - Math.exp(-dt * 4));
      if (ph === 0 && stick.visible) {
        plane.setFromNormalAndCoplanarPoint(core.camera.getWorldDirection(tmp).negate(), c);
        if (ctx.ray.ray.intersectPlane(plane, hitP)) {
          stick.position.lerp(hitP.clone().add(V(0, 0.15, 0.3)), 1 - Math.exp(-dt * 18));
          stick.rotation.set(-0.5, 0.4 + Math.sin(t * 20) * (ctx.dragging ? 0.15 : 0), 0.2);
          if (ctx.dragging && Math.random() < 0.8) ctx.sparks.emit(hitP, 2, { speed: 1.6, color: [1.3, 1.0, .45], size: .05 * Math.max(1, R / 2), life: .6, grav: .5 });
        }
      }
      // politriz
      const polOn = ph === 1 && holding;
      spinW = lerp(spinW, polOn ? 40 : 3, 1 - Math.exp(-dt * 4));
      buff.rotation.y += spinW * dt;
      if (ph === 1 && pol.visible && fab_pol_ready(pol)) {
        const press = polOn ? 1 : 0;
        pol.userData.press = lerp(pol.userData.press || 0, press, 1 - Math.exp(-dt * 10));
        pol.position.copy(polBase).addScaledVector(PD, -0.05 * pol.userData.press + (Math.sin(t * 60) * 0.004 * press));
        if (polOn && Math.random() < 0.9) ctx.sparks.emit(PP, 3, { speed: 3.5 * ps, dir: PD.y ? [-1, 0.35, 0.3] : [0.2, -1, 0.4], spread: .5, color: [2.2, 1.9, 1.1], size: .045 * ps * 1.4, life: .35, grav: .4 });
      }
      // laser
      const lp = ctx.phase && ctx.phase.hint.startsWith('Segure para gravar');
      if (lp && laser.visible) {
        const on = holding;
        dot.position.copy(work.engW(eng.prog)); dot.material.opacity = on ? 0.9 + Math.random() * 0.3 : 0;
        const from = laser.position.clone(); from.y -= 0.0;
        beam.visible = on; const len = from.distanceTo(dot.position);
        beam.position.copy(from).add(dot.position).multiplyScalar(0.5); beam.scale.set(1, len, 1);
        beam.quaternion.setFromUnitVectors(V(0, 1, 0), dot.position.clone().sub(from).normalize());
        if (on && Math.random() < 0.6) ctx.sparks.emit(dot.position, 1, { speed: 1, color: [2.5, 1.2, .5], size: .03, life: .25, grav: .2 });
      } else dot.material.opacity = 0;
    },
    exit() { },
  };
}

const fab_pol_ready = p => p.scale.x > 0.99;

// ======================================================================
// 7. Refinamento final (lupa + contraste 750)
// ======================================================================
export function stFinal(ctx) {
  const { state, mat, work } = ctx; const grp = new T.Group();
  grp.add(work.root); work.root.position.set(0, 0, 0); work.root.rotation.set(0, 0, 0);
  setFinish(mat, 1); if (state.gold === 'branco') mat.color.set(GOLD.branco.color);
  const c = work.center, R = work.radius, H = work.hallW();
  work.pose(false, 0.01);
  const punch = new T.Group();
  const pr = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 2.2, 16), steel(0.25, 0xa8acb4)); pr.position.y = 1.15; punch.add(pr);
  const ptip = new T.Mesh(new T.CylinderGeometry(0.16, 0.06, 0.3, 16), steel(0.2, 0xc8ccd4)); ptip.position.y = -0.05; punch.add(ptip);
  punch.visible = false; grp.add(punch);
  const glow = glowSprite(0.6, [2, 1.8, 1.4]); grp.add(glow);
  let insp = 0;
  const hm = work.hm;
  const isR = work.form === 'ring', isPd = work.form === 'pendant';
  const hallCam = work.hallCam();
  const phases = [
    {
      hint: 'Passe a lupa sobre a peça', kind: 'hover', need: 2200,
      cam: { p: [0.3 * R, c.y + R * 1.3, R * 4.0], t: [c.x, c.y + R * 0.1, c.z] },
      start() { ctx.loupe(true); ctx.hud({ label: 'Controle de qualidade', value: '0%', rows: [['Lupa', '10x'], ['Checagem', 'Solda, polimento, cravação']], bar: [[0, '#E9C46A']], foot: 'Nenhum risco, poro ou garra solta passa daqui.' }); },
      progress(p) { insp = p; const items = ['Soldas', 'Polimento', state.stone ? 'Cravação' : 'Simetria', 'Acabamento interno']; ctx.hud({ label: 'Controle de qualidade', value: Math.round(p * 100) + '%', rows: items.map((s, i) => [s, p > (i + 1) / (items.length + 0.2) ? 'Aprovado' : '...']), bar: [[p * 100, '#E9C46A']], foot: 'Nenhum risco, poro ou garra solta passa daqui.' }); },
      done() { ctx.loupe(false); ctx.toast('Peça aprovada'); },
    },
    {
      hint: 'Clique para marcar o contraste 750', kind: 'hotspots',
      cam: hallCam,
      start() {
        punch.visible = true; work.pose(true);
        const up = work.hallUp(); punch.scale.setScalar(work.form === 'chain' ? 1 : 0.6);
        punch.position.copy(H).addScaledVector(up, 1.6); punch.quaternion.setFromUnitVectors(V(0, 1, 0), up);
        punch.userData.up = up;
      },
      targets: [{
        pos: () => H, label: 'Marcar 750', hit() {
          const up = punch.userData.up;
          gsap.timeline()
            .to(punch.position, { x: H.x + up.x * 0.15, y: H.y + up.y * 0.15, z: H.z + up.z * 0.15, duration: 0.12, ease: 'power4.in' })
            .add(() => { hm.mat.opacity = 1; glow.position.copy(H); glow.material.opacity = 1.3; ctx.sparks.emit(H, 26, { speed: 2, color: [2, 1.8, 1.4], size: .05, life: .4 }); ctx.shake(); })
            .to(punch.position, { x: H.x + up.x * 6, y: H.y + up.y * 6, z: H.z + up.z * 6, duration: 0.7, ease: 'power3.in' })
            .set(punch, { visible: false });
          ctx.hud({ label: 'Contraste', value: '750', rows: [['Teor', '75% de ouro puro'], ['Equivale a', 'Ouro 18 quilates']], bar: [[100, '#E9C46A']], foot: 'A marca 750 garante o teor de ouro gravado na própria peça.' });
        },
      }],
      done() { ctx.toast('Marcada: 750, ouro 18k'); },
      after: 1.3,
    },
  ];
  return {
    group: grp, phases,
    update(dt) { glow.material.opacity = Math.max(0, glow.material.opacity - dt); },
    exit() { ctx.loupe(false); },
  };
}
