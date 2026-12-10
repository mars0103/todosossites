# McDonald's: conceito de site (par do conceito Burger King)

Conceito de design, sem vínculo oficial com o McDonald's ou a Arcos Dorados. Marcas e imagens pertencem aos titulares. Não publicar sem autorização.

Abrir em `http://localhost:5174/mc/` (python http.server na pasta `D:\sites`). Só desktop.

## Arquivos
- `index.html`, `style.css`, `main.js`, `data.js`
- `img/` (fotos), `img/l/` (camadas do montador), `fonts/`, `vendor/`
- `prints/1440/` e `prints/1920/` (todas as seções e estados)

## Equivalência com o BK
| BK | McDonald's |
|---|---|
| Fogo nas laterais do hero | McFritas e copo de Coca-Cola balançando |
| Brasas | Grãos de gergelim |
| Fogo nas seções | Leques de batatas |
| Narrativa pinada (3 frases + emoji, logo girando) | Mesma estrutura, logo virando a cada frase |
| "a melhor batata" / "o melhor sorvete" | McFritas / casquinha |
| Carrossel | 6 sanduíches com descrição e kcal oficiais |
| Transição "bota pro fogo" | Onda vermelha, muralha de McFritas, "Partiu Méqui" |
| Montador na grelha | Montador na chapa (inclui pão do meio e molho especial) |
| 3 cards de ofertas | McOferta, Méqui Box, McLanche Feliz |

## Fontes e créditos

### Identidade
- Golden Arches: SVG do Wikimedia Commons (`McDonald's_Golden_Arches.svg`), só recolorido para #FFBC0D. `img/mark.svg` é o mesmo traçado sobre um quadrado vermelho.
- Cores #DB0007, #FFBC0D, #292929: encontradas no CSS do site oficial (cópia arquivada de 07/12/2026).
- Tipografia: o site oficial usa a Speedee, que é proprietária e não foi usada. Aqui é a **Figtree** (SIL OFL, via Fontsource).

### Textos e dados do cardápio
O mcdonalds.com.br bloqueia acesso automatizado (Cloudflare, HTTP 403). Os dados vieram das cópias públicas do próprio site no Internet Archive (web.archive.org), consultadas em 08/12/2026:

| Item | Página em mcdonalds.com.br/cardapio/... | Registro | kcal |
|---|---|---|---|
| Big Mac | sanduiches-de-carne-bovina/big-mac | 2025 | 499 |
| Quarterão com Queijo | sanduiches-de-carne-bovina/quarterao-com-queijo | 01/2026 | 566 |
| McChicken | sanduiches-de-frango/mcchicken | 01/2026 | 403 |
| Cheddar McMelt | sanduiches-de-carne-bovina/cheddar-mcmelt | 01/2026 | 509 |
| Duplo Quarterão | sanduiches-de-carne-bovina/duplo-quarterao | 01/2026 | 836 |
| McCrispy Chicken Deluxe | sanduiches-de-frango/mccrispy-chicken-deluxe | 01/2026 | 593 |

- McFritas e casquinha: textos adaptados das páginas de produto (01/2026).
- Méqui Box (composição da Family Box para 2) e McLanche Feliz: `/familia/mequi-box` (04/2026).
- "Amo muito tudo isso": em uso em dezembro de 2026, segundo a Livemarketing (01/12/2026, campanha Menu Grinch).
- **Preços do montador são fictícios.** Nenhum preço oficial foi verificado.
- O restante da copy ("Partiu Méqui", narrativa, nomes do montador) é criação do conceito.

### Fotos oficiais
CDN oficial de imagens do McDonald's (catálogo global/EUA), `https://s7d1.scene7.com/is/image/mcdonalds/<id>?wid=1564&hei=1564&fmt=png-alpha`, PNG com transparência nativa. IDs obtidos nas páginas arquivadas de mcdonalds.com/us.

| Arquivo | ID |
|---|---|
| bigmac | DC_202302_0005-999_BigMac_1564x1564-1 |
| quarterao | DC_202201_0007-005_QuarterPounderwithCheese_1564x1564-1 |
| duploq | DC_202201_3426-005_DoubleQuarterPounderwithCheese_1564x1564-1 |
| mccrispy | DC_202012_0370_DeluxeCrispyChicken_PotatoBun_1564x1564-1 |
| fritas | DC_202002_8932_MediumFries_1564x1564-1 |
| casquinha | DC_202106_0336_LargeVanillaCone_1564x1564-1 |
| mcflurry | DC_202505_3830_MandMMcFlurry_1564x1564 |
| sundae | DC_201907_0337_HotFudgeSundae_1564x1564-1 |
| combo | DC_202409_8936_EVM_M_BigMac_Coke_Glassv26_1564x1564 |
| coca | DC_202402_0521_MediumCoke_ContourGlassv1_1564x1564 |
| mcchicken | mcdonalds-McChicken-Sandwich-2 (mercado do Reino Unido, 832 px, recortado com rembg) |

Do Brasil (backend de imagens referenciado pelo site oficial, `api-middleware-mcd.mcdonaldscupones.com`), em baixa resolução nativa: `cheddar` (450x305), `mequibox` (300x300), `lanchefeliz` (512x512). São exibidas no tamanho nativo ou menor.

A aparência das fotos globais pode diferir um pouco do produto vendido no Brasil.

### Geradas por IA (Magnific, modelo automático, 1K) e recortadas com rembg / máscara de cor
- `img/l/*.webp`: as 12 camadas do montador
- `img/un_picles.webp`, `img/un_tomate.webp`: recortes dessas camadas
- `img/frita1..6.webp`: batatas avulsas (leques e transição)

Nas camadas houve limpeza de bordas (alface, cebola) e remoção das gotas cortadas do molho. Nas fotos oficiais, só limpeza de recorte (McChicken, topo do copo de Coca-Cola e a borda branca da caixa do McLanche Feliz).

As imagens de IA são ilustrativas e não representam os ingredientes reais do McDonald's.

### Outros
- Emojis: Microsoft Fluent Emoji 3D (MIT).
- GSAP 3.12.5 + ScrollTrigger (licença GSAP) e Lenis (MIT), copiados em `vendor/`.

## Verificação (08/12/2026)
- Prints em 1440x900 e 1920x1080: sem erros de console, sem rolagem horizontal, splash entre 3002 e 3004 ms.
- Quadros (Chromium com janela, GTX 1660 SUPER via D3D11, monitor de 100 Hz):

| Tela | p50 | p95 | p99 | Quadros acima de 16,7 ms |
|---|---|---|---|---|
| 1440x900 | 10,0 ms | 10,1 ms | 10,1 ms | 6 de 3018 (máx. 40 ms, na rolagem até o cardápio e na transição) |
| 1920x1080 | 10,0 ms | 10,1 ms | 10,1 ms | 0 de 3313 |
