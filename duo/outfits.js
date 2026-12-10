/* Provador do Duo: roupas em SVG desenhadas por cima de poses de frente.
   Cada pose tem "ancoras" (olhos, bico, peito, cintura...) em unidades de largura da imagem (viewBox 0 0 100 H).
   As pecas da frente sao recortadas pela silhueta do Duo (mascara alfa), entao encaixam sem vazar.
   As pecas de tras (capa, mochila, rabo de peru) ficam atras da imagem. */
(function () {
  'use strict';

  /* ---------- poses e ancoras ---------- */
  var POSES = {
    base:     { src: 'assets/duo-base.png',     ar: 1.275, k: 1,   cx: 50, eyeY: 35, eyeL: 30,   eyeR: 70,   er: 11,  beakY: 47, chestY: 62, waistY: 90, hipY: 113, headL: 11, headR: 89, top: 2,  limit: [13, 87] },
    joinha:   { src: 'assets/duo-joinha.png',   ar: 1.052, k: .72, cx: 42, eyeY: 25, eyeL: 28,   eyeR: 57,   er: 8,   beakY: 34, chestY: 47, waistY: 72, hipY: 91,  headL: 14, headR: 70, top: 0,  limit: [14, 68] },
    festa:    { src: 'assets/duo-festa.png',    ar: .879,  k: .55, cx: 50, eyeY: 37, eyeL: 36.4, eyeR: 61.4, er: 6.5, beakY: 43, chestY: 53, waistY: 64, hipY: 74,  headL: 29, headR: 71, top: 20, limit: [30, 70] },
    ameaca:   { src: 'assets/duo-ameaca.png',   ar: .991,  k: .78, cx: 50, eyeY: 34, eyeL: 38.6, eyeR: 67,   er: 10,  beakY: 44, chestY: 58, waistY: 75, hipY: 91,  headL: 20, headR: 80, top: 0,  limit: [22, 70] },
    chorando: { src: 'assets/duo-chorando.png', ar: .938,  k: .8,  cx: 52, eyeY: 24, eyeL: 36,   eyeR: 70,   er: 9,   beakY: 41, chestY: 56, waistY: 72, hipY: 87,  headL: 20, headR: 82, top: 0,  limit: [26, 78] }
  };
  Object.keys(POSES).forEach(function (n) { POSES[n].H = POSES[n].ar * 100; POSES[n].id = n; });

  /* ---------- utilitarios de desenho ---------- */
  var uidN = 0;
  function n(v) { return Math.round(v * 100) / 100; }
  function heart(x, y, s, fill) {
    return '<path transform="translate(' + n(x) + ' ' + n(y) + ') scale(' + n(s) + ')" d="M0 3.2C-4 -.5-3 -4.2 0 -2.6 3 -4.2 4 -.5 0 3.2z" fill="' + fill + '"/>';
  }
  function defs(a, id) {
    var l = a.limit[0], r = a.limit[1];
    return '<defs>' +
      '<mask id="mk' + id + '" mask-type="alpha" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="-30" y="-30" width="160" height="' + (a.H + 60) + '"><image href="' + a.src + '" x="0" y="0" width="100" height="' + n(a.H) + '"/></mask>' +
      '<clipPath id="lm' + id + '"><rect x="' + l + '" y="-80" width="' + (r - l) + '" height="' + n(a.hipY + 80) + '"/></clipPath>' +
      '<linearGradient id="sh' + id + '" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".24" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".16"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient>' +
      '</defs>';
  }
  /* peca da frente: recortada pela silhueta e pelos limites do corpo */
  function wear(a, id, inner) {
    return '<g mask="url(#mk' + id + ')"><g clip-path="url(#lm' + id + ')">' + inner + '</g></g>';
  }
  function shade(a, id, y0, y1) {
    return '<rect x="' + (a.limit[0] - 4) + '" y="' + n(y0) + '" width="' + (a.limit[1] - a.limit[0] + 8) + '" height="' + n(y1 - y0) + '" fill="url(#sh' + id + ')"/>';
  }

  /* ---------- roupas ---------- */
  var OUTFITS = [];

  OUTFITS.push({
    id: 'natural', nome: 'Natural', legenda: 'Só penas. Confiança total.',
    build: function () { return { back: '', front: '' }; }
  });

  /* Calcolao da vovo */
  OUTFITS.push({
    id: 'calcolao', nome: 'Calçolão', legenda: 'Calçolão da vovó. Conforto acima de tudo.',
    build: function (a, id) {
      var k = a.k, cx = a.cx, l = a.limit[0] - 3, r = a.limit[1] + 3, top = a.waistY, bot = a.H + 6, hip = a.hipY;
      var inner =
        '<defs><pattern id="pd' + id + '" width="' + n(7 * k + 1) + '" height="' + n(7 * k + 1) + '" patternUnits="userSpaceOnUse"><circle cx="' + n(2 * k) + '" cy="' + n(2 * k) + '" r="' + n(1.4 * k) + '" fill="#FF8FB5"/><circle cx="' + n(5.6 * k) + '" cy="' + n(5.6 * k) + '" r="' + n(1.4 * k) + '" fill="#FF8FB5"/></pattern></defs>' +
        '<rect x="' + l + '" y="' + top + '" width="' + (r - l) + '" height="' + n(bot - top) + '" fill="#FFF3F7"/>' +
        '<rect x="' + l + '" y="' + top + '" width="' + (r - l) + '" height="' + n(bot - top) + '" fill="url(#pd' + id + ')"/>' +
        /* aberturas das pernas */
        '<path d="M' + l + ' ' + n(hip - 11 * k) + ' Q' + n(cx - 15 * k) + ' ' + n(hip - 2 * k) + ' ' + n(cx - 4 * k) + ' ' + n(hip + 6 * k) + '" fill="none" stroke="#E0709A" stroke-width="' + n(1.1 * k) + '" stroke-linecap="round"/>' +
        '<path d="M' + r + ' ' + n(hip - 11 * k) + ' Q' + n(cx + 15 * k) + ' ' + n(hip - 2 * k) + ' ' + n(cx + 4 * k) + ' ' + n(hip + 6 * k) + '" fill="none" stroke="#E0709A" stroke-width="' + n(1.1 * k) + '" stroke-linecap="round"/>' +
        /* elastico com babado */
        '<rect x="' + l + '" y="' + n(top - .5) + '" width="' + (r - l) + '" height="' + n(3.4 * k) + '" fill="#FF9FC0"/>';
      for (var x = l + 1; x < r; x += 4.2 * k) inner += '<circle cx="' + n(x) + '" cy="' + n(top + 3.9 * k) + '" r="' + n(1.9 * k) + '" fill="#FFD3E3"/>';
      inner += shade(a, id, top, bot) +
        /* lacinho e coracao */
        '<path d="M' + cx + ' ' + n(top + 1.6 * k) + ' l' + n(-6 * k) + ' ' + n(-3 * k) + ' l0 ' + n(6 * k) + 'z M' + cx + ' ' + n(top + 1.6 * k) + ' l' + n(6 * k) + ' ' + n(-3 * k) + ' l0 ' + n(6 * k) + 'z" fill="#FF5C93"/>' +
        '<circle cx="' + cx + '" cy="' + n(top + 1.6 * k) + '" r="' + n(1.7 * k) + '" fill="#FF3D7F"/>' +
        heart(cx + 13 * k, top + 11 * k, 1.4 * k, '#FF5C93');
      return { back: '', front: defs(a, id) + wear(a, id, inner) };
    }
  });

  /* Biquini + oculos escuros */
  OUTFITS.push({
    id: 'biquini', nome: 'Biquíni', legenda: 'Verão o ano inteiro, né.',
    build: function (a, id) {
      var k = a.k, cx = a.cx, y0 = a.chestY, y1 = a.waistY + 2 * k, lim = a.limit;
      var body = '#FFC800', dot = '#FF9600', line = '#E5A400';
      var s, inner = '';
      for (s = -1; s <= 1; s += 2) {
        var p1x = cx + s * 3 * k, p2x = cx + s * 18 * k, ax = cx + s * 10.5 * k;
        inner += '<path d="M' + n(p1x) + ' ' + n(y0) + ' L' + n(p2x) + ' ' + n(y0) + ' L' + n(ax) + ' ' + n(y0 + 10.5 * k) + 'Z" fill="' + body + '" stroke="' + line + '" stroke-width="' + n(.6 * k) + '" stroke-linejoin="round"/>';
        inner += '<circle cx="' + n(ax) + '" cy="' + n(y0 + 3.2 * k) + '" r="' + n(1.1 * k) + '" fill="' + dot + '"/><circle cx="' + n(ax + s * 3.3 * k) + '" cy="' + n(y0 + 2.2 * k) + '" r="' + n(.9 * k) + '" fill="' + dot + '"/><circle cx="' + n(ax - s * 1.6 * k) + '" cy="' + n(y0 + 6 * k) + '" r="' + n(.9 * k) + '" fill="' + dot + '"/>';
        inner += '<path d="M' + n(p2x) + ' ' + n(y0) + ' Q' + n(cx + s * 21 * k) + ' ' + n(y0 - 6 * k) + ' ' + n(cx + s * 14 * k) + ' ' + n(y0 - 15 * k) + '" fill="none" stroke="' + dot + '" stroke-width="' + n(.9 * k) + '" stroke-linecap="round"/>';
        inner += '<path d="M' + n(cx + s * 14 * k * 1.9) + ' ' + n(y1) + ' L' + n(cx + s * 14 * k) + ' ' + n(y1) + '" stroke="' + dot + '" stroke-width="' + n(.9 * k) + '" stroke-linecap="round"/>';
      }
      inner += '<path d="M' + n(cx - 3 * k) + ' ' + n(y0) + ' Q' + cx + ' ' + n(y0 + 2.2 * k) + ' ' + n(cx + 3 * k) + ' ' + n(y0) + '" fill="none" stroke="' + dot + '" stroke-width="' + n(.9 * k) + '"/>';
      /* parte de baixo */
      inner += '<path d="M' + n(cx - 14 * k) + ' ' + n(y1) + ' L' + n(cx + 14 * k) + ' ' + n(y1) + ' L' + cx + ' ' + n(y1 + 14 * k) + 'Z" fill="' + body + '" stroke="' + line + '" stroke-width="' + n(.6 * k) + '" stroke-linejoin="round"/>';
      inner += '<circle cx="' + n(cx - 5 * k) + '" cy="' + n(y1 + 3.2 * k) + '" r="' + n(1.1 * k) + '" fill="' + dot + '"/><circle cx="' + n(cx + 5 * k) + '" cy="' + n(y1 + 3.2 * k) + '" r="' + n(1.1 * k) + '" fill="' + dot + '"/><circle cx="' + cx + '" cy="' + n(y1 + 8 * k) + '" r="' + n(1.1 * k) + '" fill="' + dot + '"/>';
      inner += '<path d="M' + n(cx - 14 * k) + ' ' + n(y1) + ' L' + n(lim[0] - 3) + ' ' + n(y1 - 2 * k) + ' M' + n(cx + 14 * k) + ' ' + n(y1) + ' L' + n(lim[1] + 3) + ' ' + n(y1 - 2 * k) + '" stroke="' + dot + '" stroke-width="' + n(.9 * k) + '" stroke-linecap="round" fill="none"/>';
      /* florzinha */
      var fx = cx - 10.5 * k, fy = y0 + 2.4 * k;
      for (var i = 0; i < 5; i++) { var ang = i * 1.2566; inner += '<circle cx="' + n(fx + Math.cos(ang) * 2.2 * k) + '" cy="' + n(fy + Math.sin(ang) * 2.2 * k) + '" r="' + n(1.7 * k) + '" fill="#FF6FA5"/>'; }
      inner += '<circle cx="' + n(fx) + '" cy="' + n(fy) + '" r="' + n(1.3 * k) + '" fill="#FFE066"/>';
      /* oculos escuros (sem recorte) */
      var rr = a.er * .98, gl = '';
      [a.eyeL, a.eyeR].forEach(function (ex) {
        gl += '<circle cx="' + ex + '" cy="' + a.eyeY + '" r="' + n(rr) + '" fill="#1B1B2F" stroke="#0e0e1c" stroke-width="' + n(.8 * k) + '"/><ellipse cx="' + n(ex - rr * .35) + '" cy="' + n(a.eyeY - rr * .4) + '" rx="' + n(rr * .32) + '" ry="' + n(rr * .18) + '" fill="#fff" opacity=".55" transform="rotate(-28 ' + n(ex - rr * .35) + ' ' + n(a.eyeY - rr * .4) + ')"/>';
      });
      gl += '<path d="M' + n(a.eyeL + rr) + ' ' + a.eyeY + ' L' + n(a.eyeR - rr) + ' ' + a.eyeY + '" stroke="#0e0e1c" stroke-width="' + n(1.3 * k) + '"/>';
      return { back: '', front: defs(a, id) + wear(a, id, inner) + gl };
    }
  });

  /* Sunga brasileira + protetor solar */
  OUTFITS.push({
    id: 'sunga', nome: 'Sunga', legenda: 'Sunga cavada. Respeita o Duo.',
    build: function (a, id) {
      var k = a.k, cx = a.cx, top = a.waistY + 1 * k, l = a.limit[0] - 3, r = a.limit[1] + 3;
      var inner =
        '<path d="M' + l + ' ' + top + ' L' + r + ' ' + top + ' L' + n(cx + 15 * k) + ' ' + n(top + 24 * k) + ' Q' + cx + ' ' + n(top + 29 * k) + ' ' + n(cx - 15 * k) + ' ' + n(top + 24 * k) + 'Z" fill="#009C3B" stroke="#00762c" stroke-width="' + n(.7 * k) + '"/>' +
        '<rect x="' + l + '" y="' + top + '" width="' + (r - l) + '" height="' + n(3.6 * k) + '" fill="#FFDF00"/>' +
        '<path d="M' + n(cx - 20 * k) + ' ' + n(top + 4 * k) + ' L' + n(cx - 13.5 * k) + ' ' + n(top + 23 * k) + ' M' + n(cx + 20 * k) + ' ' + n(top + 4 * k) + ' L' + n(cx + 13.5 * k) + ' ' + n(top + 23 * k) + '" stroke="#FFDF00" stroke-width="' + n(1.3 * k) + '" stroke-linecap="round"/>' +
        '<circle cx="' + cx + '" cy="' + n(top + 11 * k) + '" r="' + n(4.2 * k) + '" fill="#002776"/><path d="M' + n(cx - 3.6 * k) + ' ' + n(top + 11 * k) + ' Q' + cx + ' ' + n(top + 8.8 * k) + ' ' + n(cx + 3.6 * k) + ' ' + n(top + 11 * k) + '" stroke="#fff" stroke-width="' + n(.8 * k) + '" fill="none"/>' +
        shade(a, id, top, top + 30 * k);
      /* protetor solar no bico */
      var zinc = '<path d="M' + n(cx - 5.2 * k * 1.15) + ' ' + n(a.beakY - 3.3 * k) + ' Q' + cx + ' ' + n(a.beakY - 6.2 * k) + ' ' + n(cx + 5.2 * k * 1.15) + ' ' + n(a.beakY - 3.3 * k) + '" stroke="#fff" stroke-width="' + n(2.2 * k) + '" stroke-linecap="round" fill="none" opacity=".95"/>';
      return { back: '', front: defs(a, id) + wear(a, id, inner) + zinc };
    }
  });

  /* Fantasia de peru */
  OUTFITS.push({
    id: 'peru', nome: 'Fantasia de peru', legenda: 'Hoje é Natal e ele sabe.',
    build: function (a, id) {
      var k = a.k, cx = a.cx, cy = a.eyeY + 14 * k, R = (a.headR - a.headL) * .66 + 8, back = '', cols = ['#8B4A1E', '#C0661F', '#E8A33B', '#B5301F', '#C0661F', '#8B4A1E'];
      var N = 11, i;
      for (i = 0; i < N; i++) {
        var t = -Math.PI + (i + .5) / N * Math.PI, dx = Math.cos(t), dy = Math.sin(t), L = R * (i % 2 ? .95 : 1.08);
        var mx = cx + dx * L * .6, my = cy + dy * L * .6, rot = t * 180 / Math.PI + 90;
        back += '<g transform="rotate(' + n(rot) + ' ' + n(mx) + ' ' + n(my) + ')"><ellipse cx="' + n(mx) + '" cy="' + n(my) + '" rx="' + n(L * .2) + '" ry="' + n(L * .56) + '" fill="' + cols[i % cols.length] + '"/><ellipse cx="' + n(mx) + '" cy="' + n(my - L * .12) + '" rx="' + n(L * .1) + '" ry="' + n(L * .36) + '" fill="#F6D77A" opacity=".75"/></g>';
      }
      /* penas na cabeca + barbela */
      var front = '';
      [-1, 1].forEach(function (s) {
        front += '<ellipse cx="' + n(cx + s * 7 * k) + '" cy="' + n(a.top + 1 * k) + '" rx="' + n(2.4 * k) + '" ry="' + n(8.5 * k) + '" fill="' + (s < 0 ? '#C0661F' : '#B5301F') + '" transform="rotate(' + (s * 18) + ' ' + n(cx + s * 7 * k) + ' ' + n(a.top + 1 * k) + ')"/>';
      });
      front += '<path d="M' + n(cx - 2.6 * k) + ' ' + n(a.beakY + 3 * k) + ' q' + n(-3.4 * k) + ' ' + n(7 * k) + ' ' + n(-.4 * k) + ' ' + n(12 * k) + ' q' + n(3 * k) + ' ' + n(3.6 * k) + ' ' + n(3.6 * k) + ' ' + n(-1 * k) + ' q' + n(1.6 * k) + ' ' + n(4.6 * k) + ' ' + n(3.8 * k) + ' ' + n(.2 * k) + ' q' + n(2.6 * k) + ' ' + n(-5.6 * k) + ' ' + n(-.4 * k) + ' ' + n(-11.6 * k) + 'z" fill="#E1262C" stroke="#A81818" stroke-width="' + n(.5 * k) + '"/>';
      front += '<ellipse cx="' + n(cx - 1 * k) + '" cy="' + n(a.beakY + 8 * k) + '" rx="' + n(.9 * k) + '" ry="' + n(2.6 * k) + '" fill="#fff" opacity=".35"/>';
      return { back: back, front: front };
    }
  });

  /* Uniforme da 5a serie */
  OUTFITS.push({
    id: 'quinta', nome: '5ª série', legenda: 'Mochila pesada, lanche amassado.',
    build: function (a, id) {
      var k = a.k, cx = a.cx, hw = (a.limit[1] - a.limit[0]) / 2, y0 = a.chestY - 6 * k, y1 = a.hipY - 4 * k;
      var back = '<rect x="' + n(cx - hw - 6 * k) + '" y="' + n(y0) + '" width="' + n(2 * hw + 12 * k) + '" height="' + n(y1 - y0) + '" rx="' + n(8 * k) + '" fill="#E53935"/>' +
        '<rect x="' + n(cx - hw - 6 * k) + '" y="' + n(y1 - 14 * k) + '" width="' + n(2 * hw + 12 * k) + '" height="' + n(10 * k) + '" rx="' + n(4 * k) + '" fill="#B71C1C" opacity=".55"/>';
      var inner = '', s;
      for (s = -1; s <= 1; s += 2) {
        inner += '<path d="M' + n(cx + s * 17 * k) + ' ' + n(a.chestY - 8 * k) + ' Q' + n(cx + s * 22 * k) + ' ' + n((a.chestY + a.waistY) / 2) + ' ' + n(cx + s * 19 * k) + ' ' + n(a.waistY + 8 * k) + '" fill="none" stroke="#E53935" stroke-width="' + n(4.6 * k) + '" stroke-linecap="round"/>' +
          '<path d="M' + n(cx + s * 17 * k) + ' ' + n(a.chestY - 8 * k) + ' Q' + n(cx + s * 22 * k) + ' ' + n((a.chestY + a.waistY) / 2) + ' ' + n(cx + s * 19 * k) + ' ' + n(a.waistY + 8 * k) + '" fill="none" stroke="#fff" stroke-width="' + n(.6 * k) + '" stroke-dasharray="' + n(1.4 * k) + ' ' + n(1.4 * k) + '" opacity=".8"/>';
      }
      var tx = cx - 9 * k, ty = a.chestY + (a.waistY - a.chestY) * .42;
      inner += '<rect x="' + n(tx) + '" y="' + n(ty) + '" width="' + n(18 * k) + '" height="' + n(10.5 * k) + '" rx="' + n(1.6 * k) + '" fill="#fff" stroke="#1CB0F6" stroke-width="' + n(.6 * k) + '"/>' +
        '<rect x="' + n(tx) + '" y="' + n(ty) + '" width="' + n(18 * k) + '" height="' + n(3.4 * k) + '" rx="' + n(1.4 * k) + '" fill="#1CB0F6"/>' +
        '<text x="' + cx + '" y="' + n(ty + 9 * k) + '" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="' + n(5.6 * k) + '" fill="#1899D6">5ª B</text>' +
        '';
      /* oculos de nerd */
      var gl = '', rr = a.er + 1.4 * k;
      [a.eyeL, a.eyeR].forEach(function (ex) { gl += '<circle cx="' + ex + '" cy="' + a.eyeY + '" r="' + n(rr) + '" fill="#cfeaff" fill-opacity=".22" stroke="#2b2b2b" stroke-width="' + n(1.3 * k) + '"/>'; });
      gl += '<path d="M' + n(a.eyeL + rr) + ' ' + n(a.eyeY - 1 * k) + ' Q' + a.cx + ' ' + n(a.eyeY - 4 * k) + ' ' + n(a.eyeR - rr) + ' ' + n(a.eyeY - 1 * k) + '" fill="none" stroke="#2b2b2b" stroke-width="' + n(1.3 * k) + '"/>';
      return { back: back, front: defs(a, id) + wear(a, id, inner) + gl };
    }
  });

  /* Super-Duo: capa + cueca por cima + mascara */
  OUTFITS.push({
    id: 'heroi', nome: 'Super-Duo', legenda: 'Cueca por cima. Padrão herói.',
    build: function (a, id) {
      var k = a.k, cx = a.cx, hw = (a.limit[1] - a.limit[0]) / 2;
      var neckY = a.chestY - 12 * k, botY = a.hipY + 10 * k;
      var back = '<path d="M' + n(cx - 17 * k) + ' ' + n(neckY) + ' L' + n(cx + 17 * k) + ' ' + n(neckY) + ' Q' + n(cx + hw + 30 * k) + ' ' + n((neckY + botY) / 2) + ' ' + n(cx + hw + 22 * k) + ' ' + n(botY) + ' L' + n(cx - hw - 22 * k) + ' ' + n(botY) + ' Q' + n(cx - hw - 30 * k) + ' ' + n((neckY + botY) / 2) + ' ' + n(cx - 17 * k) + ' ' + n(neckY) + 'Z" fill="#E23A3A"/>' +
        '<path d="M' + n(cx - hw - 22 * k) + ' ' + n(botY) + ' L' + n(cx + hw + 22 * k) + ' ' + n(botY) + '" stroke="#B71C1C" stroke-width="' + n(2 * k) + '"/>';
      var top = a.waistY, bot = a.H + 6, l = a.limit[0] - 3, r = a.limit[1] + 3;
      var inner = '<rect x="' + l + '" y="' + top + '" width="' + (r - l) + '" height="' + n(bot - top) + '" fill="#2455D6"/>' +
        '<rect x="' + l + '" y="' + top + '" width="' + (r - l) + '" height="' + n(3.8 * k) + '" fill="#FFC800"/>' +
        '<path d="M' + cx + ' ' + n(top + 4 * k) + ' L' + cx + ' ' + n(top + 15 * k) + '" stroke="#1a3fa8" stroke-width="' + n(.7 * k) + '"/>' +
        '<circle cx="' + cx + '" cy="' + n(a.chestY + 11 * k) + '" r="' + n(6.4 * k) + '" fill="#FFC800" stroke="#E5A400" stroke-width="' + n(.7 * k) + '"/>' +
        '<text x="' + cx + '" y="' + n(a.chestY + 14.2 * k) + '" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="' + n(8.6 * k) + '" fill="#E23A3A">D</text>' +
        shade(a, id, top, bot);
      /* mascara com buracos para os olhos */
      var m = '', er = a.er, x0 = a.eyeL - er - 3.4 * k, x1 = a.eyeR + er + 3.4 * k, y0 = a.eyeY - er - 3 * k, y1 = a.eyeY + er + 4 * k, rx = 6 * k;
      m = '<path fill-rule="evenodd" fill="#E23A3A" stroke="#A81818" stroke-width="' + n(.6 * k) + '" d="M' + n(x0 + rx) + ' ' + n(y0) + ' H' + n(x1 - rx) + ' Q' + n(x1) + ' ' + n(y0) + ' ' + n(x1) + ' ' + n(y0 + rx) + ' V' + n(y1 - rx) + ' Q' + n(x1) + ' ' + n(y1) + ' ' + n(x1 - rx) + ' ' + n(y1) + ' H' + n(x0 + rx) + ' Q' + n(x0) + ' ' + n(y1) + ' ' + n(x0) + ' ' + n(y1 - rx) + ' V' + n(y0 + rx) + ' Q' + n(x0) + ' ' + n(y0) + ' ' + n(x0 + rx) + ' ' + n(y0) + 'Z ' +
        'M' + n(a.eyeL - er * .95) + ' ' + a.eyeY + ' a' + n(er * .95) + ' ' + n(er * 1.02) + ' 0 1 0 ' + n(er * 1.9) + ' 0 a' + n(er * .95) + ' ' + n(er * 1.02) + ' 0 1 0 ' + n(-er * 1.9) + ' 0Z ' +
        'M' + n(a.eyeR - er * .95) + ' ' + a.eyeY + ' a' + n(er * .95) + ' ' + n(er * 1.02) + ' 0 1 0 ' + n(er * 1.9) + ' 0 a' + n(er * .95) + ' ' + n(er * 1.02) + ' 0 1 0 ' + n(-er * 1.9) + ' 0Z"/>';
      return { back: back, front: defs(a, id) + wear(a, id, inner) + m };
    }
  });

  /* Boia de pato + oculos de natacao */
  OUTFITS.push({
    id: 'boia', nome: 'Boia de pato', legenda: 'Pato dentro de pato. Não pergunte.',
    build: function (a, id) {
      var k = a.k, cx = a.cx, cy = (a.waistY + a.hipY) / 2 + 1 * k, rx = (a.limit[1] - a.limit[0]) / 2 + 3, ry = 7 * k, sw = 9 * k;
      function ring(sweep) {
        var d = 'M' + n(cx - rx) + ' ' + n(cy) + ' A' + n(rx) + ' ' + n(ry) + ' 0 0 ' + sweep + ' ' + n(cx + rx) + ' ' + n(cy);
        return '<path d="' + d + '" fill="none" stroke="#E5A800" stroke-width="' + n(sw + 1.6 * k) + '" stroke-linecap="round"/>' +
          '<path d="' + d + '" fill="none" stroke="#FFD93B" stroke-width="' + n(sw) + '" stroke-linecap="round"/>' +
          '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + n(sw) + '" stroke-dasharray="' + n(7 * k) + ' ' + n(10 * k) + '" opacity=".8"/>' +
          '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + n(1.8 * k) + '" opacity=".5" transform="translate(0 ' + n(-sw * .28) + ')"/>';
      }
      var back = ring(1);
      var front = ring(0);
      /* cabeca de pato na boia */
      var hx = cx + rx - 4 * k, hy = cy - 4 * k;
      front += '<circle cx="' + n(hx) + '" cy="' + n(hy) + '" r="' + n(6.6 * k) + '" fill="#FFD93B" stroke="#E5A800" stroke-width="' + n(.7 * k) + '"/>' +
        '<ellipse cx="' + n(hx + 5.4 * k) + '" cy="' + n(hy + 1.6 * k) + '" rx="' + n(4.4 * k) + '" ry="' + n(2.3 * k) + '" fill="#FF9600"/>' +
        '<circle cx="' + n(hx + 1.4 * k) + '" cy="' + n(hy - 1.4 * k) + '" r="' + n(1.1 * k) + '" fill="#222"/>';
      /* oculos de natacao na testa */
      var gy = a.eyeY - a.er - 6 * k, gl = '<path d="M' + n(a.headL + 1) + ' ' + n(gy + 2.5 * k) + ' Q' + a.cx + ' ' + n(gy - 3 * k) + ' ' + n(a.headR - 1) + ' ' + n(gy + 2.5 * k) + '" fill="none" stroke="#1CB0F6" stroke-width="' + n(2.6 * k) + '" stroke-linecap="round"/>';
      [a.eyeL, a.eyeR].forEach(function (ex) {
        gl += '<ellipse cx="' + ex + '" cy="' + n(gy) + '" rx="' + n(6.6 * k) + '" ry="' + n(5.4 * k) + '" fill="#A8EBFF" fill-opacity=".85" stroke="#1CB0F6" stroke-width="' + n(1.7 * k) + '"/><ellipse cx="' + n(ex - 2 * k) + '" cy="' + n(gy - 1.6 * k) + '" rx="' + n(2.2 * k) + '" ry="' + n(1.1 * k) + '" fill="#fff" opacity=".8"/>';
      });
      return { back: back, front: front + gl };
    }
  });

  /* ---------- montagem no DOM ---------- */
  var atual = 'natural';
  var montados = [];   // elementos .dress vivos

  function outfit(id) { for (var i = 0; i < OUTFITS.length; i++) if (OUTFITS[i].id === id) return OUTFITS[i]; return OUTFITS[0]; }

  function pinta(el) {
    var a = POSES[el.dataset.pose]; if (!a) return;
    var o = outfit(el.__roupa || atual), id = (++uidN), r = o.build(a, id);
    var vb = '0 0 100 ' + n(a.H);
    el.querySelector('.ov.back').setAttribute('viewBox', vb);
    el.querySelector('.ov.front').setAttribute('viewBox', vb);
    el.querySelector('.ov.back').innerHTML = r.back;
    el.querySelector('.ov.front').innerHTML = r.front;
  }

  /* cria o miolo (svg atras + imagem + svg na frente) e pinta a roupa atual */
  function monta(el, pose, roupa) {
    el.classList.add('dress');
    el.dataset.pose = pose;
    el.__roupa = roupa || null;
    var a = POSES[pose];
    el.style.setProperty('--ar', a.ar);
    el.innerHTML = '<svg class="ov back" viewBox="0 0 100 ' + n(a.H) + '" aria-hidden="true"></svg>' +
      '<img src="' + a.src + '" alt="" draggable="false">' +
      '<svg class="ov front" viewBox="0 0 100 ' + n(a.H) + '" aria-hidden="true"></svg>';
    if (montados.indexOf(el) < 0) montados.push(el);
    pinta(el);
  }
  function trocaPose(el, pose) { monta(el, pose, el.__roupa); }
  function aplica(id) {
    atual = id;
    montados = montados.filter(function (e) { return document.body.contains(e); });
    montados.forEach(function (e) { if (!e.__roupa) pinta(e); });
  }

  window.DuoDress = { POSES: POSES, OUTFITS: OUTFITS, monta: monta, trocaPose: trocaPose, aplica: aplica, outfit: outfit, atual: function () { return atual; } };
})();
