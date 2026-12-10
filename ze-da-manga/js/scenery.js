// Cenário: rua tropical com a barraca do Zé. Camadas SVG leves, parallax por etapa.
const B = '#4A2511';

function frond(a, len, fill, id) {
  return `<g transform="rotate(${a})"><path d="M0 0 C${len * 0.2} ${-len * 0.34} ${len * 0.62} ${-len * 0.42} ${len} ${-len * 0.1} C${len * 0.62} ${-len * 0.22} ${len * 0.3} ${-len * 0.12} 0 8Z" fill="${fill}" stroke="#1F5E2A" stroke-width="2.5" stroke-linejoin="round"/><path d="M6 0 C${len * 0.3} ${-len * 0.16} ${len * 0.6} ${-len * 0.2} ${len * 0.93} ${-len * 0.1}" fill="none" stroke="#1F5E2A" stroke-width="2" stroke-linecap="round" opacity=".6"/></g>`;
}
export function palm({ fronds = [-170, -145, -118, -92, -66, -40, -12, 14, 40], len = 150, lean = 0, outline = true } = {}) {
  const greens = ['#3FA34D', '#2E8B3E', '#4DB35A', '#359744'];
  const crown = `<g transform="translate(${160 + lean} 150)">${fronds.map((a, i) => frond(a, len * (0.85 + (i % 3) * 0.12), greens[i % 4])).join('')}<circle r="14" fill="#7A4F25" stroke="#4A2511" stroke-width="3"/><circle cx="-10" cy="12" r="9" fill="#8A5A2C" stroke="#4A2511" stroke-width="3"/><circle cx="10" cy="14" r="9" fill="#8A5A2C" stroke="#4A2511" stroke-width="3"/></g>`;
  const rings = Array.from({ length: 14 }, (_, i) => { const y = 500 - i * 24; const x = 150 + (lean * (500 - y)) / 350; return `<path d="M${x - 14} ${y} Q${x} ${y + 7} ${x + 14} ${y - 2}" fill="none" stroke="#6B3F1B" stroke-width="2.5" opacity=".55"/>`; }).join('');
  return `<svg viewBox="0 0 340 520" preserveAspectRatio="xMidYMax meet"><path d="M${142} 520 C${152} 420 ${150 + lean * 0.3} 300 ${150 + lean} 160 L${170 + lean} 162 C${168 + lean * 0.3} 300 ${172} 420 ${176} 520Z" fill="#B5814A" stroke="#4A2511" stroke-width="${outline ? 4 : 0}" stroke-linejoin="round"/>${rings}${crown}</svg>`;
}

export function bananaLeaf(flip = false) {
  return `<svg viewBox="0 0 360 300" style="${flip ? 'transform:scaleX(-1)' : ''}"><g stroke="#1F5E2A" stroke-width="3" stroke-linejoin="round">
  <path d="M20 290 C40 150 140 40 330 24 C300 120 200 230 60 292Z" fill="#43A84A"/>
  <path d="M20 290 C60 200 150 120 250 70" fill="none" stroke="#1F5E2A" stroke-width="4" stroke-linecap="round"/>
  <path d="M60 230 L110 180 M92 200 L150 160 M70 262 L130 226 M120 170 L190 136 M148 150 L210 112 M180 120 L246 84" stroke="#2E8B3E" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M10 260 C20 170 90 90 190 60 C150 120 90 200 30 280Z" fill="#59BB5B" opacity=".9"/></g></svg>`;
}

export function hibiscus(c1 = '#FF4D5E', c2 = '#C81E3A') {
  const pet = Array.from({ length: 5 }, (_, i) => `<ellipse cx="0" cy="-22" rx="17" ry="24" transform="rotate(${i * 72})" fill="${c1}" stroke="${B}" stroke-width="3.5"/>`).join('');
  return `<svg viewBox="-50 -50 100 100">${pet}<circle r="9" fill="${c2}"/><path d="M0 0 L16 -26" stroke="${B}" stroke-width="3.5" stroke-linecap="round"/><g fill="#FFD23F" stroke="${B}" stroke-width="2"><circle cx="16" cy="-26" r="3.6"/><circle cx="11" cy="-22" r="3"/><circle cx="19" cy="-20" r="3"/></g></svg>`;
}

export function cloud(w = 220, face = true) {
  return `<svg viewBox="0 0 220 110" width="${w}"><g fill="#fff" stroke="#FFFFFF" stroke-width="2"><circle cx="64" cy="64" r="34"/><circle cx="110" cy="48" r="42"/><circle cx="158" cy="64" r="32"/><rect x="40" y="62" width="140" height="36" rx="18"/></g>
  <path d="M60 92 Q110 104 170 92" fill="none" stroke="#DCEBF7" stroke-width="6" stroke-linecap="round" opacity=".8"/>
  ${face ? `<g fill="${B}"><circle cx="96" cy="70" r="3.4"/><circle cx="124" cy="70" r="3.4"/></g><path d="M100 78 Q110 88 120 78" fill="none" stroke="${B}" stroke-width="3" stroke-linecap="round"/><ellipse cx="88" cy="79" rx="6" ry="3.4" fill="#FFB4A8" opacity=".8"/><ellipse cx="132" cy="79" rx="6" ry="3.4" fill="#FFB4A8" opacity=".8"/>` : ''}</svg>`;
}

function houses() {
  const cols = ['#FFC9A3', '#BFE6D0', '#FFE08A', '#F5B5C8', '#B7D8F2', '#FFD0A0', '#CDE8A8'];
  let x = 0, out = '';
  const ws = [150, 120, 170, 130, 160, 110, 150, 140, 170, 120, 160, 130];
  ws.forEach((w, i) => {
    const h = 110 + ((i * 53) % 90), c = cols[i % cols.length], y = 260 - h;
    out += `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="12" fill="#fff" opacity=".35"/>`;
    for (let r = 0; r < Math.floor(h / 56); r++) for (let k = 0; k < Math.floor(w / 52); k++) out += `<rect x="${x + 16 + k * 48}" y="${y + 26 + r * 52}" width="26" height="32" rx="3" fill="#5C7C93" opacity=".55"/><rect x="${x + 14 + k * 48}" y="${y + 24 + r * 52}" width="30" height="5" fill="#fff" opacity=".7"/>`;
    out += `</g>`; x += w + 6;
  });
  return `<svg viewBox="0 0 1700 260" preserveAspectRatio="xMidYMax slice">${out}</svg>`;
}

export function toucan() {
  return `<svg viewBox="0 0 130 170"><g stroke="${B}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
  <path d="M30 150 L110 150" stroke="#7A4F25" stroke-width="9"/>
  <path d="M44 120 C20 130 14 158 18 164 C34 166 54 150 64 130Z" fill="#241A17"/>
  <path d="M42 56 C20 70 24 130 56 146 C86 144 100 110 90 70 C84 52 60 44 42 56Z" fill="#2A201C"/>
  <path d="M62 70 C48 82 52 124 66 136 C84 130 90 96 84 76Z" fill="#FFF4D0"/>
  <path d="M50 142 L50 154 M66 142 L66 154" stroke="#F29A2E" stroke-width="5"/>
  <circle cx="56" cy="46" r="24" fill="#2A201C"/>
  <path d="M68 38 C100 22 128 36 122 62 C104 66 84 62 70 54Z" fill="#FFB020"/>
  <path d="M70 46 C92 42 112 46 122 62 C102 64 84 60 72 54Z" fill="#F2701E"/>
  <path d="M112 44 C124 46 126 58 122 62 C116 62 112 56 112 44Z" fill="#E0301E"/>
  <circle cx="62" cy="40" r="8.5" fill="#6FD0F0"/><circle cx="62" cy="40" r="4.4" fill="#241A17" stroke="none"/><circle cx="63.5" cy="38.5" r="1.4" fill="#fff" stroke="none"/></g></svg>`;
}

export function buildScenery(el, fg) {
  const strings = Array.from({ length: 14 }, (_, i) => `<i style="left:${4 + i * 7.2}%;--d:${(i % 5) * 0.4}s"></i>`).join('');
  el.innerHTML = `
  <div class="sc sky"></div>
  <div class="sc sun" id="sc-sun"><i class="halo"></i><i class="core"></i></div>
  <div class="sc clouds" data-p="10">
    <div class="cl c1">${cloud(240)}</div><div class="cl c2">${cloud(170)}</div><div class="cl c3">${cloud(200)}</div>
  </div>
  <div class="sc far" data-p="18">${houses()}</div>
  <div class="sc palms-far" data-p="30">
    <div class="pf a">${palm({ len: 120, outline: false, lean: -30 })}</div>
    <div class="pf b">${palm({ len: 130, outline: false, lean: 26 })}</div>
    <div class="pf c">${palm({ len: 120, outline: false, lean: 18 })}</div>
  </div>
  <div class="sc street" data-p="0"></div>
  <div class="sc palms" data-p="52">
    <div class="pm l">${palm({ len: 170, lean: -24 })}</div>
    <div class="pm r">${palm({ len: 175, lean: 28, fronds: [-168, -140, -114, -90, -64, -38, -10, 14, 38] })}</div>
  </div>
<div class="sc fg-l" data-p="80">${bananaLeaf()}<div class="hib h1">${hibiscus()}</div><div class="hib h2">${hibiscus('#FF8A3C', '#C8461A')}</div></div>
  <div class="sc fg-r" data-p="80">${bananaLeaf(true)}<div class="hib h3">${hibiscus()}</div></div>
  <div class="sc awning" data-p="0">
    <svg viewBox="0 0 1600 90" preserveAspectRatio="none"><defs><pattern id="aw" width="200" height="90" patternUnits="userSpaceOnUse"><rect width="100" height="90" fill="#F2702A"/><rect x="100" width="100" height="90" fill="#FFF1CC"/></pattern></defs>
      <path d="M0 0H1600V58 ${Array.from({ length: 16 }, (_, i) => `Q${1600 - i * 100 - 50} 100 ${1600 - (i + 1) * 100} 58`).join(' ')}Z" fill="url(#aw)" stroke="${B}" stroke-width="5"/></svg>
    <div class="lights">${strings}</div>
  </div>
  <div class="sc bird" data-p="40"><div class="tc">${toucan()}</div></div>
  <div class="sc vignette"></div>`;

}

// paleta por etapa: [topo do céu, base do céu, sol x%, sol y%, cor do sol, tom do fundo]
export const SKY = {
  intro:   ['#78C8F2', '#FFE9AE', 46, 17, '#FFD34A', 0],
  manga:   ['#6CC2F2', '#FFF0BC', 24, 20, '#FFD84F', 1],
  peel:    ['#58B8F0', '#FFF3C8', 40, 12, '#FFE15A', 2],
  cut:     ['#4AAEEF', '#FFF6D4', 56, 9, '#FFE86A', 3],
  pot:     ['#6AB2EA', '#FFE9A6', 70, 16, '#FFD84A', 4],
  build:   ['#F2A458', '#FFDC8A', 80, 26, '#FFB23A', 5],
  summary: ['#EE7A4C', '#FFC15C', 88, 34, '#FF8F2A', 6]
};
