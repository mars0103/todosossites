// Bisnagas plásticas (bico cônico, anel canelado, corpo translúcido) em SVG.
import { mascot, C } from './brand.js';
let uid = 0;
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join(''); };

export function bottleSVG(def, kind) {
  const id = 'b' + (++uid), B = C.brown, col = def.cor, powder = kind === 'powder';
  const body = powder ? '#FFFFFF' : col, cap = powder ? col : shade(col, 1.18);
  const fillTop = powder ? 150 : 118;
  const ribs = Array.from({ length: 7 }, (_, i) => `<path d="M${22 + i * 6.2} 70 V98" stroke="${B}" stroke-width="1.6" opacity=".35" stroke-linecap="round"/>`).join('');
  const specks = powder ? Array.from({ length: 34 }, (_, i) => `<circle cx="${20 + ((i * 37) % 40)}" cy="${(fillTop + 6 + ((i * 53) % 56))}" r="${1 + (i % 3) * 0.5}" fill="${i % 3 ? col : (def.cor2 || col)}"/>`).join('') : '';
  return `<svg class="bottle" viewBox="0 0 84 232" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="${shade(body, 0.86)}"/><stop offset=".35" stop-color="${body}"/><stop offset="1" stop-color="${shade(body, 0.8)}"/></linearGradient>
    <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="${shade(cap, .9)}"/><stop offset=".4" stop-color="${cap}"/><stop offset="1" stop-color="${shade(cap, .82)}"/></linearGradient>
    <clipPath id="${id}k"><path d="M16 100 H68 Q74 100 74 108 V212 Q74 224 62 224 H22 Q10 224 10 212 V108 Q10 100 16 100Z"/></clipPath>
  </defs>
  <path d="M42 3 Q45 3 46 9 L52 52 H32 L38 9 Q39 3 42 3Z" fill="url(#${id}c)" stroke="${B}" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M34 54 H50 Q60 56 62 70 H22 Q24 56 34 54Z" fill="url(#${id}c)" stroke="${B}" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M20 70 H64 V102 H20Z" fill="${shade(body, .93)}" stroke="${B}" stroke-width="3.2" stroke-linejoin="round"/>${ribs}
  <path d="M16 100 H68 Q74 100 74 108 V212 Q74 224 62 224 H22 Q10 224 10 212 V108 Q10 100 16 100Z" fill="${powder ? '#F7F3EA' : 'url(#' + id + 'g)'}" stroke="${B}" stroke-width="3.2" stroke-linejoin="round" opacity="${powder ? 0.92 : 1}"/>
  <g clip-path="url(#${id}k)">${powder ? `<rect x="10" y="${fillTop}" width="64" height="80" fill="${col}" opacity=".78"/>${specks}` : `<rect x="10" y="102" width="64" height="12" fill="#fff" opacity=".16"/>`}</g>
  <rect x="18" y="108" width="8" height="104" rx="4" fill="#fff" opacity=".5"/>
  <rect x="21" y="112" width="3" height="40" rx="1.5" fill="#fff" opacity=".8"/>
  <g transform="translate(22 148)"><rect width="40" height="46" rx="10" fill="#FFF3D2" stroke="${B}" stroke-width="2.6"/><g transform="translate(5 8) scale(.15)">${mascot('happy', { id: id + 'm' })}</g><path d="M9 38 H31" stroke="${B}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/></g>
  </svg>`;
}

// shaker de cobertura crocante, no mesmo estilo
export function jarSVG(def) {
  const id = 'j' + (++uid), B = C.brown, cols = def.cores, bits = Array.from({ length: 42 }, (_, i) => {
    const c = cols[i % cols.length], x = 18 + ((i * 37) % 48), y = 98 + ((i * 53) % 46), r = def.tipo === 'gummy' ? 3.4 : def.tipo === 'flake' ? 2.6 : 2.2;
    return def.tipo === 'sprinkle' ? `<rect x="${x}" y="${y}" width="7" height="2.4" rx="1.2" fill="${c}" transform="rotate(${i * 47 % 180} ${x} ${y})"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${shade(c, .7)}" stroke-width=".8"/>`;
  }).join('');
  const cap = shade(cols[0], 0.8);
  return `<svg class="bottle" viewBox="0 0 84 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><clipPath id="${id}k"><path d="M12 48 H72 Q76 48 76 54 V136 Q76 146 66 146 H18 Q8 146 8 136 V54 Q8 48 12 48Z"/></clipPath></defs>
  <path d="M10 22 Q10 6 42 6 Q74 6 74 22 V46 H10Z" fill="${shade('#FFD23F', 1)}" stroke="${B}" stroke-width="3.2" stroke-linejoin="round"/>
  <g fill="${B}" opacity=".55"><circle cx="30" cy="20" r="2"/><circle cx="42" cy="16" r="2"/><circle cx="54" cy="20" r="2"/><circle cx="36" cy="28" r="2"/><circle cx="48" cy="28" r="2"/></g>
  <path d="M8 44 H76 V52 H8Z" fill="${cap}" stroke="${B}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M12 48 H72 Q76 48 76 54 V136 Q76 146 66 146 H18 Q8 146 8 136 V54 Q8 48 12 48Z" fill="#F7F3EA" opacity=".9" stroke="${B}" stroke-width="3.2" stroke-linejoin="round"/>
  <g clip-path="url(#${id}k)"><rect x="8" y="92" width="68" height="56" fill="${cols[0]}" opacity=".18"/>${bits}</g>
  <rect x="14" y="56" width="6" height="70" rx="3" fill="#fff" opacity=".6"/>
  <g transform="translate(24 58)"><rect width="38" height="34" rx="9" fill="#FFF3D2" stroke="${B}" stroke-width="2.6"/><g transform="translate(4 3) scale(.14)">${mascot('happy', { id: id + 'm' })}</g></g></svg>`;
}
