(() => {
'use strict';
const MV = window.MV, CFG = MV.config, BOOKS = MV.books;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = c => 'R$ ' + (c / 100).toFixed(2).replace('.', ',');
const bySlug = s => BOOKS.find(b => b.slug === s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasG = !!(window.gsap && window.ScrollTrigger);
if (hasG) { gsap.registerPlugin(ScrollTrigger); if (!reduce) document.documentElement.classList.add('js'); }
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ───────── produto: helpers ───────── */
const FMT_Q = { fisico: 'F%C3%ADsico', digital: 'Digital+%28Downloadable%29' };
const officialUrl = (b, fmt) => {
  const base = CFG.STORE_URL + '/produto/' + b.slug + '/';
  return b.real && fmt ? base + '?attribute_formato=' + FMT_Q[fmt] : base;
};
const availFormats = b => b.formats.filter(f => f.stock);
const minPrice = b => { const a = availFormats(b); return a.length ? Math.min(...a.map(f => f.price)) : null; };
const kindOf = b => b.series === 'pensar' ? 'Coleção Pensar' : b.series === 'lancamento' ? 'Lançamento · Editora Vazante' : b.genre;
function priceLine(b) {
  if (b.soon) return '<span>Em breve na loja</span>';
  if (b.concept) return '<b>' + money(b.formats[0].price) + '</b> · preço conceito';
  return 'a partir de <b>' + money(minPrice(b)) + '</b>';
}
function cover(b, size) {
  const sfx = size === 'lg' ? '' : '-m';
  if (b.series === 'lancamento') return '<div class="cv-wrap full"><img class="photo" src="img/cd-hero' + sfx + '.webp" width="1199" height="1312" alt="Capa do livro Conversa de Doido, de Miguel Vaz" loading="lazy" decoding="async"></div>';
  if (b.series === 'pensar') return '<div class="cv-wrap"><img class="cv-img" src="img/' + b.img + sfx + '.webp" alt="Capa do livro ' + esc(b.title) + ', de Miguel Vaz" loading="lazy" decoding="async"><i class="cv-shadow"></i></div>';
  return '<div class="cv-wrap"><div class="tcv" style="--c:' + b.c + '" role="img" aria-label="Capa ilustrativa de ' + esc(b.title) + '"><small>Miguel Vaz</small><strong>' + esc(b.title) + '</strong><i>' + esc(b.genre) + '</i></div><i class="cv-shadow"></i></div>';
}
function card(b, i) {
  const badge = b.series === 'lancamento' ? '<span class="pill card-badge">Lançamento</span>' : b.soon ? '<span class="pill soft card-badge">Em breve</span>' : '';
  const idx = b.series === 'pensar' ? '<span class="idx">' + String(b.idx).padStart(2, '0') + '</span>' : '';
  return '<a class="card' + (b.soon ? ' soon' : '') + '" href="#/livro/' + b.slug + '" style="--panel:' + b.panel + '" data-r>' +
    '<div class="card-panel">' + badge + idx + cover(b) + '<span class="card-go"><span>Ver livro</span><span aria-hidden="true">→</span></span></div>' +
    '<div class="card-meta"><span class="card-kind">' + esc(kindOf(b)) + '</span><h3>' + esc(b.title) + '</h3><p class="price">' + priceLine(b) + '</p></div></a>';
}
function thumbCart(b) {
  if (b.series === 'lancamento') return '<img class="ph" src="img/cd-hero-m.webp" alt="" width="64" height="70">';
  if (b.series === 'pensar') return '<img src="img/' + b.img + '-m.webp" alt="">';
  return '';
}

/* ───────── carrinho ───────── */
let cart = store.get('mvl-cart', []);
const saveCart = () => store.set('mvl-cart', cart);
const cartCount = () => cart.reduce((s, i) => s + i.q, 0);
const lineOf = i => { const b = bySlug(i.slug); const f = b.formats.find(x => x.id === i.fmt); return { b, f, total: f.price * i.q }; };
const subtotal = () => cart.reduce((s, i) => s + lineOf(i).total, 0);
function addToCart(slug, fmt, q = 1) {
  const b = bySlug(slug); if (!b || b.soon) return;
  const f = b.formats.find(x => x.id === fmt && x.stock); if (!f) return;
  const ex = cart.find(i => i.slug === slug && i.fmt === fmt);
  if (ex) ex.q = Math.min(20, ex.q + q); else cart.push({ slug, fmt, q });
  saveCart(); renderCart(true);
}
function setQty(slug, fmt, q) {
  const ix = cart.findIndex(i => i.slug === slug && i.fmt === fmt); if (ix < 0) return;
  if (q <= 0) cart.splice(ix, 1); else cart[ix].q = Math.min(20, q);
  saveCart(); renderCart();
}
function lineHTML(i, compact) {
  const { b, f, total } = lineOf(i);
  return '<div class="' + (compact ? 'd-item' : 'line-item') + '"><div class="li-img" style="--p:' + b.panel + '">' + thumbCart(b) + '</div><div>' +
    (compact
      ? '<div class="d-top"><div><a class="d-t" href="#/livro/' + b.slug + '" data-close-drawer>' + esc(b.title) + '</a><div class="d-fmt">' + f.label + ' · ' + money(f.price) + (f.concept ? ' (conceito)' : '') + '</div></div><strong>' + money(total) + '</strong></div>' +
        '<div class="d-bot"><div class="qty sm" role="group" aria-label="Quantidade de ' + esc(b.title) + '"><button type="button" data-qty="-1" data-s="' + b.slug + '" data-f="' + i.fmt + '" aria-label="Diminuir">−</button><output>' + i.q + '</output><button type="button" data-qty="1" data-s="' + b.slug + '" data-f="' + i.fmt + '" aria-label="Aumentar">+</button></div><button class="rm" type="button" data-rm data-s="' + b.slug + '" data-f="' + i.fmt + '">Remover</button></div>'
      : '<div class="li-t">' + esc(b.title) + '</div><div class="li-m">' + f.label + ' · ' + i.q + ' × ' + money(f.price) + '</div>') +
    '</div>' + (compact ? '' : '<div class="li-p">' + money(total) + '</div>') + '</div>';
}
let lastFocus = null;
function renderCart(open) {
  const n = cartCount(), cc = $('#cartCount');
  cc.textContent = n; cc.classList.toggle('has', n > 0);
  if (open) { cc.classList.remove('bump'); void cc.offsetWidth; cc.classList.add('bump'); }
  $('#drawerBody').innerHTML = cart.length ? cart.map(i => lineHTML(i, true)).join('') :
    '<div class="d-empty"><span class="serif">Seu carrinho está vazio</span>Escolha um livro para começar.<br><br><a class="btn btn-primary" href="#/loja" data-close-drawer>Ver a loja</a></div>';
  $('#drawerFoot').innerHTML = cart.length ?
    '<div class="sum-row"><span>Subtotal</span><span>' + money(subtotal()) + '</span></div><div class="sum-row"><span>Frete</span><span>no checkout</span></div><div class="sum-row total"><span>Total</span><span>' + money(subtotal()) + '</span></div>' +
    '<a class="btn btn-primary" href="#/checkout" data-close-drawer>Finalizar pedido simulado</a><p class="fine">' + esc(CFG.SHIPPING_NOTE) + '</p>' : '';
  if (open) openDrawer();
  if (route.name === 'checkout') render();
}
const inertEls = () => [$('#main'), $('#hdr'), $('#ftr')];
function openDrawer() {
  lastFocus = document.activeElement;
  const d = $('#drawer'), s = $('#scrim');
  s.hidden = false; requestAnimationFrame(() => { s.classList.add('on'); d.classList.add('on'); });
  d.setAttribute('aria-hidden', 'false'); inertEls().forEach(e => e.inert = true);
  if (lenis) lenis.stop(); else document.documentElement.style.overflow = 'hidden';
  setTimeout(() => $('#drawerClose').focus(), 60);
}
function closeDrawer() {
  const d = $('#drawer'), s = $('#scrim');
  if (!d.classList.contains('on')) return;
  d.classList.remove('on'); s.classList.remove('on'); d.setAttribute('aria-hidden', 'true');
  inertEls().forEach(e => e.inert = false);
  if (lenis) lenis.start(); else document.documentElement.style.overflow = '';
  setTimeout(() => { s.hidden = true; }, 450);
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
function openModal() {
  const m = $('#credits'); lastFocus = document.activeElement; m.hidden = false; m.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => m.classList.add('on')); inertEls().forEach(e => e.inert = true);
  if (lenis) lenis.stop(); setTimeout(() => $('#creditsClose').focus(), 60);
}
function closeModal() {
  const m = $('#credits'); if (m.hidden) return;
  m.classList.remove('on'); m.setAttribute('aria-hidden', 'true'); inertEls().forEach(e => e.inert = false);
  if (lenis) lenis.start(); setTimeout(() => { m.hidden = true; }, 400); if (lastFocus && lastFocus.focus) lastFocus.focus();
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }

/* ───────── views ───────── */
const D = BOOKS.find(b => b.series === 'lancamento');
const PENSAR = BOOKS.filter(b => b.series === 'pensar');
const ROM = BOOKS.filter(b => b.series === 'romance');
const mqItems = ['Escritor desde 2017', 'Coleção Pensar · seis livros', 'Conversa de Doido · novo livro', 'Mais de 50 milhões de visualizações', 'Editora Vazante', '#todo mundo tem um pouco de doido'];
const mq = mqItems.map(t => '<span>' + esc(t) + '<i class="dot"></i></span>').join('');

function homeView() {
  return '' +
  '<section class="hero" id="hero"><div class="hero-grid"><div class="hero-copy">' +
    '<span class="pill light" data-h><i class="dot"></i> Lançamento</span>' +
    '<div class="tag" data-h>#todo mundo tem um pouco de doido</div>' +
    '<h1 aria-label="Conversa de Doido"><span class="l"><span>Conversa</span></span><span class="l"><span><em>de</em> Doido</span></span></h1>' +
    '<p class="sub" data-h>conversas necessárias e (um pouco) absurdas</p>' +
    '<div class="hero-buy" data-h><div class="hero-price"><b>' + money(D.formats[0].price) + '</b><small>PREÇO CONCEITO · FÍSICO</small></div>' +
      '<button class="btn btn-light" type="button" data-add="' + D.slug + '" data-fmt="fisico">Adicionar ao carrinho</button>' +
      '<a class="btn btn-ghost-light" href="' + officialUrl(D, 'fisico') + '" target="_blank" rel="noopener" data-official>Comprar <span class="arr" aria-hidden="true">↗</span></a></div>' +
    '<p class="fine" style="color:#a8d6b4;margin-top:20px" data-h><a class="linklike" href="#/livro/' + D.slug + '" style="text-decoration-color:#a8d6b4">Conhecer o livro →</a></p>' +
  '</div><div class="hero-art" data-h><div class="hero-main"><img src="img/cd-hero.webp" width="1199" height="1312" alt="O livro Conversa de Doido sobre um pedestal, sob luz verde" fetchpriority="high"></div>' +
    '<div class="hero-sub" id="heroSub"><img src="img/cd-open-m.webp" width="640" height="700" alt="O livro aberto sobre uma mesa de madeira, em uma livraria"></div>' +
    '<div class="hero-stamp" id="heroStamp">por Miguel Vaz</div></div></div>' +
  '<div class="marquee" aria-hidden="true"><div class="mq-track">' + mq + mq + mq + mq + '</div></div></section>' +

  '<section class="statement"><div class="wrap"><p id="stmt">Entre a reflexão e a ficção, uma só curiosidade: <em>o que acontece dentro das pessoas.</em></p>' +
    '<div class="stats"><div class="stat" data-r><b>2017</b><span>ano em que Miguel Vaz começou a escrever</span></div><div class="stat" data-r><b>6</b><span>livros reunidos na Coleção Pensar</span></div><div class="stat" data-r><b>50 mi+</b><span>de visualizações antes de Conversa de Doido virar livro</span></div></div></div></section>' +

  '<section class="sec tight" style="padding-top:0" id="pensar"><div class="wrap"><div class="sec-head"><div><div class="eyebrow" data-r>Coleção Pensar</div><h2 class="h2" data-r>Seis livros para <em>pensar</em> o que a gente sente.</h2></div><p class="lede" data-r>Questionar certezas, revisitar sentimentos e refletir sobre questões cotidianas: fracasso, foco, término, amor, escuta e a dor de não ser o melhor para todos.</p></div>' +
    '<div class="grid pensar-grid pensar-scroll">' + PENSAR.map(card).join('') + '</div>' +
    '<p style="margin-top:50px" data-r><a class="btn btn-ghost" href="#/loja/pensar">Ver a coleção completa <span class="arr" aria-hidden="true">→</span></a></p></div></section>' +

  '<section class="sec feature" id="doido"><div class="wrap"><div class="feature-grid"><div class="f-gal">' +
    '<figure data-r><img src="img/cd-stack-m.webp" width="640" height="700" alt="Pilha de exemplares de Conversa de Doido em uma livraria" loading="lazy"></figure>' +
    '<figure data-r><img src="img/cd-back-m.webp" width="640" height="700" alt="Capa, lombada e quarta capa de Conversa de Doido" loading="lazy"></figure></div>' +
    '<div><div class="eyebrow" data-r>Novo livro</div><h2 class="h2" data-r>Mais de 50 milhões de visualizações viraram <em>livro.</em></h2>' +
    '<p class="lede" data-r>' + esc(D.short) + '</p>' +
    '<blockquote class="f-quote" data-r>“Afinal, de médico e de doido, todo mundo tem um pouco.”</blockquote>' +
    '<div class="acts" data-r><a class="btn btn-light" href="#/livro/' + D.slug + '">Conhecer Conversa de Doido <span class="arr" aria-hidden="true">→</span></a><a class="btn btn-ghost-light" href="' + officialUrl(D) + '" target="_blank" rel="noopener" data-official>Comprar ↗</a></div></div></div></div></section>' +

  '<section class="sec rom" id="romances"><div class="wrap"><div class="sec-head"><div><div class="eyebrow" data-r>Romances</div><h2 class="h2" data-r>Outros <em>universos</em> literários.</h2></div><p class="lede" data-r>Fora da coleção Pensar, Miguel Vaz escreve romances: do romance hot ao realismo fantástico e ao regionalista.</p></div>' +
    '<div class="grid">' + ROM.map(card).join('') + '</div><p class="rom-note" data-r>Capas ilustrativas provisórias. Os romances ainda não estão à venda na loja oficial.</p></div></section>' +

  '<section class="sec"><div class="wrap"><div class="about-t"><div data-r><img class="sig" src="img/assinatura.webp" width="1171" height="449" alt="Assinatura de Miguel Vaz" loading="lazy"></div>' +
    '<div data-r><p class="quote">“Escritor, compositor, jornalista e auxiliador dessa incrível jornada chamada vida, espero conseguir através dos meus livros ajudar de alguma forma a <em>plantar uma semente do bem</em> para o mundo.”</p><p class="quote-by">Miguel Vaz</p>' +
    '<p style="margin-top:34px"><a class="btn btn-ghost" href="#/sobre">Conheça o autor <span class="arr" aria-hidden="true">→</span></a></p></div></div></div></section>';
}

const FILTERS = [['todos', 'Todos'], ['lancamentos', 'Lançamento'], ['pensar', 'Coleção Pensar'], ['romances', 'Romances']];
const inFilter = (b, f) => f === 'todos' || (f === 'lancamentos' && b.series === 'lancamento') || (f === 'pensar' && b.series === 'pensar') || (f === 'romances' && b.series === 'romance');
let shopState = { f: 'todos', s: 'padrao' };
function sorted(list, s) {
  const l = [...list];
  const p = b => minPrice(b) ?? 999999;
  if (s === 'menor') l.sort((a, b) => p(a) - p(b)); else if (s === 'maior') l.sort((a, b) => (b.soon ? -1 : p(b)) - (a.soon ? -1 : p(a))); else if (s === 'az') l.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  return l;
}
function shopGrid() {
  const l = sorted(BOOKS.filter(b => inFilter(b, shopState.f)), shopState.s);
  return l.length ? l.map(card).join('') : '<p class="empty">Nenhum livro nesta seleção.</p>';
}
function shopView(f) {
  shopState.f = f || 'todos';
  const chips = FILTERS.map(([k, n]) => '<button class="chip" type="button" data-filter="' + k + '" aria-pressed="' + (shopState.f === k) + '">' + n + '<small>' + BOOKS.filter(b => inFilter(b, k)).length + '</small></button>').join('');
  return '<section class="page-top"><div class="wrap"><div class="eyebrow" data-h>A livraria</div><h1 data-h>Todos os <em>livros</em></h1>' +
    '<p class="lede" data-h>Seis títulos à venda na loja oficial, o lançamento Conversa de Doido e três romances do autor.</p></div></section>' +
    '<section class="shop-grid"><div class="wrap"><div class="toolbar"><div class="chips" role="group" aria-label="Filtrar por coleção">' + chips + '</div>' +
    '<label class="sort">Ordenar<select id="sort" aria-label="Ordenar livros"><option value="padrao">Em destaque</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option><option value="az">A a Z</option></select></label></div>' +
    '<div class="grid" id="shopGrid" aria-live="polite">' + shopGrid() + '</div></div></section>' +
    '<section class="shop-foot"><div class="wrap"><div class="box" data-r><h3>Prefere comprar direto da loja oficial?</h3><a class="btn btn-light" data-official href="' + CFG.STORE_URL + '/" target="_blank" rel="noopener">Abrir ' + CFG.STORE_NAME + ' ↗</a></div></div></section>';
}

let pdpState = { fmt: 'fisico', q: 1 };
function bookView(slug) {
  const b = bySlug(slug); if (!b) return notFound();
  const af = availFormats(b);
  pdpState = { fmt: af.length ? af[0].id : null, q: 1 };
  const rel = [...BOOKS.filter(x => x.slug !== b.slug && x.series === b.series), ...BOOKS.filter(x => x.series !== b.series && x.slug !== b.slug)].slice(0, 4);
  const crumbSeries = b.series === 'pensar' ? ['Coleção Pensar', '#/loja/pensar'] : b.series === 'romance' ? ['Romances', '#/loja/romances'] : ['Lançamento', '#/loja/lancamentos'];
  const stage = b.series === 'lancamento'
    ? '<div class="stage-main"><div class="cv-wrap full"><img class="photo" id="mainPhoto" src="img/' + b.gallery[0] + '.webp" width="1199" height="1312" alt="Conversa de Doido, de Miguel Vaz"></div></div>' +
      '<div class="thumbs" role="group" aria-label="Galeria de imagens">' + b.gallery.map((g, i) => '<button class="thumb" type="button" data-gal="' + g + '" aria-label="Foto ' + (i + 1) + '" aria-current="' + (i === 0) + '"><img src="img/' + g + '-m.webp" alt="" loading="lazy"></button>').join('') + '</div>'
    : '<div class="stage-main">' + cover(b, 'lg') + '</div>';
  const fmts = b.formats.length ? '<span class="opt-label" id="fl">Formato</span><div class="fmts" role="radiogroup" aria-labelledby="fl">' +
    b.formats.map(f => '<button class="fmt" type="button" role="radio" data-fmt="' + f.id + '" aria-checked="' + (f.id === pdpState.fmt) + '" aria-disabled="' + (!f.stock) + '"><b>' + f.label + '</b><span>' + (f.stock ? money(f.price) + (f.concept ? ' · conceito' : '') : 'Indisponível no momento') + '</span></button>').join('') + '</div>' : '';
  const price = b.soon ? '<span class="price-big" style="font-size:clamp(30px,3vw,44px)">Em breve na loja</span>' : '<span class="price-big" id="pdpPrice">' + money(af.find(f => f.id === pdpState.fmt).price) + '</span>' +
    (b.concept ? '<span class="concept">Preço conceito</span>' : '<span class="price-note" id="pdpNote"></span>');
  const buy = b.soon
    ? '<div class="buy-row"><button class="btn btn-primary is-off" type="button" disabled>Em breve na loja</button></div><p class="fine">Este romance ainda não consta na loja oficial. Quando for lançado, o botão de compra aponta para o produto em ' + CFG.STORE_NAME + '.</p>'
    : '<div class="buy-row"><div class="qty" role="group" aria-label="Quantidade"><button type="button" data-pq="-1" aria-label="Diminuir">−</button><output id="pq">1</output><button type="button" data-pq="1" aria-label="Aumentar">+</button></div><button class="btn btn-primary" type="button" id="addBtn">Adicionar ao carrinho</button></div>' +
      '<div class="buy-links"><a class="btn btn-official" id="buyBtn" href="' + officialUrl(b, pdpState.fmt) + '" target="_blank" rel="noopener" data-official>Comprar na loja oficial <span class="arr" aria-hidden="true">↗</span></a></div>' +
      '<p class="fine">' + (b.concept ? 'Conversa de Doido ainda não está cadastrado na loja oficial: o botão “Comprar” aponta para o endereço configurado do produto (<code>' + CFG.STORE_NAME + '/produto/' + b.slug + '/</code>). O carrinho aqui é apenas uma simulação.' : 'O botão “Comprar” abre este livro na loja oficial. O carrinho deste site é apenas uma simulação.') + '</p>';
  const details = '<dl><dt>Autor</dt><dd>Miguel Vaz</dd><dt>' + (b.series === 'romance' ? 'Gênero' : 'Coleção') + '</dt><dd>' + esc(b.series === 'pensar' ? 'Pensar' : b.series === 'romance' ? b.genre : 'Conversa de Doido (lançamento)') + '</dd>' +
    (b.publisher ? '<dt>Editora</dt><dd>' + b.publisher + '</dd>' : '') + (b.formats.length ? '<dt>Formatos</dt><dd>' + b.formats.map(f => f.label).join(' e ') + (b.series === 'pensar' ? ' (download)' : '') + '</dd>' : '') + '</dl>';
  const helps = b.bullets.length ? '<section class="helps"><div class="wrap"><div class="eyebrow">Este livro</div><h2>Vai te <em>ajudar a…</em></h2><ol>' + b.bullets.map(x => '<li>' + esc(x.replace(/\.$/, '')) + '</li>').join('') + '</ol></div></section>' : '';
  const story = b.paras ? '<section class="cd-story"><div class="wrap"><div class="cols"><h2 class="big">Nem toda conversa precisa fazer sentido. <em>Algumas precisam apenas fazer pensar.</em></h2><div>' + b.paras.map(p => '<p>' + esc(p) + '</p>').join('') + '</div></div></div></section>' : '';
  return '<section class="pdp"><div class="wrap"><nav class="crumbs" aria-label="Você está em"><a href="#/">Início</a><span>/</span><a href="#/loja">Loja</a><span>/</span><a href="' + crumbSeries[1] + '">' + crumbSeries[0] + '</a><span>/</span><span>' + esc(b.title) + '</span></nav>' +
    '<div class="pdp-grid"><div class="stage" data-h>' + stage + '</div><div class="buy">' +
    '<div class="kicker" data-h>' + (b.series === 'lancamento' ? '<span class="pill">Lançamento</span>' : '') + (b.soon ? '<span class="pill soft">Em breve</span>' : '') + '<span class="card-kind">' + esc(kindOf(b)) + (b.series === 'pensar' ? ' · ' + String(b.idx).padStart(2, '0') + '/06' : '') + '</span></div>' +
    '<h1 data-h>' + esc(b.title) + '</h1>' + (b.sub ? '<p class="tagline" data-h>' + esc(b.sub) + '</p>' : b.bullets[0] ? '<p class="tagline" data-h>' + esc(b.bullets[0].replace(/\.$/, '')) + '.</p>' : '') +
    '<div class="price-box" data-h>' + price + '</div><div data-h>' + fmts + buy + '</div>' +
    '<div class="acc" data-h><details open><summary>Sobre o livro</summary><div class="acc-b"><p>' + esc(b.short) + '</p></div></details>' +
    '<details><summary>Detalhes</summary><div class="acc-b">' + details + '</div></details>' +
    '<details><summary>Entrega e pagamento</summary><div class="acc-b"><p>' + esc(CFG.SHIPPING_NOTE) + '</p>' + (b.series === 'pensar' ? '<p>A versão digital é um arquivo para download, conforme a loja oficial.</p>' : '') + '<p>Aqui o checkout é simulado: nenhum dado é coletado e nenhuma cobrança é feita.</p></div></details></div>' +
    '</div></div></div></section>' + helps + story +
    '<section class="related"><div class="wrap"><h2 class="h2" data-r>Continue <em>lendo</em></h2><div class="grid g4">' + rel.map(card).join('') + '</div></div></section>';
}

function aboutView() {
  return '<section class="about-hero"><div class="wrap"><div class="eyebrow" data-h>Sobre o autor</div><h1 data-h>Escrever é olhar <em>para dentro.</em></h1></div></section>' +
  '<section><div class="wrap"><div class="about-body"><div class="portrait" data-r><img src="img/assinatura.webp" width="1171" height="449" alt="Assinatura de Miguel Vaz"><p>Escritor, compositor, jornalista e auxiliador dessa incrível jornada chamada vida.</p></div>' +
  '<div class="about-text" data-r><p class="lead">Miguel Vaz escreve desde 2017. Sua literatura transita entre a reflexão e a ficção, explorando diferentes formas de olhar para os sentimentos, as relações humanas e as contradições da vida.</p>' +
  '<p>É autor da coleção Pensar, composta por seis livros que convidam o leitor a questionar certezas, revisitar sentimentos e refletir sobre questões cotidianas.</p>' +
  '<p>Também escreve romances, explorando diferentes universos literários. Entre suas obras estão <em>Cheiro de Suor e Vinho</em>, romance hot; <em>Conchas para Maria</em>, de realismo fantástico; e <em>Quando a Chuva Cair</em>, romance regionalista.</p>' +
  '<p>Em sua trajetória, a escrita assume diferentes formas, mas preserva uma característica em comum: o interesse pelo que acontece dentro das pessoas.</p>' +
  '<div class="timeline"><div class="tl"><time>2017</time><div><h3>Começa a escrever</h3><p>O início de uma trajetória entre a reflexão e a ficção.</p></div></div>' +
  '<div class="tl"><time>Pensar</time><div><h3>Coleção Pensar</h3><p>Seis livros sobre fracasso, foco, término, amor, escuta e a dor de não ser o melhor para todos.</p></div></div>' +
  '<div class="tl"><time>Ficção</time><div><h3>Romances</h3><p>Cheiro de Suor e Vinho, Conchas para Maria e Quando a Chuva Cair.</p></div></div>' +
  '<div class="tl"><time>Agora</time><div><h3>Conversa de Doido</h3><p>Lançamento pela editora Vazante: conversas necessárias e (um pouco) absurdas, vindas de mais de 50 milhões de visualizações.</p></div></div></div>' +
  '<p style="margin-top:40px;display:flex;gap:12px;flex-wrap:wrap"><a class="btn btn-primary" href="#/livro/conversa-de-doido">Conhecer o lançamento</a><a class="btn btn-ghost" href="#/loja">Ver todos os livros</a></p></div></div></div></section>' +
  '<section class="about-books"><div class="wrap"><h2 class="h2" style="margin-bottom:50px" data-r>Os livros</h2><div class="grid g4">' + [D, ...PENSAR.slice(0, 3)].map(card).join('') + '</div></div></section>';
}

function checkoutView() {
  if (!cart.length) return '<section class="co"><div class="wrap done"><div class="eyebrow" style="justify-content:center" data-h>Checkout simulado</div><h1 data-h>Seu carrinho está vazio</h1><p class="lede" style="margin:0 auto 30px" data-h>Adicione um livro para ver o resumo do pedido.</p><a class="btn btn-primary" href="#/loja">Ver a loja</a></div></section>';
  const sub = subtotal();
  return '<section class="co"><div class="wrap"><div class="eyebrow" data-h>Checkout simulado</div><h1 data-h>Resumo do <em>pedido</em></h1>' +
    '<div class="sim-banner" data-h><span aria-hidden="true">ⓘ</span><span><b>Pedido simulado.</b> Esta é uma demonstração de interface: nenhum dado pessoal ou de pagamento é solicitado, e nada é enviado ou cobrado.</span></div>' +
    '<div class="co-grid"><div class="panel" data-h><h2>Seus livros</h2>' + cart.map(i => lineHTML(i, false)).join('') + '<p class="fine" style="margin-top:14px"><a href="#/loja" style="text-decoration:underline">Continuar comprando</a></p></div>' +
    '<div><div class="panel" data-h><h2>Total</h2><div class="sum-row"><span>Subtotal (' + cartCount() + (cartCount() > 1 ? ' itens' : ' item') + ')</span><span>' + money(sub) + '</span></div><div class="sum-row"><span>Frete</span><span>calculado na loja oficial</span></div><div class="sum-row total"><span>Total</span><span>' + money(sub) + '</span></div>' +
    '<p class="sum-note">' + esc(CFG.SHIPPING_NOTE) + ' Itens digitais são arquivos para download.</p>' +
    '<div class="steps"><div class="step"><i>1</i><div><b>Entrega</b><span>Etapa ilustrativa, sem formulário.</span></div></div><div class="step"><i>2</i><div><b>Pagamento</b><span>Etapa ilustrativa, sem cobrança.</span></div></div></div>' +
    '<button class="btn btn-primary" type="button" id="placeOrder" style="width:100%;margin-top:22px">Confirmar pedido simulado</button></div></div></div></div></section>';
}
let lastOrder = null;
function doneView() {
  if (!lastOrder) return checkoutView();
  const o = lastOrder;
  return '<section class="co"><div class="wrap done"><div class="check"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div>' +
    '<div class="eyebrow" style="justify-content:center" data-h>Pedido simulado</div><h1 data-h>Pedido <em>recebido</em> (de mentira)</h1><p class="order-no" data-h>Nº ' + o.no + ' · ' + money(o.total) + '</p>' +
    '<p class="lede" style="margin:0 auto" data-h>Nada foi cobrado e nenhum dado foi guardado. Este é só o desfecho de demonstração do fluxo de compra.</p>' +
    '<div class="panel" data-h><h2>Para comprar de verdade</h2><p class="fine" style="margin:0">Cada livro abaixo abre o produto na loja oficial:</p><div class="official-list">' +
    o.items.map(i => '<a href="' + officialUrl(bySlug(i.slug), i.fmt) + '" target="_blank" rel="noopener" data-official>' + esc(bySlug(i.slug).title) + ' (' + bySlug(i.slug).formats.find(f => f.id === i.fmt).label + ') ↗</a>').join('') + '</div></div>' +
    '<div class="done-links" data-h><a class="btn btn-primary" href="#/">Voltar ao início</a><a class="btn btn-ghost" href="#/loja">Ver mais livros</a></div></div></section>';
}
function notFound() { return '<section class="co"><div class="wrap done"><h1>Livro não encontrado</h1><p class="lede" style="margin:0 auto 30px">Esse endereço não existe por aqui.</p><a class="btn btn-primary" href="#/loja">Ver a loja</a></div></section>'; }

/* ───────── router ───────── */
let route = { name: 'home' };
function parse() {
  const h = (location.hash || '#/').replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
  if (!h.length) return { name: 'home' };
  if (h[0] === 'loja') return { name: 'shop', f: h[1] };
  if (h[0] === 'livro') return { name: 'book', slug: h[1] };
  if (h[0] === 'sobre') return { name: 'about' };
  if (h[0] === 'checkout') return { name: 'checkout' };
  if (h[0] === 'pedido') return { name: 'done' };
  return { name: 'home' };
}
function setTheme(b) {
  const r = document.documentElement.style;
  if (b) { r.setProperty('--page', b.tint); r.setProperty('--bk', b.c); r.setProperty('--bk-ink', b.ink); r.setProperty('--bk-panel', b.panel); }
  else { r.setProperty('--page', '#f3ecdd'); r.setProperty('--bk', '#1a8f3a'); r.setProperty('--bk-ink', '#fff'); r.setProperty('--bk-panel', '#0d5a2a'); }
  const m = $('meta[name=theme-color]'); if (m) m.content = b ? b.tint : '#f3ecdd';
}
const titles = { home: 'Miguel Vaz – Conheça todos os meus livros', shop: 'Loja – Miguel Vaz', about: 'Sobre o autor – Miguel Vaz', checkout: 'Checkout simulado – Miguel Vaz', done: 'Pedido simulado – Miguel Vaz' };
function render() {
  route = parse();
  let html, theme = null;
  if (route.name === 'home') html = homeView();
  else if (route.name === 'shop') html = shopView(FILTERS.some(f => f[0] === route.f) ? route.f : 'todos');
  else if (route.name === 'book') { html = bookView(route.slug); theme = bySlug(route.slug); }
  else if (route.name === 'about') html = aboutView();
  else if (route.name === 'checkout') html = checkoutView();
  else html = doneView();
  ScrollTrigger && ScrollTrigger.getAll().forEach(t => t.kill());
  $('#view').innerHTML = html;
  setTheme(theme);
  document.title = route.name === 'book' && theme ? theme.title + ' – Miguel Vaz' : titles[route.name] || titles.home;
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === (route.name === 'shop' ? (route.f === 'pensar' ? 'pensar' : route.f === 'romances' ? 'romances' : 'loja') : route.name === 'about' ? 'sobre' : route.name === 'book' && theme ? (theme.series === 'pensar' ? 'pensar' : theme.series === 'romance' ? 'romances' : 'loja') : '')));
  $('#hdr').classList.remove('menu-open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
  if (route.name === 'shop') { $('#sort').value = shopState.s; }
  updateHeader(true);
  initView();
}
let first = true;
function navigate() {
  closeDrawer();
  if (first || reduce || !hasG) { first = false; render(); if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0); return; }
  const c = $('#curtain');
  gsap.timeline()
    .set(c, { y: '102%', visibility: 'visible' })
    .to(c, { y: '0%', duration: .5, ease: 'power3.inOut' })
    .add(() => { render(); if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); })
    .to(c, { y: '-102%', duration: .55, ease: 'power3.inOut', delay: .08 })
    .set(c, { visibility: 'hidden' });
}

/* ───────── animações da view ───────── */
function initView() {
  if (!hasG || reduce) { document.documentElement.classList.add('nojs-r'); return; }
  document.documentElement.classList.remove('nojs-r');
  // intro
  const hs = $$('#view [data-h]');
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: first ? 0 : 0 });
  const lines = $$('#view .hero h1 .l>span');
  if (lines.length) { gsap.set(lines, { yPercent: 108 }); tl.to(lines, { yPercent: 0, duration: 1.1, stagger: .12 }, .05); }
  if (hs.length) tl.fromTo(hs.filter(e => !e.classList.contains('hero-art')), { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .09 }, .15);
  const art = $('#view .hero-art'); if (art) tl.fromTo(art, { opacity: 0, scale: .96 }, { opacity: 1, scale: 1, duration: 1.2 }, .2);
  // reveals
  ScrollTrigger.batch('#view [data-r]', { start: 'top 93%', once: true, onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: .95, ease: 'power3.out', stagger: .09, overwrite: true }) });
  // statement words
  const st = $('#stmt');
  if (st) {
    const walk = (node, em) => [...node.childNodes].map(n => n.nodeType === 3 ? n.textContent.split(/(\s+)/).map(w => /^\s+$/.test(w) || !w ? w : '<span class="w' + (em ? ' em' : '') + '">' + w + '</span>').join('') : '<' + n.tagName.toLowerCase() + '>' + walk(n, true) + '</' + n.tagName.toLowerCase() + '>').join('');
    st.innerHTML = walk(st, false);
    gsap.to($$('.w', st), { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: st, start: 'top 82%', end: 'bottom 52%', scrub: true } });
  }
  // parallax leve
  $$('#view .f-gal figure:nth-child(2)').forEach(el => gsap.to(el, { y: -40, ease: 'none', scrollTrigger: { trigger: el, scrub: true, start: 'top bottom', end: 'bottom top' } }));
  const hs2 = $('#heroSub');
  if (hs2 && matchMedia('(hover:hover) and (min-width:900px)').matches) {
    const qx = gsap.quickTo(hs2, 'x', { duration: .9, ease: 'power3' }), qy = gsap.quickTo(hs2, 'y', { duration: .9, ease: 'power3' });
    const hero = $('#hero');
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); qx(((e.clientX - r.left) / r.width - .5) * -28); qy(((e.clientY - r.top) / r.height - .5) * -22); }, { passive: true });
  }
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

/* ───────── header / scroll ───────── */
let lenis = null, lastY = 0;
function updateHeader(force) {
  const y = window.scrollY, h = $('#hdr');
  const hero = $('#hero');
  const dark = !!hero && y < hero.offsetHeight - 90;
  h.classList.toggle('dark', dark && !h.classList.contains('menu-open'));
  if (force) { h.classList.remove('hide'); lastY = y; return; }
  if (y > 420 && y > lastY + 4) h.classList.add('hide'); else if (y < lastY - 4 || y < 200) h.classList.remove('hide');
  lastY = y;
}
if (hasG && !reduce && window.Lenis) {
  lenis = new Lenis({ lerp: .1, smoothWheel: true });
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.on('scroll', ScrollTrigger.update);
}
let rafH = 0;
window.addEventListener('scroll', () => { if (rafH) return; rafH = requestAnimationFrame(() => { rafH = 0; updateHeader(); }); }, { passive: true });

/* ───────── eventos ───────── */
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  if (t.dataset.add) { addToCart(t.dataset.add, t.dataset.fmt); return; }
  if (t.id === 'addBtn') { const b = bySlug(route.slug); addToCart(b.slug, pdpState.fmt, pdpState.q); return; }
  if (t.dataset.qty) { const i = cart.find(x => x.slug === t.dataset.s && x.fmt === t.dataset.f); if (i) setQty(i.slug, i.fmt, i.q + +t.dataset.qty); return; }
  if (t.hasAttribute('data-rm')) { setQty(t.dataset.s, t.dataset.f, 0); return; }
  if (t.dataset.pq) { pdpState.q = Math.max(1, Math.min(20, pdpState.q + +t.dataset.pq)); $('#pq').textContent = pdpState.q; return; }
  if (t.dataset.fmt && t.classList.contains('fmt')) {
    if (t.getAttribute('aria-disabled') === 'true') return;
    pdpState.fmt = t.dataset.fmt; const b = bySlug(route.slug), f = b.formats.find(x => x.id === pdpState.fmt);
    $$('.fmt').forEach(x => x.setAttribute('aria-checked', x === t));
    $('#pdpPrice').textContent = money(f.price); $('#buyBtn').href = officialUrl(b, pdpState.fmt); return;
  }
  if (t.dataset.gal) { const img = $('#mainPhoto'); img.src = 'img/' + t.dataset.gal + '.webp'; $$('.thumb').forEach(x => x.setAttribute('aria-current', x === t)); return; }
  if (t.dataset.filter) {
    shopState.f = t.dataset.filter; $$('.chip').forEach(c => c.setAttribute('aria-pressed', c === t));
    history.replaceState(null, '', shopState.f === 'todos' ? '#/loja' : '#/loja/' + shopState.f); refreshShop(); return;
  }
  if (t.id === 'placeOrder') { lastOrder = { no: 'MV-' + Math.floor(10000 + Math.random() * 89999), total: subtotal(), items: cart.map(i => ({ ...i })) }; cart = []; saveCart(); route = { name: 'done' }; renderCart(); location.hash = '#/pedido'; return; }
  if (t.id === 'cartBtn') { openDrawer(); return; }
  if (t.id === 'drawerClose' || t.id === 'scrim' || t.hasAttribute('data-close-drawer')) { closeDrawer(); return; }
  if (t.id === 'creditsBtn') { openModal(); return; }
  if (t.id === 'creditsClose') { closeModal(); return; }
  if (t.id === 'menuBtn') { const h = $('#hdr'), o = h.classList.toggle('menu-open'); t.setAttribute('aria-expanded', o); updateHeader(true); return; }
  if (t.closest('#nav') && t.tagName === 'A') { $('#hdr').classList.remove('menu-open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); }
  if (t.tagName === 'A' && t.getAttribute('href') === location.hash && t.getAttribute('href').startsWith('#')) { lenis ? lenis.scrollTo(0) : window.scrollTo({ top: 0 }); }
});
$('#scrim').addEventListener('click', closeDrawer);
$('#credits').addEventListener('click', e => { if (e.target.id === 'credits') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawer(); closeModal(); } });
document.addEventListener('change', e => { if (e.target.id === 'sort') { shopState.s = e.target.value; refreshShop(); } });
function refreshShop() {
  const g = $('#shopGrid'); g.innerHTML = shopGrid();
  if (hasG && !reduce) gsap.fromTo($$('.card', g), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out', stagger: .06, clearProps: 'transform' });
  else $$('[data-r]', g).forEach(x => { x.style.opacity = 1; x.style.transform = 'none'; });
  ScrollTrigger && ScrollTrigger.refresh();
}
window.addEventListener('hashchange', navigate);
$('#menuBtn').setAttribute('aria-controls', 'nav');

/* ───────── contador de fps (?fps=1) ───────── */
if (/[?&]fps=1/.test(location.search)) {
  const el = document.createElement('div'); el.className = 'fps'; document.body.appendChild(el);
  let last = performance.now(), acc = [], t0 = last;
  const loop = t => { acc.push(t - last); last = t; if (t - t0 > 600) { const s = [...acc].sort((a, b) => a - b); const avg = acc.reduce((a, b) => a + b, 0) / acc.length; el.textContent = (1000 / avg).toFixed(0) + ' fps · p95 ' + s[Math.floor(s.length * .95)].toFixed(1) + ' ms'; acc = []; t0 = t; } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

/* ───────── boot ───────── */
renderCart();
navigate();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => hasG && ScrollTrigger.refresh());
window.__mv = { get lenis() { return lenis; }, get route() { return route; } };
})();
