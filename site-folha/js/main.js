/* =====================================================================
 * MAIN — utilitários de interface, roteador, abas, impressão.
 * ===================================================================== */
(function () {
  'use strict';
  var C = window.Calc, CFG = window.CONFIG;
  var seq = 0;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(v) { return C.num(v); }

  function infoHtml(info) {
    return '<dl class="info-box">' +
      '<div><dt>O que é</dt><dd>' + esc(info.oque) + '</dd></div>' +
      '<div><dt>Base legal</dt><dd>' + esc(info.base) + '</dd></div>' +
      '<div><dt>Como foi calculado</dt><dd>' + esc(info.calc) + '</dd></div></dl>';
  }
  function infoBtn(id, rotulo) {
    return '<button type="button" class="info-btn" aria-expanded="false" aria-controls="' + id + '" title="O que é?" aria-label="Explicar: ' + esc(rotulo) + '">i</button>';
  }

  /** Linhas de proventos/descontos no padrão do holerite (5 colunas). */
  function linhasHtml(linhas) {
    return linhas.map(function (l) {
      var id = 'inf-' + (++seq);
      return '<tr class="lin ' + (l.tipo === 'p' ? 'lin-p' : 'lin-d') + '">' +
        '<td class="c-cod">' + esc(l.cod) + '</td>' +
        '<td class="c-desc">' + esc(l.desc) + ' ' + infoBtn(id, l.desc) + '</td>' +
        '<td class="c-ref">' + esc(l.ref) + '</td>' +
        '<td class="c-val">' + (l.tipo === 'p' ? n(l.valor) : '') + '</td>' +
        '<td class="c-val">' + (l.tipo === 'd' ? n(l.valor) : '') + '</td></tr>' +
        '<tr class="info-row" id="' + id + '" hidden><td colspan="5">' + infoHtml(l.info) + '</td></tr>';
    }).join('');
  }

  function empresaHtml(itens, titulo) {
    return '<section class="bloco-empresa" aria-label="Pago pela empresa"><h3>' + esc(titulo || 'Pago pela empresa, não descontado do funcionário') + '</h3><table class="t-empresa"><tbody>' +
      itens.map(function (i) {
        var id = 'inf-' + (++seq);
        return '<tr><td>' + esc(i.desc) + ' ' + infoBtn(id, i.desc) + '</td><td class="c-val">' + (i.valor == null ? '—' : 'R$ ' + n(i.valor)) + '</td></tr>' +
          '<tr class="info-row" id="' + id + '" hidden><td colspan="2">' + infoHtml(i.info) + '</td></tr>';
      }).join('') + '</tbody></table></section>';
  }

  function conferenciaHtml(lista) {
    var aplicados = lista.filter(function (x) { return x.aplicado; }).length;
    return '<section class="conferencia" aria-label="Conferência de direitos"><h3>✅ Conferência de direitos <small>' + aplicados + ' aplicados · ' + (lista.length - aplicados) + ' não se aplicam</small></h3>' +
      '<table><thead><tr><th>Direito / verba</th><th>Situação</th><th>Observação</th></tr></thead><tbody>' +
      lista.map(function (x) {
        return '<tr class="' + (x.aplicado ? 'cf-ok' : 'cf-no') + '"><td>' + esc(x.item) + '</td><td>' + (x.aplicado ? '✔ aplicado' : '— não se aplica') + '</td><td>' + (x.aplicado ? '' : 'porque ') + esc(x.obs) + '</td></tr>';
      }).join('') + '</tbody></table></section>';
  }

  function barraHtml(titulo) {
    return '<div class="doc-barra no-print"><span>' + esc(titulo) + '</span><button type="button" class="btn btn-sm" data-print>🖨️ Imprimir / salvar PDF</button></div>';
  }

  function cabecalhoEmpresa(titulo, direita) {
    var e = CFG.empresa;
    return '<header class="doc-cab"><div><strong>' + esc(e.razaoSocial) + '</strong><br>CNPJ ' + esc(e.cnpj) + ' · ' + esc(e.endereco) + '</div>' +
      '<div class="doc-cab-tit"><strong>' + esc(titulo) + '</strong>' + (direita ? '<br>' + direita : '') + '</div></header>';
  }

  function assinaturaHtml(texto) {
    return '<div class="assinatura"><p>' + esc(texto) + '</p><div class="ass-linhas"><div><span></span>Data</div><div><span></span>Assinatura do funcionário</div></div></div>';
  }

  /* ---------- abas ---------- */
  function montarAbas(grupo, itens, paineisEl, render) {
    var lista = document.querySelector('[data-abas="' + grupo + '"]');
    lista.innerHTML = itens.map(function (it, i) {
      return '<button type="button" role="tab" id="aba-' + grupo + '-' + it.id + '" aria-controls="painel-' + grupo + '-' + it.id + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-aba="' + it.id + '">' + esc(it.rotulo) + '</button>';
    }).join('');
    paineisEl.innerHTML = itens.map(function (it, i) {
      return '<div role="tabpanel" class="painel" id="painel-' + grupo + '-' + it.id + '" aria-labelledby="aba-' + grupo + '-' + it.id + '"' + (i ? ' hidden' : '') + '>' + render(it) + '</div>';
    }).join('');
    lista.addEventListener('click', function (ev) {
      var b = ev.target.closest('[role=tab]'); if (b) selecionarAba(grupo, b.dataset.aba, true);
    });
    lista.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      var tabs = [].slice.call(lista.querySelectorAll('[role=tab]'));
      var i = tabs.indexOf(document.activeElement); if (i < 0) return;
      var j = (i + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      selecionarAba(grupo, tabs[j].dataset.aba, true); tabs[j].focus();
    });
  }
  function selecionarAba(grupo, id, atualizarHash) {
    var lista = document.querySelector('[data-abas="' + grupo + '"]');
    var alvo = lista.querySelector('[data-aba="' + id + '"]'); if (!alvo) return;
    lista.querySelectorAll('[role=tab]').forEach(function (t) {
      var sel = t === alvo; t.setAttribute('aria-selected', sel); t.tabIndex = sel ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !sel;
    });
    if (atualizarHash) history.replaceState(null, '', '#' + grupo + '/' + id);
  }

  /* ---------- roteador por hash ---------- */
  var paginas = ['inicio', 'holerites', 'ferias', 'rescisoes'];
  function rota() {
    var h = (location.hash || '#inicio').slice(1).split('/');
    var pag = paginas.indexOf(h[0]) >= 0 ? h[0] : 'inicio';
    paginas.forEach(function (p) { document.getElementById(p).hidden = p !== pag; });
    document.querySelectorAll('.menu a').forEach(function (a) {
      if (a.getAttribute('href') === '#' + pag) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (h[1]) selecionarAba(pag, h[1], false);
    document.title = { inicio: 'Início', holerites: 'Holerites', ferias: 'Férias', rescisoes: 'Rescisões' }[pag] + ' — Folha de Pagamento';
    document.body.classList.remove('menu-aberto');
    document.querySelector('.menu-btn').setAttribute('aria-expanded', 'false');
    window.scrollTo(0, 0);
  }

  /* ---------- capa e tabelas ---------- */
  function preencherCapa() {
    var c = CFG.capa;
    document.querySelectorAll('[data-capa]').forEach(function (el) {
      var k = el.dataset.capa;
      if (k === 'integrantes') el.innerHTML = c.integrantes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
      else el.textContent = c[k];
    });
    document.querySelectorAll('[data-ano]').forEach(function (el) { el.textContent = CFG.anoTabelas; });
    document.querySelectorAll('[data-dias]').forEach(function (el) { el.textContent = CFG.diasUteis + ' dias úteis e ' + CFG.domingosFeriados + ' domingos/feriados'; });

    var ant = 0;
    var inssRows = CFG.inss.map(function (f) { var r = '<tr><td>' + n(ant + (ant ? 0.01 : 0)) + ' a ' + n(f.ate) + '</td><td>' + C.fmtPct(f.aliquota) + '</td><td>' + n(f.deduzir) + '</td></tr>'; ant = f.ate; return r; }).join('');
    ant = 0;
    var irRows = CFG.irrf.faixas.map(function (f) { var r = '<tr><td>' + (f.ate === Infinity ? 'acima de ' + n(ant) : (ant ? n(ant + 0.01) + ' a ' : 'até ') + n(f.ate)) + '</td><td>' + (f.aliquota ? C.fmtPct(f.aliquota) : 'isento') + '</td><td>' + n(f.deduzir) + '</td></tr>'; ant = f.ate; return r; }).join('');
    var red = CFG.irrf.redutor, sf = CFG.salarioFamilia;
    document.getElementById('tabelas-conteudo').innerHTML =
      '<div><h3>INSS (progressivo)</h3><table class="t-simples"><thead><tr><th>Salário de contribuição (R$)</th><th>Alíquota</th><th>Deduzir</th></tr></thead><tbody>' + inssRows + '</tbody></table><p class="muted">Teto: R$ ' + n(CFG.inss[CFG.inss.length - 1].ate) + '.</p></div>' +
      '<div><h3>IRRF (mensal)</h3><table class="t-simples"><thead><tr><th>Base de cálculo (R$)</th><th>Alíquota</th><th>Deduzir</th></tr></thead><tbody>' + irRows + '</tbody></table>' +
      '<p class="muted">Dedução por dependente R$ ' + n(CFG.irrf.deducaoDependente) + ' ou desconto simplificado R$ ' + n(CFG.irrf.descontoSimplificado) + ' (o mais vantajoso).</p></div>' +
      '<div><h3>Redutor — Lei 15.270/2025</h3><ul class="lista"><li>Rendimento até R$ ' + n(red.isencaoAte) + ': imposto zerado (redução de até R$ ' + n(red.reducaoMaxima) + ').</li><li>De R$ ' + n(red.isencaoAte + 0.01) + ' a R$ ' + n(red.faixaAte) + ': redução = ' + n(red.a) + ' − ' + String(red.b).replace('.', ',') + ' × rendimento.</li><li>Acima de R$ ' + n(red.faixaAte) + ': sem redutor.</li></ul></div>' +
      '<div><h3>Outros parâmetros</h3><ul class="lista"><li>Salário mínimo: R$ ' + n(CFG.salarioMinimo) + '</li><li>Insalubridade: 10% · 20% · 40% do salário mínimo</li><li>Salário-família: R$ ' + n(sf.valorPorFilho) + ' por filho até ' + sf.idadeMaxima + ' anos (remuneração até R$ ' + n(sf.limiteRemuneracao) + ')</li><li>FGTS: 8% (empresa) · multa rescisória 40%</li><li>Vale-transporte: 6% do salário base</li><li>Divisor de horas: ' + CFG.divisorHoras + ' · DSR: ' + CFG.diasUteis + ' dias úteis / ' + CFG.domingosFeriados + ' domingos e feriados</li></ul></div>';
  }

  /* ---------- eventos globais ---------- */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('.info-btn');
    if (b) {
      var row = document.getElementById(b.getAttribute('aria-controls'));
      var abrir = row.hidden; row.hidden = !abrir; b.setAttribute('aria-expanded', abrir);
      return;
    }
    var p = ev.target.closest('[data-print]');
    if (p) {
      var doc = p.closest('.doc');
      document.querySelectorAll('.print-alvo').forEach(function (d) { d.classList.remove('print-alvo'); });
      doc.classList.add('print-alvo'); document.body.classList.add('print-um');
      window.print();
      return;
    }
    if (ev.target.closest('[data-print-all]')) { document.body.classList.add('print-todos'); window.print(); return; }
    var m = ev.target.closest('.menu-btn');
    if (m) { var ab = document.body.classList.toggle('menu-aberto'); m.setAttribute('aria-expanded', ab); }
  });
  window.addEventListener('afterprint', function () {
    document.body.classList.remove('print-um', 'print-todos');
    document.querySelectorAll('.print-alvo').forEach(function (d) { d.classList.remove('print-alvo'); });
  });

  window.UI = {
    esc: esc, n: n, linhasHtml: linhasHtml, empresaHtml: empresaHtml, conferenciaHtml: conferenciaHtml,
    barraHtml: barraHtml, cabecalhoEmpresa: cabecalhoEmpresa, assinaturaHtml: assinaturaHtml, infoHtml: infoHtml, infoBtn: infoBtn,
    proximoId: function () { return 'inf-' + (++seq); }
  };

  /* ---------- inicialização ---------- */
  preencherCapa();
  montarAbas('holerites', CFG.holerites.map(function (h) { return { id: h.id, rotulo: h.departamento, dados: h }; }),
    document.getElementById('holerites-paineis'), function (it) { return window.Render.holerite(it.dados); });
  window.Render.ferias(document.getElementById('ferias-doc'), document.getElementById('ferias-calc'));
  montarAbas('rescisoes', CFG.rescisoes.map(function (r) { return { id: r.id, rotulo: r.titulo + ' de serviço', dados: r }; }),
    document.getElementById('rescisoes-paineis'), function (it) { return window.Render.rescisao(it.dados); });
  window.addEventListener('hashchange', rota);
  rota();
})();
