/* =====================================================================
 * CONFIG — tabelas 2026 e dados dos documentos.
 * Para trocar a tabela usada pelo professor, altere apenas este arquivo.
 * ===================================================================== */
(function (root) {
  'use strict';

  var CONFIG = {
    anoTabelas: 2026,

    /* ---- Capa (troque pelos dados reais da equipe) ---- */
    capa: {
      instituicao: '[Nome da escola / faculdade]',
      curso: '[Curso]',
      turma: '[Turma]',
      disciplina: 'Departamento Pessoal — Folha de Pagamento',
      professor: '[Nome do(a) professor(a)]',
      integrantes: ['[Integrante 1]', '[Integrante 2]', '[Integrante 3]', '[Integrante 4]'],
      competencia: 'Novembro/2026',
      cidadeAno: '[Cidade] — 2026'
    },

    empresa: {
      razaoSocial: 'Empresa Modelo Comércio e Indústria Ltda. (fictícia)',
      cnpj: '00.000.000/0001-00',
      endereco: 'Rua Exemplo, 100 — Centro'
    },

    /* ---- Parâmetros gerais ---- */
    salarioMinimo: 1621.00,
    divisorHoras: 220,
    diasUteis: 25,          // dias úteis do mês de referência
    domingosFeriados: 5,    // domingos e feriados do mês de referência
    vtPercentual: 0.06,     // vale-transporte: 6% do salário base
    fgtsPercentual: 0.08,
    multaFgts: 0.40,

    insalubridade: { minimo: 0.10, medio: 0.20, maximo: 0.40 },
    periculosidade: 0.30,

    salarioFamilia: { valorPorFilho: 67.54, limiteRemuneracao: 1980.38, idadeMaxima: 14 },

    /* ---- INSS 2026: progressivo, método "alíquota − parcela a deduzir" ---- */
    inss: [
      { ate: 1621.00, aliquota: 0.075, deduzir: 0 },
      { ate: 2902.84, aliquota: 0.09,  deduzir: 24.32 },
      { ate: 4354.27, aliquota: 0.12,  deduzir: 111.40 },
      { ate: 8475.55, aliquota: 0.14,  deduzir: 198.49 }
    ],

    /* ---- IRRF 2026 ---- */
    irrf: {
      deducaoDependente: 189.59,
      descontoSimplificado: 607.20,
      faixas: [
        { ate: 2428.80,  aliquota: 0,     deduzir: 0 },
        { ate: 2826.65,  aliquota: 0.075, deduzir: 182.16 },
        { ate: 3751.05,  aliquota: 0.15,  deduzir: 394.16 },
        { ate: 4664.68,  aliquota: 0.225, deduzir: 675.49 },
        { ate: Infinity, aliquota: 0.275, deduzir: 908.73 }
      ],
      /* Redutor da Lei 15.270/2025 */
      redutor: {
        isencaoAte: 5000.00,       // rendimento até aqui: imposto zerado
        reducaoMaxima: 312.89,
        faixaAte: 7350.00,         // de 5.000,01 até aqui: redução = a − b × rendimento
        a: 978.62,
        b: 0.133145
      }
    },

    /* ---- Seguro-desemprego (1ª solicitação) — conferir regra vigente em gov.br ---- */
    seguroDesemprego: {
      mesesMinimosPrimeira: 12,      // 12 meses nos últimos 18
      janelaMeses: 18,
      parcelas: [ { minMeses: 12, parcelas: 4 }, { minMeses: 24, parcelas: 5 } ]
    },

    /* =================================================================
     * DOCUMENTOS
     * ================================================================= */
    holerites: [
      {
        id: 'adm',
        departamento: 'Administrativo',
        nome: 'Carla Mendes Oliveira',
        matricula: '0101',
        cargo: 'Analista Administrativo',
        cbo: '2521-05',
        admissao: '2022-03-01',
        salario: 4800.00,
        horasExtras50: 10,
        dependentesIR: 1,
        filhosSalarioFamilia: 0,
        valeTransporte: true,
        planoSaude: 60.00
      },
      {
        id: 'vendas',
        departamento: 'Vendas',
        nome: 'Rafael Costa Lima',
        matricula: '0202',
        cargo: 'Vendedor',
        cbo: '5211-10',
        admissao: '2023-08-14',
        salario: 1800.00,
        comissaoPercentual: 0.03,
        vendasMes: 30000.00,
        dependentesIR: 2,
        filhosSalarioFamilia: 0,
        valeTransporte: true,
        adiantamento: 720.00
      },
      {
        id: 'producao',
        departamento: 'Produção',
        nome: 'José Augusto Ferreira',
        matricula: '0303',
        cargo: 'Auxiliar de Produção',
        cbo: '7842-05',
        admissao: '2024-05-06',
        salario: 1500.00,
        insalubridade: 'medio',
        horasExtras50: 8,
        dependentesIR: 0,
        filhosSalarioFamilia: 2,
        valeTransporte: true
      }
    ],

    ferias: {
      funcionario: 'adm',            // mesmo funcionário do holerite Administrativo
      periodoAquisitivo: '01/03/2025 a 28/02/2026',
      inicioGozo: '2026-12-07',
      dependentesIR: 1,
      diasVendaCenarioB: 10
    },

    rescisoes: [
      {
        id: 'menos1ano',
        titulo: 'Menos de 1 ano',
        nome: 'Bruna Alves Santos',
        matricula: '0404',
        cargo: 'Auxiliar Administrativo',
        departamento: 'Administrativo',
        salario: 2000.00,
        admissao: '2026-03-15',
        desligamento: '2026-11-30',
        causa: 'Dispensa sem justa causa pelo empregador',
        avisoIndenizado: true,
        dependentesIR: 0,
        saldoFgtsAnterior: 1200.00,
        periodosFeriasVencidas: 0
      },
      {
        id: 'mais1ano',
        titulo: 'Mais de 1 ano',
        nome: 'Marcos Vinícius Rocha',
        matricula: '0505',
        cargo: 'Analista de Vendas',
        departamento: 'Vendas',
        salario: 2800.00,
        admissao: '2024-02-10',
        desligamento: '2026-11-30',
        causa: 'Dispensa sem justa causa pelo empregador',
        avisoIndenizado: true,
        dependentesIR: 1,
        saldoFgtsAnterior: 7000.00,
        periodosFeriasVencidas: 1,
        periodoFeriasVencidas: '10/02/2025 a 09/02/2026'
      }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
  else root.CONFIG = CONFIG;
})(this);
