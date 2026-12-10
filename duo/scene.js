/* Cenários ilustrados: bandeiras 3D, estrelas, moedas, chamas, gemas, nuvens, neve.
   Cada item flutua sozinho; no desktop o fundo ainda faz parallax com o mouse. */
(function () {
  'use strict';

  var uid = 0;

  /* ---------- bandeiras em "azulejo" 3D (borda verde clara embaixo, como no app) ---------- */
  var FLAGS = {
    br: '<rect width="72" height="56" fill="#00A44B"/><path d="M36 9 66 26 36 43 6 26Z" fill="#FFD400"/><circle cx="36" cy="26" r="9.5" fill="#1B4FA0"/><path d="M27 24.5q9-3 18 2" stroke="#fff" stroke-width="2" fill="none"/>',
    jp: '<rect width="72" height="56" fill="#F4F4F4"/><circle cx="36" cy="26" r="11.5" fill="#FF4655"/>',
    de: '<rect width="72" height="19" fill="#3B3B3B"/><rect y="17" width="72" height="16" fill="#FF4B4B"/><rect y="31" width="72" height="22" fill="#FFC800"/>',
    fr: '<rect width="24" height="56" fill="#3D6FE0"/><rect x="24" width="24" height="56" fill="#F0F0F0"/><rect x="48" width="24" height="56" fill="#FF4B4B"/>',
    it: '<rect width="24" height="56" fill="#3DB82A"/><rect x="24" width="24" height="56" fill="#F0F0F0"/><rect x="48" width="24" height="56" fill="#FF4B4B"/>',
    es: '<rect width="72" height="56" fill="#FF5A5F"/><rect y="14" width="72" height="26" fill="#FFC800"/><rect x="16" y="20" width="10" height="14" rx="3" fill="#FF5A5F"/>',
    cn: '<rect width="72" height="56" fill="#FF5A66"/><path d="M16 8l3.2 9.6h10l-8.1 5.9 3.1 9.5-8.2-5.9-8.2 5.9 3.1-9.5-8.1-5.9h10z" transform="translate(4 -2) scale(.9)" fill="#FFD400"/><circle cx="40" cy="12" r="2.2" fill="#FFD400"/><circle cx="46" cy="19" r="2.2" fill="#FFD400"/><circle cx="46" cy="27" r="2.2" fill="#FFD400"/><circle cx="40" cy="34" r="2.2" fill="#FFD400"/>',
    kr: '<rect width="72" height="56" fill="#F4F4F4"/><path d="M26 26a10 10 0 0 1 20 0z" fill="#FF4655"/><path d="M26 26a10 10 0 0 0 20 0z" fill="#1B4FA0"/><path d="M8 9l8-4M10 14l8-4M54 47l8-4M56 52l8-4" stroke="#3B3B3B" stroke-width="2.6" stroke-linecap="round"/>',
    tr: '<rect width="72" height="56" fill="#E30A17"/><circle cx="30" cy="28" r="12" fill="#fff"/><circle cx="34" cy="28" r="9.6" fill="#E30A17"/><path d="M47 28l5.2-1.8-3.2 4.4v-5.2l3.2 4.4z" fill="#fff"/><circle cx="48" cy="28" r="3" fill="#fff"/>'
  };
  function flagSvg(code) {
    var id = 'fc' + (++uid);
    return '<svg viewBox="0 0 76 62" aria-hidden="true"><defs><clipPath id="' + id + '"><rect x="4" y="3" width="68" height="50" rx="9"/></clipPath></defs>' +
      '<rect x="2" y="9" width="72" height="50" rx="11" fill="#9BE86A"/>' +
      '<rect x="2" y="2" width="72" height="52" rx="11" fill="#fff"/>' +
      '<g clip-path="url(#' + id + ')" transform="translate(4 3) scale(.945 .9)">' + FLAGS[code] + '</g>' +
      '<rect x="2" y="2" width="72" height="52" rx="11" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="1.6"/></svg>';
  }

  /* ---------- pecas soltas ---------- */
  var SVG = {
    star: function (c) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C13 7 17 11 24 12 17 13 13 17 12 24 11 17 7 13 0 12 7 11 11 7 12 0Z" fill="' + (c || '#FFE066') + '"/></svg>'; },
    coin: function () { return '<svg viewBox="0 0 20 34" aria-hidden="true"><rect width="20" height="34" rx="10" fill="#FF9600"/><rect x="3" y="3" width="14" height="28" rx="7" fill="#FFC800"/><rect x="7.5" y="9" width="4" height="16" rx="2" fill="#FF9600"/></svg>'; },
    flame: function () { return '<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 0C14 7 22 10 22 19a10 10 0 0 1-20 0c0-6 4-8 5-13 3 2 4 3 5-6z" fill="#FF9600"/><path d="M12 14c1 3 5 4 5 8a5 5 0 0 1-10 0c0-3 4-4 5-8z" fill="#FFC800"/></svg>'; },
    gem: function () { return '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 0 22 8l-4 18-6 2-6-2L2 8Z" fill="#49C0F8"/><path d="M12 0 22 8l-10 4L2 8Z" fill="#9BE4FF"/><path d="M12 12v16l-6-2L2 8Z" fill="#1CB0F6" opacity=".55"/></svg>'; },
    cloud: function (c) { return '<svg viewBox="0 0 120 52" aria-hidden="true"><path d="M20 52a18 18 0 0 1 4-36 25 25 0 0 1 47-6 23 23 0 0 1 36 15 14 14 0 0 1-5 27z" fill="' + (c || '#fff') + '"/></svg>'; },
    burst: function () { return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0 57 38 100 26 66 50 96 84 58 66 50 100 42 66 4 84 34 50 0 26 43 38Z" fill="#fff"/></svg>'; },
    dot: function (c) { return '<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill="' + (c || '#fff') + '"/></svg>'; },
    flag: function (c) { return flagSvg(c); }
  };

  /* [tipo, arg, x%, y%, largura px, rotacao, atraso s, duracao s, profundidade parallax] */
  var P = {
    sky: [
      ['flag', 'jp', 5, 10, 58, -14, 0, 5.5, 14], ['flag', 'br', 80, 4, 58, 12, 1.2, 6, -10], ['flag', 'fr', 70, 60, 44, -8, 2, 5, 18],
      ['star', '#FFE066', 46, 8, 18, 0, .3, 3.5, 6], ['star', '#fff', 34, 66, 13, 0, 1.1, 4, 8],
      ['coin', null, 93, 52, 13, 12, .5, 4.5, 10], ['flame', null, 3, 62, 22, -8, .9, 5, 8],
      ['cloud', null, -6, 80, 110, 0, 0, 9, 4], ['cloud', null, 62, 86, 90, 0, 2, 11, 6]
    ],
    prova: [
      ['flag', 'jp', 4, 8, 54, -14, 0, 5.5, 14], ['flag', 'br', 82, 6, 54, 12, 1.2, 6, -10], ['flag', 'de', 2, 52, 46, 10, 2, 5.4, 16], ['flag', 'fr', 84, 50, 46, -10, .6, 6.2, 12],
      ['flag', 'es', 12, 78, 40, 8, 1.6, 5.8, 10],
      ['star', '#FFE066', 22, 14, 16, 0, .3, 3.5, 6], ['star', '#fff', 70, 30, 12, 0, 1.1, 4, 8], ['star', '#fff', 30, 56, 10, 0, 1.9, 3.2, 8],
      ['coin', null, 92, 28, 12, 12, .5, 4.5, 10], ['flame', null, 74, 74, 20, -8, .9, 5, 8], ['gem', null, 8, 34, 18, -10, 1.4, 5, 10],
      ['cloud', null, -8, 86, 120, 0, 0, 9, 4], ['cloud', null, 58, 90, 100, 0, 2, 11, 6]
    ],
    natal: [
      ['flag', 'tr', 82, 8, 52, 12, .4, 5.5, 12], ['star', '#FFE066', 44, 10, 18, 0, .3, 3.5, 6], ['star', '#fff', 8, 22, 12, 0, 1.2, 4, 6],
      ['gem', null, 90, 56, 16, 8, 1.1, 5, 8], ['coin', null, 4, 64, 12, -10, .8, 4.6, 8]
    ],
    noite: [
      ['star', '#fff', 8, 14, 16, 0, .2, 3.4, 8], ['star', '#fff', 40, 8, 12, 0, 1.0, 4, 8], ['star', '#FFE066', 70, 16, 20, 0, .6, 3.6, 8], ['star', '#fff', 90, 40, 12, 0, 1.6, 3.2, 6],
      ['star', '#9BE4FF', 52, 40, 9, 0, .4, 3, 4], ['dot', '#9BE4FF', 20, 40, 6, 0, 0, 3, 3], ['dot', '#fff', 84, 12, 5, 0, 1, 3, 3],
      ['cloud', null, -6, 74, 120, 0, 0, 10, 3], ['cloud', null, 44, 82, 130, 0, 1.5, 12, 4], ['cloud', null, 80, 76, 90, 0, .6, 9, 3]
    ],
    win: [
      ['burst', null, 6, 8, 130, -12, 0, 7, 8], ['burst', null, 70, 14, 150, 10, 1, 8, 8],
      ['flag', 'jp', 3, 36, 52, -14, 0, 5.5, 14], ['flag', 'br', 86, 32, 52, 12, 1.2, 6, -10], ['flag', 'de', 88, 56, 44, -8, 2, 5, 18], ['flag', 'fr', 2, 58, 44, 10, .6, 5.6, 12],
      ['star', '#FFE066', 22, 6, 18, 0, .3, 3.5, 6], ['star', '#fff', 88, 6, 14, 0, 1.1, 4, 8], ['star', '#FFE066', 50, 3, 14, 0, 1.8, 3.2, 8],
      ['coin', null, 93, 44, 14, 12, .5, 4.5, 10], ['coin', null, 6, 50, 12, -10, 1.3, 4.2, 10], ['flame', null, 3, 22, 22, -8, .9, 5, 8], ['gem', null, 94, 22, 20, 8, .2, 5, 8]
    ],
    fim: [
      ['burst', null, 4, 12, 90, -12, 0, 7, 8], ['burst', null, 80, 22, 100, 10, 1, 8, 8],
      ['flag', 'jp', 4, 6, 50, -14, 0, 5.5, 14], ['flag', 'br', 82, 4, 50, 12, 1.2, 6, -10], ['flag', 'de', 2, 56, 44, 8, 2, 5, 18], ['flag', 'fr', 84, 56, 44, -10, .6, 5.6, 12], ['flag', 'es', 66, 78, 38, 8, 1.4, 5.2, 10],
      ['star', '#FFE066', 24, 10, 16, 0, .3, 3.5, 6], ['star', '#fff', 70, 14, 12, 0, 1.1, 4, 8],
      ['coin', null, 93, 40, 12, 12, .5, 4.5, 10], ['flame', null, 14, 72, 20, -8, .9, 5, 8], ['gem', null, 30, 84, 16, 10, 1.4, 5, 8],
      ['cloud', null, -6, 88, 110, 0, 0, 9, 3]
    ],
    bg: [
      ['flag', 'jp', 6, 14, 112, -14, 0, 6, 26], ['flag', 'de', 3, 50, 124, 8, 1, 6.6, 30], ['flag', 'it', 13, 76, 104, -10, 2, 6.2, 22], ['flag', 'cn', 20, 32, 88, 12, .6, 5.8, 16],
      ['flag', 'kr', 86, 12, 112, 12, .3, 6, -26], ['flag', 'fr', 90, 46, 124, -8, 1.4, 6.8, -30], ['flag', 'es', 82, 76, 108, 10, 2.2, 6.4, -22], ['flag', 'br', 76, 32, 90, -12, .9, 5.9, -16],
      ['star', '#fff', 24, 12, 34, 0, .3, 3.6, 14], ['star', '#FFE066', 70, 10, 30, 0, 1.2, 4, -14], ['star', '#fff', 34, 88, 26, 0, 1.8, 3.4, 12], ['star', '#fff', 64, 90, 30, 0, .6, 3.8, -12],
      ['coin', null, 28, 62, 22, 12, .5, 4.8, 18], ['coin', null, 72, 58, 20, -10, 1.7, 4.4, -18], ['flame', null, 10, 90, 40, -8, .9, 5.2, 20], ['gem', null, 90, 88, 38, 10, .2, 5.4, -20],
      ['burst', null, 24, 40, 70, 0, 0, 9, 10], ['burst', null, 68, 78, 80, 20, 1, 9, -10],
      ['cloud', null, -4, 90, 360, 0, 0, 16, 6], ['cloud', null, 40, 94, 440, 0, 2, 20, -6], ['cloud', null, 78, 91, 340, 0, 1, 15, 8]
    ]
  };

  function item(it) {
    var t = it[0], arg = it[1], svg = SVG[t](arg);
    return '<i class="fx fx-' + t + '" style="left:' + it[2] + '%;top:' + it[3] + '%;width:' + it[4] + 'px;--r:' + it[5] + 'deg;--d:' + it[6] + 's;--dur:' + it[7] + 's;--z:' + it[8] + '">' + svg + '</i>';
  }
  function neve(n) {
    var s = '';
    for (var i = 0; i < n; i++) {
      var sz = 3 + Math.random() * 5;
      s += '<i class="fx snow" style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + sz.toFixed(1) + 'px;--d:-' + (Math.random() * 8).toFixed(1) + 's;--dur:' + (5 + Math.random() * 5).toFixed(1) + 's">' + SVG.dot('#fff') + '</i>';
    }
    return s;
  }

  function fill(el, nome) {
    var lista = P[nome]; if (!lista) return;
    el.innerHTML = lista.map(item).join('') + (nome === 'natal' ? neve(18) : '');
  }
  function mountAll() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-scene]'), function (el) { fill(el, el.dataset.scene); });
  }

  /* parallax suave do fundo com o mouse (so em telas com ponteiro fino) */
  function parallax() {
    if (!window.matchMedia || !matchMedia('(pointer:fine)').matches) return;
    var root = document.documentElement, raf = 0, nx = 0, ny = 0;
    window.addEventListener('pointermove', function (e) {
      nx = (e.clientX / innerWidth - .5) * 2; ny = (e.clientY / innerHeight - .5) * 2;
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; root.style.setProperty('--mx', nx.toFixed(3)); root.style.setProperty('--my', ny.toFixed(3)); });
    }, { passive: true });
  }

  /* estrelinhas que explodem de um ponto (ao escolher um cartao) */
  function brilho(x, y) {
    var cores = ['#FFE066', '#fff', '#49C0F8', '#58CC02', '#FF9600'];
    for (var i = 0; i < 9; i++) {
      var s = document.createElement('i'); s.className = 'spark';
      var tam = 9 + Math.random() * 12; s.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + tam + 'px;height:' + tam + 'px';
      s.innerHTML = SVG.star(cores[i % cores.length]);
      document.body.appendChild(s);
      var ang = Math.random() * Math.PI * 2, d = 40 + Math.random() * 60;
      var an = s.animate([
        { transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + Math.cos(ang) * d + 'px),calc(-50% + ' + Math.sin(ang) * d + 'px)) scale(1) rotate(' + (Math.random() * 200 - 100) + 'deg)', opacity: 0 }
      ], { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.2,.8,.2,1)' });
      an.onfinish = (function (el) { return function () { el.remove(); }; })(s);
    }
  }

  window.Scene = { fill: fill, mountAll: mountAll, parallax: parallax, brilho: brilho, flag: flagSvg };
})();
