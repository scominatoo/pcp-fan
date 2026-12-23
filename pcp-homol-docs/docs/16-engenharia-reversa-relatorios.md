# 16 — Engenharia reversa: Relatórios (Fase 5)

Documento gerado a partir dos fontes COBOL em `/Users/scominato/FANANDRI/FONTES/`.

**Programas analisados:**

| Programa | Menu | Função |
|----------|------|--------|
| **PC1078** | Produção | Relatório de OP **em aberto** |
| **PC1071** | Produção | Relatório de OP **baixadas** |
| **PC1135** | Produção | Consulta produção **por setor** (seção) |
| **PC1059** | Compras | Relatório MP com estoque **mínimo/máximo** |
| **PC1067** | Produção | Programação por setor / sintético mensal |

---

## 1. OP em aberto — PC1078

### Regra legado

- Lê `PCPA28I` (cabeçalho OP).
- Filtra registros com `OP-BAIXADA ≠ 'S'`.
- Permite filtro por intervalo de datas de abertura e intervalo de código OP.

### Implementação web

| Item | Valor |
|------|-------|
| Endpoint | `GET /api/relatorios/op-abertas` |
| Filtros | `dataInicio`, `dataFim`, `codigoOpInicio`, `codigoOpFim`, paginação |
| Tabela | `OrdemProducao` com `baixada = false` |

---

## 2. OP baixadas — PC1071

### Regra legado

- Lê `PCPA28I` com `OP-BAIXADA = 'S'`.
- Cruza com `PCPA71I` (baixa consolidada) para peças produzidas, MP consumida, data/hora.

### Implementação web

| Item | Valor |
|------|-------|
| Endpoint | `GET /api/relatorios/op-baixadas` |
| Join | `OrdemProducao` + `OrdemProducaoBaixaConsolidada` |
| Totais | quantidade de OPs e soma de `pecasProduzidas` |

---

## 3. Produção por setor — PC1135

### Regra legado

- Percorre baixas de operação (`PCPA132I`).
- Para cada baixa, identifica a **seção** da operação no roteiro (`PCPA70XI` / `PROC-OP-SECAO`).
- Acumula quantidade produzida (`BAIXA-OP-QTDE-SAIDA`) por seção.

### Implementação web

| Item | Valor |
|------|-------|
| Endpoint | `GET /api/relatorios/producao-setor` |
| Fonte | `OrdemProducaoBaixaOperacao` |
| Seção | `ProcessoOperacao.secaoCodigo` via produto da OP |
| Filtros | período (`dataFim` da baixa), `secaoCodigo` opcional |

---

## 4. Estoque MP crítico — PC1059

### Regra legado

- Lê cadastro de MP (`PCPA22I`).
- Lista itens com saldo **abaixo** de `MP-ESTOQUE-MIN` ou **acima** de `MP-ESTOQUE-MAX`.

### Implementação web

| Item | Valor |
|------|-------|
| Endpoint | `GET /api/relatorios/mp-estoque-critico` |
| Tabela | `MateriaPrima` |
| Filtro `tipo` | `minimo`, `maximo` ou `ambos` |

---

## 5. Programação sintética — PC1067 / PC1098

### Regra legado

- Agrega registros de `PCPA66I` por mês.
- Soma `PROGRAMA-QTDE`, `PROGRAMA-QTDE-ENTREGUE`, `PROGRAMA-QTDE-APRODUZIR`.

### Implementação web

| Item | Valor |
|------|-------|
| Endpoint | `GET /api/relatorios/programacao-sintetico` |
| Tabela | `ProgramacaoEntrega` |
| Agrupamento | ano-mês de `dataProgramacao` |

---

## 6. Frontend

| Rota | Tela |
|------|------|
| `/relatorios` | Hub com links para cada relatório |
| `/relatorios/op-abertas` | Filtros + tabela paginada |
| `/relatorios/op-baixadas` | Idem + colunas de baixa |
| `/relatorios/producao-setor` | Tabela por seção |
| `/relatorios/mp-estoque-critico` | Tabela MP crítica |
| `/relatorios/programacao-sintetico` | Tabela mensal |

Botão **Imprimir** chama `window.print()` para homologação com saída em papel equivalente ao COBOL.

---

## 7. Critérios de homologação (F5.6)

1. Contagem de OP abertas no relatório ≈ contagem `baixada=false` no banco.
2. Amostra de 10 OP baixadas: peças produzidas batem com `PCPA71I`.
3. Produção por setor: soma total ≈ soma de `qtdeSaida` nas baixas de operação (com seção mapeada).
4. MP crítica: conferir 10 itens com saldo vs. mín/máx cadastrado.
5. Programação sintética: totais por mês batem com consulta manual em `ProgramacaoEntrega`.

---

## 8. Relatórios e consultas da Etapa 3 (doc 24, item 3.1) — 23/12/2026

O cliente disse que usa os 19 relatórios do doc 23 §B (Decisão 11). Dez leem dados que o sistema novo
continua gravando e foram feitos. Os outros nove leem arquivos parados há anos (ver 8.11) e dependem de
decisão do cliente.

Os relatórios em tabela usam uma tela genérica: a API devolve `{ titulo, referencia, colunas, itens, totais }`
(`relatorios-tabela.service.ts`) e a tela `RelatorioTabelaPage` monta filtros (definidos em
`relatoriosTabela.ts`) e tabela. Cada um tem permissão própria `relatorios.<slug>`.

### 8.1 Compras de MP pela programação — PC1105 (`/relatorios/compras-mp-programacao`)
- Filtro: período da programação (obrigatório); opção "incluir atrasos" soma as programações anteriores ao
  período que ainda têm saldo (o legado somava o acerto mensal do PCPA50I; no novo o saldo fica na própria
  programação).
- Por produto: a produzir = Σ (programado − entregue). Para cada uma das até 5 MPs do processo
  (`materiasPrimas`): necessidade = peso bruto × a produzir; comprar = necessidade − estoque da MP, zero se o
  estoque cobre. Com estoque negativo, o déficit entra na compra (como o legado, que lia o estoque sem sinal).
- Como no legado, cada linha compara com o estoque inteiro da MP: duas peças da mesma MP não descontam
  uma da outra. MP sem peso no processo sai sem necessidade.

### 8.2 Posição da OP — PC1171 (`/relatorios/op-necessidade-mp`)
- Filtro: faixa de OP (até 2.000). Por OP: abertura, cliente, desenho, descrição, quantidade, data da baixa e,
  para cada MP do processo, qtde MP = quantidade da OP × peso bruto. Dados da OP só na 1ª linha.

### 8.3 OP por desenho do cliente — PC1146 (`/relatorios/op-por-desenho`)
- Filtro: período de abertura (obrigatório) e desenho (opcional). Ordem: desenho, OP. Mostra situação,
  data da baixa e peças produzidas. Até 5.000 OPs.

### 8.4 MP para compras — PC1079 (`/relatorios/mp-compras`)
- Filtro: classe (letra e/ou número). Lista MP com estoque < máximo; comprar = máximo − estoque.

### 8.5 Estoque mín./máx. — PC1056 (`/relatorios/desenhos-min-max`)
- Tipo MN ou MX. Ignora desenho com estoque, mínimo e máximo zerados. Lista quando estoque ≤ limite;
  falta = limite − estoque. Totais de estoque e falta.

### 8.6 Posição do estoque — PC1081 (`/relatorios/desenhos-estoque`)
- Estoque de cada desenho do cliente (PCPA106I), com últimas entrada/saída e total. O legado listava todos;
  a tela abre com "só desenhos com estoque" marcado.

### 8.7 Ferramenta × peças — PC1102 (seção na ficha `/ferramentas/:id`)
- Desenhos cujo processo usa a ferramenta (operação), mais os que só constam no PCPA102I migrado
  (`FerramentaPeca`), marcados "só no cadastro antigo".

### 8.8 Consulta de MP por lote — PC1085 (`/lotes-mp/por-mp`)
- Opção 1: lotes da MP com saldo (mesmo saldo da ficha do lote: entrada − baixas + retornos; o legado não
  somava os retornos). Opção 2: baixas da MP por lote, com a corrida do lote.

### 8.9 Emissão da ficha NRMP — PC1077 (`/lotes-mp/emissao`)
- Faixa de lotes da mesma letra (até 200), uma ficha por página: fornecedor, NF, data, corrida, quantidade,
  material e os quadros em branco de laboratório, dimensional e liberação para uso. Botão também na ficha do lote.

### 8.10 Etiquetas de caçambas GM — PC1096 (`/relatorios/etiquetas-gm`)
- Cliente (código) + desenho → produto; delivery e container vêm do cadastro do produto (CI-DELIVERY,
  CI-EQPTO). Uma etiqueta por embalagem cheia (CI-QTDE-EMB-INT) e mais uma com o resto. Gera arquivo
  `.zpl` no layout do legado (código de barras EAN-13 com os dígitos do desenho) para enviar à Zebra; no
  legado o comando "GM" copiava o arquivo para a impressora.

### 8.11 Histórico — leem arquivos parados (decisão do cliente: entram com os dados antigos)

Ninguém grava esses arquivos, nem o sistema novo (compras e estoque de produto não estão no escopo).
O cliente pediu os relatórios mesmo assim (23/12/2026). Cada um mostra o aviso com o arquivo e a data do
último registro. Período e MP são opcionais.

| Programa | Rota | Lê | Último dado | Regra |
|---|---|---|---|---|
| PC1123 posição de compras | `/relatorios/posicao-compras` | PCPA34I | 09/04/2010 | itens das requisições de compra por data; situação do item (A = aberto); requisição `CAN` sai "Cancelada" |
| PC1134 última compra de MP | `/relatorios/mp-ultima-compra` | PCPA53I | 20/01/2016 | pedidos com a MP, o mais recente primeiro (marcado "última"), com fornecedor e preço |
| PC1039 entradas de MP | `/relatorios/entradas-mp` | PCPA53I | 20/01/2016 | o legado lia o movimento PCPA38I, vazio desde 2009; aqui as entradas vêm dos pedidos de entrada (data do pedido), com quantidade × preço |
| PC1121 mapa de compras | `/relatorios/mapa-compras` | PCPA53I | 20/01/2016 | itens dos pedidos por fornecedor, com entrega e situação; as colunas de NF de entrada do legado vinham do PCPA38I (vazio) |
| PC1037 / PC1037M cotação | `/relatorios/cotacao-compra` | PCPA34I | 09/04/2010 | itens da requisição (uma ou todas) com unidade, espessura, largura, comprimento, qualidade e dureza da MP; pula requisição cancelada, como o legado |
| PC1088 requisição de estoque | `/relatorios/requisicao-estoque` | PCPA86I | — | o arquivo tem 1 registro, sem itens: o relatório sai vazio |
| PC1083 entradas de estoque | `/relatorios/entradas-estoque` | PCPA61I | 14/01/1999 | data, desenho, descrição (PCPA106I), quantidade e estoque após |
| PC1084 saídas de estoque | `/relatorios/saidas-estoque` | PCPA80I | 14/01/1999 | idem |

## Referências

- Plano: `07-plano-homologacao.md` — Fase 5
- Baixas: `13-engenharia-reversa-baixas.md`
- Programação: `15-engenharia-reversa-programacao.md`
