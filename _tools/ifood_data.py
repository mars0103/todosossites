import json
d = open('D:/sites/ifood/js/data.js', encoding='utf-8').read()
head = d.split("/* ---------- Textos da interface ---------- */")[0].replace('#0B3C8C', '#B8101E')
head = head.replace("DADOS: produtos", "iFood conceito | DADOS: produtos")
pt = dict(
 tagline='Pede mercado com cupom de até R$ 30 e recebe em casa.',
 disclaimer='Conceito não oficial, projeto de demonstração. iFood é marca de seus titulares.',
 enter='Entrar no mercado', loading='Preparando o mercado', ready='Mercado pronto',
 cart='Sacola', cartTitle='Sua sacola', empty='Sua sacola está vazia', emptyHint='Mire em um produto e clique para pegar.',
 total='Total', checkout='Fazer pedido', remove='Remover', added='adicionado à sacola', mute='Silenciar', unmute='Ativar som', close='Fechar',
 mission='Missão', missionTitle='Encontre 3 ofertas', missionHint='Procure a etiqueta OFERTA nas prateleiras.', missionDone='Missão cumprida. Pede iFood já!',
 **{'from': 'de'}, to='por', unit='un',
 ctrlDesktop='WASD ou setas para andar · arraste ou use o mouse para olhar · clique ou E para pegar · C sacola',
 ctrlMobile='Joystick para andar · arraste para olhar · toque para pegar',
 lockHint='Clique na cena para travar o mouse. Esc solta.',
 modalTitle='Resumo do pedido', modalSub='Confira tudo antes de fazer o pedido.', items='Itens', savings='Você economizou nas ofertas',
 subtotal='Subtotal', coupon='Cupom PEDE30 aplicado', delivery='Taxa de entrega', free='Grátis', eta='Entrega em 25 a 35 min',
 freeLeft='Faltam {v} para entrega grátis', freeOk='Entrega grátis liberada!',
 noPay='Sem pagamento real. Este é um projeto de demonstração.', back='Voltar ao mercado', confirm='Confirmar pedido',
 thanks='Pedido de demonstração enviado', thanksSub='Nenhuma cobrança foi feita. Obrigado por visitar o conceito.', again='Começar de novo',
 addr='Av. dos Autonomistas, 1496', deliverTo='Entregar em',
 tabHome='Início', tabRest='Restaurantes', tabMarket='Mercados', tabDrinks='Bebidas', tabPharm='Farmácias',
 heroTitle='Pede iFood já', marketName='Mercado', marketSub='Cupom de até R$ 30', soon='Em breve',
 pet='Pet', drinks='Bebidas', pharm='Farmácia', rest='Restaurantes',
 promoTitle='Mercados com cupom de até R$30', promoSub='Use PEDE30 no seu pedido e ganhe entrega rápida.',
 preparing='Preparando o mercado',
)
en = dict(pt,
 tagline='Order groceries with up to R$ 30 off and get them at home.', disclaimer='Unofficial concept, demo project. iFood is a trademark of its owners.',
 enter='Enter the market', loading='Preparing the market', ready='Market ready', cart='Bag', cartTitle='Your bag', empty='Your bag is empty', emptyHint='Aim at a product and click to pick it.',
 checkout='Place order', remove='Remove', added='added to bag', mute='Mute', unmute='Unmute', close='Close',
 mission='Mission', missionTitle='Find 3 deals', missionHint='Look for the OFERTA tag on the shelves.', missionDone='Mission complete. Order iFood now!',
 to='now', unit='ea', **{'from': 'was'},
 ctrlDesktop='WASD or arrows to walk · drag or use the mouse to look · click or E to pick · C bag', ctrlMobile='Joystick to walk · drag to look · tap to pick',
 lockHint='Click the scene to lock the mouse. Esc releases.', modalTitle='Order summary', modalSub='Check everything before placing the order.', items='Items', savings='You saved on deals',
 subtotal='Subtotal', coupon='Coupon PEDE30 applied', delivery='Delivery fee', free='Free', eta='Delivery in 25 to 35 min', freeLeft='{v} left for free delivery', freeOk='Free delivery unlocked!',
 noPay='No real payment. This is a demo project.', back='Back to the market', confirm='Confirm order', thanks='Demo order sent', thanksSub='Nothing was charged. Thanks for visiting the concept.', again='Start over',
 deliverTo='Deliver to', tabHome='Home', tabRest='Restaurants', tabMarket='Markets', tabDrinks='Drinks', tabPharm='Pharmacies', heroTitle='Order iFood now', marketName='Market', marketSub='Up to R$ 30 off', soon='Soon',
 drinks='Drinks', pharm='Pharmacy', rest='Restaurants', promoTitle='Markets with up to R$30 off', promoSub='Use PEDE30 on your order and get fast delivery.', preparing='Preparing the market')
es = dict(pt,
 tagline='Pide el mercado con hasta R$ 30 de cupón y recíbelo en casa.', disclaimer='Concepto no oficial, proyecto de demostración. iFood es marca de sus titulares.',
 enter='Entrar al mercado', loading='Preparando el mercado', ready='Mercado listo', cart='Bolsa', cartTitle='Tu bolsa', empty='Tu bolsa está vacía', emptyHint='Apunta a un producto y haz clic para tomarlo.',
 checkout='Hacer pedido', remove='Quitar', added='agregado a la bolsa', mute='Silenciar', unmute='Activar sonido', close='Cerrar',
 mission='Misión', missionTitle='Encuentra 3 ofertas', missionHint='Busca la etiqueta OFERTA en los estantes.', missionDone='Misión cumplida. Pide iFood ya!',
 to='a', unit='un',
 ctrlDesktop='WASD o flechas para caminar · arrastra o usa el mouse para mirar · clic o E para tomar · C bolsa', ctrlMobile='Joystick para caminar · arrastra para mirar · toca para tomar',
 lockHint='Haz clic en la escena para bloquear el mouse. Esc lo suelta.', modalTitle='Resumen del pedido', modalSub='Revisa todo antes de hacer el pedido.', items='Artículos', savings='Ahorraste en ofertas',
 subtotal='Subtotal', coupon='Cupón PEDE30 aplicado', delivery='Costo de envío', free='Gratis', eta='Entrega en 25 a 35 min', freeLeft='Faltan {v} para envío gratis', freeOk='Envío gratis desbloqueado!',
 noPay='Sin pago real. Este es un proyecto de demostración.', back='Volver al mercado', confirm='Confirmar pedido', thanks='Pedido de demostración enviado', thanksSub='No se hizo ningún cobro. Gracias por visitar el concepto.', again='Empezar de nuevo',
 deliverTo='Entregar en', tabHome='Inicio', tabRest='Restaurantes', tabMarket='Mercados', tabDrinks='Bebidas', tabPharm='Farmacias', heroTitle='Pide iFood ya', marketName='Mercado', marketSub='Hasta R$ 30 de cupón', soon='Pronto',
 drinks='Bebidas', pharm='Farmacia', rest='Restaurantes', promoTitle='Mercados con cupón de hasta R$30', promoSub='Usa PEDE30 en tu pedido y recibe rápido.', preparing='Preparando el mercado')
js = lambda o: json.dumps(o, ensure_ascii=False, indent=2)
out = head + "/* ---------- Textos da interface ---------- */\nexport const I18N = {\n  pt: " + js(pt) + ",\n  en: " + js(en) + ",\n  es: " + js(es) + ",\n};\n"
open('D:/sites/ifood/js/data.js', 'w', encoding='utf-8').write(out)
