// Marca Zé da Manga: selo e mascote redesenhados em SVG (fiéis ao logo original).
import { ZEDA, MANGA } from './textpaths.js';

export const C = {
  brown: '#4A2511', brown2: '#6B3A1B', yellow: '#FFD23F', yellow2: '#FFE98A', orange: '#F29A2E', orange2: '#E8782A',
  red: '#E0301E', green: '#4E9A2E', green2: '#3B7A22', lime: '#B8D93A', cream: '#FFF4D6'
};

let uid = 0;

/* Mascote: manga sorridente de chapéu de palha e bigode. mood: happy | lick | cry | wow | wink */
export function mascot(mood = 'happy', { id = 'm' + (++uid) } = {}) {
  const B = C.brown;
  const eyes = {
    happy: `<ellipse cx="80" cy="106" rx="5.2" ry="7" fill="${B}"/><ellipse cx="120" cy="106" rx="5.2" ry="7" fill="${B}"/><circle cx="82" cy="103" r="1.9" fill="#fff"/><circle cx="122" cy="103" r="1.9" fill="#fff"/>`,
    lick: `<path d="M73 108 Q80 99 87 108" fill="none" stroke="${B}" stroke-width="4.6" stroke-linecap="round"/><path d="M113 108 Q120 99 127 108" fill="none" stroke="${B}" stroke-width="4.6" stroke-linecap="round"/>`,
    cry: `<path d="M73 99 L87 106 L73 113" fill="none" stroke="${B}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M127 99 L113 106 L127 113" fill="none" stroke="${B}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    wow: `<ellipse cx="80" cy="105" rx="7.5" ry="9" fill="#fff" stroke="${B}" stroke-width="3.4"/><ellipse cx="120" cy="105" rx="7.5" ry="9" fill="#fff" stroke="${B}" stroke-width="3.4"/><circle cx="81" cy="106" r="3.6" fill="${B}"/><circle cx="121" cy="106" r="3.6" fill="${B}"/>`,
    wink: `<path d="M73 108 Q80 99 87 108" fill="none" stroke="${B}" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="120" cy="106" rx="5.2" ry="7" fill="${B}"/><circle cx="122" cy="103" r="1.9" fill="#fff"/>`
  }[mood] || '';
  const mouth = {
    happy: `<path d="M72 128 Q100 160 128 128 Q100 134 72 128Z" fill="#B3261E" stroke="${B}" stroke-width="4" stroke-linejoin="round"/><path d="M84 142 Q100 154 116 142 Q100 134 84 142Z" fill="#FF7A8A"/>`,
    lick: `<path d="M74 128 Q100 152 126 128 Q100 134 74 128Z" fill="#B3261E" stroke="${B}" stroke-width="4" stroke-linejoin="round"/><path d="M108 140 Q132 142 136 130 Q142 120 128 124 Q122 134 108 134Z" fill="#FF7A8A" stroke="${B}" stroke-width="3" stroke-linejoin="round"/><path d="M124 130 Q128 134 132 131" fill="none" stroke="#D9485A" stroke-width="2" stroke-linecap="round"/>`,
    cry: `<path d="M76 146 Q84 128 92 140 Q100 126 108 140 Q116 128 124 146 Q100 138 76 146Z" fill="#B3261E" stroke="${B}" stroke-width="4" stroke-linejoin="round"/>`,
    wow: `<ellipse cx="100" cy="141" rx="10.5" ry="12.5" fill="#B3261E" stroke="${B}" stroke-width="4"/><ellipse cx="100" cy="147" rx="6" ry="4.5" fill="#FF7A8A"/>`,
    wink: `<path d="M72 128 Q100 158 128 128 Q100 134 72 128Z" fill="#B3261E" stroke="${B}" stroke-width="4" stroke-linejoin="round"/><path d="M84 141 Q100 153 116 141 Q100 133 84 141Z" fill="#FF7A8A"/>`
  }[mood] || '';
  const extra = mood === 'cry'
    ? `<path d="M73 116 Q69 130 74 138 Q79 130 73 116Z" fill="#7CC6F2" stroke="${B}" stroke-width="2.2"/><path d="M127 116 Q131 130 126 138 Q121 130 127 116Z" fill="#7CC6F2" stroke="${B}" stroke-width="2.2"/>
       <path d="M150 74 q6 -10 0 -18 q10 6 6 18 z" fill="#FF5A2A" stroke="${B}" stroke-width="2.4" stroke-linejoin="round"/><path d="M52 78 q-7 -9 -1 -17 q9 7 5 17 z" fill="#FF8A2A" stroke="${B}" stroke-width="2.4" stroke-linejoin="round"/>`
    : '';
  const blush = mood === 'cry'
    ? `<ellipse cx="64" cy="124" rx="11" ry="7" fill="#E0301E" opacity=".55"/><ellipse cx="136" cy="124" rx="11" ry="7" fill="#E0301E" opacity=".55"/>`
    : `<ellipse cx="64" cy="124" rx="10" ry="6" fill="#F2603A" opacity=".5"/><ellipse cx="136" cy="124" rx="10" ry="6" fill="#F2603A" opacity=".5"/>`;
  return `<g class="mascot mood-${mood}">
  <defs>
    <radialGradient id="${id}b" cx="40%" cy="38%" r="75%"><stop offset="0" stop-color="#FFE45C"/><stop offset=".55" stop-color="#FFC531"/><stop offset="1" stop-color="#F58F22"/></radialGradient>
    <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2D08E"/><stop offset="1" stop-color="#DDA95B"/></linearGradient>
  </defs>
  <path d="M100 58 C140 52 168 84 164 124 C160 166 130 198 97 198 C64 198 38 176 41 140 C43 100 60 63 100 58Z" fill="url(#${id}b)" stroke="${B}" stroke-width="5.5" stroke-linejoin="round"/>
  <path d="M52 150 C48 128 52 104 62 88" fill="none" stroke="#E8571F" stroke-width="9" stroke-linecap="round" opacity=".35"/>
  <path d="M146 96 C154 112 154 134 148 152" fill="none" stroke="#FFF6B8" stroke-width="6" stroke-linecap="round" opacity=".7"/>
  ${blush}
  ${eyes}
  <path d="M100 126 C92 112 70 113 62 126 C76 124 88 128 100 131 C112 128 124 124 138 126 C130 113 108 112 100 126Z" fill="${B}"/>
  ${mouth}
  ${extra}
  <g transform="rotate(-7 100 70)">
    <path d="M64 68 C60 30 140 28 137 66 C120 74 82 74 64 68Z" fill="#F0CE8A" stroke="${B}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M70 52 Q100 42 130 52 M68 60 Q100 50 132 60" fill="none" stroke="#C9964A" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>
    <path d="M64 63 Q100 78 137 62 L137 71 Q100 86 64 72Z" fill="#7A3E1D" stroke="${B}" stroke-width="3.6" stroke-linejoin="round"/>
    <ellipse cx="100" cy="74" rx="88" ry="17" fill="none" stroke="${B}" stroke-width="5.5"/>
    <path d="M14 70 C20 90 60 94 100 92 C140 94 180 90 186 70 C170 80 140 74 100 74 C60 74 30 80 14 70Z" fill="url(#${id}h)" stroke="${B}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M30 74 C40 80 60 82 78 82 M122 82 C142 82 160 80 172 74" fill="none" stroke="#C9964A" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
  </g>
</g>`;
}

export function mascotSVG(mood = 'happy', cls = '') {
  return `<svg class="${cls}" viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${mascot(mood)}</svg>`;
}

/* Selo redondo: círculo laranja, contorno marrom, "ZÉ DA" em cima, "MANGA" amarelo grande, mascote com pimenta, folha e limão */
export function sealInner(id = 's') {
  const B = C.brown;
  const k1 = 0.0635, k2 = 0.082; // escala dos textos (units 1000 upm)
  const w1 = ZEDA.w * k1, w2 = MANGA.w * k2;
  return `<defs>
    <radialGradient id="${id}bg" cx="42%" cy="30%" r="80%"><stop offset="0" stop-color="#F8B445"/><stop offset=".6" stop-color="#F29A2E"/><stop offset="1" stop-color="#E5802A"/></radialGradient>
  </defs>
  <circle cx="200" cy="200" r="190" fill="url(#${id}bg)" stroke="${B}" stroke-width="13"/>
  <circle cx="200" cy="200" r="174" fill="none" stroke="#FFB955" stroke-width="2.5" opacity=".45"/>
  <path transform="translate(${(400 - w1) / 2 + 2} 101) scale(${k1})" d="${ZEDA.d}" fill="${B}"/>
  <path transform="translate(${(400 - w2) / 2} 178) scale(${k2})" d="${MANGA.d}" fill="${C.yellow}" stroke="${B}" stroke-width="${9 / k2}" stroke-linejoin="round" paint-order="stroke fill"/>
  <g transform="translate(94 210) rotate(10) scale(.82)">
    <path d="M14 0 C40 -8 64 6 80 22 C60 34 28 30 8 16 Z" fill="#4E9A2E" stroke="${B}" stroke-width="8" stroke-linejoin="round"/>
    <path d="M14 8 C34 8 54 14 72 22" fill="none" stroke="#8CCB5A" stroke-width="5" stroke-linecap="round"/>
  </g>
  <g transform="translate(56 214) rotate(4) scale(1.1)">
    <path d="M18 8 C8 14 4 30 6 46 C8 62 18 72 26 64 C34 52 34 32 28 12Z" fill="#E0301E" stroke="${B}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M18 8 C14 -2 20 -8 26 -4 L28 12Z" fill="#3B7A22" stroke="${B}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M13 30 C12 40 14 50 17 56" fill="none" stroke="#FF8D6A" stroke-width="4" stroke-linecap="round"/>
  </g>
  <g transform="translate(342 234) rotate(-22) scale(.9)">
    <circle r="31" fill="#D9E86A" stroke="${B}" stroke-width="6"/>
    <circle r="22" fill="#F2F8B0"/>
    <g stroke="#BDD24A" stroke-width="3"><path d="M0 0V-21M0 0L19 -10M0 0L19 10M0 0V21M0 0L-19 10M0 0L-19 -10"/></g>
    <circle r="4" fill="#D9E86A"/>
  </g>
  <path d="M312 336 q10 -14 6 -26 q16 14 4 30 z" fill="#E0301E" stroke="${B}" stroke-width="4" stroke-linejoin="round" transform="translate(-22 -14) scale(.7)"/>
  <g transform="translate(106 168) scale(.94)">${mascot('happy', { id: id + 'm' })}</g>`;
}

export function sealSVG(cls = '', id = 's' + (++uid)) {
  return `<svg class="${cls}" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Selo Zé da Manga">${sealInner(id)}</svg>`;
}
export function sealFile() {
  return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">${sealInner('zm')}</svg>`;
}

export const svgToImage = (svg) => new Promise((res, rej) => {
  const im = new Image();
  im.onload = () => res(im); im.onerror = rej;
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
});
