import * as THREE from 'three';
import { SPLASHES, CREAMS, PERFUMES, PRICE_DATE, byId, brl } from './data.js';
import { paintSplash, paintCream, paintFatalSticker, paintBombPrint, paintLid } from './labels.js';
import { makeMaterials, makeLabelMaterial, makeColorTexture, makeMRTexture, buildSplash, buildTube, buildFlacon, buildSphereBottle, buildBox } from './bottle.js';

const gsap = window.gsap;
const Q = new URLSearchParams(location.search);
const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// ---------- tone mapping neutro (Khronos PBR Neutral): preserva o pink dos rótulos ----------
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
    const float SC = 0.8 - 0.04; const float DS = 0.15;
    color *= toneMappingExposure;
    float x = min( color.r, min( color.g, color.b ) );
    float off = x < 0.08 ? x - 6.25 * x * x : 0.04; color -= off;
    float peak = max( color.r, max( color.g, color.b ) );
    if ( peak < SC ) return color;
    float d = 1. - SC; float np = 1. - d * d / ( peak + d - SC );
    color *= np / peak; float g = 1. - 1. / ( DS * ( peak - np ) + 1. );
    return mix( color, vec3( np ), g );
  }`);

// ---------- renderer ----------
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
const DPR = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.CustomToneMapping;
renderer.toneMappingExposure = 1.12;
const ANISO = renderer.capabilities.getMaxAnisotropy();

// ---------- ambiente de estúdio (softboxes) para reflexos de produto ----------
function studioEnv() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: '#3a0d24', side: THREE.BackSide })));
  const box = (w, h, x, y, z, col, k, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); return m; };
  box(14, 5, 0, 12, 2, '#ffffff', 2.6);           // teto
  box(2.2, 14, -9, 1, 5, '#ffffff', 5.2);         // strip esquerda (frente)
  box(2.2, 14, 9.5, 1, 3, '#ffd6ea', 3.6);        // strip direita
  box(4, 14, 7, 0, -9, '#ff4fa8', 2.4);           // contra-luz rosa
  box(4, 14, -7, 0, -9, '#ff8cc6', 1.8);
  box(16, 6, 0, -6, 8, '#ff9ccb', .55);           // rebatedor frontal baixo
  box(30, 30, 0, -14, 0, '#5a1032', 1);           // chão
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.035); pm.dispose();
  return rt.texture;
}
const ENV = studioEnv();

// ---------- fundo (gradiente + wepink lavado + grão) ----------
function logoCanvas() {
  const c = document.createElement('canvas'); c.width = 2300; c.height = 620; const x = c.getContext('2d');
  x.scale(20, 20); x.fillStyle = '#fff';
  const d = [...document.querySelectorAll('#wplogo path')].map(p => p.getAttribute('d')).join(' ');
  x.fill(new Path2D(d)); return c;
}
function makeBackdrop() {
  const lt = new THREE.CanvasTexture(logoCanvas()); lt.colorSpace = THREE.NoColorSpace;
  const u = {
    cTop: { value: new THREE.Color('#ff3aa6') }, cMid: { value: new THREE.Color('#f00080') }, cBot: { value: new THREE.Color('#b0005c') },
    uLogo: { value: lt }, uLogoA: { value: .085 }, uLogoY: { value: .2 }, uGlow: { value: new THREE.Vector2(.68, .5) }, uGlowK: { value: .55 }, uTime: { value: 0 }, uAsp: { value: innerWidth / innerHeight }
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .99999, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 cTop, cMid, cBot; uniform sampler2D uLogo; uniform float uLogoA, uLogoY, uGlowK, uTime, uAsp; uniform vec2 uGlow;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        float y = vUv.y;
        vec3 c = y > .5 ? mix(cMid, cTop, (y - .5) * 2.) : mix(cBot, cMid, y * 2.);
        vec2 d = (vUv - uGlow) * vec2(uAsp, 1.);
        c += vec3(1., .78, .9) * uGlowK * .32 * exp(-dot(d, d) * 2.6);
        vec2 lu = vec2((vUv.x - .5) * 1.04 + .5, (vUv.y - uLogoY) * 3.86 / uAsp + .5);
        if (lu.x > 0. && lu.x < 1. && lu.y > 0. && lu.y < 1.) c = mix(c, vec3(1.), texture2D(uLogo, vec2(lu.x, lu.y)).a * uLogoA);
        c += (h(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 255. * 2.;
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}

// ---------- cenas ----------
const camB = new THREE.PerspectiveCamera(26, innerWidth / innerHeight, .1, 100);
camB.position.set(0, 1.76, 10); camB.lookAt(0, 1.76, 0);
const sceneB = new THREE.Scene(); sceneB.environment = ENV;
const backB = makeBackdrop(); sceneB.add(backB);
const camK = new THREE.PerspectiveCamera(26, innerWidth / innerHeight, .1, 120);
const sceneK = new THREE.Scene(); sceneK.environment = ENV;
const backK = makeBackdrop(); sceneK.add(backK);
backK.material.uniforms.uLogoA.value = .07; backK.material.uniforms.uLogoY.value = .86; backK.material.uniforms.uGlow.value.set(.5, .45);

const key = new THREE.DirectionalLight('#fff4f8', 1.1); key.position.set(-4, 6, 6); sceneB.add(key);
const rim = new THREE.DirectionalLight('#ff9fd0', 1.6); rim.position.set(5, 3, -5); sceneB.add(rim);
sceneB.add(new THREE.HemisphereLight('#fff0f6', '#ff6fb8', .45));
const keyK = new THREE.DirectionalLight('#fff4f8', 1.3); keyK.position.set(-3, 10, 6); sceneK.add(keyK);
sceneK.add(new THREE.HemisphereLight('#ffe6f2', '#7a0040', .35));

const MATS = makeMaterials();
const labelMat = makeLabelMaterial();
const bottle = buildSplash(MATS, labelMat);
const rig = new THREE.Group(); rig.add(bottle); sceneB.add(rig);
bottle.position.y = 0;

// sombra de contato
function blobTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(60,0,30,.55)'); g.addColorStop(.5, 'rgba(60,0,30,.22)'); g.addColorStop(1, 'rgba(60,0,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); return t; }
const BLOB = blobTex();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: BLOB, transparent: true, depthWrite: false, toneMapped: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; rig.add(shadow);

// ---------- texturas dos rótulos ----------
const TEX = {};
async function fontsReady() {
  const list = ['800 40px Montserrat', '700 40px Montserrat', '600 40px Montserrat', '500 40px Montserrat', '400 40px Montserrat', 'italic 600 40px Montserrat', 'italic 700 40px Montserrat', 'italic 500 40px Montserrat',
    '400 40px "Playfair Display"', '700 40px "Playfair Display"', '400 40px Cinzel', '300 40px "Josefin Sans"', '400 40px "Josefin Sans"', '400 40px "Great Vibes"', '700 40px Adventor'];
  await Promise.all(list.map(f => document.fonts.load(f)));
}
const frame = () => new Promise(r => requestAnimationFrame(r));
async function paintAll() {
  for (const s of SPLASHES) {
    const t0 = performance.now();
    const { color, mr } = paintSplash(s.id, 2560); TM['p-' + s.id] = Math.round(performance.now() - t0);
    TEX[s.id] = { color: makeColorTexture(color, ANISO), mr: makeMRTexture(mr, ANISO) };
    renderer.initTexture(TEX[s.id].color); renderer.initTexture(TEX[s.id].mr);
    await frame();
  }
  for (const c of CREAMS) { const { color, mr } = paintCream(c); TEX[c.id] = { color: makeColorTexture(color, ANISO), mr: makeMRTexture(mr, ANISO) }; renderer.initTexture(TEX[c.id].color); await frame(); }
  for (const k of ['fatal-pink', 'fatal-black']) { const { color, mr } = paintFatalSticker(k); TEX['st-' + k] = { color: makeColorTexture(color, ANISO), mr: makeMRTexture(mr, ANISO) }; }
  const bp = new THREE.CanvasTexture(paintBombPrint()); bp.colorSpace = THREE.SRGBColorSpace; bp.anisotropy = ANISO; TEX.bombPrint = bp;
  const lid = paintLid(); TEX.lid = { color: makeColorTexture(lid.color, ANISO), mr: makeMRTexture(lid.mr, ANISO) }; TEX.lid.color.wrapS = TEX.lid.mr.wrapS = THREE.ClampToEdgeWrapping;
}

// ---------- estado ----------
const S = {
  cur: 'fatal-pink', mix: 1, section: 'hero', vh: innerHeight, scroll: 0,
  drag: { on: false, x: 0, v: 0, rot: 0 }, spin: 0, spinV: 0, ang: 0, free: 0,
  spray: { on: false, t: 0, press: 0, revealed: 0, plan: [] },
  kit: [], lidOpen: true, ready: false
};
const moodCol = { a: new THREE.Color(), b: new THREE.Color(), c: new THREE.Color() };

function setLabel(id, instant = false) {
  const t = TEX[id]; if (!t) return;
  const u = labelMat.userData.u;
  if (instant || !labelMat.map) {
    labelMat.map = t.color; labelMat.roughnessMap = labelMat.metalnessMap = t.mr; u.map2.value = t.color; u.mr2.value = t.mr; u.uMix.value = 1; labelMat.needsUpdate = true; S.cur = id; return;
  }
  if (id === S.cur && u.uMix.value >= 1) return;
  u.map2.value = labelMat.map; u.mr2.value = labelMat.roughnessMap;
  labelMat.map = t.color; labelMat.roughnessMap = labelMat.metalnessMap = t.mr;
  u.uEdge.value.set(byId(id).mist);
  gsap.killTweensOf(u.uMix); u.uMix.value = 0;
  gsap.to(u.uMix, { value: 1, duration: 1.05, ease: 'power2.inOut' });
  S.spinV += 5.5;
  S.cur = id;
}

// ---------- UI: chips ----------
const swatch = s => `linear-gradient(135deg, ${s.mood[0]}, ${s.mood[1]})`;
function chipsInto(el, onPick) {
  el.innerHTML = SPLASHES.map(s => `<button class="chip" data-id="${s.id}" type="button"><i style="background:${swatch(s)}"></i>${s.short || s.name}</button>`).join('');
  el.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) onPick(b.dataset.id); });
}
function markChips(el, id) { el.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.id === id)); }
const heroChips = $('#hero-chips'), testeChips = $('#teste-chips');
chipsInto(heroChips, id => { setLabel(id); markChips(heroChips, id); heroPrice(id); });
chipsInto(testeChips, id => pickTeste(id));
function heroPrice(id) { const s = byId(id); $('#hero-price').innerHTML = `<span>${s.full || s.name}</span><b>${brl(s.price)}</b><s>de ${brl(s.list)}</s>`; }

// ---------- rótulos (seção sticky) ----------
const rotList = $('#rot-list'), rotCard = $('#rot-card');
rotList.innerHTML = SPLASHES.map((s, i) => `<li data-i="${i}"><em>${String(i + 1).padStart(2, '0')}</em>${s.full || s.name}</li>`).join('');
let rotIdx = -1;
function tagRow(label, arr) { return `<span class="l">${label}</span>` + arr.map(t => `<span>${t}</span>`).join(''); }
function rotShow(i) {
  if (i === rotIdx) return; rotIdx = i; const s = SPLASHES[i];
  rotList.querySelectorAll('li').forEach((li, k) => li.classList.toggle('on', k === i));
  rotCard.innerHTML = `<p class="rc-n">${String(i + 1).padStart(2, '0')} / 10</p><h3>${s.full || s.name}</h3><q>${s.tagline}</q>
    <div class="tags">${tagRow('família olfativa', s.familia)}</div><div class="tags">${tagRow('sensação', s.sensacao)}</div>
    <div class="rc-price"><b>${brl(s.price)}</b><s>de ${brl(s.list)}</s></div>
    <div class="rc-actions"><button class="btn btn-white" data-act="teste" data-id="${s.id}">testar o aroma</button><button class="btn btn-ghost" data-act="kit" data-id="${s.id}">pôr no kit</button></div>`;
  gsap.fromTo(rotCard.children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .55, stagger: .035, ease: 'power3.out' });
  setLabel(s.id);
}
rotCard.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'teste') { pickTeste(b.dataset.id); go('#teste'); } else { addToKit('bs', b.dataset.id); go('#kit'); } });
rotList.addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return; const r = $('#rotulos'); const top = r.offsetTop + (r.offsetHeight - S.vh) * ((+li.dataset.i + .5) / 10); lenis.scrollTo(top, { duration: 1.2 }); });

// ---------- teste os aromas ----------
const pyr = $('#pyr');
let testeId = 'fatal-pink';
function buildPlan(s) {
  const n = s.notes, tiers = [];
  if (n.kind === 'pyramid') tiers.push(['saída', 'primeiros minutos', n.top], ['coração', 'quando assenta na pele', n.heart], ['fundo', 'o que fica', n.base]);
  else if (n.kind === 'path') tiers.push(['começa com', '', n.steps[0]], ['segue para', '', n.steps[1]], [n.baseLast ? 'fundo' : 'termina em', '', n.steps[2]]);
  else if (n.kind === 'list') tiers.push(['notas citadas', 'a descrição oficial não separa em camadas', n.items]);
  return tiers;
}
function renderPyr(s) {
  const tiers = buildPlan(s);
  const head = { pyramid: 'pirâmide olfativa', path: 'caminho olfativo', list: 'notas olfativas', none: 'notas olfativas' }[s.notes.kind];
  let h = `<p class="kicker">${head}</p><h3>${s.full || s.name}</h3>`;
  if (s.quote) h += `<p class="py-sub">“${s.quote}”</p>`;
  if (s.notes.kind === 'path') h += `<p class="py-src" style="margin-top:10px">a wepink descreve este aroma como um caminho, sem dividir em saída, coração e fundo. mostramos na ordem do texto oficial.</p>`;
  tiers.forEach((t, i) => { h += `<div class="tier wait" data-t="${i}"><div class="t-h">${t[0]}<em>${t[1]}</em></div><ul>${t[2].map(x => `<li>${x}</li>`).join('')}</ul></div>`; });
  if (s.notes.kind === 'none') h += `<div class="py-none">a página oficial deste body splash não lista as notas. ${s.notes.hint ? s.notes.hint + ' ' : ''}o que a wepink informa é a família olfativa e a sensação abaixo; borrife para sentir o clima.</div>`;
  h += `<dl class="py-meta">${[['família', s.familia], ['sensação', s.sensacao], ['ocasião', s.ocasiao]].filter(r => r[1] && r[1].length).map(r => `<dt>${r[0]}</dt><dd>${r[1].join(' · ')}</dd>`).join('')}</dl>`;
  h += `<p class="py-src">notas da descrição oficial em wepink.com.br, consultada em ${PRICE_DATE}.</p>`;
  pyr.innerHTML = h;
  // plano de revelação: [tier, li]
  const plan = []; pyr.querySelectorAll('.tier').forEach((t, ti) => t.querySelectorAll('li').forEach(li => plan.push({ ti, li })));
  S.spray.plan = plan; S.spray.revealed = 0; S.spray.t = 0; S.spray.tiers = tiers.length;
}
function pickTeste(id) {
  testeId = id; markChips(testeChips, id); renderPyr(byId(id));
  if (S.section === 'teste' || S.section === 'rot') setLabel(id);
  const m = byId(id).mood; moodCol.a.set(m[0]); moodCol.b.set(m[1]); moodCol.c.set(m[2]);
  mist.material.uniforms.uColor.value.set(byId(id).mist);
}
// temporização da revelação (segundos de spray)
function revealTick(dt) {
  const sp = S.spray; if (!sp.on) return;
  sp.t += dt;
  const plan = sp.plan; if (!plan.length) return;
  const tiers = sp.tiers;
  // cada camada abre num intervalo; notas da camada saem espaçadas
  const span = tiers === 1 ? 4.2 : 1.45;
  let due = 0;
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i], sameTier = plan.filter(q => q.ti === p.ti), k = sameTier.indexOf(p);
    const tStart = tiers === 1 ? (k * span / sameTier.length) : (p.ti * span + k * (span * .8) / sameTier.length);
    if (sp.t >= tStart + .15) due = i + 1;
  }
  while (sp.revealed < due) flyNote(plan[sp.revealed++]);
  const stage = tiers === 1 ? 0 : Math.min(tiers - 1, Math.floor(sp.t / span));
  pyr.querySelectorAll('.tier').forEach((t, i) => { t.classList.toggle('now', i === stage); t.classList.toggle('wait', i > stage); });
}
const flyers = $('#flyers');
function flyNote(p) {
  const r = p.li.getBoundingClientRect();
  const n = nozzleScreen();
  const el = document.createElement('span'); el.className = 'fly'; el.textContent = p.li.textContent; flyers.appendChild(el);
  const tx = r.left + 12, ty = r.top + 6;
  const cx = (n.x + tx) / 2 + 40, cy = Math.min(n.y, ty) - 140 - Math.random() * 80;
  const o = { k: 0 };
  gsap.to(o, { k: 1, duration: 1.25, ease: 'power2.inOut', onUpdate() { const k = o.k, a = (1 - k) * (1 - k), b = 2 * (1 - k) * k, c = k * k; el.style.transform = `translate3d(${a * n.x + b * cx + c * tx}px, ${a * n.y + b * cy + c * ty}px,0) scale(${1.25 - .25 * k})`; el.style.opacity = k < .1 ? k * 10 : (k > .92 ? (1 - k) * 12 : 1); }, onComplete() { el.remove(); p.li.classList.add('in'); } });
}
const _v = new THREE.Vector3();
function toScreen(v) { _v.copy(v).project(camB); return { x: (_v.x * .5 + .5) * innerWidth, y: (-_v.y * .5 + .5) * innerHeight }; }
function nozzleWorld(out) { return bottle.userData.actuator.localToWorld(out.copy(bottle.userData.nozzleLocal)); }
function nozzleScreen() { return toScreen(nozzleWorld(new THREE.Vector3())); }

// ---------- névoa (partículas) ----------
const MN = 2600;
const mist = (() => {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(MN * 3), al = new Float32Array(MN), sz = new Float32Array(MN);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aA', new THREE.BufferAttribute(al, 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aS', new THREE.BufferAttribute(sz, 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#ffe0f0') }, uScale: { value: innerHeight * DPR * .5 } },
    transparent: true, depthWrite: false,
    vertexShader: 'attribute float aA; attribute float aS; varying float vA; uniform float uScale; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = aS * uScale / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; uniform vec3 uColor; void main(){ vec2 d = gl_PointCoord - .5; float r = dot(d,d) * 4.; if (r > 1.) discard; float a = (1. - r) * (1. - r) * vA; gl_FragColor = vec4(mix(uColor, vec3(1.), .35), a); }'
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5;
  const P = { pts, pos, al, sz, vel: new Float32Array(MN * 3), life: new Float32Array(MN), max: new Float32Array(MN), s0: new Float32Array(MN), head: 0, alive: 0 };
  pts.userData = P; return pts;
})();
sceneB.add(mist);
const _n = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
function emit(n, dt) {
  const P = mist.userData;
  nozzleWorld(_n);
  bottle.getWorldQuaternion(_q); _d.set(0, 0.06, 1).applyQuaternion(_q).normalize();
  for (let i = 0; i < n; i++) {
    const k = P.head; P.head = (P.head + 1) % MN;
    const sp = 3.2 + Math.random() * 3.4, a = Math.random() * Math.PI * 2, cone = Math.pow(Math.random(), .7) * .19;
    const ux = Math.cos(a) * cone, uy = Math.sin(a) * cone;
    // base ortonormal aproximada ao redor de _d
    const tx = -_d.z, tz = _d.x; // perpendicular no plano xz
    P.vel[k * 3] = (_d.x + tx * ux) * sp; P.vel[k * 3 + 1] = (_d.y + uy) * sp; P.vel[k * 3 + 2] = (_d.z + tz * ux) * sp;
    const j = Math.random() * dt;
    P.pos[k * 3] = _n.x + P.vel[k * 3] * j; P.pos[k * 3 + 1] = _n.y + P.vel[k * 3 + 1] * j; P.pos[k * 3 + 2] = _n.z + P.vel[k * 3 + 2] * j;
    P.life[k] = 0; P.max[k] = 1.1 + Math.random() * 1.4; P.s0[k] = .035 + Math.random() * .06;
  }
}
function stepMist(dt) {
  const P = mist.userData; let alive = 0;
  const drag = Math.exp(-dt * 2.4);
  for (let k = 0; k < MN; k++) {
    if (P.max[k] <= 0) continue;
    const L = (P.life[k] += dt), t = L / P.max[k];
    if (t >= 1) { P.max[k] = 0; P.al[k] = 0; continue; }
    alive++;
    P.vel[k * 3] *= drag; P.vel[k * 3 + 1] = P.vel[k * 3 + 1] * drag + dt * .32; P.vel[k * 3 + 2] *= drag;
    P.pos[k * 3] += P.vel[k * 3] * dt; P.pos[k * 3 + 1] += P.vel[k * 3 + 1] * dt; P.pos[k * 3 + 2] += P.vel[k * 3 + 2] * dt;
    P.sz[k] = P.s0[k] * (1 + t * 9);
    P.al[k] = (t < .08 ? t / .08 : 1) * Math.pow(1 - t, 1.6) * .42;
  }
  P.alive = alive;
  const g = mist.geometry; g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = g.attributes.aS.needsUpdate = true;
  mist.visible = alive > 0;
}
function sprayOn() { if (S.section !== 'teste') return; S.spray.on = true; $('#spray-btn').classList.add('on'); }
function sprayOff() { S.spray.on = false; $('#spray-btn').classList.remove('on'); }
const sb = $('#spray-btn');
sb.addEventListener('pointerdown', e => { e.preventDefault(); sb.setPointerCapture(e.pointerId); sprayOn(); });
sb.addEventListener('pointerup', sprayOff); sb.addEventListener('pointercancel', sprayOff); sb.addEventListener('lostpointercapture', sprayOff);
$('#teste').addEventListener('pointerdown', e => { if (e.target.classList.contains('teste-in')) { sprayOn(); const up = () => { sprayOff(); removeEventListener('pointerup', up); }; addEventListener('pointerup', up); } });
addEventListener('keydown', e => { if (e.code === 'Space' && S.section === 'teste' && !e.repeat) { e.preventDefault(); sprayOn(); } });
addEventListener('keyup', e => { if (e.code === 'Space') sprayOff(); });

// ---------- quiz ----------
const QZ = [
  { q: 'pra qual momento?', k: 'ocasiao', o: ['encontros', 'festa', 'noturno', 'noite & dia', 'eventos especiais', 'viagem'] },
  { q: 'que sensação você quer deixar?', k: 'sensacao', o: ['doce', 'cremoso', 'marcante', 'sensual', 'sofisticado', 'delicado', 'poderoso'] },
  { q: 'qual família te chama?', k: 'familia', o: ['floral', 'oriental', 'gourmand', 'amadeirado', 'frutado', 'âmbar', 'cítrico'] }
];
const qz = { step: 0, a: {} };
function quizRender() {
  const body = $('#quiz-body');
  if (qz.step < QZ.length) {
    const st = QZ[qz.step];
    body.innerHTML = `<div class="q-step"><p class="q-n">${qz.step + 1} de 3</p><p class="q-q">${st.q}</p><div class="q-opts">${st.o.map(o => `<button type="button" data-o="${o}">${o}</button>`).join('')}</div></div>`;
    return;
  }
  const W = { familia: 3, sensacao: 2, ocasiao: 1 };
  const sc = SPLASHES.map(s => { let v = 0; const why = []; for (const k in qz.a) if (s[k].includes(qz.a[k])) { v += W[k]; why.push(qz.a[k]); } return { s, v, why }; }).sort((a, b) => b.v - a.v || a.s.price - b.s.price);
  const top = sc[0], alt = sc.slice(1, 3);
  body.innerHTML = `<div class="q-res"><img src="img/p/bs-${top.s.id === 'fatal-black' ? 'fatal-black' : top.s.id}.webp" alt="" width="120" height="138"><div><p class="why">${top.why.length ? 'combina por: ' + top.why.join(', ') : 'nenhuma tag bateu 100%, esta é a mais próxima'}</p><h4>${top.s.full || top.s.name}</h4><p>${top.s.tagline}</p></div></div>
    <div class="cta-row"><button class="btn btn-pink" data-go="${top.s.id}" type="button">testar este aroma</button><button class="btn btn-line" data-kit="${top.s.id}" type="button">pôr no kit</button></div>
    <p class="q-alt">também combina: ${alt.map(a => `<button type="button" data-go="${a.s.id}">${a.s.full || a.s.name}</button>`).join(' e ')} · <button type="button" data-redo>refazer</button></p>`;
}
$('#quiz-body').addEventListener('click', e => {
  const o = e.target.closest('[data-o]'); if (o) { qz.a[QZ[qz.step].k] = o.dataset.o; o.classList.add('on'); qz.step++; setTimeout(quizRender, 220); return; }
  const g = e.target.closest('[data-go]'); if (g) { pickTeste(g.dataset.go); closeQuiz(); return; }
  const k = e.target.closest('[data-kit]'); if (k) { addToKit('bs', k.dataset.kit); closeQuiz(); go('#kit'); return; }
  if (e.target.closest('[data-redo]')) { qz.step = 0; qz.a = {}; quizRender(); }
});
function openQuiz() { qz.step = 0; qz.a = {}; quizRender(); const el = $('#quiz'); el.hidden = false; gsap.fromTo(el.querySelector('.quiz-card'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power3.out' }); }
function closeQuiz() { $('#quiz').hidden = true; }
$('#quiz-open').addEventListener('click', openQuiz); $('#quiz-x').addEventListener('click', closeQuiz);
$('#quiz').addEventListener('click', e => { if (e.target.id === 'quiz') closeQuiz(); });

// ---------- virginia: linha VF ----------
$('#vg-cards').innerHTML = ['vf', 'vf-golden'].map(id => { const s = byId(id); return `<a class="vg-card" href="#teste" data-id="${id}"><img src="img/p/bs-${id}.webp" alt="" width="64" height="74" loading="lazy"><div><b>${s.name}</b><span>testar o aroma · ${brl(s.price)}</span></div></a>`; }).join('');
$('#vg-cards').addEventListener('click', e => { const a = e.target.closest('.vg-card'); if (!a) return; e.preventDefault(); pickTeste(a.dataset.id); go('#teste'); });

// ---------- KIT ----------
const CAT = {
  bs: SPLASHES.map(s => ({ cat: 'bs', id: s.id, name: 'Body Splash ' + (s.full || s.name), short: s.short || s.name, price: s.price, list: s.list, img: `img/p/bs-${s.id}.webp`, units: 1 })),
  bc: CREAMS.map(c => ({ cat: 'bc', id: c.id, name: c.name, short: c.name.replace('Body Cream ', ''), price: c.price, list: c.list, img: `img/p/${c.id}.webp`, units: 1 })),
  pf: PERFUMES.map(p => ({ cat: 'pf', id: p.id, name: p.name, short: p.name, price: p.price, list: p.list, img: `img/p/${p.id}.webp`, units: p.shape === 'sphere' ? 2 : 1, shape: p.shape, of: p.of }))
};
const CAP = 6;
let tab = 'bs';
function shelfRender() {
  const used = S.kit.reduce((a, k) => a + k.p.units, 0);
  $('#shelf').innerHTML = CAT[tab].map(p => `<div class="card"><div class="ph"><img src="${p.img}" alt="${p.name}" width="520" height="598" loading="lazy" decoding="async"></div><div class="ci"><b>${p.name}</b><p class="pr">${brl(p.price)}<s>${brl(p.list)}</s></p></div><button class="add" type="button" data-cat="${p.cat}" data-id="${p.id}" ${used + p.units > CAP ? 'disabled' : ''}>${used + p.units > CAP ? 'caixa cheia' : 'adicionar'}</button></div>`).join('');
}
$('#kit-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.tab; $('#kit-tabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); shelfRender(); });
$('#shelf').addEventListener('click', e => { const b = e.target.closest('.add'); if (!b || b.disabled) return; addToKit(b.dataset.cat, b.dataset.id, b.closest('.card').querySelector('img')); });
$('#kc-date').textContent = PRICE_DATE;

const box = buildBox(null, null);
sceneK.add(box);
const kitItems = new THREE.Group(); sceneK.add(kitItems);

// materiais de item (sem varredura)
const kitMatCache = {};
function itemLabelMat(id) {
  if (kitMatCache[id]) return kitMatCache[id];
  const t = TEX[id];
  return (kitMatCache[id] = new THREE.MeshPhysicalMaterial({ map: t.color, roughnessMap: t.mr, metalnessMap: t.mr, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.1 }));
}
const SEAL = { 'fatal-pink': '#d81b8a', obsessed: '#1a1414', 'vf-golden': '#d39a33', 'fatal-black': '#56236c', 'bomb-one': '#df2b9c', 'ruby-rhodolite': '#a10d74' };
const splashTemplate = buildSplash(MATS, new THREE.MeshBasicMaterial());
function makeItem(p) {
  let o, len, half, w;
  if (p.cat === 'bs') { o = splashTemplate.clone(); o.traverse(m => { if (m.name === 'label') m.material = itemLabelMat(p.id); }); len = 3.53; half = .5; w = 1; }
  else if (p.cat === 'bc') { const cr = CREAMS.find(c => c.id === p.id); o = buildTube(MATS, itemLabelMat(p.id), SEAL[cr.of]); len = 4.17; half = .5; w = 1.24; }
  else if (p.shape === 'flacon') { const st = TEX['st-' + p.of]; o = buildFlacon(MATS, p.of === 'fatal-pink' ? '#a3104f' : 'black', st.color, st.mr, p.of === 'fatal-pink' ? '#8f0d45' : '#0b0a0c'); len = 3.3; half = .36; w = 1.25; }
  else { o = buildSphereBottle(MATS, TEX.bombPrint); len = 2.6; half = .95; w = 1.9; }
  const holder = new THREE.Group(); const inner = new THREE.Group(); inner.add(o); holder.add(inner);
  o.position.y = -len / 2; // centraliza no eixo
  const bl = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, len * 1.15), new THREE.MeshBasicMaterial({ map: BLOB, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
  bl.rotation.x = -Math.PI / 2; bl.position.y = box.userData.t + .075; kitItems.add(bl);
  holder.userData = { len, half, w, inner, blob: bl };
  return holder;
}
function slotX(list) { const unit = 1.25, total = list.reduce((a, k) => a + k.p.units * unit, 0); let x = -total / 2; return list.map(k => { const c = x + k.p.units * unit / 2; x += k.p.units * unit; return c; }); }
function layout(animate = true) {
  const xs = slotX(S.kit);
  S.kit.forEach((k, i) => { const y = box.userData.t + .08 + k.o.userData.half; if (k.landed) gsap.to(k.o.position, { x: xs[i], y, z: .1, duration: animate ? .6 : 0, ease: 'power3.out' }); k.tx = xs[i]; k.ty = y; gsap.to(k.o.userData.blob.position, { x: xs[i], z: .1, duration: animate ? .6 : 0 }); });
}
const _ndc = new THREE.Vector3();
function addToKit(cat, id, imgEl) {
  const p = CAT[cat].find(x => x.id === id); if (!p) return;
  const used = S.kit.reduce((a, k) => a + k.p.units, 0); if (used + p.units > CAP) { flashCart('a caixa comporta até 6 espaços'); return; }
  if (!S.lidOpen) openLid();
  const o = makeItem(p); kitItems.add(o);
  const k = { p, o, landed: false, uid: Math.random().toString(36).slice(2) }; S.kit.push(k); layout(false);
  // ponto de partida: centro do card na tela, projetado num plano perto da câmera
  let sx = innerWidth * .2, sy = innerHeight * .6;
  if (imgEl) { const r = imgEl.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; }
  _ndc.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1, .5).unproject(camK);
  const dir = _ndc.sub(camK.position).normalize(); const start = camK.position.clone().add(dir.multiplyScalar(7));
  o.position.copy(start); o.scale.setScalar(.55);
  const inner = o.userData.inner; inner.rotation.set(.25, .6, -.3);
  const end = new THREE.Vector3(k.tx, k.ty, .1), mid = new THREE.Vector3((start.x + end.x) / 2, Math.max(start.y, end.y) + 3.2, (start.z + end.z) / 2);
  const st = { t: 0 };
  gsap.to(st, { t: 1, duration: 1.05, ease: 'power2.inOut', onUpdate() { const t = st.t, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; o.position.set(a * start.x + b * mid.x + c * k.tx, a * start.y + b * mid.y + c * k.ty, a * start.z + b * mid.z + c * .1); inner.rotation.set(lerp(.25, -Math.PI / 2, ease(t)), lerp(.6 + Math.PI * 2, 0, ease(t)), lerp(-.3, 0, t)); o.scale.setScalar(lerp(.55, 1, ease(t))); o.userData.blob.material.opacity = t * t * .9; },
    onComplete() { k.landed = true; o.position.set(k.tx, k.ty, .1); layout(); gsap.fromTo(box.scale, { y: .965 }, { y: 1, duration: .5, ease: 'elastic.out(1,.4)' }); gsap.fromTo(o.position, { y: k.ty + .18 }, { y: k.ty, duration: .45, ease: 'bounce.out' }); } });
  cartRender(); shelfRender();
  const nk = $('.nav-kit'); nk.classList.remove('bump'); void nk.offsetWidth; nk.classList.add('bump');
}
function removeFromKit(uid) {
  const i = S.kit.findIndex(k => k.uid === uid); if (i < 0) return; const k = S.kit[i]; S.kit.splice(i, 1);
  gsap.to(k.o.position, { y: k.o.position.y + 2.2, duration: .5, ease: 'power2.in' }); gsap.to(k.o.scale, { x: .01, y: .01, z: .01, duration: .5, ease: 'power2.in', onComplete: () => { kitItems.remove(k.o); kitItems.remove(k.o.userData.blob); } });
  gsap.to(k.o.userData.blob.material, { opacity: 0, duration: .3 });
  layout(); cartRender(); shelfRender();
}
function cartRender() {
  const used = S.kit.reduce((a, k) => a + k.p.units, 0);
  const tot = S.kit.reduce((a, k) => a + k.p.price, 0), lst = S.kit.reduce((a, k) => a + k.p.list, 0);
  $('#kc-list').innerHTML = S.kit.map(k => `<li><img src="${k.p.img}" alt="" width="46" height="52"><div><p class="n">${k.p.name}</p><p class="p">${brl(k.p.price)}</p></div><button class="rm" type="button" data-uid="${k.uid}" aria-label="remover ${k.p.name}">remover</button></li>`).join('');
  $('#kc-empty').style.display = S.kit.length ? 'none' : 'block';
  $('#kc-slots').textContent = `${used} de ${CAP} espaços`;
  $('#kc-total').textContent = brl(tot); $('#kc-list-total').textContent = brl(lst); $('#kc-eco').textContent = brl(lst - tot);
  $('#kc-finish').disabled = !S.kit.length;
  $('#nk-count').textContent = S.kit.length; $('#nk-total').textContent = brl(tot);
}
$('#kc-list').addEventListener('click', e => { const b = e.target.closest('.rm'); if (b) removeFromKit(b.dataset.uid); });
function flashCart(msg) { const n = $('#kc-slots'); const old = n.textContent; n.textContent = msg; gsap.fromTo(n, { x: -6 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' }); setTimeout(() => cartRender(), 1600); }
function openLid() { S.lidOpen = true; gsap.to(box.userData.lid.rotation, { x: -2.25, duration: 1, ease: 'power3.inOut' }); }
function closeLid(cb) { S.lidOpen = false; gsap.to(box.userData.lid.rotation, { x: 0, duration: 1.1, ease: 'power3.inOut', onComplete: cb }); }
$('#kc-finish').addEventListener('click', () => {
  closeLid(() => {
    gsap.fromTo(box.rotation, { y: 0 }, { y: .12, duration: .6, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    const tot = S.kit.reduce((a, k) => a + k.p.price, 0);
    $('#done-list').innerHTML = S.kit.map(k => `<li><span>${k.p.name}</span><span>${brl(k.p.price)}</span></li>`).join('');
    $('#done-total').textContent = brl(tot);
    const d = $('#done'); d.hidden = false; gsap.fromTo(d.querySelector('.done-card'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .55, delay: .35, ease: 'power3.out' });
  });
});
$('#done-close').addEventListener('click', () => { $('#done').hidden = true; openLid(); });
$('#done-again').addEventListener('click', () => { $('#done').hidden = true; [...S.kit].forEach(k => removeFromKit(k.uid)); openLid(); });

// ---------- câmera do kit ----------
function placeKitCam() {
  const asp = innerWidth / innerHeight; camK.aspect = asp;
  const dist = (7.9 / 0.36) / (2 * Math.tan(THREE.MathUtils.degToRad(camK.fov / 2)) * asp);
  const el = THREE.MathUtils.degToRad(57);
  camK.position.set(0, dist * Math.sin(el), dist * Math.cos(el)); camK.lookAt(0, 1.9, -1.1);
  camK.updateProjectionMatrix();
}

// ---------- scroll (Lenis) ----------
const lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: .9 });
function go(sel) { const el = $(sel); if (!el) return; let y = el.offsetTop; if (sel === '#teste') y += S.vh * .3; lenis.scrollTo(y, { duration: 1.6 }); }
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const h = a.getAttribute('href'); if (h.length > 1 && !a.classList.contains('vg-card')) { e.preventDefault(); go(h); } }));
lenis.stop();

// geometria das seções (atualizada no resize)
const SEC = {};
function measure() {
  S.vh = innerHeight;
  for (const id of ['hero', 'rotulos', 'teste', 'virginia', 'kit']) { const el = document.getElementById(id); SEC[id] = { top: el.offsetTop, h: el.offsetHeight }; }
}

// ---------- poses do frasco ----------
function viewW() { return 2 * camB.position.z * Math.tan(THREE.MathUtils.degToRad(camB.fov / 2)) * camB.aspect; }
const POSE = { x: 0, y: 0, s: 1, ry: 0, rx: 0, rz: 0, cap: 0 };
function poseFor(name) {
  const W = viewW();
  if (name === 'hero') return { x: W * .17, y: .02, s: .88, ry: 0, rx: .04, rz: -.07, cap: 0 };
  if (name === 'rot') return { x: W * -.005, y: -.06, s: .94, ry: 0, rx: .02, rz: 0, cap: 0 };
  if (name === 'teste') return { x: W * -.035, y: -.16, s: .84, ry: .5, rx: 0, rz: .0, cap: 1 };
  return { x: 0, y: 0, s: 1, ry: 0, rx: 0, rz: 0, cap: 0 };
}
function mixPose(a, b, t) { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; }

// arrastar para girar (hero e rótulos)
for (const id of ['hero', 'rotulos']) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', e => { if (e.target.closest('a,button,.chip,.rot-card,li')) return; S.drag.on = true; S.drag.x = e.clientX; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!S.drag.on) return; const dx = e.clientX - S.drag.x; S.drag.x = e.clientX; S.drag.rot += dx * .011; S.drag.v = dx * .011; });
  el.addEventListener('pointerup', () => { S.drag.on = false; S.spinV += S.drag.v * 40; });
}

// cursor
const cur = $('#cursor');
addEventListener('pointermove', e => { cur.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`; const t = e.target.closest && e.target.closest('a,button,.chip,li[data-i]'); cur.classList.toggle('big', !!t); }, { passive: true });

// ---------- loop ----------
let last = performance.now(), tAcc = 0;
const tmpCol = new THREE.Color(), WHITE = new THREE.Color('#ffffff');
function update(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; tAcc += dt;
  lenis.raf(now);
  const y = lenis.scroll || scrollY; S.scroll = y;
  const vh = S.vh;
  const hero = SEC.hero, rot = SEC.rotulos, te = SEC.teste, vg = SEC.virginia, kit = SEC.kit;
  // progresso
  const p1 = clamp((y - hero.top) / (rot.top - hero.top));               // hero -> rótulos
  const pr = clamp((y - rot.top) / (rot.h - vh));                        // dentro dos rótulos
  const p2 = clamp((y - (te.top - vh)) / vh);                            // rótulos -> teste
  let section = 'hero';
  if (y > rot.top - vh * .5) section = 'rot';
  if (y > te.top - vh * .5) section = 'teste';
  if (y > vg.top - vh * .3) section = 'vg';
  if (y > kit.top - vh * .55) section = 'kit';
  if (section !== S.section) onSection(section, S.section);
  S.section = section;

  // nav ativo
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.toggle('on', ({ rot: '#rotulos', teste: '#teste', vg: '#virginia', kit: '#kit' })[section] === a.getAttribute('href')));

  const showB = y < vg.top, showK = !showB && y + vh > vg.top + vg.h;
  canvas.style.visibility = (showB || showK) ? 'visible' : 'hidden';
  // no kit o canvas acompanha a seção (a caixa sobe junto com a prateleira e o carrinho)
  const ty = showK ? Math.round(kit.top - y) : 0;
  if (ty !== S.canvasTy) { canvas.style.transform = ty ? `translate3d(0,${ty}px,0)` : ''; S.canvasTy = ty; }
  if (!showB && !showK) return;

  if (showB) {
    // pose por scroll
    let pose = mixPose(poseFor('hero'), poseFor('rot'), ease(p1));
    if (p2 > 0) pose = mixPose(pose, poseFor('teste'), ease(p2));
    // giro: um único ângulo suavizado (sem saltos entre seções)
    S.spinV *= Math.exp(-dt * 2.2);
    let target;
    if (section === 'hero' && p1 < .5) { S.free += (.32 + S.spinV) * dt; target = S.free + S.drag.rot; }
    else if (p2 < .5) {
      // rótulos: cada fragrância entra com uma volta e assenta de frente, com balanço leve
      const seg = Math.min(9, Math.floor(pr * 10)), f = clamp(pr * 10 - seg);
      target = seg * Math.PI * 2 + (f < .3 ? (ease(f / .3) - 1) * Math.PI * 2 : Math.sin((f - .3) / .7 * Math.PI) * .3) + S.drag.rot;
      if (!S.drag.on) S.drag.rot *= Math.exp(-dt * 1.5);
    } else { target = pose.ry + Math.sin(tAcc * .6) * .06; S.drag.rot = 0; }
    if (!(section === 'hero' && p1 < .5)) S.free = S.ang - S.drag.rot;
    const dA = Math.atan2(Math.sin(target - S.ang), Math.cos(target - S.ang));
    S.ang += dA * (1 - Math.exp(-dt * (section === 'hero' ? 20 : 7)));
    const ry = S.ang;
    rig.position.set(pose.x, pose.y + Math.sin(tAcc * 1.1) * .03 * (1 - p2), 0);
    rig.scale.setScalar(pose.s);
    bottle.rotation.set(pose.rx, ry, pose.rz);
    // tampa sai no teste
    const cap = bottle.userData.cap, k = ease(clamp(pose.cap));
    cap.position.set(-k * 1.6, k * 1.9, -k * .6); cap.rotation.set(0, 0, k * .9); cap.visible = k < .98;
    // spray
    const sp = S.spray;
    sp.press = lerp(sp.press, sp.on ? 1 : 0, 1 - Math.exp(-dt * 22));
    bottle.userData.actuator.position.y = -sp.press * .07;
    if (sp.on && section === 'teste') emit(Math.round(980 * dt), dt);
    revealTick(dt);
    stepMist(dt);
    // humor do fundo
    const u = backB.material.uniforms;
    let ca = '#ff3aa6', cb = '#f00080', cc = '#b0005c';
    if (section === 'rot' || p1 > .5) { const m = byId(S.cur).mood; ca = m[0]; cb = m[1]; cc = m[2]; }
    tmpCol.set(ca); u.cTop.value.lerp(tmpCol, 1 - Math.exp(-dt * 3));
    tmpCol.set(cb); u.cMid.value.lerp(tmpCol, 1 - Math.exp(-dt * 3));
    tmpCol.set(cc); u.cBot.value.lerp(tmpCol, 1 - Math.exp(-dt * 3));
    if (section === 'teste') {
      const tiers = sp.tiers || 1, st = clamp(sp.t / (tiers === 1 ? 4.2 : 1.45 * 3), 0, 1);
      tmpCol.copy(moodCol.a).lerp(moodCol.b, st); u.cTop.value.lerp(tmpCol, 1 - Math.exp(-dt * 2));
      tmpCol.copy(moodCol.b).lerp(moodCol.c, st * .7); u.cMid.value.lerp(tmpCol, 1 - Math.exp(-dt * 2));
    }
    tmpCol.set(section === 'hero' && p1 < .5 ? '#ff9fd0' : byId(S.cur).mood[0]).lerp(WHITE, .35); rim.color.lerp(tmpCol, 1 - Math.exp(-dt * 3));
    u.uGlow.value.set(.5 + pose.x / viewW(), .52);
    u.uLogoY.value = lerp(.2, .82, ease(p1));
    u.uTime.value = tAcc;
    $('#rot-bar').style.width = (pr * 100).toFixed(2) + '%';
    if (section === 'rot') rotShow(Math.min(9, Math.floor(pr * 10)));
    renderer.render(sceneB, camB);
  } else {
    backK.material.uniforms.uTime.value = tAcc;
    renderer.render(sceneK, camK);
  }
}
function onSection(n, o) {
  if (n === 'rot') rotIdx = -1;
  if (n === 'hero') { setLabel(heroSel); markChips(heroChips, heroSel); }
  if (n === 'teste') { setLabel(testeId); }
  if (o === 'teste') sprayOff();
}
let heroSel = 'fatal-pink';
heroChips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) heroSel = b.dataset.id; });
testeChips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b && S.section === 'teste') setLabel(b.dataset.id); });

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camB.aspect = innerWidth / innerHeight; camB.updateProjectionMatrix();
  for (const b of [backB, backK]) b.material.uniforms.uAsp.value = innerWidth / innerHeight;
  mist.material.uniforms.uScale.value = innerHeight * DPR * .5;
  placeKitCam(); measure();
}
addEventListener('resize', resize);

// ---------- boot ----------
const TM = {};
async function boot() {
  TM.start = performance.now();
  resize();
  // placeholder com os mesmos slots de textura: os shaders compilam em paralelo enquanto os rótulos são pintados
  const ph = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); ph.colorSpace = THREE.SRGBColorSpace; ph.needsUpdate = true;
  const phL = new THREE.DataTexture(new Uint8Array([0, 128, 0, 255]), 1, 1); phL.needsUpdate = true;
  labelMat.map = ph; labelMat.roughnessMap = labelMat.metalnessMap = phL; labelMat.userData.u.map2.value = ph; labelMat.userData.u.mr2.value = phL; labelMat.needsUpdate = true;
  // variante do passe de transmissão (render target: sem tone mapping, saída linear) + variante da tela
  const rtWarm = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  renderer.setRenderTarget(rtWarm); const cA = renderer.compileAsync(sceneB, camB); renderer.setRenderTarget(null);
  const compB = Promise.all([cA, renderer.compileAsync(sceneB, camB)]).then(() => { TM.compB = performance.now(); rtWarm.dispose(); });
  // kit: itens de aquecimento com as mesmas texturas-placeholder, compilados junto
  const lidTop = box.userData.lid.children[0];
  const lidMat = new THREE.MeshPhysicalMaterial({ map: ph, roughnessMap: phL, metalnessMap: phL, roughness: 1, metalness: 1, sheen: .4, sheenColor: new THREE.Color('#ff8cc8') });
  lidTop.material = lidTop.material.map((m, i) => i === 2 ? lidMat : m);
  const phT = { color: ph, mr: phL }, phKeys = ['fatal-pink', 'bc-fatal-pink', 'st-fatal-pink'];
  phKeys.forEach(k => TEX[k] = phT); TEX.bombPrint = ph;
  const warm = [makeItem(CAT.bs[0]), makeItem(CAT.bc[0]), makeItem(CAT.pf[0]), makeItem(CAT.pf[2])];
  warm.forEach((w, i) => { w.position.set(-3 + i * 2, 1, 0); kitItems.add(w); w.userData.blob.material.opacity = .01; });
  const rtK = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  renderer.setRenderTarget(rtK); const cK = renderer.compileAsync(sceneK, camK); renderer.setRenderTarget(null);
  const compK = Promise.all([cK, renderer.compileAsync(sceneK, camK)]).then(() => { TM.compK = performance.now(); rtK.dispose(); });
  // primeiro draw ainda com placeholders: barato aqui; depois das texturas grandes custa >1 s no ANGLE/D3D11
  await compB; mist.visible = true; renderer.render(sceneB, camB); mist.visible = false; TM.r0 = performance.now();
  await compK; renderer.render(sceneK, camK); TM.rK = performance.now();
  warm.forEach(w => { kitItems.remove(w); kitItems.remove(w.userData.blob); });
  phKeys.forEach(k => { delete TEX[k]; delete kitMatCache[k]; }); delete TEX.bombPrint;
  await fontsReady(); TM.fonts = performance.now();
  await paintAll(); TM.paint = performance.now();
  // tampa da caixa: troca só as texturas (mesmo programa já compilado)
  lidMat.map = TEX.lid.color; lidMat.roughnessMap = lidMat.metalnessMap = TEX.lid.mr;
  setLabel('fatal-pink', true);
  markChips(heroChips, 'fatal-pink'); heroPrice('fatal-pink');
  pickTeste('fatal-pink');
  shelfRender(); cartRender();
  renderer.render(sceneB, camB); TM.r1 = performance.now();
  document.querySelectorAll('.vg img').forEach(i => i.decode && i.decode().catch(() => {}));
  S.ready = true; TM.compiled = performance.now();
  measure();
  renderer.setAnimationLoop(update);
  window.__wp = { TM, ready: true, S, setLabel, pickTeste, addToKit, removeFromKit, sprayOn, sprayOff, lenis, go, openQuiz, closeQuiz, quizPick: (o) => { const b = [...document.querySelectorAll('#quiz-body [data-o]')].find(x => x.dataset.o === o); b && b.click(); }, measure, SEC, renderer, closeLid, openLid };
  const start = () => { lenis.start(); intro(); };
  if (window.__splash && (window.__splash.done || window.__splash.lifted)) start(); else document.addEventListener('splash:lift', start, { once: true });
}
function intro() {
  const lines = document.querySelectorAll('.h-display .ln>span');
  gsap.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: .09, ease: 'power4.out', delay: .15 });
  gsap.fromTo('.hero .kicker, .hero .lead, .hero .cta-row, .hero-picker, .hero-hint, .hero-price, .nav', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .05, ease: 'power3.out', delay: .35 });
  S.spinV = 9;
}
boot();
