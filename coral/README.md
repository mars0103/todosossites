# Coral, pinte sua casa (site conceito)

Conceito de design, sem vínculo oficial com a Coral ou a AkzoNobel. Não publicar como material oficial.

Abrir em `http://localhost:5174/coral/` (servidor: `python -m http.server 5174` dentro de `D:\sites`). Só desktop.

## Como usar

- Início: role para abrir a lata e derramar a tinta, ou clique em "Começar a pintar".
- Arraste com o botão esquerdo para pintar. Botão direito (ou espaço e arrastar) gira, rolagem aproxima.
- 1 a 5 trocam a ferramenta (fino, largo, rolo, balde, borracha). Ctrl+Z desfaz (até 8 passos).
- A lista de paredes mostra a porcentagem e leva a câmera até cada uma.
- "Ver minha sala" monta o resultado e "Salvar imagem" baixa um PNG, sem enviar nada para a internet.

Móveis nunca recebem tinta; o traço passa por trás deles.

## Arquivos

- `js/paint.js`: pintura por máscara na GPU (cor, cobertura, tempo de secagem, veios das cerdas).
- `js/tools.js`: pincéis com cerdas que dobram, rolo, balde e borracha.
- `js/can.js`: lata, rótulo, derramamento.
- `js/rooms.js`: sala, quarto e fachada.
- `js/fx.js`, `js/main.js`: fundo, transições, interface.
- `prints/`: capturas de verificação.

## Créditos e fontes

- Logo: marca registrada da Coral / AkzoNobel, usada só como referência de conceito.
  - `assets/coral-logo-oficial.png`: arquivo do site oficial (https://www.coral.com.br/pt), 242x142.
  - `assets/coral-logo-600.png`: versão maior do mesmo logo, de terceiro (https://seeklogo.com/vector-logo/187383/coral). Usada no splash e no rótulo.
  - `assets/coral-wordmark.svg`: vetor só da palavra "Coral", de terceiro (https://iconape.com/tintas-coral-novo-logo-logo-icon-svg-png.html).
  - Não encontrei o logo completo (com a fita colorida) em vetor, nem no Wikimedia Commons.
- Nomes e valores das cores: páginas do site oficial, incluindo https://www.coral.com.br/pt/cor-do-ano-coral-2026 (Azul Puro) e https://www.coral.com.br/pt/cor-do-ano-2027-da-coral (Pedra Natural). Cor na tela é aproximação; não substitui cartela física.
- O rótulo da lata é uma criação do conceito, não uma embalagem real.
- Modelos (Poly Haven, CC0, https://polyhaven.com): modern_arm_chair_01, modern_coffee_table_01, side_table_01, potted_plant_02, potted_plant_04, ceramic_vase_01, ceramic_vase_02, painted_wooden_nightstand, painted_wooden_bench, planter_box_01, planter_pot_clay.
- Texturas (Poly Haven, CC0): rectangular_parquet, plastered_wall_04, leafy_grass, rectangular_paving. Arquivos originais, sem recompressão.
- Fonte: Nunito (SIL OFL), como aproximação gratuita.
- three.js r160 (MIT), local em `vendor/`.
