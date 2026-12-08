(() => {
  'use strict';
  const html = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const menos = matchMedia('(prefers-reduced-motion: reduce)');
  const largo = matchMedia('(min-width: 60rem)');
  const imprimir = html.classList.contains('print');
  const inteiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const reais = (n) => (n < 0 ? '−' : '') + inteiro.format(Math.abs(Math.round(n)));
  const entre = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  let parado = false;

  /* ---------- o Lib: as mesmas formas e cores do desenho do app ---------- */
  const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const e = (x, y, rx, ry, f, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" opacity="${o}"/>`;
  const p = (d, f, cls = '') => `<path ${cls ? `class="${cls}" ` : ''}d="${d}" fill="${f}"/>`;
  const t = (d, s, w) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const broto = (a, b) => `<g class="broto">${p(a, '#22C55E')}${p(b, '#7ED957')}</g>`;
  const brotoA = 'M60 28 C55 18 58 9 66 8 C68 16 66 23 60 28 Z';
  const brotoB = 'M60 28 C62 20 69 17 76 19 C73 26 67 29 60 28 Z';
  const pes = t('M51 104 v8 M69 104 v8', '#C98112', 3.5);
  const corpo = c(60, 66, 40, '#1F8F55') + e(60, 83, 25, 19, '#EAF7ED');
  const asa = (cls, d) => `<g class="${cls}">${p(d, '#176E42')}</g>`;
  const feliz = `<g class="humor h-feliz"><g class="respira">${broto(brotoA, brotoB)}${pes}${corpo}
    ${asa('asa-d', 'M97 62 C106 70 104 86 92 93 C88 82 89 70 97 62 Z')}${asa('asa-e', 'M23 62 C14 70 16 86 28 93 C32 82 31 70 23 62 Z')}
    <g class="olhos">${c(48, 57, 10, '#fff')}${c(72, 57, 10, '#fff')}${c(50, 58, 5, '#141714')}${c(74, 58, 5, '#141714')}${c(52, 56, 1.7, '#fff')}${c(76, 56, 1.7, '#fff')}</g>
    ${e(37, 72, 5, 3, '#F28CA0', .6)}${e(83, 72, 5, 3, '#F28CA0', .6)}${p('M55 68 L65 68 L60 75 Z', '#E2A43D')}</g></g>`;
  const preocupado = `<g class="humor h-preocupado"><g class="tremor"><g class="respira">
    ${broto('M60 28 C57 19 56 12 61 9 C65 15 64 22 60 28 Z', 'M60 28 C64 23 70 23 74 26 C70 30 65 30 60 28 Z')}${pes}${corpo}
    ${asa('asa-d', 'M97 64 C106 72 104 88 92 94 C88 84 89 72 97 64 Z')}${asa('asa-e', 'M23 64 C14 72 16 88 28 94 C32 84 31 72 23 64 Z')}
    ${t('M39 46 L55 42', '#0F4D2E', 3.2)}${t('M81 46 L65 42', '#0F4D2E', 3.2)}
    <g class="olhos">${c(48, 58, 10, '#fff')}${c(72, 58, 10, '#fff')}${c(48, 61, 4, '#141714')}${c(72, 61, 4, '#141714')}${c(49.5, 59.5, 1.3, '#fff')}${c(73.5, 59.5, 1.3, '#fff')}</g>
    ${p('M56 71 L64 71 L60 76 Z', '#E2A43D')}</g></g>${p('M95 30 C90 38 90 43 95 43 C100 43 100 38 95 30 Z', '#6C9CE9', 'gota')}</g>`;
  const comemorando = `<g class="humor h-comemorando">
    ${p('M8 -4 L10 2 L16 4 L10 6 L8 12 L6 6 L0 4 L6 2 Z', '#E2A43D', 'estrela')}${p('M112 -6 L113.5 -1 L118 .5 L113.5 2 L112 7 L110.5 2 L106 .5 L110.5 -1 Z', '#E2A43D', 'estrela')}${p('M118 40 L119 43 L122 44 L119 45 L118 48 L117 45 L114 44 L117 43 Z', '#7ED957', 'estrela')}
    <g class="festa">${broto(brotoA, brotoB)}${pes}${asa('asa-e', 'M25 60 C12 50 8 36 14 26 C22 36 29 46 32 56 Z')}${asa('asa-d', 'M95 60 C108 50 112 36 106 26 C98 36 91 46 88 56 Z')}${corpo}
    ${t('M40 59 Q48 49 56 59', '#141714', 4)}${t('M64 59 Q72 49 80 59', '#141714', 4)}${e(37, 70, 6, 3.5, '#F28CA0', .75)}${e(83, 70, 6, 3.5, '#F28CA0', .75)}
    ${p('M53 66 L67 66 L60 78 Z', '#E2A43D')}${p('M55.5 70 L64.5 70 L60 77 Z', '#B7741A')}</g></g>`;
  $$('[data-lib]').forEach((el) => {
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'Lib, o passarinho do LibMoney');
    el.innerHTML = `<svg viewBox="-10 -16 140 140" aria-hidden="true"><g class="pulo">${feliz}${preocupado}${comemorando}</g></svg>`;
    el.addEventListener('click', () => marcar(el, 'pulou'));
  });
  function marcar(el, cls) {
    if (parado || menos.matches) return;
    el.classList.remove('pulou', 'trocou');
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function humor(el, qual) {
    if (el.dataset.humor === qual) return;
    el.dataset.humor = qual;
    marcar(el, 'trocou');
  }

  /* ---------- a cena: o mês passando ---------- */
  const cena = $('#cena');
  const elDia = $('#cena-dia'), elSaldo = $('#cena-saldo'), elFrase = $('#cena-frase');
  const range = $('#dia'), tocar = $('#tocar'), tocarTexto = $('#tocar-texto'), aviso = $('#cena-aviso');
  const segs = [$('.g-seg-a'), $('.g-seg-queda'), $('.g-seg-b'), $('.g-seg-sobe'), $('.g-seg-c')];
  const eixo = ['X', 'Y', 'X', 'Y', 'X'];
  const areas = [[$('.g-area-a'), 0], [$('.g-area-b'), 2], [$('.g-area-c'), 4]];
  const ponto = $('.g-ponto');
  const libCena = $('.cena [data-lib]');
  let s = 2.7;

  /* s vai de 0 a 5: dias 7 a 28, queda da fatura, dias 28 a 30, entrada, dia 31 */
  const saldoEm = (v) => v <= 1 ? 2730 : v < 2 ? mix(2730, -390, v - 1) : v <= 3 ? -390 : v < 4 ? mix(-390, 710, v - 3) : 710;
  const diaEm = (v) => v < 1 ? Math.min(27, 7 + Math.floor(v * 21 + 1e-6)) : v < 2.75 ? 28 : v < 3 ? 29 : v < 4.6 ? 30 : 31;
  const sDoDia = (d) => d < 28 ? (d - 7) / 21 : d === 28 ? 2.7 : d === 29 ? 2.99 : d === 30 ? 4.2 : 5;
  const yDe = (n) => 79.5 - n * (73.5 / 2730);
  const pontoEm = (v) => v <= 1 ? [66 * v, 6] : v < 2 ? [66, yDe(saldoEm(v))] : v <= 3 ? [66 + 22 * (v - 2), 90] : v < 4 ? [88, yDe(saldoEm(v))] : [88 + 12 * (v - 4), 60.4];

  let estadoAntes = cena.dataset.estado;
  function desenhar(v) {
    s = v;
    segs.forEach((seg, i) => { seg.style.transform = `scale${eixo[i]}(${entre(v - i).toFixed(4)})`; });
    areas.forEach(([a, i]) => { a.style.transform = `scaleX(${entre(v - i).toFixed(4)})`; });
    const [x, y] = pontoEm(v);
    ponto.style.transform = `translate(${x.toFixed(2)}%, ${y.toFixed(2)}%)`;
    const saldo = saldoEm(v), dia = diaEm(v);
    const estado = saldo < 0 ? 'falta' : v >= 3 ? 'volta' : 'sobra';
    elDia.textContent = dia;
    elSaldo.textContent = reais(saldo);
    range.value = dia;
    range.setAttribute('aria-valuetext', `Dia ${dia}: saldo ${reais(saldo)}`);
    cena.classList.toggle('fatura-caiu', v > .93);
    if (estado !== estadoAntes) {
      cena.dataset.estado = estado;
      elFrase.textContent = estado === 'falta' ? 'A fatura venceu. Falta dinheiro.' : estado === 'volta' ? 'Entra dinheiro, mas só no dia 30.' : 'Parece que sobra.';
      if (estado === 'falta') {
        humor(libCena, 'preocupado');
        if (tocando) { cena.classList.remove('impacto'); void cena.offsetWidth; cena.classList.add('impacto'); }
      } else humor(libCena, 'feliz');
      estadoAntes = estado;
    }
  }

  /* roteiro de abertura: a fatura aparece em 1,1 s, a queda começa em 1,35 s e para no dia 28 (a dor) aos 2,8 s */
  const vaiEVem = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const saiForte = (k) => 1 - Math.pow(1 - k, 3);
  const roteiro = [[0, 0], [150, 0], [1100, .94, vaiEVem], [1350, 1], [2100, 2, saiForte], [2800, 2.7, saiForte]];
  const FIM = roteiro[roteiro.length - 1][0];
  let tocando = false, relogio = 0, anterior = 0, quadro = 0;
  const noTempo = (ms) => {
    for (let i = 1; i < roteiro.length; i++) {
      const [t1, v1, curva] = roteiro[i];
      const [t0, v0] = roteiro[i - 1];
      if (ms <= t1) return mix(v0, v1, (curva || ((k) => k))((ms - t0) / (t1 - t0)));
    }
    return roteiro[roteiro.length - 1][1];
  };
  function rotulo() {
    tocar.dataset.tocando = tocando ? 'sim' : 'nao';
    tocarTexto.textContent = tocando ? 'Pausar' : relogio > 0 && relogio < FIM ? 'Continuar' : 'Ver de novo';
  }
  function passo(agora) {
    relogio += Math.min(250, Math.max(0, agora - anterior));
    anterior = agora;
    desenhar(noTempo(relogio));
    if (relogio < FIM) quadro = requestAnimationFrame(passo);
    else { tocando = false; rotulo(); }
  }
  function iniciar(doZero) {
    cancelAnimationFrame(quadro);
    if (doZero || relogio >= FIM || relogio === 0) relogio = 0;
    tocando = true; rotulo();
    anterior = performance.now();
    desenhar(noTempo(relogio));
    quadro = requestAnimationFrame(passo);
  }
  function pausar() {
    cancelAnimationFrame(quadro);
    tocando = false; rotulo();
  }
  tocar.addEventListener('click', () => {
    if (tocando) return pausar();
    if (parado) soltar();
    iniciar(false);
  });
  range.addEventListener('input', () => {
    pausar(); relogio = 0; rotulo();
    desenhar(sDoDia(+range.value));
  });
  range.addEventListener('change', () => { aviso.textContent = `Dia ${range.value}: saldo ${elSaldo.textContent}. ${elFrase.textContent}`; });

  tocar.hidden = menos.matches;
  const pedido = +new URLSearchParams(location.search).get('dia');
  if (pedido >= 7 && pedido <= 31) desenhar(sDoDia(pedido));
  else if (menos.matches || imprimir) desenhar(2.7);
  else iniciar(true);
  menos.addEventListener('change', () => { tocar.hidden = menos.matches; if (menos.matches) { pausar(); desenhar(2.7); } });

  /* ---------- pausar todo o movimento ---------- */
  const botaoParar = $('#parar');
  function soltar() {
    parado = false; html.classList.remove('parado');
    botaoParar.setAttribute('aria-pressed', 'false');
  }
  botaoParar.addEventListener('click', () => {
    if (parado) return soltar();
    parado = true; html.classList.add('parado');
    botaoParar.setAttribute('aria-pressed', 'true');
    if (tocando) pausar();
  });

  /* ---------- revelar na rolagem e pausar o que está fora da tela ---------- */
  const blocos = $$('[data-revela]');
  if ('IntersectionObserver' in window && !imprimir) {
    const ver = new IntersectionObserver((lista) => lista.forEach((x) => {
      if (!x.isIntersecting) return;
      x.target.classList.add('visto'); ver.unobserve(x.target);
    }), { rootMargin: '0px 0px -18% 0px' });
    blocos.forEach((b) => ver.observe(b));
    const fora = new IntersectionObserver((lista) => lista.forEach((x) => x.target.classList.toggle('fora', !x.isIntersecting)));
    $$('[data-lib]').forEach((l) => fora.observe(l));
  } else blocos.forEach((b) => b.classList.add('visto'));

  /* ---------- como funciona: o passo muda conforme a rolagem (nativa) ---------- */
  const grade = $('#como-grade');
  const itens = $$('.passos li');
  let olho = null;
  function observarPassos() {
    if (olho) olho.disconnect();
    if (!('IntersectionObserver' in window) || imprimir) return;
    olho = new IntersectionObserver((lista) => lista.forEach((x) => {
      if (x.isIntersecting) grade.dataset.passo = x.target.dataset.passo;
    }), { rootMargin: largo.matches ? '-48% 0px -48% 0px' : '-76% 0px -10% 0px' });
    itens.forEach((li) => olho.observe(li));
  }
  grade.dataset.passo = imprimir ? '3' : '1';
  observarPassos();
  largo.addEventListener('change', observarPassos);
  $$('[data-ir]').forEach((b) => b.addEventListener('click', () => {
    grade.dataset.passo = b.dataset.ir;
    b.closest('li').scrollIntoView({ block: largo.matches ? 'center' : 'end', behavior: menos.matches || parado ? 'auto' : 'smooth' });
  }));

  /* ---------- agir: antecipar parte da entrada do dia 30 ---------- */
  const painel = $('#painel'), antecipar = $('#antecipar'), agua = $('#agua');
  const libPainel = $('#painel [data-lib]');
  function simular() {
    const a = +antecipar.value, saldo = -390 + a;
    painel.dataset.estado = saldo >= 0 ? 'ok' : 'falta';
    $('#antecipar-valor').textContent = reais(a);
    $('#agir-saldo').textContent = (saldo > 0 ? '+' : '') + reais(saldo);
    const frase = saldo < 0 ? `Faltam ${reais(-saldo)}.` : saldo === 0 ? 'Zera o buraco, sem sobra.' : saldo <= 50 ? `Dá para pagar. Sobra só ${reais(saldo)}.` : `Dá para pagar. Sobram ${reais(saldo)}.`;
    $('#agir-frase').textContent = frase;
    antecipar.setAttribute('aria-valuetext', `${reais(a)} antecipados. No dia 28: ${frase}`);
    /* o zero do medidor fica em 65%: −390 é vazio, +210 é cheio */
    agua.style.transform = `translateX(${(-100 + (a / 600) * 100).toFixed(2)}%)`;
    humor(libPainel, saldo > 0 ? 'comemorando' : saldo === 0 ? 'feliz' : 'preocupado');
  }
  antecipar.addEventListener('input', simular);
  let deslize = 0;
  $('#atalho').addEventListener('click', () => {
    cancelAnimationFrame(deslize);
    const de = +antecipar.value, para = de === 400 ? 0 : 400;
    $('#atalho').textContent = para === 400 ? 'Voltar para zero' : 'E se fossem R$ 400?';
    if (menos.matches || parado) { antecipar.value = para; return simular(); }
    const t0 = performance.now();
    const anda = (agora) => {
      const k = entre((agora - t0) / 700);
      antecipar.value = Math.round(mix(de, para, saiForte(k)) / 10) * 10;
      simular();
      if (k < 1) deslize = requestAnimationFrame(anda);
    };
    deslize = requestAnimationFrame(anda);
  });
  $('#controles').hidden = false;
  simular();

  /* ---------- preços ---------- */
  $$('input[name=periodo]').forEach((r) => r.addEventListener('change', () => {
    $$('.plano [data-anual]').forEach((el) => { el.textContent = el.dataset[r.value]; });
    $$('[data-assinar]').forEach((a) => { a.href = `/assinar?plano=${a.dataset.assinar}&periodo=${r.value}`; });
  }));

  /* ---------- começo rápido da calculadora: passa o saldo só no navegador (sessionStorage, ou # como reserva) ---------- */
  const calcForm = $('#calc-inicio');
  if (calcForm) {
    calcForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const campo = $('#calc-saldo');
      const destino = calcForm.getAttribute('action') || '/calculadora';
      const limpo = campo ? campo.value.trim().replace(/[^\d.,-]/g, '') : '';
      let salvo = false;
      try {
        if (limpo) { sessionStorage.setItem('libmoney.calculadora.saldoInicio', limpo); salvo = true; }
        else sessionStorage.removeItem('libmoney.calculadora.saldoInicio');
      } catch (e) {}
      location.href = limpo && !salvo ? `${destino}#saldo=${encodeURIComponent(limpo)}` : destino;
    });
  }
})();
