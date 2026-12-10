/* Arte da abertura e da capa (SVG/CSS próprios): céu pôr do sol pêssego→rosa→roxo→azul-lilás, skyline art déco pastel,
   palmeiras plum em silhueta, aves, e o Duo com uma companheira sentados no capô de um conversível clássico. */
(function (G) {
  'use strict';
  function rngc(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function skyline(seed, minH, maxH, pal, winCol, lit, haze) {
    const R = rngc(seed); let x = -20, h = '';
    while (x < 1460) {
      const w = 46 + R() * 70, hh = minH + R() * (maxH - minH), y = 300 - hh, col = pal[Math.floor(R() * pal.length)];
      const kind = R();
      h += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hh.toFixed(1) + '" fill="' + col + '"/>';
      // art déco: coroamento em degraus + espiga
      if (kind < .6) { const w2 = w * .66, w3 = w * .36; h += '<rect x="' + (x + (w - w2) / 2).toFixed(1) + '" y="' + (y - 16).toFixed(1) + '" width="' + w2.toFixed(1) + '" height="16" fill="' + col + '"/><rect x="' + (x + (w - w3) / 2).toFixed(1) + '" y="' + (y - 30).toFixed(1) + '" width="' + w3.toFixed(1) + '" height="14" fill="' + col + '"/>'; if (kind < .3) h += '<rect x="' + (x + w / 2 - 1.2).toFixed(1) + '" y="' + (y - 52).toFixed(1) + '" width="2.4" height="22" fill="' + col + '"/>'; }
      // aletas verticais e janelas
      h += '<rect x="' + (x + 4).toFixed(1) + '" y="' + y.toFixed(1) + '" width="2" height="' + hh.toFixed(1) + '" fill="rgba(255,255,255,.35)"/>';
      for (let wy = y + 10; wy < 292; wy += 13) for (let wx = x + 9; wx < x + w - 8; wx += 11) if (R() < lit) h += '<rect x="' + wx.toFixed(1) + '" y="' + wy.toFixed(1) + '" width="5" height="7" fill="' + winCol + '" opacity="' + (haze ? '.55' : '.8') + '"/>';
      x += w + R() * 5;
    }
    return h;
  }

  const CAR = '<svg class="a-carsvg" viewBox="0 0 900 300" aria-hidden="true">' +
    '<ellipse cx="450" cy="290" rx="440" ry="12" fill="rgba(20,4,40,.5)"/>' +
    '<path d="M30 236 L30 190 Q30 160 70 156 L300 150 Q420 146 470 128 L520 100 Q540 92 585 92 L640 98 Q690 106 720 138 L820 150 Q876 158 876 196 L876 236 Z" fill="url(#silverG)"/>' +
    '<path d="M520 104 L545 98 L640 102 Q684 112 706 138 L520 138 Z" fill="url(#glassG)"/>' +
    '<path d="M720 138 L820 150 Q860 154 872 176" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>' +
    '<path d="M60 152 L300 148 Q420 144 470 126" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/>' +
    '<path d="M40 190 L866 196" stroke="#8f84b5" stroke-width="3" opacity=".7"/><path d="M410 152 L410 232" stroke="rgba(60,40,110,.35)" stroke-width="3"/>' +
    '<circle cx="215" cy="236" r="66" fill="#1b1030"/><circle cx="690" cy="236" r="66" fill="#1b1030"/>' +
    '<g><circle cx="215" cy="238" r="54" fill="#120a24"/><circle cx="215" cy="238" r="46" fill="none" stroke="#fff" stroke-width="8"/><circle cx="215" cy="238" r="34" fill="url(#chromeG)"/><circle cx="215" cy="238" r="11" fill="#8f84b5"/></g>' +
    '<g><circle cx="690" cy="238" r="54" fill="#120a24"/><circle cx="690" cy="238" r="46" fill="none" stroke="#fff" stroke-width="8"/><circle cx="690" cy="238" r="34" fill="url(#chromeG)"/><circle cx="690" cy="238" r="11" fill="#8f84b5"/></g>' +
    '<circle cx="848" cy="190" r="62" fill="rgba(255,240,190,.28)"/><circle cx="848" cy="190" r="27" fill="url(#chromeG)"/><circle cx="848" cy="190" r="16" fill="#fff1c4"/>' +
    '<rect x="846" y="216" width="46" height="15" rx="7" fill="url(#chromeG)"/><rect x="10" y="216" width="46" height="15" rx="7" fill="url(#chromeG)"/><rect x="28" y="168" width="10" height="20" rx="4" fill="#ff3d5a"/></svg>';

  const OWL_PROPS = '<svg class="a-props" viewBox="0 0 601 766" aria-hidden="true">' +
    '<path d="M 150 392 C 170 520 430 520 450 392" fill="none" stroke="#a66c00" stroke-width="15" stroke-linecap="round" stroke-dasharray="19 7"/>' +
    '<path d="M 150 389 C 170 516 430 516 450 389" fill="none" stroke="url(#gold)" stroke-width="12" stroke-linecap="round" stroke-dasharray="19 7"/>' +
    '<g transform="translate(300 492)"><circle r="42" fill="#a66c00"/><circle r="38" fill="url(#gold)"/><circle r="29" fill="#58CC02"/><path d="M-12 -16h14c13 0 20 8 20 16s-7 16-20 16h-14z M-4 -8v16h6c8 0 12-4 12-8s-4-8-12-8z" fill="#fff" fill-rule="evenodd"/></g>' +
    '<path d="M 70 168 L 232 168 Q 238 168 237 176 L 226 238 Q 218 270 186 272 L 118 272 Q 90 268 82 238 Z" fill="url(#lensG)" stroke="#ff3d9a" stroke-width="7" stroke-linejoin="round"/>' +
    '<path d="M 369 168 L 531 168 Q 537 168 536 176 L 525 238 Q 517 270 485 272 L 417 272 Q 389 268 381 238 Z" fill="url(#lensG)" stroke="#ff3d9a" stroke-width="7" stroke-linejoin="round"/>' +
    '<path d="M 80 176 L 228 176 L 218 232 Q 212 262 186 264 L 120 264 Q 96 260 90 234 Z" fill="url(#lensR)" opacity=".75"/><path d="M 379 176 L 527 176 L 517 232 Q 511 262 485 264 L 419 264 Q 395 260 389 234 Z" fill="url(#lensR)" opacity=".75"/>' +
    '<path d="M 237 182 Q 300 160 369 182" fill="none" stroke="#ff3d9a" stroke-width="9" stroke-linecap="round"/><path d="M 96 186 L 150 186 L 126 240 L 104 240 Z" fill="#fff" opacity=".28"/><path d="M 395 186 L 449 186 L 425 240 L 403 240 Z" fill="#fff" opacity=".28"/></svg>';

  G.buildArt = function () {
    const far = skyline(11, 70, 210, ['#e7b9dc', '#d7bdf0', '#f6d9cf', '#c9b4ea', '#f2c3d0'], '#b88ad0', .1, true);
    const near = skyline(29, 50, 150, ['#f4a9cf', '#c9a2ee', '#fde6c8', '#f7b9b0', '#b8a2e6', '#ffd9e8'], '#8d5ab5', .22, false);
    const birds = '<svg class="a-birds" data-px="12" viewBox="0 0 400 140" aria-hidden="true" fill="none" stroke="#4a2275" stroke-width="3.2" stroke-linecap="round"><path d="M40 40q14-14 28 0q14-14 28 0"/><path d="M130 70q10-10 20 0q10-10 20 0"/><path d="M230 30q12-12 24 0q12-12 24 0"/><path d="M300 90q8-8 16 0q8-8 16 0"/><path d="M350 50q7-7 14 0q7-7 14 0"/></svg>';
    const palmB = (cls, px) => '<svg class="a-palm a-palm-b ' + cls + '" data-px="' + px + '" viewBox="0 0 400 1000" aria-hidden="true"><use href="#palm"/></svg>';
    return '<div class="a-sky"></div><div class="a-clouds" data-px="3"></div><div class="a-sun" data-px="5"></div>' + birds +
      '<svg class="a-city a-far" data-px="9" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden="true">' + far + '</svg>' +
      '<div class="a-haze"></div>' +
      palmB('pb1', 8) + palmB('pb2', 10) + palmB('pb3', 12) + palmB('pb4', 9) +
      '<svg class="a-city a-near" data-px="16" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden="true">' + near + '</svg>' +
      '<div class="a-ground"></div>' +
      '<svg class="a-palm a-palm-l" data-px="-26" viewBox="0 0 400 1000" aria-hidden="true"><use href="#palm"/></svg>' +
      '<svg class="a-palm a-palm-r" data-px="-30" viewBox="0 0 400 1000" aria-hidden="true"><use href="#palm" transform="translate(400 0) scale(-1 1)"/></svg>' +
      '<div class="a-car" data-px="24">' + CAR +
      '<div class="a-owl a-owl-2"><img src="assets/duo-joinha.png" alt="Companheira do Duo fazendo joinha" width="712" height="749"></div>' +
      '<div class="a-owl a-owl-1"><img src="assets/duo-base.png" alt="Duo, a coruja, sentado no capô do conversível, de óculos escuros e colar dourado" width="601" height="766">' + OWL_PROPS + '</div></div>' +
      '<div class="a-vig"></div>';
  };
})(window.G);
