import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ITEMS, RINGS, ACCESS } from './data.js';
import { buildWorld, GLOBE_R } from './world.js';
import { buildTiles, makeMediaTexture } from './tiles.js';
import { buildRemote, loadLogoPath } from './remote.js';
import { Sfx } from './audio.js';

const Q = new URLSearchParams(location.search);
const BASE_Z = 15.2, SHIFT_ON = 2.0, TILE_SCALE = 0.72;
const $ = (s) => document.querySelector(s);
const canvas = $('#gl');
const sfx = new Sfx();

// ------------------------------------------------------------------ estado
const S = {
  state: 'splash', // splash | off | booting | on | entering | playing | leaving | shutting
  ring: 0, sel: [0, 0, 0], rot: [0, 0, 0], spin: [0.07, -0.05, 0.04],
  on: 0, camZ: 15.2, flat: 0, tv: 0, noise: 0, collapse: 0, heroAmt: 0,
  vol: 60, muted: false, paused: false, cc: false, held: 0.5, lastAct: -99,
  mx: 0, my: 0, smx: 0, smy: 0, rpx: 0, rpy: 0, drag: null, rdYaw: 0, rdPitch: 0,
  playItem: null, playT: 0, pulse: 0, digits: '', digitsT: 0, more: false, spinBoost: 0,
  ptrDown: false, hoverTile: null, hoverBtn: null, time: 0,
};
window.__gp = { S };

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
const PR_MAX = Math.min(window.devicePixelRatio || 1, 2);
let PR = PR_MAX;
renderer.setPixelRatio(PR);
renderer.setClearColor(0x050204, 1);
renderer.toneMapping = THREE.NoToneMapping;
renderer.info.autoReset = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 300);
camera.position.set(0, 1.1, S.camZ);
scene.add(camera);

// ambiente para reflexos do controle (caixas de luz da marca)
function makeEnv() {
  const e = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.012, 0.01, 0.014), side: THREE.BackSide }));
  e.add(room);
  const panel = (w, h, pos, rot, col) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); m.rotateZ(rot); e.add(m);
  };
  panel(9, 2.4, [-9, 4, 5], 0.3, new THREE.Color(9, 0.7, 1.8));      // faixa vermelho-rosa
  panel(7, 3.2, [9, 6, 4], -0.2, new THREE.Color(5.5, 6.2, 7.5));     // fria
  panel(5, 5, [0, 9, 2], 0, new THREE.Color(2.2, 2.0, 2.2));          // topo
  panel(8, 1.4, [3, -6, 7], 0.4, new THREE.Color(5.5, 1.6, 0.6));     // âmbar embaixo
  panel(3, 8, [-2, 2, -10], 0, new THREE.Color(3, 0.4, 0.9));
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(e, 0.02).texture; pm.dispose();
  return tex;
}
scene.environment = makeEnv();

// luzes do controle (filhas da câmera)
const keyL = new THREE.PointLight(0xff2e5b, 26, 14, 1.6); keyL.position.set(-3.2, 1.0, -3.0); camera.add(keyL);
const fillL = new THREE.PointLight(0xbcd2ff, 12, 14, 1.6); fillL.position.set(3.4, 1.6, -3.0); camera.add(fillL);
const rimL = new THREE.PointLight(0xff8a5c, 9, 12, 1.6); rimL.position.set(0.5, -3, -2.2); camera.add(rimL);

// ------------------------------------------------------------------ composer
const rtMS = new THREE.WebGLRenderTarget(innerWidth * PR, innerHeight * PR, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rtMS);
composer.setPixelRatio(PR);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.3, 0.45, 0.88);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// overlay (estática, CRT liga/desliga, vinheta) renderizado direto na tela
const ovScene = new THREE.Scene();
const ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const ovMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false,
  uniforms: { uTime: { value: 0 }, uNoise: { value: 0 }, uCollapse: { value: 1 }, uFlash: { value: 0 }, uVig: { value: 0.5 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
  fragmentShader: `precision highp float; varying vec2 vUv; uniform float uTime,uNoise,uCollapse,uFlash,uVig; uniform vec2 uRes;
    float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){
      vec2 uv=vUv; vec3 col=vec3(0.0); float a=0.0;
      // vinheta
      float v=smoothstep(0.35,1.05,length((uv-0.5)*vec2(1.0,0.9))*1.35); a=v*uVig;
      // estática
      if(uNoise>0.001){ float band=step(0.5,hash(vec2(floor(uv.y*38.0),floor(uTime*24.0)))); vec2 g=gl_FragCoord.xy; float n=hash(g+fract(uTime)*131.0);
        float line=0.5+0.5*sin(uv.y*900.0+uTime*60.0); vec3 nc=vec3(n)*0.8+0.2*vec3(1.0,0.2,0.3)*band; float na=uNoise*(0.55+0.2*line); col=mix(col,nc,na/(a+na+1e-4)); a=max(a,na); }
      // CRT liga/desliga
      if(uCollapse>0.0005){ float k=uCollapse; float h=mix(1.0,0.0035,smoothstep(0.0,0.62,k)); float w=mix(1.0,0.0,smoothstep(0.6,1.0,k));
        vec2 q=abs(uv-0.5)*2.0; float inside=step(q.y,h)*step(q.x,w);
        float line=exp(-q.y/max(h,0.0008)*1.5)*(smoothstep(0.1,0.7,k))*step(q.x,w);
        float out_=1.0-inside; col=mix(col,vec3(0.0),out_); a=max(a,out_);
        vec3 lc=vec3(1.0,0.82,0.86)*line*1.6*step(0.0001,k); col=mix(col,lc,clamp(line*inside,0.0,1.0)); a=max(a,clamp(line*inside,0.0,1.0)*0.95);
      }
      col+=vec3(1.0,0.9,0.92)*uFlash; a=max(a,uFlash);
      gl_FragColor=vec4(col,clamp(a,0.0,1.0));
    }`,
});
const ovQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ovMat); ovQuad.frustumCulled = false;
ovScene.add(ovQuad);

// ------------------------------------------------------------------ mundo, telinhas, controle
const RING_DEFS = [
  { R: 3.6, tilt: [-0.26, 0.10], color: 0xff2e5b, cometSpeed: 0.55 },
  { R: 4.8, tilt: [-0.12, -0.14], color: 0xff7a59, cometSpeed: -0.42 },
  { R: 6.0, tilt: [-0.20, 0.20], color: 0xc13cff, cometSpeed: 0.34 },
];
await Promise.all([document.fonts.load('700 74px Inter'), document.fonts.load('600 28px Inter'), loadLogoPath()]);
const W = buildWorld(scene, RING_DEFS);
const remote = buildRemote();
camera.add(remote.group);
const ringItems = [[], [], []];
let tiles = [];
const tileById = {};

// ------------------------------------------------------------------ helpers de tamanho/qualidade
const sizeVec = new THREE.Vector2();
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(PR); renderer.setSize(w, h, false);
  composer.setPixelRatio(PR); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.getDrawingBufferSize(sizeVec);
  W.gu.uRes.value.copy(sizeVec); ovMat.uniforms.uRes.value.copy(sizeVec);
}
addEventListener('resize', resize);

// ------------------------------------------------------------------ HUD
const el = {
  hud: $('#hud'), info: $('#info'), chips: $('#i-chips'), logo: $('#i-logo'), title: $('#i-title'), sub: $('#i-sub'), syn: $('#i-syn'), more: $('#i-more'),
  rings: $('#rings'), ringList: $('#ring-list'), osd: $('#osd'), osdN: $('#osd-n'), osdName: $('#osd-name'), vol: $('#volosd'), volBar: $('#vol-bar'), volN: $('#vol-n'),
  toast: $('#toast'), hints: $('#hints'), start: $('#start'), player: $('#player'), splash: $('#splash'), powerHint: $('#power-hint'),
  plTitle: $('#pl-title'), plSub: $('#pl-sub'), plChips: $('#pl-chips'), plFill: $('#pl-fill'), plKnob: $('#pl-knob'), plTime: $('#pl-time'), plChno: $('#pl-chno'), plChlogo: $('#pl-chlogo'),
  plPlay: $('#pl-playicon'), plVol: $('#pl-vol'), cc: $('#cc-line'), plCC: $('#pl-cc'), sndBtn: $('#btn-sound'), sndLabel: $('#snd-label'),
};
function ratingBadge(r) {
  if (!r) return '';
  const n = r.replace(/^A/, ''); const key = n === 'L' ? 'L' : (parseInt(n) <= 10 ? '10' : n);
  return `<span class="rt rt-${key}" title="Classificação indicativa">${r}</span>`;
}
function chipsFor(it) {
  let h = '';
  if (it.live) h += `<span class="chip c-live"><i></i>Agora na TV</span>`; else h += `<span class="chip c-kind">${it.kind === 'novela' ? 'Novela' : 'Série'}</span>`;
  if (it.access === 'free') h += `<span class="chip c-free">Sinal gratuito</span>`;
  else if (it.access === 'ads') h += `<span class="chip c-ads">Plano com anúncios</span>`;
  else h += `<span class="chip c-sub">Exclusivo para assinantes</span>`;
  if (it.badge) h += `<span class="chip c-time">${it.badge}</span>`;
  h += ratingBadge(it.rating);
  return h;
}
let toastT;
function toast(msg) { el.toast.textContent = msg; el.toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.toast.classList.remove('show'), 1800); }
let osdT;
function osd(n, name) { el.osdN.textContent = n; el.osdName.textContent = name || ''; el.osd.classList.add('show'); clearTimeout(osdT); osdT = setTimeout(() => el.osd.classList.remove('show'), 2200); }
let volT;
function showVol() { el.volBar.style.setProperty('--v', (S.muted ? 0 : S.vol) + '%'); el.volN.textContent = S.muted ? '0' : S.vol; el.vol.classList.add('show'); clearTimeout(volT); volT = setTimeout(() => el.vol.classList.remove('show'), 1700); }

let prevItem = null;
function setPreview(it, instant) {
  const tex = mediaFor(it);
  if (prevItem && !instant) { W.gu.uTexB.value = mediaFor(prevItem); W.gu.uTexA.value = tex; S.mix = 1; gsap.killTweensOf(S, 'mix'); gsap.to(S, { mix: 0, duration: 0.45, ease: 'power1.out' }); }
  else { W.gu.uTexA.value = tex; W.gu.uTexB.value = tex; S.mix = 0; }
  prevItem = it;
}
function currentTile() { return ringItems[S.ring][S.sel[S.ring]]; }
function fillInfo(it) {
  el.info.classList.toggle('is-title', it.kind !== 'canal');
  el.chips.innerHTML = chipsFor(it);
  el.logo.src = 'img/' + it.logo; el.logo.alt = it.name;
  el.logo.style.maxHeight = it.kind === 'canal' ? '2.6rem' : '5.2rem';
  el.title.textContent = it.kind === 'canal' ? it.program : it.name;
  el.sub.textContent = it.kind === 'canal' ? (it.episode || '') + (it.live ? '' : '') : it.genre;
  el.syn.textContent = it.synopsis || `No ar agora em ${it.name}. Aperte OK e veja o mundo virar a sua TV.`;
  el.more.innerHTML = `<dt>Canal</dt><dd>${String(it.n).padStart(2, '0')} · ${it.name}</dd><dt>Órbita</dt><dd>${RINGS[it.ring].name}</dd><dt>Acesso</dt><dd>${ACCESS[it.access]}</dd>${it.rating ? `<dt>Classificação</dt><dd>${it.rating}</dd>` : ''}`;
  el.more.hidden = !S.more;
}
let infoSwapT;
function showInfo(it, anim = true) {
  if (anim) { el.info.classList.add('swap'); clearTimeout(infoSwapT); infoSwapT = setTimeout(() => { fillInfo(it); el.info.classList.remove('swap'); }, 130); } else fillInfo(it);
  el.info.classList.add('show');
  [...el.ringList.children].forEach((li, i) => li.classList.toggle('on', i === S.ring));
}
RINGS.forEach((r, i) => {
  const li = document.createElement('li'); li.innerHTML = `<b>${r.name}</b><small>${r.sub}</small>`;
  li.onclick = () => { if (S.state === 'on') { setRing(i); } };
  el.ringList.appendChild(li);
});

// ------------------------------------------------------------------ ruído (estática)
function noiseBurst(a = 0.7, dur = 0.32, global = false) {
  gsap.killTweensOf(S, 'noise'); S.noise = a; gsap.to(S, { noise: 0, duration: dur, ease: 'power2.out' });
  if (global) { gsap.killTweensOf(S, 'gnoise'); S.gnoise = a * 0.8; gsap.to(S, { gnoise: 0, duration: dur, ease: 'power2.out' }); }
  sfx.noise(dur, 0.1);
}
function pulse() { gsap.killTweensOf(S, 'pulse'); S.pulse = 0.001; gsap.to(S, { pulse: 1, duration: 1.0, ease: 'power2.out' }); }

// ------------------------------------------------------------------ navegação
const TWO_PI = Math.PI * 2, SLOT = -0.5;
const wrap = (a) => { a = (a + Math.PI) % TWO_PI; if (a < 0) a += TWO_PI; return a - Math.PI; };
function setSel(r, k, quiet) {
  const n = ringItems[r].length; const nk = ((k % n) + n) % n;
  const changed = r !== S.ring || nk !== S.sel[r];
  S.ring = r; S.sel[r] = nk;
  const t = ringItems[r][nk];
  if (changed) {
    showInfo(t.item); osd(String(t.item.n).padStart(2, '0'), t.item.name); setPreview(t.item);
    if (!quiet) noiseBurst(0.55, 0.28);
    // a telinha escolhida "pré-seleciona": anima o brilho do foco
    t.pop = 1;
  }
  return changed;
}
function nav(dir) {
  if (S.state === 'playing') return zap(dir);
  if (S.state !== 'on') return;
  sfx.nav(); setSel(S.ring, S.sel[S.ring] + dir);
}
function setRing(r) {
  if (S.state !== 'on') return;
  r = ((r % RINGS.length) + RINGS.length) % RINGS.length; if (r === S.ring) return;
  sfx.nav();
  const list = ringItems[r], N = list.length; let best = 0, bd = 9;
  for (let k = 0; k < N; k++) { const d = Math.abs(wrap(k / N * TWO_PI + S.rot[r] - SLOT)); if (d < bd) { bd = d; best = k; } }
  setSel(r, best);
}
function tune(n) {
  const it = ITEMS[n - 1]; if (!it) { toast(`Canal ${String(n).padStart(2, '0')} indisponível`); sfx.beep(180, 0.2, 'sawtooth', 0.1); return false; }
  const r = it.ring, k = ringItems[r].findIndex((t) => t.item === it);
  if (S.state === 'playing') { S.sel[r] = k; S.ring = r; zapTo(it); return true; }
  setSel(r, k); return true;
}
function chStep(dir) {
  const cur = S.state === 'playing' ? S.playItem : currentTile().item;
  let n = cur.n + dir; if (n < 1) n = ITEMS.length; if (n > ITEMS.length) n = 1;
  sfx.nav(); tune(n);
}
function typeDigit(d) {
  if (S.state !== 'on' && S.state !== 'playing') return;
  S.digits = (S.digits + d).slice(0, 2); clearTimeout(S.digitsT);
  osd(S.digits.padEnd(2, '–'), 'Digite o canal (01–' + ITEMS.length + ')');
  const commit = () => { const n = parseInt(S.digits, 10); S.digits = ''; if (n >= 1) tune(n); else { toast('Canal indisponível'); } };
  if (S.digits.length >= 2) S.digitsT = setTimeout(commit, 350); else S.digitsT = setTimeout(commit, 1500);
}

// ------------------------------------------------------------------ ligar / desligar
function powerOn() {
  if (S.state !== 'off') return;
  S.state = 'booting'; sfx.power(true); pulse();
  el.start.classList.add('out'); el.powerHint.classList.remove('show');
  setTimeout(() => (el.start.hidden = true), 650);
  el.hud.hidden = false;
  tiles.forEach((t) => { t.mesh.visible = true; });
  gsap.fromTo(S, { collapse: 1 }, { collapse: 0, duration: 0.55, ease: 'expo.out' });
  gsap.fromTo(ovMat.uniforms.uFlash, { value: 0.35 }, { value: 0, duration: 0.6 });
  gsap.to(S, { on: 1, duration: 1.5, ease: 'power2.out' });
  gsap.to(S, { offShift: 0, shiftX: SHIFT_ON, duration: 1.7, ease: 'power3.inOut' });
  noiseBurst(0.9, 0.7, true);
  tiles.forEach((t, i) => gsap.fromTo(t, { appear: 0 }, { appear: 1, duration: 1.1, delay: 0.3 + (t.ring * 0.18) + t.k * 0.045, ease: 'back.out(1.3)' }));
  gsap.delayedCall(1.9, () => { if (S.state === 'booting') { S.state = 'on'; } });
  S.ring = 0; S.sel = [0, 0, 0]; S.rot = [0, 0, 0];
  const t0 = ringItems[0][0]; setPreview(t0.item, true);
  gsap.delayedCall(1.0, () => { if (S.state === 'booting' || S.state === 'on') { showInfo(currentTile().item, false); osd('01', t0.item.name); } });
  gsap.delayedCall(1.3, () => { if (S.state === 'booting' || S.state === 'on') { el.rings.classList.add('show'); el.hints.classList.add('show'); } });
  S.lastAct = S.time;
}
function powerOff() {
  if (S.state === 'off' || S.state === 'booting' || S.state === 'shutting') return;
  const wasPlaying = S.state === 'playing' || S.state === 'entering';
  S.state = 'shutting'; sfx.power(false);
  hidePlayer(true); document.body.classList.remove('playing');
  el.info.classList.remove('show'); el.rings.classList.remove('show'); el.hints.classList.remove('show'); el.osd.classList.remove('show'); el.vol.classList.remove('show');
  const tl = gsap.timeline();
  tl.to(S, { collapse: 1, duration: 0.55, ease: 'power3.in' });
  tl.add(() => {
    S.on = 0; S.tv = 0; S.flat = 0; S.camZ = BASE_Z; S.playItem = null; S.offShift = 1.15; S.shiftX = 0; W.setOn(0); S.prev = 0;
    tiles.forEach((t) => { t.appear = 0; t.sel = 0; });
    gsap.killTweensOf(S, 'on');
  });
  tl.to(S, { collapse: 0, duration: 0.5, ease: 'power2.out' }, '+=0.15');
  tl.add(() => { S.state = 'off'; el.hud.hidden = true; el.start.hidden = false; requestAnimationFrame(() => el.start.classList.remove('out')); el.powerHint.classList.add('show'); });
}

// ------------------------------------------------------------------ player (a atração passa no mundo)
let mediaTexA = null;
const mediaCache = {};
function mediaFor(it) { return mediaCache[it.id] || (mediaCache[it.id] = makeMediaTexture(it._img)); }
function setPlayItem(it) {
  S.playItem = it; S.playT = 0;
  const tex = mediaFor(it);
  W.gu.uTexB.value = prevItem ? mediaFor(prevItem) : tex;
  W.gu.uTexA.value = tex; prevItem = it; S.mix = 1; gsap.killTweensOf(S, 'mix'); gsap.to(S, { mix: 0, duration: 0.4 });
  el.plTitle.textContent = it.kind === 'canal' ? it.program : it.name;
  el.plSub.textContent = it.kind === 'canal' ? `${it.name}${it.episode ? ' · ' + it.episode : ''}` : it.genre;
  el.plChips.innerHTML = chipsFor(it);
  el.plChno.textContent = String(it.n).padStart(2, '0'); el.plChlogo.src = 'img/' + it.logo; el.plChlogo.alt = it.name;
  el.plTime.className = it.live ? 'live' : ''; el.plTime.textContent = it.live ? 'AO VIVO' : '00:00 · prévia';
  el.plFill.style.width = it.live ? '100%' : '0'; el.plKnob.style.left = it.live ? '100%' : '0';
  el.cc.textContent = it.live ? `No ar agora: ${it.program}` : it.name;
  el.cc.classList.toggle('show', S.cc);
}
function play() {
  if (S.state !== 'on') return;
  const t = currentTile(); const it = t.item;
  document.body.classList.add('playing');
  S.state = 'entering'; S.paused = false; sfx.ok(); remote.ledFlash = 1; pulse();
  setPlayItem(it);
  el.info.classList.remove('show'); el.rings.classList.remove('show'); el.hints.classList.remove('show');
  noiseBurst(0.95, 0.55);
  const tl = gsap.timeline();
  tl.to(S, { tv: 1, duration: 0.65, ease: 'power2.out' }, 0.05);
  tl.to(S, { heroAmt: 0, duration: 0.5 }, 0);
  tiles.forEach((tt, i) => tl.to(tt, { appear: 0, duration: 0.55, ease: 'power2.in' }, tt === t ? 0.1 : 0.0 + (i % 7) * 0.02));
  tl.to(S, { camZ: 3.7, flat: 1, shiftX: 0, duration: 2.0, ease: 'power3.inOut' }, 0.45);
  tl.to(S, { held: 0, duration: 1.2 }, 0.6);
  tl.add(() => { S.state = 'playing'; showPlayer(); noiseBurst(0.4, 0.3); }, 2.2);
}
function showPlayer() { el.player.hidden = false; requestAnimationFrame(() => el.player.classList.add('show')); wakePlayer(); }
function hidePlayer(instant) {
  el.player.classList.remove('show'); el.player.classList.remove('idle');
  if (instant) el.player.hidden = true; else setTimeout(() => { if (!el.player.classList.contains('show')) el.player.hidden = true; }, 520);
}
function stop() {
  if (S.state !== 'playing') return;
  document.body.classList.remove('playing');
  S.state = 'leaving'; sfx.back(); hidePlayer(); noiseBurst(0.6, 0.4);
  const cur = S.playItem;
  tiles.forEach((tt) => { tt.mesh.visible = true; });
  const tl = gsap.timeline();
  tl.to(S, { flat: 0, camZ: 15.2, duration: 1.7, ease: 'power3.inOut' }, 0);
  tl.to(S, { tv: 0, duration: 0.8, ease: 'power2.inOut' }, 1.1);
  tiles.forEach((tt) => tl.to(tt, { appear: 1, duration: 0.9, ease: 'back.out(1.2)' }, 0.9 + tt.ring * 0.1 + tt.k * 0.02));
  tl.add(() => {
    S.state = 'on'; showInfo(currentTile().item, false); el.rings.classList.add('show'); el.hints.classList.add('show');
    osd(String(cur.n).padStart(2, '0'), cur.name);
  }, 2.2);
}
function zapTo(it) { noiseBurst(0.95, 0.4); setPlayItem(it); }
function zap(dir) {
  let n = S.playItem.n + dir; if (n < 1) n = ITEMS.length; if (n > ITEMS.length) n = 1;
  const it = ITEMS[n - 1]; S.ring = it.ring; S.sel[it.ring] = ringItems[it.ring].findIndex((t) => t.item === it);
  sfx.nav(); zapTo(it); osd(String(n).padStart(2, '0'), it.name);
}
let idleT;
function wakePlayer() { el.player.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (S.state === 'playing') el.player.classList.add('idle'); }, 3600); }

// ------------------------------------------------------------------ comandos do controle
function setVol(v) { S.vol = Math.max(0, Math.min(100, v)); if (S.vol > 0) S.muted = false; el.plVol.value = S.vol; sfx.setVol(S.vol / 100 * 0.9); showVol(); }
function handle(id) {
  S.lastAct = S.time; remote.ledFlash = 1; pulse();
  if (id !== 'power') sfx.click();
  if (id === 'power') { S.state === 'off' ? powerOn() : powerOff(); return; }
  if (S.state === 'off') { toast('A TV está desligada — aperte o botão vermelho'); return; }
  if (S.state === 'booting' || S.state === 'entering' || S.state === 'leaving' || S.state === 'shutting') return;
  const playing = S.state === 'playing';
  if (playing) wakePlayer();
  switch (id) {
    case 'left': nav(-1); break;
    case 'right': nav(1); break;
    case 'up': playing ? setVol(S.vol + 5) : setRing(S.ring - 1); break;
    case 'down': playing ? setVol(S.vol - 5) : setRing(S.ring + 1); break;
    case 'ok': if (playing) togglePause(); else { sfx.ok(); play(); } break;
    case 'back': if (playing) stop(); else toast('Você já está no mundo — OK para assistir'); break;
    case 'home': if (playing) stop(); else { S.sel = [0, 0, 0]; setSel(0, 0); } break;
    case 'gp': if (playing) stop(); else { tune(1); } break;
    case 'info': if (playing) { wakePlayer(); } else toggleMore(); break;
    case 'chup': chStep(1); break;
    case 'chdown': chStep(-1); break;
    case 'volup': setVol(S.vol + 5); break;
    case 'voldown': setVol(S.vol - 5); break;
    case 'mute': S.muted = !S.muted; showVol(); break;
    case 'guide': S.spinBoost = 1; toast('Guia: girando as órbitas'); break;
    case 'dash': toast('Digite o número do canal'); break;
    case 'del': S.digits = S.digits.slice(0, -1); if (S.digits) osd(S.digits.padEnd(2, '–'), ''); break;
    default: if (/^n\d$/.test(id)) typeDigit(id[1]);
  }
}
function togglePause() { S.paused = !S.paused; el.plPlay.innerHTML = S.paused ? '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>' : '<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/>'; }
function toggleMore() { S.more = !S.more; el.more.hidden = !S.more; $('#btn-more').textContent = S.more ? 'Menos informações' : 'Mais informações'; }

// ------------------------------------------------------------------ entrada: teclado
const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', PageUp: 'chup', PageDown: 'chdown', KeyP: 'power', KeyM: 'mute', KeyH: 'home', KeyI: 'info', KeyG: 'guide', Equal: 'volup', NumpadAdd: 'volup', Minus: 'voldown', NumpadSubtract: 'voldown' };
addEventListener('keydown', (e) => {
  if (S.state === 'splash') return;
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && !['Escape', 'Enter'].includes(e.key)) return;
  let id = KEYMAP[e.key] || KEYMAP[e.code];
  if (/^[0-9]$/.test(e.key)) id = 'n' + e.key;
  if (!id) return;
  if (e.key === ' ' || e.key.startsWith('Arrow') || e.key === 'Backspace') e.preventDefault();
  if (e.repeat && !/^(left|right|up|down|volup|voldown|chup|chdown)$/.test(id)) return;
  if (S.state === 'off' && id === 'ok') id = 'power';
  remote.flash(id); S.held = 1;
  handle(id);
});

// ------------------------------------------------------------------ entrada: ponteiro (3D)
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
function setNdc(e) { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); }
function pick() {
  ray.setFromCamera(ndc, camera);
  camera.updateMatrixWorld();
  const hits = ray.intersectObjects(remote.pickables, false);
  if (hits.length) return { type: 'btn', id: hits[0].object.userData.btn, dist: hits[0].distance };
  const bodyHit = ray.intersectObject(remote.bodyMesh, false);
  if (bodyHit.length) return { type: 'body', dist: bodyHit[0].distance };
  if (S.state === 'on') {
    const meshes = []; for (const t of tiles) if (t.mesh.visible && t.appear > 0.6) meshes.push(t.mesh);
    const th = ray.intersectObjects(meshes, false);
    for (const h of th) { const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(ray.ray.direction) < 0) return { type: 'tile', item: h.object.userData.item }; }
  }
  return null;
}
let repT, repI;
canvas.addEventListener('pointermove', (e) => {
  setNdc(e); S.mx = ndc.x; S.my = ndc.y; S.lastAct = Math.max(S.lastAct, S.time - 1.5);
  if (S.state === 'playing') wakePlayer();
  if (S.drag) {
    const d = Math.max(0.5, Math.min(1, (S.camZ - GLOBE_R) * 0.72 / 5.55)) * 5.55;
    const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d, hw = hh * camera.aspect;
    S.rpx = THREE.MathUtils.clamp(S.drag.ox + (e.clientX - S.drag.x) / innerWidth * 2 * hw, -hw * 0.8, hw * 0.8);
    S.rpy = THREE.MathUtils.clamp(S.drag.oy - (e.clientY - S.drag.y) / innerHeight * 2 * hh, -0.9, hh * 1.25);
    S.rdYaw = THREE.MathUtils.clamp((e.clientX - S.drag.x) * 0.0015, -0.25, 0.25);
    S.held = 1; S.lastAct = S.time;
    return;
  }
  const p = pick();
  S.hoverBtn = p && p.type === 'btn' ? p.id : null; remote.setHover(S.hoverBtn);
  S.hoverTile = p && p.type === 'tile' ? p.item : null;
  canvas.style.cursor = p && (p.type === 'btn' || p.type === 'tile') ? 'pointer' : p && p.type === 'body' ? 'grab' : 'default';
  if (p && p.type !== 'tile' && p.type) S.held = 1;
});
canvas.addEventListener('pointerdown', (e) => {
  if (S.state === 'splash') return;
  canvas.setPointerCapture(e.pointerId); setNdc(e); S.ptrDown = true;
  const p = pick();
  if (p && p.type === 'btn') {
    remote.press(p.id, true); S.held = 1; handle(p.id);
    if (/^(left|right|up|down|volup|voldown|chup|chdown)$/.test(p.id)) {
      repT = setTimeout(() => { repI = setInterval(() => handle(p.id), 150); }, 420);
    }
    S.activeBtn = p.id;
  } else if (p && p.type === 'body') {
    S.drag = { x: e.clientX, y: e.clientY, ox: S.rpx, oy: S.rpy }; canvas.style.cursor = 'grabbing'; S.held = 1;
  } else if (p && p.type === 'tile') {
    const same = currentTile().item === p.item;
    if (same) { remote.flash('ok'); handle('ok'); } else { tune(p.item.n); }
  } else if (S.state === 'playing') wakePlayer();
});
function release() {
  clearTimeout(repT); clearInterval(repI);
  if (S.activeBtn) { remote.press(S.activeBtn, false); S.activeBtn = null; }
  if (S.drag) { S.drag = null; gsap.to(S, { rdYaw: 0, rdPitch: 0, duration: 1.2, ease: 'elastic.out(1,0.6)' }); canvas.style.cursor = 'default'; }
  S.ptrDown = false;
}
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', () => { S.hoverBtn = null; remote.setHover(null); S.hoverTile = null; });

// botões HTML
$('#btn-start').onclick = () => { remote.flash('power'); handle('power'); };
$('#btn-watch').onclick = () => { remote.flash('ok'); handle('ok'); };
$('#btn-more').onclick = () => toggleMore();
$('#btn-power').onclick = () => { remote.flash('power'); handle('power'); };
$('#pl-back').onclick = () => { remote.flash('back'); stop(); };
$('#pl-play').onclick = () => togglePause();
$('#pl-chm').onclick = () => zap(-1); $('#pl-chp').onclick = () => zap(1);
$('#pl-mute').onclick = () => { S.muted = !S.muted; showVol(); };
$('#pl-vol').oninput = (e) => setVol(+e.target.value);
$('#pl-cc').onclick = () => { S.cc = !S.cc; $('#pl-cc').setAttribute('aria-pressed', S.cc); el.cc.classList.toggle('show', S.cc); };
el.sndBtn.onclick = () => {
  const v = !sfx.on; sfx.setOn(v); el.sndBtn.setAttribute('aria-pressed', v); el.sndLabel.textContent = v ? 'Som ligado' : 'Som desligado';
};
addEventListener('pointermove', () => { if (S.state === 'playing') wakePlayer(); });

// ------------------------------------------------------------------ loop
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
const _hq = new THREE.Quaternion(), _hp = new THREE.Vector3(), _e = new THREE.Euler();
const HERO = { ndcX: 0.2, ndcY: 0.54, depth: 6.6, scale: 1.04 };
const _hp2 = new THREE.Vector3();
const ease = (x) => x * x * (3 - 2 * x);
const fpsEl = $('#fps'); let fpsAcc = 0, fpsN = 0, fpsT = 0;
const stats = { frames: 0, slow: 0, ema: 16.7, cool: 0, fast: 0 };
let last = performance.now();

function updateTiles(dt, t) {
  camera.updateMatrixWorld();
  W.rings.forEach((r) => r.group.updateMatrixWorld(true));
  // anéis
  const selT = S.state === 'on' || S.state === 'booting' ? currentTile() : null;
  for (let r = 0; r < 3; r++) {
    const N = ringItems[r].length, active = r === S.ring && (S.state === 'on' || S.state === 'booting');
    if (active) {
      const target = SLOT - (S.sel[r] / N) * TWO_PI; const diff = wrap(target - S.rot[r]);
      S.rot[r] += diff * (1 - Math.exp(-dt * 4.6)) + S.spinBoost * dt * 3.2 * (r % 2 ? -1 : 1);
    } else S.rot[r] += (S.spin[r] + S.spinBoost * 0.9 * (r % 2 ? -1 : 1)) * dt;
  }
  S.spinBoost *= Math.exp(-dt * 1.4);
  _e.set(0.02, -0.06, 0); _q.setFromEuler(_e); _hq.copy(camera.quaternion).multiply(_q);
  const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * HERO.depth, hw = hh * camera.aspect;
  _hp2.set(HERO.ndcX * hw, HERO.ndcY * hh, -HERO.depth).applyMatrix4(camera.matrixWorld);
  for (const tl of tiles) {
    const ring = W.rings[tl.ring], def = RING_DEFS[tl.ring], N = ringItems[tl.ring].length;
    const th = tl.k / N * TWO_PI + S.rot[tl.ring];
    _v.set(Math.sin(th) * def.R, 0, Math.cos(th) * def.R);
    _v.y += Math.sin(t * 0.6 + tl.k * 1.7) * 0.06;
    _v.applyMatrix4(ring.group.matrixWorld);
    ring.group.getWorldQuaternion(_q2); _q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, th); _q2.multiply(_q);
    const isSel = selT === tl;
    tl.sel += ((isSel ? 1 : 0) - tl.sel) * (1 - Math.exp(-dt * 6));
    tl.hover += (((S.hoverTile === tl.item) ? 1 : 0) - tl.hover) * (1 - Math.exp(-dt * 10));
    const e = ease(Math.min(1, tl.sel));
    // aparecer saindo do centro do mundo
    const ap = Math.max(0, tl.appear);
    _v.multiplyScalar(ap);
    const pos = tl.mesh.position;
    pos.copy(_v).lerp(_hp2, e);
    tl.mesh.quaternion.copy(_q2).slerp(_hq, e);
    const sc = ((0.001 + ap) * TILE_SCALE * (1 - e) + HERO.scale * e * Math.min(1, ap * 1.2)) * (1 + tl.hover * 0.06);
    tl.mesh.scale.setScalar(Math.max(0.0001, sc));
    tl.pop = (tl.pop || 0) * Math.exp(-dt * 3);
    const u = tl.mat.uniforms;
    u.uSel.value = e; u.uHover.value = tl.hover; u.uOn.value = Math.min(1, ap * 1.4);
    u.uDim.value = THREE.MathUtils.lerp(tl.ring === S.ring ? 0.92 : 0.7, 1.12, e);
    u.uNoise.value = isSel ? S.noise : 0; u.uTime.value = t;
    const front = tl.sel > 0.02; tl.mesh.renderOrder = front ? 100 : 0; if (tl.mat.depthTest !== !front) tl.mat.depthTest = !front;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dtms = now - last; last = now; const dt = Math.min(0.05, dtms / 1000); S.time += dt; const t = S.time;
  // qualidade adaptativa
  stats.frames++; stats.ema += (dtms - stats.ema) * 0.06;
  if (stats.frames > 90) {
    if (stats.ema > 19.5) { stats.cool++; stats.fast = 0; } else if (stats.ema < 14.2) { stats.fast++; stats.cool = 0; } else { stats.cool = 0; stats.fast = 0; }
    if (stats.cool > 40 && PR > 1) { PR = Math.max(1, PR * 0.85); resize(); stats.cool = 0; stats.frames = 60; }
    if (stats.fast > 300 && PR < PR_MAX) { PR = Math.min(PR_MAX, PR * 1.12); resize(); stats.fast = 0; stats.frames = 60; }
  }

  // parallax do mouse
  S.smx += (S.mx - S.smx) * (1 - Math.exp(-dt * 3)); S.smy += (S.my - S.smy) * (1 - Math.exp(-dt * 3));
  const par = 1 - S.flat;
  camera.position.set(S.smx * 0.9 * par - S.shiftX, 1.1 * par + S.smy * 0.45 * par, S.camZ);
  camera.lookAt(-S.shiftX, 0.1 * par + S.offShift, 0);

  // mundo
  W.world.updateMatrixWorld(true);
  W.setOn(S.on);
  W.update(t, dt, camera, PR);
  W.globe.rotation.y += dt * (S.state === 'playing' ? 0 : 0.045 * (0.3 + S.on));
  W.gu.uTv.value = S.tv; W.gu.uFlat.value = S.flat; W.gu.uNoise.value = S.noise; W.gu.uPrev.value = S.prev; W.gu.uMixAB.value = S.mix;
  W.gu.uPulse.value = S.pulse; W.gu.uSel.value = S.heroAmt;
  for (let r = 0; r < 3; r++) W.rings[r].tube.material.uniforms.uSel.value = r === S.ring && S.state === 'on' ? 1 : 0.0;
  if (S.tv > 0.01 || S.prev > 0.01) {
    if (!S.paused) S.playT += dt;
    const pt = S.playT, kx = S.smx * 0.01, ky = S.smy * 0.007;
    const sc = 1.07 + 0.05 * Math.sin(pt / 7.5);
    W.gu.uKBA.value.set(0.012 * Math.sin(pt / 6.1) + kx, 0.008 * Math.cos(pt / 8.3) + ky, sc, 0);
    const it = S.playItem;
    if (it && !it.live && S.state === 'playing') {
      const dur = 40, p = (S.playT % dur) / dur; el.plFill.style.width = (p * 100).toFixed(2) + '%'; el.plKnob.style.left = (p * 100).toFixed(2) + '%';
      const s = Math.floor(S.playT % dur); el.plTime.textContent = `00:${String(s).padStart(2, '0')} · prévia ilustrativa`;
    }
  }
  updateTiles(dt, t);

  // controle: pose segurar / repouso / espiar
  const hov = S.hoverBtn || S.drag ? 1 : 0;
  let heldT;
  if (S.state === 'playing' || S.state === 'entering') heldT = (hov || S.my < -0.62) ? 0.9 : 0.0;
  else heldT = (hov || S.my < -0.12 || t - S.lastAct < 2.6 || S.state === 'off' || Math.abs(S.rpx) + Math.abs(S.rpy) > 0.02) ? 1 : 0.7;
  if (S.state === 'leaving') heldT = 0.4;
  S.held += (heldT - S.held) * (1 - Math.exp(-dt * 3.2));
  const h = S.held, rg = remote.group;
  const rz = THREE.MathUtils.lerp(-6.0, -5.55, h);
  const zf = Math.min(1, Math.max(0.14, (S.camZ - GLOBE_R) * 0.72 / 5.55));   // aproxima o controle da câmera quando a câmera entra no mundo
  const dragged = Math.abs(S.rpx) + Math.abs(S.rpy) > 0.02;
  rg.position.set((S.smx * 0.12 + S.rpx) * zf, (THREE.MathUtils.lerp(THREE.MathUtils.lerp(-0.7, -3.15, S.tv), -0.45, h) + S.rpy + Math.sin(t * 1.1) * 0.018 * h) * zf, rz * zf);
  rg.scale.setScalar(THREE.MathUtils.lerp(0.54, 0.55, h) * zf);
  rg.rotation.set(THREE.MathUtils.lerp(-0.62, -0.84, h) + S.rdPitch - S.smy * 0.05, S.rdYaw + S.smx * 0.16 + 0.1 * (1 - h), -0.07 + S.smx * 0.05, 'XYZ');
  remote.update(dt);

  // tela inicial: aponta o botão power
  if (S.state === 'off') {
    remote.worldPos('power', _v); _v.project(camera);
    el.powerHint.style.left = ((_v.x * 0.5 + 0.5) * innerWidth) + 'px'; el.powerHint.style.top = ((-_v.y * 0.5 + 0.5) * innerHeight) + 'px';
  }

  ovMat.uniforms.uTime.value = t; ovMat.uniforms.uNoise.value = S.gnoise * 0.7; ovMat.uniforms.uCollapse.value = S.collapse;
  ovMat.uniforms.uVig.value = S.tv > 0.5 ? 0.18 : 0.45;

  renderer.info.reset();
  composer.render(dt);
  renderer.autoClear = false; renderer.render(ovScene, ovCam); renderer.autoClear = true;

  if (Q.has('fps')) {
    fpsAcc += dtms; fpsN++; fpsT += dtms;
    if (fpsT > 500) { fpsEl.hidden = false; fpsEl.textContent = `${(fpsAcc / fpsN).toFixed(1)} ms  ${(1000 / (fpsAcc / fpsN)).toFixed(0)} fps  PR ${PR.toFixed(2)}  calls ${renderer.info.render.calls}`; fpsAcc = fpsN = fpsT = 0; }
  }
}

// ------------------------------------------------------------------ boot
async function boot() {
  resize();
  const t0 = performance.now();
  await Promise.all([document.fonts.load('700 20px Inter'), document.fonts.load('500 20px Inter')]);
  tiles = await buildTiles(ITEMS);
  tiles.forEach((t) => {
    t.k = ringItems[t.ring].length; ringItems[t.ring].push(t); tileById[t.item.id] = t; scene.add(t.mesh);
  });
  // controle: o logo do botão precisa do path -> reconstruir rótulo do pill já foi feito pós loadLogoPath (buildRemote chamado antes)
  // aquece o raster do CSS (cada tipo de selo/botão é pintado uma vez, quase invisível) para evitar engasgo na primeira exibição
  const warm = document.createElement('div'); warm.id = 'warm';
  warm.innerHTML = `<div class="chips">${chipsFor({ live: true, access: 'sub', rating: 'A14', badge: '4K' })}${chipsFor({ live: false, kind: 'série', access: 'free', rating: '18' })}${chipsFor({ live: false, kind: 'novela', access: 'ads', rating: '12' })}${['L', '10', '16', 'A12'].map(ratingBadge).join('')}</div>
    <h1 style="font:700 2.35rem Inter;text-shadow:0 2px 24px #000">Aa</h1><div class="i-actions"><span class="btn btn-primary">Aa</span><span class="btn btn-ghost">Aa</span></div><img src="img/${ITEMS[0].logo}" alt="">`;
  document.body.appendChild(warm);
  ITEMS.forEach((it) => { const im = new Image(); im.decoding = 'sync'; im.src = 'img/' + it.logo; warm.appendChild(im); });
  // pré-compila shaders e sobe texturas durante o splash
  tiles.forEach((t) => { t.mesh.visible = true; t.mesh.scale.setScalar(0.001); renderer.initTexture(t.tex); });
  for (const it of ITEMS) mediaFor(it);
  tiles.forEach((t) => renderer.initTexture(mediaCache[t.item.id]));
  renderer.compile(scene, camera);
  tiles.forEach((t) => { t.appear = 0; }); // continuam visíveis (escala ~0, alpha 0): garante que o ANGLE finalize os programas antes do 'ligar'
  last = performance.now(); requestAnimationFrame(frame);
  const wait = Math.max(0, 2750 - (performance.now() - t0));
  setTimeout(() => {
    el.splash.classList.add('out');
    setTimeout(() => (el.splash.hidden = true), 600);
    S.state = 'off'; el.start.hidden = false; el.powerHint.classList.add('show');
    ovMat.uniforms.uCollapse.value = 0; S.collapse = 0;
    S.lastAct = S.time; window.__gp.ready = true;
  }, wait);
  if (Q.has('skip')) { setTimeout(() => { if (S.state === 'off') powerOn(); }, wait + 400); }
}
S.collapse = 0; S.offShift = 1.15; S.shiftX = 0; S.prev = 0; S.mix = 0; S.gnoise = 0;
Object.assign(window.__gp, { mediaFor, handle, remote, tune, play, stop, powerOn, powerOff, camera, renderer, W, S, tiles: () => tiles, flash: (id) => { remote.flash(id); handle(id); }, stats });
boot();
