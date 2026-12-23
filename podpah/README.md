# Podpah, o estúdio (conceito)

Conceito de design, sem vínculo oficial com o Podpah. Só desktop. Não publicado.

Abrir: http://localhost:5174/podpah/ (servidor na pasta `D:\sites`).

## Páginas
- `index.html`: site institucional (splash de 3 s, botão "Entrar no estúdio", sobre, quadros, episódios, agenda, UNICEF, canais).
  Estilo em `css/inst.css`, comportamento em `js/inst.js`.
- `estudio.html`: o estúdio 3D, com o botão "Voltar ao site".

Os dois leem o mesmo `js/data.js`. Os textos da seção Sobre e do UNICEF estão direto no `index.html`.
Os números do Instagram (9,1 mi e 10.403) são os do print do perfil e não se atualizam.

## Navegação no estúdio
Clique nos objetos ou no menu: telão (agenda), cadeira livre (próximos convidados), microfones e fones (episódios no telão),
celular (vídeos verticais), estante (quadros), fitas (parceiros e canais). "Ficar no ar" apaga a luz, acende as softboxes
e, parado na visão geral, troca de câmera sozinho. Atalhos: 1 a 7, L (no ar), Esc (estúdio).

## Editar o conteúdo: `js/data.js`
- **Agenda:** um item por programa em `AGENDA.itens` (`data`, `hora`, `nome`, `quadro`, `foto`).
  A foto é um PNG em `assets/img` (proporção perto de 2:1). O telão mostra uma coluna por data e comporta até dois programas por dia.
- **Hoje:** `AGENDA.hoje: 'auto'` usa a data do computador; fora da semana cadastrada, usa `reserva`.
- **Episódios e Shorts:** `EPISODIOS` e `SHORTS`, com o ID do YouTube. A lista é fixa, não se atualiza sozinha.
- **Reels do Instagram:** cole os links em `REELS_INSTAGRAM` (entram no começo do feed do celular).
- **Links:** `LINKS`.

## Créditos e origem
- Logo, mascote, logos dos quadros e fotos dos convidados: recortes das imagens de referência (card da agenda, perfil e foto do estúdio),
  ampliados. Não são arquivos oficiais em alta; para trocar, substitua os PNGs em `assets/img` mantendo os nomes.
  Marcas e imagens pertencem aos respectivos donos.
- Vídeos e miniaturas: player e servidor de imagens do YouTube, canal Podpah TV.
- Texturas: [Poly Haven](https://polyhaven.com), CC0 (`oak_veneer_01`, `wood_floor`, `wood_table_001`, `concrete_wall_008`).
- Fontes: Barlow e Barlow Condensed, SIL OFL.
- three.js, licença MIT (copiado em `vendor`).
- Estúdio 3D modelado em código a partir das fotos.
