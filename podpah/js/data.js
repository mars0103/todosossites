// Tudo que muda com frequência fica aqui. Salve e recarregue a página.

export const AGENDA = {
  // 'auto' usa a data do computador; se ela cair fora da agenda, vale a data de reserva.
  hoje: 'auto',
  reserva: '2026-12-16',
  // foto: nome do arquivo em assets/img (sem .png). quadro: chave de QUADROS.
  itens: [
    // O bloco "HOJE" do card não traz data. É o dia anterior a segunda (domingo 13/12),
    // o mesmo dia em que o Bate ou Regaça E06 saiu no canal.
    { data: '2026-12-13', hora: '20h', nome: 'Paulinho o Loko x Filho do Piseiro', quadro: 'bate', foto: 'g-bate' },
    { data: '2026-12-14', hora: '14h', nome: 'Falha de Cobertura', quadro: 'falha', foto: 'g-falha' },
    { data: '2026-12-14', hora: '16h', nome: 'Douglas Viegas', quadro: 'podpah', foto: 'g-douglas' },
    { data: '2026-12-15', hora: '12h', nome: 'Especial de Natal, Inhegas', quadro: 'rango', foto: 'g-rango' },
    { data: '2026-12-15', hora: '15h', nome: 'Iza', quadro: 'podpah', foto: 'g-iza' },
    { data: '2026-12-16', hora: '15h', nome: 'TokioDK', quadro: 'podpah', foto: 'g-tokio' },
    { data: '2026-12-17', hora: '12h', nome: 'Simone Mendes & Xand Avião', quadro: 'visita', foto: 'g-simone' },
    { data: '2026-12-18', hora: '14h', nome: 'Podpah Funkbol Clube', quadro: 'funkbol', foto: 'g-funkbol' },
  ],
};

export const QUADROS = {
  podpah: { nome: 'Podpah', logo: 'logo-podpah-mic' },
  rango: { nome: 'Rango Brabo', logo: 'logo-rango', video: 'lbpVTdc039M' },
  visita: { nome: 'Visita', logo: 'logo-visita' },
  funkbol: { nome: 'Podpah Funkbol Clube', logo: 'logo-originais' },
  falha: { nome: 'Falha de Cobertura', logo: null, video: 'RBVbKlRSIak' },
  bate: { nome: 'Bate ou Regaça', logo: 'logo-bate', video: 'KIsFINT2CvM' },
};

// IDs conferidos no feed do canal oficial (youtube.com/@Podpah) em 16/12/2026.
export const EPISODIOS = [
  { id: 'Q4q11d1xwPY', titulo: 'TokioDK', serie: 'Podpah #1122', quando: 'estreia 16/12 às 15h' },
  { id: 'eoU2pPQkyWg', titulo: 'Iza', serie: 'Podpah #1121', quando: '15/12' },
  { id: '_4nxjwL67JQ', titulo: 'Douglas Viegas, o Poderosíssimo Ninja', serie: 'Podpah #1120', quando: '14/12' },
  { id: 'lbpVTdc039M', titulo: 'Especial de Natal com Inhegas', serie: 'Rango Brabo #150', quando: '15/12' },
  { id: 'RBVbKlRSIak', titulo: 'Troféu Lucas Mugni, Brasileirão 2026', serie: 'Falha de Cobertura #308', quando: '14/12' },
  { id: 'KIsFINT2CvM', titulo: 'Cocielo, Pedro Gui, Paulinho o Loko e Filho do Piseiro', serie: 'Bate ou Regaça E06', quando: '13/12' },
  { id: 'S-ip6ivCObA', titulo: 'BDA Awards 2026 e final da Liga Central de MCs', serie: 'Especial', quando: '13/12' },
];

// Vídeos verticais (Shorts) do mesmo canal oficial.
export const SHORTS = [
  { id: 'ijKuYf-_0EA', titulo: 'O primeiro cancelamento da internet' },
  { id: 'a2sK68pfRK0', titulo: 'É falta de costume, já já pega o jeito' },
  { id: '5zE7d3HQp8w', titulo: 'Mumuzinho e o envelopinho do Thiago Silva' },
  { id: 'HMtALL_FWIM', titulo: 'Obrigado, Dani Russo' },
  { id: 'rkzH4jRHxYc', titulo: 'A mãe do Sidoka ligou pra ele no meio da live' },
  { id: 'cILQGn27RKY', titulo: 'Você não quer uma cervejinha não?' },
  { id: 'bxSuyUwYn_A', titulo: 'A galera precisa entender quando é resenha' },
];

// Cole aqui links de reels do Instagram: { url: 'https://www.instagram.com/reel/XXXX/', titulo: '...' }
// Nenhum link individual pôde ser confirmado, por isso a lista começa vazia.
export const REELS_INSTAGRAM = [];

// Fontes: linktr.ee/podpahpodcast (destino de bit.ly/podpahpodcast, o link do perfil) e unicef.org.
export const LINKS = [
  { id: 'unicef', nome: 'UNICEF Fortalece', desc: 'Igão e Mítico, apoiadores', url: 'https://www.unicef.org/brazil/comunicados-de-imprensa/igao-e-mitico-do-podpah-sao-nomeados-primeiros-apoiadores-de-alto-perfil-do-unicef-no-brasil', cor: '#1cabe2' },
  { id: 'whats', nome: 'WhatsApp', desc: 'Canal oficial', url: 'https://whatsapp.com/channel/0029Vb6A0QBEVccCcPGGts16', cor: '#1f9d57' },
  { id: 'spotify', nome: 'Spotify', desc: 'Podpah em áudio', url: 'https://open.spotify.com/show/1GLSDdk9CDEwziGNIlnb8a', cor: '#171717' },
  { id: 'cortes', nome: 'Cortes Podpah', desc: 'Canal no YouTube', url: 'https://www.youtube.com/CortesPodpahOFICIAL', cor: '#c9231c' },
  { id: 'tiktok', nome: 'TikTok', desc: '@podpah', url: 'https://www.tiktok.com/@podpah', cor: '#171717' },
  { id: 'insta', nome: 'Instagram', desc: 'Oakley, Quebrada FC e mais', url: 'https://www.instagram.com/podpah', cor: '#7a2d8c' },
];
