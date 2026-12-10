// Catálogo do conceito. Todos os títulos, programas, classificações e imagens foram lidos
// do site globoplay.globo.com (home e categoria Filmes) em 25/11/2026 via Chrome real.
// Programas "no ar" são o retrato do momento da captura. Números de canal são do conceito (ordem do anel).

export const RINGS = [
  { id: 'destaques', name: 'Destaques', sub: 'Novelas, séries e TV aberta' },
  { id: 'esporte', name: 'Esporte, notícias e filmes', sub: 'sportv, GloboNews, Telecine' },
  { id: 'canais', name: 'Mais canais', sub: 'Kids, variedades e estilo de vida' },
];

const L = (o) => ({ kind: 'canal', live: true, ...o });
const T = (o) => ({ live: false, ...o });

export const ITEMS = [
  // ---------- Anel 0: Destaques ----------
  L({ id: 'tvglobo', ring: 0, name: 'TV Globo', access: 'free', rating: '10', program: 'Encontro Com Patrícia Poeta', episode: 'Das 09:30 às 10:34', img: 'ch-tvglobo.jpg', logo: 'logo-tvglobo.png', accent: '#e8b84a' }),
  T({ id: 'leyla', ring: 0, kind: 'novela', name: 'Leyla - Sombras do Passado', access: 'free', rating: 'A14', genre: 'Novela · Drama', program: 'Leyla - Sombras do Passado', episode: 'Novela', synopsis: 'Vencedora do Emmy® Internacional, a versão turca de Avenida Brasil traz a história de vingança de Leyla.', img: 'ch-leylasombrasdopassado-0.jpg', logo: 'logo-leylasombrasdopassado.png', accent: '#d9a441' }),
  T({ id: 'arcanjo', ring: 0, kind: 'série', name: 'Arcanjo Renegado', access: 'free', rating: '18', genre: 'Série · Ação · 5 temporadas', program: 'Arcanjo Renegado', episode: 'Nova temporada', badge: '4K', synopsis: 'O poder muda de mãos, Mikhael volta ao confronto e os inimigos se multiplicam. 1º episódio grátis!', img: 'ch-arcanjorenegado-0.jpg', logo: 'logo-arcanjorenegado.png', accent: '#e8641e' }),
  T({ id: 'chosen', ring: 0, kind: 'série', name: 'The Chosen', access: 'ads', rating: '12', genre: 'Série · Drama · 6 temporadas', program: 'The Chosen', episode: 'Episódios às segundas', synopsis: 'Em suas últimas horas, Jesus enfrenta o caminho que mudará a história. Nova temporada!', img: 'ch-thechosen-0.jpg', logo: 'logo-thechosen.png', accent: '#9a7a52' }),
  T({ id: 'clinica', ring: 0, kind: 'série', name: 'A Clínica', access: 'free', rating: 'A14', genre: 'Série · Documentário · 1 temporada', program: 'A Clínica', episode: 'Episódios semanais', synopsis: "Derivada de 'O Testamento', conheça os bastidores da clínica psiquiátrica Maxwell. 1º episódio grátis.", img: 'ch-aclinica-0.jpg', logo: 'logo-aclinica.png', accent: '#8a8a70' }),
  L({ id: 'novelas', ring: 0, name: 'Globoplay Novelas', access: 'sub', rating: 'A14', program: 'Maria Mercedes', episode: 'Capítulo 32', img: 'ch-novelas.jpg', logo: 'logo-novelas.png' }),
  L({ id: 'multishow', ring: 0, name: 'Multishow', access: 'sub', rating: 'A12', program: 'Volte sempre', episode: 'Episódio 1', img: 'ch-multishow.jpg', logo: 'logo-multishow.png' }),
  L({ id: 'gnt', ring: 0, name: 'GNT', access: 'sub', rating: 'AL', program: 'Mais Cor, Por Favor!', episode: 'Isai - Biblioteca Recuperada', img: 'ch-gnt.jpg', logo: 'logo-gnt.png' }),

  // ---------- Anel 1: Esporte, notícias e filmes ----------
  L({ id: 'sportv', ring: 1, name: 'sportv', access: 'sub', program: 'Redação sportv', episode: 'Ao vivo', img: 'ch-sportv.jpg', logo: 'logo-sportv.png' }),
  L({ id: 'sportv2', ring: 1, name: 'sportv 2', access: 'sub', program: 'Superliga Feminina De Vôlei', episode: 'Praia Clube X Fluminense', img: 'ch-sportv2.jpg', logo: 'logo-sportv2.png' }),
  L({ id: 'sportv3', ring: 1, name: 'sportv 3', access: 'sub', program: 'Fórmula 1', episode: 'GP dos EUA', img: 'ch-sportv3.jpg', logo: 'logo-sportv3.png' }),
  L({ id: 'combate', ring: 1, name: 'Combate', access: 'sub', program: 'Glory', episode: 'Glory 110', img: 'ch-combate.jpg', logo: 'logo-combate.png' }),
  L({ id: 'gotv', ring: 1, name: 'ge tv', access: 'free', program: 'Copa do Mundo de Skate Street', episode: 'Final Masculina - Utsunomya, Japão', img: 'ch-gotv.jpg', logo: 'logo-gotv.png' }),
  L({ id: 'globonews', ring: 1, name: 'GloboNews', access: 'sub', program: 'GloboNews Radar', episode: 'Ao vivo', img: 'ch-globonews.jpg', logo: 'logo-globonews.png' }),
  L({ id: 'tcaction', ring: 1, name: 'Telecine Action', access: 'sub', rating: '16', program: 'Gladiador', episode: 'Filme', img: 'ch-tcaction.jpg', logo: 'logo-tcaction.png' }),
  L({ id: 'tcpipoca', ring: 1, name: 'Telecine Pipoca', access: 'sub', rating: '12', program: 'O Curioso Caso de Benjamin Button', episode: 'Filme', img: 'ch-tcpipoca.jpg', logo: 'logo-tcpipoca.png' }),
  L({ id: 'megapix', ring: 1, name: 'Megapix', access: 'sub', rating: 'L', program: 'Como Treinar o Seu Dragão 3', episode: 'Filme', img: 'ch-megapix.jpg', logo: 'logo-megapix.png' }),
  L({ id: 'universal', ring: 1, name: 'Universal TV', access: 'sub', rating: '14', program: 'Chicago Fire', episode: 'Nem Todos Sobrevivem', img: 'ch-universal.jpg', logo: 'logo-universal.png' }),

  // ---------- Anel 2: Mais canais ----------
  L({ id: 'gloob', ring: 2, name: 'Gloob', access: 'sub', rating: 'A6', program: 'A Árvore Familiar dos Croods', episode: 'Irmãos Trovão', img: 'ch-gloob.jpg', logo: 'logo-gloob.png' }),
  L({ id: 'gloobinho', ring: 2, name: 'Gloobinho', access: 'sub', rating: 'AL', program: 'Bookaboo', episode: 'Gildo Está Fora De Ritmo - Duda Beat', img: 'ch-gloobinho.jpg', logo: 'logo-gloobinho.png' }),
  L({ id: 'dpa', ring: 2, name: 'D.P.A. Fast', access: 'free', rating: 'L', program: 'D.P.A. - Detetives do Prédio Azul', episode: 'A Bengala Enfeitiçada', img: 'ch-dpa.jpg', logo: 'logo-dpa.png' }),
  L({ id: 'malhacao', ring: 2, name: 'Malhação Fast', access: 'free', rating: '10', program: 'Malhação - 1997', episode: '', img: 'ch-malhacao.jpg', logo: 'logo-malhacao.png' }),
  L({ id: 'futura', ring: 2, name: 'Futura', access: 'free', rating: 'AL', program: 'A Caverna de Petra', episode: 'Saudades', img: 'ch-futura.jpg', logo: 'logo-futura.png' }),
  L({ id: 'receitas', ring: 2, name: 'Receitas Fast', access: 'free', rating: 'AL', program: 'Rainha da Cocada', episode: 'Torta Reciclada', img: 'ch-receitas.jpg', logo: 'logo-receitas.png' }),
  L({ id: 'canalbrasil', ring: 2, name: 'Canal Brasil', access: 'sub', rating: 'AL', program: 'Ayrton: Retratos e Memórias - O Filme', episode: 'Filme', img: 'ch-canalbrasil.jpg', logo: 'logo-canalbrasil.png' }),
  L({ id: 'bis', ring: 2, name: 'Bis', access: 'sub', rating: 'A12', program: 'Setlist', episode: 'Bahrakä Palmer - Another Way', img: 'ch-bis.jpg', logo: 'logo-bis.png' }),
  L({ id: 'modoviagem', ring: 2, name: 'Modo Viagem', access: 'sub', rating: 'AL', program: 'Hotéis Incríveis T6-T11', episode: "Juma Amazon Lodge, L'Hotel PortoBay e Hotel Pico 16", img: 'ch-modoviagem.jpg', logo: 'logo-modoviagem.png' }),
  L({ id: 'off', ring: 2, name: 'Canal OFF', access: 'sub', rating: 'L', program: '7 Cumes', episode: '7 Cumes - Elbrus 2', img: 'ch-off.jpg', logo: 'logo-off.png' }),
  L({ id: 'usa', ring: 2, name: 'USA Network', access: 'sub', rating: 'A14', program: 'The Rookie', episode: 'Dia no Buraco', img: 'ch-usa.jpg', logo: 'logo-usa.png' }),
  L({ id: 'studiouniversal', ring: 2, name: 'Studio Universal', access: 'sub', rating: 'AL', program: 'Studio Movie', episode: 'Bom dia, Natal', img: 'ch-studiouniversal.jpg', logo: 'logo-studiouniversal.png' }),
];

ITEMS.forEach((it, i) => { it.n = i + 1; });

export const ACCESS = {
  free: 'Sinal gratuito',
  ads: 'Disponível no plano com anúncios',
  sub: 'Exclusivo para assinantes',
};
