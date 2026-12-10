/* Busca local: normalização, sinônimos/gírias (via kw), siglas, tolerância a erro (Damerau-Levenshtein) e ranking. */
(function (root) {
  const G = root.GOV || require('./data.js') && root.GOV;
  const STOP = new Set('a o as os de da do das dos em no na nos nas para pra por com um uma uns umas meu minha meus minhas eu que quero quer preciso precisa como fazer tirar saber se tenho sobre e ou me te ao aos vou ja onde qual quais mais favor ajuda gostaria'.split(' '));

  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const stem = (t) => { if (t.length > 4 && t.endsWith('s')) t = t.slice(0, -1); return t.length >= 6 ? t.slice(0, 6) : t; };
  const toks = (s) => norm(s).split(' ').filter(Boolean);
  const content = (s) => { const a = toks(s); const c = a.filter((t) => !STOP.has(t)); return c.length ? c : a; };

  function dl(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const d = [];
    for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }

  function tokScore(q, t) {
    if (q === t) return 1;
    if (q.length < 3 || t.length < 3) return 0;
    if (stem(q) === stem(t)) return 0.88;
    if (q.length >= 3 && t.startsWith(q)) return 0.72;
    const max = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
    if (max) { const d = dl(q, t, max); if (d <= max) return d === 1 ? 0.82 : 0.66; }
    return 0;
  }

  /* Monta entidades pesquisáveis */
  const ENT = [];
  const add = (type, id, title, kws) => {
    const phrases = kws.map(norm);
    const set = new Set();
    phrases.concat([norm(title)]).forEach((p) => p.split(' ').forEach((t) => { if (t && !STOP.has(t)) set.add(t); }));
    ENT.push({ type, id, title, phrases, tokens: [...set] });
  };
  G.SERVICES.forEach((s) => add('svc', s.id, s.nome, s.kw));
  G.EXTERNOS.forEach((s) => add('ext', s.id, s.nome, s.kw));
  const SIT_KW = {
    filho: ['meu filho nasceu', 'vou ter um filho', 'gravida', 'gravidez', 'bebe', 'nasceu', 'recem nascido', 'nascimento', 'tive um filho', 'salario maternidade', 'maternidade', 'filho', 'filha', 'esperando bebe'],
    emprego: ['perdi o emprego', 'perdi meu emprego', 'demitido', 'demitida', 'desempregado', 'demissao', 'fui mandado embora', 'sem trabalho', 'fui demitido', 'acabou meu contrato', 'desemprego'],
    documentos: ['perdi documentos', 'perdi meus documentos', 'perdi', 'perdi a carteira', 'roubaram minha bolsa', 'furto de documentos', 'documentos perdidos', 'roubo', 'extraviei', 'documento roubado', 'perdi tudo'],
    negocio: ['abrir negocio', 'abrir empresa', 'empreender', 'negocio proprio', 'vou abrir um negocio', 'abrir loja', 'comecar um negocio', 'comecar a vender'],
    aposentar: ['aposentar', 'me aposentar', 'aposentadoria', 'quando posso me aposentar', 'estou velho', 'tempo de servico', 'parar de trabalhar']
  };
  G.SITUACOES.forEach((s) => add('sit', s.id, s.nome, SIT_KW[s.id] || []));

  function scoreEntity(e, qNorm, qToks) {
    if (!qToks.length) return 0;
    let sum = 0;
    for (const q of qToks) {
      let best = 0;
      for (const t of e.tokens) { const s = tokScore(q, t); if (s > best) best = s; if (best === 1) break; }
      sum += best;
    }
    let sc = sum / qToks.length;
    for (const p of e.phrases) {
      if (!p) continue;
      if (p === qNorm) { sc += 0.6; break; }
      if (p.length >= 3 && (qNorm.includes(p) || (qNorm.length >= 4 && p.includes(qNorm)))) { sc += 0.3; }
    }
    return sc;
  }

  const svcById = (id) => G.SERVICES.find((s) => s.id === id);
  const sitById = (id) => G.SITUACOES.find((s) => s.id === id);
  const extById = (id) => G.EXTERNOS.find((s) => s.id === id);

  function rank(q) {
    const qNorm = norm(q);
    const qToks = content(q);
    return ENT.map((e) => ({ e, s: scoreEntity(e, qNorm, qToks) })).filter((x) => x.s >= 0.6).sort((a, b) => b.s - a.s);
  }

  function search(q) {
    const r = rank(q);
    const groups = { agora: [], entender: [], docs: [], onde: [] };
    const top = r.filter((x) => x.e.type === 'svc' || x.e.type === 'ext');
    top.slice(0, 3).forEach((x) => {
      if (x.e.type === 'svc') { const s = svcById(x.e.id); groups.agora.push({ type: 'svc', id: s.id, title: s.nome, sub: `${s.custo} · ${s.demora} · ${s.orgao}`, href: `#/servico/${s.id}`, icon: s.icon, score: x.s }); }
      else { const s = extById(x.e.id); groups.agora.push({ type: 'ext', id: s.id, title: s.nome, sub: `Leva ao site oficial · ${s.onde}`, href: s.url, ext: true, icon: 'external', score: x.s }); }
    });
    r.filter((x) => x.e.type === 'sit').slice(0, 2).forEach((x) => {
      const s = sitById(x.e.id);
      groups.entender.push({ type: 'sit', id: s.id, title: `Plano: ${s.nome}`, sub: `${s.passos.length} passos, em ordem`, href: `#/situacao/${s.id}`, icon: 'route', score: x.s });
    });
    top.filter((x) => x.e.type === 'svc').slice(0, 2).forEach((x) => {
      const s = svcById(x.e.id);
      groups.docs.push({ type: 'docs', id: s.id, title: `O que levar: ${s.nome}`, sub: s.docs.slice(0, 2).map((d) => d.t).join(' · '), href: `#/servico/${s.id}/documentos`, icon: 'check', score: x.s });
    });
    const t0 = top.find((x) => x.e.type === 'svc');
    if (t0) {
      const s = svcById(t0.e.id);
      groups.onde.push({ type: 'onde', id: s.id, title: s.orgao, sub: s.onde.online, href: `#/servico/${s.id}/onde`, icon: 'pin', score: t0.s });
      const qt = content(q);
      const faq = s.faq.map((f) => ({ f, sc: qt.reduce((a, t) => a + Math.max(0, ...toks(f.q).map((w) => tokScore(t, w))), 0) / qt.length })).sort((a, b) => b.sc - a.sc)[0];
      if (faq && faq.sc >= 0.6) groups.entender.push({ type: 'faq', id: s.id, title: faq.f.q, sub: `Pergunta frequente em: ${s.nome}`, href: `#/servico/${s.id}/perguntas`, icon: 'info', score: faq.sc });
    } else {
      /* sem serviço direto: sugere serviços dos planos encontrados */
      const sit = r.find((x) => x.e.type === 'sit');
      if (sit) sitById(sit.e.id).passos.filter((p) => p.svc).slice(0, 3).forEach((p) => { const s = svcById(p.svc); groups.agora.push({ type: 'svc', id: s.id, title: s.nome, sub: p.t, href: `#/servico/${s.id}`, icon: s.icon, score: 0.6 }); });
    }
    const best = r.length ? r[0].s : 0;
    return { groups, best, top: r.slice(0, 3).map((x) => `${x.e.type}:${x.e.id}:${x.s.toFixed(2)}`) };
  }

  const API = { search, norm, rank, svcById, sitById, extById, ENT, STOP };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.GOVSEARCH = API;
})(typeof window !== 'undefined' ? window : globalThis);
