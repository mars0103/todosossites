// Site institucional. Agenda, episódios e links vêm do mesmo js/data.js do estúdio.
import { AGENDA, QUADROS, EPISODIOS, LINKS } from './data.js';
import { hojeISO, diaInfo, dias } from './screens.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const hoje = hojeISO();
const quando = d => d === hoje ? 'Hoje' : `${diaInfo(d).sem} ${diaInfo(d).num}`;
const capa = id => `src="https://i.ytimg.com/vi/${id}/maxresdefault.jpg" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${id}/hqdefault.jpg'"`;

/* fitas: o texto se repete em duas metades iguais para o loop fechar */
for (const f of $$('[data-fita]')) {
  const meio = `<span>${`<em>${f.dataset.fita}</em>`.repeat(10)}</span>`;
  f.innerHTML = `<div>${meio}${meio}</div>`;
}

/* títulos entram palavra por palavra */
for (const t of $$('[data-letras]')) {
  t.setAttribute('aria-label', t.textContent);
  t.innerHTML = t.textContent.split(' ').map((p, i) => `<span aria-hidden="true"><i style="--i:${i}">${p}</i></span>`).join(' ');
}

/* próximo programa */
const prox = AGENDA.itens.find(i => i.data >= hoje) || AGENDA.itens.at(-1);
$('#proximo').innerHTML = `<img src="assets/img/${prox.foto}.png" alt=""><span><b>${prox.nome}</b>${quando(prox.data)} às ${prox.hora}</span>`;

/* quadros */
$('#fila').innerHTML = Object.entries(QUADROS).map(([k, q]) => {
  const itens = AGENDA.itens.filter(i => i.quadro === k);
  const it = itens.find(i => i.data >= hoje) || itens.at(-1);
  const ep = q.video && EPISODIOS.find(e => e.id === q.video);
  return `<article class="quadro">
    <div class="arte">${q.logo ? `<img src="assets/img/${q.logo}.png" alt="">` : '<strong>Falha de<br>Cobertura</strong>'}</div>
    <h3>${q.nome}</h3>
    ${it ? `<p>${it.nome}<br>${quando(it.data)} às ${it.hora}</p>` : ''}
    ${ep ? `<button data-ep="${ep.id}">Assistir ${ep.serie}</button>` : '<a href="#agenda">Ver na agenda</a>'}
  </article>`;
}).join('');

/* episódios */
$('#grade').innerHTML = EPISODIOS.slice(0, 7).map(e => `<button class="ep rev" data-ep="${e.id}">
  <span class="foto"><img ${capa(e.id)} alt="" loading="lazy"><i></i></span>
  <b>${e.titulo}</b><small>${e.serie}, ${e.quando}</small></button>`).join('');

/* agenda */
const ds = dias();
$('#periodo').textContent = `De ${diaInfo(ds[0]).num} a ${diaInfo(ds.at(-1)).num}`;
$('#linhas').innerHTML = AGENDA.itens.map(it => `<li class="rev ${it.data === hoje ? 'hoje' : ''} ${it.data < hoje ? 'passou' : ''}" data-foto="${it.foto}">
  <span class="dia">${it.data === hoje ? 'Hoje' : diaInfo(it.data).sem}<small>${diaInfo(it.data).num}</small></span>
  <span class="hora">${it.hora}</span>
  <span class="nome">${it.nome}</span>
  <span class="q">${QUADROS[it.quadro].nome}</span></li>`).join('');

/* canais */
$('#links').innerHTML = LINKS.map(l => `<li class="rev"><a href="${l.url}" target="_blank" rel="noopener" style="--c:${l.cor}"><b>${l.nome}</b><span>${l.desc}</span><i>Abrir</i></a></li>`).join('');
$('#link-unicef').href = LINKS.find(l => l.id === 'unicef').url;

/* player */
const dlg = $('#player');
addEventListener('click', e => {
  const b = e.target.closest('[data-ep]'); if (!b) return;
  dlg.querySelector('div').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.ep}?autoplay=1&rel=0" title="Episódio do Podpah" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  dlg.showModal();
});
dlg.addEventListener('close', () => dlg.querySelector('div').innerHTML = '');
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.tagName === 'BUTTON') dlg.close(); });

/* entrar no estúdio: a placa acende e o escuro abre em círculo a partir do clique */
const cortina = $('#cortina');
for (const a of $$('[data-entrar]')) a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const r = a.getBoundingClientRect();
  cortina.style.setProperty('--x', `${e.clientX || r.left + r.width / 2}px`);
  cortina.style.setProperty('--y', `${e.clientY || r.top + r.height / 2}px`);
  a.classList.add('ligado');
  cortina.classList.add('abre');
  setTimeout(() => location.href = a.href, 1100);
});
// voltar pelo navegador não pode reencontrar a cortina fechada
addEventListener('pageshow', () => { cortina.classList.remove('abre'); $$('.ligado').forEach(a => a.classList.remove('ligado')); });

/* aparições */
const obs = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); obs.unobserve(e.target);
  e.target.querySelectorAll('[data-conta]').forEach(conta);
}), { threshold: .2 });
$$('.rev,[data-letras]').forEach(el => obs.observe(el));
function conta(el) {
  const fim = +el.dataset.conta, casas = +el.dataset.casas || 0, t0 = performance.now();
  (function passo(t) {
    const k = Math.min(1, (t - t0) / 1400), v = fim * (1 - (1 - k) ** 3);
    el.textContent = v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) + (el.dataset.fim || '');
    if (k < 1) requestAnimationFrame(passo);
  })(t0);
}

/* imã nos botões gigantes, rolagem horizontal dos quadros e foto que segue o mouse na agenda */
const mouse = { x: -999, y: -999 };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
const imas = $$('.ima').map(el => ({ el, btn: el.firstElementChild, x: 0, y: 0 }));
const trilho = $('#quadros'), fila = $('#fila'), flutua = $('#flutua'), agenda = $('#agenda'), topo = $('#topo'), logo = $('.hero .logo');
const pos = { x: 0, y: 0 };
let alvoFoto = null;
$('#linhas').addEventListener('pointerover', e => {
  const li = e.target.closest('li'); if (!li) return;
  alvoFoto = li.dataset.foto; flutua.src = `assets/img/${alvoFoto}.png`; flutua.classList.add('on');
});
$('#linhas').addEventListener('pointerleave', () => { alvoFoto = null; flutua.classList.remove('on'); });

(function laco() {
  const h = innerHeight;
  for (const m of imas) {
    const r = m.el.getBoundingClientRect();
    let tx = 0, ty = 0;
    if (r.bottom > 0 && r.top < h) {
      const dx = mouse.x - (r.left + r.width / 2), dy = mouse.y - (r.top + r.height / 2);
      if (Math.abs(dx) < r.width * .75 && Math.abs(dy) < r.height * 1.1) { tx = dx * .12; ty = dy * .18; }
    }
    m.x += (tx - m.x) * .12; m.y += (ty - m.y) * .12;
    m.btn.style.transform = `translate(${m.x.toFixed(2)}px,${m.y.toFixed(2)}px) rotate(${(m.x * .03).toFixed(2)}deg)`;
  }
  const t = trilho.getBoundingClientRect();
  if (t.bottom > 0 && t.top < h) {
    const p = Math.min(1, Math.max(0, -t.top / (t.height - h)));
    fila.style.transform = `translateX(${(-p * Math.max(0, fila.scrollWidth - innerWidth)).toFixed(1)}px)`;
  }
  if (scrollY < h) logo.style.translate = `0 ${(scrollY * .35).toFixed(1)}px`;
  topo.classList.toggle('solido', scrollY > h * .6);
  if (alvoFoto) {
    const r = agenda.getBoundingClientRect();
    pos.x += (mouse.x - r.left - pos.x) * .14; pos.y += (mouse.y - r.top - pos.y) * .14;
    flutua.style.transform = `translate(${pos.x + 30}px,${pos.y - 100}px) rotate(-4deg)`;
  }
  requestAnimationFrame(laco);
})();
