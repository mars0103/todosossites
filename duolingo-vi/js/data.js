/* Dados do jogo: bairros (idiomas), missões, falas do Duo. A interface é em pt-BR e o idioma ensinado principal é o INGLÊS.
   Tokens japoneses/coreanos: "escrita|romanização". */
window.G = window.G || {};
(function (G) {
  'use strict';

  /* grade 3x3 de células (col,row). Centro = QG do Duo. */
  G.districts = [
    { id: 'es', name: 'LITTLE MADRID', lang: 'Espanhol', code: 'ES', tts: 'es-ES', col: 0, row: 0, c1: '#ff5a36', c2: '#ffc800', neon: '#ff7a45' },
    { id: 'fr', name: 'FRENCHTOWN', lang: 'Francês', code: 'FR', tts: 'fr-FR', col: 1, row: 0, c1: '#6a7bff', c2: '#c3b6ff', neon: '#8d9bff' },
    { id: 'de', name: 'BERLIN BOULEVARD', lang: 'Alemão', code: 'DE', tts: 'de-DE', col: 2, row: 0, c1: '#ffc800', c2: '#ff4b4b', neon: '#ffd84a' },
    { id: 'it', name: 'ROMA HEIGHTS', lang: 'Italiano', code: 'IT', tts: 'it-IT', col: 0, row: 1, c1: '#58cc02', c2: '#ff4b4b', neon: '#89e219' },
    { id: 'hub', name: 'QG DO DUO', lang: 'Quartel-general', code: '', tts: 'pt-BR', col: 1, row: 1, c1: '#ce82ff', c2: '#ff3d9a', neon: '#ff5fc2' },
    { id: 'jp', name: 'TOKYO DRIFT BEACH', lang: 'Japonês', code: 'JP', tts: 'ja-JP', col: 2, row: 1, c1: '#ff6fb5', c2: '#1cb0f6', neon: '#ff7fc0' },
    { id: 'en', name: 'LONDON PIER', lang: 'Inglês', code: 'GB', tts: 'en-US', main: true, col: 0, row: 2, c1: '#ce82ff', c2: '#1cb0f6', neon: '#d99cff' },
    { id: 'kr', name: 'SEOUL STRIP', lang: 'Coreano', code: 'KR', tts: 'ko-KR', col: 1, row: 2, c1: '#1cb0f6', c2: '#ff3d9a', neon: '#3fd0ff' },
    { id: 'shop', name: 'DUO MOTORS', lang: 'Loja', code: '', tts: 'pt-BR', col: 2, row: 2, c1: '#ff9600', c2: '#ffc800', neon: '#ffb02e' }
  ];

  const mc = (q, o, a, say) => ({ t: 'mc', q, o, a, say });
  const bo = (prompt, ans, extra) => ({ t: 'build', dir: 'out', prompt, ans, extra: extra || [] });
  const bi = (prompt, rom, ans, extra, say) => ({ t: 'build', dir: 'in', prompt, rom, ans, extra: extra || [], say: say || prompt });
  const li = (say, ans, extra) => ({ t: 'listen', say, ans, extra: extra || [] });
  const W = s => s.split(' ');

  G.missions = [
    /* ---------- INGLÊS (bairro principal, dificuldade crescente) ---------- */
    {
      id: 'en1', d: 'en', title: 'Pedir comida sem passar vergonha',
      brief: 'Você está num restaurante de London Pier e o garçom só fala inglês. Peça sem apontar para o cardápio e sem gritar "FOOD!".',
      qs: [
        mc('Como se diz “Eu gostaria de um hambúrguer, por favor” em inglês?', ['I would like a burger, please', 'I have a burger, please', 'Me want burger, please'], 0, 'I would like a burger, please'),
        bo('Eu gostaria de água sem gelo.', W('I would like water without ice'), W('with hot')),
        li('Can I see the menu, please?', W('Can I see the menu, please?'), W('bill you')),
        mc('O que significa “Check, please”?', ['A conta, por favor', 'O cardápio, por favor', 'A água, por favor'], 0, 'Check, please'),
        bi('The food is delicious.', null, W('A comida está deliciosa'), W('fria cara'), 'The food is delicious')
      ]
    },
    {
      id: 'en2', d: 'en', title: 'Enfrentar o aeroporto sem perder o voo',
      brief: 'O portão de embarque muda de lugar a cada cinco minutos. Pergunte, entenda e corra (com educação).',
      qs: [
        mc('Como se diz “Onde fica o portão de embarque?” em inglês?', ['Where is the boarding gate?', 'When is the boarding gate?', 'Who is the boarding gate?'], 0, 'Where is the boarding gate?'),
        bo('Eu preciso fazer o check-in.', W('I need to check in'), W('on for')),
        li('Your passport, please.', W('Your passport, please'), W('my here')),
        mc('O que significa “Your flight is delayed”?', ['Seu voo está atrasado', 'Seu voo foi cancelado', 'Seu voo está no horário'], 0, 'Your flight is delayed'),
        bi('Where is my luggage?', null, W('Onde está minha bagagem'), W('quando meu'), 'Where is my luggage?')
      ]
    },
    {
      id: 'en3', d: 'en', title: 'Sobreviver a uma entrevista de emprego',
      brief: 'A vaga é dos sonhos, a gerente é de ferro e a entrevista é em inglês. Respire, sorria e não diga "I am hungry".',
      qs: [
        mc('Como se diz “Prazer em conhecê-lo” em inglês?', ['Nice to meet you', 'Nice to meat you', 'Nice meeting you to'], 0, 'Nice to meet you'),
        bo('Eu tenho cinco anos de experiência.', W('I have five years of experience'), W('am year')),
        li('Tell me about yourself.', W('Tell me about yourself'), W('myself you')),
        mc('O que significa “What are your strengths?”', ['Quais são seus pontos fortes?', 'Quais são seus horários?', 'Qual é o seu salário?'], 0, 'What are your strengths?'),
        bi('I am a fast learner.', null, W('Eu aprendo rápido'), W('devagar muito'), 'I am a fast learner')
      ]
    },
    {
      id: 'en4', d: 'en', title: 'Ir ao médico e à farmácia',
      brief: 'Você acordou com dor de cabeça e a única clínica aberta em London Pier é bilíngue de mentirinha. Explique os sintomas em inglês.',
      qs: [
        mc('Como se diz “Estou com dor de cabeça” em inglês?', ['I have a headache', 'I have a stomachache', 'I have a toothache'], 0, 'I have a headache'),
        bo('Eu preciso de um remédio para tosse.', W('I need some cough medicine'), W('fever my')),
        li('Take two pills a day.', W('Take two pills a day'), W('three week')),
        mc('O que significa “Do you have any allergies?”', ['Você tem alguma alergia?', 'Você tem algum seguro?', 'Você tem algum parente?'], 0, 'Do you have any allergies?'),
        bi('I feel much better today.', null, W('Eu me sinto muito melhor hoje'), W('pior ontem'), 'I feel much better today')
      ]
    },
    {
      id: 'en5', d: 'en', title: 'Bater papo com os vizinhos',
      brief: 'O vizinho de London Pier puxou conversa no elevador. São 14 andares. Não tem como fugir: fale inglês.',
      qs: [
        mc('Como se diz “Faz muito tempo que você mora aqui?” em inglês?', ['Have you lived here for a long time?', 'Are you living here for a long time?', 'Do you lived here for long time?'], 0, 'Have you lived here for a long time?'),
        bo('Eu moro aqui há dois anos.', W('I have lived here for two years'), W('live since')),
        li("It's a beautiful day, isn't it?", W("It's a beautiful day, isn't it?"), W('was nice')),
        mc('O que significa “Would you like to come over for dinner?”', ['Você gostaria de vir jantar na minha casa?', 'Você gostaria de sair para jantar fora?', 'Você gostaria de jantar sozinho?'], 0, 'Would you like to come over for dinner?'),
        bi('Let me know if you need anything.', null, W('Me avise se precisar de alguma coisa'), W('quando nada'), 'Let me know if you need anything.')
      ]
    },
    /* ---------- ESPANHOL ---------- */
    {
      id: 'es1', d: 'es', title: 'Pedir um café sem passar vergonha',
      brief: 'O garçom de Little Madrid olha torto para quem aponta pro cardápio e grita "CAFÉ!". Peça com educação.',
      qs: [
        mc('Como se diz “Um café, por favor” em espanhol?', ['Un café, por favor', 'Una cuenta, por favor', 'Un taxi, por favor'], 0, 'Un café, por favor'),
        bo('Eu quero um café com leite.', W('Quiero un café con leche'), W('agua tengo taza')),
        li('Buenos días, ¿qué desea?', W('Buenos días, ¿qué desea?'), W('tarde noche')),
        mc('O que significa “La cuenta, por favor”?', ['A conta, por favor', 'O cardápio, por favor', 'A água, por favor'], 0, 'La cuenta, por favor'),
        bi('Quiero agua sin gas.', null, W('Eu quero água sem gás'), W('com pão'), 'Quiero agua sin gas')
      ]
    },
    {
      id: 'es2', d: 'es', title: 'Cumprimentar o sogro',
      brief: 'O sogro está na varanda em Little Madrid. Primeira impressão em espanhol: não estrague tudo.',
      qs: [
        mc('Como se diz “Muito prazer” em espanhol?', ['Mucho gusto', 'Hasta luego', 'Lo siento'], 0, 'Mucho gusto'),
        bo('Boa noite, senhor.', W('Buenas noches, señor'), W('días tú')),
        li('Soy el novio de su hija.', W('Soy el novio de su hija'), W('hijo mi')),
        mc('Qual frase quer dizer “A sua casa é muito bonita”?', ['Su casa es muy bonita', 'Su casa es muy pequeña', 'Mi casa es muy grande'], 0, 'Su casa es muy bonita'),
        bi('La comida está muy rica.', null, W('A comida está muito gostosa'), W('fria pouco'), 'La comida está muy rica')
      ]
    },
    /* ---------- FRANCÊS ---------- */
    {
      id: 'fr1', d: 'fr', title: 'Comprar uma baguete sem ser julgado',
      brief: 'A padeira de Frenchtown julga em silêncio. Em francês, o julgamento é mais elegante.',
      qs: [
        mc('Como se diz “Uma baguete, por favor” em francês?', ['Une baguette, s’il vous plaît', 'Un croissant, merci', 'Une table, bonjour'], 0, 'Une baguette, s’il vous plaît'),
        bo('Eu gostaria de dois croissants.', W('Je voudrais deux croissants'), W('trois un merci')),
        li('Bonjour, je voudrais une baguette.', W('Bonjour, je voudrais une baguette'), W('merci pain')),
        mc('O que significa “Combien ça coûte ?”', ['Quanto custa?', 'Onde fica?', 'Que horas são?'], 0, 'Combien ça coûte ?'),
        bi('Je prends le pain.', null, W('Eu levo o pão'), W('bebo vinho'), 'Je prends le pain')
      ]
    },
    {
      id: 'fr2', d: 'fr', title: 'Fugir do taxista',
      brief: 'Você entrou no táxi errado em Frenchtown. Dê instruções em francês e escape com dignidade.',
      qs: [
        mc('Como se diz “Pare aqui, por favor” em francês?', ['Arrêtez-vous ici, s’il vous plaît', 'Allez tout droit', 'Tournez à gauche'], 0, 'Arrêtez-vous ici, s’il vous plaît'),
        bo('Eu estou perdido.', W('Je suis perdu'), W('ai êtes')),
        li('Où est la gare ?', W('Où est la gare'), W('le Paris')),
        mc('O que significa “Tournez à gauche”?', ['Vire à esquerda', 'Vire à direita', 'Siga em frente'], 0, 'Tournez à gauche'),
        bi('Le taxi est trop cher.', null, W('O táxi é caro demais'), W('barato está'), 'Le taxi est trop cher')
      ]
    },
    /* ---------- ALEMÃO ---------- */
    {
      id: 'de1', d: 'de', title: 'Pedir uma salsicha em Berlim',
      brief: 'A barraca da Berlin Boulevard só atende quem pede em alemão. A fila anda. A fila sempre anda.',
      qs: [
        mc('Como se diz “Uma cerveja, por favor” em alemão?', ['Ein Bier, bitte', 'Ein Brot, danke', 'Eine Wurst, tschüss'], 0, 'Ein Bier, bitte'),
        bo('Eu gostaria de uma salsicha.', W('Ich möchte eine Wurst'), W('einen habe Brot')),
        li('Guten Tag, ich möchte ein Brot.', W('Guten Tag, ich möchte ein Brot'), W('Wurst Morgen')),
        mc('O que significa “Wie viel kostet das?”', ['Quanto custa isso?', 'Onde fica isso?', 'Quem é isso?'], 0, 'Wie viel kostet das?'),
        bi('Das Essen ist sehr gut.', null, W('A comida é muito boa'), W('ruim o'), 'Das Essen ist sehr gut')
      ]
    },
    {
      id: 'de2', d: 'de', title: 'Pegar o metrô sem se perder',
      brief: 'O metrô de Berlin Boulevard é pontual. Você, não. Pergunte o caminho em alemão.',
      qs: [
        mc('“Entschuldigung” significa:', ['Com licença / desculpe', 'Obrigado', 'Bom dia'], 0, 'Entschuldigung'),
        bo('Onde fica a estação?', W('Wo ist der Bahnhof'), W('die Haus ich')),
        li('Ich komme aus Brasilien.', W('Ich komme aus Brasilien'), W('bin nach')),
        mc('Como se diz “Eu não entendo” em alemão?', ['Ich verstehe nicht', 'Ich weiß nicht', 'Ich habe Hunger'], 0, 'Ich verstehe nicht'),
        bi('Der Zug kommt gleich.', null, W('O trem chega logo'), W('partiu ontem'), 'Der Zug kommt gleich')
      ]
    },
    /* ---------- ITALIANO ---------- */
    {
      id: 'it1', d: 'it', title: 'Pedir uma pizza de verdade',
      brief: 'Na Roma Heights, pizza com abacaxi é crime. Pedir certo é o seu álibi.',
      qs: [
        mc('Como se diz “Uma pizza, por favor” em italiano?', ['Una pizza, per favore', 'Un caffè, grazie', 'Il conto, ciao'], 0, 'Una pizza, per favore'),
        bo('Eu gostaria de uma pizza margherita.', W('Vorrei una pizza margherita'), W('un bianca due')),
        li('Un tavolo per due, per favore.', W('Un tavolo per due, per favore'), W('tre sono')),
        mc('O que significa “Il conto, per favore”?', ['A conta, por favor', 'O cardápio, por favor', 'A pizza, por favor'], 0, 'Il conto, per favore'),
        bi('Il gelato è molto buono.', null, W('O sorvete é muito bom'), W('quente a'), 'Il gelato è molto buono')
      ]
    },
    {
      id: 'it2', d: 'it', title: 'Conversar com o nonno na praça',
      brief: 'O nonno de Roma Heights adora conversar. Ele só fala italiano. E fala muito.',
      qs: [
        mc('“Dov’è il Colosseo?” significa:', ['Onde fica o Coliseu?', 'Quando abre o Coliseu?', 'Quanto custa o Coliseu?'], 0, 'Dov’è il Colosseo?'),
        bo('Eu moro em Roma.', W('Io abito a Roma'), W('sono ho')),
        li('Mi chiamo Luca.', W('Mi chiamo Luca'), W('Sono chiami')),
        mc('Como se diz “Eu não falo italiano” em italiano?', ['Non parlo italiano', 'Non capisco la pizza', 'Parlo molto italiano'], 0, 'Non parlo italiano'),
        bi('Ho molta fame.', null, W('Eu estou com muita fome'), W('sede pouca'), 'Ho molta fame')
      ]
    },
    /* ---------- JAPONÊS ---------- */
    {
      id: 'jp1', d: 'jp', title: 'Pedir ramen sem passar fome',
      brief: 'O chef de Tokyo Drift Beach só entende japonês. Seu estômago só entende ramen.',
      qs: [
        mc('Como se diz “Olá” em japonês?', ['こんにちは (konnichiwa)', 'さようなら (sayōnara)', 'ありがとう (arigatō)'], 0, 'こんにちは'),
        bo('Ramen, por favor.', ['ラーメン|rāmen', 'を|o', 'ください|kudasai'], ['が|ga', 'です|desu']),
        li('これはおいしいです。', ['これ|kore', 'は|wa', 'おいしい|oishii', 'です|desu'], ['を|o', 'みず|mizu']),
        mc('O que significa “ありがとう” (arigatō)?', ['Obrigado', 'Desculpe', 'Tchau'], 0, 'ありがとう'),
        bi('みずをください。', 'mizu o kudasai', W('Água por favor'), W('chá obrigado'), 'みずをください')
      ]
    },
    {
      id: 'jp2', d: 'jp', title: 'Chegar na praia a tempo',
      brief: 'A maré de Tokyo Drift Beach não espera ninguém. Aprenda o básico antes de ela subir.',
      qs: [
        mc('“うみ” (umi) significa:', ['Mar', 'Montanha', 'Carro'], 0, 'うみ'),
        bo('Eu vou à praia.', ['わたし|watashi', 'は|wa', 'うみ|umi', 'に|ni', 'いきます|ikimasu'], ['を|o', 'たべます|tabemasu']),
        li('おはようございます。', ['おはよう|ohayō', 'ございます|gozaimasu'], ['こんばんは|konbanwa']),
        mc('Como se diz “Eu gosto de sushi” em japonês?', ['すしがすきです (sushi ga suki desu)', 'すしをたべません (sushi o tabemasen)', 'すしはあついです (sushi wa atsui desu)'], 0, 'すしがすきです'),
        bi('これはいくらですか。', 'kore wa ikura desu ka', W('Quanto custa isto'), W('onde está'), 'これはいくらですか')
      ]
    },
    /* ---------- COREANO ---------- */
    {
      id: 'kr1', d: 'kr', title: 'Pedir kimchi na Seoul Strip',
      brief: 'O dono da barraquinha na Seoul Strip só aceita pedidos em coreano. Hangul é mais fácil do que parece.',
      qs: [
        mc('Como se diz “Olá” em coreano?', ['안녕하세요 (annyeonghaseyo)', '감사합니다 (gamsahamnida)', '안녕히 가세요 (annyeonghi gaseyo)'], 0, '안녕하세요'),
        bo('Água, por favor.', ['물|mul', '주세요|juseyo'], ['밥|bap', '감사합니다|gamsahamnida']),
        li('김치 주세요.', ['김치|gimchi', '주세요|juseyo'], ['물|mul']),
        mc('“맛있어요” (masisseoyo) significa:', ['É gostoso', 'É caro', 'É longe'], 0, '맛있어요'),
        bi('저는 브라질 사람이에요.', 'jeoneun beurajil saramieyo', W('Eu sou brasileiro'), W('coreano você'), '저는 브라질 사람이에요')
      ]
    },
    {
      id: 'kr2', d: 'kr', title: 'Sobreviver ao karaokê',
      brief: 'Te chamaram para o karaokê da Seoul Strip. Vai ter que falar coreano antes de cantar.',
      qs: [
        mc('“고마워요” (gomawoyo) significa:', ['Obrigado', 'Desculpe', 'Tchau'], 0, '고마워요'),
        bo('Eu gosto de música.', ['저는|jeoneun', '음악을|eumageul', '좋아해요|joahaeyo'], ['영화를|yeonghwareul', '싫어해요|sireohaeyo']),
        li('안녕히 계세요.', ['안녕히|annyeonghi', '계세요|gyeseyo'], ['가세요|gaseyo']),
        mc('Como se diz “Eu amo você” em coreano?', ['사랑해요 (saranghaeyo)', '미안해요 (mianhaeyo)', '배고파요 (baegopayo)'], 0, '사랑해요'),
        bi('화장실이 어디예요?', 'hwajangsiri eodiyeyo', W('Onde fica o banheiro'), W('quando quanto'), '화장실이 어디예요')
      ]
    }
  ];

  /* mensagens do Duo por nível de procurado (0..5) */
  G.wantedMsgs = {
    0: ['Você despistou a coruja… por hoje.', 'Ofensiva em dia. Eu estou de olho mesmo assim.', 'Tudo tranquilo. Aproveite enquanto dura.'],
    1: ['Só um lembrete amigável.', 'Oi! Sentimos sua falta. Eu mais que todos.', 'Um dia sem estudar. Eu não esqueci.'],
    2: ['Notificação enviada. Pro seu celular. E pro seu tablet.', 'Já são 2 dias. A coruja anotou.', 'Mandei outro lembrete. Esse com carinha triste.'],
    3: ['Liguei pra sua mãe.', 'Sua mãe disse que você vai estudar hoje.', 'Eu e sua mãe combinamos tudo.'],
    4: ['Tô na sua janela (de apps).', 'Tô vendo seu app fechado daqui.', 'A coruja está no seu fone, no seu relógio e na sua geladeira.'],
    5: ['ELE ESTÁ AQUI.', 'Você perdeu a ofensiva. Eu sei onde você mora.', 'Não adianta correr. Eu tenho asas.']
  };
  G.wantedTitle = ['TRANQUILO', 'LEMBRETE AMIGÁVEL', 'NOTIFICAÇÃO', 'LIGUEI PRA SUA MÃE', 'NA SUA JANELA', 'ELE ESTÁ AQUI'];

  G.okLines = ['Muito bem!', 'Isso aí!', 'Perfeito!', 'Mandou bem!', 'Sensacional!', 'Boa, aprendiz!', 'Nem a coruja acredita!'];
  G.badLines = ['Quase. A coruja viu.', 'Hm. Respira e tenta de novo.', 'Errou. Eu anotei.', 'Essa doeu mais em mim que em você.', 'A coruja está decepcionada. Só um pouquinho.'];
  G.failLines = ['Você perdeu todos os corações.', 'Sem corações. Mas a coruja ainda acredita em você.'];

  G.shopItems = [
    { id: 'shield', name: 'Escudo de ofensiva', desc: 'Protege 1 dia pulado. A coruja respeita o escudo (de má vontade).', price: 300 },
    { id: 'heart', name: 'Coração dourado', desc: 'Sua próxima missão começa com 6 corações.', price: 150 },
    { id: 'gold', name: 'Carro dourado', desc: 'Só estética. O Duo aprova, o bolso reclama.', price: 800 }
  ];
})(window.G);
