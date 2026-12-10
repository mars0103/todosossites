import io
p = r'D:\sites\cityarcade\index.html'
s = io.open(p, encoding='utf8').read()
R = [
('<title>City Arcade — Future of Living</title>', '<title>City Arcade — O Futuro do Morar</title>'),
('>HOME</a><i></i>', '>INÍCIO</a><i></i>'),
('>PROPERTIES</a><i></i>', '>IMÓVEIS</a><i></i>'),
('>BUY</a><i></i>', '>COMPRAR</a><i></i>'),
('>RENT</a><i></i>', '>ALUGAR</a><i></i>'),
('>FIND AGENT</a><i></i>', '>AGENTES</a><i></i>'),
('>CONTACT</a>\n  </nav>', '>CONTATO</a>\n  </nav>'),
('</svg>SIGN IN</a>', '</svg>ENTRAR</a>'),
('<a href="#home">HOME</a><a href="#imoveis">PROPERTIES</a><a href="#configurador">BUY</a><a href="#why">RENT</a><a href="#faq">FIND AGENT</a><a href="#contact">CONTACT</a>',
 '<a href="#home">INÍCIO</a><a href="#imoveis">IMÓVEIS</a><a href="#configurador">COMPRAR</a><a href="#why">ALUGAR</a><a href="#faq">AGENTES</a><a href="#contact">CONTATO</a>'),
('BEST REAL ESTATE AGENCY', 'MELHOR IMOBILIÁRIA'),
('FIND YOUR DREAM HOME, EXPLORE PREMIUM PROPERTIES, AND INVEST WITH CONFIDENCE THROUGH CITY ARCADE. YOUR TRUSTED PARTNER IN MODERN REAL ESTATE.',
 'ENCONTRE A CASA DOS SONHOS, EXPLORE IMÓVEIS PREMIUM E INVISTA COM CONFIANÇA COM A CITY ARCADE. SEU PARCEIRO NO MERCADO IMOBILIÁRIO MODERNO.'),
('HAPPY CLIENTS', 'CLIENTES FELIZES'), ('PROPERTIES SOLD', 'IMÓVEIS VENDIDOS'), ('CITIES COVERED', 'CIDADES ATENDIDAS'),
('FUTURE OF LIVING<br>WITH CITY ARCADE', 'O FUTURO DO MORAR<br>COM A CITY ARCADE'),
('A MODERN REAL ESTATE PLATFORM,', 'UMA PLATAFORMA IMOBILIÁRIA MODERNA,'),
('CITY ARCADE INCORPORATES', 'A CITY ARCADE REÚNE'),
('ADVANCED DIGITAL TOOLS AND', 'FERRAMENTAS DIGITAIS AVANÇADAS E'),
('>TRUSTED<', '>CONFIÁVEL<'),
('LOCAL EXPERTISE', 'EXPERIÊNCIA LOCAL'),
('INSTANT<br>PROPERTY SEARCH', 'BUSCA<br>INSTANTÂNEA'),
('DISCOVER HOMES AND APARTMENTS WITH JUST A FEW CLICKS', 'DESCUBRA CASAS E APARTAMENTOS COM POUCOS CLIQUES'),
('VERIFIED<br>PRO LISTINGS', 'ANÚNCIOS<br>VERIFICADOS'),
('100% VERIFIED AND UPDATED PROPERTY DETAILS', 'DADOS 100% VERIFICADOS E ATUALIZADOS'),
('SMART<br>INVESTING INSIGHTS', 'INVESTIMENTO<br>INTELIGENTE'),
('PERSONALIZED RECOMMENDATIONS TO GROW YOUR WEALTH', 'RECOMENDAÇÕES PERSONALIZADAS PARA FAZER SEU PATRIMÔNIO CRESCER'),
('REAL TIME<br>PROPERTY UPDATES', 'NOVIDADES<br>EM TEMPO REAL'),
('GET INSTANT ALERTS ON NEW LISTINGS AND PRICE CHANGES', 'RECEBA ALERTAS DE NOVOS IMÓVEIS E MUDANÇAS DE PREÇO'),
('MONO / 360&deg;', 'P&amp;B / 360&deg;'),
('>WHY<br>CITYARCEDE?<', '>POR QUE<br>CITY ARCADE?<'),
('>WHY CHOOSE US<', '>POR QUE ESCOLHER<'),
('STAY UPDATED WITH PROPERTY VALUATIONS &amp; TRENDS', 'FIQUE POR DENTRO DE AVALIAÇÕES E TENDÊNCIAS DO MERCADO'),
('05 / PROPERTIES', '05 / IMÓVEIS'),
('07 / CLIENTS', '07 / CLIENTES'),
('09 / CONTACT', '09 / CONTATO'),
('>BOOK A<br>VIEWING<', '>AGENDE UMA<br>VISITA<'),
('<span class="mono">TIPO</span>', '<span class="mono">TIPO</span>'),
('>SIGN IN<', '>ENTRAR<'),
]
for a, b in R:
    if a not in s:
        print('FALTA:', a[:50])
    s = s.replace(a, b)
s = s.replace('<html lang="pt-BR">', '<html lang="pt-BR">')
io.open(p, 'w', encoding='utf8').write(s)
