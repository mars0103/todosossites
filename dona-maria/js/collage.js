/* Colagem de cartazes do fundo + parallax com o mouse */
(function () {
  const root = document.getElementById('collage');
  if (!root) return;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  function jag(steps, amp) {
    // polígono com bordas rasgadas
    const p = [];
    const n = steps;
    for (let i = 0; i <= n; i++) p.push([i / n * 100, rnd() * amp]);
    for (let i = 1; i <= n; i++) p.push([100 - rnd() * amp, i / n * 100]);
    for (let i = n - 1; i >= 0; i--) p.push([i / n * 100, 100 - rnd() * amp]);
    for (let i = n - 1; i > 0; i--) p.push([rnd() * amp, i / n * 100]);
    return 'polygon(' + p.map((a) => a[0].toFixed(1) + '% ' + a[1].toFixed(1) + '%').join(',') + ')';
  }
  const B = '#2B4BEA', R = '#E5322D', Y = '#FFD21F', C = '#FFF4DC', K = '#141414', O = '#FF7A1A';

  const P = [
    // depth 0 = fundo, 1 = meio, 2 = frente
    { k: 'halftone', d: 0, x: 72, y: 56, w: 46, h: 46, r: 12, bg: Y, dot: R },
    { k: 'text', d: 1, x: 40, y: 9, w: 66, h: 24, r: -3, bg: C, fg: R, t: 'MARMITA', fs: 19 },
    { k: 'text', d: 2, x: 84, y: 11, w: 36, h: 24, r: 5, bg: R, fg: Y, t: 'ALMOÇO', fs: 11.5 },
    { k: 'text', d: 1, x: 16, y: 88, w: 30, h: 30, r: -8, bg: Y, fg: R, t: 'PF', fs: 30 },
    { k: 'text', d: 1, x: 52, y: 96, w: 62, h: 16, r: 2, bg: C, fg: R, t: 'FEIJÃO COM ARROZ', fs: 8.5, ls: 0 },
    { k: 'text', d: 2, x: 90, y: 90, w: 36, h: 18, r: -4, bg: O, fg: K, t: 'SABOR<br>CASEIRO', fs: 6.6, lh: .92 },
    { k: 'strip', d: 0, x: 50, y: 30, w: 150, h: 6, r: -7, bg: Y, fg: K, t: 'BOM DEMAIS ★ BOM DEMAIS ★ BOM DEMAIS ★ BOM DEMAIS ★ BOM DEMAIS ★ BOM DEMAIS' },
    { k: 'strip', d: 1, x: 50, y: 73, w: 150, h: 6, r: 6, bg: R, fg: C, t: 'QUENTINHA ★ QUENTINHA ★ QUENTINHA ★ QUENTINHA ★ QUENTINHA ★ QUENTINHA ★ QUENTINHA' },
    { k: 'text', d: 0, x: 4, y: 40, w: 30, h: 16, r: -9, bg: R, fg: C, t: 'CAPRICHADO', fs: 5.4 },
    { k: 'photo', d: 1, x: 5, y: 76, w: 24, h: 26, r: -6, img: 'feijoada', pos: '50% 50%' },
    { k: 'photo', d: 1, x: 96, y: 52, w: 22, h: 28, r: 8, img: 'strogonoff' },
    { k: 'photo', d: 2, x: 70, y: 98, w: 26, h: 15, r: -3, img: 'farofa' },
    { k: 'photo', d: 0, x: 30, y: 4, w: 24, h: 16, r: 6, img: 'batata' },
    { k: 'photo', d: 1, x: 62, y: 28, w: 16, h: 20, r: -10, img: 'frango' },
    { k: 'text', d: 2, x: 96, y: 27, w: 24, h: 10, r: 7, bg: C, fg: B, t: 'BOM DEMAIS', fs: 4.2 },
    { k: 'text', d: 1, x: 30, y: 62, w: 22, h: 11, r: -4, bg: Y, fg: R, t: 'QUENTINHA', fs: 5 },
    { k: 'paper', d: 0, x: 24, y: 24, w: 30, h: 30, r: 5, bg: '#EBD9B2' },
    { k: 'paper', d: 0, x: 64, y: 80, w: 30, h: 22, r: -6, bg: '#F4E8C8' },
    { k: 'sticker', d: 2, x: 59, y: 20, s: 8.5, r: -12, bg: Y, fg: R, t: 'NOVO!' },
    { k: 'sticker', d: 2, x: 34, y: 84, s: 9, r: 10, bg: R, fg: Y, t: '100%<br>CASEIRO', fs: 1.7 },
    { k: 'sticker', d: 2, x: 93, y: 74, s: 6, r: 18, bg: C, fg: R, t: '★', fs: 4 },
    { k: 'sticker', d: 2, x: 20, y: 6, s: 5.5, r: -20, bg: Y, fg: K, t: '★', fs: 3.4 },
    { k: 'tape', d: 2, x: 12, y: 74, w: 9, h: 3, r: -32 }, { k: 'tape', d: 2, x: 58, y: 3, w: 9, h: 3, r: 18 },
    { k: 'tape', d: 2, x: 98, y: 8, w: 8, h: 2.8, r: 52 }, { k: 'tape', d: 2, x: 68, y: 91, w: 9, h: 3, r: -12 },
    { k: 'tape', d: 2, x: 4, y: 52, w: 8, h: 2.8, r: 70 }, { k: 'tape', d: 2, x: 88, y: 44, w: 9, h: 3, r: -40 }
  ];

  const groups = [0, 1, 2].map((i) => {
    const g = document.createElement('div');
    g.className = 'cg cg' + i; root.appendChild(g); return g;
  });

  P.forEach((p) => {
    const w = document.createElement('div');
    w.className = 'cp cp-' + p.k;
    w.style.left = p.x + '%'; w.style.top = p.y + '%';
    const u = 'var(--u)';
    const inner = document.createElement('div');
    inner.className = 'ci';
    if (p.k === 'sticker') {
      w.style.width = w.style.height = 'calc(' + u + ' * ' + p.s + ')';
      inner.style.background = p.bg; inner.style.color = p.fg;
      inner.innerHTML = '<span style="font-size:calc(' + u + ' * ' + (p.fs || 2.2) + ')">' + p.t + '</span>';
      w.style.setProperty('--rot', p.r + 'deg');
    } else {
      w.style.width = 'calc(' + u + ' * ' + p.w + ')'; w.style.height = 'calc(' + u + ' * ' + p.h + ')';
      w.style.setProperty('--rot', p.r + 'deg');
      if (p.k !== 'tape') inner.style.clipPath = jag(p.k === 'strip' ? 36 : 14, p.k === 'strip' ? 3 : 2.6);
      if (p.k === 'text' || p.k === 'strip') {
        inner.style.background = p.bg; inner.style.color = p.fg;
        const s = document.createElement('span');
        s.innerHTML = p.t;
        if (p.fs) s.style.fontSize = 'calc(' + u + ' * ' + p.fs + ')';
        if (p.lh) s.style.lineHeight = p.lh;
        if (p.k === 'strip') s.style.fontSize = 'calc(' + u + ' * ' + p.h * 0.62 + ')';
        inner.appendChild(s);
      } else if (p.k === 'halftone') {
        inner.style.background = 'radial-gradient(circle, ' + p.dot + ' 34%, transparent 37%) 0 0/calc(' + u + ' * 1.1) calc(' + u + ' * 1.1), ' + p.bg;
      } else if (p.k === 'paper') {
        inner.style.background = p.bg;
      } else if (p.k === 'photo') {
        inner.style.backgroundImage = 'url(assets/food/' + p.img + '.webp)';
        inner.style.backgroundColor = '#f1e7d0';
        inner.classList.add('ph');
      }
    }
    w.appendChild(inner);
    groups[p.d].appendChild(w);
  });

  // parallax suave com o mouse
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && window.gsap) {
    const amp = [10, 22, 40];
    const qx = groups.map((g, i) => gsap.quickTo(g, 'x', { duration: 1.1, ease: 'power3.out' }));
    const qy = groups.map((g, i) => gsap.quickTo(g, 'y', { duration: 1.1, ease: 'power3.out' }));
    addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      groups.forEach((g, i) => { qx[i](-nx * amp[i]); qy[i](-ny * amp[i]); });
    }, { passive: true });
  }
})();
