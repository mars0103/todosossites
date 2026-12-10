# NJR — conceito de site (Neymar Jr.)

Conceito de design, sem vínculo oficial com Neymar Jr. ou seus representantes. Feito para desktop. Projeto local: nada publicado.
Estrutura e ritmo inspirados em jjettas.com (loader, hero claro com retrato recortado, lâmina diagonal escura, "Lances eternos"
em scroll horizontal, manifesto com pilha de fotos, camisas fixadas em 3D, faixa do Instituto, frase de impacto, rodapé com colagem).
Todo o código foi escrito do zero.

## Rodar localmente
Qualquer servidor estático na pasta (os módulos ES não abrem via `file://`):
```
python -m http.server 5174   # depois abra http://localhost:5174/
```
Para ver as marcações dos slots: `?slots`.

## Stack (tudo local, sem CDN)
- `vendor/three.module.js` (r160) + `vendor/addons/` (GLTFLoader, decodificador meshopt, RoomEnvironment)
- `vendor/gsap.min.js` + `ScrollTrigger.min.js`, `vendor/lenis.min.js`
- Fontes em `fonts/`: Big Shoulders Display (OFL), General Sans (Fontshare, licença gratuita ITF), JetBrains Mono (OFL), Caveat (OFL).
- Texturas de couro (`img/pebble-*.png`) geradas de forma procedural, PNG sem perdas.

## Hero: trocar a foto (um caminho só)
Tudo fica em `js/hero-config.js`:
```js
export const HERO = {
  src: 'img/hero.webp',     // <- troque aqui
  w: 798, h: 1002,          // tamanho da imagem em px (define a proporção; a foto aparece inteira, nada é cortado)
  alt: '...',
  focus: { x: .532, y: .43 }, // ponto entre os olhos (o zoom de rolagem converge para ele)
  irises: [                 // centro/raio de cada íris + linha das pálpebras, tudo normalizado
    { x: .4120, y: .4304, r: .0190, lidTop: .4195, lidBottom: .4430 },
    { x: .6532, y: .4291, r: .0162, lidTop: .4210, lidBottom: .4416 }
  ]
};
```
- `x`, `lidTop`, `lidBottom`, `y`: fração da largura (x) ou da altura (y) da imagem. `r`: fração da largura.
- Para medir na foto nova: abra a imagem num editor, anote o centro da íris em px e divida por largura/altura; o raio em px divide pela largura.
- A foto deve vir recortada (PNG/WebP com fundo transparente). Recomendado: 2400×3000 ou maior, retrato de busto/meio corpo.
  O container usa `object-fit: contain` ancorado embaixo, então braços e ombros aparecem inteiros.

**Placeholder atual:** `_src/rosto-ref.png` (399×501, enviado pelo cliente). O selo "ge" e a bandeira no canto superior direito
ficavam no fundo e saíram junto com o recorte (rembg `birefnet-portrait` + pymatting). Ampliei 2× com LANCZOS (nenhum upscale
generativo, o rosto não foi alterado) e apliquei só correção de cor leve. **É baixa resolução para uso final**: no zoom de rolagem
a imagem fica visivelmente mole. Script: `_raw/neymar-cut/hero.py` (fora do ZIP).

## Efeito na íris
`js/iris.js`: um `<canvas>` por olho, posicionado pelas coordenadas acima, dentro do mesmo container da foto (acompanha a
entrada e o zoom). A cada ~2,4 s entra uma rajada de cortes rápidos (150 ms cada) por todas as eras: recorte do peito da
camisa real (escudo/listras) e uma silhueta da cidade/estádio (Vila Belmiro, Sagrada Família, Torre Eiffel, Kingdom Centre,
Cristo Redentor) nas cores do clube. Máscara: círculo com borda suave, cortado pelas pálpebras, fibras da íris por cima,
pupila escura e brilho de córnea; blend `screen` para ler como reflexo. Fora das rajadas o canvas fica vazio e o olho
original aparece intacto. Nada do rosto é alterado.

## Camisas 3D
- Malha base: `camisa_titular_do_botafogo_-_temporada_2024-25.glb` (135,6 MB, enviado pelo cliente, **não foi modificado**
  e fica fora do ZIP). Usado só como peça de roupa base; nenhuma textura do Botafogo foi aproveitada.
- Otimizado com gltf-transform + meshoptimizer para `models/jersey.glb` (**816 KB**, 63 mil vértices): removidas as malhas
  de costura (invisíveis a essa distância), tangentes e UVs extras, texturas originais descartadas, dedup/weld,
  quantização (posição 14 bits, normal 10 bits) e compressão `EXT_meshopt_compression`. Geometria visualmente idêntica.
- Texturas de cada camisa em `models/kits/` (frente/costas 2048², mangas/gola 1024², PNG sem perdas, 1,9 MB no total),
  geradas por `_raw/neymar-cut/kits.py`. Escudos, fabricantes e patrocinadores vêm dos SVGs oficiais (tabela abaixo),
  renderizados em alta no Chrome e reduzidos com LANCZOS, então ficam nítidos. Nome e número: Big Shoulders Display.
- Rolagem: uma volta completa por camisa (frente → costas com NEYMAR JR e número → a próxima entra de perfil).
  A temporada aparece embaixo de cada camisa.

### Temporadas reproduzidas e referências
| Camisa | Temporada | Fabricante | Patrocínio master | Nº | Referências |
|---|---|---|---|---|---|
| Santos | 2011 (titular) | Umbro | Banco BMG | 11 | Wikipedia "2011 Santos FC season"; Meio & Mensagem e Football Fashion sobre o BMG; fotos do Commons usadas no site (Libertadores e Mundial 2011) com camisa branca, BMG no peito e NEYMAR JR 11 preto nas costas |
| Barcelona | 2014–15 (titular) | Nike | Qatar Airways | 11 | fotos do Commons de 2014–15 (Berlim e apresentação), listras blaugrana, Nike dourado, Qatar Airways branco |
| PSG | 2017–18 (titular) | Nike | Fly Emirates | 10 | fotos do Commons de 2017 (apresentação e Ligue 1): azul-marinho, faixa vermelha fina no centro, mangas bordô, NEYMAR JR 10 branco |
| Al-Hilal | 2023–24 (titular) | Puma | Savvy Games Group | 10 | en.wikipedia "Al Hilal SFC" (fabricante e patrocínio); foto do Commons de 03.10.2023 com NEYMAR JR 10 branco no azul |
| Santos | 2025 (titular) | Umbro | sem patrocínio (ver abaixo) | 10 | Footy Headlines (lançamento Umbro 07.03.2025); foto do Commons "Santos x Fortaleza 02-11-2025" |
| Seleção | Copa do Mundo 2022 | Nike | — | 10 | Nike "Dynamic Yellow" com padrão de onça tonal, gola e punhos verdes; foto do Commons "Brasil vs Serbia WC2022" |

**Aproximações e pontos não confirmados nas camisas**
- Santos 2025: o master da época (7K, desde 22.04.2025, antes Blaze) não tem vetor livre (o site redireciona para uma página de
  bloqueio). A camisa ficou sem patrocínio no peito.
- Fly Emirates: não há SVG na Wikimedia; o vetor veio de um pacote do VectorSeek, com a marca d'água removida e recolorido em branco.
- Seleção 2022: cor do nome/número assumida verde (não achei foto nítida das costas com licença livre).
- Padrões tonais (raio do Al-Hilal 23–24, ondas do Santos 2025, onça da Seleção 2022) são aproximados, discretos de propósito.
- Layout exato das listras do Barça e o acabamento da gola do PSG são aproximações a partir das fotos.

### Escudos e marcas (SVG originais da Wikimedia/Wikipedia)
Marcas registradas dos titulares, usadas aqui só como reprodução ilustrativa num conceito local (ver aviso do rodapé).
| Uso | Arquivo de origem |
|---|---|
| escudo da camisa Santos 2011 | [Santos logo.svg](https://commons.wikimedia.org/wiki/File:Santos_logo.svg) |
| escudo da camisa Santos 2025 | [Santos Futebol Clube logo (with two stars and a golden crown).svg](https://commons.wikimedia.org/wiki/File:Santos_Futebol_Clube_logo_(with_two_stars_and_a_golden_crown).svg) |
| escudo da camisa Barcelona 2014–15 | [FC Barcelona (crest).svg](https://en.wikipedia.org/wiki/File:FC_Barcelona_(crest).svg) |
| escudo da camisa PSG 2017–18 | [Paris Saint-Germain F.C..svg](https://en.wikipedia.org/wiki/File:Paris_Saint-Germain_F.C..svg) |
| escudo da camisa Al-Hilal 2023–24 | [Al Hilal SFC Logo.svg](https://commons.wikimedia.org/wiki/File:Al_Hilal_SFC_Logo.svg) |
| escudo da camisa da Seleção 2022 | [Brazilian Football Confederation logo.svg](https://commons.wikimedia.org/wiki/File:Brazilian_Football_Confederation_logo.svg) |
| fabricante (Barcelona, PSG, Seleção) | [Logo NIKE.svg](https://commons.wikimedia.org/wiki/File:Logo_NIKE.svg) |
| fabricante (Santos 2011 e 2025) | [Umbro logo.svg](https://commons.wikimedia.org/wiki/File:Umbro_logo.svg) |
| fabricante (Al-Hilal) | [Puma complete logo.svg](https://en.wikipedia.org/wiki/File:Puma_complete_logo.svg) |
| patrocínio Santos 2011 | [Banco BMG.svg](https://commons.wikimedia.org/wiki/File:Banco_BMG.svg) |
| patrocínio Barcelona 2014–15 | [Qatar Airways Logo.svg](https://en.wikipedia.org/wiki/File:Qatar_Airways_Logo.svg) |
| patrocínio Al-Hilal 2023–24 | [Savvy Games Group logo.svg](https://en.wikipedia.org/wiki/File:Savvy_Games_Group_logo.svg) |
| patrocínio PSG 2017–18 | [Fly Emirates (vetor)](https://vectorseek.com/wp-content/uploads/2022/06/Fly-Emirates-Logo-Vector.zip) |

## Slots de foto
| Slot / arquivo | Onde aparece | Proporção | Tamanho recomendado |
|---|---|---|---|
| `js/hero-config.js` → `img/hero.webp` | Retrato do hero (com alfa) | livre | 2400×3000 ou maior, fundo removido |
| `img/card-hero.webp` | Card dourado do hero | 3:4 | 640×853 |
| `img/ln-*.webp` (8) | Cards dos Lances | 3:4 | 640×853 |
| `img/stack-1..4.webp` | Pilha de fotos do Manifesto | 4:5 | 960×1200 |
| `data-slot="instituto-principal"` | Foto principal do Instituto (hoje tem um card tipográfico) | 4:3 | 2400×1800 |
| `img/col-1..4.webp` | Colunas P&B do Instituto | ~1:1.9 | 520×1000 |
| `img/ft-1..4.webp` | Colagem do rodapé | 11:13 | 860×1016 |
| `img/footer-cut.webp` | Recorte de costas no rodapé (com alfa) | ~4:3 | 1650×1230 ou maior |

**Precisam de foto oficial:** o retrato final do hero (o atual é placeholder em baixa), a foto do Instituto Projeto Neymar Jr.
(não há foto livre no Commons) e o card "Santos, de novo" de 2025 (ficou tipográfico).

## Tratamento das fotos
Baixadas em resolução cheia ou na miniatura padrão de 1920 px do Commons (nada foi ampliado, exceto o placeholder do hero).
Mesma correção de cor em todas: contraste +7%, leve aquecimento, saturação −7%, pretos um pouco levantados, P&B nas colunas do
Instituto. WebP q90 (recortes q92–94). Recorte do rodapé: rembg (`birefnet-portrait`) + pymatting.
- `x11` (Al-Hilal): o original tem só 800 px; usei o corte sem a faixa do watermark, em 394×525.
- `x07` (Libertadores 2011): miniatura de 1280 px do Commons (o servidor de originais estava limitando downloads).

## Créditos das fotos (Wikimedia Commons)
| # | Uso | Arquivo | Autor | Licença |
|---|---|---|---|---|
| 1 | card do hero | [Neymar Rio 2016.jpg](https://commons.wikimedia.org/wiki/File:Neymar_Rio_2016.jpg) | Gustavo Gomes/Agência Brasil | [CC BY 3.0 br](https://creativecommons.org/licenses/by/3.0/br/deed.en) |
| 2 | Lances: Libertadores 2011 | [Neymar - Copa Libertadores de America 2011 - Peñarol - Santos - 110616-6925-jikatu.jpg](https://commons.wikimedia.org/wiki/File:Neymar_-_Copa_Libertadores_de_America_2011_-_Pe%C3%B1arol_-_Santos_-_110616-6925-jikatu.jpg) | Jimmy Baikovicius | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| 3 | Lances: Mundial de Clubes 2011 | [Messi with Neymar Junior the Future of Brazil.jpg](https://commons.wikimedia.org/wiki/File:Messi_with_Neymar_Junior_the_Future_of_Brazil.jpg) | Christopher Johnson from Tokyo, Japan | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| 4 | Lances: Berlim 2015 | [Neymar (16245492137) (cropped).jpg](https://commons.wikimedia.org/wiki/File:Neymar_(16245492137)_(cropped).jpg) | Alex Fau | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| 5 | Lances: ouro olímpico 2016 | [Brasil conquista primeiro ouro olímpico nos penaltis 1039248-20082016- mg 0015cropped2.jpg](https://commons.wikimedia.org/wiki/File:Brasil_conquista_primeiro_ouro_ol%C3%ADmpico_nos_penaltis_1039248-20082016-_mg_0015cropped2.jpg) | Fernando Frazão/Agência Brasil | [CC BY 3.0 br](https://creativecommons.org/licenses/by/3.0/br/deed.en) |
| 6 | Lances: Paris 2017 | [Neymar Jr presentation - Press conference for PSG 001.jpg](https://commons.wikimedia.org/wiki/File:Neymar_Jr_presentation_-_Press_conference_for_PSG_001.jpg) | Antoine Dellenbach from Paris, France | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| 7 | Lances: Ligue 1 | [Mbappe Messi Neymar.jpg](https://commons.wikimedia.org/wiki/File:Mbappe_Messi_Neymar.jpg) | Bigmatbasket | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| 8 | Lances: Riade | [Neymar Jr. with Al Hilal, 3 October 2023 - 07.jpg](https://commons.wikimedia.org/wiki/File:Neymar_Jr._with_Al_Hilal,_3_October_2023_-_07.jpg) | مقداد مددی | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| 9 | Lances: Copa 2026 | [Neymar Junior Brazil V Morocco 13 June 2026-145.jpg](https://commons.wikimedia.org/wiki/File:Neymar_Junior_Brazil_V_Morocco_13_June_2026-145.jpg) | Bryan Berlin | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| 10 | Manifesto, polaroid 1 | [Neymar2015.jpg](https://commons.wikimedia.org/wiki/File:Neymar2015.jpg) | Vinod Divakaran | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| 11 | Manifesto, polaroid 2 | [Neymar 2011 FIFA Club World Cup Final.jpg](https://commons.wikimedia.org/wiki/File:Neymar_2011_FIFA_Club_World_Cup_Final.jpg) | Christopher Johnson from Tokyo, Japan | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| 12 | Manifesto, polaroid 3 | [Brasil conquista primeiro ouro olímpico no futebol 1039231-20082016- v9a0811 01.jpg](https://commons.wikimedia.org/wiki/File:Brasil_conquista_primeiro_ouro_ol%C3%ADmpico_no_futebol_1039231-20082016-_v9a0811_01.jpg) | Fernando Frazão/Agência Brasil | [CC BY 3.0 br](https://creativecommons.org/licenses/by/3.0/br/deed.en) |
| 13 | Manifesto, polaroid 4 | [Neymar Junior Brazil V Morocco 13 June 2026-40.jpg](https://commons.wikimedia.org/wiki/File:Neymar_Junior_Brazil_V_Morocco_13_June_2026-40.jpg) | Bryan Berlin | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| 14 | Instituto, coluna 1 | [Neymar Junior the Future of Brazil.jpg](https://commons.wikimedia.org/wiki/File:Neymar_Junior_the_Future_of_Brazil.jpg) | Christopher Johnson from Tokyo, Japan | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| 15 | Instituto, coluna 2 | [Training Brazilian national team before the match against Croatia at the FIFA World Cup 2014-06-11.jpg](https://commons.wikimedia.org/wiki/File:Training_Brazilian_national_team_before_the_match_against_Croatia_at_the_FIFA_World_Cup_2014-06-11.jpg) | Danilo Borges/copa2014.gov.br  Licença Creative Commons Atribuição 3.0 Brasil | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| 16 | Instituto, coluna 3 | [ECUADOR vs BRASIL (29392285815) (cropped).jpg](https://commons.wikimedia.org/wiki/File:ECUADOR_vs_BRASIL_(29392285815)_(cropped).jpg) | Agencia de Noticias ANDES | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| 17 | Instituto, coluna 4 | [Brasil estreia contra a África do Sul no Mané Garrincha (28737507226).jpg](https://commons.wikimedia.org/wiki/File:Brasil_estreia_contra_a_%C3%81frica_do_Sul_no_Man%C3%A9_Garrincha_(28737507226).jpg) | Agência Brasil Fotografias | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| 18 | Rodapé, polaroid 1 | [Neymar Barcelona presentation 1.jpg](https://commons.wikimedia.org/wiki/File:Neymar_Barcelona_presentation_1.jpg) | Danilo Borges/copa2014.gov.br  Licença Creative Commons Atribuição 3.0 Brasil | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| 19 | Rodapé, polaroid 2 | [Brasil conquista primeiro ouro olímpico no futebol 1039230-20082016- mg 2846 0a1.jpg](https://commons.wikimedia.org/wiki/File:Brasil_conquista_primeiro_ouro_ol%C3%ADmpico_no_futebol_1039230-20082016-_mg_2846_0a1.jpg) | Fernando Frazão/Agência Brasil | [CC BY 3.0 br](https://creativecommons.org/licenses/by/3.0/br/deed.en) |
| 20 | Rodapé, polaroid 3 | [BRASIL 5 MAV (Neymar celebrating) (cropped).jpg](https://commons.wikimedia.org/wiki/File:BRASIL_5_MAV_(Neymar_celebrating)_(cropped).jpg) | Agencia de Noticias ANDES | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| 21 | Rodapé, polaroid 4 | [Messi Neymar Mbappé PSG 2022.jpg](https://commons.wikimedia.org/wiki/File:Messi_Neymar_Mbapp%C3%A9_PSG_2022.jpg) | Liondartois | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| 22 | recorte do rodapé | [Brasil estreia contra a África do Sul no Mané Garrincha (28151407214).jpg](https://commons.wikimedia.org/wiki/File:Brasil_estreia_contra_a_%C3%81frica_do_Sul_no_Man%C3%A9_Garrincha_(28151407214).jpg) | Agência Brasil Fotografias | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |

As licenças CC BY-SA pedem que derivados (cortes e recortes) sigam sob a mesma licença.
A lista (fotos, escudos e marcas) também fica no site, no link "Fotos: Wikimedia Commons, créditos" do rodapé.

## Desempenho (Chrome com GPU, GTX 1660 Super, monitor de 100 Hz)
Rolagem completa da página com roda do mouse + volta rápida, tempo entre frames:
| Viewport | p50 | p95 | p99 | frames >16,7 ms |
|---|---|---|---|---|
| 1440×900 | 10,00 ms | 10,10 ms | 10,20 ms | 4 de 2466 |
| 1920×1080 | 10,00 ms | 10,10 ms | 10,20 ms | 5 de 2707 |
Sem erros de console.

## Fatos usados (conferidos)
- Nasceu em Mogi das Cruzes (SP). Estreia profissional pelo Santos em 07.03.2009, contra o Oeste.
- Santos: Libertadores 2011 (melhor jogador do torneio), Prêmio Puskás 2011 (gol contra o Flamengo),
  Bola de Bronze no Mundial de Clubes de 2011 (Japão).
- Copa das Confederações 2013: campeão e Bola de Ouro.
- Barcelona: Champions 2014–15 com gol na final em Berlim; 2 La Ligas e 3 Copas del Rey.
- Rio 2016: ouro olímpico no Maracanã, com ele batendo o pênalti decisivo.
- PSG: €222 milhões em 2017 (recorde mundial); 5 Ligue 1; final da Champions de 2020; ganhou a 10 de Javier Pastore.
- Al-Hilal: Saudi Pro League 2023–24; lesão grave no joelho em outubro de 2023.
- Santos: volta anunciada em janeiro de 2025, reestreia em 06.02.2025, contrato renovado até dezembro de 2026.
- Seleção: 80 gols em 130 jogos (maior artilheiro), 4 Copas (2014–2026), 9 gols em Copas;
  passou os 77 de Pelé em 08.09.2023, contra a Bolívia, em Belém.
- Instituto Projeto Neymar Jr.: inaugurado em dezembro de 2014, em Praia Grande (SP); educação, cultura, esporte, saúde.

## Não confirmado
- "Mais de 3 mil crianças e jovens" no Instituto: o número muda conforme a fonte e o ano (usei o do Diário do Litoral).
- Notícias de julho de 2026 sobre uma possível saída do Santos ficaram de fora.
- O número de assistências pela Seleção (58 ou 59, as fontes divergem) ficou de fora.
