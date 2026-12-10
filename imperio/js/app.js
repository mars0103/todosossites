// Fluxo do site: splash, escolha da ideia, personalização, fabricação interativa e revelação.
import { initCore, core, T, makeGold, setFinish, GOLD, GEMS, makeSparks, makeBench, blob, clamp01, lerp } from './core.js';
import { PIECES, LINK, buildBust, buildBox, neckCurve, neckNormal, chainAlong, buildRing, buildPendant, buildTag, bustR } from './pieces.js';
import * as ST from './stations.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const Q = new URLSearchParams(location.search);
const V = (x, y, z) => new T.Vector3(x, y, z);

export const state = { piece: 'corrente', gold: 'amarelo', size: 1, stone: null, engraving: '' };
const app = { screen: 'splash', ready: false };
window.__imp = app;

// ---------------------------------------------------------------- 3D base
initCore($('#gl'));
const { scene, camera, renderer, composer, bgMat } = core;
const sparks = makeSparks(700); scene.add(sparks.obj);
const bench = makeBench(70); scene.add(bench);
const floorMat = new T.MeshPhysicalMaterial({ color: 0x040405, roughness: 0.9, metalness: 0, envMapIntensity: 0.1, transparent: true, alphaMap: bench.material.alphaMap });
const floor = new T.Mesh(bench.geometry, floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
new T.TextureLoader().load('img/damask.jpg', t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; bgMat.uniforms.uTex.value = t; });

const camPos = V(0, 18, 40), camLook = V(0, 14, 0), par = { x: 0, y: 0, tx: 0, ty: 0, amt: 1 };
const view = { shift: 0 };
const ray = new T.Raycaster(); const ndc = new T.Vector2();

// ---------------------------------------------------------------- expositor (vitrine)
let display = null;
function buildDisplay(st) {
  const g = new T.Group(); const mat = makeGold(st.gold); setFinish(mat, 1);
  const P = PIECES[st.piece]; const spin = new T.Group(); g.add(spin);
  let focus, cam;
  if (st.piece === 'corrente' || st.piece === 'pingente') {
    // sem busto: colar em "manequim invisível", como foto de catálogo
    if (st.piece === 'corrente') {
      const d = LINK[st.size];
      const cv = neckCurve(18.4, 7.2, d.W * 0.5 + 0.02);
      spin.add(chainAlong(cv, d, mat, { closed: true, normalFn: neckNormal }));
      focus = V(0, 14.4, 4); cam = V(0, 16.2, 31);
    } else {
      const d = { L: 0.24, W: 0.15, r: 0.028 };
      const cv = neckCurve(18.6, 6.4, 0.08);
      spin.add(chainAlong(cv, d, mat, { closed: true, normalFn: neckNormal }));
      const pd = buildPendant(st, mat); const H = pd.userData.H;
      const p0 = cv.getPointAt(0);
      const yc = p0.y - H / 2 - 0.28 * H / 2.4 - 0.06;
      const zc = bustR(yc) * 0.5 + 0.22;
      pd.position.set(0, yc, Math.max(zc, p0.z + 0.05)); pd.rotation.x = 0.16;
      spin.add(pd);
      focus = V(0, 12.8, 5); cam = V(0, 14.4, 24);
    }
  } else if (P.form === 'ring') {
    const box = buildBox('ring'); spin.add(box);
    const ring = buildRing(st, mat); const { ri } = ring.userData;
    ring.position.set(0, 3.1 + ri * 0.42, 0); spin.add(ring);
    if (st.engraving) ring.userData.engMesh.visible = true;
    focus = V(0, 4.7, 0.4); cam = V(0, 8.2, 15.5);
  } else {
    const box = buildBox('long'); spin.add(box);
    const d = LINK[st.size];
    const loopL = 19, r = 2.1, a = (loopL - 2 * Math.PI * r) / 4;
    const tag = buildTag(st, mat, d); const tl = tag.userData.w + 0.7;
    const total = 4 * a + 2 * Math.PI * r; const gap = tl / 2 / total;
    const yb = 2.2 + d.W / 2 * 0.2 + 0.05;
    class Loop extends T.Curve { getPoint(t, o = new T.Vector3()) { let u = (gap + (1 - 2 * gap) * t) * total + a; u %= total; let x, y; if (u < 2 * a) { x = -a + u; y = -r; } else if ((u -= 2 * a) < Math.PI * r) { const f = -Math.PI / 2 + u / r; x = a + Math.cos(f) * r; y = Math.sin(f) * r; } else if ((u -= Math.PI * r) < 2 * a) { x = a - u; y = r; } else { u -= 2 * a; const f = Math.PI / 2 + u / r; x = -a + Math.cos(f) * r; y = Math.sin(f) * r; } return o.set(x * 1.35, yb, -y * 1.0); } }
    spin.add(chainAlong(new Loop(), d, mat, { normalFn: () => V(0, 1, 0) }));
    tag.position.set(0, yb - d.W * 0.2, r + 0.02); tag.rotation.x = -Math.PI / 2 + 0.12; spin.add(tag);
    if (st.engraving) tag.userData.engMesh.visible = true;
    focus = V(0, 4.2, -0.8); cam = V(0, 14.5, 22);
  }
  g.userData = { focus, cam, spin, mat };
  return g;
}
function setDisplay(st) {
  if (display) { scene.remove(display); disposeTree(display); }
  display = buildDisplay(st); scene.add(display);
  display.visible = app.screen !== 'fab';
}
function disposeTree(o) { o.traverse(c => { if (c.geometry && !c.geometry.userData.keep) c.geometry.dispose?.(); }); }

// ---------------------------------------------------------------- telas
const showL = new T.Group(); scene.add(showL);
{ const a = new T.SpotLight(0xbfd0ff, 500, 0, 0.5, 0.9, 2); a.position.set(-14, 22, -16); showL.add(a, a.target); a.target.position.set(0, 10, 0);
  const b = new T.SpotLight(0xffd6a0, 900, 0, 0.5, 0.9, 2); b.position.set(15, 18, -12); showL.add(b, b.target); b.target.position.set(0, 8, 0);
  const c = new T.DirectionalLight(0xffe8cc, 0.5); c.position.set(-6, 10, 20); showL.add(c); }
function showroom(on) {
  core.bloom.threshold = on ? 60 : 1.4; // vitrine sem bloom: brilho só no metal fundido e nas faíscas
  bench.visible = !on; floor.visible = on; showL.visible = on;
  gsap.to(bgMat.uniforms.uDamask, { value: on ? 0.55 : 0, duration: 1 });
  gsap.to(bgMat.uniforms.uBokeh, { value: on ? 0.25 : 1, duration: 1 });
  gsap.to(bgMat.uniforms.uWarm, { value: on ? 0.9 : 0.6, duration: 1 });
}
function frameDisplay(shift, dur = 1.4) {
  const { focus, cam } = display.userData;
  gsap.killTweensOf(camPos); gsap.killTweensOf(camLook); gsap.killTweensOf(view);
  gsap.to(camPos, { x: cam.x, y: cam.y, z: cam.z, duration: dur, ease: 'power3.inOut' });
  gsap.to(camLook, { x: focus.x, y: focus.y, z: focus.z, duration: dur, ease: 'power3.inOut' });
  gsap.to(view, { shift, duration: dur, ease: 'power3.inOut' });
  gsap.to(bgMat.uniforms.uFocus.value, { x: 0.5 + shift, duration: dur });
}
function go(screen) {
  app.screen = screen;
  document.body.dataset.screen = screen;
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + screen));
}

// ---------------------------------------------------------------- escolha
const pieceKeys = Object.keys(PIECES);
function renderPieceList() {
  $('#plist').innerHTML = pieceKeys.map((k, i) => `
    <li><button class="pc${k === state.piece ? ' sel' : ''}" data-k="${k}" type="button">
      <span class="pc-n">0${i + 1}</span><span class="pc-t"><b>${PIECES[k].name}</b><em>${PIECES[k].tag}</em></span><span class="pc-a" aria-hidden="true"></span>
    </button></li>`).join('');
  $$('.pc').forEach(b => b.addEventListener('click', () => pickPiece(b.dataset.k)));
}
function pickPiece(k) {
  if (k === state.piece && display) return;
  state.piece = k; state.size = PIECES[k].sizeDef; state.stone = PIECES[k].stone === 'required' ? (state.stone || 'diamante') : null;
  $$('.pc').forEach(b => b.classList.toggle('sel', b.dataset.k === k));
  crossfade(() => { setDisplay(state); frameDisplay(app.screen === 'select' ? 0.17 : -0.15, 0.01); });
}
function crossfade(fn) {
  const c = $('#fade'); gsap.to(c, { opacity: 1, duration: 0.22, onComplete: () => { fn(); gsap.to(c, { opacity: 0, duration: 0.5, delay: 0.05 }); } });
}

// ---------------------------------------------------------------- personalização
function renderCustom() {
  const P = PIECES[state.piece];
  $('#c-name').textContent = P.name;
  $('#c-tag').textContent = P.tag;
  $('#o-gold').innerHTML = Object.entries(GOLD).map(([k, g]) => `<button type="button" class="sw${state.gold === k ? ' sel' : ''}" data-v="${k}" aria-pressed="${state.gold === k}"><i style="background:linear-gradient(135deg,${g.sw[0]},${g.sw[1]} 50%,${g.sw[2]})"></i><span>${g.name.replace(' 18k', '')}</span></button>`).join('');
  $('#l-size').textContent = P.sizeLabel;
  $('#o-size').innerHTML = P.sizes.map((s, i) => `<button type="button" class="seg${state.size === i ? ' sel' : ''}" data-v="${i}" aria-pressed="${state.size === i}">${s}</button>`).join('');
  $('#g-stone').hidden = !P.stone;
  if (P.stone) {
    const opts = (P.stone === 'optional' ? [['', 'Sem pedra', 'transparent']] : []).concat(Object.entries(GEMS).map(([k, g]) => [k, g.name, g.sw]));
    $('#o-stone').innerHTML = opts.map(([k, n, c]) => `<button type="button" class="sw gem${(state.stone || '') === k ? ' sel' : ''}" data-v="${k}" aria-pressed="${(state.stone || '') === k}"><i class="${k ? '' : 'none'}" style="background:${k ? `radial-gradient(circle at 35% 30%,#fff 0 8%,${c} 40%,#000 120%)` : 'none'}"></i><span>${n}</span></button>`).join('');
  }
  $('#eng-where').textContent = 'Gravado ' + P.engraveWhere;
  $('#eng').value = state.engraving;
  $('#eng-n').textContent = `${state.engraving.length}/16`;
  $('#c-weight').textContent = '≈ ' + P.grams[state.size].toLocaleString('pt-BR') + ' g de ouro 18k';
  $$('#o-gold .sw').forEach(b => b.onclick = () => { state.gold = b.dataset.v; renderCustom(); rebuild(); });
  $$('#o-size .seg').forEach(b => b.onclick = () => { state.size = +b.dataset.v; renderCustom(); rebuild(); });
  $$('#o-stone .sw').forEach(b => b.onclick = () => { state.stone = b.dataset.v || null; renderCustom(); rebuild(); });
}
let rbT = 0;
function rebuild() { clearTimeout(rbT); rbT = setTimeout(() => { const r = display ? display.userData.spin.rotation.y : 0; setDisplay(state); display.userData.spin.rotation.y = r; }, 60); }
$('#eng').addEventListener('input', e => {
  state.engraving = e.target.value.replace(/[^\p{L}\p{N} .,&♥+'-]/gu, '').slice(0, 16);
  e.target.value = state.engraving; $('#eng-n').textContent = `${state.engraving.length}/16`; rebuild();
});

// ---------------------------------------------------------------- textos das etapas
const STEPS = {
  materia: s => ({ t: 'Matéria-prima', x: 'Tudo começa na balança. No ouro 18k, 75% da liga é ouro puro: são 18 partes de ouro em 24. O resto é a liga, que dá cor e dureza.', f: ({ amarelo: 'Ouro amarelo: prata e cobre em partes iguais.', rose: 'Ouro rosé: mais cobre na liga, mais rosado o tom.', branco: 'Ouro branco: paládio e prata clareiam a liga.' })[s.gold] }),
  fundicao: s => ({ t: 'Fundição', x: 'No cadinho, a chama do maçarico leva a liga ao ponto de fusão até tudo virar um só metal. Depois, o ouro líquido é vertido na lingoteira.', f: 'Ouro puro funde a 1.064 °C.' }),
  laminacao: s => ({ t: PIECES[s.piece].form === 'chain' ? 'Laminação e trefilação' : 'Laminação', x: PIECES[s.piece].form === 'chain' ? 'O lingote passa pelos cilindros do laminador de fio. A cada volta da manivela ele fica mais fino e mais longo, até virar o fio dos elos.' : 'O lingote passa entre os cilindros do laminador. A cada volta da manivela ele fica mais fino e mais longo, sem perder um grama.', f: 'Volume constante: o que perde em espessura, ganha em comprimento.' }),
  modelagem: s => {
    const f = PIECES[s.piece].form;
    if (f === 'chain') return { t: 'Modelagem', x: 'O fio é enrolado num mandril oval e cortado em elos. Cada elo é fechado e soldado à mão, um por um.', f: s.piece === 'pulseira' ? 'Uma pulseira média leva cerca de 40 elos.' : 'Uma corrente de 50 cm leva cerca de 80 elos.' };
    if (f === 'ring') return { t: 'Modelagem', x: 'A fita é curvada no tribulê, o cone de aço que define a medida do aro. A junta é soldada e o anel se fecha.', f: 'O aro é conferido no tribulê antes de seguir.' };
    return { t: 'Modelagem', x: 'A chapa é serrada no formato do losango Império. Depois, o aro, os fios e o Λ do símbolo são soldados por cima.', f: 'O desenho nasce da própria marca da casa.' };
  },
  cravacao: s => ({ t: 'Cravação', x: 'A pedra entra no engaste e as garras são fechadas uma a uma sobre a coroa. É a etapa que pede mais precisão de toda a peça.', f: 'Garras firmes, sem cobrir o brilho da pedra.' }),
  acabamento: s => ({ t: 'Acabamento e polimento', x: 'Lixas cada vez mais finas tiram as marcas do trabalho. Na politriz, o ouro ganha o brilho de espelho.' + (s.engraving ? ' Por fim, o laser grava a sua mensagem.' : ''), f: s.gold === 'branco' ? 'O ouro branco recebe banho de ródio no final.' : 'Da lixa 400 ao polimento com pasta.' }),
  final: s => ({ t: 'Refinamento final', x: 'Antes de sair da oficina, cada peça passa pela lupa. Aprovada, recebe o contraste 750, a marca que garante o teor de ouro 18k.', f: '750 = 75% de ouro puro.' }),
};
function stepList() { const l = ['materia', 'fundicao', 'laminacao', 'modelagem']; if (state.stone) l.push('cravacao'); l.push('acabamento', 'final'); return l; }
const MAKERS = { materia: ST.stMateria, fundicao: ST.stFundicao, laminacao: ST.stLaminacao, modelagem: ST.stModelagem, cravacao: ST.stCravacao, acabamento: ST.stAcabamento, final: ST.stFinal };

// ---------------------------------------------------------------- HUD / dicas / avisos
let hudData = null, hudDirty = false;
function hud(d) { hudData = d; hudDirty = true; }
function renderHud() {
  if (!hudDirty) return; hudDirty = false; const d = hudData; const el = $('#hud');
  if (!d) { el.classList.remove('on'); return; }
  el.classList.add('on');
  el.innerHTML = `<p class="h-l">${d.label}</p><p class="h-v${String(d.value).length > 11 ? ' sm' : ''}">${d.value}</p>
    ${d.bar ? `<div class="h-bar">${d.bar.map(([w, c]) => `<i style="width:${Math.max(0, Math.min(100, w))}%;background:${c}"></i>`).join('')}</div>` : ''}
    <dl>${(d.rows || []).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    ${d.foot ? `<p class="h-f">${d.foot}</p>` : ''}`;
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
const ICON = {
  hold: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".5"/></svg>',
  drag: '<svg viewBox="0 0 24 24"><path d="M12 3v18M6 9l6-6 6 6M6 15l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  hotspots: '<svg viewBox="0 0 24 24"><path d="M7 3l11 9-5 1 3 6-2.4 1-3-6-3.6 3.4z" fill="currentColor"/></svg>',
  hover: '<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="2.2"/></svg>',
  auto: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
};

// ---------------------------------------------------------------- fabricação
const fab = { list: [], i: -1, st: null, phase: null, pi: -1, p: 0, busy: false, work: null, mat: null };
const ctx = {
  state, sparks, hud, toast, ray,
  get holding() { return input.hold; }, get dragging() { return input.down && input.moved; },
  get phaseIndex() { return fab.pi; }, get phase() { return fab.phase; }, get active() { return !!fab.phase && !fab.busy; },
  loupe: on => loupe.set(on), shake,
};
function shake() { gsap.fromTo(par, { amt: 1 }, { amt: 1, duration: 0.3 }); const o = { k: 1 }; gsap.to(o, { k: 0, duration: 0.35, onUpdate: () => { camera.position.x += (Math.random() - .5) * 0.04 * o.k; } }); }

function startFab() {
  fab.list = stepList();
  fab.mat = makeGold(state.gold);
  fab.work = ST.buildWork(state, fab.mat);
  Object.assign(ctx, { mat: fab.mat, work: fab.work });
  $('#rail').innerHTML = fab.list.map((k, i) => `<li data-i="${i}"><span>${String(i + 1).padStart(2, '0')}</span><b>${STEPS[k](state).t}</b></li>`).join('');
  go('fab');
  if (display) display.visible = false;
  showroom(false);
  gsap.to(view, { shift: 0.06, duration: 1 }); gsap.to(bgMat.uniforms.uFocus.value, { x: 0.56, duration: 1 });
  runStep(0);
}
function curtain(label, mid) {
  const c = $('#curtain'); $('#cu-n').textContent = label[0]; $('#cu-t').textContent = label[1];
  const tl = gsap.timeline(); fab.tl = tl;
  tl.set(c, { display: 'flex' })
    .fromTo(c, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.55, ease: 'power3.inOut' })
    .fromTo('#curtain .cu-in > *', { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.5, ease: 'power3.out' }, '-=0.2')
    .add(() => { tl.pause(); Promise.resolve(mid()).catch(() => { }).then(() => tl.resume()); })
    .to(c, { clipPath: 'inset(100% 0 0% 0)', duration: 0.7, ease: 'power3.inOut', delay: 0.55 })
    .set(c, { display: 'none' });
  return tl;
}
function runStep(i) {
  fab.busy = true; fab.phase = null; setHint(null);
  const key = fab.list[i];
  curtain([String(i + 1).padStart(2, '0') + ' / ' + String(fab.list.length).padStart(2, '0'), STEPS[key](state).t], () => {
    if (fab.st) { fab.st.exit?.(); scene.remove(fab.st.group); }
    sparks.clear(); hud(null);
    fab.i = i;
    fab.st = MAKERS[key](ctx);
    scene.add(fab.st.group);
    const c0 = fab.st.phases[0].cam;
    camPos.set(...c0.p).add(V(c0.p[0] * 0.15, 1.5, 3)); camLook.set(...c0.t);
    const s = STEPS[key](state);
    $('#sc-n').textContent = String(i + 1).padStart(2, '0'); $('#sc-t').textContent = s.t; $('#sc-x').textContent = s.x; $('#sc-f').textContent = s.f || '';
    $$('#rail li').forEach((li, j) => { li.classList.toggle('done', j < i); li.classList.toggle('cur', j === i); });
    gsap.fromTo('#stepcard > *', { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.7, delay: 0.9, ease: 'power3.out' });
    fab.timer = setTimeout(() => { fab.busy = false; runPhase(0); }, 950);
    return precompile();
  });
}
function runPhase(j) {
  const ph = fab.st.phases[j];
  fab.pi = j; fab.phase = ph; fab.p = 0;
  if (ph.cam) { gsap.to(camPos, { x: ph.cam.p[0], y: ph.cam.p[1], z: ph.cam.p[2], duration: 1.6, ease: 'power3.inOut' }); gsap.to(camLook, { x: ph.cam.t[0], y: ph.cam.t[1], z: ph.cam.t[2], duration: 1.6, ease: 'power3.inOut' }); }
  ph.start?.();
  setHint(ph);
  if (ph.kind === 'hotspots') makeHot(ph);
  if (ph.kind === 'auto') { /* progresso automático no loop */ }
}
function phaseDone() {
  const ph = fab.phase; if (!ph || ph._done) return; ph._done = true;
  ph.done?.(); clearHot();
  $('#hint').classList.add('ok'); $('#hint-l').textContent = 'Feito';
  fab.busy = true;
  fab.timer = setTimeout(() => {
    fab.busy = false;
    if (fab.pi + 1 < fab.st.phases.length) runPhase(fab.pi + 1);
    else if (fab.i + 1 < fab.list.length) runStep(fab.i + 1);
    else reveal();
  }, (ph.after || 0.9) * 1000);
}
function setProgress(p) {
  const ph = fab.phase; if (!ph || ph._done) return;
  const np = clamp01(p); if (np === fab.p) return;
  fab.p = np; ph.progress?.(np);
  $('#hint-ring').style.strokeDashoffset = String(113 * (1 - np));
  if (np >= 1) phaseDone();
}
function setHint(ph) {
  const h = $('#hint');
  if (!ph) { h.classList.remove('on', 'ok'); return; }
  h.classList.remove('ok'); h.classList.add('on'); h.dataset.kind = ph.kind;
  $('#hint-l').textContent = ph.hint; $('#hint-i').innerHTML = ICON[ph.kind] || '';
  $('#hint-ring').style.strokeDashoffset = '113';
  document.body.dataset.kind = ph.kind;
}
// hotspots
let hots = [];
function makeHot(ph) {
  clearHot(); let left = ph.targets.length;
  hots = ph.targets.map(t => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hot'; b.setAttribute('aria-label', t.label);
    b.innerHTML = '<i></i><span>' + t.label + '</span>';
    b.onclick = () => { if (b.disabled || fab.busy) return; b.disabled = true; b.classList.add('hit'); t.hit(); left--; setProgress(1 - left / ph.targets.length); };
    $('#hots').appendChild(b); return { b, t };
  });
}
function clearHot() { hots.forEach(h => setTimeout(() => h.b.remove(), 500)); hots = []; }
const pv = new T.Vector3();
function placeHot() {
  for (const h of hots) {
    pv.copy(h.t.pos()).project(camera);
    const x = (pv.x * 0.5 + 0.5) * innerWidth, y = (-pv.y * 0.5 + 0.5) * innerHeight;
    h.b.style.transform = `translate(${x}px,${y}px)`;
  }
}

// ---------------------------------------------------------------- lupa
const loupe = (() => {
  const rt = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType, samples: 4 });
  const cam = new T.PerspectiveCamera(8, 1, 0.05, 400);
  const mat = new T.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true,
    uniforms: { uTex: { value: rt.texture }, uOn: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D uTex; uniform float uOn;
      void main(){ vec2 d=vUv-.5; float r=length(d)*2.;
        if(r>1.) discard;
        vec2 uv = .5 + d*(1. - .18*r*r);
        vec3 c = texture2D(uTex, uv).rgb;
        float rim = smoothstep(.86,.9,r) * (1.-smoothstep(.97,1.,r));
        vec3 gold = mix(vec3(.55,.38,.12), vec3(2.2,1.7,.9), .5+.5*sin(atan(d.y,d.x)*2.+1.));
        c = mix(c, gold, rim);
        c *= 1. - smoothstep(.75,.9,r)*.5*(1.-rim);
        gl_FragColor = vec4(c, uOn); }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat); mesh.renderOrder = 999; mesh.frustumCulled = false; mesh.visible = false;
  camera.add(mesh);
  let on = false;
  const tmp = new T.Vector3();
  return {
    warm(v) { mesh.visible = v; if (v) this.render(); },
    set(v) { on = v; gsap.to(mat.uniforms.uOn, { value: v ? 1 : 0, duration: 0.4, onComplete: () => { if (!on) mesh.visible = false; } }); if (v) mesh.visible = true; document.body.classList.toggle('loupe', v); },
    render() {
      if (!mesh.visible) return;
      // posição no espaço da câmera, a z = -1
      tmp.set(ndc.x, ndc.y, 0.5).applyMatrix4(camera.projectionMatrixInverse); tmp.multiplyScalar(-1 / tmp.z);
      const px = 2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) / innerHeight;
      mesh.position.set(tmp.x, tmp.y, -1); mesh.scale.setScalar(250 * px);
      cam.position.copy(camera.position); cam.quaternion.copy(camera.quaternion);
      const dir = ray.ray.direction; cam.lookAt(tmp.copy(camera.position).add(dir));
      cam.fov = camera.fov / 4; cam.updateProjectionMatrix();
      mesh.visible = false; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); mesh.visible = true;
    },
  };
})();

// pré-compila shaders da cena nova enquanto a cortina cobre a tela
// (renderiza um quadro com tudo visível: compila shaders, sombras e sobe as geometrias)
function precompile(root = fab.st ? fab.st.group : display) {
  camera.updateMatrixWorld();
  const hidden = [];
  if (root) root.traverse(o => { if (!o.visible && !o.isLight) { hidden.push(o); o.visible = true; } });
  composer.render(0);
  hidden.forEach(o => o.visible = false);
  return new Promise(r => requestAnimationFrame(() => r()));
}
// aquecimento durante o splash: todas as vitrines e a lupa
// em pedaços, um por quadro, para o splash continuar animando
async function warmUp() {
  const tick = () => new Promise(r => setTimeout(r, 0));
  for (const k of pieceKeys) {
    await tick();
    const st = { ...state, piece: k, stone: PIECES[k].stone ? 'diamante' : null, engraving: 'Teste' };
    const d = buildDisplay(st); scene.add(d);
    const cp = camera.position.clone(), cq = camera.quaternion.clone();
    camera.position.copy(d.userData.cam); camera.lookAt(d.userData.focus);
    if (k === pieceKeys[0]) loupe.warm(true);
    composer.render(0); scene.remove(d);
    if (k === pieceKeys[0]) loupe.warm(false);
    camera.position.copy(cp); camera.quaternion.copy(cq);
  }
}

// ---------------------------------------------------------------- revelação
function reveal() {
  fab.busy = true; setHint(null); hud(null);
  curtain(['Pronta', 'Sua peça'], () => {
    if (fab.st) { fab.st.exit?.(); scene.remove(fab.st.group); fab.st = null; }
    fab.phase = null; sparks.clear();
    showroom(true); setDisplay(state); display.visible = true;
    const { focus, cam } = display.userData;
    camPos.set(cam.x * 1.2, cam.y + 3, cam.z * 1.25); camLook.copy(focus);
    frameDisplay(-0.16, 2.2);
    fillSummary(); go('final');
    return precompile();
    gsap.fromTo('#s-final .fin > *', { y: 22, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.9, delay: 0.8, ease: 'power3.out' });
  });
}
function fillSummary() {
  const P = PIECES[state.piece];
  $('#f-name').textContent = P.name;
  const rows = [['Ouro', GOLD[state.gold].name], [P.sizeLabel, P.sizes[state.size]]];
  if (P.stone) rows.push(['Pedra', state.stone ? GEMS[state.stone].name : 'Sem pedra']);
  rows.push(['Gravação', state.engraving ? '“' + state.engraving + '”, ' + P.engraveWhere : 'Sem gravação']);
  rows.push(['Peso estimado', '≈ ' + P.grams[state.size].toLocaleString('pt-BR') + ' g'], ['Contraste', '750, ouro 18k']);
  $('#f-rows').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}

// ---------------------------------------------------------------- entrada (ponteiro / teclado)
const input = { down: false, hold: false, moved: false, x: 0, y: 0, lx: 0, ly: 0, key: false, drag: 0, rotV: 0 };
const gl = $('#gl');
gl.addEventListener('pointerdown', e => {
  input.down = true; input.moved = false; input.lx = e.clientX; input.ly = e.clientY; gl.setPointerCapture(e.pointerId);
  if (fab.phase && fab.phase.kind === 'hold' && !fab.busy) input.hold = true;
});
const up = () => { input.down = false; input.hold = input.key; input.moved = false; };
gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', up);
addEventListener('pointermove', e => {
  input.x = e.clientX; input.y = e.clientY;
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  par.tx = ndc.x; par.ty = ndc.y;
  const dx = e.clientX - input.lx, dy = e.clientY - input.ly; input.lx = e.clientX; input.ly = e.clientY;
  if (app.screen === 'fab' && fab.phase && !fab.busy) {
    const k = fab.phase.kind;
    if (k === 'drag' && input.down) {
      const amt = fab.phase.dir === 'down' ? Math.max(0, dy) : Math.hypot(dx, dy);
      if (amt > 0) input.moved = true;
      setProgress(fab.p + amt / fab.phase.need);
    }
    if (k === 'hover') {
      const c = fab.work.center.clone().project(camera);
      const sx = (c.x * .5 + .5) * innerWidth, sy = (-c.y * .5 + .5) * innerHeight;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) < innerHeight * 0.32) setProgress(fab.p + Math.hypot(dx, dy) / fab.phase.need);
    }
  } else if (input.down && (app.screen === 'select' || app.screen === 'custom' || app.screen === 'final') && display) {
    input.rotV = dx * 0.006; display.userData.spin.rotation.y += dx * 0.006; input.moved = true;
  }
});
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space' && app.screen === 'fab') { e.preventDefault(); input.key = true; if (fab.phase?.kind === 'hold') input.hold = true; if (fab.phase?.kind === 'drag' && !e.repeat) hintNudge(); }
});
addEventListener('keyup', e => { if (e.code === 'Space') { input.key = false; input.hold = input.down && fab.phase?.kind === 'hold'; } });
// botão da dica: alternativa acessível
const hintBtn = $('#hint');
hintBtn.addEventListener('pointerdown', e => { if (fab.phase?.kind === 'hold') { input.hold = true; hintBtn.setPointerCapture(e.pointerId); } });
hintBtn.addEventListener('pointerup', () => { if (!input.key) input.hold = false; });
hintBtn.addEventListener('click', () => { const k = fab.phase?.kind; if (k === 'drag' || k === 'hover') hintNudge(); if (k === 'hotspots') hots.find(h => !h.b.disabled)?.b.click(); });
function hintNudge() { if (!fab.phase || fab.busy) return; const o = { p: fab.p }; gsap.to(o, { p: Math.min(1, fab.p + 0.25), duration: 0.6, ease: 'power2.out', onUpdate: () => setProgress(o.p) }); }

// ---------------------------------------------------------------- loop
const clock = new T.Clock(); let t = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05); t += dt;
  // progresso de segurar / automático
  if (app.screen === 'fab' && fab.phase && !fab.busy && !fab.phase._done) {
    if (fab.phase.kind === 'hold' && input.hold) setProgress(fab.p + dt / fab.phase.need);
    if (fab.phase.kind === 'auto') setProgress(fab.p + dt / fab.phase.need);
  }
  // câmera
  par.x += (par.tx - par.x) * (1 - Math.exp(-dt * 3)); par.y += (par.ty - par.y) * (1 - Math.exp(-dt * 3));
  const dist = camPos.distanceTo(camLook);
  const pk = dist * 0.018 * (app.screen === 'fab' ? 0.6 : 1);
  camera.position.set(camPos.x + par.x * pk, camPos.y + par.y * pk * 0.6, camPos.z);
  camera.lookAt(camLook);
  if (view.shift !== view._s || innerWidth !== view._w) { view._s = view.shift; view._w = innerWidth; camera.setViewOffset(innerWidth, innerHeight, -view.shift * innerWidth, 0, innerWidth, innerHeight); }
  ray.setFromCamera(ndc, camera);
  // vitrine
  if (display && display.visible) {
    const sp = display.userData.spin;
    if (!input.down) { input.rotV *= 0.94; sp.rotation.y += input.rotV; const target = Math.sin(t * 0.25) * 0.45; if (Math.abs(input.rotV) < 0.0005) sp.rotation.y += (target - sp.rotation.y) * dt * 0.35; }
  }
  if (fab.st) fab.st.update?.(dt, t);
  sparks.update(dt);
  bgMat.uniforms.uTime.value = t;
  placeHot();
  renderHud();
  loupe.render();
  composer.render(dt);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- botões de tela
$('#to-custom').addEventListener('click', () => { go('custom'); renderCustom(); frameDisplay(-0.15); });
$('#back-select').addEventListener('click', () => { go('select'); frameDisplay(0.17); });
$('#to-fab').addEventListener('click', startFab);
$('#again').addEventListener('click', () => { go('select'); renderPieceList(); frameDisplay(0.17); });
$('#quit').addEventListener('click', () => {
  if (fab.st) { fab.st.exit?.(); scene.remove(fab.st.group); fab.st = null; } fab.phase = null; setHint(null); hud(null); clearHot(); loupe.set(false);
  showroom(true); setDisplay(state); display.visible = true; go('select'); frameDisplay(0.17);
});
$$('a[href="#contato"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $('#contato').showModal(); }));
$('#ct-close').addEventListener('click', () => $('#contato').close());

// ---------------------------------------------------------------- início
renderPieceList();
showroom(true);
if (!Q.has('nowarm')) warmUp().catch(e => console.warn(e));
setDisplay(state);
{ const { focus, cam } = display.userData; camPos.set(cam.x, cam.y + 6, cam.z * 1.4); camLook.copy(focus); }
requestAnimationFrame(frame);
document.fonts.ready.then(() => { app.fontsOk = true; });
// splash: exatamente 3 s desde o início da navegação (fade nos últimos 0,4 s)
const splashMs = Q.has('nosplash') ? 0 : Math.max(0, 3000 - performance.now());
go('splash');
setTimeout(() => {
  $('#splash').remove();
  go('select'); frameDisplay(0.17, 2.2);
  gsap.fromTo('#s-select .sel-in > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 1, ease: 'power3.out', delay: 0.15 });
  app.ready = true;
}, splashMs);

// API de teste (prints)
Object.assign(app, {
  state, fab, input, core, pickPiece,
  set(o) { Object.assign(state, o); renderCustom(); setDisplay(state); },
  custom() { $('#to-custom').click(); },
  startFab, setProgress, phaseDone,
  jump(stepKey, phaseIdx = 0, p = 0) {
    // pula direto para uma etapa (para capturas)
    const i = fab.list.indexOf(stepKey); if (i < 0) return false;
    clearTimeout(fab.timer); if (fab.tl) fab.tl.kill(); gsap.set('#curtain', { display: 'none' }); clearHot();
    fab.busy = true; if (fab.st) { scene.remove(fab.st.group); }
    fab.i = i; fab.st = MAKERS[stepKey](ctx); scene.add(fab.st.group);
    const s = STEPS[stepKey](state);
    $('#sc-n').textContent = String(i + 1).padStart(2, '0'); $('#sc-t').textContent = s.t; $('#sc-x').textContent = s.x; $('#sc-f').textContent = s.f || '';
    $$('#rail li').forEach((li, j) => { li.classList.toggle('done', j < i); li.classList.toggle('cur', j === i); });
    fab.busy = false; sparks.clear();
    for (let j = 0; j < phaseIdx; j++) { const ph = fab.st.phases[j]; fab.pi = j; ph.start?.(); if (ph.kind === 'hotspots') ph.targets.forEach(t => t.hit()); else ph.progress?.(1); ph.done?.(); }
    runPhase(phaseIdx); if (p) setProgress(p);
    const c = fab.phase.cam; if (c) { gsap.killTweensOf(camPos); gsap.killTweensOf(camLook); camPos.set(...c.p); camLook.set(...c.t); }
    return true;
  },
  reveal,
});
