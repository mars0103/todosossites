# wepink: conceito (body splash 3D, teste os aromas, monte seu kit)

Conceito de design, sem vínculo oficial com a WePink. Marcas e imagens pertencem aos titulares.
Feito só para desktop. Abra em `http://localhost:5174/wepink/` (python http.server servindo `D:\sites`).
`?nosplash` pula o splash de 3 s.

## Estrutura
- `index.html`, `css/main.css`, `css/fonts.css`
- `js/app.js`: cena, scroll, teste dos aromas, quiz, kit
- `js/bottle.js`: frasco, bisnaga, perfumes e caixa em three.js
- `js/labels.js`: rótulos em canvas (cor + mapa de rugosidade/metal)
- `js/data.js`: produtos, preços, notas e tags oficiais
- `vendor/`: three.js r160, GSAP 3.12.5 e Lenis (copiados de projetos locais, sem CDN)
- `fonts/`: woff2 locais
- `img/`: logo oficial, foto da campanha, foto dos fundadores, miniaturas dos produtos
- `prints/`: capturas de cada tela e estado em 1440×900 e 1920×1080
- `_src/`: material de pesquisa (dumps, fotos oficiais, folhas de referência, testes)

## Fontes de dados e imagens (consultadas em 05/12/2026)
- Site oficial: https://www.wepink.com.br (home, /body-splash, /sobre-nos, página VF, kits). Capturas e JSON em `_src/site/`.
- Catálogo: API pública VTEX da loja (`/api/catalog_system/pub/products/search`) para body splash, body cream e perfumaria.
  Dumps em `_src/api-*.json`. Daí vêm nomes, preços (preço e "de"), EAN, descrição curta e as tags
  família olfativa / sensação / ocasião. As notas vêm do texto de descrição oficial de cada produto.
- Fotos oficiais dos produtos (1000 px) em `_src/products/<produto>/`. As miniaturas em `img/p/` foram recortadas e
  reduzidas a partir delas (webp q94, 520×598).
- Logo: SVG oficial do tema da loja
  (`https://wepink.vtexassets.com/assets/vtex/assets-builder/wepink.store-theme/6.0.52/svg/logo-primary___ef05671065928b5b01f33e72323ba3b8.svg`),
  em `_src/logo-primary.svg` e `img/logo.svg`. Ele não foi redesenhado: o mesmo path é usado no splash, no nav, no rodapé e nos rótulos.
- Foto da Virginia (`img/virginia-campanha.webp`, 550×922, sem ampliação): banner mobile oficial da campanha
  "Natal Premiado 2026" no site (`.../vtex.file-manager-graphql/images/33988caa-a887-4847-b8cd-95a805bbb321___633a2b7c51a945fb3a18c323f8d34cfd.gif`,
  1250×1502). Um quadro do GIF foi recortado do fundo (rembg) e salvo como webp sem perda. O site oficial não diz o nome da pessoa
  nesse banner. A identificação como Virginia Fonseca é visual: confirme antes de publicar.
- Foto dos fundadores (`img/fundadores.jpg`, 2000×651): banner da página /sobre-nos, com os bytes originais.
- Alternativa considerada e não usada: fotos do Wikimedia Commons (CC BY-SA 4.0, autor Viniciusmarvin, "Desfile da Grande Rio no
  Carnaval de 2026"), em `_src/virginia/`. A foto oficial da campanha ficou mais coerente com a marca.

## Rótulos
- Os 10 rótulos de body splash, os 6 de body cream, os adesivos dos perfumes e a tampa da caixa são vetores em canvas, redesenhados
  a partir das fotos oficiais (posições medidas nas fotos: `_src/products/meas.txt`, folhas `_src/lab*.png` e `_src/c*.jpg`).
  Cada um gera textura de cor (até 2560 px de largura) e um mapa de rugosidade/metal, para o dourado aparecer como hot stamping.
- Aproximações: o brasão do Heaven V, o mármore do Haylas Vanille, o monograma VF e o padrão do Bomb One foram redesenhados à mão.
  Não são cópias exatas. O verso do rótulo (texto, tags, código de barras) é conceitual. Só o EAN é o oficial de cada produto.

## Notas olfativas
- As notas vêm só do texto oficial. Fatal Pink, Bomb One e Haylas Vanille têm saída, coração e fundo explícitos.
  Ruby Rhodolite, VF, VF Golden e Obsessed são descritos como um caminho, e o site mostra as notas na ordem do texto.
  Infinity tem uma lista simples.
- Heaven V e Fatal Black For Her não têm notas na página oficial. O site diz isso e mostra só família, sensação e ocasião.
- O quiz "combina com você" cruza as respostas com as tags oficiais (pesos: família 3, sensação 2, ocasião 1).

## Kit
- A caixa é um conceito: não existe embalagem oficial com esse desenho. A capacidade é de 6 espaços (o perfume esfera ocupa 2).
- "finalizar kit" é simulado: não há pagamento nem coleta de dados.

## Fontes tipográficas
- Montserrat, Cinzel, Playfair Display, Josefin Sans e Great Vibes: Google Fonts, SIL Open Font License 1.1 (woff2 latin + latin-ext locais).
- TeX Gyre Adventor (GUST Font License, gust.org.pl): substituto livre da geométrica usada nos títulos da marca (família Avant Garde Gothic).
  Os arquivos originais estão em `_src/fonts-raw/`.

## Desempenho (Chrome, ANGLE D3D11, GTX 1660 SUPER, monitor de 100 Hz, DPR 1)
- Tempos de quadro em todo o percurso (hero, troca de rótulos, scroll pelos rótulos, spray, Virginia, kit com 4 itens):
  - 1440×900: p50 10,0 ms / p95 10,1 ms / p99 10,2 ms
  - 1920×1080: p50 10,0 ms / p95 10,1 ms / p99 10,2 ms
- Na primeira visita, com o perfil do Chrome sem cache, há um pico único de 90 a 120 ms na primeira vez que cada seção aparece.
  Ele vem da compilação de shaders do Skia/ANGLE no processo da GPU. Numa segunda visita no mesmo perfil o pior quadro cai para 30 ms.
- Splash: sobe em 2,4 s e sai em 3,0 s, medidos a partir do início da navegação. A cena fica pronta em cerca de 1,0 s com cache e em até 2,4 s sem cache.

## Scripts de teste (fora do projeto, em `D:\sites\_tools\`)
`wp-prints.mjs` (prints), `wp-perf.mjs` (fps), `wp-splash.mjs` (tempo do splash), `wp-tm.mjs` (tempos de boot), `wp-dbg.mjs`, `wp-lab.mjs`.
