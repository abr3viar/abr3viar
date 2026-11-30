# Folha de Pagamento — site do projeto

Site estático (HTML + CSS + JavaScript puro, sem backend) com os documentos pedidos no projeto:

| Pedido | Onde |
|---|---|
| 3 holerites de 3 departamentos | `#holerites` — Administrativo · Vendas · Produção |
| 1 simulação de férias | `#ferias` — 2 cenários lado a lado + mini-calculadora |
| Rescisão com menos de 1 ano | `#rescisoes/menos1ano` |
| Rescisão com mais de 1 ano | `#rescisoes/mais1ano` |
| Todos os direitos, proventos e descontos | Quadro "✅ Conferência de direitos" em cada documento |

Cada linha tem um botão **i** com "O que é", "Base legal" e "Como foi calculado".
Cores: verde = proventos, vermelho = descontos, cinza = pago pela empresa (FGTS, multa de 40%).

## Estrutura

```
site-folha/
├── index.html
├── css/style.css
├── js/config.js      ← tabelas 2026, dados da capa e dos funcionários (edite aqui)
├── js/calculos.js    ← todos os cálculos (funções puras, testadas)
├── js/holerite.js · ferias.js · rescisao.js · main.js
├── tests/calculos.test.js
└── vercel.json
```

## Trocar os dados da capa

Edite `capa` em `js/config.js` (instituição, turma, professor, integrantes).

## Rodar e testar

```bash
node --test tests/calculos.test.js   # confere todos os números (Node 18+, sem dependências)
npx serve .                          # ou: python3 -m http.server 4173
```

## Imprimir

- Botão **Imprimir / salvar PDF** em cada documento → 1 página A4.
- Na página inicial, **Imprimir todos** → capa + 6 documentos, um por página.

## Deploy na Vercel

```bash
vercel --prod --yes      # na pasta site-folha (sem framework, sem build)
```
Ou importe o repositório na Vercel com **Root Directory = `site-folha`**.
