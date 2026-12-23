// Dados do conceito. Destinos baseados em fontes públicas (Wikipedia, notícias do setor); não é a malha oficial.
// c: 1 = citado em fontes consultadas, 0 = destino de conceito (não confirmado)
export const CITIES = [
  // Brasil [nome, IATA, lat, lon, UF, aeroporto]
  ['São Paulo (Campinas)', 'VCP', -23.007, -47.134, 'SP', 'Viracopos'],
  ['São Paulo (Guarulhos)', 'GRU', -23.435, -46.473, 'SP', 'Guarulhos'],
  ['Rio de Janeiro', 'GIG', -22.81, -43.25, 'RJ', 'Galeão'],
  ['Belo Horizonte', 'CNF', -19.624, -43.972, 'MG', 'Confins'],
  ['Recife', 'REC', -8.126, -34.923, 'PE', 'Guararapes'],
  ['Salvador', 'SSA', -12.911, -38.331, 'BA', 'Luís Eduardo Magalhães'],
  ['Fortaleza', 'FOR', -3.776, -38.532, 'CE', 'Pinto Martins'],
  ['Brasília', 'BSB', -15.871, -47.918, 'DF', 'Presidente Juscelino Kubitschek'],
  ['Porto Alegre', 'POA', -29.994, -51.171, 'RS', 'Salgado Filho'],
  ['Curitiba', 'CWB', -25.528, -49.176, 'PR', 'Afonso Pena'],
  ['Florianópolis', 'FLN', -27.67, -48.552, 'SC', 'Hercílio Luz'],
  ['Manaus', 'MAO', -3.039, -60.05, 'AM', 'Eduardo Gomes'],
  ['Belém', 'BEL', -1.379, -48.476, 'PA', 'Val de Cans'],
  ['Cuiabá', 'CGB', -15.653, -56.117, 'MT', 'Marechal Rondon'],
  ['Goiânia', 'GYN', -16.632, -49.221, 'GO', 'Santa Genoveva'],
  ['Vitória', 'VIX', -20.258, -40.286, 'ES', 'Eurico de Aguiar Salles'],
  ['Natal', 'NAT', -5.911, -35.248, 'RN', 'Aluízio Alves'],
  ['Maceió', 'MCZ', -9.511, -35.792, 'AL', 'Zumbi dos Palmares'],
  ['Aracaju', 'AJU', -10.98, -37.073, 'SE', 'Santa Maria'],
  ['João Pessoa', 'JPA', -7.146, -34.949, 'PB', 'Castro Pinto'],
  ['Campo Grande', 'CGR', -20.469, -54.673, 'MS', 'Campo Grande'],
  ['Foz do Iguaçu', 'IGU', -25.6, -54.487, 'PR', 'Cataratas'],
  ['Porto Seguro', 'BPS', -16.439, -39.081, 'BA', 'Porto Seguro'],
  ['São Luís', 'SLZ', -2.585, -44.234, 'MA', 'Marechal Cunha Machado'],
  ['Teresina', 'THE', -5.06, -42.824, 'PI', 'Senador Petrônio Portella'],
  ['Palmas', 'PMW', -10.292, -48.357, 'TO', 'Brigadeiro Lysias Rodrigues'],
  ['Porto Velho', 'PVH', -8.709, -63.902, 'RO', 'Governador Jorge Teixeira'],
  ['Rio Branco', 'RBR', -9.869, -67.898, 'AC', 'Plácido de Castro'],
  ['Macapá', 'MCP', 0.051, -51.072, 'AP', 'Alberto Alcolumbre'],
  ['Boa Vista', 'BVB', 2.846, -60.69, 'RR', 'Atlas Brasil Cantanhede'],
  ['Fernando de Noronha', 'FEN', -3.855, -32.423, 'PE', 'Noronha'],
  ['Jericoacoara', 'JJD', -2.906, -40.358, 'CE', 'Comandante Ariston Pessoa'],
].map(([name, code, lat, lon, uf, apt]) => ({ name, code, lat, lon, uf, apt, kind: 'br', country: 'Brasil', c: 1 }));

export const INTL = [
  ['Fort Lauderdale', 'FLL', 26.072, -80.153, 'Estados Unidos', 'Fort Lauderdale-Hollywood', 1],
  ['Orlando', 'MCO', 28.43, -81.309, 'Estados Unidos', 'Orlando International', 1],
  ['Lisboa', 'LIS', 38.774, -9.134, 'Portugal', 'Humberto Delgado', 1],
  ['Porto', 'OPO', 41.242, -8.678, 'Portugal', 'Francisco Sá Carneiro', 1],
  ['Madri', 'MAD', 40.472, -3.561, 'Espanha', 'Barajas', 1],
  ['Buenos Aires', 'EZE', -34.822, -58.536, 'Argentina', 'Ezeiza', 1],
  ['Bariloche', 'BRC', -41.151, -71.158, 'Argentina', 'Teniente Candelaria', 1],
  ['Mendoza', 'MDZ', -32.832, -68.793, 'Argentina', 'Francisco Gabrielli', 1],
  ['Montevidéu', 'MVD', -34.838, -56.031, 'Uruguai', 'Carrasco', 1],
  ['Assunção', 'ASU', -25.24, -57.52, 'Paraguai', 'Silvio Pettirossi', 1],
  ['Curaçao', 'CUR', 12.189, -68.959, 'Curaçao', 'Hato', 1],
  ['Paris', 'CDG', 49.01, 2.55, 'França', 'Charles de Gaulle', 0],
  ['Santiago', 'SCL', -33.393, -70.786, 'Chile', 'Arturo Merino Benítez', 0],
  ['Cayenne', 'CAY', 4.82, -52.361, 'Guiana Francesa', 'Félix Eboué', 0],
].map(([name, code, lat, lon, country, apt, c]) => ({ name, code, lat, lon, apt, kind: 'intl', country, c }));

export const PLACES = [...CITIES, ...INTL];
export const byCode = c => PLACES.find(p => p.code === c);

// país (nome PT do Natural Earth, ADM0_A3) -> destinos
export const COUNTRY_A3 = { USA: 'Estados Unidos', PRT: 'Portugal', ESP: 'Espanha', ARG: 'Argentina', URY: 'Uruguai', PRY: 'Paraguai', CUW: 'Curaçao', FRA: 'França', CHL: 'Chile', GUF: 'Guiana Francesa', BRA: 'Brasil' };

const rad = d => d * Math.PI / 180;
export function distKm(a, b) {
  const dl = rad(b.lon - a.lon), p1 = rad(a.lat), p2 = rad(b.lat);
  const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
export function bearing(a, b) {
  const p1 = rad(a.lat), p2 = rad(b.lat), dl = rad(b.lon - a.lon);
  const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
export function durationMin(km) { return Math.round((km / 820 * 60 + 28) / 5) * 5; }
export const fmtDur = m => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}min`;
export const brl = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');

export function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

export const FARES = [
  { id: 'basica', nome: 'Básica', mult: 1, itens: 'Bagagem de mão' },
  { id: 'flex', nome: 'Flex', mult: 1.3, itens: 'Bagagem despachada e remarcação' },
  { id: 'plus', nome: 'Plus', mult: 1.62, itens: 'Despacho, remarcação e embarque prioritário' },
];

// preço ilustrativo (fórmula inventada para o conceito, não reflete tarifas reais)
export function basePrice(from, to, dateStr) {
  const km = distKm(from, to);
  const intl = from.kind === 'intl' || to.kind === 'intl';
  const r = rng(hash(from.code + to.code + dateStr));
  let p = intl ? 1300 + km * 0.2 : 150 + km * 0.19;
  if (km < 450) p += 70;
  return p * (0.82 + r() * 0.5);
}

// assentos: A320neo, 29 fileiras, 3-3. Rótulo pula a fileira 13.
export const ROWS = 29;
export const rowLabel = k => (k < 13 ? k : k + 1);
export const SEAT_L = ['A', 'B', 'C', 'D', 'E', 'F'];
export function seatInfo(k, col) {
  const row = rowLabel(k);
  const espaco = row <= 5;
  const saida = row === 16 || row === 17;
  const pos = col === 0 || col === 5 ? 'janela' : col === 2 || col === 3 ? 'corredor' : 'meio';
  return { row, letter: SEAT_L[col], espaco, saida, pos, extra: espaco ? 79 : saida ? 59 : 0, id: row + SEAT_L[col] };
}
export function occupancy(seedStr) {
  const r = rng(hash(seedStr)); const occ = new Set();
  for (let k = 1; k <= ROWS; k++) for (let c = 0; c < 6; c++) if (r() < 0.5) occ.add(rowLabel(k) + SEAT_L[c]);
  return occ;
}
export function flightMeta(from, to, dateStr) {
  const r = rng(hash(from.code + to.code + 'v' + dateStr));
  const num = 'AD ' + (1000 + Math.floor(r() * 8999));
  const gate = 'ABCD'[Math.floor(r() * 4)] + (2 + Math.floor(r() * 28));
  const hh = 5 + Math.floor(r() * 17), mm = [0, 10, 20, 30, 40, 50][Math.floor(r() * 6)];
  const t = (h, m) => `${String(((h % 24) + 24) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const board = (() => { let b = hh * 60 + mm - 40; return t(Math.floor(b / 60), b % 60); })();
  return { num, gate, dep: t(hh, mm), board, runway: String(Math.round(bearing(from, to) / 10) % 36 || 36).padStart(2, '0') };
}
