import json, os, shutil, random
random.seed(7)
H=os.path.join('D:'+os.sep,'sites','havaianas','img'); M=os.path.join('D:'+os.sep,'sites','mercadolivre')
C={c['id']:c for c in json.load(open(os.path.join(H,'chinelos.json'),encoding='utf-8'))}
P=[]
def add(id,titulo,cat,preco,de,img,vend,desc,specs,frete=True,full=True,lider='MercadoLíder Platinum',cond='Novo'):
    P.append(dict(id=id,titulo=titulo,cat=cat,preco=preco,de=de,img=img,vend=vend,desc=desc,specs=specs,frete=frete,full=full,lider=lider,cond=cond,
      rating=round(random.uniform(4.3,4.9),1),aval=random.randint(120,9800),vendidos=random.choice([50,100,250,500,1000,5000,10000]),est=random.randint(2,60)))
E='Eletrônicos'; K='Casa e Cozinha'; F='Moda e Calçados'
add('fone','Fone de Ouvido Bluetooth Over-ear com Cancelamento de Ruído',E,289.9,449.9,'img/p/fone.webp','TechStore Oficial','Fone sem fio com cancelamento ativo de ruído, 40 horas de bateria e almofadas macias para uso o dia todo.',[['Conexão','Bluetooth 5.3'],['Bateria','40 horas'],['Cor','Preto'],['Cancelamento de ruído','Sim'],['Microfone','Embutido']])
add('smartwatch','Smartwatch Esportivo com GPS e Monitor Cardíaco',E,399.0,599.0,'img/p/smartwatch.webp','Wear Brasil','Relógio inteligente com tela AMOLED, GPS, monitoramento de batimentos e mais de 100 modos esportivos.',[['Tela','AMOLED 1.4"'],['Bateria','Até 14 dias'],['Resistência','5 ATM'],['GPS','Integrado'],['Compatível','Android e iOS']])
add('caixa','Caixa de Som Bluetooth Portátil à Prova d\'Água',E,179.9,259.9,'img/p/caixa.webp','Som & Cia','Caixa portátil com graves potentes, resistência IPX7 e 12 horas de música sem parar.',[['Potência','20 W'],['Bateria','12 horas'],['Resistência','IPX7'],['Conexão','Bluetooth 5.0']])
add('camera','Câmera Mirrorless 24MP com Lente 24-70mm',E,6899.0,8499.0,'img/p/camera.webp','Foto Center','Câmera sem espelho de sensor full frame, 4K 60 fps, estabilização de 5 eixos e foco automático por olho.',[['Sensor','Full frame 24MP'],['Vídeo','4K 60 fps'],['Lente','24-70mm f/2.8'],['Estabilização','5 eixos']],lider='MercadoLíder Gold')
add('controle','Controle Sem Fio para Videogame com Vibração Háptica',E,349.9,459.9,'img/p/controle.webp','Game Place','Controle ergonômico com gatilhos adaptáveis, vibração háptica e bateria recarregável via USB-C.',[['Conexão','Bluetooth e USB-C'],['Bateria','12 horas'],['Cor','Branco'],['Compatível','Console e PC']])
add('celular','Smartphone 256GB 8GB RAM Tela AMOLED 6.7"',E,1899.0,2599.0,'img/p/celular.webp','Mobile Shop','Smartphone com câmera tripla de 108MP, carregamento rápido de 67W e tela AMOLED de 120Hz.',[['Memória','256 GB'],['RAM','8 GB'],['Tela','6.7" AMOLED 120Hz'],['Câmera','108 MP'],['Bateria','5000 mAh']],lider='MercadoLíder Platinum')
add('airfryer','Fritadeira Elétrica Air Fryer Digital 5L',K,349.9,549.9,'img/p/airfryer.webp','Casa Prática','Frita sem óleo com 8 programas automáticos, cesto antiaderente de 5 litros e painel digital touch.',[['Capacidade','5 L'],['Potência','1500 W'],['Voltagem','110V/220V'],['Programas','8']])
add('espresso','Máquina de Café Espresso Profissional 15 Bar',K,1299.0,1799.0,'img/p/espresso.webp','Barista House','Máquina espresso com bomba de 15 bar, vaporizador para leite e porta-filtro em aço inox.',[['Pressão','15 bar'],['Reservatório','2.5 L'],['Material','Aço inox'],['Vaporizador','Sim']],lider='MercadoLíder Gold')
add('robo','Robô Aspirador Inteligente com Mapeamento e Wi-Fi',K,899.0,1399.0,'img/p/robo.webp','Casa Prática','Aspira e passa pano, mapeia a casa, volta sozinho para carregar e é controlado pelo celular.',[['Sucção','4000 Pa'],['Bateria','150 minutos'],['Controle','App e voz'],['Reservatório','450 ml']])
add('liquidificador','Liquidificador Potente 1200W Jarra de Vidro',K,219.9,329.9,'img/p/liquidificador.webp','Casa Prática','Liquidificador de alta rotação com 5 velocidades, função pulsar e jarra de vidro resistente de 2 litros.',[['Potência','1200 W'],['Jarra','2 L vidro'],['Velocidades','5 + pulsar'],['Cor','Vermelho']])
add('tenis','Tênis de Corrida Leve com Amortecimento',F,259.9,399.9,'img/p/tenis.webp','Run Store','Tênis de corrida com entressola amortecida, cabedal respirável e solado de alta aderência.',[['Gênero','Unissex'],['Cabedal','Mesh respirável'],['Solado','Borracha'],['Uso','Corrida e academia']])
add('mochila','Mochila Executiva Impermeável para Notebook 15"',F,139.9,219.9,'img/p/mochila.webp','Urban Bags','Mochila resistente à água com compartimento acolchoado para notebook, porta USB e bolsos organizadores.',[['Capacidade','25 L'],['Notebook','Até 15.6"'],['Material','Poliéster impermeável'],['Porta USB','Sim']])
tint=lambda c:c
hs=[0,3,11,13,22,26,29,30,32,34,37,38,39]
os.makedirs(os.path.join(M,'img','p'),exist_ok=True)
for i in hs:
    c=C[i]; fn=os.path.basename(c['img']); shutil.copy(os.path.join(H,'chinelos',fn),os.path.join(M,'img','p','h'+fn))
    cor=c['cor'].replace('�','')
    fix={'Cinza Ao':'Cinza Aço','Verde Ptria':'Verde Pátria','Lils':'Lilás','Onca':'Onça','On a':'Onça'}
    nome=('Chinelo Havaianas '+('Slim ' if c['linha']=='Slim' else 'Top ' if c['linha']=='Top' else 'Brasil ' if c['linha']=='Brasil' else 'Estampado ')+cor)
    preco=c['preco']; de=round(preco*1.18,2) if random.random()<.6 else None
    add('h'+str(i),nome,F,preco,de,'img/p/h'+fn,'Havaianas Oficial','Chinelo Havaianas original, produzido em borracha flexível e macia. Foto e preço de referência do site havaianas.com.br.',[['Marca','Havaianas'],['Linha',c['linha']],['Cor',cor],['Gênero','Unissex' if c['linha']!='Slim' else 'Feminino']],lider='MercadoLíder Platinum')
open(os.path.join(M,'data.js'),'w',encoding='utf-8').write('window.PRODUTOS='+json.dumps(P,ensure_ascii=False,indent=1)+';')
print(len(P))
