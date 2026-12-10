/* =========================================================
   China in Box — Pedido imersivo (conceito)
   Tudo simulado: nenhum dado de cartão é pedido, lido ou guardado.
   ========================================================= */
(() => {
  'use strict';
  const C = window.CIB, brl = C.brl;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const A = p => '../' + p;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const G = C.PRECO_BOWL, B = C.bowls;
  const bowlById = id => B.find(b => b.id === id);
  const readGot = () => { try { return JSON.parse(localStorage.getItem(C.COLECAO_KEY) || '[]').filter(bowlById); } catch (e) { return []; } };

  /* ---------- catálogo ---------- */
  const P = {};
  const yDel = C.delicias.find(d => d.nome === 'Yakisoba Bowl Clássico');
  P.yakisoba = { id: 'yakisoba', nome: C.yakisoba.nome, preco: C.yakisoba.preco, img: A(yDel.img), cut: A('assets/img/yaki-bowl.webp'),
    cat: 'chefe', tag: 'Carro-chefe', desc: yDel.desc, legal: 'Imagem ilustrativa.' };
  const festIds = [];
  C.festival.forEach(f => {
    P[f.id] = { id: f.id, nome: f.nome, preco: f.preco, img: A(f.img), cat: 'festival', code: f.code, pais: f.pais, desc: f.desc };
    festIds.push(f.id);
    (f.extras || []).forEach(x => {
      const b = C.festivalBoxes[x];
      P[x] = { id: x, nome: b.nome, preco: b.preco, img: A(b.img), cat: 'festival', code: b.code, pais: b.pais, desc: b.desc, box: true };
      festIds.push(x);
    });
  });
  const delIds = C.delicias.map(d => {
    if (d.nome === 'Yakisoba Bowl Clássico') return 'yakisoba';
    const id = d.img.replace(/^.*\/(del-[\w]+)\.webp$/, '$1');
    P[id] = { id, nome: d.nome, preco: d.preco, img: A(d.img), cat: 'delicias', tag: d.tag, aPartir: !!d.aPartir, small: !!d.small, desc: d.desc };
    return id;
  });

  Object.values(P).forEach(p => { p.thumb = 'img/t-' + p.img.split('/').pop(); });

  /* ---------- preços nas telas ---------- */
  $$('.js-preco-yaki').forEach(e => e.textContent = brl(P.yakisoba.preco));
  $$('.js-preco-b2').forEach(e => e.textContent = '+ ' + brl(G));
  $$('.js-preco-b3').forEach(e => e.textContent = brl(G));

  /* ---------- estado ---------- */
  const cart = new Map();       // id -> qty
  let comBowl = false;
  let step = 'menu';
  const count = () => { let n = 0; cart.forEach(q => n += q); return n; };
  const subtotal = () => { let s = 0; cart.forEach((q, id) => s += P[id].preco * q); return s; };
  const total = () => subtotal() + (comBowl ? G : 0);

  /* ---------- cardápio ---------- */
  function dishHTML(p) {
    const tag = p.code ? `<span class="dish__tag">${p.code}</span>` : p.tag ? `<span class="dish__tag dish__tag--gold">${p.tag}</span>` : '';
    return `<article class="dish" data-id="${p.id}" tabindex="0" role="button" aria-label="Colocar ${p.nome} na caixinha, ${brl(p.preco)}">
      <img class="dish__img${p.small ? ' is-small' : ''}" src="${p.thumb}" alt="" loading="lazy" decoding="async">
      <div class="dish__body"><h3 class="dish__name">${p.nome}</h3><div class="dish__meta">${tag}<button class="dish__info" type="button" data-id="${p.id}" aria-label="Detalhes de ${p.nome}">Detalhes</button></div>
      <p class="dish__price"><b>${p.aPartir ? '<small>a partir de</small>' : ''}${brl(p.preco)}</b></p></div>
      <button class="dish__add" type="button" data-id="${p.id}" aria-label="Adicionar ${p.nome}"><svg><use href="#i-plus"/></svg></button>
      <span class="dish__qty">0</span></article>`;
  }
  $('#gFest').innerHTML = festIds.map(id => dishHTML(P[id])).join('');
  $('#gDel').innerHTML = delIds.filter(id => id !== 'yakisoba').map(id => dishHTML(P[id])).join('');

  const menu = $('#menu');
  menu.addEventListener('click', e => {
    const info = e.target.closest('.dish__info'); if (info) { openSheet(info.dataset.id); return; }
    const dish = e.target.closest('.dish'); if (dish) addToCart(dish.dataset.id, 1);
  });
  menu.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('dish')) { e.preventDefault(); addToCart(e.target.dataset.id, 1); }
  });

  /* categorias + scroll spy */
  const tabs = $$('.tab'), secs = $$('.msec');
  const tabOn = id => tabs.forEach(b => b.classList.toggle('is-on', b.dataset.go === id));
  tabs.forEach(b => b.addEventListener('click', () => {
    menu.scrollTo({ top: $('#m-' + b.dataset.go).offsetTop - 8, behavior: 'smooth' });
  }));
  let spyRaf = 0;
  menu.addEventListener('scroll', () => {
    if (spyRaf) return;
    spyRaf = requestAnimationFrame(() => {
      spyRaf = 0;
      const y = menu.scrollTop + 90; let cur = secs[0].dataset.sec;
      secs.forEach(s => { if (s.offsetTop <= y) cur = s.dataset.sec; });
      if (menu.scrollTop + menu.clientHeight >= menu.scrollHeight - 4) cur = secs[secs.length - 1].dataset.sec;
      tabOn(cur);
    });
  }, { passive: true });

  /* ---------- a caixinha na mesa ---------- */
  const toast = $('#boxToast'), fallback = $('#boxFallback'), replayBtn = $('#boxReplay');
  let mont = null, closing = false, inBox = null;
  const montReady = window.Montagem.create($('#boxHost'), { base: '../' }).then(m => (mont = m)).catch(() => null);
  function say2(html) {
    toast.innerHTML = html;
    gsap.fromTo(toast, { y: -14, scale: .92, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .45, ease: 'back.out(2)', overwrite: true });
  }
  function showInBox(id, animate) {
    inBox = id;
    replayBtn.hidden = !id;
    say2(id ? `<b>${P[id].nome}</b> na caixinha` : 'Escolha um prato no cardápio');
    montReady.then(() => {
      if (inBox !== id) return;
      if (!mont) { fallback.hidden = !id; if (id) { fallback.src = P[id].img; fallback.alt = P[id].nome; } return; }
      if (!id) mont.reset(); else if (animate) mont.add(id); else mont.set(id);
    });
  }
  replayBtn.addEventListener('click', () => { if (!closing && mont) mont.replay(); });

  /* ---------- pedido ---------- */
  const bag = $('#bag'), bagList = $('#bagList'), toUpsell = $('#toUpsell'), ctaTxt = $('#ctaTxt'), ctaVal = $('#ctaVal');
  function renderBag() {
    bagList.innerHTML = '';
    cart.forEach((q, id) => {
      const p = P[id];
      const li = document.createElement('div'); li.className = 'line'; li.dataset.id = id;
      li.innerHTML = `<img class="line__img" src="${p.thumb}" alt="">
        <p class="line__name">${p.nome}</p><p class="line__price">${brl(p.preco * q)}</p>
        <div class="qty"><button type="button" data-d="-1" aria-label="Menos ${p.nome}"><svg><use href="#i-minus"/></svg></button><b>${q}</b><button type="button" data-d="1" aria-label="Mais ${p.nome}"><svg><use href="#i-plus"/></svg></button></div>`;
      bagList.appendChild(li);
    });
    const n = count();
    bag.classList.toggle('has-items', n > 0);
    toUpsell.disabled = n === 0 || closing;
    ctaTxt.textContent = closing ? 'Fechando a caixinha' : n ? 'Fechar e pedir' : 'Escolha um prato';
    ctaVal.hidden = !n; ctaVal.textContent = brl(subtotal());
    $$('.dish').forEach(d => { const q = cart.get(d.dataset.id) || 0; d.classList.toggle('has-qty', q > 0); $('.dish__qty', d).textContent = q; });
  }
  function addToCart(id, qty) {
    if (closing || !P[id]) return;
    cart.set(id, (cart.get(id) || 0) + qty);
    renderBag();
    showInBox(id, true);
    const line = $(`.line[data-id="${id}"]`, bagList); if (line) bagList.scrollTop = line.offsetTop - bagList.offsetTop;
    const d = $(`.dish[data-id="${id}"]`); if (d) gsap.fromTo(d, { scale: .96 }, { scale: 1, duration: .45, ease: 'back.out(3)', overwrite: true, clearProps: 'transform' });
  }
  bagList.addEventListener('click', e => {
    const b = e.target.closest('button[data-d]'); if (!b || closing) return;
    const id = b.closest('.line').dataset.id;
    if (+b.dataset.d > 0) { addToCart(id, 1); return; }
    const q = cart.get(id) - 1;
    if (q <= 0) cart.delete(id); else cart.set(id, q);
    renderBag();
    if (q <= 0 && inBox === id) showInBox(Array.from(cart.keys()).pop() || null, false);
  });
  toUpsell.addEventListener('click', () => {
    if (!count() || closing || going) return;
    closing = true; renderBag(); replayBtn.hidden = true; say2('Fechando a caixinha');
    const shut = mont ? mont.close() : Promise.resolve();
    Promise.race([shut, new Promise(r => setTimeout(r, 3200))]).then(() => { say2('Caixinha fechada'); setTimeout(() => go('upsell'), 420); });
  });

  /* ---------- folha de detalhe ---------- */
  const sheet = $('#sheet'), sheetCard = $('#sheetCard');
  let shId = null, shQty = 1;
  function shTotal() { $('#shQty').textContent = shQty; $('#shTot').textContent = brl(P[shId].preco * shQty); }
  function openSheet(id) {
    const p = P[id]; shId = id; shQty = 1;
    const img = $('#shImg');
    const useCut = id === 'yakisoba';
    img.src = useCut ? p.cut : p.img; img.alt = p.nome;
    img.className = p.small ? 'is-small' : useCut ? 'is-cut' : '';
    $('#shStamp').textContent = p.code || '';
    $('#shLegal').textContent = p.legal || '';
    $('#shK').innerHTML = '<i class="kicker__dot"></i>' + (p.cat === 'festival' ? 'Festival Oriental · ' + p.pais : p.cat === 'chefe' ? 'O carro-chefe' : 'Delícias que cabem no bolso');
    $('#shName').textContent = p.nome;
    $('#shDesc').textContent = p.desc;
    $('#shFrom').textContent = p.aPartir ? 'A partir de' : '';
    $('#shPrice').textContent = brl(p.preco);
    shTotal();
    sheet.hidden = false;
    gsap.fromTo('#sheetBg', { opacity: 0 }, { opacity: 1, duration: .3 });
    gsap.fromTo(sheetCard, { opacity: 0, y: 40, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .55, ease: 'power3.out' });
    gsap.fromTo('#shImg', { scale: 1.12 }, { scale: 1, duration: 1, ease: 'power3.out' });
    $('#shAdd').focus({ preventScroll: true });
  }
  function closeSheet(cb) {
    gsap.to('#sheetBg', { opacity: 0, duration: .25 });
    gsap.to(sheetCard, { opacity: 0, y: 30, scale: .97, duration: .28, ease: 'power2.in', onComplete: () => { sheet.hidden = true; cb && cb(); } });
  }
  $('#shMinus').addEventListener('click', () => { shQty = Math.max(1, shQty - 1); shTotal(); });
  $('#shPlus').addEventListener('click', () => { shQty = Math.min(9, shQty + 1); shTotal(); });
  $('#shX').addEventListener('click', () => closeSheet());
  $('#sheetBg').addEventListener('click', () => closeSheet());
  $('#shAdd').addEventListener('click', () => { const id = shId, q = shQty; closeSheet(() => addToCart(id, q)); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

  /* ---------- troca de etapa ---------- */
  const stages = { menu: $('#sMenu'), upsell: $('#sUpsell'), pay: $('#sPay'), reveal: $('#sReveal') };
  const ORDER = ['menu', 'upsell', 'pay', 'reveal'];
  const wipe = $('#wipe');
  let going = false;
  function paintSteps() {
    const i = ORDER.indexOf(step);
    $$('#steps li').forEach((li, k) => { li.classList.toggle('is-on', k === i); li.classList.toggle('is-done', k < i); });
  }
  function go(next) {
    if (going || next === step) return; going = true;
    gsap.timeline({ onComplete: () => { going = false; } })
      .set(wipe, { y: 0, yPercent: 102, visibility: 'visible' })
      .to(wipe, { yPercent: 0, duration: .5, ease: 'power3.in' })
      .add(() => {
        leave[step] && leave[step]();
        stages[step].classList.remove('is-on');
        step = next; document.body.dataset.step = next; paintSteps();
        stages[next].classList.add('is-on');
        enter[next] && enter[next]();
      })
      .to(wipe, { yPercent: -102, duration: .6, ease: 'power3.out' }, '+=.08')
      .set(wipe, { visibility: 'hidden' });
  }
  const enter = {}, leave = {};
  enter.menu = () => {
    closing = false; renderBag();
    mont && mont.setVisible(true);
    const last = inBox && cart.has(inBox) ? inBox : Array.from(cart.keys()).pop() || null;
    showInBox(last, false);
  };
  leave.menu = () => { mont && mont.setVisible(false); };

  /* ---------- 2. Bowl Colecionável ---------- */
  const peek = $('#upPeek'), upBowls = $('#upBowls'), PEEK = peek.textContent;
  const ubs = ['cabra', 'paixao', 'criatividade', 'prosperidade'].map((id, i) => {
    const b = bowlById(id), el = document.createElement('button');
    el.type = 'button'; el.className = 'ub'; el.dataset.id = id; el.setAttribute('aria-label', `Bowl ${b.nome}. ${b.frase}`);
    el.innerHTML = `<canvas aria-hidden="true"></canvas><span class="ub__name">${b.nome}</span><span class="ub__own">Já na sua coleção</span>`;
    upBowls.appendChild(el);
    const o = { el, i, view: window.Bowl3D.create($('canvas', el), A(b.img)), spin: 0, hov: 0 };
    const flip = () => { if (!gsap.isTweening(o)) gsap.to(o, { spin: o.spin + Math.PI * 2, duration: 1.15, ease: 'power3.inOut' }); };
    const on = () => { peek.textContent = b.frase; gsap.to(o, { hov: 1, duration: .45 }); flip(); };
    const off = () => { peek.textContent = PEEK; gsap.to(o, { hov: 0, duration: .5 }); };
    el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off);
    el.addEventListener('focus', on); el.addEventListener('blur', off);
    el.addEventListener('click', flip);
    return o;
  });
  function drawUp(time) {
    ubs.forEach(o => {
      const t = time + o.i * 1.7;
      o.view.set({ ry: (1.5 - o.i) * .14 * (1 - o.hov) + Math.sin(t * .8) * .12 * (1 - o.hov * .5) + o.spin, rx: -.62 * (1 - o.hov) - .12 * o.hov + Math.cos(t * .66) * .05, rz: Math.sin(t * .5) * .03, scale: .94 + o.hov * .06 });
      o.view.draw();
    });
  }
  enter.upsell = () => {
    const got = readGot();
    ubs.forEach(o => o.el.classList.toggle('is-own', got.includes(o.el.dataset.id)));
    window.Bowl3D.fitAll(); drawUp(gsap.ticker.time);
    gsap.set(ubs.map(o => o.el), { y: 0, rotation: 0 });
    gsap.fromTo('.up__copy > *', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, stagger: .08, ease: 'power3.out', delay: .15 });
    gsap.fromTo(ubs.map(o => o.el), { y: -innerHeight * .5, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .12, ease: 'back.out(1.1)', delay: .25 });
    gsap.fromTo('.up__cta > *', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, stagger: .1, ease: 'power3.out', delay: .8 });
  };
  gsap.ticker.add(time => { if (step === 'upsell') drawUp(time); });
  $('#upYes').addEventListener('click', () => {
    if (going) return; comBowl = true;
    const els = ubs.map(o => o.el);
    gsap.timeline()
      .to(els, { y: -30, duration: .25, stagger: .05, ease: 'power2.out' })
      .to(els, { y: innerHeight, rotation: () => rand(-30, 30), duration: .55, stagger: .05, ease: 'power3.in' })
      .add(() => go('pay'), '-=.25');
  });
  $('#upNo').addEventListener('click', () => { if (going) return; comBowl = false; go('pay'); });
  $('#backMenu').addEventListener('click', () => go('menu'));

  /* ---------- 3. Pagamento (maquininha genérica) ---------- */
  const pt = $('#pt'), receipt = $('#receipt'), card = $('#dragcard'), cardIn = $('#dragcardIn'), hint = $('#trayHint'), toastEl = $('#ptToast'), toReveal = $('#toReveal');
  const views = { amount: $('[data-v=amount]'), wait: $('[data-v=wait]'), pin: $('[data-v=pin]'), proc: $('[data-v=proc]'), ok: $('[data-v=ok]') };
  const PHINTS = { amount: 'Toque em <b>Cobrar</b><br>na maquininha', wait: 'Agora arraste o cartão<br>até a maquininha', pin: 'Digitando a senha…', proc: 'Processando…', ok: 'Pagamento aprovado!<br>Seu pedido já vai sair.' };
  let pState = 'amount', pBusy = false, holdCall = null, dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
  const cardFloat = gsap.to(cardIn, { y: -10, rotation: 1.6, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
  const qx = gsap.quickTo(card, 'x', { duration: .35, ease: 'power3.out' }), qy = gsap.quickTo(card, 'y', { duration: .35, ease: 'power3.out' }),
        qr = gsap.quickTo(card, 'rotation', { duration: .45, ease: 'power3.out' }), qry = gsap.quickTo(card, 'rotationY', { duration: .45, ease: 'power3.out' }),
        qrx = gsap.quickTo(card, 'rotationX', { duration: .45, ease: 'power3.out' });
  const fmt = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const hhmm = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  function setP(next, instant) {
    const prev = views[pState]; pState = next;
    if (instant) { Object.values(views).forEach(v => gsap.set(v, { autoAlpha: 0, y: 0 })); gsap.set(views[next], { autoAlpha: 1 }); }
    else {
      gsap.to(prev, { autoAlpha: 0, y: -12, duration: .22, ease: 'power2.in', overwrite: true });
      gsap.fromTo(views[next], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .45, delay: .16, ease: 'power3.out', overwrite: true });
    }
    const ready = next === 'wait';
    card.classList.toggle('is-ready', ready); pt.classList.toggle('is-ready', ready);
    hint.innerHTML = PHINTS[next]; hint.classList.toggle('is-ready', ready || next === 'ok');
    $('#btnCharge').classList.toggle('is-pulse', next === 'amount');
    if (next === 'ok' && !instant) {
      gsap.fromTo($('.v-check path', views.ok), { strokeDashoffset: 30 }, { strokeDashoffset: 0, duration: .6, delay: .5, ease: 'power2.out' });
      gsap.fromTo($('.v-check', views.ok), { scale: .5 }, { scale: 1, duration: .7, delay: .3, ease: 'back.out(2.5)' });
    }
  }
  function say(m) { toastEl.textContent = m; gsap.timeline().fromTo(toastEl, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .3, overwrite: true }).to(toastEl, { autoAlpha: 0, duration: .3, delay: 1.8 }); }
  function shake(el) { gsap.fromTo(el, { x: 0 }, { x: 10, duration: .06, repeat: 5, yoyo: true, ease: 'power1.inOut', clearProps: 'x' }); }

  function orderLines() {
    const L = [];
    cart.forEach((q, id) => L.push({ img: P[id].thumb, nome: P[id].nome, q, v: P[id].preco * q }));
    if (comBowl) L.push({ g: true, nome: 'Bowl Colecionável', q: 1, v: G });
    return L;
  }
  enter.pay = () => {
    const L = orderLines(), t = total();
    $('#payList').innerHTML = L.map(l => `<li class="${l.g ? 'pl-g' : ''}">${l.g ? '<span class="pl-q">?</span>' : `<img src="${l.img}" alt="">`}<span><b>${l.nome}</b><small>${l.g ? 'Mistérios do Zodíaco' : 'Qtd. ' + l.q}</small></span><em>${brl(l.v)}</em></li>`).join('');
    $('#payTotal').textContent = brl(t);
    $('#amtNum').textContent = fmt(t); $('#waitAmt').textContent = brl(t); $('#okAmt').textContent = brl(t); $('#rAmt').textContent = brl(t);
    const max = 5, shown = L.slice(0, max);
    $('#rItems').innerHTML = shown.map(l => `<li class="${l.g ? 'r-g' : ''}"><span>${l.q}x ${l.nome}</span><span>${fmt(l.v)}</span></li>`).join('') + (L.length > max ? `<li><span>+ ${L.length - max} item(ns)</span><span></span></li>` : '') + '<li><span>Cupom MATEUS20</span><span>aplicado</span></li>';
    $$('.v-status span:first-child', pt).forEach(s => s.textContent = hhmm());
    pBusy = false; setP('amount', true);
    gsap.set(receipt, { yPercent: 100 }); gsap.set(card, { x: 0, y: 0, rotation: -7, rotationX: 0, rotationY: 0, scale: 1, transformPerspective: 900 });
    toReveal.hidden = true; cardFloat.play(); gsap.set('.pay__head', { autoAlpha: 1, y: 0 });
    gsap.fromTo('.pay__sum', { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: .8, ease: 'power3.out', delay: .15 });
    gsap.fromTo(pt, { y: 140, opacity: 0, rotation: -4 }, { y: 0, opacity: 1, rotation: 0, duration: 1, ease: 'power4.out', delay: .25 });
    gsap.fromTo('.pay__tray > :not(.pt-toast)', { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: .8, stagger: .07, ease: 'power3.out', delay: .35 });
  };
  leave.pay = () => { cardFloat.pause(); };
  $('#backUp').addEventListener('click', () => { if (!pBusy) go('upsell'); });
  $('#pad').addEventListener('click', e => { if (e.target.closest('button')) say('O valor já vem do seu pedido'); });
  $('#btnCharge').addEventListener('click', () => { if (pState === 'amount') setP('wait'); });
  $('#btnCancel').addEventListener('click', () => { if (pState === 'wait') setP('amount'); });

  function zone() { const r = pt.getBoundingClientRect(); return { l: r.left - 30, r: r.right + 30, t: r.top - 20, b: r.top + r.height * .8 }; }
  function inZone(x, y) { const z = zone(); return x > z.l && x < z.r && y > z.t && y < z.b; }
  function clearHold() { if (holdCall) { holdCall.kill(); holdCall = null; } }
  function returnCard(d) { card.classList.remove('is-paying'); gsap.to(card, { x: 0, y: 0, rotation: -7, rotationX: 0, rotationY: 0, scale: 1, duration: d, ease: 'elastic.out(1,.7)', overwrite: true, onComplete: () => cardFloat.resume() }); }
  card.tabIndex = 0; card.setAttribute('role', 'button');
  card.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && pState === 'wait' && !pBusy) { e.preventDefault(); startPay(); } });
  card.addEventListener('pointerdown', e => {
    if (pBusy) return;
    if (pState !== 'wait') { say(pState === 'amount' ? 'Toque em Cobrar primeiro' : 'Pagamento já aprovado'); shake(card); return; }
    dragging = true; sx = e.clientX; sy = e.clientY; ox = gsap.getProperty(card, 'x'); oy = gsap.getProperty(card, 'y');
    card.setPointerCapture(e.pointerId); card.classList.add('is-drag'); cardFloat.pause();
    gsap.to(card, { scale: 1.08, duration: .25, ease: 'power2.out', overwrite: 'auto' }); gsap.to(cardIn, { y: 0, rotation: 0, duration: .25, overwrite: 'auto' });
  });
  card.addEventListener('pointermove', e => {
    if (!dragging) return;
    qx(ox + e.clientX - sx); qy(oy + e.clientY - sy);
    qr(clamp(e.movementX * .9, -22, 22)); qry(clamp(e.movementX * 1.4, -28, 28)); qrx(clamp(-e.movementY * 1.1, -22, 22));
    const r = card.getBoundingClientRect(); card.style.setProperty('--gx', clamp((e.clientX - r.left) / r.width * 100, 0, 100) + '%');
    const inside = inZone(e.clientX, e.clientY); pt.classList.toggle('is-near', inside);
    if (inside && !holdCall) holdCall = gsap.delayedCall(.6, () => { holdCall = null; if (dragging) { dragging = false; card.classList.remove('is-drag'); startPay(); } });
    else if (!inside) clearHold();
  });
  function drop(e) { if (!dragging) return; dragging = false; card.classList.remove('is-drag'); clearHold(); pt.classList.remove('is-near'); if (inZone(e.clientX, e.clientY)) startPay(); else returnCard(1); }
  card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', drop);

  function startPay() {
    pBusy = true; clearHold(); pt.classList.remove('is-near'); cardFloat.pause();
    const r = pt.getBoundingClientRect(), c = card.getBoundingClientRect();
    const nx = c.left + c.width / 2 - gsap.getProperty(card, 'x'), ny = c.top + c.height / 2 - gsap.getProperty(card, 'y');
    card.classList.add('is-paying');
    gsap.to(card, { x: r.left + r.width * .5 - nx, y: r.top + r.height * .02 - ny, rotation: -4, rotationX: 0, rotationY: 0, scale: .82, duration: .55, ease: 'power3.out', overwrite: true });
    setP('pin');
    const dots = $$('#pinDots i'); dots.forEach(d => d.classList.remove('on'));
    const tl = gsap.timeline();
    dots.forEach((d, i) => tl.add(() => d.classList.add('on'), .75 + i * .22));
    tl.add(() => setP('proc'), 1.9)
      .add(() => { setP('ok'); printReceipt(); returnCard(1.2); }, 3.4)
      .add(() => { toReveal.hidden = false; gsap.fromTo(toReveal, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5, ease: 'back.out(2)' }); toReveal.focus({ preventScroll: true }); }, 5);
  }
  function printReceipt() {
    const d = new Date();
    $('#rMeta').textContent = d.toLocaleDateString('pt-BR') + ' ' + hhmm() + ' · NSU ' + (Math.floor(Math.random() * 900000) + 100000);
    gsap.to('.pay__head', { autoAlpha: 0, y: -20, duration: .4, delay: .2 });
    gsap.fromTo(receipt, { yPercent: 100 }, { yPercent: -2, duration: 1.6, ease: 'steps(16)', delay: .3 });
  }
  toReveal.addEventListener('click', () => go('reveal'));

  /* ---------- 4. Surpresa ---------- */
  const obox = $('#obox'), pop = $('#oboxPop'), rays = $('#rvRays'), conf = $('#rvConf'), win = $('#rvWin'), rvCopy = $('#rvCopy');
  const ofl = $('.tb__flap--l', obox), ofr = $('.tb__flap--r', obox), ohandle = $('.tb__handle', obox), oseal = $('.obox__seal', obox), ohint = $('#oboxHint');
  const CONF = ['#FBEBE2', '#F29383', '#161513', '#E5242C', '#EB5545', '#FFFFFF'];
  const confPool = Array.from({ length: 36 }, (_, i) => { const c = document.createElement('i'); c.style.background = CONF[i % CONF.length]; c.style.opacity = 0; conf.appendChild(c); return c; });
  let opened = false, oBusy = false, raysTw = null, lastG = null, prize = null, prizeTw = null;
  const food = $('#oboxFood');
  const prizes = {};
  B.forEach(b => { const c = document.createElement('canvas'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Bowl colecionável ${b.nome}`); c.setAttribute('aria-hidden', 'true'); pop.appendChild(c); prizes[b.id] = window.Bowl3D.create(c, A(b.img)); });
  const rvSlots = $('#rvSlots');
  B.forEach(b => { const d = document.createElement('div'); d.className = 'slot'; d.dataset.id = b.id; d.title = b.nome; d.innerHTML = `<i>?</i><img src="${A(b.img)}" alt=""><span>${b.nome}</span>`; rvSlots.appendChild(d); });
  function paintCol(fresh) {
    const got = readGot();
    $$('.slot', rvSlots).forEach(s => { s.classList.toggle('is-got', got.includes(s.dataset.id)); s.classList.toggle('is-new', s.dataset.id === fresh); });
    $('#rvCount').textContent = `${got.length}/4`;
  }
  function confetti() {
    confPool.forEach(c => {
      const a = rand(-Math.PI * .95, -Math.PI * .05), v = rand(240, 560);
      gsap.fromTo(c, { x: 0, y: 0, rotation: 0, opacity: 1 }, { x: Math.cos(a) * v, y: Math.sin(a) * v + rand(300, 460), rotation: rand(-540, 540), opacity: 0, duration: rand(1.4, 2.2), ease: 'power1.out', overwrite: true });
    });
  }
  enter.reveal = () => {
    opened = false; oBusy = false; worldReset();
    $('#rvOrder').textContent = 'Pedido #' + (Math.floor(Math.random() * 9000) + 1000);
    $('#rvTitle').textContent = 'Seu pedido chegou!';
    $('#rvDesc').innerHTML = comBowl ? 'Tem um <b>Bowl Colecionável</b> aí dentro.<br>Toque na caixa para abrir.' : 'Quentinho e fechado do jeito certo.<br>Toque na caixa para abrir.';
    gsap.set([ofl, ofr], { rotation: 0, x: 0 }); gsap.set(ohandle, { rotation: 0, y: 0 }); gsap.set(oseal, { scale: 1, opacity: 1 });
    gsap.set(pop, { y: 120, scale: .6, opacity: 0 }); gsap.set(food, { opacity: 0 }); gsap.set(Object.values(prizes).map(v => v.canvas), { opacity: 0 });
    prizeTw && prizeTw.kill(); prizeTw = null; prize = null;
    gsap.set(rays, { opacity: .001, scale: .4, rotation: 0 }); gsap.set(win, { autoAlpha: 0 }); gsap.set(rvCopy, { autoAlpha: 1 });
    ohint.style.visibility = 'visible';
    gsap.fromTo(obox, { y: -innerHeight * .9, rotation: -8 }, { y: 0, rotation: 0, duration: 1.1, ease: 'bounce.out', delay: .2 });
    gsap.fromTo('.rv__copy > *', { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: .7, stagger: .08, ease: 'power3.out', delay: .45 });
  };
  leave.reveal = () => { raysTw && raysTw.kill(); raysTw = null; prizeTw && prizeTw.kill(); prizeTw = null; worldReset(); };

  /* ---------- mundos dos bowls ---------- */
  const sReveal = stages.reveal, burst = $('#wBurst'), worldEls = {};
  $$('.w', $('#worlds')).forEach(w => { worldEls[w.dataset.w] = w; });
  const BURST = { paixao: '#E5242C', cabra: '#FBEBE2', prosperidade: '#9E1818', criatividade: '#F29383' };
  let worldTls = [], curWorld = null;
  // brasas e pétalas: posições fixas, animação só em CSS (compositor)
  const scatter = (list, size) => list.forEach((e, i) => {
    e.style.left = (4 + ((i * 37) % 92)) + '%';
    e.style.setProperty('--t', (4 + (i % 5) * .7) + 's');
    e.style.setProperty('--dl', (-(i * .53) % 5).toFixed(2) + 's');
    e.style.setProperty('--dx', ((i % 2 ? 1 : -1) * (20 + (i * 13) % 70)) + 'px');
    if (size) e.style.width = e.style.height = (5 + (i % 4) * 2) + 'px';
  });
  scatter($$('.w__embers i'), true); scatter($$('.w__fall i'));
  // parallax do mouse: move camadas inteiras (transform), nunca o SVG interno
  const plx = $$('.w__l', $('#worlds')).map(l => ({ d: +l.dataset.d, x: gsap.quickTo(l, 'x', { duration: .9, ease: 'power3.out' }), y: gsap.quickTo(l, 'y', { duration: .9, ease: 'power3.out' }) }));
  sReveal.addEventListener('pointermove', e => {
    if (!curWorld) return;
    const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
    plx.forEach(p => { p.x(-nx * 60 * p.d); p.y(-ny * 36 * p.d); });
  });
  function worldReset() {
    worldTls.forEach(t => t.kill()); worldTls = []; curWorld = null;
    sReveal.classList.remove('is-world');
    Object.values(worldEls).forEach(w => w.classList.remove('is-on'));
    gsap.set(burst, { scale: 0, opacity: 0 });
    gsap.set($$('.w__l', $('#worlds')), { x: 0, y: 0 });
    gsap.set($$('.w-anim, .w__pearl', $('#worlds')), { clearProps: 'transform,translate,rotate,scale,opacity' });
  }
  function worldIntro(id) {
    const w = worldEls[id], T = [], q = s => $(s, w);
    const loop = (t, vars) => T.push(gsap.to(t, Object.assign({ ease: 'sine.inOut', yoyo: true, repeat: -1 }, vars)));
    if (id === 'paixao') {
      const dr = q('.w-dragon'), pearl = q('.w__pearl');
      gsap.set(pearl, { left: '13%', top: '22%' });
      T.push(gsap.timeline()
        .fromTo(dr, { x: innerWidth * .75, y: -innerHeight * .25, rotation: 18, scale: 1.3 }, { x: -innerWidth * .12, y: innerHeight * .04, rotation: -6, scale: 1.08, duration: 1.1, ease: 'power2.inOut' })
        .to(dr, { x: 0, y: 0, rotation: 0, scale: 1, duration: 1, ease: 'back.out(1.4)' })
        .fromTo(pearl, { scale: 0 }, { scale: 1, duration: .7, ease: 'back.out(2)' }, '-=.6'));
      loop(dr, { y: -14, rotation: .8, duration: 3.2, delay: 2.1 });
      loop(pearl, { scale: 1.18, duration: 1.4, delay: 2.8 });
      T.push(gsap.fromTo(q('.w-flames'), { y: 220 }, { y: 0, duration: 1.1, ease: 'back.out(1.5)' }));
      loop(q('.w-flames'), { y: 14, duration: 1.1, delay: 1.2 });
      T.push(gsap.fromTo(q('.wi-chama-l'), { x: -300 }, { x: 0, duration: 1, ease: 'power3.out' }));
      T.push(gsap.fromTo(q('.wi-chama-r'), { x: 200 }, { x: 0, duration: 1, ease: 'power3.out' }));
    } else if (id === 'cabra') {
      T.push(gsap.fromTo(q('.wi-nv-l'), { x: -520 }, { x: 0, duration: 1.3, ease: 'power3.out' }));
      T.push(gsap.fromTo(q('.wi-nv-r'), { x: 420 }, { x: 0, duration: 1.3, ease: 'power3.out' }));
      T.push(gsap.fromTo(q('.w-cl-near'), { y: 240 }, { y: 0, duration: 1.1, ease: 'power3.out', delay: .1 }));
      T.push(gsap.fromTo(q('.w-spirals'), { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: 'power3.out', delay: .2 }));
      loop(q('.w-cl-far'), { x: 46, duration: 7 });
      loop(q('.w-cl-near'), { x: -26, duration: 5, delay: 1.3 });
      loop(q('.wi-nv-l'), { y: -12, duration: 3.4, delay: 1.4 });
      loop(q('.wi-nv-r'), { y: 14, duration: 3.9, delay: 1.4 });
    } else if (id === 'prosperidade') {
      const a = q('.w-wheel'), b = q('.w-wheel2');
      T.push(gsap.fromTo(a, { scale: .2, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: 'power3.out' }));
      T.push(gsap.fromTo(b, { scale: .2, opacity: 0 }, { scale: 1, opacity: .5, duration: 1.2, ease: 'power3.out', delay: .15 }));
      T.push(gsap.fromTo(a, { rotation: -120 }, { rotation: 240, duration: 90, ease: 'none', repeat: -1 }));
      T.push(gsap.fromTo(b, { rotation: 90 }, { rotation: -270, duration: 60, ease: 'none', repeat: -1 }));
    } else {
      const rings = $$('.w-petals', w);
      T.push(gsap.fromTo(rings, { scale: .15, rotation: -80, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.5, stagger: .16, ease: 'back.out(1.2)' }));
      rings.forEach((r, i) => loop(r, { rotation: (i % 2 ? -1 : 1) * 9, scale: 1.035, duration: 4 + i * .6, delay: 2.1 }));
    }
    return T;
  }
  function worldOpen(g) {
    worldReset(); curWorld = g.id;
    const w = worldEls[g.id];
    burst.style.background = BURST[g.id];
    worldTls.push(gsap.timeline()
      .fromTo(burst, { scale: 0, opacity: 1 }, { scale: Math.hypot(innerWidth, innerHeight) / 90, duration: .55, ease: 'power2.in' })
      .add(() => {
        w.classList.add('is-on'); sReveal.classList.add('is-world');
        gsap.set(rays, { opacity: 0 }); raysTw && raysTw.pause();
        worldTls.push(...worldIntro(g.id));
      })
      .to(burst, { opacity: 0, duration: .6, ease: 'power1.out' }));
  }
  function openOrder() {
    if (opened || oBusy || step !== 'reveal') return; oBusy = true; ohint.style.visibility = 'hidden';
    let g = null, view = null;
    if (comBowl) {
      const got = readGot(), missing = B.filter(x => !got.includes(x.id) && x.id !== lastG);
      const pool = missing.length ? missing : B.filter(x => x.id !== lastG);
      g = pool[Math.floor(Math.random() * pool.length)]; lastG = g.id; prize = g.id;
      if (!got.includes(g.id)) { got.push(g.id); try { localStorage.setItem(C.COLECAO_KEY, JSON.stringify(got)); } catch (e) {} }
      view = prizes[g.id]; view.canvas.setAttribute('aria-hidden', 'false'); gsap.set(view.canvas, { opacity: 1 });
    } else {
      const first = cart.has('yakisoba') ? 'yakisoba' : cart.keys().next().value;
      food.src = first === 'yakisoba' ? P.yakisoba.cut : P[first].thumb;
      food.style.borderRadius = first === 'yakisoba' ? '0' : '50%';
      food.style.aspectRatio = '1'; food.style.objectFit = 'cover';
      gsap.set(food, { opacity: 1 });
    }
    paintCol(g && g.id);
    const rot = { y: -Math.PI * 3, x: .5 };
    const paint = () => { view.set({ ry: rot.y, rx: rot.x }); view.draw(); };
    if (view) { view.fit(); paint(); }
    $('#rvK').textContent = comBowl ? 'Veio na sua caixinha o bowl' : 'Bom apetite!';
    $('#rvName').textContent = comBowl ? g.nome : 'Pedido entregue';
    $('#rvTrait').textContent = comBowl ? g.frase : `Da próxima vez, por mais ${brl(G)}, leve um Bowl Colecionável.`;
    $('#rvItems').innerHTML = orderLines().map(l => `<li>${l.g ? '★ ' : l.q + 'x '}${l.nome}</li>`).join('');
    gsap.timeline({ onComplete: () => {
      oBusy = false; opened = true;
      if (view) prizeTw = gsap.to(rot, { keyframes: [{ y: .34, x: -.3 }, { y: -.34, x: -.42 }, { y: 0, x: -.34 }], duration: 6.5, ease: 'sine.inOut', repeat: -1, onUpdate: paint });
    } })
      .to(obox, { rotation: -4, duration: .07, yoyo: true, repeat: 5, ease: 'sine.inOut' })
      .to(obox, { rotation: 0, scaleY: .92, scaleX: 1.05, duration: .12, transformOrigin: '50% 100%' })
      .to(obox, { scaleY: 1, scaleX: 1, duration: .4, ease: 'elastic.out(1,.4)' })
      .to(oseal, { scale: 0, opacity: 0, duration: .25, ease: 'back.in(2)' }, '<')
      .to(ofl, { rotation: -128, x: -24, duration: .55, ease: 'back.out(1.6)' }, '<')
      .to(ofr, { rotation: 128, x: 24, duration: .55, ease: 'back.out(1.6)' }, '<')
      .to(ohandle, { rotation: -26, y: 10, duration: .5, ease: 'back.out(2)' }, '<')
      .to(rays, { opacity: 1, scale: 1, duration: .6, ease: 'power2.out' }, '<')
      .fromTo(pop, { y: 120, scale: .6, opacity: 0 }, { y: comBowl ? -225 : -190, scale: 1.04, opacity: 1, duration: .85, ease: 'back.out(1.6)' }, '<.05')
      .to(rot, { y: 0, x: -.34, duration: 1.7, ease: 'power3.out', onUpdate: () => view && paint() }, '<')
      .add(() => { if (g) worldOpen(g); }, '<-.15')
      .add(confetti, '<.4')
      .to(rvCopy, { autoAlpha: 0, x: -20, duration: .3 }, '<')
      .fromTo(win, { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: .6, ease: 'power3.out' }, '<.25');
    raysTw = gsap.to(rays, { rotation: '+=360', duration: 24, ease: 'none', repeat: -1 });
  }
  obox.addEventListener('click', openOrder);
  $('#again').addEventListener('click', () => {
    cart.clear(); comBowl = false; renderBag();
    inBox = null; menu.scrollTop = 0; tabOn('chefe');
    go('menu');
  });

  /* ---------- splash: exatamente 3 s desde o início da navegação ---------- */
  const LOADER_MS = 3000, OUT_MS = 450;
  const loader = $('#loader');
  setTimeout(() => loader.classList.add('is-out'), Math.max(0, LOADER_MS - OUT_MS - performance.now()));
  setTimeout(() => {
    loader.remove(); document.body.classList.remove('is-loading'); window.__loaderDone = performance.now();
    menu.scrollTop = 0;
    gsap.from('.tabs > *', { y: -16, opacity: 0, duration: .6, stagger: .06, ease: 'power3.out' });
    gsap.from('.dish--chefe, #gFest .dish', { y: 30, opacity: 0, duration: .6, stagger: .05, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.from('.order', { y: 40, opacity: 0, duration: .7, ease: 'power3.out', delay: .1 });
    // prato escolhido no site (?prato=id) já cai na caixinha
    const pre = new URLSearchParams(location.search).get('prato');
    if (pre && P[pre]) setTimeout(() => addToCart(pre, 1), 500);
  }, Math.max(0, LOADER_MS - performance.now()));
  renderBag(); paintSteps();
  gsap.set(card, { rotation: -7, transformPerspective: 900 });
  // warm-up escondido pelo splash: decodifica imagens e rasteriza cada etapa uma vez
  const raf2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  (async () => {
    try {
      const imgs = $$('img').filter(im => im.getAttribute('src')); imgs.forEach(im => { im.loading = 'eager'; });
      const extra = Object.values(P).map(p => { const i = new Image(); i.src = p.img; return i; });
      const bowlsReady = ubs.map(o => o.view.ready).concat(Object.values(prizes).map(v => v.ready));
      await Promise.race([Promise.all(imgs.concat(extra).map(im => (im.decode ? im.decode() : Promise.resolve()).catch(() => {})).concat(bowlsReady, montReady.then(async m => { if (!m) return; await m.warm('coreia'); await Promise.all(Object.keys(P).map(m.preload)); }))), new Promise(r => setTimeout(r, 1500))]);
      window.Bowl3D.fitAll(); drawUp(0); Object.values(prizes).forEach(v => v.draw(true));
      const deadline = LOADER_MS - OUT_MS - 350, late = () => performance.now() > deadline;
      const W = window.__warm = [];
      for (const k of ['pay', 'reveal', 'upsell']) {
        if (late()) break; W.push(k + '@' + Math.round(performance.now()));
        stages[k].classList.add('is-on');
        if (k === 'pay') { Object.values(views).forEach(v => gsap.set(v, { autoAlpha: 1 })); gsap.set(receipt, { yPercent: -2 }); card.classList.add('is-ready'); pt.classList.add('is-ready', 'is-near'); }
        if (k === 'reveal') { gsap.set(rays, { opacity: 1, scale: 1 }); gsap.set(pop, { opacity: 1, y: -225, scale: 1 }); gsap.set(Array.from(pop.children), { opacity: 1 }); gsap.set(win, { autoAlpha: 1 }); gsap.set(confPool, { opacity: 1, x: i => (i % 6) * 40 - 120, y: i => -Math.floor(i / 6) * 40 }); Object.values(worldEls).forEach(w => w.classList.add('is-on')); gsap.set(burst, { scale: 3, opacity: .5 }); }
        for (let i = 0; i < 4; i++) await raf2();
        stages[k].classList.remove('is-on');
        if (k === 'pay') { card.classList.remove('is-ready'); pt.classList.remove('is-ready', 'is-near'); }
      }
      Object.values(views).forEach(v => gsap.set(v, { autoAlpha: 0 })); gsap.set(views.amount, { autoAlpha: 1 }); gsap.set(receipt, { yPercent: 100 });
      gsap.set(rays, { opacity: .001, scale: .4 }); gsap.set(pop, { opacity: 0, y: 120, scale: .6 }); gsap.set(Array.from(pop.children), { opacity: 0 }); gsap.set(win, { autoAlpha: 0 }); gsap.set(confPool, { opacity: 0, x: 0, y: 0 }); worldReset();
      if (!late()) { W.push('wipe@' + Math.round(performance.now())); gsap.set(wipe, { y: 0, yPercent: 0, visibility: 'visible' }); await raf2(); gsap.set(wipe, { yPercent: 102, visibility: 'hidden' }); }
      // menu inteiro uma vez
      W.push('menu@' + Math.round(performance.now()));
      const H = menu.clientHeight; for (let y = 0; y < menu.scrollHeight && !late(); y += H * .5) { menu.style.scrollBehavior = 'auto'; menu.scrollTop = y; await raf2(); await raf2(); await raf2(); }
      menu.scrollTop = 0; menu.style.scrollBehavior = '';
      W.push('end@' + Math.round(performance.now()));
    } catch (e) { /* warm-up é só otimização */ }
  })();

  /* ganchos para testes automatizados (somente leitura/atalhos de UI) */
  window.__pedido = { go, addToCart: id => addToCart(id, 1), box: () => mont, state: () => ({ step, n: count(), comBowl, total: total() }) };
})();
