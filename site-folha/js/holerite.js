/* HOLERITE — monta o recibo de pagamento de salário de um funcionário. */
(function () {
  'use strict';
  window.Render = window.Render || {};

  window.Render.holerite = function (f) {
    var U = window.UI, C = window.Calc, CFG = window.CONFIG;
    var h = C.holerite(f), r = h.rodape, n = U.n, e = U.esc;

    return '<article class="doc" id="doc-hol-' + f.id + '" aria-label="Holerite ' + e(f.departamento) + '">' +
      U.barraHtml('Holerite — Departamento ' + f.departamento) +
      '<div class="folha">' +
      U.cabecalhoEmpresa('Recibo de Pagamento de Salário', 'Competência: ' + e(CFG.capa.competencia)) +
      '<div class="doc-func">' +
        '<div><span>Matrícula</span>' + e(f.matricula) + '</div>' +
        '<div class="larga"><span>Nome do funcionário</span>' + e(f.nome) + '</div>' +
        '<div><span>Cargo</span>' + e(f.cargo) + '</div>' +
        '<div><span>CBO</span>' + e(f.cbo) + '</div>' +
        '<div><span>Departamento</span>' + e(f.departamento) + '</div>' +
        '<div><span>Admissão</span>' + C.fmtData(f.admissao) + '</div>' +
        '<div><span>Dependentes IR</span>' + (f.dependentesIR || 0) + '</div>' +
        '<div><span>Filhos (sal.-família)</span>' + (f.filhosSalarioFamilia || 0) + '</div>' +
      '</div>' +
      '<div class="tabela-rolagem"><table class="doc-tabela">' +
        '<thead><tr><th class="c-cod">Cód.</th><th>Descrição</th><th class="c-ref">Referência</th><th class="c-val">Proventos</th><th class="c-val">Descontos</th></tr></thead>' +
        '<tbody>' + U.linhasHtml(h.linhas) + '</tbody>' +
        '<tfoot>' +
          '<tr class="tot"><td colspan="3">Totais</td><td class="c-val">' + n(h.totalProventos) + '</td><td class="c-val">' + n(h.totalDescontos) + '</td></tr>' +
          '<tr class="liq"><td colspan="3">Líquido a receber ➜</td><td colspan="2" class="c-val">R$ ' + n(h.liquido) + '</td></tr>' +
        '</tfoot></table></div>' +
      '<div class="doc-msg"><strong>MENSAGENS</strong><ul>' + h.mensagens.map(function (m) { return '<li>' + e(m) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="doc-rodape">' +
        '<div><span>Salário base</span>' + n(r.salarioBase) + '</div>' +
        '<div><span>Base cálc. INSS</span>' + n(r.baseInss) + '</div>' +
        '<div><span>Base cálc. FGTS</span>' + n(r.baseFgts) + '</div>' +
        '<div><span>FGTS do mês</span>' + n(r.fgts) + '</div>' +
        '<div><span>Base cálc. IRRF</span>' + n(r.baseIrrf) + '</div>' +
        '<div><span>Faixa IRRF</span>' + e(r.faixaIrrf) + '</div>' +
      '</div>' +
      U.empresaHtml(h.empresa) +
      U.conferenciaHtml(h.conferencia) +
      U.assinaturaHtml('Declaro ter recebido a importância líquida discriminada neste recibo.') +
      '</div></article>';
  };
})();
