import * as THREE from 'three';
import * as A from './screens.js';
import { AGENDA, QUADROS, EPISODIOS, SHORTS, REELS_INSTAGRAM, LINKS } from './data.js';
import { buildStudio } from './studio.js';

const $ = s => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const thumb = id => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const embed = id => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
const player = (id, t) => `<iframe src="${embed(id)}" title="${t}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;

await A.loadArt();

const renderer = new THREE.WebGLRenderer({ canvas: $('#cena'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const S = buildStudio(renderer);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .03, 30);

/* câmeras: posição, alvo, lente e "cima" */
const UP = V(0, 1, 0);
const CAMS = {
  estudio: { p: V(.22, 1.82, 3.35), t: V(-.2, 1.22, -1.4), f: 43, n: 1 },
  agenda: { p: V(0, 1.642, -.62), t: V(0, 1.642, -3.33), f: 37.2, n: 2 },
  convidados: { p: V(1.02, 1.55, .72), t: V(-.05, 1.0, -.42), f: 40, n: 3 },
  episodios: { p: V(0, 1.642, -.62), t: V(0, 1.642, -3.33), f: 37.2, n: 4 },
  reels: { p: V(.17, 1.15, .76), t: V(.17, .8, .76), f: 39, n: 5, up: V(0, 0, -1) },
  estante: { p: V(-.08, 1.45, -1.785), t: V(-2.6, 1.14, -1.785), f: 39, n: 6 },
  fitas: { p: V(1.765, 1.17, -.72), t: V(1.765, 1.1, -3.33), f: 35, n: 7 },
};
const AR = [CAMS.estudio, { p: V(-1.55, 1.6, 1.7), t: V(.15, 1.05, -1.2), f: 40 }, { p: V(.0, 1.38, 1.65), t: V(0, 1.25, -2.2), f: 40 }, { p: V(1.75, 1.7, .9), t: V(-.6, .95, -1.2), f: 44 }];

const pose = c => {
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(c.p, c.t, c.up || UP));
  return { p: c.p.clone(), q, f: c.f };
};
const cur = pose(CAMS.estudio);
let from = null, to = pose(CAMS.estudio), t0 = 0, dur = 0, settled = true;
let view = 'estudio', air = false, airK = 0, selAgenda = -1, selEp = null, selQuadro = null, lastInput = 0, angle = 0, angleAt = 0;

function moveTo(cam, { cut = false } = {}) {
  to = pose(cam);
  from = { p: cur.p.clone(), q: cur.q.clone(), f: cur.f };
  t0 = performance.now(); settled = false;
  if (cut) {
    // corte seco, como na mesa de um programa ao vivo, seguido de um leve avanço
    const back = V(0, 0, .14).applyQuaternion(to.q);
    from = { p: to.p.clone().add(back), q: to.q.clone(), f: to.f };
    dur = 900;
    const f = $('#corte'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  } else dur = 1300;
}

/* telão */
let tvHits = [], tvLoop = true, loopAt = 0;
function animar(now) {
  const t = now / 1000;
  // 30 quadros por segundo bastam para a vinheta e poupam envio de textura
  if (tvLoop && tvBox.hidden && now - loopAt > 33) {
    loopAt = now;
    A.drawTVLoop(S.loop.ctx, 1280, 720, t);
    S.loop.tex.needsUpdate = true;
  }
  for (const l of S.leds) {
    const { i, j, cor } = l.userData;
    const n = 1 + 3.2 * Math.abs(Math.sin(t * (2.3 + i * .41) + i) * Math.sin(t * 5.7 + i * 2.2));
    l.material.color.copy(cor).multiplyScalar(j < n ? 1 : .12);
  }
}
function paintTV() {
  const { ctx: g, tex } = S.tv, W = 2048, H = 1152;
  tvHits = [];
  // fora da agenda o telão roda a vinheta em looping
  tvLoop = view !== 'agenda';
  S.tv.mesh.material.map = tvLoop ? S.loop.tex : tex;
  if (tvLoop) { loopAt = 0; return; }
  tvHits = A.drawAgenda(g, W, H, selAgenda);
  tex.needsUpdate = true;
}

/* painéis */
const L = $('#bl'), R = $('#br');
const panel = (left, right = '') => { L.innerHTML = left; R.innerHTML = right; R.hidden = !right; };
const head = (t, p) => `<h1>${t}</h1><p>${p}</p>`;
const ext = (url, txt, cls = 'btn') => `<a class="${cls}" href="${url}" target="_blank" rel="noopener">${txt}</a>`;
const epOf = id => EPISODIOS.find(e => e.id === id);
const fmtDia = d => { const i = A.diaInfo(d); return `${i.sem} ${i.num}`; };

function itemDetail(i) {
  const it = AGENDA.itens[i], q = QUADROS[it.quadro], hoje = A.hojeISO();
  const ep = it.quadro === 'podpah' ? EPISODIOS.find(e => e.serie.startsWith('Podpah') && it.nome.startsWith(e.titulo.split(',')[0])) : epOf(q.video);
  const video = ep && it.data <= hoje ? ep.id : null;
  return `<div class="detalhe"><h2>${it.nome}</h2>
    <p>${q.nome}, ${it.data === hoje ? 'hoje' : fmtDia(it.data)} às ${it.hora}</p>
    ${video ? `<button class="btn" data-ep="${video}">${it.data === hoje ? 'Abrir a transmissão no telão' : 'Assistir no telão'}</button>` : ''}</div>`;
}

const RENDER = {
  estudio() {
    const h = A.hojeISO(), prox = AGENDA.itens.find(i => i.data >= h);
    panel(head('O estúdio é seu', 'O canal mais zika da internet. Clique no telão, na cadeira, nos microfones, no celular, na estante ou nas fitas.'),
      prox ? `<div class="detalhe"><img src="assets/img/${prox.foto}.png" alt=""><h2>${prox.nome}</h2><p>${prox.data === h ? 'Hoje' : fmtDia(prox.data)} às ${prox.hora}</p><button class="btn" data-go="agenda">Ver a agenda</button></div>` : '');
  },
  agenda() {
    const h = A.hojeISO();
    if (selAgenda < 0) selAgenda = Math.max(0, AGENDA.itens.findIndex(i => i.data >= h));
    panel(head('Agenda da semana', 'Clique num cartão do telão ou num dia.') +
      `<div class="dias">${A.dias().map(d => `<button data-dia="${d}" class="${AGENDA.itens[selAgenda].data === d ? 'on' : ''}">${d === h ? 'Hoje' : fmtDia(d)}</button>`).join('')}</div>`,
      itemDetail(selAgenda));
  },
  convidados() {
    const h = A.hojeISO(), prox = AGENDA.itens.map((it, i) => ({ ...it, i })).filter(it => it.data >= h);
    panel(head('Sua cadeira', 'Sentado à mesa, você vê quem vem nos próximos dias.'),
      `<ul class="lista">${prox.map(it => `<li class="${it.i === selAgenda ? 'on' : ''}"><button data-item="${it.i}"><img src="assets/img/${it.foto}.png" alt=""><span><b>${it.nome}</b><small>${it.data === h ? 'Hoje' : fmtDia(it.data)} às ${it.hora}</small></span></button></li>`).join('')}</ul>`);
  },
  episodios() {
    const e = selEp && epOf(selEp);
    panel(head(e ? e.titulo : 'Últimos episódios', e ? `${e.serie}, ${e.quando}` : 'Do canal oficial no YouTube, direto no telão.') +
      (e ? ext(`https://www.youtube.com/watch?v=${e.id}`, 'Abrir no YouTube', 'link') : ext('https://www.youtube.com/@Podpah', 'Ver o canal', 'link')),
      `<ul class="lista">${EPISODIOS.map(x => `<li class="${x.id === selEp ? 'on' : ''}"><button data-ep="${x.id}"><img src="${thumb(x.id)}" alt=""><span><b>${x.titulo}</b><small>${x.serie}, ${x.quando}</small></span></button></li>`).join('')}</ul>`);
  },
  reels() {
    panel(head('Reels', 'Role o celular para ver os vídeos verticais do canal oficial (Shorts).') + ext('https://www.instagram.com/podpah', 'Reels no Instagram', 'link'),
      `<div class="pilha"><button class="btn claro" data-feed="-1">Anterior</button><button class="btn" data-feed="1">Próximo</button></div>`);
  },
  estante() {
    const q = selQuadro && QUADROS[selQuadro];
    let extra = '';
    if (q) {
      const it = AGENDA.itens.findLast(i => i.quadro === selQuadro);
      const ep = q.video && epOf(q.video);
      extra = `<div class="detalhe">${q.logo ? `<img class="logo" src="assets/img/${q.logo}.png" alt="${q.nome}">` : ''}<h2>${q.nome}</h2>
        ${it ? `<p>Na agenda: ${it.nome}, ${fmtDia(it.data)} às ${it.hora}</p>` : ''}
        ${ep ? `<button class="btn" data-ep="${ep.id}">Ver ${ep.serie} no telão</button>` : ext('https://www.youtube.com/@Podpah', 'Procurar no canal')}</div>`;
    }
    panel(head('Quadros', 'Cada placa da estante é um quadro da casa.') +
      `<div class="dias">${Object.entries(QUADROS).map(([k, v]) => `<button data-quadro="${k}" class="${k === selQuadro ? 'on' : ''}">${v.nome}</button>`).join('')}</div>`, extra);
  },
  fitas() {
    panel(head('Parceiros e canais', 'Oakley e Quebrada FC aparecem nos destaques do perfil oficial.'),
      `<ul class="links">${LINKS.map(l => `<li>${ext(l.url, `<b>${l.nome}</b><small>${l.desc}</small>`, '')}</li>`).join('')}</ul>`);
  },
};

function go(next, { force = false } = {}) {
  if (next === view && !force) return;
  const prev = view; view = next;
  if (next !== 'episodios') selEp = null;
  if (next !== 'estante') selQuadro = null;
  if (next === 'agenda' && prev !== 'agenda') selAgenda = -1;
  closeOverlays();
  RENDER[view](); paintTV();
  $('#camera').textContent = `Câmera ${CAMS[view].n}`;
  document.querySelectorAll('nav [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === view));
  document.body.dataset.view = view;
  // quem está no caminho da câmera sai de quadro
  S.guest.visible = view !== 'convidados';
  S.perto.forEach(m => m.visible = view !== 'convidados');
  S.mics.visible = view !== 'estante';
  S.chairs[0].visible = S.chairs[1].visible = view !== 'estante';
  S.ring.visible = view === 'estudio';
  S.tents.visible = view === 'convidados'; tentAt = performance.now();
  S.shadows();
  moveTo(CAMS[view], { cut: air });
  lastInput = performance.now();
  if (view === 'reels') buildFeed();
}
let tentAt = 0;

/* player sobre o telão e feed sobre o celular */
const tvBox = $('#tvplayer'), phBox = $('#celular');
function closeOverlays() { tvBox.hidden = true; tvBox.innerHTML = ''; phBox.hidden = true; phBox.innerHTML = ''; }
function playEp(id) {
  if (view !== 'episodios') go('episodios');
  selEp = id; RENDER.episodios();
  tvBox.innerHTML = player(id, epOf(id).titulo);
}
function buildFeed() {
  const slides = SHORTS.map(s => `<section><div class="video"><button data-short="${s.id}" aria-label="Tocar ${s.titulo}"><img src="https://i.ytimg.com/vi/${s.id}/oar2.jpg" onerror="this.onerror=null;this.src='${thumb(s.id)}'" alt=""><i></i></button></div><footer><b>@podpah</b><span>${s.titulo}</span></footer></section>`);
  const insta = REELS_INSTAGRAM.map(r => `<section class="fim"><h2>${r.titulo}</h2>${ext(r.url, 'Ver no Instagram')}</section>`);
  phBox.innerHTML = `<div class="feed">${insta.join('')}${slides.join('')}<section class="fim"><img src="assets/img/mascote.png" alt=""><h2>Mais reels no @podpah</h2>${ext('https://www.instagram.com/podpah', 'Abrir o Instagram')}</section></div>`;
  phBox.querySelector('.feed').addEventListener('scroll', () => {
    // um vídeo por vez: ao sair da tela, o player volta a ser capa
    const feed = phBox.querySelector('.feed');
    feed.querySelectorAll('iframe').forEach(f => {
      const sec = f.closest('section');
      if (Math.abs(sec.offsetTop - feed.scrollTop) > sec.offsetHeight * .6) { f.parentElement.innerHTML = f.parentElement.dataset.capa; }
    });
  }, { passive: true });
}

const corners = (mesh, w, h) => {
  const out = [[-w / 2, h / 2], [w / 2, -h / 2]].map(([x, y]) => V(x, y, 0).applyMatrix4(mesh.matrixWorld).project(camera));
  return { l: (out[0].x + 1) / 2 * innerWidth, t: (1 - out[0].y) / 2 * innerHeight, r: (out[1].x + 1) / 2 * innerWidth, b: (1 - out[1].y) / 2 * innerHeight };
};
function place(el, r) { el.style.cssText = `left:${r.l}px;top:${r.t}px;width:${r.r - r.l}px;height:${r.b - r.t}px`; el.style.setProperty('--w', `${r.r - r.l}px`); }
function syncOverlays() {
  if (!settled) return;
  if (view === 'episodios' && selEp && tvBox.hidden) { place(tvBox, corners(S.tv.mesh, S.tv.w, S.tv.h)); tvBox.hidden = false; }
  if (view === 'reels' && phBox.hidden) { place(phBox, corners(S.phoneFace, .1, .211)); phBox.hidden = false; }
}

/* cliques na interface */
addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  lastInput = performance.now();
  const d = b.dataset;
  if (d.go) go(d.go);
  else if (d.ep) playEp(d.ep);
  else if (d.dia) { selAgenda = AGENDA.itens.findIndex(i => i.data === d.dia); RENDER.agenda(); paintTV(); }
  else if (d.item) { selAgenda = +d.item; RENDER.convidados(); }
  else if (d.quadro) { selQuadro = d.quadro; RENDER.estante(); }
  else if (d.feed) { const f = phBox.querySelector('.feed'); f?.scrollBy({ top: +d.feed * f.clientHeight, behavior: 'smooth' }); }
  else if (d.short) {
    const box = b.parentElement;
    phBox.querySelectorAll('iframe').forEach(f => f.parentElement.innerHTML = f.parentElement.dataset.capa);
    box.dataset.capa = box.innerHTML;
    box.innerHTML = player(d.short, 'Vídeo do Podpah');
  } else if (b.id === 'noar') toggleAir();
});
function toggleAir() {
  air = !air; lastInput = performance.now();
  const b = $('#noar'); b.classList.toggle('on', air); b.setAttribute('aria-pressed', air);
  b.querySelector('span').textContent = air ? 'No ar' : 'Ficar no ar';
  document.body.classList.toggle('air', air);
  angle = 0; angleAt = performance.now();
  if (view === 'estudio') { closeOverlays(); moveTo(CAMS.estudio, { cut: true }); }
}
addEventListener('keydown', e => {
  lastInput = performance.now();
  if (e.key === 'Escape') go('estudio');
  const k = Object.keys(CAMS)[+e.key - 1]; if (k) go(k);
  if (e.key.toLowerCase() === 'l') toggleAir();
});

/* cliques na cena */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let mouse = null, hover = null;
const dica = $('#dica');
const NOMES = { agenda: 'Agenda no telão', convidados: 'Sentar à mesa', episodios: 'Últimos episódios', reels: 'Reels no celular', estante: 'Quadros', fitas: 'Parceiros', noar: 'No ar' };
const visible = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function pick(x, y) {
  ptr.set(x / innerWidth * 2 - 1, -y / innerHeight * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const h = ray.intersectObjects(S.scene.children, true).find(i => visible(i.object) && !i.object.isSprite);
  return h && h.object.userData.pick ? { ...h.object.userData.pick, uv: h.uv, obj: h.object } : null;
}
const cv = renderer.domElement;
cv.addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY]; lastInput = performance.now(); });
cv.addEventListener('pointerleave', () => mouse = null);
cv.addEventListener('click', e => {
  lastInput = performance.now();
  const h = pick(e.clientX, e.clientY); if (!h) return;
  if (h.area === 'noar') return toggleAir();
  if (view === 'agenda' && h.obj === S.tv.mesh) {
    const x = h.uv.x * 2048, y = (1 - h.uv.y) * 1152;
    const c = tvHits.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (c) { selAgenda = c.i; RENDER.agenda(); paintTV(); }
    return;
  }
  // o telão mostra o logo fora da agenda, mas continua levando a ela
  if (h.area !== view) go(h.area);
  if (h.quadro) { selQuadro = h.quadro; RENDER.estante(); }
  if (h.item != null) { selAgenda = h.item; RENDER.convidados(); }
  if (h.link && view === 'fitas' && prevView === 'fitas') open(LINKS.find(l => l.id === h.link).url, '_blank', 'noopener');
});
let prevView = 'estudio';
cv.addEventListener('pointerdown', () => prevView = view);

/* rótulos sobre os objetos na visão geral */
const PONTOS = [
  ['agenda', V(.62, 2.28, -3.3), 'Agenda'], ['convidados', V(1.0, 1.2, .3), 'Sua cadeira'], ['episodios', V(-.3, 1.2, -1.3), 'Episódios'],
  ['reels', V(.17, .86, .76), 'Reels'], ['estante', V(-2.5, 1.9, -1.4), 'Quadros'], ['fitas', V(1.66, 1.7, -3.35), 'Parceiros'],
];
const pontos = PONTOS.map(([area, p, nome]) => {
  const b = document.createElement('button');
  b.className = 'ponto'; b.dataset.go = area; b.innerHTML = `<i></i>${nome}`;
  $('#pontos').append(b);
  return { b, p };
});

const tilt = { x: 0, y: 0, mx: 0, my: 0 }, alvoTilt = new THREE.Vector3(), lado = new THREE.Vector3();
addEventListener('pointermove', e => { tilt.mx = e.clientX / innerWidth * 2 - 1; tilt.my = e.clientY / innerHeight * 2 - 1; });
document.documentElement.addEventListener('pointerleave', () => { tilt.mx = tilt.my = 0; });

/* laço */
const clock = new THREE.Clock();
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
function frame() {
  const now = performance.now(), dt = Math.min(clock.getDelta(), .05);
  if (!settled) {
    const k = Math.min(1, (now - t0) / dur), e = ease(k);
    cur.p.lerpVectors(from.p, to.p, e);
    cur.p.y += Math.sin(e * Math.PI) * Math.min(.45, from.p.distanceTo(to.p) * .12);
    cur.q.slerpQuaternions(from.q, to.q, e);
    cur.f = from.f + (to.f - from.f) * e;
    if (k === 1) settled = true;
  }
  camera.position.copy(cur.p); camera.quaternion.copy(cur.q);
  if (camera.fov !== cur.f) { camera.fov = cur.f; camera.updateProjectionMatrix(); }
  // tilt: a câmera orbita o alvo conforme o mouse (parada quando há player sobre o telão ou o celular)
  const livre = view !== 'reels' && !(view === 'episodios' && selEp);
  const k = 1 - Math.exp(-dt / .12);
  tilt.x += ((livre ? tilt.mx : 0) - tilt.x) * k;
  tilt.y += ((livre ? tilt.my : 0) - tilt.y) * k;
  if (view !== 'reels') {
    const dist = CAMS[view].p.distanceTo(CAMS[view].t);
    alvoTilt.set(0, 0, -dist).applyQuaternion(cur.q).add(cur.p);
    camera.position.add(lado.set(tilt.x * dist * .11, -tilt.y * dist * .07, 0).applyQuaternion(cur.q));
    // respiro de câmera na mão
    if (settled && livre) camera.position.y += Math.sin(now / 3400) * .007;
    camera.lookAt(alvoTilt);
  }
  // os cartões dos cantos inclinam junto
  L.style.transform = `perspective(900px) rotateY(${(tilt.x * 9 + 3).toFixed(2)}deg) rotateX(${(-tilt.y * 7).toFixed(2)}deg)`;
  R.style.transform = `perspective(900px) rotateY(${(tilt.x * 9 - 3).toFixed(2)}deg) rotateX(${(-tilt.y * 7).toFixed(2)}deg)`;
  camera.updateMatrixWorld();

  const alvo = air ? 1 : 0;
  if (airK !== alvo) { airK = THREE.MathUtils.clamp(airK + Math.sign(alvo - airK) * dt * 2.2, 0, 1); S.setAir(airK); }
  if (air && view === 'estudio' && now - angleAt > 6000 && now - lastInput > 5000) {
    angle = (angle + 1) % AR.length; angleAt = now;
    moveTo(AR[angle], { cut: true });
    $('#camera').textContent = `Câmera ${angle + 1}`;
  }
  if (S.tents.visible) S.tents.children.forEach(g => {
    const k = THREE.MathUtils.clamp((now - tentAt - 700 - g.userData.i * 140) / 500, 0, 1);
    g.scale.y = .001 + .999 * (1 - (1 - k) ** 3); g.visible = k > 0;
  });

  if (mouse) {
    const h = pick(...mouse);
    const label = h && (h.link ? (view === 'fitas' ? `Abrir ${LINKS.find(l => l.id === h.link).nome}` : NOMES.fitas) : h.quadro ? QUADROS[h.quadro].nome : h.area !== view ? NOMES[h.area] : view === 'agenda' && h.obj === S.tv.mesh ? 'Ver detalhes' : null);
    cv.style.cursor = label ? 'pointer' : '';
    dica.hidden = !label;
    if (label) { dica.textContent = label; dica.style.transform = `translate(${mouse[0] + 14}px,${mouse[1] + 16}px)`; }
  } else dica.hidden = true;

  const showPts = view === 'estudio' && settled && !(air && angle);
  $('#pontos').classList.toggle('on', showPts);
  if (showPts) for (const { b, p } of pontos) {
    const v = p.clone().project(camera);
    b.style.transform = `translate(-50%,-50%) translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px)`;
  }
  syncOverlays();
  animar(now);
  renderer.render(S.scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  tvBox.hidden = phBox.hidden = true;
});

await S.ready;
RENDER.estudio(); paintTV(); S.shadows();
document.querySelector('nav [data-go="estudio"]').classList.add('on');
renderer.compile(S.scene, camera);
renderer.setAnimationLoop(frame);
// transição curta de entrada: sai assim que a cena está pronta
requestAnimationFrame(() => requestAnimationFrame(() => $('#entrada').classList.add('sai')));
let pronto = false;
requestAnimationFrame(() => requestAnimationFrame(() => pronto = true));

window.__pp = {
  ready: () => pronto, settled: () => settled, view: () => view, air: () => air,
  // usado na verificação: ponto de tela de um objeto da cena
  screen(x, y, z) { const v = V(x, y, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
  agendaPoint(i) { const c = tvHits.find(r => r.i === i); return this.screen(((c.x + c.w / 2) / 2048 - .5) * 2, 1.83 - ((c.y + c.h / 2) / 1152 - .5) * 1.125, -3.303); },
  info: () => ({ ...renderer.info.render }),
};
