/* RESCISÃO — Termo de Rescisão do Contrato de Trabalho (simulação). */
(function () {
  'use strict';
  window.Render = window.Render || {};

  window.Render.rescisao = function (f) {
    var U = window.UI, C = window.Calc, e = U.esc, n = U.n;
    var r = C.rescisao(f), t = r.tempo, sd = r.seguroDesemprego;
    var tempoTxt = (t.anos ? t.anos + (t.anos > 1 ? ' anos, ' : ' ano, ') : '') + t.meses + (t.meses === 1 ? ' mês' : ' meses') + ' e ' + t.dias + ' dias';

    var naoPaga = [];
    if (!f.periodosFeriasVencidas) naoPaga.push('Férias vencidas: ainda não completou 12 meses de período aquisitivo.');
    naoPaga.push('Multa do art. 477 (atraso): não se aplica, pagamento dentro do prazo.');

    var sdHtml = sd.direito
      ? '<div class="caixa caixa-ok"><strong>Seguro-desemprego: ✅ tem direito</strong><p>Trabalhou ' + sd.meses + ' meses (a 1ª solicitação exige ' + sd.minimo + ' meses nos últimos 18). ' +
        'Pela tabela de parcelas: de 12 a 23 meses → 4 parcelas; 24 meses ou mais → 5 parcelas. <strong>Este caso: ' + sd.parcelas + ' parcelas</strong>, com valor conforme a tabela vigente do Ministério do Trabalho. ' +
        'Pedido entre o 7º e o 120º dia após a dispensa, pelo app Carteira de Trabalho Digital ou gov.br.</p><p class="muted">Lei 7.998/1990, art. 3º e 4º (redação da Lei 13.134/2015). Conferir a regra vigente em gov.br.</p></div>'
      : '<div class="caixa caixa-no"><strong>Seguro-desemprego: ❌ não tem direito</strong><p>Trabalhou ' + sd.meses + ' meses. Na 1ª solicitação é exigido ter recebido salário em pelo menos ' + sd.minimo + ' meses nos últimos 18 meses anteriores à dispensa.</p><p class="muted">Lei 7.998/1990, art. 3º, I, "a" (redação da Lei 13.134/2015). Conferir a regra vigente em gov.br.</p></div>';

    return '<article class="doc" id="doc-resc-' + f.id + '" aria-label="Rescisão ' + e(f.titulo) + '">' +
      U.barraHtml('Rescisão — ' + f.titulo + ' de serviço') +
      '<div class="folha">' +
      U.cabecalhoEmpresa('Termo de Rescisão do Contrato de Trabalho (TRCT) — Simulação', e(f.causa)) +
      '<div class="doc-func">' +
        '<div><span>Matrícula</span>' + e(f.matricula) + '</div>' +
        '<div class="larga"><span>Nome do funcionário</span>' + e(f.nome) + '</div>' +
        '<div><span>Cargo</span>' + e(f.cargo) + '</div>' +
        '<div><span>Departamento</span>' + e(f.departamento) + '</div>' +
        '<div><span>Remuneração</span>R$ ' + n(f.salario) + '</div>' +
        '<div><span>Admissão</span>' + C.fmtData(f.admissao) + '</div>' +
        '<div><span>Data do desligamento</span>' + C.fmtData(f.desligamento) + '</div>' +
        '<div><span>Tempo de serviço</span>' + tempoTxt + '</div>' +
        '<div><span>Aviso prévio</span>Indenizado · ' + r.diasAviso + ' dias</div>' +
        '<div><span>Projeção do aviso</span>' + C.fmtData(r.projecao) + '</div>' +
        '<div><span>Dependentes IR</span>' + (f.dependentesIR || 0) + '</div>' +
        '<div><span>Saldo FGTS anterior</span>R$ ' + n(f.saldoFgtsAnterior) + '</div>' +
      '</div>' +
      '<div class="tabela-rolagem"><table class="doc-tabela">' +
        '<thead><tr><th class="c-cod">Cód.</th><th>Verba</th><th class="c-ref">Referência</th><th class="c-val">Proventos</th><th class="c-val">Descontos</th></tr></thead>' +
        '<tbody>' + U.linhasHtml(r.linhas) + '</tbody>' +
        '<tfoot>' +
          '<tr class="tot"><td colspan="3">Totais</td><td class="c-val">' + n(r.totalProventos) + '</td><td class="c-val">' + n(r.totalDescontos) + '</td></tr>' +
          '<tr class="liq"><td colspan="3">Líquido da rescisão ➜</td><td colspan="2" class="c-val">R$ ' + n(r.liquido) + '</td></tr>' +
        '</tfoot></table></div>' +
      '<div class="doc-msg"><strong>NÃO PAGO NESTA RESCISÃO</strong><ul>' + naoPaga.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div>' +
      U.empresaHtml(r.empresa, 'FGTS — pago pela empresa, não entra no líquido') +
      '<p class="fgts-total">Saldo disponível para saque (estimado): R$ ' + n(r.fgts.saldoAnterior) + ' + R$ ' + n(r.fgts.deposito) + ' + multa R$ ' + n(r.fgts.multa) + ' = <strong>R$ ' + n(r.fgts.totalDisponivel) + '</strong> · saque do FGTS liberado (código 01, dispensa sem justa causa).</p>' +
      '<div class="duas-col">' + sdHtml +
      '<div class="caixa"><strong>Informações da rescisão</strong><ul>' +
        '<li><strong>Prazo de pagamento:</strong> até 10 dias corridos após o fim do contrato → até <strong>' + r.prazoPagamento + '</strong> (CLT, art. 477, §6º). Atraso gera multa de 1 salário.</li>' +
        '<li><strong>Documentos entregues:</strong> TRCT, chave de saque do FGTS / comunicação ao app FGTS, guia do seguro-desemprego, baixa na Carteira de Trabalho Digital (eSocial), extrato do FGTS.</li>' +
        '<li><strong>Aviso prévio indenizado não paga INSS nem IRRF</strong>, e <strong>férias indenizadas (+1/3) também não</strong> — são verbas indenizatórias.</li>' +
        '<li>Avos de 13º e férias contados com a projeção do aviso até ' + C.fmtData(r.projecao) + ' (OJ 82 da SDI-1/TST): 13º = ' + r.avos13 + '/12; férias = ' + r.avosFerias + '/12 (período aquisitivo desde ' + C.fmtData(r.inicioPeriodoAquisitivo) + ').</li>' +
      '</ul></div></div>' +
      U.conferenciaHtml(r.conferencia) +
      U.assinaturaHtml('Recebi a importância líquida discriminada neste termo, dando plena e geral quitação quanto às verbas nele descritas.') +
      '</div></article>';
  };
})();
