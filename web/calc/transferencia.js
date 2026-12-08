import { CONFIG_TRANSFERENCIA } from './config-transferencia.js';

const CHAVE_RASCUNHO_LOCAL = 'libmoney.calculadora.v1';
const CHAVE_RETORNO_AUTH = 'libmoney.calculadora.retornoAuth.v1';
const CHAVE_ULTIMO_ENVIO = 'libmoney.calculadora.ultimoEnvio.v1';
const CHAVE_SAIU = 'libmoney.calculadora.saiu';
const CHAVE_PLANO = 'libmoney.calculadora.plano';

let supabaseInstancia = null;

function obterSupabase() {
  if (typeof window !== 'undefined' && window.__libmoneySupabaseMock) {
    return window.__libmoneySupabaseMock;
  }
  if (!supabaseInstancia) {
    const sdk = typeof window !== 'undefined' ? window.supabase : null;
    if (!sdk || typeof sdk.createClient !== 'function') {
      throw new Error('Biblioteca de autenticação local indisponível.');
    }
    supabaseInstancia = sdk.createClient(
      CONFIG_TRANSFERENCIA.supabaseUrl,
      CONFIG_TRANSFERENCIA.supabasePublishableKey
    );
  }
  return supabaseInstancia;
}

function $(id) {
  return document.getElementById(id);
}

function enderecoDeVoltaFixo() {
  // Redirect fixo sem curinga e sem query/hash financeiro.
  const ehLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  return ehLocal ? CONFIG_TRANSFERENCIA.redirectUrlLocal : CONFIG_TRANSFERENCIA.redirectUrlProducao;
}

function limparParametrosAuthUrl() {
  try {
    const temAuthHash = /access_token=|refresh_token=|error_description=|type=magiclink|type=signup/i.test(location.hash);
    const temAuthQuery = /[?&](code|error|error_code|token_hash)=/i.test(location.search);
    if (temAuthHash || temAuthQuery) {
      history.replaceState(history.state, '', location.pathname);
    }
  } catch (_) {}
}

function limparDadosLocaisNavegador(limparCampos) {
  try { localStorage.removeItem(CHAVE_RASCUNHO_LOCAL); } catch (_) {}
  try { sessionStorage.removeItem(CHAVE_RETORNO_AUTH); } catch (_) {}
  if (typeof window.__libmoneyLimparRascunhoLocal === 'function') {
    window.__libmoneyLimparRascunhoLocal(Boolean(limparCampos));
  }
}

function salvarRetornoAuth(consentido) {
  try {
    sessionStorage.setItem(
      CHAVE_RETORNO_AUTH,
      JSON.stringify({ consentido: Boolean(consentido), ts: Date.now() })
    );
  } catch (_) {}
}

function lerRetornoAuth() {
  try {
    const raw = sessionStorage.getItem(CHAVE_RETORNO_AUTH);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || Date.now() - data.ts > 30 * 60 * 1000) {
      sessionStorage.removeItem(CHAVE_RETORNO_AUTH);
      return null;
    }
    return data;
  } catch (_) {
    return null;
  }
}

function limparRetornoAuth() {
  try { sessionStorage.removeItem(CHAVE_RETORNO_AUTH); } catch (_) {}
}

function lerUltimoEnvio() {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_ULTIMO_ENVIO) || 'null');
  } catch (_) {
    return null;
  }
}

function salvarUltimoEnvio(registro) {
  try {
    sessionStorage.setItem(CHAVE_ULTIMO_ENVIO, JSON.stringify(registro));
  } catch (_) {}
}

function limparUltimoEnvio() {
  try { sessionStorage.removeItem(CHAVE_ULTIMO_ENVIO); } catch (_) {}
}

function assinaturaPayload(payload) {
  const txt = JSON.stringify(payload);
  let h = 2166136261;
  for (let i = 0; i < txt.length; i++) {
    h ^= txt.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16) + ':' + txt.length;
}

function validarEnvelope(payload) {
  if (!payload || typeof payload !== 'object') {
    return 'Calcule o resultado primeiro para poder levar os dados para a sua conta.';
  }
  if (!payload.transferencia_id) {
    return 'Não foi possível preparar o envio agora. Recalcule o resultado e tente de novo.';
  }
  const lim = CONFIG_TRANSFERENCIA.limiteItensPorLista;
  if (
    (payload.receitas && payload.receitas.length > lim) ||
    (payload.despesas && payload.despesas.length > lim) ||
    (payload.despesas_variaveis && payload.despesas_variaveis.length > lim)
  ) {
    return `O limite é de até ${lim} itens por lista (receitas, contas fixas e gastos do dia a dia). Reduza a quantidade e tente de novo.`;
  }
  const bytes = new TextEncoder().encode(JSON.stringify(payload)).length;
  if (bytes > CONFIG_TRANSFERENCIA.limitePayloadBytes) {
    return 'Os dados passaram do tamanho máximo aceito. Encurte alguns nomes ou reduza a quantidade de itens e tente de novo.';
  }
  return null;
}

function traduzirErroRpc(error) {
  const code = String(error?.code || '');
  const msg = String(error?.message || '');
  const status = Number(error?.status || 0);

  if (code === 'PT429' || status === 429 || /aguarde|rate|too many/i.test(msg)) {
    return 'Aguarde alguns segundos antes de enviar outra alteração do rascunho.';
  }
  if (code === '42501' || status === 401 || status === 403 || /jwt|not authenticated|permission denied/i.test(msg)) {
    return 'Sua sessão expirou ou não tem permissão para salvar o rascunho. Entre novamente e tente de novo.';
  }
  if (code === '22023') {
    return 'Algum item não seguiu o formato aceito (limite de 50 itens por lista e 64 KiB). Revise os valores e tente de novo.';
  }
  if (code === '42883' || code === 'PGRST202' || status === 404 || /could not find the function|does not exist/i.test(msg)) {
    return 'O salvamento de rascunhos ainda não está ativo neste servidor de teste. Seus dados continuam guardados neste navegador.';
  }
  if (/failed to fetch|networkerror|load failed|offline/i.test(msg)) {
    return 'Não foi possível conectar ao servidor agora. Confira sua internet e tente de novo; seus dados continuam neste navegador.';
  }
  return 'Não foi possível salvar seu rascunho agora. Seus dados continuam neste navegador — tente novamente em instantes.';
}

function traduzirErroApagar(error) {
  const code = String(error?.code || '');
  const msg = String(error?.message || '');
  const status = Number(error?.status || 0);

  if (code === '42501' || status === 401 || status === 403 || /jwt|not authenticated|permission denied/i.test(msg)) {
    return 'Sua sessão expirou ou não tem permissão para apagar o rascunho. Entre novamente e tente de novo.';
  }
  if (code === '22023') {
    return 'Não foi possível identificar o rascunho salvo para apagar. Recarregue a página e tente de novo.';
  }
  if (code === '42883' || code === 'PGRST202' || status === 404 || /could not find the function|does not exist/i.test(msg)) {
    return 'A remoção de rascunhos não está disponível neste servidor agora. Tente novamente mais tarde.';
  }
  if (/failed to fetch|networkerror|load failed|offline/i.test(msg)) {
    return 'Não foi possível conectar ao servidor agora. Confira sua internet e tente de novo.';
  }
  return 'Não foi possível apagar o rascunho agora. Tente novamente em instantes.';
}

function formatarDataCurta(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function iniciarTransferencia() {
  const secao = $('levar-secao');
  if (!secao) return;

  const boxAuth = $('levar-auth');
  const boxLogado = $('levar-logado');
  const boxSucesso = $('levar-sucesso');
  const form = $('levar-form');
  const campoEmail = $('levar-email');
  const campoCodigo = $('levar-codigo');
  const campoSenha = $('levar-senha');
  const caixaCodigo = $('levar-caixa-codigo');
  const caixaSenha = $('levar-caixa-senha');
  const checkConsent = $('levar-consentimento');
  const wrapConsent = $('levar-consent-wrap');
  const btnGoogle = $('levar-google');
  const btnEnviar = $('levar-acao');
  const btnTrocarModo = $('levar-trocar-modo');
  const btnCriarSenha = $('levar-criar-senha');
  const btnVoltarCodigo = $('levar-voltar-codigo');
  const btnReenviarCodigo = $('levar-reenviar-codigo');
  const btnSair = $('levar-sair');
  const btnSairSucesso = $('levar-sair-sucesso');
  const btnReenviar = $('levar-atualizar');
  const btnApagarLogado = $('levar-apagar-logado');
  const btnApagarSucesso = $('levar-apagar-sucesso');
  const boxConfirmarApagar = $('levar-confirmar-apagar');
  const btnConfirmarApagar = $('levar-confirmar-apagar-sim');
  const btnCancelarApagar = $('levar-confirmar-apagar-nao');
  const aviso = $('levar-aviso');
  const quem = $('levar-quem');
  const quemSucesso = $('levar-quem-sucesso');
  const validadeEl = $('levar-validade');
  const linkPrivacidade = $('levar-link-privacidade');
  const linkPlayStore = $('levar-play-store');
  const linkAppWeb = $('levar-app-web');
  const badgeAmbiente = $('levar-badge-ambiente');

  if (linkPrivacidade) linkPrivacidade.href = CONFIG_TRANSFERENCIA.linkPrivacidade;
  if (linkPlayStore) linkPlayStore.href = CONFIG_TRANSFERENCIA.linkPlayStore;
  if (linkAppWeb) linkAppWeb.href = CONFIG_TRANSFERENCIA.linkAppWeb;
  if (badgeAmbiente) {
    badgeAmbiente.hidden = CONFIG_TRANSFERENCIA.ambiente !== 'teste';
  }

  let modo = 'email';
  let sessaoAtual = null;
  let enviando = false;
  let ultimoBotaoApagar = null;

  const rotulosBotao = {
    email: 'Receber código no e-mail',
    codigo: 'Confirmar código e salvar rascunho',
    'senha-entrar': 'Entrar e salvar rascunho',
    'senha-criar': 'Criar conta e salvar rascunho',
    logado: 'Salvar rascunho na minha conta',
  };

  function mostrarAviso(texto, tipo) {
    aviso.textContent = texto || '';
    aviso.className = 'recado' + (tipo ? ' ' + tipo : '');
  }

  function atualizarVisibilidade() {
    const estaLogado = modo === 'logado' || modo === 'salvo';
    boxAuth.hidden = estaLogado;
    boxLogado.hidden = modo !== 'logado';
    boxSucesso.hidden = modo !== 'salvo';
    form.hidden = modo === 'salvo';

    caixaCodigo.hidden = modo !== 'codigo';
    caixaSenha.hidden = modo !== 'senha-entrar' && modo !== 'senha-criar';
    if (campoSenha) {
      campoSenha.autocomplete = modo === 'senha-criar' ? 'new-password' : 'current-password';
      campoSenha.placeholder = modo === 'senha-criar' ? 'crie uma senha (mínimo 6 caracteres)…' : 'sua senha do LibMoney…';
    }

    btnTrocarModo.hidden = modo !== 'email' && modo !== 'codigo';
    btnCriarSenha.hidden = modo !== 'senha-entrar';
    btnVoltarCodigo.hidden = modo !== 'senha-entrar' && modo !== 'senha-criar';
    btnReenviarCodigo.hidden = modo !== 'codigo';

    // Senha e código não ficam no campo depois de entrar.
    if (!estaLogado && boxConfirmarApagar) {
      boxConfirmarApagar.hidden = true;
    }

    if (estaLogado) {
      campoSenha.value = '';
      campoCodigo.value = '';
    }

    if (!enviando && rotulosBotao[modo]) {
      btnEnviar.textContent = rotulosBotao[modo];
      btnEnviar.disabled = false;
    }

    if (sessaoAtual?.user?.email) {
      quem.textContent = sessaoAtual.user.email;
      quemSucesso.textContent = sessaoAtual.user.email;
    }
    atualizarPlano();
  }

  // ---------- Botões do cartão "Plano indicado" ----------
  function cartaoPlanoPago() {
    const alvo = document.querySelector('#r-plano .plano-acoes');
    return alvo && alvo.dataset.plano !== 'gratis' ? alvo : null;
  }

  function atualizarPlano() {
    const alvo = cartaoPlanoPago();
    if (!alvo) return;
    const estado = !sessaoAtual ? 'sem-login' : modo === 'salvo' ? 'salvo' : 'logado';
    const email = sessaoAtual?.user?.email || '';
    if (alvo.dataset.estado === estado + email) return;
    alvo.dataset.estado = estado + email;

    const { plano, nome } = alvo.dataset;
    const assinar = (periodo) => `/assinar?plano=${plano}&amp;periodo=${periodo}`;
    const nota = '<p class="nota">Nada é cobrado antes de você confirmar na página de assinatura.</p>';

    if (estado === 'sem-login') {
      const textoAceite = wrapConsent.querySelector('span').innerHTML.replace(/ id="[^"]*"/g, '');
      alvo.innerHTML =
        '<p class="conta"><b>Crie sua conta para assinar.</b> O botão cria a conta (ou entra, se você já tem), salva este rascunho e traz você de volta para cá.</p>' +
        `<label class="levar-consent"><input type="checkbox" class="plano-aceite" name="consentimento-plano"><span>${textoAceite}</span></label>` +
        '<div class="recado" role="alert"></div>' +
        '<div class="links"><button type="button" class="botao plano-google"><span class="g"></span><span class="rotulo">Criar conta com Google</span></button></div>' +
        '<div class="outras"><button type="button" class="levar-link plano-email">Prefiro usar e-mail</button>' +
        `<a class="levar-link" href="${assinar('anual')}">Já tenho conta: assinar sem salvar o rascunho</a></div>` +
        nota;
      alvo.querySelector('.g').append(btnGoogle.querySelector('svg').cloneNode(true));

      const aceite = alvo.querySelector('.plano-aceite');
      const recado = alvo.querySelector('.recado');
      aceite.checked = checkConsent.checked;
      aceite.addEventListener('change', () => {
        checkConsent.checked = aceite.checked;
        checkConsent.dispatchEvent(new Event('change'));
      });
      alvo.querySelector('.plano-google').addEventListener('click', () => {
        if (!aceite.checked) {
          aceite.closest('label').classList.add('erro');
          recado.textContent = 'Marque a autorização acima para criar a conta e salvar este rascunho.';
          recado.className = 'recado erro';
          aceite.focus();
          return;
        }
        recado.textContent = '';
        recado.className = 'recado';
        entrarComGoogle((texto) => {
          recado.textContent = texto;
          recado.className = 'recado erro';
        });
      });
      alvo.querySelector('.plano-email').addEventListener('click', () => {
        // Falta autorizar: o foco para na caixa. Senão, direto no campo.
        if (!checkConsent.checked) focarNaTela(checkConsent, wrapConsent);
        else focarNaTela(modo === 'codigo' ? campoCodigo : campoEmail);
      });
      return;
    }

    alvo.innerHTML =
      (estado === 'salvo'
        ? '<p class="conta"><b>Rascunho salvo</b> na conta <b class="plano-quem"></b>.</p>'
        : '<p class="conta">Você está na conta <b class="plano-quem"></b>. O rascunho ainda não foi salvo (é opcional).</p>') +
      `<div class="links"><a class="botao" href="${assinar('anual')}">Assinar ${nome} anual</a><a class="botao-2" href="${assinar('mensal')}">Assinar ${nome} mensal</a></div>` +
      (estado === 'logado' ? '<div class="outras"><button type="button" class="levar-link plano-salvar">Salvar o rascunho antes</button></div>' : '') +
      nota;
    alvo.querySelector('.plano-quem').textContent = email;
    alvo.querySelector('.plano-salvar')?.addEventListener('click', () => {
      focarNaTela(checkConsent, wrapConsent);
    });
  }

  function irPara(el, onde = 'start') {
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: parado ? 'auto' : 'smooth', block: onde });
  }

  // Depois de entrar ou salvar, o próximo passo é o cartão. Se ele não cabe na
  // tela, o que precisa aparecer são os botões.
  function mostrarPlano(alvo) {
    const cartao = alvo.closest('.plano-ind');
    if (cartao.offsetHeight <= window.innerHeight - 100) irPara(cartao);
    else irPara(alvo, 'center');
    alvo.querySelector('.botao')?.focus({ preventScroll: true });
  }

  // Recado dentro do cartão, junto dos botões e visível na tela.
  function avisarNoCartao(alvo, texto, tipo) {
    let recado = alvo.querySelector('.recado');
    if (!recado) {
      recado = document.createElement('div');
      recado.setAttribute('role', 'alert');
      alvo.querySelector('.links').before(recado);
    }
    recado.className = 'recado ' + tipo;
    recado.textContent = texto;
    irPara(recado, 'center');
  }

  // Resultado de uma tentativa de salvar: sucesso leva ao plano; falha fica à vista.
  function mostrarResultado(salvou) {
    const alvo = cartaoPlanoPago();
    if (salvou) {
      if (alvo) mostrarPlano(alvo);
      else irPara(secao);
      return;
    }
    if (!aviso.textContent) return;
    if (alvo && sessaoAtual) {
      const texto = aviso.textContent;
      mostrarAviso('', '');
      avisarNoCartao(alvo, texto, 'erro');
    } else {
      irPara(aviso, 'center');
    }
  }

  function focarNaTela(campo, quadro) {
    campo.focus({ preventScroll: true });
    irPara(quadro || campo, 'center');
  }

  function ocuparBotaoPlano(ocupado) {
    const botao = document.querySelector('#r-plano .plano-google');
    if (!botao) return;
    botao.disabled = ocupado;
    botao.querySelector('.rotulo').textContent = ocupado ? 'Abrindo Google…' : 'Criar conta com Google';
  }

  function definirOcupado(ocupado, texto) {
    enviando = ocupado;
    ocuparBotaoPlano(ocupado);
    btnEnviar.disabled = ocupado;
    btnGoogle.disabled = ocupado;
    if (btnReenviar) btnReenviar.disabled = ocupado;
    if (btnApagarLogado) btnApagarLogado.disabled = ocupado;
    if (btnApagarSucesso) btnApagarSucesso.disabled = ocupado;
    if (btnConfirmarApagar) btnConfirmarApagar.disabled = ocupado;
    if (btnCancelarApagar) btnCancelarApagar.disabled = ocupado;
    if (ocupado && texto) {
      btnEnviar.textContent = texto;
    } else if (!ocupado && rotulosBotao[modo]) {
      btnEnviar.textContent = rotulosBotao[modo];
    }
  }

  function checarConsentimento() {
    const ok = Boolean(checkConsent.checked);
    wrapConsent.classList.toggle('erro', !ok);
    if (!ok) {
      mostrarAviso('Marque a autorização acima para enviar seus números ao servidor do LibMoney.', 'erro');
      checkConsent.focus();
    }
    return ok;
  }

  function obterPayloadAtual() {
    if (typeof window.__libmoneyObterPayloadCalculadora !== 'function') return null;
    return window.__libmoneyObterPayloadCalculadora();
  }

  async function enviarRascunho(forcar) {
    if (enviando) return false;
    if (!checarConsentimento()) return false;

    const payload = obterPayloadAtual();
    const erroValidacao = validarEnvelope(payload);
    if (erroValidacao) {
      mostrarAviso(erroValidacao, 'erro');
      return false;
    }

    const userId = sessaoAtual?.user?.id || '';
    const ass = assinaturaPayload(payload);
    const anterior = lerUltimoEnvio();
    if (!forcar && anterior && anterior.userId === userId && anterior.assinatura === ass) {
      exibirSucesso(anterior.resposta);
      return true;
    }

    definirOcupado(true, 'Salvando rascunho…');
    mostrarAviso('', '');

    try {
      const supabase = obterSupabase();
      // Usa exclusivamente a RPC do contrato (sem select/delete direto na tabela).
      const { data, error } = await supabase.rpc(CONFIG_TRANSFERENCIA.rpcSalvar, {
        p_transferencia_id: payload.transferencia_id,
        p_versao: CONFIG_TRANSFERENCIA.versaoPayload,
        p_payload: payload,
      });

      if (error) {
        mostrarAviso(traduzirErroRpc(error), 'erro');
        return false;
      }

      const resposta = data && typeof data === 'object' ? data : { transferencia_id: payload.transferencia_id };
      salvarUltimoEnvio({ userId, assinatura: ass, resposta });
      // Higiene LGPD: limpa o rascunho salvo no localStorage após envio confirmado.
      limparDadosLocaisNavegador(false);
      exibirSucesso(resposta);
      return true;
    } catch (err) {
      mostrarAviso(traduzirErroRpc(err), 'erro');
      return false;
    } finally {
      definirOcupado(false);
    }
  }

  function exibirSucesso(resposta) {
    modo = 'salvo';
    atualizarVisibilidade();
    const expira = formatarDataCurta(resposta?.expira_em);
    validadeEl.textContent = expira
      ? `Fica guardado até ${expira} (com limpeza diária dos vencidos), é apagado ao importar no app ou quando você tocar em "Apagar rascunho", e a cópia deste navegador já foi limpa.`
      : `Fica guardado por até ${CONFIG_TRANSFERENCIA.diasValidade} dias, é apagado ao importar no app e a cópia deste navegador já foi limpa.`;
    mostrarAviso('', '');
    boxSucesso.focus({ preventScroll: true });
  }

  function verificarSeJaEnviou() {
    if (!sessaoAtual?.user?.id) return;
    const payload = obterPayloadAtual();
    if (!payload) return;
    const anterior = lerUltimoEnvio();
    if (anterior && anterior.userId === sessaoAtual.user.id && anterior.assinatura === assinaturaPayload(payload)) {
      exibirSucesso(anterior.resposta);
    } else if (modo === 'salvo') {
      modo = 'logado';
      atualizarVisibilidade();
    }
  }

  async function autenticarPorFormulario() {
    const email = campoEmail.value.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      mostrarAviso('Digite um e-mail válido para criar conta ou entrar.', 'erro');
      campoEmail.focus();
      return false;
    }

    const supabase = obterSupabase();

    if (modo === 'email') {
      definirOcupado(true, 'Enviando código…');
      salvarRetornoAuth(checkConsent.checked);
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: enderecoDeVoltaFixo(),
        },
      });
      definirOcupado(false);
      if (error) {
        mostrarAviso('Não deu para mandar o código agora. Espere um minuto e tente de novo.', 'erro');
        return false;
      }
      modo = 'codigo';
      atualizarVisibilidade();
      mostrarAviso(`Mandamos um código para ${email}. Digite-o abaixo ou toque no link que chegou no e-mail (confira também o spam).`, 'info');
      campoCodigo.focus();
      return false;
    }

    if (modo === 'codigo') {
      const token = campoCodigo.value.trim().replace(/\s+/g, '');
      if (token.length < 6) {
        mostrarAviso('Digite o código completo que chegou no seu e-mail.', 'erro');
        campoCodigo.focus();
        return false;
      }
      definirOcupado(true, 'Conferindo código…');
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: 'email',
      });
      definirOcupado(false);
      if (error) {
        mostrarAviso('Este código não confere ou já venceu. Confira o e-mail mais recente ou peça um novo código.', 'erro');
        campoCodigo.focus();
        return false;
      }
      sessaoAtual = data?.session || (await supabase.auth.getSession()).data?.session || null;
      if (!sessaoAtual) {
        mostrarAviso('Não foi possível abrir sua sessão agora. Tente novamente.', 'erro');
        return false;
      }
      modo = 'logado';
      atualizarVisibilidade();
      return true;
    }

    const password = campoSenha.value;
    if (!password || (modo === 'senha-criar' && password.length < 6)) {
      mostrarAviso(
        modo === 'senha-criar'
          ? 'Crie uma senha com pelo menos 6 caracteres.'
          : 'Digite a senha da sua conta.',
        'erro'
      );
      campoSenha.focus();
      return false;
    }

    if (modo === 'senha-entrar') {
      definirOcupado(true, 'Entrando…');
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      definirOcupado(false);
      if (error) {
        mostrarAviso('E-mail ou senha não conferem. Se você entrou pelo Google ou não tem senha, use o Google ou o código por e-mail.', 'erro');
        return false;
      }
      sessaoAtual = data?.session || null;
      modo = 'logado';
      atualizarVisibilidade();
      return true;
    }

    if (modo === 'senha-criar') {
      definirOcupado(true, 'Criando conta…');
      salvarRetornoAuth(checkConsent.checked);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: enderecoDeVoltaFixo() },
      });
      definirOcupado(false);
      if (error) {
        const jaExiste = /already registered|already exists/i.test(error.message || '');
        mostrarAviso(
          jaExiste
            ? 'Já existe uma conta com este e-mail. Entre com sua senha ou receba um código por e-mail.'
            : 'Não foi possível criar a conta agora. Confira os dados e tente de novo.',
          'erro'
        );
        return false;
      }
      if (!data?.session) {
        mostrarAviso(`Mandamos um link de confirmação para ${email}. Seus números continuam salvos neste navegador: ao confirmar e voltar aqui, basta tocar em salvar.`, 'info');
        return false;
      }
      sessaoAtual = data.session;
      modo = 'logado';
      atualizarVisibilidade();
      return true;
    }

    return false;
  }

  checkConsent.addEventListener('change', () => {
    const aceitePlano = document.querySelector('#r-plano .plano-aceite');
    if (aceitePlano) {
      aceitePlano.checked = checkConsent.checked;
      if (checkConsent.checked) {
        aceitePlano.closest('label').classList.remove('erro');
        const recado = aceitePlano.closest('.plano-acoes').querySelector('.recado');
        recado.textContent = '';
        recado.className = 'recado';
      }
    }
    if (checkConsent.checked) {
      wrapConsent.classList.remove('erro');
      if (aviso.classList.contains('erro') && /autorização/i.test(aviso.textContent)) {
        mostrarAviso('', '');
      }
    }
  });

  async function entrarComGoogle(avisarErro) {
    if (enviando) return;
    mostrarAviso('', '');
    definirOcupado(true, 'Abrindo Google…');
    salvarRetornoAuth(true);
    try {
      const supabase = obterSupabase();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: enderecoDeVoltaFixo() },
      });
      if (error) {
        limparRetornoAuth();
        definirOcupado(false);
        avisarErro('Não deu para abrir o Google agora. Tente entrar com código por e-mail.');
      }
    } catch (_) {
      limparRetornoAuth();
      definirOcupado(false);
      avisarErro('Não deu para conectar agora. Confira sua internet e tente de novo.');
    }
  }

  btnGoogle.addEventListener('click', () => {
    if (!checarConsentimento()) return;
    entrarComGoogle((texto) => mostrarAviso(texto, 'erro'));
  });

  // Voltar do Google pelo botão do navegador pode trazer a página como estava.
  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted) definirOcupado(false);
  });

  window.addEventListener('libmoney:plano-indicado', atualizarPlano);

  btnTrocarModo.addEventListener('click', () => {
    mostrarAviso('', '');
    modo = 'senha-entrar';
    atualizarVisibilidade();
    campoSenha.focus();
  });

  btnCriarSenha.addEventListener('click', () => {
    mostrarAviso('', '');
    modo = 'senha-criar';
    atualizarVisibilidade();
    campoSenha.focus();
  });

  btnVoltarCodigo.addEventListener('click', () => {
    mostrarAviso('', '');
    modo = 'email';
    atualizarVisibilidade();
    campoEmail.focus();
  });

  btnReenviarCodigo.addEventListener('click', () => {
    mostrarAviso('', '');
    modo = 'email';
    atualizarVisibilidade();
    form.requestSubmit();
  });

  async function sairDaConta() {
    if (enviando) return;
    try {
      // 'local': sai só deste navegador, sem derrubar a sessão do app nos outros aparelhos.
      await obterSupabase().auth.signOut({ scope: 'local' });
    } catch (_) {}
    limparUltimoEnvio();
    limparDadosLocaisNavegador(false);
    try { sessionStorage.removeItem(CHAVE_PLANO); } catch (_) {}
    // Recarrega para tirar os números da tela em aparelho compartilhado.
    try { sessionStorage.setItem(CHAVE_SAIU, '1'); } catch (_) {}
    location.replace(location.pathname);
  }

  btnSair.addEventListener('click', sairDaConta);
  btnSairSucesso.addEventListener('click', sairDaConta);

  btnReenviar.addEventListener('click', () => {
    modo = 'logado';
    atualizarVisibilidade();
    enviarRascunho(true);
  });

  function abrirConfirmacaoApagar(origem) {
    if (enviando || !sessaoAtual || !boxConfirmarApagar) return;
    ultimoBotaoApagar = origem || null;
    mostrarAviso('', '');
    boxConfirmarApagar.hidden = false;
    if (btnCancelarApagar) btnCancelarApagar.focus();
  }

  function fecharConfirmacaoApagar(devolverFoco) {
    if (!boxConfirmarApagar) return;
    boxConfirmarApagar.hidden = true;
    if (devolverFoco && ultimoBotaoApagar && !ultimoBotaoApagar.hidden) {
      ultimoBotaoApagar.focus();
    }
  }

  async function apagarRascunho() {
    if (enviando || !sessaoAtual) return;
    definirOcupado(true);
    if (btnConfirmarApagar) btnConfirmarApagar.textContent = 'Apagando rascunho…';
    mostrarAviso('', '');

    try {
      const supabase = obterSupabase();
      const userId = sessaoAtual?.user?.id || '';
      const anterior = lerUltimoEnvio();
      const idLocal = anterior && anterior.userId === userId ? anterior.resposta?.transferencia_id || null : null;

      let acaoFinal = null;

      if (idLocal) {
        const { data, error } = await supabase.rpc(CONFIG_TRANSFERENCIA.rpcApagar, {
          p_transferencia_id: idLocal,
          p_apagar: true,
        });
        if (error) {
          fecharConfirmacaoApagar(false);
          mostrarAviso(traduzirErroApagar(error), 'erro');
          return;
        }
        acaoFinal = data?.acao || null;
      }

      if (acaoFinal !== 'apagado') {
        const { data: ativo, error: errObter } = await supabase.rpc(CONFIG_TRANSFERENCIA.rpcObter);
        if (errObter) {
          fecharConfirmacaoApagar(false);
          mostrarAviso(traduzirErroApagar(errObter), 'erro');
          return;
        }

        const idAtivo = ativo && typeof ativo === 'object' ? ativo.transferencia_id : null;
        if (!idAtivo) {
          limparUltimoEnvio();
          limparDadosLocaisNavegador(false);
          fecharConfirmacaoApagar(false);
          modo = 'logado';
          atualizarVisibilidade();
          mostrarAviso('Não havia nenhum rascunho salvo na sua conta no servidor. A cópia deste navegador foi limpa.', 'info');
          return;
        }

        const { data: resApagar, error: errApagar } = await supabase.rpc(CONFIG_TRANSFERENCIA.rpcApagar, {
          p_transferencia_id: idAtivo,
          p_apagar: true,
        });
        if (errApagar) {
          fecharConfirmacaoApagar(false);
          mostrarAviso(traduzirErroApagar(errApagar), 'erro');
          return;
        }
        acaoFinal = resApagar?.acao || null;
      }

      limparUltimoEnvio();
      limparDadosLocaisNavegador(false);
      fecharConfirmacaoApagar(false);
      modo = 'logado';
      atualizarVisibilidade();
      if (acaoFinal === 'apagado') {
        mostrarAviso('Rascunho apagado da sua conta e deste navegador.', 'info');
      } else {
        mostrarAviso('O rascunho já não estava ativo na sua conta. A cópia deste navegador foi limpa.', 'info');
      }
    } catch (err) {
      fecharConfirmacaoApagar(false);
      mostrarAviso(traduzirErroApagar(err), 'erro');
    } finally {
      if (btnConfirmarApagar) btnConfirmarApagar.textContent = 'Sim, apagar rascunho';
      definirOcupado(false);
    }
  }

  if (btnApagarLogado) {
    btnApagarLogado.addEventListener('click', (ev) => abrirConfirmacaoApagar(ev.currentTarget));
  }
  if (btnApagarSucesso) {
    btnApagarSucesso.addEventListener('click', (ev) => abrirConfirmacaoApagar(ev.currentTarget));
  }
  if (btnCancelarApagar) {
    btnCancelarApagar.addEventListener('click', () => fecharConfirmacaoApagar(true));
  }
  if (btnConfirmarApagar) {
    btnConfirmarApagar.addEventListener('click', apagarRascunho);
  }
  if (boxConfirmarApagar) {
    boxConfirmarApagar.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !enviando) {
        ev.preventDefault();
        fecharConfirmacaoApagar(true);
      }
    });
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (enviando) return;
    if (!checarConsentimento()) return;
    mostrarAviso('', '');

    if (modo === 'logado') {
      mostrarResultado(await enviarRascunho(false));
      return;
    }

    try {
      const autenticou = await autenticarPorFormulario();
      if (autenticou) {
        mostrarResultado(await enviarRascunho(false));
      }
    } catch (_) {
      definirOcupado(false);
      mostrarAviso('Não foi possível conectar ao servidor agora. Tente novamente em instantes.', 'erro');
    }
  });

  window.addEventListener('libmoney:calculadora-calculada', () => {
    verificarSeJaEnviou();
  });

  try {
    if (sessionStorage.getItem(CHAVE_SAIU)) {
      sessionStorage.removeItem(CHAVE_SAIU);
      const recado = $('saiu-aviso');
      if (recado) {
        recado.hidden = false;
        recado.textContent = 'Você saiu da conta e os números foram apagados deste navegador.';
      }
    }
  } catch (_) {}

  (async function restaurarSessao() {
    atualizarVisibilidade();
    const retorno = lerRetornoAuth();
    try {
      const supabase = obterSupabase();
      const { data } = await supabase.auth.getSession();
      const sessao = data?.session || null;

      if (sessao) {
        sessaoAtual = sessao;
        modo = 'logado';
        limparParametrosAuthUrl();
        atualizarVisibilidade();

        if (retorno) {
          if (retorno.consentido) checkConsent.checked = true;
          if (typeof window.__libmoneyAbrirResultadoSalvo === 'function') {
            window.__libmoneyAbrirResultadoSalvo();
          }
          let salvou = false;
          if (retorno.consentido && obterPayloadAtual()) {
            salvou = await enviarRascunho(false);
          } else {
            limparRetornoAuth();
          }
          if (retorno.consentido) mostrarResultado(salvou);
          else irPara(secao);
        } else {
          verificarSeJaEnviou();
        }
      } else if (retorno && typeof window.__libmoneyAbrirResultadoSalvo === 'function') {
        // Saiu para entrar e voltou sem sessão: reabre o resultado e o plano.
        window.__libmoneyAbrirResultadoSalvo();
        if (retorno.consentido) {
          checkConsent.checked = true;
          checkConsent.dispatchEvent(new Event('change'));
        }
        limparRetornoAuth();
        limparParametrosAuthUrl();
        if (obterPayloadAtual()) {
          const texto = 'Você ainda não entrou. Seus números continuam aqui: tente de novo quando quiser.';
          const alvo = cartaoPlanoPago();
          if (alvo) {
            avisarNoCartao(alvo, texto, 'info');
          } else {
            mostrarAviso(texto, 'info');
            irPara(aviso, 'center');
          }
        }
      }

      supabase.auth.onAuthStateChange((evento, novaSessao) => {
        if (evento === 'SIGNED_IN' && novaSessao) {
          sessaoAtual = novaSessao;
          if (modo !== 'salvo') {
            modo = 'logado';
            atualizarVisibilidade();
          }
          limparParametrosAuthUrl();
        } else if (evento === 'SIGNED_OUT') {
          sessaoAtual = null;
          modo = 'email';
          atualizarVisibilidade();
        }
      });
    } catch (_) {
      // Sem rede ao abrir a página: a calculadora local continua funcionando normalmente.
    }
  })();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', iniciarTransferencia);
} else {
  iniciarTransferencia();
}
