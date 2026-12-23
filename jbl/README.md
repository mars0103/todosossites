# JBL PartyBox 710, site conceito

Conceito de design, sem vínculo oficial com a JBL. Não publicar como material oficial.

Abrir em `http://localhost:5174/jbl/` (servidor: `python -m http.server 5174` dentro de `D:\sites`). Só desktop. A caixa fica sempre no centro (calculado pela silhueta do modelo) e os textos nos cantos inferiores. Prints de verificação em `prints/`.

Atalhos: espaço toca e pausa (depois do primeiro play), M liga e desliga o mudo.

## Arquivos

- `js/audio.js`: três faixas originais sintetizadas em WebAudio (Paredão, Subsolo, Pista Acesa), arquivo local e análise do som.
- `js/scene.js`: modelo, excursão dos cones no shader, luzes, ondas, partículas e bloom.
- `js/main.js`: interface, tremor, câmera no scroll.
- `models/jbl_partybox_710.glb`: cópia do arquivo original, sem alterações.

## Créditos e fontes

- Modelo 3D: "JBL Partybox 710", de polyman, CC BY 4.0, https://sketchfab.com/3d-models/jbl-partybox-710-9c7467268bf34ada8e57429736dfba19 (a atribuição precisa continuar visível). Materiais e animação ajustados em tempo de execução.
- Logo: https://commons.wikimedia.org/wiki/File:JBL_logo.svg (domínio público por ser texto e formas simples; continua sendo marca registrada). `assets/jbl-logo.svg` usa os traçados originais do quadro laranja, sem a assinatura HARMAN.
- Cor: #FF3300, a mesma desse vetor. Não encontrei manual de marca oficial.
- Tipografia: Montserrat (SIL OFL), como aproximação gratuita.
- Especificações:
  - https://soundmavericks.com/jbl-partybox-710-review/ (800 W RMS, falantes, 35 Hz a 20 kHz, Bluetooth 5.1, entradas, USB, TWS, IPX4, peso, medidas, sem bateria)
  - https://www.lbtechreviews.com/test/speakers/jbl-partybox-710 (tweeters, app, sem bateria)
  - Fichas da JBL vistas só pelo resumo da busca, porque o site recusou o acesso automatizado (800 W RMS IEC 60268, IPX4): https://de.jbl.com/on/demandware.static/-/Sites-masterCatalog_Harman/default/dwbab26629/pdfs/JBL_PartyBox_710_SpecSheet_German.pdf
- Bibliotecas locais: three.js r160 (MIT), Lenis (MIT).
