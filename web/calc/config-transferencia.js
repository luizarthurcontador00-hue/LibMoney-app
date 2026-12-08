// Configuração única da etapa "Levar para o LibMoney".
// PARA PUBLICAR: troque só a linha AMBIENTE para 'producao' (com autorização do dono),
// depois de aplicar o SQL dos rascunhos em produção e cadastrar as Redirect URLs.
// Não mudar a Site URL do Supabase. Nunca coloque aqui chave secreta nem senha.
const AMBIENTE = 'producao';

const AMBIENTES = {
  teste: {
    supabaseUrl: 'https://qelbrrjdesadvfdxzkge.supabase.co',
    supabasePublishableKey: 'sb_publishable_NShLOejW_H4W2u0C2z_bcQ_zLuAQpHn',
  },
  producao: {
    supabaseUrl: 'https://fuaddebijztislqypxqk.supabase.co',
    supabasePublishableKey: 'sb_publishable_0ok6EgwVc3E2CeYVg5_nCw_VSSaQ_gq',
  },
};

export const CONFIG_TRANSFERENCIA = {
  ambiente: AMBIENTE,
  ...AMBIENTES[AMBIENTE],
  // Redirect URL fixo (sem curinga e nunca montado a partir da query string).
  redirectUrlProducao: 'https://libmoney.com.br/calculadora',
  redirectUrlLocal: location.origin + '/calculadora.html',
  supabaseVersaoLocal: '2.49.1',
  rpcSalvar: 'rascunho_calculadora_salvar',
  rpcObter: 'rascunho_calculadora_obter',
  rpcApagar: 'rascunho_calculadora_marcar_recebido',
  versaoPayload: 1,
  diasValidade: 30,
  limiteItensPorLista: 50,
  limitePayloadBytes: 65536,
  linkPrivacidade: 'https://libmoney.com.br/privacidade',
  linkPlayStore: 'https://play.google.com/store/apps/details?id=com.libmoney.libmoney',
  linkAppWeb: 'https://libmoney.com.br/app/',
};
