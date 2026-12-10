gsap.registerPlugin(ScrollTrigger);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* scroll suave (Lenis) ligado ao GSAP — um único ticker, sem brigar com o ScrollTrigger */
let lenis = null;
if (window.Lenis && !reduceMotion) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute('href').length < 2) return;
    const el = document.querySelector(a.getAttribute('href')); if (!el) return;
    e.preventDefault(); lenis.scrollTo(el, { offset: -70, duration: 1.4 });
  });
}

/* ============================================================
   HERO — cartão 3D (Three.js + GSAP)
   · arraste para girar (com inércia); volta para a frente depois de uns segundos
   · reflexos: ambiente de estúdio (PMREM) + verniz (clearcoat) + luz que segue o mouse
   · partes claras do cartão (chip, VISA, logo) viram "foil" metálico via roughness/metalness map
   ============================================================ */
function initHeroCard() {
  const hero = document.getElementById('hero'), wrap = document.getElementById('heroStage');
  const canvas = document.getElementById('heroCanvas'), shadow = document.getElementById('heroShadow'), hint = document.getElementById('heroHint');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { wrap.classList.add('no-webgl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(28, 1, 1, 60);
  const CW = 3.37, CH = CW / (window.CARTAO_ASPECT || 1.586), T = 0.05, BEV = 0.008, R = CW * 40 / 1120;

  /* ambiente de estúdio: caixa escura com softboxes — é o que aparece refletido no cartão */
  (function env() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x070a24, side: THREE.BackSide })));
    const box = (w, h, pos, color, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
    };
    box(18, 3, [0, 11, 5], 0xffffff, 5);
    box(3, 16, [-11, 0, 5], 0xffffff, 4);
    box(3, 14, [11, 1, 4], 0xaee6ff, 4);
    box(14, 2, [0, -10, 6], 0xffe600, 3.5);
    box(10, 10, [0, 3, -12], 0xffffff, 4);
    box(6, 6, [8, 8, -8], 0x00bcff, 5);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(s, 0.015).texture;
    pm.dispose();
  })();

  const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(0, 2, 6); scene.add(key);

  const st = { ry: 0, rx: 0, hx: 0, hy: 0, nx: 0, ny: 0, introRy: 0, introY: 0, introS: 1, scrRy: 0, scrY: 0, scrS: 1 };
  const BASE = { ry: -0.26, rx: 0.09 };
  const pivot = new THREE.Group(); scene.add(pivot);

  function rrShape(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2, P = Math.PI;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -P / 2, 0, false);
    s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, P / 2, false);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, P / 2, P, false);
    s.lineTo(x, y + r); s.absarc(x + r, y + r, r, P, P * 1.5, false);
    return s;
  }

  function backTexture() {
    const W = 1120, H = Math.round(W / (CW / CH)), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.beginPath(); g.roundRect(0, 0, W, H, 40); g.clip();
    g.fillStyle = '#232A37'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#0b0d12'; g.fillRect(0, H * 0.12, W, H * 0.17);
    g.fillStyle = '#e9ebef'; g.fillRect(W * 0.07, H * 0.42, W * 0.62, H * 0.15);
    g.fillStyle = 'rgba(40,40,52,.25)'; for (let x = W * 0.07; x < W * 0.69; x += 9) g.fillRect(x, H * 0.42, 3, H * 0.15);
    g.fillStyle = '#fff'; g.font = '700 30px "Proxima Nova", Arial'; g.textAlign = 'center'; g.fillText('123', W * 0.79, H * 0.525);
    g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '600 26px "Proxima Nova", Arial';
    g.fillText('Uso pessoal e intransferível. Em caso de perda ou roubo, bloqueie pelo app.', W * 0.07, H * 0.72);
    g.fillText('mercadopago.com.br', W * 0.07, H * 0.79);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
  }

  let card = null;
  new THREE.TextureLoader().load(window.CARTAO_SRC, tex => {
    tex.encoding = THREE.sRGBEncoding; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    // mapa roughness(G)/metalness(B): fundo acetinado, elementos claros (chip, VISA, logo) viram foil
    const img = tex.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      const l = .2126 * px[i] + .7152 * px[i + 1] + .0722 * px[i + 2];
      let k = clamp((l - 110) / 60); k = k * k * (3 - 2 * k);
      px[i] = 0; px[i + 1] = Math.round((.5 - .36 * k) * 255); px[i + 2] = Math.round(k * .7 * 255); px[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    const orm = new THREE.CanvasTexture(c); orm.anisotropy = tex.anisotropy;

    const face = new THREE.MeshPhysicalMaterial({ map: tex, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1,
      clearcoat: 1, clearcoatRoughness: 0.14, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.8, envMapIntensity: 0.6, transparent: true });
    const backMap = backTexture();
    const back = new THREE.MeshPhysicalMaterial({ map: backMap, roughness: 0.45, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1,
      emissive: 0xffffff, emissiveMap: backMap, emissiveIntensity: 0.55, transparent: true });
    const edge = new THREE.MeshPhysicalMaterial({ color: 0x232a37, roughness: 0.35, metalness: 0.4, clearcoat: 0.6 });

    const inset = 0.004 + BEV * 2;
    const bodyGeo = new THREE.ExtrudeGeometry(rrShape(CW - inset, CH - inset, R - inset / 2), { depth: T, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV, bevelSegments: 4, curveSegments: 32 });
    bodyGeo.translate(0, 0, -T / 2);
    const zf = T / 2 + BEV + 0.003;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), face); front.position.z = zf;
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), back); bk.rotation.y = Math.PI; bk.position.z = -zf;
    card = new THREE.Group(); card.add(new THREE.Mesh(bodyGeo, edge), front, bk);
    pivot.add(card);
    start();
  });

  function fit() {
    const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const t = Math.tan(cam.fov * Math.PI / 360);
    cam.position.set(0, 0, Math.max(CW * 1.2 / (2 * t * cam.aspect), CH * 2 / (2 * t)));
  }
  new ResizeObserver(fit).observe(wrap); fit();

  /* interação: arrastar (inércia) + parallax do mouse + luz que segue o cursor */
  let dragging = false, vel = 0, lastX = 0, lastY = 0, needsReturn = false, returnCall = null, returnTween = null, hinted = true;
  const qHx = gsap.quickTo(st, 'hx', { duration: .7, ease: 'power3.out' }), qHy = gsap.quickTo(st, 'hy', { duration: .7, ease: 'power3.out' });
  const qNx = gsap.quickTo(st, 'nx', { duration: .5, ease: 'power2.out' }), qNy = gsap.quickTo(st, 'ny', { duration: .5, ease: 'power2.out' });
  const stopReturn = () => { if (returnCall) returnCall.kill(); if (returnTween) returnTween.kill(); returnCall = returnTween = null; };
  function returnHome() {
    needsReturn = false; returnCall = null;
    const home = Math.round(st.ry / (Math.PI * 2)) * Math.PI * 2;
    returnTween = gsap.to(st, { ry: home, rx: 0, duration: 1.6, ease: 'elastic.out(1, .65)' });
  }
  canvas.addEventListener('pointerdown', e => {
    dragging = true; vel = 0; lastX = e.clientX; lastY = e.clientY; stopReturn(); canvas.setPointerCapture(e.pointerId);
    if (hinted) { hinted = false; gsap.to(hint, { opacity: 0, y: 10, duration: .4 }); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
    st.ry += dx * 0.011; st.rx = clamp(st.rx + dy * 0.006, -.7, .7); vel = dx * 0.011;
  });
  const release = () => { if (!dragging) return; dragging = false; needsReturn = true; };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  hero.addEventListener('pointermove', e => {
    const r = wrap.getBoundingClientRect(), nx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1.2, 1.2), ny = clamp((e.clientY - r.top) / r.height * 2 - 1, -1.2, 1.2);
    qNx(nx); qNy(ny);
    if (!dragging) { qHx(nx * .22); qHy(ny * .14); }
  });
  hero.addEventListener('pointerleave', () => { qHx(0); qHy(0); qNx(0); qNy(0); });

  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(hero);

  function tick(time) {
    if (!card || !visible) return;
    const t = reduceMotion ? 0 : time;
    if (!dragging) {
      st.ry += vel; vel *= 0.94;
      if (Math.abs(vel) < 0.0004) { vel = 0; if (needsReturn && !returnCall) returnCall = gsap.delayedCall(2.6, returnHome); }
    }
    const bob = Math.sin(t * .9) * .06;
    card.rotation.y = BASE.ry + st.ry + st.hx + st.introRy + st.scrRy + Math.sin(t * .5) * .07;
    card.rotation.x = BASE.rx + st.rx + st.hy + Math.sin(t * .7) * .03;
    card.rotation.z = Math.sin(t * .6) * .012;
    card.position.y = bob + st.introY + st.scrY;
    card.scale.setScalar(st.introS * st.scrS);
    key.position.set(st.nx * 4, -st.ny * 3 + 1.5, 5);
    shadow.style.transform = `scaleX(${(1 - bob * 1.2) * st.introS * st.scrS})`; shadow.style.opacity = st.introS * st.scrS;
    renderer.render(scene, cam);
  }

  function start() {
    gsap.ticker.add(tick);
    ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom top', scrub: true,
      onUpdate: s => { st.scrRy = s.progress * Math.PI * .8; st.scrY = s.progress * .9; st.scrS = 1 - s.progress * .2; } });
    if (reduceMotion) return;
    gsap.fromTo(st, { introRy: -Math.PI * 1.5, introY: -1, introS: .55 }, { introRy: 0, introY: 0, introS: 1, duration: 2.1, ease: 'expo.out', delay: .1 });
    gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: .5, delay: .1 });
    gsap.from(hint, { opacity: 0, y: 10, duration: .6, delay: 1.4 });
  }
}

function initHeroText() {
  if (reduceMotion) return;
  gsap.timeline({ delay: .1 })
    .from('.hero-badge', { y: 20, opacity: 0, duration: .6, ease: 'power3.out' })
    .from('.hero-title .line > span', { yPercent: 110, duration: 1, stagger: .12, ease: 'expo.out' }, '<.1')
    .from('.hero-subtitle, .hero-ctas', { y: 24, opacity: 0, stagger: .1, duration: .7, ease: 'power3.out' }, '<.45');
}

/* ============================================================
   SIMULADOR — digite o valor → Cobrar → modo espera → arraste o cartão → aprovado
   ============================================================ */
function initSim() {
  const sec = document.getElementById('pagamento'); if (!sec) return;
  const $ = s => sec.querySelector(s);
  const pt = $('#pt'), receipt = $('#receipt'), card = $('#dragcard'), cardIn = $('#dragcardIn');
  const views = { amount: $('[data-v=amount]'), wait: $('[data-v=wait]'), proc: $('[data-v=proc]'), ok: $('[data-v=ok]') };
  const amtNum = $('#amtNum'), btnCharge = $('#btnCharge'), hint = $('#trayHint'), toast = $('#simToast');
  const steps = [...sec.querySelectorAll('.sim__steps li')];
  const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const num = c => (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const HINTS = { amount: 'Primeiro digite um valor<br>e toque em Cobrar', wait: 'Agora pegue o cartão e<br>arraste até a maquininha', proc: 'Lendo o cartão…', ok: 'Venda concluída' };
  let state = 'amount', cur = 0, acc = 0, busy = false, holdCall = null, receiptOn = false;
  const total = () => acc + cur;

  gsap.set(Object.values(views), { autoAlpha: 0 });
  gsap.set(views.amount, { autoAlpha: 1 });
  gsap.set(card, { rotation: -7, transformPerspective: 900 });
  gsap.set(receipt, { yPercent: 100 });
  const float = reduceMotion ? null : gsap.to(cardIn, { y: -10, rotation: 1.6, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  /* ---------- estado ---------- */
  function renderSteps() {
    const active = state === 'amount' ? (total() > 0 ? 1 : 0) : state === 'ok' ? 3 : 2;
    steps.forEach((li, i) => { li.classList.toggle('is-active', i === active); li.classList.toggle('is-done', i < active); });
  }
  function renderAmount() {
    amtNum.textContent = num(total()); btnCharge.disabled = total() === 0; renderSteps();
  }
  function setState(next) {
    const prev = views[state]; state = next;
    gsap.to(prev, { autoAlpha: 0, y: -12, duration: .22, ease: 'power2.in', overwrite: true });
    gsap.fromTo(views[next], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .45, delay: .16, ease: 'power3.out', overwrite: true });
    $('#waitAmt').textContent = brl(total()); $('#okAmt').textContent = brl(total());
    const ready = next === 'wait';
    card.classList.toggle('is-ready', ready); pt.classList.toggle('is-ready', ready);
    hint.innerHTML = HINTS[next]; hint.classList.toggle('is-ready', ready);
    if (next === 'ok') {
      const p = views.ok.querySelector('.v-check path');
      gsap.fromTo(p, { strokeDashoffset: 30 }, { strokeDashoffset: 0, duration: .6, delay: .5, ease: 'power2.out' });
      gsap.fromTo(views.ok.querySelector('.v-check'), { scale: .5 }, { scale: 1, duration: .7, delay: .3, ease: 'back.out(2.5)' });
    }
    renderSteps();
  }

  /* ---------- teclado da maquininha ---------- */
  function press(k) {
    if (state !== 'amount') return;
    if (/^\d$/.test(k)) { if (cur < 1e8) cur = cur * 10 + +k; }
    else if (k === 'back') { if (cur > 0) cur = Math.floor(cur / 10); else acc = 0; }
    else if (k === 'plus') { if (cur > 0) { acc += cur; cur = 0; } }
    renderAmount();
    gsap.fromTo(amtNum, { scale: 1.07 }, { scale: 1, duration: .25, ease: 'power2.out', overwrite: true });
  }
  $('#pad').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) press(b.dataset.k); });
  btnCharge.addEventListener('click', () => { if (total() > 0 && state === 'amount') setState('wait'); });
  $('#btnCancel').addEventListener('click', () => { if (state === 'wait') setState('amount'); });
  $('#btnNew').addEventListener('click', newSale);
  addEventListener('keydown', e => {
    const r = sec.getBoundingClientRect(); if (r.top > innerHeight * .5 || r.bottom < innerHeight * .5) return;
    if (state === 'amount') {
      if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back'); else if (e.key === '+') press('plus');
      else if (e.key === 'Enter' && total() > 0) setState('wait');
    } else if (state === 'wait' && e.key === 'Escape') setState('amount');
    else if (state === 'ok' && e.key === 'Enter') newSale();
  });

  function newSale() {
    if (state !== 'ok') return;
    gsap.to(receipt, { y: -70, x: 26, rotation: 9, autoAlpha: 0, duration: .5, ease: 'power2.in', onComplete: () => { gsap.set(receipt, { yPercent: 100, y: 0, x: 0, rotation: 0, autoAlpha: 1 }); receiptOn = false; } });
    cur = 0; acc = 0; renderAmount(); setState('amount');
  }

  /* ---------- recibo ---------- */
  function printReceipt() {
    $('#rAmt').textContent = brl(total());
    const d = new Date();
    $('#rMeta').textContent = d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' · NSU ' + String(Math.floor(Math.random() * 900000) + 100000);
    receiptOn = true;
    gsap.fromTo(receipt, { yPercent: 100 }, { yPercent: reduceMotion ? -12 : -12, duration: reduceMotion ? 0 : 1.9, ease: 'steps(16)', delay: .35 });
  }

  /* ---------- cartão arrastável ---------- */
  const qx = gsap.quickTo(card, 'x', { duration: .35, ease: 'power3.out' }), qy = gsap.quickTo(card, 'y', { duration: .35, ease: 'power3.out' });
  const qr = gsap.quickTo(card, 'rotation', { duration: .45, ease: 'power3.out' }), qry = gsap.quickTo(card, 'rotationY', { duration: .45, ease: 'power3.out' }), qrx = gsap.quickTo(card, 'rotationX', { duration: .45, ease: 'power3.out' });
  let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
  const zone = () => { const r = pt.getBoundingClientRect(); return { l: r.left - 20, r: r.right + 20, t: r.top - 20, b: r.top + r.height * .78 }; };
  const inZone = (x, y) => { const z = zone(); return x > z.l && x < z.r && y > z.t && y < z.b; };
  const clearHold = () => { if (holdCall) { holdCall.kill(); holdCall = null; } };

  function showToast(msg) {
    toast.textContent = msg;
    gsap.timeline().fromTo(toast, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .3, ease: 'power3.out', overwrite: true }).to(toast, { autoAlpha: 0, y: -6, duration: .3, delay: 2.2 });
  }
  function shake(el) { gsap.fromTo(el, { x: 0 }, { x: 10, duration: .06, repeat: 5, yoyo: true, ease: 'power1.inOut', clearProps: 'x' }); }
  function returnCard(ms = 1) {
    gsap.to(card, { x: 0, y: 0, rotation: -7, rotationX: 0, rotationY: 0, scale: 1, duration: ms, ease: 'elastic.out(1,.7)', overwrite: true, onComplete: () => float && float.resume() });
  }

  card.addEventListener('pointerdown', e => {
    if (busy) return;
    if (state !== 'wait') {
      showToast(state === 'amount' ? (total() ? 'Toque em Cobrar primeiro' : 'Digite um valor e toque em Cobrar') : 'Venda em andamento');
      shake(card); return;
    }
    dragging = true; sx = e.clientX; sy = e.clientY; ox = gsap.getProperty(card, 'x'); oy = gsap.getProperty(card, 'y');
    card.setPointerCapture(e.pointerId); card.classList.add('is-drag'); float && float.pause();
    gsap.to(card, { scale: 1.1, duration: .25, ease: 'power2.out', overwrite: 'auto' });
    gsap.to(cardIn, { y: 0, rotation: 0, duration: .25, overwrite: 'auto' });
  });
  card.addEventListener('pointermove', e => {
    if (!dragging) return;
    qx(ox + e.clientX - sx); qy(oy + e.clientY - sy);
    qr(clamp(e.movementX * .9, -22, 22)); qry(clamp(e.movementX * 1.4, -28, 28)); qrx(clamp(-e.movementY * 1.1, -22, 22));
    const r = card.getBoundingClientRect(); card.style.setProperty('--gx', clamp((e.clientX - r.left) / r.width * 100, 0, 100) + '%');
    const inside = inZone(e.clientX, e.clientY);
    pt.classList.toggle('is-near', inside);
    if (inside && !holdCall) holdCall = gsap.delayedCall(.7, () => { holdCall = null; if (dragging) { dragging = false; card.classList.remove('is-drag'); startPay(); } });
    else if (!inside) clearHold();
  });
  const drop = e => {
    if (!dragging) return;
    dragging = false; card.classList.remove('is-drag'); clearHold(); pt.classList.remove('is-near');
    if (inZone(e.clientX, e.clientY)) startPay(); else returnCard(1);
  };
  card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', drop);

  function startPay() {
    busy = true; clearHold(); pt.classList.remove('is-near');
    const r = pt.getBoundingClientRect(), c = card.getBoundingClientRect();
    const nx = c.left + c.width / 2 - gsap.getProperty(card, 'x'), ny = c.top + c.height / 2 - gsap.getProperty(card, 'y');
    gsap.to(card, { x: r.left + r.width * .5 - nx, y: r.top + r.height * .3 - ny, rotation: 0, rotationX: 0, rotationY: 0, scale: .92, duration: .55, ease: 'power3.out', overwrite: true });
    gsap.fromTo(pt, { scale: 1 }, { scale: 1.015, duration: .12, yoyo: true, repeat: 1, delay: .5 });
    setState('proc');
    gsap.delayedCall(1.6, () => {
      setState('ok'); printReceipt();
      gsap.delayedCall(.8, () => { returnCard(1.2); busy = false; });
    });
  }

  /* ---------- entrada com o scroll (suave, ligada ao Lenis) ---------- */
  if (!reduceMotion) {
    const st = { trigger: sec, start: 'top 90%', end: 'top 8%', scrub: true };
    gsap.fromTo(pt, { yPercent: 14, scale: .78 }, { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: st });
    gsap.fromTo('.sim__copy', { opacity: 0, xPercent: -14 }, { opacity: 1, xPercent: 0, ease: 'none', scrollTrigger: st });
    gsap.fromTo('.sim__tray', { opacity: 0, xPercent: 14 }, { opacity: 1, xPercent: 0, ease: 'none', scrollTrigger: st });
  }
  renderAmount();
}

/* ============================================================
   PASSO A PASSO — linha que se preenche com o scroll, passos acendem em sequência
   ============================================================ */
function initSteps() {
  const sec = document.getElementById('passos'); if (!sec) return;
  const steps = [...sec.querySelectorAll('.step')], fill = sec.querySelector('.steps-fill');
  if (reduceMotion) { steps.forEach(s => s.classList.add('on')); gsap.set(fill, { scaleX: 1, scaleY: 1 }); return; }
  gsap.from(sec.querySelectorAll('.section-eyebrow, .section-title'), { y: 40, opacity: 0, stagger: .1, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 80%' } });
  const dot = sec.querySelector('.steps-dot');
  if (dot) gsap.fromTo(dot, { left: '0%', opacity: 0 }, { left: '100%', opacity: 1, duration: 3.2, ease: 'power1.inOut', repeat: -1, repeatDelay: .6, scrollTrigger: { trigger: sec.querySelector('.steps'), start: 'top 85%', toggleActions: 'play pause resume pause' } });
  let last = -1;
  ScrollTrigger.create({
    trigger: sec.querySelector('.steps'), start: 'top 70%', end: 'bottom 60%',
    onUpdate: s => {
      const horiz = matchMedia('(min-width: 901px)').matches;
      gsap.set(fill, horiz ? { scaleX: s.progress, scaleY: 1 } : { scaleY: s.progress, scaleX: 1 });
      const n = Math.min(steps.length, Math.floor(s.progress * steps.length + .12) + (s.progress > 0 ? 1 : 0));
      if (n === last) return;
      steps.forEach((el, i) => {
        const on = i < n;
        if (on && !el.classList.contains('on')) {
          el.classList.add('on');
          gsap.fromTo(el.querySelector('.step-num'), { scale: .6 }, { scale: 1, duration: .7, ease: 'back.out(3)' });
          gsap.fromTo(el.querySelectorAll('.step-body > *'), { y: 14, opacity: .2 }, { y: 0, opacity: 1, stagger: .06, duration: .5, ease: 'power2.out' });
        } else if (!on) el.classList.remove('on');
      });
      last = n;
    }
  });
}

/* ============================================================
   BENTO — microanimações por bloco
   ============================================================ */
function initBento() {
  /* spotlight que segue o cursor em cada bloco */
  document.querySelectorAll('.tile').forEach(t => {
    t.addEventListener('pointermove', e => {
      const r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* tilt 3D do cartão */
  document.querySelectorAll('[data-tilt]').forEach(box => {
    const img = box.querySelector('img');
    box.addEventListener('pointermove', e => {
      const r = box.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width * 2 - 1, ny = (e.clientY - r.top) / r.height * 2 - 1;
      gsap.to(img, { rotationY: nx * 22, rotationX: -ny * 16, scale: 1.05, transformPerspective: 800, duration: .45, ease: 'power2.out', overwrite: true });
      box.style.setProperty('--gx', (50 + nx * 50) + '%');
    });
    box.addEventListener('pointerleave', () => gsap.to(img, { rotationY: 0, rotationX: 0, scale: 1, duration: 1, ease: 'elastic.out(1,.6)', overwrite: true }));
  });

  /* botões magnéticos */
  if (matchMedia('(hover: hover)').matches && !reduceMotion) {
    document.querySelectorAll('.cta-main, .btn-yellow, .btn-dark, .cta-ghost').forEach(b => {
      const qx = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3.out' }), qy = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3.out' });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * .25); qy((e.clientY - r.top - r.height / 2) * .35); });
      b.addEventListener('pointerleave', () => { qx(0); qy(0); });
    });
  }

  if (reduceMotion) {
    document.querySelectorAll('[data-count]').forEach(el => { el.textContent = fmt(+el.dataset.count, el); });
    document.querySelectorAll('.bar i').forEach(i => { i.style.transform = 'scaleX(1)'; });
    return;
  }

  function fmt(v, el) { return v.toLocaleString('pt-BR', { minimumFractionDigits: +(el.dataset.dec || 0), maximumFractionDigits: +(el.dataset.dec || 0) }); }

  /* reveal escalonado de cada bento */
  document.querySelectorAll('.bento').forEach(b => {
    gsap.from(b.querySelectorAll('.tile'), { y: 60, opacity: 0, scale: .96, duration: .9, stagger: { each: .08, from: 'start' }, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 82%' } });
  });
  gsap.from('.section-features > .section-eyebrow, .section-features > .section-title', { y: 40, opacity: 0, stagger: .1, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.section-features', start: 'top 85%' } });
  gsap.from('.biz-head > *', { y: 40, opacity: 0, stagger: .1, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.biz-head', start: 'top 85%' } });

  /* rendimentos: contadores e barras sobem, seguram e recomeçam em loop */
  const rend = document.querySelector('.t-rend');
  if (rend) {
    const nums = [...rend.querySelectorAll('[data-count]')], bars = [...rend.querySelectorAll('.bar i')];
    const o = nums.map(() => ({ v: 0 }));
    const tl = gsap.timeline({ repeat: -1, repeatDelay: .5, scrollTrigger: { trigger: rend, start: 'top 90%', toggleActions: 'play pause resume pause' } });
    nums.forEach((el, i) => { el.textContent = fmt(0, el); tl.to(o[i], { v: +el.dataset.count, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o[i].v, el); } }, i * .25); });
    bars.forEach((b, i) => tl.fromTo(b, { scaleX: 0 }, { scaleX: +b.dataset.to || 1, duration: 1.8, ease: 'expo.out' }, i * .25));
    tl.to(bars, { backgroundColor: '#fff', duration: .25, yoyo: true, repeat: 1 }, '+=1.4')
      .to(o, { v: 0, duration: .7, ease: 'power2.in', onUpdate: () => nums.forEach((el, i) => { el.textContent = fmt(o[i].v, el); }) }, '+=.4')
      .to(bars, { scaleX: 0, duration: .7, ease: 'power2.in' }, '<');
  }

  /* chips do cartão: entram um a um, respiram e saem — em loop */
  const chips = document.querySelectorAll('.card-chips li');
  if (chips.length) {
    gsap.timeline({ repeat: -1, repeatDelay: .4, scrollTrigger: { trigger: '.card-chips', start: 'top 92%', toggleActions: 'play pause resume pause' } })
      .fromTo(chips, { y: 16, opacity: 0, scale: .8 }, { y: 0, opacity: 1, scale: 1, stagger: .15, duration: .6, ease: 'back.out(2.4)' })
      .to(chips, { y: -5, stagger: { each: .12, yoyo: true, repeat: 1 }, duration: .25, ease: 'sine.inOut' }, '+=.9')
      .to(chips, { y: 10, opacity: 0, stagger: .08, duration: .35, ease: 'power2.in' }, '+=1.6');
  }

  /* Pix: ponto viaja do remetente ao destinatário, confirma e reinicia */
  const pix = document.querySelector('.pixa');
  if (pix) {
    const dot = pix.querySelector('.pixa-dot'), ok = pix.querySelector('.pixa-ok'), to = pix.querySelector('.pixa-to'), line = pix.querySelector('.pixa-line i');
    gsap.timeline({ repeat: -1, repeatDelay: .6, scrollTrigger: { trigger: pix, start: 'top 90%', toggleActions: 'play pause resume pause' } })
      .set([ok], { scale: 0, opacity: 0 })
      .fromTo(dot, { left: '0%', scale: .4, opacity: 0 }, { left: '100%', scale: 1, opacity: 1, duration: 1.1, ease: 'power2.inOut' })
      .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, '<')
      .to(dot, { scale: 0, opacity: 0, duration: .2 })
      .to(to, { scale: 1.12, duration: .15, yoyo: true, repeat: 1, ease: 'power1.out' }, '<')
      .to(ok, { scale: 1, opacity: 1, duration: .5, ease: 'back.out(3)' }, '<.1')
      .to(ok, { opacity: 0, scale: .9, duration: .3 }, '+=1.1')
      .to(line, { scaleX: 0, transformOrigin: 'right', duration: .3 }, '<');
  }

  /* linha de crédito: parcelas acendem em sequência */
  const inst = document.querySelectorAll('.inst span');
  if (inst.length) {
    const tl = gsap.timeline({ repeat: -1, repeatDelay: .8, scrollTrigger: { trigger: '.inst', start: 'top 90%', toggleActions: 'play pause resume pause' } });
    inst.forEach((s, i) => tl.to(s, { backgroundColor: '#009EE3', color: '#fff', scale: 1.1, duration: .3, ease: 'back.out(3)' }, i * .35).to(s, { scale: 1, duration: .2 }, i * .35 + .3));
    tl.to(inst, { backgroundColor: '#fff', color: '#282834', duration: .4 }, '+=1');
  }

  /* maquininha: flutua e aprova */
  const pt = document.querySelector('.biz-pos');
  if (pt) {
    gsap.to(pt, { y: -10, rotation: 2, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.timeline({ repeat: -1, repeatDelay: 1.2, scrollTrigger: { trigger: pt, start: 'top 90%', toggleActions: 'play pause resume pause' } })
      .fromTo('.biz-ok', { y: 20, opacity: 0, scale: .8 }, { y: 0, opacity: 1, scale: 1, duration: .6, ease: 'back.out(3)' })
      .to('.biz-ok', { y: -10, opacity: 0, duration: .4 }, '+=1.6');
  }

  /* ícones dos blocos pequenos: sacodem em sequência, para sempre (e de novo ao passar o mouse) */
  document.querySelectorAll('.tile--mini').forEach((t, i) => {
    const ic = t.querySelector('.ico');
    gsap.timeline({ repeat: -1, repeatDelay: 2.6, delay: i * .55, scrollTrigger: { trigger: t, start: 'top 95%', toggleActions: 'play pause resume pause' } })
      .to(ic, { rotation: -14, scale: 1.12, duration: .15, ease: 'power2.out' })
      .to(ic, { rotation: 10, duration: .15 }).to(ic, { rotation: -6, duration: .12 })
      .to(ic, { rotation: 0, scale: 1, duration: .6, ease: 'elastic.out(1,.4)' });
    t.addEventListener('pointerenter', () => gsap.fromTo(ic, { rotation: -12, scale: .85 }, { rotation: 0, scale: 1, duration: .8, ease: 'elastic.out(1,.4)', overwrite: 'auto' }));
  });

  /* cartão do bento flutua sem parar; o brilho varre a cada ciclo */
  gsap.to('.t-card .mini-card-wrap', { y: -12, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  /* faixa final: números entram e CTA */
  gsap.from('.cta-band h2, .cta-band p, .cta-band .btn-dark, .stats > div', { y: 40, opacity: 0, stagger: .09, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: '.cta-band', start: 'top 75%' } });
}

/* nav ativa por seção */
function initNav() {
  const links = [...document.querySelectorAll('.nav-pill a')];
  addEventListener('scroll', () => {
    let cur = links[0];
    links.forEach(a => { const h = a.getAttribute('href'); const s = h.length > 1 && document.querySelector(h); if (s && s.getBoundingClientRect().top < innerHeight * .4) cur = a; });
    links.forEach(a => a.classList.toggle('active', a === cur));
  }, { passive: true });
}

window.addEventListener('DOMContentLoaded', () => {
  initHeroText(); initHeroCard(); initSim(); initSteps(); initBento(); initNav();
});
