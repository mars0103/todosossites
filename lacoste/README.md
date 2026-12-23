# Lacoste, a arara L.12.12 (site conceito)

Conceito de design, sem vínculo oficial com a Lacoste. Não publicar como material oficial.

Abrir em `http://localhost:5174/lacoste/` (servidor: `python -m http.server 5174` dentro de `D:\sites`). Só desktop.

## Como é feito

- Código-fonte em `D:\sites\_build_lacoste` (React, TypeScript, Tailwind v4, Vite). `npx vite build` gera o site direto nesta pasta.
- Efeito da arara: componente `product-rail-gallery.tsx` (física dos cabides, hover que vira a peça, arrastar, modal com giro de frente e costas). Foram removidas só as ilustrações vetoriais de reserva, porque todas as peças usam foto.
- Polos: geradas com IA (Magnific) em três ângulos (frente, costas e lado), recortadas, alinhadas no mesmo canvas 800x940 e recoloridas em 10 cores com o script `D:\sites\_tools\lc-polos.py`. Não são fotos do lacoste.com: o site bloqueia download automático (403) e a opção foi descartada.
- Crocodilo: logo vetorial baixada de https://cdn.worldvectorlogo.com/logos/lacoste-1.svg (marca registrada da Lacoste, uso só como conceito) e aplicada por cima do peito em todas as polos.
- Nome L.12.12 (L de Lacoste, 1 petit piqué, 2 manga curta, 12 amostras): conforme a descrição da página da Lacoste vista pelo resultado de busca, não conferida na íntegra.
- Fonte: Inter (SIL OFL, via @fontsource).
- A primeira tentativa, em 3D, ficou guardada em `D:\sites\_raw\lacoste-3d-descartado`.
