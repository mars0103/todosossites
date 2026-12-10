/* Colagem de cartazes do fundo (linguagem do site: verde, amarelo, setas, fotos de cardápio) + parallax */
(function () {
  const root = document.getElementById('collage');
  if (!root) return;
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function jag(steps, amp) {
    const p = [], n = steps;
    for (let i = 0; i <= n; i++) p.push([i / n * 100, rnd() * amp]);
    for (let i = 1; i <= n; i++) p.push([100 - rnd() * amp, i / n * 100]);
    for (let i = n - 1; i >= 0; i--) p.push([i / n * 100, 100 - rnd() * amp]);
    for (let i = n - 1; i > 0; i--) p.push([rnd() * amp, i / n * 100]);
    return 'polygon(' + p.map((a) => a[0].toFixed(1) + '% ' + a[1].toFixed(1) + '%').join(',') + ')';
  }
  const G = '#008938', GD = '#00491E', GM = '#0A6B33', Y = '#F2B700', YB = '#FCE300', MU = '#E8B431', W = '#FFFDF5';
  const P = [
    { k: 'halftone', d: 0, x: 74, y: 58, w: 50, h: 50, r: 12, bg: GM, dot: G },
    { k: 'paper', d: 0, x: 18, y: 22, w: 34, h: 34, r: 5, bg: MU },
    { k: 'text', d: 1, x: 38, y: 9, w: 62, h: 22, r: -3, bg: MU, fg: GD, t: 'SEU JEITO', fs: 15 },
    { k: 'text', d: 2, x: 86, y: 12, w: 34, h: 22, r: 5, bg: GD, fg: YB, t: 'COMA<br>FRESCO', fs: 6.2, lh: .9 },
    { k: 'text', d: 1, x: 14, y: 88, w: 30, h: 30, r: -8, bg: Y, fg: GD, t: 'SUB', fs: 24 },
    { k: 'strip', d: 0, x: 50, y: 31, w: 150, h: 6, r: -7, bg: Y, fg: GD, t: 'ESCOLHA O QUE TE FAZ BEM / ESCOLHA O QUE TE FAZ BEM / ESCOLHA O QUE TE FAZ BEM / ESCOLHA O QUE TE FAZ BEM' },
    { k: 'strip', d: 1, x: 50, y: 74, w: 150, h: 6, r: 6, bg: W, fg: G, t: 'FOME? VEM DE SUB / FOME? VEM DE SUB / FOME? VEM DE SUB / FOME? VEM DE SUB / FOME? VEM DE SUB' },
    { k: 'text', d: 2, x: 52, y: 96, w: 60, h: 14, r: 2, bg: W, fg: G, t: 'SALADA DE VERDADE, FRESQUINHA', fs: 5.6 },
    { k: 'photo', d: 1, x: 6, y: 74, w: 24, h: 24, r: -6, img: 'teriyaki' },
    { k: 'photo', d: 1, x: 96, y: 54, w: 22, h: 22, r: 8, img: 'salada' },
    { k: 'photo', d: 2, x: 72, y: 100, w: 22, h: 22, r: -3, img: 'assado' },
    { k: 'photo', d: 0, x: 30, y: 2, w: 20, h: 20, r: 6, img: 'frango' },
    { k: 'arrow', d: 1, x: 8, y: 48, w: 14, h: 14, r: 0, c: YB, dir: 'right' },
    { k: 'arrow', d: 2, x: 93, y: 82, w: 12, h: 12, r: 0, c: Y, dir: 'left' },
    { k: 'arrow', d: 0, x: 60, y: 6, w: 10, h: 10, r: 0, c: YB, dir: 'right' },
    { k: 'sticker', d: 2, x: 60, y: 20, s: 8.5, r: -12, bg: YB, fg: GD, t: 'MONTE<br>O SEU', fs: 1.55 },
    { k: 'sticker', d: 2, x: 33, y: 85, s: 9, r: 10, bg: GD, fg: YB, t: '100%<br>SEU<br>JEITO', fs: 1.6 },
    { k: 'tape', d: 2, x: 12, y: 74, w: 9, h: 3, r: -32 }, { k: 'tape', d: 2, x: 58, y: 3, w: 9, h: 3, r: 18 },
    { k: 'tape', d: 2, x: 98, y: 8, w: 8, h: 2.8, r: 52 }, { k: 'tape', d: 2, x: 96, y: 45, w: 8, h: 2.8, r: -40 }
  ];
  const groups = [0, 1, 2].map((i) => { const g = document.createElement('div'); g.className = 'cg cg' + i; root.appendChild(g); return g; });
  const u = 'var(--u)';
  P.forEach((p) => {
    const w = document.createElement('div');
    w.className = 'cp cp-' + p.k;
    w.style.left = p.x + '%'; w.style.top = p.y + '%';
    const inner = document.createElement('div');
    inner.className = 'ci';
    w.style.setProperty('--rot', p.r + 'deg');
    if (p.k === 'sticker') {
      w.style.width = w.style.height = 'calc(' + u + ' * ' + p.s + ')';
      inner.style.background = p.bg; inner.style.color = p.fg;
      inner.innerHTML = '<span style="font-size:calc(' + u + ' * ' + (p.fs || 2.2) + ')">' + p.t + '</span>';
    } else {
      w.style.width = 'calc(' + u + ' * ' + p.w + ')'; w.style.height = 'calc(' + u + ' * ' + p.h + ')';
      if (p.k === 'text' || p.k === 'strip' || p.k === 'paper') inner.style.clipPath = jag(p.k === 'strip' ? 36 : 14, p.k === 'strip' ? 3 : 2.6);
      if (p.k === 'text' || p.k === 'strip') {
        inner.style.background = p.bg; inner.style.color = p.fg;
        const s = document.createElement('span'); s.innerHTML = p.t;
        if (p.fs) s.style.fontSize = 'calc(' + u + ' * ' + p.fs + ')';
        if (p.lh) s.style.lineHeight = p.lh;
        if (p.k === 'strip') s.style.fontSize = 'calc(' + u + ' * ' + p.h * 0.62 + ')';
        inner.appendChild(s);
      } else if (p.k === 'halftone') {
        inner.style.background = 'radial-gradient(circle, ' + p.dot + ' 34%, transparent 37%) 0 0/calc(' + u + ' * 1.1) calc(' + u + ' * 1.1), ' + p.bg;
      } else if (p.k === 'paper') {
        inner.style.background = p.bg;
      } else if (p.k === 'photo') {
        inner.style.backgroundImage = 'url(assets/collage/' + p.img + '.webp)';
      } else if (p.k === 'arrow') {
        inner.style.background = p.c;
        const url = 'url(assets/brand/arrow-' + p.dir + '.svg)';
        inner.style.webkitMask = url + ' center/contain no-repeat'; inner.style.mask = url + ' center/contain no-repeat';
      }
    }
    w.appendChild(inner);
    groups[p.d].appendChild(w);
  });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && window.gsap && matchMedia('(hover:hover)').matches) {
    const amp = [10, 22, 40];
    const qx = groups.map((g) => gsap.quickTo(g, 'x', { duration: 1.1, ease: 'power3.out' }));
    const qy = groups.map((g) => gsap.quickTo(g, 'y', { duration: 1.1, ease: 'power3.out' }));
    addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      groups.forEach((g, i) => { qx[i](-nx * amp[i]); qy[i](-ny * amp[i]); });
    }, { passive: true });
  }
})();
