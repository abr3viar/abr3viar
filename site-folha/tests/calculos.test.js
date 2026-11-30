/* Testes: conferem TODOS os números das seções 3, 4 e 5 do plano.
 * Rodar com:  node --test tests/   (Node 18+, sem dependências) */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calculos.js');
const CONFIG = require('../js/config.js');

const linha = (doc, desc) => {
  const l = doc.linhas.find((x) => x.desc === desc);
  assert.ok(l, 'linha não encontrada: ' + desc);
  return l.valor;
};
const hol = (id) => C.holerite(CONFIG.holerites.find((h) => h.id === id));
const resc = (id) => C.rescisao(CONFIG.rescisoes.find((r) => r.id === id));

/* ---------------- funções básicas ---------------- */
test('INSS progressivo 2026', () => {
  assert.equal(C.inss(1621).valor, 121.58);
  assert.equal(C.inss(2000).valor, 155.68);
  assert.equal(C.inss(5192.72).valor, 528.49);
  assert.equal(C.inss(20000).valor, C.inss(8475.55).valor); // teto
});

test('IRRF: simplificado x deduções legais e redutor', () => {
  const a = C.irrf({ bruto: 1943.60, inss: 150.60, dependentes: 0 });
  assert.equal(a.simplificado, true);
  assert.equal(a.base, 1336.40);
  const b = C.irrf({ bruto: 2880, inss: 234.88, dependentes: 2 });
  assert.equal(b.simplificado, false);
  assert.equal(b.base, 2265.94);
  assert.equal(C.irrf({ bruto: 4900, inss: 487.51, dependentes: 0 }).valor, 0); // até 5.000 zera
  assert.equal(C.redutorIR(8000, 900), 0);
});

test('Avos de 13º (15 dias ou mais no mês)', () => {
  assert.equal(C.avos13('2026-03-15', '2026-12-30'), 10);
  assert.equal(C.avos13('2026-03-17', '2026-12-30'), 10);  // março com 15 dias exatos conta
  assert.equal(C.avos13('2026-03-18', '2026-12-30'), 9);  // março com 14 dias não conta
  assert.equal(C.avos13('2026-03-01', '2026-11-14'), 8);  // novembro com 14 dias não conta
  assert.equal(C.avos13('2024-02-10', '2027-01-05', 2026), 12);
  assert.equal(C.avos13('2024-02-10', '2027-01-05', 2027), 0);   // 5 dias em jan/27 não contam
});

test('Avos de férias (fração superior a 14 dias)', () => {
  assert.equal(C.avosFerias('2026-03-15', '2026-12-30'), 10);
  assert.equal(C.avosFerias('2026-02-10', '2027-01-05'), 11);
  assert.equal(C.avosFerias('2026-03-15', '2026-12-28'), 9);  // 15/12 a 28/12 = 14 dias → não conta
  assert.equal(C.avosFerias('2026-03-15', '2026-12-29'), 10); // 15 dias → conta
});

test('Aviso prévio proporcional e período aquisitivo', () => {
  assert.equal(C.diasAvisoPrevio('2026-03-15', '2026-11-30'), 30);
  assert.equal(C.diasAvisoPrevio('2024-02-10', '2026-11-30'), 36);
  assert.equal(C.inicioPeriodoAquisitivo('2024-02-10', '2027-01-05'), '2026-02-10');
  const t = C.tempoServico('2026-03-15', '2026-11-30');
  assert.deepEqual([t.anos, t.meses, t.dias], [0, 8, 16]);
});

/* ---------------- 3.1 Administrativo ---------------- */
test('Holerite 3.1 — Administrativo', () => {
  const h = hol('adm');
  assert.equal(linha(h, 'Salário'), 4800.00);
  assert.equal(linha(h, 'Horas extras 50%'), 327.27);
  assert.equal(linha(h, 'DSR sobre horas extras'), 65.45);
  assert.equal(linha(h, 'INSS'), 528.49);
  assert.equal(linha(h, 'Vale-transporte'), 288.00);
  assert.equal(h.irrf.impostoTabela, 331.30);
  assert.equal(h.irrf.redutor, 287.24);
  assert.equal(linha(h, 'IRRF'), 44.06);
  assert.equal(linha(h, 'Plano de saúde (coparticipação)'), 60.00);
  assert.equal(h.totalProventos, 5192.72);
  assert.equal(h.totalDescontos, 920.55);
  assert.equal(h.liquido, 4272.17);
  assert.equal(h.rodape.baseInss, 5192.72);
  assert.equal(h.rodape.baseFgts, 5192.72);
  assert.equal(h.rodape.fgts, 415.42);
  assert.equal(h.rodape.baseIrrf, 4474.64);
  assert.equal(h.rodape.faixaIrrf, '22,5%');
});

/* ---------------- 3.2 Vendas ---------------- */
test('Holerite 3.2 — Vendas', () => {
  const h = hol('vendas');
  assert.equal(linha(h, 'Salário'), 1800.00);
  assert.equal(linha(h, 'Comissões'), 900.00);
  assert.equal(linha(h, 'DSR sobre comissões'), 180.00);
  assert.equal(linha(h, 'INSS'), 234.88);
  assert.equal(linha(h, 'Vale-transporte'), 108.00);
  assert.equal(linha(h, 'Adiantamento salarial'), 720.00);
  assert.equal(linha(h, 'IRRF'), 0);
  assert.equal(h.totalProventos, 2880.00);
  assert.equal(h.totalDescontos, 1062.88);
  assert.equal(h.liquido, 1817.12);
  assert.equal(h.rodape.fgts, 230.40);
  assert.equal(h.rodape.baseIrrf, 2265.94);
  assert.equal(h.rodape.faixaIrrf, 'Isento');
  assert.ok(h.mensagens.some((m) => m.includes('Sem salário-família')));
});

/* ---------------- 3.3 Produção ---------------- */
test('Holerite 3.3 — Produção', () => {
  const h = hol('producao');
  assert.equal(linha(h, 'Salário'), 1500.00);
  assert.equal(linha(h, 'Adicional de insalubridade 20%'), 324.20);
  assert.equal(h.valorHora.toFixed(4), '8.2918');
  assert.equal(linha(h, 'Horas extras 50%'), 99.50);
  assert.equal(linha(h, 'DSR sobre horas extras'), 19.90);
  assert.equal(linha(h, 'Salário-família'), 135.08);
  assert.equal(linha(h, 'INSS'), 150.60);
  assert.equal(linha(h, 'Vale-transporte'), 90.00);
  assert.equal(linha(h, 'IRRF'), 0);
  assert.equal(h.totalProventos, 2078.68);
  assert.equal(h.totalDescontos, 240.60);
  assert.equal(h.liquido, 1838.08);
  assert.equal(h.rodape.baseInss, 1943.60);
  assert.equal(h.rodape.fgts, 155.49);
  assert.equal(h.rodape.baseIrrf, 1336.40);
});

/* ---------------- 4. Férias ---------------- */
test('Férias — cenário A (30 dias)', () => {
  const f = C.ferias({ salario: 4800, mediaVariaveis: 327.27 + 65.45, diasVenda: 0, dependentes: 1 });
  assert.equal(f.base, 5192.72);
  assert.equal(f.ferias, 5192.72);
  assert.equal(f.terco, 1730.91);
  assert.equal(f.abono, 0);
  assert.equal(f.bruto, 6923.63);
  assert.equal(f.inss.valor, 770.82);
  assert.equal(f.irrf.base, 5963.22);
  assert.equal(f.irrf.valor, 674.39);
  assert.equal(f.liquido, 5478.42);
});

test('Férias — cenário B (20 dias + abono de 10)', () => {
  const f = C.ferias({ salario: 4800, mediaVariaveis: 392.72, diasVenda: 10, dependentes: 1 });
  assert.equal(f.ferias, 3461.81);
  assert.equal(f.terco, 1153.94);
  assert.equal(f.abono, 1730.91);
  assert.equal(f.tercoAbono, 576.97);
  assert.equal(f.bruto, 6923.63);
  assert.equal(f.inss.valor, 447.72);
  assert.equal(f.irrf.base, 3978.44);
  assert.equal(f.irrf.valor, 0);
  assert.equal(f.liquido, 6475.91);
});

/* ---------------- 5.1 Rescisão < 1 ano ---------------- */
test('Rescisão 5.1 — menos de 1 ano', () => {
  const r = resc('menos1ano');
  assert.equal(r.diasAviso, 30);
  assert.equal(r.projecao, '2026-12-30');
  assert.equal(linha(r, 'Saldo de salário'), 2000.00);
  assert.equal(linha(r, 'Aviso prévio indenizado'), 2000.00);
  assert.equal(r.avos13, 10);
  assert.equal(linha(r, '13º salário proporcional'), 1666.67);
  assert.equal(r.avosFerias, 10);
  assert.equal(linha(r, 'Férias proporcionais'), 1666.67);
  assert.equal(linha(r, '1/3 sobre férias proporcionais'), 555.56);
  assert.ok(!r.linhas.some((l) => l.desc === 'Férias vencidas'));
  assert.equal(linha(r, 'INSS sobre saldo de salário'), 155.68);
  assert.equal(linha(r, 'INSS sobre 13º salário'), 125.68);
  assert.equal(linha(r, 'IRRF sobre saldo de salário'), 0);
  assert.equal(linha(r, 'IRRF sobre 13º salário'), 0);
  assert.equal(r.totalProventos, 7888.90);
  assert.equal(r.totalDescontos, 281.36);
  assert.equal(r.liquido, 7607.54);
  assert.equal(r.fgts.deposito, 453.33);
  assert.equal(r.fgts.multa, 661.33);
  assert.equal(r.seguroDesemprego.direito, false);
  assert.equal(r.prazoPagamento, '10/12/2026');
});

/* ---------------- 5.2 Rescisão > 1 ano ---------------- */
test('Rescisão 5.2 — mais de 1 ano', () => {
  const r = resc('mais1ano');
  assert.equal(r.tempo.anos, 2);
  assert.equal(r.diasAviso, 36);
  assert.equal(r.projecao, '2027-01-05');
  assert.equal(linha(r, 'Saldo de salário'), 2800.00);
  assert.equal(linha(r, 'Aviso prévio indenizado'), 3360.00);
  assert.equal(linha(r, 'Férias vencidas'), 2800.00);
  assert.equal(linha(r, '1/3 sobre férias vencidas'), 933.33);
  assert.equal(r.avosFerias, 11);
  assert.equal(linha(r, 'Férias proporcionais'), 2566.67);
  assert.equal(linha(r, '1/3 sobre férias proporcionais'), 855.56);
  assert.equal(r.avos13, 12);
  assert.equal(linha(r, '13º salário proporcional'), 2800.00);
  assert.equal(linha(r, 'INSS sobre saldo de salário'), 227.68);
  assert.equal(linha(r, 'INSS sobre 13º salário'), 227.68);
  assert.equal(linha(r, 'IRRF sobre saldo de salário'), 0);
  assert.equal(linha(r, 'IRRF sobre 13º salário'), 0);
  assert.equal(r.totalProventos, 16115.56);
  assert.equal(r.totalDescontos, 455.36);
  assert.equal(r.liquido, 15660.20);
  assert.equal(r.fgts.deposito, 716.80);
  assert.equal(r.fgts.multa, 3086.72);
  assert.equal(r.seguroDesemprego.direito, true);
  assert.equal(r.seguroDesemprego.parcelas, 5);
});
