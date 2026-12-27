(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reais = (n) => (n < 0 ? '−' : '') + 'R$\u00a0' + Math.abs(n).toLocaleString('pt-BR');
  const grande = (el, n) => { el.innerHTML = `<small>${n < 0 ? '−' : ''}R$</small>${Math.abs(n).toLocaleString('pt-BR')}`; };

  const abre = $('.abre'), menu = $('#menu');
  const fechar = () => { menu.classList.remove('aberto'); abre.setAttribute('aria-expanded', 'false'); abre.setAttribute('aria-label', 'Abrir o menu'); };
  abre.addEventListener('click', () => {
    if (menu.classList.contains('aberto')) return fechar();
    menu.classList.add('aberto'); abre.setAttribute('aria-expanded', 'true'); abre.setAttribute('aria-label', 'Fechar o menu');
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) fechar(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('aberto')) { fechar(); abre.focus(); } });

  /* O mês do exemplo: 2.730 até a fatura do dia 28, −390 até a entrada do dia 30, 710 depois. */
  const mes = $('#mes'), regua = $('#m-regua');
  const saldoNo = (d) => d < 28 ? 2730 : d < 30 ? -390 : 710;
  function mostrar(d) {
    const v = saldoNo(d), x = (d - 7) / 24 * 100, y = v === 2730 ? 6.2 : v < 0 ? 94.1 : 63.1;
    let t = `M0 6.2H${Math.min(x, 87.5)}`;
    if (d >= 28) t += `V94.1H${Math.min(x, 95.83)}`;
    if (d >= 30) t += `V63.1H${x}`;
    $('#m-feito').setAttribute('d', t);
    $('#m-ponto').style.cssText = `left:${x}%;top:${y}%`;
    $('#m-dia').textContent = d;
    grande($('#m-valor'), v);
    $('#m-frase').textContent = d < 28 ? 'Parece que sobra.' : d < 30 ? 'A fatura venceu. Falta dinheiro.' : 'Entra dinheiro, mas só no dia 30.';
    mes.dataset.estado = v < 0 ? 'falta' : 'sobra';
    mes.classList.toggle('caiu', d >= 28);
    regua.value = d;
    regua.setAttribute('aria-valuetext', `Dia ${d}: saldo ${reais(v)}`);
  }
  let quadro = 0;
  regua.addEventListener('input', () => { cancelAnimationFrame(quadro); mostrar(+regua.value); });
  /* Toca uma vez, quando o gráfico aparece, e para no dia da falta. Sem script
     ou com movimento reduzido, a página já nasce no dia 28. */
  if (!quieto && 'IntersectionObserver' in window) {
    const olho = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      olho.disconnect();
      const t0 = performance.now();
      const anda = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / 1700));
        mostrar(7 + Math.floor(21 * k));
        if (k < 1) quadro = requestAnimationFrame(anda);
      };
      quadro = requestAnimationFrame(anda);
    }, { threshold: .6 });
    olho.observe($('.linha'));
  }

  const antes = $('#s-regua');
  function simular() {
    const a = +antes.value, v = a - 390;
    const frase = v < 0 ? `Faltam ${reais(-v)}.` : v === 0 ? 'Zera o buraco, sem sobra.' : `Dá para pagar. ${v <= 50 ? 'Sobra só' : 'Sobram'} ${reais(v)}.`;
    grande($('#s-valor'), v);
    if (v > 0) $('#s-valor small').textContent = '+R$';
    $('#s-antes').textContent = reais(a);
    $('#s-frase').textContent = frase;
    $('#simula').dataset.estado = v < 0 ? 'falta' : 'ok';
    $('#s-lib').dataset.humor = v > 0 ? 'comemorando' : v === 0 ? 'feliz' : 'preocupado';
    antes.setAttribute('aria-valuetext', `${reais(a)} antecipados. No dia 28: ${frase}`);
  }
  antes.addEventListener('input', simular);
  simular();

  const periodo = (p) => {
    document.querySelectorAll('.plano [data-anual]').forEach((el) => { el.textContent = el.dataset[p]; });
    document.querySelectorAll('[data-assinar]').forEach((a) => { a.href = `/assinar?plano=${a.dataset.assinar}&periodo=${p}`; });
  };
  document.querySelectorAll('input[name=periodo]').forEach((r) => r.addEventListener('change', () => periodo(r.value)));
  /* O navegador pode voltar à página com "Mensal" ainda marcado. */
  periodo($('input[name=periodo]:checked').value);

  /* O saldo vai para a calculadora pelo próprio navegador, nunca no endereço
     enviado ao servidor: é a mesma chave que ela já lê. */
  $('#calc-inicio').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const limpo = $('#calc-saldo').value.trim().replace(/[^\d.,-]/g, '');
    let salvo = false;
    try {
      if (limpo) { sessionStorage.setItem('libmoney.calculadora.saldoInicio', limpo); salvo = true; }
      else sessionStorage.removeItem('libmoney.calculadora.saldoInicio');
    } catch (e) {}
    location.href = limpo && !salvo ? `/calculadora#saldo=${encodeURIComponent(limpo)}` : '/calculadora';
  });
})();
