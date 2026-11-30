/* FÉRIAS — simulação com 2 cenários lado a lado + mini-calculadora. */
(function () {
  'use strict';
  window.Render = window.Render || {};

  function cenarios(base) {
    var C = window.Calc;
    var a = C.ferias(Object.assign({}, base, { diasVenda: 0 }));
    var b = C.ferias(Object.assign({}, base, { diasVenda: base.diasVendaB }));
    return [a, b];
  }

  /** Tabela comparativa A × B (com explicações). */
  function comparativo(a, b, rotA, rotB) {
    var U = window.UI, n = U.n, e = U.esc, C = window.Calc;
    function linha(tipo, desc, va, vb, info) {
      var id = U.proximoId();
      var fmt = function (v) { return v == null ? '—' : n(v); };
      return '<tr class="lin ' + (tipo === 'p' ? 'lin-p' : 'lin-d') + '"><td>' + e(desc) + ' ' + U.infoBtn(id, desc) + '</td><td class="c-val">' + fmt(va) + '</td><td class="c-val">' + fmt(vb) + '</td></tr>' +
        '<tr class="info-row" id="' + id + '" hidden><td colspan="3">' + U.infoHtml(info) + '</td></tr>';
    }
    function irCalc(x) {
      if (x.irrf.aliquota === 0) return 'base ' + C.moeda(x.irrf.base) + ' isenta';
      return 'base ' + C.moeda(x.irrf.base) + ' × ' + C.fmtPct(x.irrf.aliquota) + ' − ' + C.moeda(x.irrf.deduzir) + ' = ' + C.moeda(x.irrf.impostoTabela) + '; redutor − ' + C.moeda(x.irrf.redutor) + ' = ' + C.moeda(x.irrf.valor);
    }
    return '<div class="tabela-rolagem"><table class="doc-tabela t-comp">' +
      '<thead><tr><th>Verba</th><th class="c-val">' + e(rotA) + '</th><th class="c-val">' + e(rotB) + '</th></tr></thead><tbody>' +
      linha('p', 'Férias (' + a.diasGozo + ' / ' + b.diasGozo + ' dias)', a.ferias, b.ferias,
        { oque: 'Remuneração dos dias de descanso, com a média das variáveis.', base: 'CLT, art. 129, 130 e 142, §5º.', calc: 'Base ' + C.moeda(a.base) + ' ÷ 30 × dias de gozo: A = ' + C.moeda(a.ferias) + '; B = ' + C.moeda(b.ferias) + '.' }) +
      linha('p', '1/3 constitucional', a.terco, b.terco,
        { oque: 'Adicional de um terço sobre as férias gozadas.', base: 'CF, art. 7º, XVII.', calc: 'Férias ÷ 3: A = ' + C.moeda(a.terco) + '; B = ' + C.moeda(b.terco) + '.' }) +
      linha('p', 'Abono pecuniário (' + b.diasVenda + ' dias)', a.abono || null, b.abono || null,
        { oque: 'Venda de até 1/3 das férias (10 dias), a pedido do empregado. Isento de INSS e IRRF.', base: 'CLT, art. 143 e 144; IN RFB 1.500/2014.', calc: 'Base ÷ 30 × ' + b.diasVenda + ' = ' + C.moeda(b.abono) + '.' }) +
      linha('p', '1/3 sobre o abono', a.tercoAbono || null, b.tercoAbono || null,
        { oque: 'Terço constitucional sobre os dias vendidos. Também isento.', base: 'CF, art. 7º, XVII; Solução de Consulta COSIT.', calc: C.moeda(b.abono) + ' ÷ 3 = ' + C.moeda(b.tercoAbono) + '.' }) +
      '<tr class="tot"><td>Total bruto</td><td class="c-val">' + n(a.bruto) + '</td><td class="c-val">' + n(b.bruto) + '</td></tr>' +
      linha('d', 'INSS (sobre férias + 1/3)', a.inss.valor, b.inss.valor,
        { oque: 'Contribuição previdenciária sobre férias gozadas + 1/3. O abono não paga INSS.', base: 'Lei 8.212/1991, art. 28, §9º, "e", 6.', calc: 'A: ' + C.moeda(a.ferias + a.terco) + ' × ' + C.fmtPct(a.inss.aliquota) + ' − ' + C.moeda(a.inss.deduzir) + ' = ' + C.moeda(a.inss.valor) + '. B: ' + C.moeda(b.ferias + b.terco) + ' × ' + C.fmtPct(b.inss.aliquota) + ' − ' + C.moeda(b.inss.deduzir) + ' = ' + C.moeda(b.inss.valor) + '.' }) +
      linha('d', 'IRRF (com redutor)', a.irrf.valor, b.irrf.valor,
        { oque: 'Imposto de renda sobre férias + 1/3, calculado separado do salário do mês. Abono é isento.', base: 'Lei 7.713/1988; RIR/2018, art. 682; Lei 15.270/2025.', calc: 'A: ' + irCalc(a) + '. B: ' + irCalc(b) + '.' }) +
      '<tr class="tot"><td>Total de descontos</td><td class="c-val">' + n(a.descontos) + '</td><td class="c-val">' + n(b.descontos) + '</td></tr>' +
      '</tbody><tfoot>' +
      '<tr class="liq"><td>Líquido a receber</td><td class="c-val">R$ ' + n(a.liquido) + '</td><td class="c-val">R$ ' + n(b.liquido) + '</td></tr>' +
      '<tr class="sub"><td>Base INSS</td><td class="c-val">' + n(a.inss.base) + '</td><td class="c-val">' + n(b.inss.base) + '</td></tr>' +
      '<tr class="sub"><td>Base IRRF</td><td class="c-val">' + n(a.irrf.base) + '</td><td class="c-val">' + n(b.irrf.base) + '</td></tr>' +
      '<tr class="sub"><td>Faixa IRRF</td><td class="c-val">' + C.descricaoFaixaIR(a.irrf) + '</td><td class="c-val">' + C.descricaoFaixaIR(b.irrf) + '</td></tr>' +
      '</tfoot></table></div>';
  }

  function comentario(a, b) {
    var C = window.Calc, dif = window.Calc.r2(b.liquido - a.liquido);
    if (dif > 0) return 'Vender ' + b.diasVenda + ' dias aumenta o líquido em ' + C.moeda(dif) + ', porque o abono é isento de INSS e IRRF.';
    if (dif < 0) return 'Neste caso, vender ' + b.diasVenda + ' dias reduz o líquido em ' + C.moeda(-dif) + '.';
    return 'Vender ou não vender dias não muda o líquido neste caso.';
  }

  window.Render.ferias = function (docEl, calcEl) {
    var U = window.UI, C = window.Calc, CFG = window.CONFIG, e = U.esc, n = U.n;
    var fcfg = CFG.ferias;
    var func = CFG.holerites.find(function (h) { return h.id === fcfg.funcionario; });
    var hol = C.holerite(func);
    var media = C.r2(hol.linhas.filter(function (l) { return l.cod === '010' || l.cod === '015' || l.cod === '020' || l.cod === '025'; }).reduce(function (s, l) { return s + l.valor; }, 0));
    var base = { salario: func.salario, mediaVariaveis: media, dependentes: fcfg.dependentesIR, diasVendaB: fcfg.diasVendaCenarioB, inicioGozo: fcfg.inicioGozo };
    var cs = cenarios(base), a = cs[0], b = cs[1];

    var conf = [
      { item: 'Férias (dias de descanso)', aplicado: true, obs: 'Base: salário + média das variáveis.' },
      { item: '1/3 constitucional', aplicado: true, obs: 'Sobre os dias gozados (e sobre o abono no cenário B).' },
      { item: 'Abono pecuniário (venda de 10 dias)', aplicado: true, obs: 'Cenário B; isento de INSS e IRRF.' },
      { item: 'Média de variáveis', aplicado: true, obs: 'Horas extras + DSR: R$ ' + n(media) + '.' },
      { item: 'INSS', aplicado: true, obs: 'Só sobre férias gozadas + 1/3.' },
      { item: 'IRRF', aplicado: true, obs: 'Separado do salário do mês, com redutor da Lei 15.270/2025.' },
      { item: 'Pagamento até 2 dias antes', aplicado: true, obs: 'Pagar até ' + a.pagamentoAte + ' (CLT, art. 145).' },
      { item: 'Aviso de férias com 30 dias', aplicado: true, obs: 'Entregar o aviso por escrito até ' + C.fmtData(C.addDias(C.data(fcfg.inicioGozo), -30)) + ' (CLT, art. 135).' },
      { item: 'FGTS sobre férias', aplicado: true, obs: 'Depositado pela empresa, não descontado.' },
      { item: 'Férias em dobro', aplicado: false, obs: 'as férias estão sendo concedidas dentro do período concessivo.' }
    ];

    docEl.innerHTML = '<article class="doc" id="doc-ferias" aria-label="Simulação de férias">' +
      U.barraHtml('Simulação de férias') +
      '<div class="folha">' +
      U.cabecalhoEmpresa('Aviso e Recibo de Férias — Simulação', 'Período aquisitivo: ' + e(fcfg.periodoAquisitivo)) +
      '<div class="doc-func">' +
        '<div><span>Matrícula</span>' + e(func.matricula) + '</div>' +
        '<div class="larga"><span>Nome do funcionário</span>' + e(func.nome) + '</div>' +
        '<div><span>Cargo</span>' + e(func.cargo) + '</div>' +
        '<div><span>Departamento</span>' + e(func.departamento) + '</div>' +
        '<div><span>Salário base</span>R$ ' + n(func.salario) + '</div>' +
        '<div><span>Média de variáveis</span>R$ ' + n(media) + '</div>' +
        '<div><span>Base de cálculo</span>R$ ' + n(a.base) + '</div>' +
        '<div><span>Dependentes IR</span>' + fcfg.dependentesIR + '</div>' +
      '</div>' +
      '<div class="cenarios">' +
        '<div class="cen"><strong>Cenário A — 30 dias gozados</strong>Gozo de ' + a.inicioGozo + ' a ' + a.fimGozo + ' · retorno ' + a.retorno + '</div>' +
        '<div class="cen"><strong>Cenário B — 20 dias + vende 10 (abono)</strong>Gozo de ' + b.inicioGozo + ' a ' + b.fimGozo + ' · retorno ' + b.retorno + '</div>' +
      '</div>' +
      comparativo(a, b, 'Cenário A — 30 dias', 'Cenário B — 20 + abono') +
      '<p class="destaque">💡 ' + e(comentario(a, b)) + '</p>' +
      '<div class="doc-msg"><strong>MENSAGENS</strong><ul>' +
        '<li>Pagamento até <strong>' + a.pagamentoAte + '</strong> — 2 dias antes do início do gozo (CLT, art. 145).</li>' +
        '<li>Cálculo isolado do salário do mês: o INSS e o IRRF das férias são apurados à parte.</li>' +
        '<li>A média de variáveis considera as horas extras e o DSR habituais (' + C.moeda(media) + ').</li>' +
      '</ul></div>' +
      U.empresaHtml([
        { desc: 'FGTS sobre férias + 1/3 — cenário A (8%)', valor: a.fgts, info: { oque: 'Depósito da empresa sobre férias gozadas + 1/3.', base: 'Lei 8.036/1990, art. 15.', calc: '8% × ' + C.moeda(a.ferias + a.terco) + ' = ' + C.moeda(a.fgts) + '.' } },
        { desc: 'FGTS sobre férias + 1/3 — cenário B (8%)', valor: b.fgts, info: { oque: 'O abono pecuniário não tem FGTS.', base: 'Lei 8.036/1990, art. 15, §6º; Lei 8.212/1991, art. 28, §9º.', calc: '8% × ' + C.moeda(b.ferias + b.terco) + ' = ' + C.moeda(b.fgts) + '.' } }
      ]) +
      U.conferenciaHtml(conf) +
      U.assinaturaHtml('Recebi o aviso de férias e a importância líquida referente ao cenário escolhido.') +
      '</div></article>';

    /* ---------- mini-calculadora ---------- */
    calcEl.innerHTML = '<section class="card calc no-print" aria-labelledby="t-calc">' +
      '<h2 id="t-calc">🧮 Mini-calculadora de férias</h2>' +
      '<p class="muted">Mude os valores e veja os dois cenários recalculados na hora.</p>' +
      '<form id="form-calc" class="form-calc" onsubmit="return false">' +
        '<label>Salário (R$)<input type="number" name="salario" min="0" step="0.01" value="' + func.salario + '" inputmode="decimal"></label>' +
        '<label>Média de variáveis (R$)<input type="number" name="media" min="0" step="0.01" value="' + media + '" inputmode="decimal"></label>' +
        '<label>Dias vendidos (abono)<select name="venda">' + [0,1,2,3,4,5,6,7,8,9,10].map(function (d) { return '<option' + (d === fcfg.diasVendaCenarioB ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label>' +
        '<label>Dependentes IR<input type="number" name="dep" min="0" max="20" step="1" value="' + fcfg.dependentesIR + '" inputmode="numeric"></label>' +
      '</form>' +
      '<div id="calc-res" aria-live="polite"></div></section>';

    var form = calcEl.querySelector('#form-calc'), out = calcEl.querySelector('#calc-res');
    function recalcular() {
      var v = function (k) { return Math.max(0, parseFloat(form.elements[k].value) || 0); };
      var dv = parseInt(form.elements.venda.value, 10);
      var p = { salario: v('salario'), mediaVariaveis: v('media'), dependentes: Math.floor(v('dep')), diasVendaB: dv };
      var r = cenarios(p);
      out.innerHTML = comparativo(r[0], r[1], 'A — 30 dias', 'B — ' + (30 - dv) + ' + vende ' + dv) + '<p class="destaque">💡 ' + e(comentario(r[0], r[1])) + '</p>';
    }
    form.addEventListener('input', recalcular);
    recalcular();
  };
})();
