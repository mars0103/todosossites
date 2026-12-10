/* Conteúdo do conceito. Fatos conferidos em páginas oficiais (gov.br / servicos.gov.br) em 28/11/2026.
   Onde não houve confirmação, o texto diz "confira". Nenhum dado pessoal real. */
(function (root) {
  const CONF = '28/11/2026';
  const SERVICES = [
    {
      id: 'passaporte', nome: 'Passaporte', icon: 'plane', orgao: 'Polícia Federal',
      oque: 'Documento para viajar ao exterior. O pedido começa na internet e termina em um posto da Polícia Federal.',
      oqueS: 'É o documento para viajar para outro país. Você preenche na internet, paga e vai a um posto da Polícia Federal tirar foto e digitais.',
      quem: 'Quem está no Brasil e cumpre os requisitos legais (brasileiros e estrangeiros têm listas diferentes). A presença é obrigatória, inclusive para menores de 18 anos.',
      quemS: 'Qualquer pessoa que esteja no Brasil e cumpra as regras. Criança também precisa ir ao posto.',
      custo: 'R$ 257,25', custoNota: 'Taxa comum. Urgência: R$ 334,42. Passaporte válido perdido: R$ 514,50.',
      demora: '6 a 10 dias úteis', demoraNota: 'Depois do atendimento. O agendamento pode levar de 1 a 15 dias úteis.',
      docs: [
        { t: 'Documentos originais da lista oficial da Polícia Federal', n: 'A lista muda conforme idade e nacionalidade. Abra a "lista geral" na página oficial.' },
        { t: 'Comprovante de pagamento da taxa', n: 'Pix, cartão de crédito ou boleto. No Pix a compensação é imediata.' },
        { t: 'Documento de identificação pessoal para retirar', n: 'Menores de 16 anos vão com responsável legal.' }
      ],
      passos: [
        { t: 'Preencha o formulário online', d: 'No portal da Polícia Federal. Campos em branco ou dados falsos atrasam e podem ser crime.', s: 'Preencha o pedido na internet, com atenção. Dados errados atrasam.', q: 'até 10 min' },
        { t: 'Pague a taxa', d: 'A guia é gerada ao final do formulário.', s: 'Pague a taxa pelo Pix, cartão ou boleto.', q: '24 a 72 h' },
        { t: 'Agende o atendimento', d: 'Só depois que o pagamento for compensado.', s: 'Escolha dia e posto da Polícia Federal.', q: '1 a 15 dias úteis' },
        { t: 'Vá ao posto com os originais', d: 'Coleta de impressões digitais e foto. Informam o prazo de entrega.', s: 'Leve os documentos originais. Tiram foto e digitais na hora.', q: '5 a 20 min' },
        { t: 'Acompanhe o andamento online', d: 'Só retire quando a consulta indicar que está disponível.', s: 'Veja no site quando ficar pronto.', q: '6 a 10 dias úteis' },
        { t: 'Retire no mesmo posto', d: 'Menores de 12 anos não precisam comparecer. O passaporte é cancelado se não for retirado em 90 dias corridos, sem reembolso.', s: 'Busque em até 90 dias, senão cancela e a taxa não volta.', q: '2 a 5 min' }
      ],
      onde: { online: 'Formulário, pagamento, agendamento e consulta, no portal da Polícia Federal.', presencial: 'Obrigatório: atendimento em uma unidade da Polícia Federal (biometria).' },
      faq: [
        { q: 'Dá para fazer tudo pela internet?', a: 'Não. O formulário, o pagamento, o agendamento e a consulta são online, mas o atendimento presencial é obrigatório.' },
        { q: 'Por quanto tempo o passaporte vale?', a: 'Maiores de 18 anos: 10 anos. De 4 a 18 anos: 5 anos. Para crianças menores, a validade é de 1 a 4 anos, conforme a idade.' },
        { q: 'E se eu esquecer de retirar?', a: 'O passaporte é cancelado se não for retirado em 90 dias corridos e a taxa não é devolvida.' },
        { q: 'Existe telefone da Polícia Federal para este serviço?', a: 'A página oficial informa que não há call center nem telefone para este serviço. Use as dúvidas frequentes do portal.' },
        { q: 'Perdi um passaporte que ainda era válido. Muda alguma coisa?', a: 'Sim. A taxa fica R$ 514,50 (taxa comum mais adicional), segundo a página oficial.' }
      ],
      url: 'https://www.gov.br/pt-br/servicos/obter-passaporte-comum-para-brasileiro', fonte: 'gov.br/servicos: Obter passaporte (Polícia Federal)',
      kw: ['passaporte', 'pasaporte', 'viajar para fora', 'viajar exterior', 'viagem internacional', 'tirar passaporte', 'policia federal', 'pf', 'renovar passaporte', 'passaporte vencido', 'passaporte crianca', 'passaporte bebe', 'viajar para o exterior', 'documento de viagem']
    },
    {
      id: 'cnh', nome: 'CNH: digital, renovação e 2ª via', icon: 'car', orgao: 'Senatran e Detran do seu estado',
      oque: 'A versão digital da CNH tem a mesma validade jurídica da física e fica no app CNH do Brasil. Renovação e 2ª via são tratadas pelo Detran do seu estado.',
      oqueS: 'Você pode ter a habilitação no celular, com o mesmo valor do papel. Para renovar ou pedir outra via, é no Detran do seu estado.',
      quem: 'Para a CNH Digital: quem tem CNH válida com QR Code (emitida a partir de maio de 2017) e conta gov.br nível prata ou ouro.',
      quemS: 'Quem tem habilitação válida com QR Code atrás e uma conta gov.br prata ou ouro.',
      custo: 'Digital: grátis', custoNota: 'Renovação e 2ª via têm taxas do Detran do seu estado. Elas variam: confira no Detran.',
      demora: 'Digital: na hora', demoraNota: 'A página oficial descreve cada etapa como atendimento imediato. Renovação e 2ª via variam por estado.',
      docs: [
        { t: 'CNH válida com QR Code no verso', n: 'Emitida a partir de maio de 2017. Se for mais antiga, procure o Detran.' },
        { t: 'Conta gov.br nível prata ou ouro', n: 'O nível aparece no app gov.br.' },
        { t: 'Celular com o app CNH do Brasil e câmera', n: 'A câmera lê o QR Code e tira uma foto.' },
        { t: 'Celular, e-mail e CEP atualizados no Detran', n: 'Só se aparecer erro ao gerar: às vezes isso resolve.' }
      ],
      passos: [
        { t: 'Instale o app CNH do Brasil', d: 'Disponível na App Store e no Google Play.', s: 'Baixe o aplicativo no seu celular.', q: 'na hora' },
        { t: 'Entre com o login gov.br', d: 'É o mesmo Login Único do gov.br.', s: 'Entre com a sua conta gov.br.', q: 'na hora' },
        { t: 'Gere a CNH Digital', d: 'Aponte a câmera para o QR Code do verso da carteira e tire uma foto. O app compara com a foto do Detran e pede o CEP cadastrado.', s: 'Aponte a câmera para o quadradinho (QR Code) atrás da carteira e tire uma selfie.', q: 'na hora' }
      ],
      onde: { online: 'CNH Digital pelo app CNH do Brasil. Renovação e 2ª via: Detran do seu estado (muitos têm serviço online).', presencial: 'Detran do seu estado, quando o serviço online não está disponível ou a CNH não tem QR Code.' },
      faq: [
        { q: 'Perdi minha CNH. Qual é o caminho?', a: 'A 2ª via é para CNH ainda dentro da validade e é pedida no Detran do seu estado. Se já venceu, o caminho costuma ser renovar. Confirme no seu Detran.' },
        { q: 'A CNH Digital vale como a de papel?', a: 'Sim. A página oficial informa que tem a mesma validade jurídica do documento físico em todo o país.' },
        { q: 'Minha CNH é antiga e não tem QR Code.', a: 'Segundo a Senatran, é preciso renovar ou pedir nova via no Detran para obter a versão digital.' },
        { q: 'Dá erro ao gerar a CNH Digital.', a: 'Procure o Detran onde sua carteira foi feita. Atualizar celular, e-mail e CEP lá pode resolver.' },
        { q: 'As regras de renovação mudaram?', a: 'Alguns estados passaram a aplicar renovação automática para o "bom condutor". Confira as regras atuais no Detran ou no app CNH do Brasil.' }
      ],
      url: 'https://www.gov.br/pt-br/servicos/emitir-a-carteira-nacional-de-habilitacao-digital-cnh-e', fonte: 'gov.br/servicos: Emitir a CNH Digital (Senatran)',
      extra: { label: 'Portal de Serviços da Senatran', url: 'https://portalservicos.senatran.serpro.gov.br/' },
      kw: ['cnh', 'carteira de motorista', 'carteira de habilitacao', 'habilitacao', 'perdi minha cnh', 'perdi a carteira de motorista', 'segunda via cnh', '2 via cnh', 'cnh vencida', 'cnh vencendo', 'renovar cnh', 'detran', 'cnh digital', 'carta de motorista', 'carteira de carro', 'dirigir']
    },
    {
      id: 'ctps', nome: 'Carteira de Trabalho Digital', icon: 'briefcase', orgao: 'Ministério do Trabalho e Emprego',
      oque: 'Documento que registra sua vida profissional. Hoje é emitida em formato digital: quem tem CPF só precisa ativar no app ou na web.',
      oqueS: 'É a "carteira assinada", agora no celular. Se você tem CPF, ela já existe: é só ativar.',
      quem: 'Qualquer pessoa inscrita no CPF.', quemS: 'Qualquer pessoa que tenha CPF.',
      custo: 'Grátis', custoNota: 'O serviço é gratuito para o cidadão.',
      demora: 'Sem estimativa oficial', demoraNota: 'A ativação é feita online. Para tempo de espera, confira a página oficial.',
      docs: [
        { t: 'CPF', n: '' },
        { t: 'Conta gov.br', n: 'Pode ser criada na hora, no app ou no site.' },
        { t: 'Celular com o app Carteira de Trabalho Digital', n: 'Ou acesso pela web, no portal do Ministério.' },
        { t: 'Carteira de Trabalho de papel (se tiver)', n: 'Guarde: ela continua comprovando vínculos antigos.' }
      ],
      passos: [
        { t: 'Abra o app ou o portal', d: 'App Carteira de Trabalho Digital ou site servicos.mte.gov.br.', s: 'Baixe o app ou entre no site do Ministério.', q: '' },
        { t: 'Entre com a conta gov.br', d: 'É o login único do governo.', s: 'Faça login com sua conta gov.br.', q: '' },
        { t: 'Escolha "obter" e depois "solicitar"', d: 'Conclua a verificação de identidade se o sistema pedir.', s: 'Siga os botões na tela e confirme que é você.', q: '' },
        { t: 'Confira seus vínculos e dados', d: 'Veja se os contratos anotados estão corretos.', s: 'Olhe se os empregos que aparecem estão certos.', q: '' }
      ],
      onde: { online: 'App Carteira de Trabalho Digital ou web (servicos.mte.gov.br).', presencial: 'Excepcionalmente a carteira física, para anotar vínculos anteriores ao modelo digital.' },
      faq: [
        { q: 'Preciso emitir uma carteira nova?', a: 'Segundo o Ministério, a carteira digital já está emitida para quem tem CPF. É preciso habilitar no app ou na web.' },
        { q: 'Posso jogar fora a carteira de papel?', a: 'Não. Ela continua sendo comprovante de vínculos antigos.' },
        { q: 'Dá para usar para outros serviços?', a: 'Sim: o app também é um dos canais para pedir e acompanhar o seguro-desemprego.' }
      ],
      url: 'https://www.gov.br/pt-br/servicos/obter-a-carteira-de-trabalho', fonte: 'gov.br/servicos: Obter a Carteira de Trabalho',
      kw: ['carteira de trabalho', 'carteira de trabalho digital', 'ctps', 'carteira assinada', 'ctps digital', 'vinculo de trabalho', 'meus empregos', 'tempo de servico', 'carteira profissional']
    },
    {
      id: 'seguro', nome: 'Seguro-desemprego', icon: 'umbrella', orgao: 'Ministério do Trabalho e Emprego',
      oque: 'Ajuda financeira temporária para quem foi demitido sem justa causa.',
      oqueS: 'É um dinheiro por alguns meses para quem foi mandado embora sem justa causa.',
      quem: 'Trabalhador formal demitido sem justa causa, sem renda própria suficiente e com salários recebidos em pelo menos 12 dos últimos 18 meses (primeira solicitação). Outras solicitações têm outras regras: confira.',
      quemS: 'Quem tinha carteira assinada, foi demitido sem justa causa e trabalhou tempo suficiente. Para empregado doméstico o caminho é diferente.',
      custo: 'Grátis', custoNota: 'O pedido não tem custo.',
      demora: '31 a 60 dias', demoraNota: 'Estimativa do catálogo oficial de serviços (dias corridos). O pedido em si leva até 5 minutos. Confira no gov.br.',
      docs: [
        { t: 'Requerimento do Seguro-Desemprego', n: 'O empregador entrega junto com a demissão.' },
        { t: 'CPF', n: '' },
        { t: 'Conta gov.br', n: 'Para entrar nos canais digitais.' }
      ],
      passos: [
        { t: 'Guarde o requerimento que a empresa entregou', d: 'Ele traz o número de dez dígitos usado no pedido.', s: 'Guarde o papel da demissão. Você vai precisar dele.', q: 'no dia' },
        { t: 'Faça o pedido no prazo', d: 'Segundo a página do gov.br, do 7º ao 120º dia depois da demissão. Confira o seu caso.', s: 'Peça a partir do 7º dia e antes de acabar o 120º.', q: 'até 5 min' },
        { t: 'Acompanhe a liberação', d: 'Pelo app da Carteira de Trabalho Digital ou pelo portal: valor, parcelas e datas.', s: 'Veja no app quanto vai receber e quando.', q: 'após o pedido' }
      ],
      onde: { online: 'App Carteira de Trabalho Digital ou Portal de Serviços do Ministério.', presencial: 'Agendamento pela plataforma Facilita ou pelo telefone 158. Empregado doméstico: unidades do Trabalho (confira).' },
      faq: [
        { q: 'Até quando posso pedir?', a: 'A página do gov.br indica do 7º ao 120º dia após a demissão. Algumas páginas estaduais citam outros números: confirme no gov.br ou no 158.' },
        { q: 'Como sei quanto vou receber?', a: 'Valor, número de parcelas e datas aparecem no acompanhamento do pedido, no portal ou no app.' },
        { q: 'Trabalhador doméstico pode pedir online?', a: 'Segundo o gov.br, o canal digital é para trabalhador formal. Doméstico procura uma unidade do Trabalho ou liga 158.' },
        { q: 'Preciso pagar para alguém fazer o pedido?', a: 'Não. O serviço é gratuito. Desconfie de quem cobra para "liberar" seu seguro.' }
      ],
      url: 'https://www.gov.br/pt-br/servicos/solicitar-o-seguro-desemprego', fonte: 'gov.br/servicos: Solicitar o Seguro-Desemprego',
      kw: ['seguro desemprego', 'seguro-desemprego', 'seguro disemprego', 'fui demitido', 'fui mandado embora', 'perdi o emprego', 'demissao', 'desempregado', 'sem emprego', 'rescisao', 'mandado embora', 'demitido sem justa causa']
    },
    {
      id: 'aposentadoria', nome: 'Aposentadoria por idade', icon: 'sun', orgao: 'INSS',
      oque: 'Pedido de aposentadoria por idade (trabalhador urbano), feito totalmente pela internet no Meu INSS.',
      oqueS: 'Você pede a aposentadoria pelo celular ou computador, sem ir ao INSS.',
      quem: 'Quem comprova 180 contribuições (carência), 15 anos de contribuição e idade mínima de 65 anos (homem) ou 62 anos (mulher). Há regras diferentes para quem começou a contribuir depois da reforma de 2019: simule antes.',
      quemS: 'Em geral: 62 anos (mulher) ou 65 (homem), pelo menos 15 anos de contribuição e 180 contribuições. Para quem começou depois de 2019 a regra pode mudar, então faça a simulação.',
      custo: 'Grátis', custoNota: 'O pedido não tem custo. Desconfie de quem cobra para "adiantar".',
      demora: 'Até 45 dias', demoraNota: 'Estimativa média do catálogo oficial (dias corridos). Outra página oficial cita cerca de 30 dias. Confira.',
      docs: [
        { t: 'Documento de identificação (RG, CIN, CNH ou CTPS)', n: '' },
        { t: 'CPF', n: '' },
        { t: 'Extrato do CNIS conferido', n: 'No Meu INSS. Lacunas ou erros podem mudar o resultado.' },
        { t: 'Comprovantes de vínculos, se o INSS pedir', n: 'Carteira de Trabalho, certidão de tempo de contribuição, guias, documentos rurais.' }
      ],
      passos: [
        { t: 'Simule no Meu INSS', d: 'A simulação mostra qual regra se aplica. Ela não garante o direito.', s: 'Veja no Meu INSS se você já pode se aposentar.', q: '' },
        { t: 'Confira o CNIS', d: 'Procure vínculos faltando ou errados antes de pedir.', s: 'Veja se todos os seus empregos aparecem.', q: '' },
        { t: 'Faça o "Novo pedido"', d: 'Busque por "aposentadoria por idade urbana".', s: 'No Meu INSS, clique em Novo pedido e procure "idade".', q: '' },
        { t: 'Anexe documentos se o INSS pedir e acompanhe', d: 'Acompanhe em "Consultar Pedidos".', s: 'Acompanhe o pedido pela mesma tela.', q: 'média de 45 dias' }
      ],
      onde: { online: 'Meu INSS (site e app), 100% digital segundo o catálogo oficial.', presencial: 'Não é necessário ir ao INSS. Dúvidas: telefone 135, de segunda a sábado, das 7h às 22h.' },
      faq: [
        { q: 'Como saber se já posso me aposentar?', a: 'Use "Simular Aposentadoria" no Meu INSS. Ela usa seu CNIS, mas não garante o direito.' },
        { q: 'Preciso ir à agência?', a: 'Segundo o catálogo oficial, o pedido é feito totalmente pela internet.' },
        { q: 'Meu emprego antigo não aparece. E agora?', a: 'O INSS pode pedir comprovantes, como Carteira de Trabalho ou certidão de tempo de contribuição.' },
        { q: 'E aposentadoria rural ou por tempo de contribuição?', a: 'Têm regras próprias e serviços próprios no gov.br. Esta ficha cobre só a de idade urbana.' }
      ],
      url: 'https://www.gov.br/pt-br/servicos/solicitar-aposentadoria-por-idade-trabalhador-urbano', fonte: 'gov.br/servicos: Solicitar Aposentadoria por Idade Urbana (INSS)',
      extra: { label: 'Meu INSS', url: 'https://meu.inss.gov.br' },
      kw: ['aposentadoria', 'aposentar', 'quero me aposentar', 'aposentadora', 'inss', 'meu inss', 'idade para aposentar', 'quando posso me aposentar', 'aposentadoria por idade', 'velhice', 'tempo de contribuicao', 'cnis']
    },
    {
      id: 'ir', nome: 'Imposto de Renda: consultar restituição', icon: 'coins', orgao: 'Receita Federal',
      oque: 'Consulta da restituição apurada na sua declaração do Imposto de Renda (DIRPF).',
      oqueS: 'Você vê se o governo vai devolver imposto e em que fase está.',
      quem: 'O próprio contribuinte ou seu representante legal.', quemS: 'Quem entregou a declaração, ou quem cuida dela por você.',
      custo: 'Grátis', custoNota: 'Serviço gratuito para o cidadão.',
      demora: 'Na hora', demoraNota: 'A consulta é imediata. O pagamento segue o calendário da Receita.',
      docs: [
        { t: 'Dados da sua declaração', n: 'Os campos pedidos dependem do canal. Veja no site da Receita.' },
        { t: 'Conta gov.br', n: 'Para detalhes pelo "Meu Imposto de Renda".' }
      ],
      passos: [
        { t: 'Abra "Consultar restituição"', d: 'No site da Receita Federal ou no app Receita Federal.', s: 'Entre no site ou no app da Receita.', q: 'na hora' },
        { t: 'Veja a situação', d: 'Para entender o processamento, use o canal "Meu Imposto de Renda".', s: 'Veja se a restituição está na fila, paga ou com pendência.', q: 'na hora' }
      ],
      onde: { online: 'Site Consultar restituição, app Receita Federal e Meu Imposto de Renda.', presencial: 'Não é necessário.' },
      faq: [
        { q: 'Esta ficha serve para o pedido PER/DCOMP?', a: 'Não. O pedido de restituição de tributos tem serviço próprio.' },
        { q: 'O dinheiro não foi resgatado no banco.', a: 'Existe um serviço específico no gov.br para restituição não resgatada. Ele exige conta nível prata ou ouro.' },
        { q: 'O que é a restituição automática (cashback)?', a: 'É um lote especial para quem não entregou declaração em um ano específico, com valores de até R$ 1.000. Tem cronograma próprio.' },
        { q: 'Aqui eu declaro o Imposto de Renda?', a: 'Não. Esta ficha cobre apenas a consulta da restituição.' }
      ],
      url: 'https://www.gov.br/pt-br/servicos/consultar-restituicao-de-imposto-de-renda', fonte: 'gov.br/servicos: Consultar restituição de imposto de renda (DIRPF)',
      extra: { label: 'Restituição não resgatada no banco', url: 'https://www.gov.br/pt-br/servicos/obter-restituicao-de-imposto-de-renda-nao-resgatada-no-banco' },
      kw: ['imposto de renda', 'ir', 'irpf', 'restituicao', 'restituicao do imposto de renda', 'receita federal', 'declarar imposto', 'malha fina', 'meu imposto de renda', 'cashback imposto', 'imposto de renda restituicao', 'leao']
    },
    {
      id: 'cpf', nome: 'CPF: consultar situação', icon: 'id', orgao: 'Receita Federal',
      oque: 'Consulte a situação cadastral do seu CPF e emita o comprovante de situação.',
      oqueS: 'Você confere se o seu CPF está "em dia" e pode tirar um comprovante.',
      quem: 'Qualquer pessoa inscrita no CPF.', quemS: 'Qualquer pessoa que tenha CPF.',
      custo: 'Grátis', custoNota: 'Serviço gratuito.',
      demora: 'Na hora', demoraNota: 'Sem estimativa oficial de prazo; a consulta é online.',
      docs: [
        { t: 'Número do CPF', n: '' },
        { t: 'CIN ou CNH, em caso de atualização presencial', n: 'Alguns canais de atualização pedem documento de identificação.' }
      ],
      passos: [
        { t: 'Acesse a consulta da Receita Federal', d: 'Pelos canais listados na página oficial.', s: 'Entre pelo link oficial.', q: 'na hora' },
        { t: 'Veja a situação cadastral', d: 'Regular: sem pendência. Suspenso: dados incorretos ou incompletos. Pendente de regularização: falta declaração de Imposto de Renda exigida.', s: 'Regular está tudo certo. Suspenso ou pendente: precisa corrigir.', q: 'na hora' },
        { t: 'Se precisar, atualize ou regularize', d: 'Use o serviço "Atualizar CPF". Com a nova identidade (CIN), mudanças de identidade vão pelo órgão de identificação civil.', s: 'Se estiver com problema, use "Atualizar CPF".', q: '' }
      ],
      onde: { online: 'Consulta pública da Receita Federal e serviços "Meu CPF".', presencial: 'Só para casos que o site orienta; confira antes de ir.' },
      faq: [
        { q: 'O que significa CPF suspenso?', a: 'Segundo a Receita, o cadastro tem informação incorreta ou incompleta. É preciso atualizar os dados.' },
        { q: 'E "pendente de regularização"?', a: 'Falta alguma declaração de Imposto de Renda exigida. Consulte as pendências na Receita.' },
        { q: 'Alguém pode me cobrar para consultar?', a: 'Não. A consulta é gratuita e oficial. Desconfie de sites com cobrança.' }
      ],
      url: 'https://www.gov.br/pt-br/servicos/consultar-cadastro-de-pessoas-fisicas', fonte: 'gov.br/servicos: Consultar Cadastro de Pessoa Física (CPF)',
      extra: { label: 'Atualizar CPF', url: 'https://www.gov.br/pt-br/servicos/atualizar-cadastro-de-pessoas-fisicas' },
      kw: ['cpf', 'consultar cpf', 'situacao do cpf', 'cpf irregular', 'cpf suspenso', 'cpf pendente', 'comprovante de cpf', 'numero do cpf', 'segunda via cpf', 'cadastro de pessoa fisica', 'cpf cancelado']
    },
    {
      id: 'mei', nome: 'Abrir MEI', icon: 'store', orgao: 'Portal do Empreendedor',
      oque: 'Formaliza sua atividade: você ganha CNPJ, pode emitir nota fiscal e contribui para a Previdência.',
      oqueS: 'É o jeito de legalizar seu negócio pequeno e ter CNPJ, sem pagar para abrir.',
      quem: 'Quem exerce atividade permitida (Tabelas A ou B da regra do CGSN), fatura até R$ 81 mil por ano (R$ 251,6 mil em atividades da Tabela B), não é sócio ou titular de outra empresa e contrata no máximo um empregado.',
      quemS: 'Pequenos negócios que faturam até R$ 81 mil por ano, sem sócio, com no máximo um empregado e atividade que a lei permite.',
      custo: 'Grátis', custoNota: 'Gratuito para o cidadão. Depois da abertura há contribuição mensal.',
      demora: 'Na hora', demoraNota: 'O serviço funciona 24 h por dia. A página não estima a duração do preenchimento.',
      docs: [
        { t: 'Conta gov.br nível prata ou ouro', n: 'Para brasileiros.' },
        { t: 'RG, contato e endereço', n: '' },
        { t: 'Dados do negócio', n: 'Atividade econômica, forma de atuação e local de funcionamento.' }
      ],
      passos: [
        { t: 'Acesse o Portal do Empreendedor', d: 'No gov.br.', s: 'Entre no Portal do Empreendedor.', q: '' },
        { t: 'Escolha "Quero ser MEI" e "Formaliza-se"', d: 'Dois cliques no portal.', s: 'Clique em "Quero ser MEI" e depois em "Formaliza-se".', q: '' },
        { t: 'Entre com a conta gov.br', d: '', s: 'Faça login.', q: '' },
        { t: 'Preencha o formulário e as declarações', d: 'Revise tudo antes de finalizar.', s: 'Preencha, confira e finalize.', q: '' }
      ],
      onde: { online: 'Portal do Empreendedor, 24 horas por dia.', presencial: 'Não é necessário para a inscrição.' },
      faq: [
        { q: 'Qual é o limite de faturamento?', a: 'R$ 81.000,00 por ano nas atividades da Tabela A e R$ 251.600,00 nas da Tabela B, segundo a página oficial.' },
        { q: 'Quanto custa abrir?', a: 'A inscrição é gratuita para o cidadão. Desconfie de quem cobra para abrir MEI.' },
        { q: 'Posso ser sócio de outra empresa?', a: 'Não. Quem é sócio, administrador ou titular de outra empresa não pode ser MEI.' },
        { q: 'Posso ter funcionário?', a: 'Sim, no máximo um empregado.' }
      ],
      url: 'https://www.gov.br/pt-br/servicos/realizar-registro-como-microempreendedor-individual-mei', fonte: 'gov.br/servicos: Realizar registro como MEI',
      kw: ['mei', 'abrir mei', 'microempreendedor', 'microempreendedor individual', 'cnpj', 'abrir empresa', 'abrir um negocio', 'formalizar negocio', 'nota fiscal', 'abrir cnpj', 'empreender', 'vender por conta', 'autonomo formalizar']
    },
    {
      id: 'bolsa', nome: 'Bolsa Família e Cadastro Único', icon: 'heart', orgao: 'Ministério do Desenvolvimento e Assistência Social',
      oque: 'Programa que garante renda a famílias em situação de pobreza. A porta de entrada é o Cadastro Único (CadÚnico).',
      oqueS: 'É um dinheiro mensal para famílias de baixa renda. Primeiro você faz o Cadastro Único na sua cidade.',
      quem: 'Famílias com renda de até R$ 218 por pessoa podem entrar, mesmo com carteira assinada ou MEI. A entrada não é automática: depende de análise e do orçamento.',
      quemS: 'Famílias com renda baixa por pessoa. Fazer o cadastro não garante entrar na hora.',
      custo: 'Grátis', custoNota: 'Gratuito para o cidadão. Valores de benefício variam: veja a página oficial.',
      demora: 'Até 180 dias', demoraNota: 'Estimativa do serviço, em dias corridos, depois da inscrição no CadÚnico.',
      docs: [
        { t: 'Documentos de identificação da família', n: 'A lista exata varia: pergunte no CRAS ou posto do CadÚnico da sua cidade.' },
        { t: 'Comprovantes de vacina e de escola (se tiver filhos)', n: 'Ajudam em recursos sobre condicionalidades.' }
      ],
      passos: [
        { t: 'Faça ou atualize o Cadastro Único', d: 'O atendimento é presencial, no CRAS ou posto do CadÚnico, e varia por município.', s: 'Vá ao CRAS da sua cidade para se cadastrar.', q: 'cerca de 1 h' },
        { t: 'Receba o cartão', d: 'Emitido pela Caixa e enviado pelos Correios.', s: 'O cartão chega pelo correio.', q: '' },
        { t: 'Receba o benefício todo mês', d: 'Cada parcela deve ser sacada em até 120 dias.', s: 'Saque todo mês, sem deixar passar 120 dias.', q: 'mensal' },
        { t: 'Cumpra as condicionalidades', d: 'Frequência escolar, vacinação, acompanhamento nutricional e pré-natal.', s: 'Filhos na escola, vacinas em dia e pré-natal.', q: '' },
        { t: 'Atualize o cadastro', d: 'A cada dois anos ou quando algo mudar na família.', s: 'Atualize a cada 2 anos ou quando a família mudar.', q: 'a cada 2 anos' }
      ],
      onde: { online: 'App do Bolsa Família (Caixa) para consultar benefício e calendário. Telefone 121.', presencial: 'CRAS, posto do Cadastro Único, casas lotéricas e agências da Caixa. Varia por município.' },
      faq: [
        { q: 'Quem tem carteira assinada pode receber?', a: 'A página oficial diz que famílias dentro do limite de renda por pessoa podem entrar mesmo com carteira assinada, MEI ou outra renda.' },
        { q: 'Fiz o cadastro. Já recebo?', a: 'Não necessariamente. A inscrição no CadÚnico não garante a entrada imediata.' },
        { q: 'Existe telefone?', a: 'Sim: 121, ligação gratuita, segundo a página oficial.' },
        { q: 'Alguém pode cobrar para incluir minha família?', a: 'Não. É gratuito. Quem cobra para "colocar no Bolsa Família" é golpe.' }
      ],
      url: 'https://www.gov.br/pt-br/servicos/receber-o-bolsa-familia', fonte: 'gov.br/servicos: Receber o Bolsa Família',
      extra: { label: 'Cadastro Único (MDS)', url: 'https://www.gov.br/mds/pt-br/acoes-e-programas/cadastro-unico' },
      kw: ['bolsa familia', 'cadunico', 'cad unico', 'cadastro unico', 'auxilio', 'beneficio social', 'renda minima', 'programa social', 'cras', 'ajuda do governo', 'nis', 'bolsa familia consulta', 'auxilio do governo']
    },
    {
      id: 'certidao', nome: 'Certidões: 2ª via de nascimento, casamento e óbito', icon: 'scroll', orgao: 'Registro Civil (cartórios)',
      oque: 'Pedido de segunda via das certidões de nascimento, casamento e óbito pelo portal do Registro Civil, sem ir ao cartório.',
      oqueS: 'Se perdeu a certidão, você pode pedir outra pela internet, no portal do Registro Civil.',
      quem: 'Quem precisa da segunda via. Regras e custos variam por tipo de certidão e por cartório: confira.',
      quemS: 'Qualquer pessoa que precise de outra via. O preço depende do cartório.',
      custo: 'Varia', custoNota: 'Taxas variam por tipo e cartório. Reportagens citam gratuidade para a primeira certidão de nascimento e de óbito. Confirme no cartório.',
      demora: 'Varia', demoraNota: 'Sem estimativa oficial confirmada nesta conferência.',
      docs: [
        { t: 'Dados de quem consta na certidão', n: 'Nome completo, datas e filiação ajudam o cartório a localizar o registro.' },
        { t: 'Documento de identificação de quem pede', n: 'Confirme a lista no portal.' },
        { t: 'Conta gov.br ou cadastro no portal', n: 'O login pode ser feito de mais de um jeito, segundo o portal.' }
      ],
      passos: [
        { t: 'Entre no portal do Registro Civil', d: 'registrocivil.org.br.', s: 'Acesse o site oficial do Registro Civil.', q: '' },
        { t: 'Escolha a certidão e informe os dados', d: 'Nascimento, casamento ou óbito.', s: 'Diga qual certidão e de quem.', q: '' },
        { t: 'Confira custos e forma de entrega', d: 'Varia por cartório.', s: 'Veja o preço antes de pagar.', q: '' }
      ],
      onde: { online: 'Portal do Registro Civil.', presencial: 'No cartório onde o registro foi feito.' },
      faq: [
        { q: 'Em quanto tempo registro meu bebê?', a: 'Em regra, o registro de nascimento deve ser feito em até 15 dias, segundo a lei dos registros públicos. Procure o cartório para confirmar seu caso.' },
        { q: 'É gratuito?', a: 'A primeira certidão de nascimento e de óbito é gratuita, segundo reportagens. Segundas vias podem ser cobradas. Confirme no cartório.' },
        { q: 'Dá para pedir sem sair de casa?', a: 'Sim, pelo portal do Registro Civil, segundo as fontes consultadas.' }
      ],
      url: 'https://registrocivil.org.br', fonte: 'Portal oficial do Registro Civil (a página consultada era parcial: confira)',
      aviso: 'Esta é a ficha com menos fontes oficiais confirmadas. Trate custos e prazos como "confira".',
      kw: ['certidao', 'segunda via de certidao', 'certidao de nascimento', 'certidao de casamento', 'certidao de obito', 'registro civil', 'cartorio', 'perdi a certidao', 'registrar bebe', 'registrar filho', '2 via certidao']
    }
  ];

  const SITUACOES = [
    {
      id: 'filho', nome: 'Vou ter um filho', curto: 'Filho a caminho', art: 'baby', cor: '#1351B4',
      intro: 'Do hospital até os primeiros documentos do bebê, na ordem em que as coisas acontecem.',
      passos: [
        { t: 'Guarde a Declaração de Nascido Vivo', d: 'A maternidade costuma entregá-la. Ela é pedida pelo cartório.', quando: 'No parto' },
        { t: 'Registre o bebê e peça a certidão', d: 'No cartório. Em regra, até 15 dias do nascimento: confirme o seu caso.', quando: 'Até 15 dias', svc: 'certidao' },
        { t: 'Confira o CPF do bebê', d: 'Veja se o número consta na certidão e consulte a situação.', quando: 'Após a certidão', svc: 'cpf' },
        { t: 'Se a renda da família é baixa, faça o Cadastro Único', d: 'É a porta de entrada do Bolsa Família.', quando: 'Assim que puder', svc: 'bolsa' },
        { t: 'Se você contribui ao INSS, veja o salário-maternidade', d: 'Os requisitos e prazos ficam no Meu INSS: confira lá.', quando: 'Confira prazos', ext: { label: 'Abrir o Meu INSS', url: 'https://meu.inss.gov.br' } },
        { t: 'Vai viajar com o bebê? Veja o passaporte', d: 'A validade para menores de 1 ano é de 1 ano. Menores de 12 anos não precisam comparecer na retirada.', quando: 'Só se for viajar', svc: 'passaporte' }
      ]
    },
    {
      id: 'emprego', nome: 'Perdi o emprego', curto: 'Perdi o emprego', art: 'work', cor: '#168821',
      intro: 'O que guardar, o que pedir e os prazos que importam logo depois da demissão.',
      passos: [
        { t: 'Guarde os papéis da demissão', d: 'Principalmente o requerimento do seguro-desemprego.', quando: 'No dia' },
        { t: 'Peça o seguro-desemprego', d: 'Segundo o gov.br, do 7º ao 120º dia após a demissão.', quando: 'Dia 7 a 120', svc: 'seguro' },
        { t: 'Veja se pode sacar o FGTS', d: 'Confira no serviço oficial.', quando: 'Após a demissão', ext: { label: 'Sacar o FGTS (gov.br)', url: 'https://www.gov.br/pt-br/servicos/sacar-o-fgts' } },
        { t: 'Confira seus vínculos na Carteira de Trabalho Digital', d: 'Veja se a saída foi anotada corretamente.', quando: 'Esta semana', svc: 'ctps' },
        { t: 'Se a renda da casa caiu muito, veja o Cadastro Único', d: 'É por onde se entra no Bolsa Família.', quando: 'Se precisar', svc: 'bolsa' }
      ]
    },
    {
      id: 'documentos', nome: 'Perdi meus documentos', curto: 'Perdi documentos', art: 'docs', cor: '#E52207',
      intro: 'Uma ordem que evita dor de cabeça: primeiro proteger, depois refazer um por um.',
      passos: [
        { t: 'Registre a ocorrência', d: 'Procure a delegacia online da polícia civil do seu estado.', quando: 'Quanto antes' },
        { t: 'Cuidado com golpes de "2ª via"', d: 'Só digite endereços que terminam em .gov.br e nunca pague para "liberar" documento.', quando: 'Sempre', link: '#/golpes' },
        { t: 'CPF: consulte e emita o comprovante', d: 'O número não se perde. O comprovante é gratuito.', quando: 'Na hora', svc: 'cpf' },
        { t: 'CNH: peça a 2ª via no Detran', d: 'Se ainda estava na validade. Senão, o caminho costuma ser renovar.', quando: 'Esta semana', svc: 'cnh' },
        { t: 'Carteira de Trabalho: use a digital', d: 'Ela fica no app, com sua conta gov.br.', quando: 'Na hora', svc: 'ctps' },
        { t: 'Certidões: peça a 2ª via', d: 'Pelo portal do Registro Civil.', quando: 'Quando precisar', svc: 'certidao' },
        { t: 'Passaporte válido perdido?', d: 'A taxa é maior: R$ 514,50, segundo a página oficial.', quando: 'Se tinha', svc: 'passaporte' },
        { t: 'RG / CIN', d: 'É emitido pelo órgão de identificação civil do seu estado. Procure o site dele.', quando: 'Esta semana' }
      ]
    },
    {
      id: 'negocio', nome: 'Vou abrir um negócio', curto: 'Abrir negócio', art: 'shop', cor: '#C98F00',
      intro: 'Do primeiro "será que posso?" até o CNPJ, sem pagar para ninguém abrir por você.',
      passos: [
        { t: 'Veja se o seu negócio cabe no MEI', d: 'Atividade permitida, faturamento até R$ 81 mil por ano, sem sócio e com no máximo um empregado.', quando: 'Antes de tudo', svc: 'mei' },
        { t: 'Tenha uma conta gov.br prata ou ouro', d: 'Exigida para brasileiros na inscrição.', quando: 'Antes de abrir', ext: { label: 'Acessar o gov.br', url: 'https://acesso.gov.br' } },
        { t: 'Confira se o CPF está regular', d: 'CPF suspenso ou pendente pode travar o processo.', quando: 'Antes de abrir', svc: 'cpf' },
        { t: 'Faça a inscrição', d: 'Dentro do Portal do Empreendedor, 24 horas por dia.', quando: 'Na hora', svc: 'mei' },
        { t: 'Depois da abertura: conheça suas obrigações', d: 'Há contribuição mensal. Veja no Portal do Empreendedor.', quando: 'Todo mês', ext: { label: 'Portal do Empreendedor', url: 'https://www.gov.br/empreendedor' } }
      ]
    },
    {
      id: 'aposentar', nome: 'Quero me aposentar', curto: 'Quero me aposentar', art: 'retire', cor: '#071D41',
      intro: 'Descubra se já pode e peça sem sair de casa.',
      passos: [
        { t: 'Entre no Meu INSS e veja seu extrato (CNIS)', d: 'Veja vínculos faltando ou errados antes de pedir.', quando: 'Primeiro', ext: { label: 'Abrir o Meu INSS', url: 'https://meu.inss.gov.br' } },
        { t: 'Simule a aposentadoria', d: 'A simulação mostra a regra aplicável. Ela não garante o direito.', quando: 'Em seguida', ext: { label: 'Simular no Meu INSS', url: 'https://meu.inss.gov.br' } },
        { t: 'Reúna comprovantes de vínculos antigos', d: 'Carteira de Trabalho e certidão de tempo de contribuição, se necessário.', quando: 'Se faltar vínculo', svc: 'ctps' },
        { t: 'Faça o pedido de aposentadoria por idade', d: 'Totalmente pela internet, segundo o catálogo oficial.', quando: 'Quando atender', svc: 'aposentadoria' },
        { t: 'Acompanhe em "Consultar Pedidos"', d: 'Estimativa média: até 45 dias corridos.', quando: 'Até ~45 dias', svc: 'aposentadoria' }
      ]
    }
  ];

  /* Destinos que o protótipo não detalha: levam ao site oficial. */
  const EXTERNOS = [
    { id: 'fgts', nome: 'Sacar o FGTS', onde: 'gov.br (Caixa)', url: 'https://www.gov.br/pt-br/servicos/sacar-o-fgts', kw: ['fgts', 'sacar fgts', 'saque fgts', 'fundo de garantia', 'saque aniversario', 'multa fgts'] },
    { id: 'svr', nome: 'Valores a Receber (dinheiro esquecido)', onde: 'Banco Central', url: 'https://valoresareceber.bcb.gov.br', kw: ['dinheiro esquecido', 'valores a receber', 'saber se tenho dinheiro esquecido', 'dinheiro parado em banco', 'dinheiro no banco', 'svr', 'conta esquecida'] }
  ];

  const POPULARES = ['cnh', 'passaporte', 'seguro', 'ir', 'cpf', 'bolsa', 'aposentadoria', 'mei'];

  root.GOV = { CONF, SERVICES, SITUACOES, EXTERNOS, POPULARES };
})(typeof window !== 'undefined' ? window : globalThis);
