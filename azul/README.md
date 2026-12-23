# Azul, conceito imersivo de compra de passagem

Conceito de design, sem vínculo oficial com a Azul. Estático (HTML/CSS/JS + three.js local). Abrir via servidor local, por exemplo `python -m http.server 5174` na pasta pai e acessar `/azul/`.

Fluxo: abertura de 3 s, globo 3D (origem e destino por clique), preço ilustrativo, cabine 3D com assentos, pagamento simulado (sem campo de cartão), bilhete saindo da impressora (PNG local), decolagem cinematográfica e chegada.

## Notas
- Preços e horários são ilustrativos e inventados. Paris, Santiago e Cayenne são destinos de conceito; os demais internacionais constam em fontes públicas sobre a rede da Azul.
- Avião: A320neo modelado em código, pintura conferida em fotos (Wikimedia Commons): parte de cima branca, barriga azul-marinho com filete amarelo e verde, cauda azul com mosaico do Brasil, motores azuis, sharklets. Matrícula PR-YAZ é fictícia. Cores internas da cabine são interpretação.
- Nenhum dado de cartão ou documento é coletado.

## Créditos
- Logo da Azul: Wikimedia Commons, "Logo da Azul Linhas Aéreas Brasileiras.svg" (domínio público; a marca continua protegida).
- Natural Earth (domínio público), via nvkelso/natural-earth-vector: países 50m e estados do Brasil 10m, simplificados em js/geo.json.
- three.js (MIT), pasta vendor.
- Figtree (SIL OFL 1.1).
- Fotos de referência (A320neo PR-YRC, E195-E2, E190, Wikimedia Commons, CC BY/CC BY-SA) usadas só para estudo da pintura, nada redistribuído.

## Imagens de campanha (geradas por IA)
Pasta `img/` (16 imagens WebP, 1280x720): abertura, destinos (Lisboa, Porto, Madri, Buenos Aires, Orlando, Curaçao, Rio, Foz do Iguaçu, praia do Nordeste), cabine, cauda sob céu azul, mar turquesa e reencontros de chegada. Todas geradas com Magnific (plano gratuito, modo automático) a partir de prompts de texto próprios; nenhuma foto de terceiros ou do Instagram da Azul foi usada ou enviada. Pessoas retratadas não existem. As imagens podem ter pequenas imperfeições de IA e a cauda do avião não é o desenho real da Azul. Crédito: imagens geradas por IA via Magnific.
