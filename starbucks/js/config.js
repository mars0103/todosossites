// Configuração do conceito Starbucks (sem vínculo oficial).
export const CONFIG = {
  // WhatsApp: DDI + DDD + número, só dígitos (ex.: "5511999999999").
  // Vazio: abre o WhatsApp para a pessoa escolher o contato.
  whatsappNumber: '',
  // Link do iFood da loja (cole aqui o link da loja que atende o seu endereço).
  // Vazio: abre a busca do iFood.
  ifoodUrl: '',
  ifoodBusca: 'https://www.ifood.com.br/busca?q=starbucks',
  // Pedido no site oficial (o cardápio real pede o endereço antes).
  siteOficialPedido: 'https://www.starbucks.com.br/cardapio/',
  // Origem dos preços exibidos
  precoFonte: 'starbucks.com.br, loja Top Center, Av. Paulista, 21/11/2026',
  // Mostrar preços do cardápio oficial no resumo
  mostrarPreco: true
};
