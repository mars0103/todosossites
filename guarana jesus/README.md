# Guaraná Jesus, site conceito

Conceito de design, sem vínculo oficial com o Guaraná Jesus ou a Coca-Cola. Marcas e imagens pertencem aos titulares. Não publicado.

## Como rodar

Servidor local com raiz em `D:\sites`:

```
python -m http.server 5174 --bind ::
```

Abrir `http://localhost:5174/guarana%20jesus/`. Só desktop. Mudar a largura da janela recarrega a página.
Parâmetros úteis: `?nosplash=1` (pula o splash), `?fps=1` (contador).

## Estrutura

- `index.html`, `style.css`
- `js/main.js`: timeline mestra guiada pelo scroll (GSAP ScrollTrigger + Lenis)
- `js/scene.js`: garrafa, líquido, condensação, gelo, bolhas, splash e copo (three.js)
- `assets/`, `fonts/`, `vendor/`
- `prints/`: todas as seções em 1440×900 e 1920×1080

## Roteiro

Splash (3 s), abertura no arco de azulejos, azulejos virando rosa, 1927, cravo / canela / guaraná com a "fórmula secreta", splash rosa, garrafa gelada, servindo no copo (botão "Mais uma pedra de gelo"), Lençóis, Bumba meu boi, Reggae, linha do tempo, final rumo aos 100 anos (arrastar ou usar as setas para girar a garrafa).

## Modelo 3D

"Guaraná Jesus", de JP ([perfil](https://sketchfab.com/jpt882004)), licença CC BY 4.0:
https://sketchfab.com/3d-models/guarana-jesus-2988f71520514307875e98b3fb91917a

O arquivo `guarana_jesus (1).glb` não foi alterado.

Problemas encontrados no original:

- textura única de 1024×1024, com aparência de ampliação por IA e borda cinza esverdeada;
- rótulo só na frente e no verso (nas laterais aparecia o líquido), esticado cerca de 1,35×;
- garrafa levemente ovalada (cerca de 13%);
- tampa preta metálica;
- líquido opaco e metálico, com nível baixo.

O que o site faz em tempo de execução:

- refaz o corpo a partir da silhueta do modelo, agora circular;
- usa a malha da tampa do modelo, em plástico branco;
- aplica um rótulo 360° novo (`assets/label.webp`), montado com a arte do próprio modelo (arabescos e textos pequenos) e o logo oficial, nas cores azul e rosa;
- troca os materiais por PET transparente e líquido translúcido com gás.

## Fontes de pesquisa

História e marca:

- ABIR (1927, cravo e canela, "o sabor de viver o Maranhão", venda em 1980, Coca-Cola em 2001, votação de 2008): https://abir.org.br/guarana-jesus-verdadeira-historia-do-refrigerante-amado-no-maranhao-e-agora-em-outros-estados/
- Mercado&Consumo (1927): https://mercadoeconsumo.com.br/30/09/2025/produtos/guarana-jesus-lanca-versao-zero-e-mantem-a-cor-rosa-e-o-sabor-tradicional/
- Nosso Meio (99 anos em 2026, campanha "Nosso rosa tem história, sabor e tradição"): https://nossomeio.com.br/guarana-jesus-completa-99-anos-com-campanha-nosso-rosa-tem-historia-sabor-e-tradicao/
- Wikipédia (sonho cor-de-rosa, lenda dos 17 ingredientes, primeira receita amarga): https://pt.wikipedia.org/wiki/Guaran%C3%A1_Jesus e https://en.wikipedia.org/wiki/Guaran%C3%A1_Jesus
- IDSA, prêmio IDEA da lata de 2008: https://www.idsa.org/awards-recognition/idea/idea-gallery/lancamento-da-lata-guarana-jesus-the-launching-of-guarana-jesus-new-can/
- Exame: https://exame.com/marketing/guarana-jesus-tem-lata-premiada-580017/
- Lei estadual 12.071, de 11/10/2023 (Patrimônio Histórico e Cultural do Maranhão): https://arquivos.al.ma.leg.br:8443/ged/legislacao/LEI_12071
- Reggae em São Luís: https://globalvoices.org/2025/05/12/in-sao-luis-the-city-known-as-the-brazilian-jamaica-reggae-is-a-local-identity/

Logo oficial: Solar Coca-Cola (engarrafadora), https://www.solarbr.com.br/wp-content/uploads/2026/11/Selo_Jesus.png (listado em https://www.solarbr.com.br/produtos/).

## Créditos de imagem (Wikimedia Commons)

- Azulejo: "Travessa Couto Fernandes 60 Centro São Luís 2025-6016 (pcorr, crop)", Prburley, derivado por Aristeas, CC BY 4.0. Um azulejo recortado; versão rosa recolorida. https://commons.wikimedia.org/wiki/File:Travessa_Couto_Fernandes_60_Centro_S%C3%A3o_Lu%C3%ADs_2025-6016_(pcorr,_crop).jpg
- Lençóis: "Lagoa e duna no Parque Nacional dos Lençois Maranhenses (Imagem original)", Micael 106, CC BY-SA 3.0. Recortada. https://commons.wikimedia.org/wiki/File:Lagoa_e_duna_no_Parque_Nacional_dos_Len%C3%A7ois_Maranhenses_(Imagem_original).JPG
- Bumba meu boi: "Bumba Boi Maranhao", Mauricioalexandre55, CC BY-SA 4.0. Recortada. https://commons.wikimedia.org/wiki/File:Bumba_Boi_Maranhao.jpg
- Apenas referência para a cor da tampa (não usada no site): "Guaranajesus (1)", Marco Gomes, CC BY 2.0.

As fotos CC BY-SA mantêm a exigência de compartilhar pela mesma licença nas versões adaptadas.

## Outros materiais

- Canela, cravo, guaraná, coroa e anel de líquido rosa: imagens geradas por IA (Magnific), recortadas. Não são fotos documentais.
- Radiola: ilustração em CSS.
- Fontes: Fraunces e Figtree (Google Fonts, SIL OFL).
- Bibliotecas: three.js r160, GSAP + ScrollTrigger, Lenis (cópias locais em `vendor/`).

## A confirmar antes de qualquer uso público

- Ano de criação: o site usa 1927 (ABIR e imprensa); a Wikipédia cita 1920.
- "17 ingredientes" é lenda e aparece no site como tal.
- Tampa branca: escolha baseada em foto antiga da garrafa de 2 L, não confirmada para a embalagem atual.
- Não foi encontrada a arte oficial do rótulo atual de 2 L.
- Patrimônio da Unesco (Bumba meu boi, 2019) e Capital Nacional do Reggae (Lei 14.668/2023): conferidos só em fontes secundárias.
