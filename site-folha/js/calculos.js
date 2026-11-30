/* =====================================================================
 * CALCULOS — funções puras (sem DOM). Usadas pelo site e pelos testes.
 * ===================================================================== */
(function (root) {
  'use strict';

  var CONFIG = (typeof module !== 'undefined' && module.exports) ? require('./config.js') : root.CONFIG;

  /* ---------- utilitários ---------- */
  function r2(x) { return Math.round((x + Math.sign(x) * 1e-9) * 100) / 100; }
  function soma(arr) { return r2(arr.reduce(function (a, b) { return a + b; }, 0)); }

  function data(iso) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function addDias(d, n) { var x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() + n); return x; }
  function diasNoMes(ano, mes) { return new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate(); }
  /** Soma meses preservando o dia (ajusta para o último dia quando o mês é mais curto). */
  function addMeses(d, n) {
    var ano = d.getUTCFullYear(), mes = d.getUTCMonth() + n, dia = d.getUTCDate();
    ano += Math.floor(mes / 12); mes = ((mes % 12) + 12) % 12;
    return new Date(Date.UTC(ano, mes, Math.min(dia, diasNoMes(ano, mes))));
  }
  function diffDias(a, b) { return Math.round((b - a) / 86400000); }
  function fmtData(d) {
    if (typeof d === 'string') d = data(d);
    return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();
  }

  /** Anos e meses completos entre admissão e desligamento (inclusive). */
  function tempoServico(admissao, saida) {
    var a = data(admissao), s = addDias(data(saida), 1); // dia seguinte ao último dia trabalhado
    var meses = 0;
    while (addMeses(a, meses + 1) <= s) meses++;
    var resto = diffDias(addMeses(a, meses), s);
    return { anos: Math.floor(meses / 12), meses: meses % 12, mesesTotais: meses, dias: resto };
  }

  /* ---------- proventos ---------- */
  function valorHora(base, divisor) { return base / (divisor || CONFIG.divisorHoras); }
  function horasExtras(horas, vh, adicional) { return r2(horas * vh * (1 + (adicional == null ? 0.5 : adicional))); }
  function dsr(valor, uteis, domingos) {
    uteis = uteis || CONFIG.diasUteis; domingos = domingos || CONFIG.domingosFeriados;
    return r2(valor / uteis * domingos);
  }
  function salarioFamilia(remuneracao, filhos) {
    var sf = CONFIG.salarioFamilia;
    if (!filhos || remuneracao > sf.limiteRemuneracao) return 0;
    return r2(filhos * sf.valorPorFilho);
  }

  /* ---------- INSS ---------- */
  function inss(base) {
    var tab = CONFIG.inss, teto = tab[tab.length - 1].ate;
    var b = Math.min(base, teto);
    for (var i = 0; i < tab.length; i++) {
      if (b <= tab[i].ate) {
        return { base: r2(base), baseLimitada: r2(b), aliquota: tab[i].aliquota, deduzir: tab[i].deduzir,
                 faixa: i + 1, valor: r2(b * tab[i].aliquota - tab[i].deduzir), teto: base > teto };
      }
    }
  }

  /* ---------- IRRF ---------- */
  /** Redutor da Lei 15.270/2025 aplicado sobre o rendimento tributável bruto. */
  function redutorIR(rendimento, imposto) {
    var r = CONFIG.irrf.redutor, red;
    if (rendimento <= r.isencaoAte) red = Math.min(imposto, r.reducaoMaxima);
    else if (rendimento <= r.faixaAte) red = r2(r.a - r.b * rendimento);
    else red = 0;
    red = Math.max(0, Math.min(red, imposto));
    return r2(red);
  }
  /**
   * @param {object} o {bruto, inss, dependentes, permitirSimplificado=true, aplicarRedutor=true}
   */
  function irrf(o) {
    var cfg = CONFIG.irrf;
    var deducoesLegais = r2(o.inss + (o.dependentes || 0) * cfg.deducaoDependente);
    var podeSimpl = o.permitirSimplificado !== false;
    var usaSimpl = podeSimpl && cfg.descontoSimplificado > deducoesLegais;
    var deducao = usaSimpl ? cfg.descontoSimplificado : deducoesLegais;
    var base = r2(Math.max(0, o.bruto - deducao));
    var f, i;
    for (i = 0; i < cfg.faixas.length; i++) { if (base <= cfg.faixas[i].ate) { f = cfg.faixas[i]; break; } }
    var impostoTabela = r2(Math.max(0, base * f.aliquota - f.deduzir));
    var redutor = o.aplicarRedutor === false ? 0 : redutorIR(o.bruto, impostoTabela);
    return {
      bruto: r2(o.bruto), deducoesLegais: deducoesLegais, simplificado: usaSimpl, deducao: deducao,
      base: base, aliquota: f.aliquota, deduzir: f.deduzir, faixa: i + 1,
      impostoTabela: impostoTabela, redutor: redutor, valor: r2(impostoTabela - redutor)
    };
  }
  function descricaoFaixaIR(ir) { return ir.aliquota === 0 ? 'Isento' : (ir.aliquota * 100).toLocaleString('pt-BR') + '%'; }

  /* ---------- avos ---------- */
  /** 13º: conta 1/12 para cada mês do ano com 15 dias ou mais trabalhados, entre inicio e fim (inclusive). */
  function avos13(inicio, fim, ano) {
    var i = data(inicio), f = data(fim);
    if (ano == null) ano = f.getUTCFullYear();
    var jan = new Date(Date.UTC(ano, 0, 1)), dez = new Date(Date.UTC(ano, 11, 31));
    if (i < jan) i = jan;
    if (f > dez) f = dez;
    var n = 0, cur = new Date(Date.UTC(i.getUTCFullYear(), i.getUTCMonth(), 1));
    while (cur <= f) {
      var ano = cur.getUTCFullYear(), mes = cur.getUTCMonth();
      var ini = i > cur ? i : cur;
      var ult = new Date(Date.UTC(ano, mes, diasNoMes(ano, mes)));
      var end = f < ult ? f : ult;
      if (diffDias(ini, end) + 1 >= 15) n++;
      cur = new Date(Date.UTC(ano, mes + 1, 1));
    }
    return Math.min(n, 12);
  }
  /** Férias proporcionais: meses completos do período aquisitivo + 1 avo se a fração for superior a 14 dias (art. 146 CLT). */
  function avosFerias(inicioPeriodo, fim) {
    var i = data(inicioPeriodo), f = addDias(data(fim), 1);
    var k = 0;
    while (addMeses(i, k + 1) <= f) k++;
    var resto = diffDias(addMeses(i, k), f);
    return Math.min(12, k + (resto > 14 ? 1 : 0));
  }
  /** Início do período aquisitivo em curso na data informada. */
  function inicioPeriodoAquisitivo(admissao, ref) {
    var a = data(admissao), r = data(ref), k = 0;
    while (addMeses(a, 12 * (k + 1)) <= r) k++;
    return iso(addMeses(a, 12 * k));
  }
  /** Aviso prévio proporcional (Lei 12.506/2011): 30 dias + 3 por ano completo, até 90. */
  function diasAvisoPrevio(admissao, saida) {
    var t = tempoServico(admissao, saida);
    return Math.min(90, 30 + 3 * t.anos);
  }

  /* =================================================================
   * HOLERITE
   * ================================================================= */
  function holerite(f) {
    var C = CONFIG, linhas = [], msgs = [];
    var insal = f.insalubridade ? r2(C.salarioMinimo * C.insalubridade[f.insalubridade]) : 0;
    var peric = f.periculosidade ? r2(f.salario * C.periculosidade) : 0;
    var baseHora = f.salario + insal + peric;
    var vh = valorHora(baseHora);

    linhas.push({ cod: '001', desc: 'Salário', ref: '30 dias', tipo: 'p', valor: f.salario,
      info: { oque: 'Remuneração mensal fixa contratada.', base: 'CLT, art. 457 e 459.', calc: 'Salário integral do mês (30 dias).' } });

    if (insal) linhas.push({ cod: '030', desc: 'Adicional de insalubridade ' + (C.insalubridade[f.insalubridade] * 100) + '%', ref: (C.insalubridade[f.insalubridade] * 100) + '% s/ SM', tipo: 'p', valor: insal,
      info: { oque: 'Compensa o trabalho exposto a agentes nocivos à saúde.', base: 'CLT, art. 192; NR-15.', calc: fmtPct(C.insalubridade[f.insalubridade]) + ' × salário mínimo ' + moeda(C.salarioMinimo) + ' = ' + moeda(insal) + '.' } });

    var he = 0, dsrHe = 0;
    if (f.horasExtras50) {
      he = horasExtras(f.horasExtras50, vh, 0.5);
      linhas.push({ cod: '010', desc: 'Horas extras 50%', ref: f.horasExtras50 + ' h', tipo: 'p', valor: he,
        info: { oque: 'Horas trabalhadas além da jornada, com adicional mínimo de 50%.', base: 'CF, art. 7º, XVI; CLT, art. 59.',
          calc: f.horasExtras50 + ' h × ' + num4(vh) + ' (valor da hora = ' + moeda(baseHora) + ' ÷ 220) × 1,5 = ' + moeda(he) + '.' } });
      dsrHe = dsr(he);
      linhas.push({ cod: '015', desc: 'DSR sobre horas extras', ref: C.domingosFeriados + '/' + C.diasUteis, tipo: 'p', valor: dsrHe,
        info: { oque: 'Reflexo das horas extras no descanso semanal remunerado.', base: 'Lei 605/1949; Súmula 172 do TST.',
          calc: moeda(he) + ' ÷ ' + C.diasUteis + ' dias úteis × ' + C.domingosFeriados + ' domingos/feriados = ' + moeda(dsrHe) + '.' } });
    }

    var com = 0, dsrCom = 0;
    if (f.comissaoPercentual) {
      com = r2(f.comissaoPercentual * f.vendasMes);
      linhas.push({ cod: '020', desc: 'Comissões', ref: fmtPct(f.comissaoPercentual), tipo: 'p', valor: com,
        info: { oque: 'Percentual sobre as vendas realizadas no mês.', base: 'CLT, art. 457, §1º; Lei 3.207/1957.',
          calc: fmtPct(f.comissaoPercentual) + ' × vendas de ' + moeda(f.vendasMes) + ' = ' + moeda(com) + '.' } });
      dsrCom = dsr(com);
      linhas.push({ cod: '025', desc: 'DSR sobre comissões', ref: C.domingosFeriados + '/' + C.diasUteis, tipo: 'p', valor: dsrCom,
        info: { oque: 'Reflexo das comissões no descanso semanal remunerado.', base: 'Lei 605/1949; Súmula 27 do TST.',
          calc: moeda(com) + ' ÷ ' + C.diasUteis + ' × ' + C.domingosFeriados + ' = ' + moeda(dsrCom) + '.' } });
    }

    var remuneracao = r2(f.salario + insal + peric + he + dsrHe + com + dsrCom); // base INSS/FGTS/IR
    var sf = salarioFamilia(remuneracao, f.filhosSalarioFamilia);
    if (sf) linhas.push({ cod: '040', desc: 'Salário-família', ref: f.filhosSalarioFamilia + ' filho(s)', tipo: 'p', valor: sf,
      info: { oque: 'Benefício previdenciário pago por filho de até 14 anos a quem ganha pouco. Não sofre INSS nem IRRF.', base: 'Lei 8.213/1991, art. 65; Portaria MPS/MF 2026.',
        calc: f.filhosSalarioFamilia + ' × ' + moeda(C.salarioFamilia.valorPorFilho) + ' = ' + moeda(sf) + ' (remuneração ' + moeda(remuneracao) + ' ≤ ' + moeda(C.salarioFamilia.limiteRemuneracao) + ').' } });
    else if (f.filhosSalarioFamilia === 0 && remuneracao > C.salarioFamilia.limiteRemuneracao)
      msgs.push('Sem salário-família: remuneração acima de ' + moeda(C.salarioFamilia.limiteRemuneracao) + '.');

    var ins = inss(remuneracao);
    linhas.push({ cod: '901', desc: 'INSS', ref: fmtPct(ins.aliquota), tipo: 'd', valor: ins.valor,
      info: { oque: 'Contribuição do empregado à Previdência Social (aposentadoria, auxílios).', base: 'Lei 8.212/1991; EC 103/2019; Portaria Interministerial 2026.',
        calc: moeda(remuneracao) + ' × ' + fmtPct(ins.aliquota) + ' − ' + moeda(ins.deduzir) + ' (parcela a deduzir) = ' + moeda(ins.valor) + '.' } });

    var ir = irrf({ bruto: remuneracao, inss: ins.valor, dependentes: f.dependentesIR });
    linhas.push({ cod: '902', desc: 'IRRF', ref: descricaoFaixaIR(ir), tipo: 'd', valor: ir.valor, info: infoIR(ir, f.dependentesIR) });

    var vt = 0;
    if (f.valeTransporte) {
      vt = r2(f.salario * C.vtPercentual);
      linhas.push({ cod: '903', desc: 'Vale-transporte', ref: fmtPct(C.vtPercentual), tipo: 'd', valor: vt,
        info: { oque: 'Parte do empregado no custeio do vale-transporte (a empresa paga o restante).', base: 'Lei 7.418/1985; Decreto 10.854/2021.',
          calc: fmtPct(C.vtPercentual) + ' × salário base ' + moeda(f.salario) + ' = ' + moeda(vt) + '.' } });
    }
    if (f.adiantamento) linhas.push({ cod: '904', desc: 'Adiantamento salarial', ref: fmtPct(f.adiantamento / f.salario), tipo: 'd', valor: f.adiantamento,
      info: { oque: 'Valor já pago no dia 20 (vale), descontado agora.', base: 'CLT, art. 462 (desconto de adiantamento).', calc: fmtPct(f.adiantamento / f.salario) + ' × ' + moeda(f.salario) + ' = ' + moeda(f.adiantamento) + '.' } });
    if (f.planoSaude) linhas.push({ cod: '905', desc: 'Plano de saúde (coparticipação)', ref: '', tipo: 'd', valor: f.planoSaude,
      info: { oque: 'Parte do empregado no plano de saúde, autorizada por escrito.', base: 'CLT, art. 462; Súmula 342 do TST.', calc: 'Valor fixo de coparticipação: ' + moeda(f.planoSaude) + '.' } });

    var fgts = r2(remuneracao * C.fgtsPercentual);
    var totP = soma(linhas.filter(function (l) { return l.tipo === 'p'; }).map(function (l) { return l.valor; }));
    var totD = soma(linhas.filter(function (l) { return l.tipo === 'd'; }).map(function (l) { return l.valor; }));

    var empresa = [
      { desc: 'FGTS do mês (8%)', valor: fgts, info: { oque: 'Depósito mensal da empresa na conta vinculada do trabalhador. Não sai do salário.', base: 'Lei 8.036/1990, art. 15.', calc: '8% × ' + moeda(remuneracao) + ' = ' + moeda(fgts) + '.' } }
    ];
    if (f.valeTransporte) empresa.push({ desc: 'Vale-transporte (parte da empresa)', valor: null, info: { oque: 'A empresa custeia o que passar de 6% do salário.', base: 'Lei 7.418/1985.', calc: 'Depende do custo real das passagens.' } });

    if (ir.aliquota > 0 && ir.redutor > 0) msgs.push('IRRF com redutor da Lei 15.270/2025: imposto pela tabela ' + moeda(ir.impostoTabela) + ' − redução ' + moeda(ir.redutor) + ' = ' + moeda(ir.valor) + '.');
    if (ir.aliquota === 0) msgs.push('IRRF: base de ' + moeda(ir.base) + ' está na faixa de isenção.');
    msgs.push('Depósito de FGTS do mês: ' + moeda(fgts) + ' (pago pela empresa, não descontado).');

    return {
      funcionario: f, linhas: linhas, empresa: empresa, mensagens: msgs,
      totalProventos: totP, totalDescontos: totD, liquido: r2(totP - totD),
      rodape: { salarioBase: f.salario, baseInss: remuneracao, baseFgts: remuneracao, fgts: fgts, baseIrrf: ir.base, faixaIrrf: descricaoFaixaIR(ir) },
      inss: ins, irrf: ir, valorHora: vh,
      conferencia: conferenciaHolerite(f, { he: he, com: com, insal: insal, peric: peric, sf: sf, vt: vt, ir: ir, remuneracao: remuneracao })
    };
  }

  function infoIR(ir, dep) {
    var ded = ir.simplificado
      ? 'desconto simplificado de ' + moeda(CONFIG.irrf.descontoSimplificado) + ' (mais vantajoso que INSS + dependentes = ' + moeda(ir.deducoesLegais) + ')'
      : 'INSS + ' + (dep || 0) + ' dependente(s) × ' + moeda(CONFIG.irrf.deducaoDependente) + ' = ' + moeda(ir.deducoesLegais) + ' (mais vantajoso que o simplificado)';
    var calc = 'Base = ' + moeda(ir.bruto) + ' − ' + ded + ' = ' + moeda(ir.base) + '. ';
    if (ir.aliquota === 0) calc += 'Faixa isenta.';
    else {
      calc += 'Tabela: ' + moeda(ir.base) + ' × ' + fmtPct(ir.aliquota) + ' − ' + moeda(ir.deduzir) + ' = ' + moeda(ir.impostoTabela) + '. ';
      calc += 'Redutor Lei 15.270/2025: − ' + moeda(ir.redutor) + ' → ' + moeda(ir.valor) + '.';
    }
    return { oque: 'Imposto de Renda retido na fonte pela empresa e repassado à Receita.', base: 'Lei 7.713/1988; Lei 15.270/2025 (redutor); tabela 2026.', calc: calc };
  }

  function conferenciaHolerite(f, v) {
    var C = CONFIG;
    function ok(nome, motivo) { return { item: nome, aplicado: true, obs: motivo }; }
    function no(nome, motivo) { return { item: nome, aplicado: false, obs: motivo }; }
    return [
      ok('Salário', 'Salário mensal integral.'),
      v.he ? ok('Horas extras', f.horasExtras50 + ' h com adicional de 50%.') : no('Horas extras', 'não houve horas extras no mês.'),
      (v.he || v.com) ? ok('DSR (descanso semanal remunerado)', 'Reflexo sobre ' + (v.he ? 'horas extras' : 'comissões') + '.') : no('DSR sobre variáveis', 'não há verbas variáveis; o DSR já está no salário mensal.'),
      no('Adicional noturno', 'não trabalha entre 22h e 5h.'),
      v.insal ? ok('Insalubridade', 'Grau ' + f.insalubridade + ' sobre o salário mínimo.') : no('Insalubridade', 'função sem exposição a agentes nocivos.'),
      no('Periculosidade', 'não há contato com inflamáveis, explosivos, energia elétrica ou risco de roubo.'),
      v.com ? ok('Comissão', fmtPct(f.comissaoPercentual) + ' sobre as vendas.') : no('Comissão', 'cargo sem remuneração por vendas.'),
      v.sf ? ok('Salário-família', f.filhosSalarioFamilia + ' filho(s) até 14 anos.') : no('Salário-família', f.filhosSalarioFamilia ? 'remuneração acima do limite.' : (v.remuneracao > C.salarioFamilia.limiteRemuneracao ? 'remuneração acima de ' + moeda(C.salarioFamilia.limiteRemuneracao) + '.' : 'não tem filhos até 14 anos.')),
      no('13º salário', 'pago em novembro (1ª parcela) e dezembro (2ª parcela), em folha própria.'),
      no('Férias + 1/3', 'pagas em recibo próprio antes do início do gozo (ver página Férias).'),
      v.vt ? ok('Vale-transporte', 'Desconto de 6% do salário base.') : no('Vale-transporte', 'não optou pelo benefício.'),
      ok('INSS', 'Alíquota efetiva pela tabela progressiva 2026.'),
      v.ir.valor > 0 ? ok('IRRF', 'Faixa ' + descricaoFaixaIR(v.ir) + ', com redutor da Lei 15.270/2025.') : ok('IRRF', 'Calculado: base ' + moeda(v.ir.base) + ' isenta (R$ 0,00).'),
      f.adiantamento ? ok('Adiantamento', 'Vale de 40% pago no dia 20.') : no('Adiantamento', 'não solicitou adiantamento no mês.'),
      f.planoSaude ? ok('Plano de saúde', 'Coparticipação autorizada.') : no('Plano de saúde', 'não aderiu ao plano.'),
      ok('FGTS', '8% depositado pela empresa (não descontado).')
    ];
  }

  /* =================================================================
   * FÉRIAS
   * ================================================================= */
  function ferias(o) {
    // o: {salario, mediaVariaveis, diasVenda, dependentes, inicioGozo?}
    var base = r2(o.salario + (o.mediaVariaveis || 0));
    var venda = o.diasVenda || 0, gozo = 30 - venda;
    var vFerias = r2(base / 30 * gozo);
    var terco = r2(vFerias / 3);
    var abono = r2(base / 30 * venda);
    var tercoAbono = r2(abono / 3);
    var tributavel = r2(vFerias + terco);
    var ins = inss(tributavel);
    var ir = irrf({ bruto: tributavel, inss: ins.valor, dependentes: o.dependentes });
    var bruto = r2(vFerias + terco + abono + tercoAbono);
    var descontos = r2(ins.valor + ir.valor);
    var res = {
      base: base, diasGozo: gozo, diasVenda: venda, ferias: vFerias, terco: terco, abono: abono, tercoAbono: tercoAbono,
      bruto: bruto, inss: ins, irrf: ir, descontos: descontos, liquido: r2(bruto - descontos), fgts: r2(tributavel * CONFIG.fgtsPercentual)
    };
    if (o.inicioGozo) {
      var ini = data(o.inicioGozo);
      res.inicioGozo = fmtData(ini);
      res.fimGozo = fmtData(addDias(ini, gozo - 1));
      res.retorno = fmtData(addDias(ini, gozo));
      res.pagamentoAte = fmtData(addDias(ini, -2));
    }
    return res;
  }

  /* =================================================================
   * RESCISÃO — dispensa sem justa causa
   * ================================================================= */
  function rescisao(r) {
    var C = CONFIG, linhas = [];
    var saida = data(r.desligamento);
    var t = tempoServico(r.admissao, r.desligamento);
    var diasAviso = r.avisoIndenizado ? diasAvisoPrevio(r.admissao, r.desligamento) : 0;
    var projecao = iso(addDias(saida, diasAviso));
    var diario = r.salario / 30;

    // saldo de salário: dias trabalhados no mês do desligamento
    var diasSaldo = Math.min(30, saida.getUTCDate());
    var inicioMes = new Date(Date.UTC(saida.getUTCFullYear(), saida.getUTCMonth(), 1));
    if (data(r.admissao) > inicioMes) diasSaldo = diffDias(data(r.admissao), saida) + 1;
    var saldo = r2(diario * diasSaldo);
    var aviso = r2(diario * diasAviso);

    // 13º do ano da saída (a projeção que entra no ano seguinte gera avos do 13º seguinte)
    var anoSaida = saida.getUTCFullYear();
    var av13 = avos13(r.admissao, projecao, anoSaida);
    if (data(projecao).getUTCFullYear() > anoSaida) av13 += avos13(r.admissao, projecao, anoSaida + 1);
    var dec = r2(r.salario / 12 * av13);
    var iniPA = inicioPeriodoAquisitivo(r.admissao, projecao);
    var avF = avosFerias(iniPA, projecao);
    var fProp = r2(r.salario / 12 * avF), fPropT = r2(fProp / 3);
    var fVenc = r2(r.salario * (r.periodosFeriasVencidas || 0)), fVencT = r2(fVenc / 3);

    function add(cod, desc, ref, tipo, valor, info) { linhas.push({ cod: cod, desc: desc, ref: ref, tipo: tipo, valor: valor, info: info }); }

    add('050', 'Saldo de salário', diasSaldo + ' dias', 'p', saldo,
      { oque: 'Dias trabalhados no mês da saída.', base: 'CLT, art. 477.', calc: moeda(r.salario) + ' ÷ 30 × ' + diasSaldo + ' dias = ' + moeda(saldo) + '.' });
    if (diasAviso) add('069', 'Aviso prévio indenizado', diasAviso + ' dias', 'p', aviso,
      { oque: 'A empresa dispensou o cumprimento do aviso e paga os dias em dinheiro. Conta como tempo de serviço (projeção).', base: 'CLT, art. 487, §1º; Lei 12.506/2011 (30 dias + 3 por ano completo).',
        calc: '30 + 3 × ' + t.anos + ' ano(s) completo(s) = ' + diasAviso + ' dias → ' + moeda(r.salario) + ' ÷ 30 × ' + diasAviso + ' = ' + moeda(aviso) + '. Projeção até ' + fmtData(projecao) + '.' });
    if (fVenc) {
      add('065', 'Férias vencidas', r.periodosFeriasVencidas + ' período', 'p', fVenc,
        { oque: 'Período aquisitivo completo (' + (r.periodoFeriasVencidas || '') + ') ainda não gozado, pago em dinheiro.', base: 'CLT, art. 146, caput.', calc: '1 salário = ' + moeda(fVenc) + '.' });
      add('066', '1/3 sobre férias vencidas', '1/3', 'p', fVencT,
        { oque: 'Terço constitucional sobre as férias vencidas.', base: 'CF, art. 7º, XVII.', calc: moeda(fVenc) + ' ÷ 3 = ' + moeda(fVencT) + '.' });
    }
    add('067', 'Férias proporcionais', avF + '/12', 'p', fProp,
      { oque: 'Férias do período aquisitivo incompleto, proporcionais aos meses trabalhados (com a projeção do aviso).', base: 'CLT, art. 146, parágrafo único, e 147; Súmula 171 do TST.',
        calc: 'Período desde ' + fmtData(iniPA) + ' até ' + fmtData(projecao) + ' = ' + avF + ' avos (fração acima de 14 dias conta 1) → ' + moeda(r.salario) + ' ÷ 12 × ' + avF + ' = ' + moeda(fProp) + '.' });
    add('068', '1/3 sobre férias proporcionais', '1/3', 'p', fPropT,
      { oque: 'Terço constitucional sobre as férias proporcionais.', base: 'CF, art. 7º, XVII; Súmula 328 do TST.', calc: moeda(fProp) + ' ÷ 3 = ' + moeda(fPropT) + '.' });
    add('063', '13º salário proporcional', av13 + '/12', 'p', dec,
      { oque: '13º do ano da saída, proporcional aos meses com 15 dias ou mais trabalhados (com a projeção do aviso).', base: 'Lei 4.090/1962; Decreto 57.155/1965, art. 7º.',
        calc: moeda(r.salario) + ' ÷ 12 × ' + av13 + ' = ' + moeda(dec) + '.' });

    var insSaldo = inss(saldo);
    var ins13 = inss(dec);
    add('901', 'INSS sobre saldo de salário', fmtPct(insSaldo.aliquota), 'd', insSaldo.valor,
      { oque: 'Contribuição previdenciária sobre o saldo de salário. Aviso e férias indenizados não pagam INSS.', base: 'Lei 8.212/1991, art. 28, §9º.', calc: moeda(saldo) + ' × ' + fmtPct(insSaldo.aliquota) + ' − ' + moeda(insSaldo.deduzir) + ' = ' + moeda(insSaldo.valor) + '.' });
    add('902', 'INSS sobre 13º salário', fmtPct(ins13.aliquota), 'd', ins13.valor,
      { oque: 'O 13º tem INSS calculado separadamente.', base: 'Lei 8.212/1991, art. 28, §7º.', calc: moeda(dec) + ' × ' + fmtPct(ins13.aliquota) + ' − ' + moeda(ins13.deduzir) + ' = ' + moeda(ins13.valor) + '.' });

    var irSaldo = irrf({ bruto: saldo, inss: insSaldo.valor, dependentes: r.dependentesIR });
    var ir13 = irrf({ bruto: dec, inss: ins13.valor, dependentes: r.dependentesIR, permitirSimplificado: false, aplicarRedutor: false });
    var i1 = infoIR(irSaldo, r.dependentesIR);
    add('903', 'IRRF sobre saldo de salário', descricaoFaixaIR(irSaldo), 'd', irSaldo.valor, { oque: 'Imposto sobre o saldo de salário. Aviso e férias indenizados são isentos de IR.', base: i1.base + ' Súmula 386 do STJ.', calc: i1.calc });
    add('904', 'IRRF sobre 13º salário', descricaoFaixaIR(ir13), 'd', ir13.valor,
      { oque: 'O 13º tem tributação exclusiva, calculada à parte.', base: 'Lei 7.713/1988, art. 26.', calc: 'Base = ' + moeda(dec) + ' − ' + moeda(ir13.deducoesLegais) + ' = ' + moeda(ir13.base) + ' → ' + (ir13.aliquota ? moeda(ir13.valor) : 'faixa isenta') + '.' });

    var totP = soma(linhas.filter(function (l) { return l.tipo === 'p'; }).map(function (l) { return l.valor; }));
    var totD = soma(linhas.filter(function (l) { return l.tipo === 'd'; }).map(function (l) { return l.valor; }));

    var baseFgts = r2(saldo + aviso + dec);
    var depFgts = r2(baseFgts * C.fgtsPercentual);
    var baseMulta = r2(r.saldoFgtsAnterior + depFgts);
    var multa = r2(baseMulta * C.multaFgts);

    var sd = seguroDesemprego(t.mesesTotais);

    var empresa = [
      { desc: 'Depósito de FGTS rescisório (8%)', valor: depFgts, info: { oque: 'FGTS sobre saldo, aviso prévio indenizado e 13º.', base: 'Lei 8.036/1990, art. 15 e 18; Súmula 305 do TST.', calc: '8% × (' + moeda(saldo) + ' + ' + moeda(aviso) + ' + ' + moeda(dec) + ') = ' + moeda(depFgts) + '.' } },
      { desc: 'Multa de 40% do FGTS', valor: multa, info: { oque: 'Indenização paga pela empresa na dispensa sem justa causa, depositada na conta do FGTS.', base: 'Lei 8.036/1990, art. 18, §1º; ADCT, art. 10, I.', calc: '40% × (saldo anterior ' + moeda(r.saldoFgtsAnterior) + ' + depósito rescisório ' + moeda(depFgts) + ' = ' + moeda(baseMulta) + ') = ' + moeda(multa) + '.' } }
    ];

    return {
      funcionario: r, linhas: linhas, empresa: empresa,
      totalProventos: totP, totalDescontos: totD, liquido: r2(totP - totD),
      tempo: t, diasAviso: diasAviso, projecao: projecao, avos13: av13, avosFerias: avF, inicioPeriodoAquisitivo: iniPA,
      fgts: { base: baseFgts, deposito: depFgts, saldoAnterior: r.saldoFgtsAnterior, baseMulta: baseMulta, multa: multa, totalDisponivel: r2(baseMulta + multa) },
      seguroDesemprego: sd, prazoPagamento: fmtData(addDias(saida, 10)),
      inss: { saldo: insSaldo, decimo: ins13 }, irrf: { saldo: irSaldo, decimo: ir13 },
      conferencia: conferenciaRescisao(r, { fVenc: fVenc, sd: sd, t: t, diasAviso: diasAviso })
    };
  }

  function seguroDesemprego(meses) {
    var s = CONFIG.seguroDesemprego, parc = 0;
    s.parcelas.forEach(function (p) { if (meses >= p.minMeses) parc = p.parcelas; });
    return { direito: meses >= s.mesesMinimosPrimeira, meses: meses, parcelas: parc, minimo: s.mesesMinimosPrimeira };
  }

  function conferenciaRescisao(r, v) {
    function ok(i, o) { return { item: i, aplicado: true, obs: o }; }
    function no(i, o) { return { item: i, aplicado: false, obs: o }; }
    return [
      ok('Saldo de salário', 'Dias trabalhados no mês da saída.'),
      ok('Aviso prévio indenizado', v.diasAviso + ' dias (' + (v.diasAviso > 30 ? '30 + 3 por ano completo' : 'menos de 1 ano: 30 dias') + ').'),
      v.fVenc ? ok('Férias vencidas + 1/3', 'Período ' + r.periodoFeriasVencidas + ' não gozado.') : no('Férias vencidas + 1/3', 'ainda não completou 12 meses de período aquisitivo.'),
      ok('Férias proporcionais + 1/3', 'Avos contados com a projeção do aviso.'),
      ok('13º salário proporcional', 'Meses com 15 dias ou mais trabalhados.'),
      ok('FGTS + multa de 40%', 'Depósito rescisório e multa pagos pela empresa; saque liberado.'),
      v.sd.direito ? ok('Seguro-desemprego', v.sd.parcelas + ' parcelas (' + v.t.mesesTotais + ' meses trabalhados).') : no('Seguro-desemprego', 'trabalhou ' + v.t.mesesTotais + ' meses; a 1ª solicitação exige 12 meses nos últimos 18.'),
      ok('INSS', 'Sobre saldo de salário e sobre o 13º, separadamente.'),
      ok('IRRF', 'Calculado sobre saldo e 13º (isento). Verbas indenizadas não sofrem IR.')
    ];
  }

  /* ---------- formatação ---------- */
  function moeda(v) { return 'R$ ' + num(v); }
  function num(v) { return (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function num4(v) { return v.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 }); }
  function fmtPct(p) { return (Math.round(p * 10000) / 100).toLocaleString('pt-BR') + '%'; }

  var API = {
    r2: r2, data: data, iso: iso, addDias: addDias, addMeses: addMeses, fmtData: fmtData,
    tempoServico: tempoServico, valorHora: valorHora, horasExtras: horasExtras, dsr: dsr, salarioFamilia: salarioFamilia,
    inss: inss, irrf: irrf, redutorIR: redutorIR, descricaoFaixaIR: descricaoFaixaIR,
    avos13: avos13, avosFerias: avosFerias, inicioPeriodoAquisitivo: inicioPeriodoAquisitivo, diasAvisoPrevio: diasAvisoPrevio,
    holerite: holerite, ferias: ferias, rescisao: rescisao, seguroDesemprego: seguroDesemprego,
    moeda: moeda, num: num, fmtPct: fmtPct
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.Calc = API;
})(this);
