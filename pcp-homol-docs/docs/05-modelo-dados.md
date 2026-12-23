# 05 — Modelo de dados

Mapeamento entre arquivos legados COBOL e tabelas PostgreSQL.

**Implementação:** `pcp-homol-api/prisma/schema.prisma` (cópia em `pcp-homol-migracao/prisma/`)  
**Origem dos layouts:** blocos `FD` em `/Users/scominato/FANANDRI/FONTES/*.COB`

---

## Formato dos arquivos legados

Os `.DAT` usam **organização INDEXED** do Micro Focus COBOL (par com `.IDX`).

| Característica | Implicação |
|----------------|------------|
| Registro lógico (`FD`) | Tamanho definido no COBOL |
| Registro físico no `.DAT` | Pode ter bytes extras de controle |
| Encoding | Latin-1 (ISO-8859-1) na prática |

### Calibração conhecida (INDEXED — offset 130)

| Arquivo | Lógico (FD) | Passo físico | Registros |
|---------|-------------|--------------|-----------|
| `PCPA19I.DAT` | 101 bytes | 104 | 256 |
| `PCPA20I.DAT` | 100 bytes | 104 | 35 |
| `PCPA18I.DAT` | 287 bytes | 292 | 1.834 |
| `PCPA22I.DAT` | 391 bytes | 396 | 3.298 |
| `PCPA28I.DAT` | 62 bytes | **64** (sequencial) | 72.005 |

Comandos de validação:

```bash
cd pcp-homol-migracao
npm run validar:indexed -- PCPA18I
npm run validar:indexed -- PCPA22I
npm run validar:arquivo -- PCPA28I.DAT 64
```

**Exportação alternativa** (já usada na FANANDRI — `POWER.BAT`):

```bat
rebuild pcpa22i.dat, arqprima.txt /t:lii
```

---

## Mapa arquivo → tabela

Atualizado em **22/12/2026** (contagens do banco local de homologação, depois da migração completa — doc 22).  
Legenda: ✅ migrado no PostgreSQL · ⚠️ parcial / quase vazio no legado · ⬜ não aplicável  
Tabelas operacionais podem ter mais linhas que o legado porque incluem o que foi criado no sistema novo
(ex.: OPs). Conferência linha a linha: [21-conferencia-migracao.md](21-conferencia-migracao.md).

| Arquivo legado | Programa | Tabela Prisma | Status migração | Registros no banco |
|----------------|----------|---------------|-----------------|--------------------|
| `PCPA19I.DAT` | PC1019 | `ProdutoGrupo` | ✅ | 250 |
| `PCPA20I.DAT` | PC1020 | `ProdutoClassificacao` | ✅ | 2 (33 excluídas no legado não entram — doc 22) |
| `PCPA18I.DAT` | PC1018 | `Produto` | ✅ | 1.834 |
| `PCPA22I.DAT` | PC1022 | `MateriaPrima` | ✅ | 3.298 |
| `PCPA22II.DAT` | PC1022 | `MateriaPrima` (compl. desc/preço) | ✅ | 3.307 enriquecidos |
| `PCPA22B.DAT` | PC1022 | `MateriaPrima` (desenho/extras) | ✅ | 2.129 enriquecidos |
| `PCPA64I.DAT` | PC1064 | `Equipamento` | ✅ | 191 |
| `PCPA69I.DAT` | PC1069 | `Secao` | ✅ | 22 |
| `PCPA106I.DAT` | PC1106 | `DesenhoCliente` | ✅ | 2.763 |
| `PCPA70I.DAT` | PC1070 | `ProcessoProdutivo` | ✅ | 1.859 (666 registros lixo removidos — doc 22) |
| `PCPA70C.DAT` | PC1070 | `materiasPrimasComplemento` | ⚠️ | 1 (legado quase vazio) |
| `PCPA70XI.DAT` | PC1070 | `ProcessoOperacao` | ✅ | 12.527 |
| `PCPA129I.DAT` | PC1128 | `Ferramenta` | ✅ | 2.052 |
| `PCPA28I.DAT` | PC1028 | `OrdemProducao` | ✅ | 72.081 (72.000 do legado + criadas no novo) |
| `PCPA28II.DAT` | PC1028 | `OrdemProducao.clienteNome` | ✅ | ~71.954 |
| `PCPA28E.DAT` | PC1028 | `OrdemProducaoOperacao` | ✅ | 125.781 |
| `PCPA71I.DAT` | PC1028 | `OrdemProducaoBaixaConsolidada` | ✅ | 26.350 |
| `PCPA132I.DAT` | PC1132 | `OrdemProducaoBaixaOperacao` | ✅ | 20.825 |
| `PCPA66I.DAT` | PC1066 | `ProgramacaoEntrega` | ✅ | 1.383 |
| `PCPA68I.DAT` | PC1066 | `SaldoPlanejamento` | ⚠️ | 7 (legado pequeno) |
| `PCPA76I.DAT` | PC1076 | `MovimentoMateriaPrima` | ✅ | 1.562 |
| `PCPA109I.DAT` | PC1109 | `OrdemProducaoBaixaMateriaPrima` | ⚠️ | 0 (1 registro no legado, ignorado) |
| `PCPA73I.DAT` | PC1073 | `Nrmp` | ✅ | 4.276 (última versão de cada lote — doc 22) |
| `PCPA73II.DAT` | PC1073 | `NrmpConsulta` | ⚠️ | 1 (legado quase vazio) |
| `PCPA41I.DAT` | PC1041 | `PedidoCompra` | ✅ | 24.034 vigentes (61.536 sobrescritos no histórico — doc 22) |
| `PCPA41II.DAT` | PC1041 | `PedidoMpAberto` | ✅ | 83.321 |
| `PCPA04I.DAT` | PC1004 | `Cliente` | ✅ | 813 |
| `PCPA103I.DAT` | PC1103 | `MateriaPrimaPeca` | ✅ | 2.892 |
| `PCPA05I.DAT` | PC1005 | `Fornecedor` | ✅ | 246 |
| — | PC1041 (novo) | `RequisicaoMaterial` | — | gerada na emissão da OP no sistema novo |
| — | — | `MigracaoLog` | ✅ | controle interno |

### Histórico completo do legado (desde 22/12/2026)

Além das tabelas acima:

- **`LegadoRegistro`** — todos os registros de **todos os 77 arquivos** do PCP com dados, decodificados pelo FD COBOL,
  em JSON (`arquivo`, `chave`, `situacao`, `dados`). Situação: `ATIVO` (610.376), `SOBRESCRITO` (61.537 — cópias antigas,
  ex.: pedidos com número reaproveitado) e `ORFAO` (58.723 — complementos de OPs apagadas). Tela: `/legado`.
- **49 tabelas tipadas**, uma por arquivo que não tinha tabela (requisições, entradas de MP, fornecedores, almoxarifado de
  ferramentas, financeiro/fiscal…), geradas do FD por `npm run gerar:modelos-legado` — não editar à mão no `schema.prisma`.
- **+81 colunas** em tabelas existentes (MP +18, cadastros +63) com os campos do legado que não tinham lugar.

Arquivos citados pelos programas e não carregados (vazios, temporários ou inexistentes na cópia): doc 21 §6.

### Ainda pendente

| Item | Status |
|------|--------|
| **B8** — conferência visual totais/amostra no COBOL | ✅ cliente aceitou a conferência técnica (doc 02, Decisão 11) |
| Telas de manutenção para Processo, Desenho do cliente, Ferramenta | ✅ 22/12/2026 (Etapa 2 do doc 24); NRMP segue só no histórico |
| Cliente, Fornecedor, Pedido de compra, Requisição, Entrada de MP | ✅ telas de consulta (22/12/2026) |

### Gaps encontrados fora deste mapa (auditoria 12/08/2026)

- `ABERTO.DAT`/`CONT_OP5.DAT` (controle de OP aberta): cache derivado da OP — não migrar (G2, doc 19). Mesmo assim estão no `LegadoRegistro`.
- `PCPA23I.DAT` (pedido de venda, 5 registros de 1998–2000) e auxiliares: no `LegadoRegistro`, sem tabela própria (G3 — decisão 0.4 do doc 24).
- `PCPA103I.DAT` (PRIMA-PECA): migrado em 12/08/2026 (`MateriaPrimaPeca`).

---

## Entidade: Ordem de Produção (`PCPA28I`)

| Campo COBOL | Tipo COBOL | Campo Prisma | Observação |
|-------------|------------|--------------|------------|
| `OP-CODIGO` | 9(08) | `codigo` | Chave única |
| `OP-PRODUTO` | X(15) | `produtoCodigo` | Código legado texto |
| `OP-QUANTIDADE` | 9(07) | `quantidade` | |
| `OP-ANO/MES/DIA` | 9(08) | `dataAbertura` | Converter para Date |
| `OP-BAIXADA` | X(01) | `baixada` | S = true |
| `OP-BAIXADA-MP` | X(01) | `baixadaMp` | |
| `OP-BAIXADA-PRODUTO` | X(01) | `baixadaProduto` | |
| `OP-TIPO` | X(03) | `tipo` | PRO, PIL, TRY, PRD |

Complemento em `PCPA28II.DAT`: `OP-CLIENTE` (40 chars).

Operações em `PCPA28E.DAT`: equipamento e ferramenta por operação da OP.

Baixa consolidada em `PCPA71I.DAT` (PC1028): peças, MP, rolos, tempos × 25 operações.

Baixa por operação em `PCPA132I.DAT` (PC1132): tempos, equipamento, quantidades por operação.

---

## Entidade: Produto (`PCPA18I`)

Código composto: **Grupo (3) + Classificação (2) + Item (5)**.

| Campo COBOL | Campo Prisma |
|-------------|--------------|
| `CI-DESCRICAO` | `descricao` |
| `CI-UNIDADE` | `unidade` |
| `CI-QUANTIDADE` | `quantidadeEstoque` |
| `CI-ESTOQUE-MIN/MAX` | `estoqueMin` / `estoqueMax` |
| `CI-DESENHO-SPARTA` | `desenhoSparta` |
| `CI-DESENHO-CLIENTE` | `desenhoCliente` |
| `CI-PLANEJAMENTO` | `planejamento` |

---

## Entidade: Matéria-prima (`PCPA22I`)

Código composto: **Classe letra (1) + Classe número (2) + Item (5)**.  
Exemplo legado: `J0100001` = classe J, item 100001.

| Campo COBOL | Campo Prisma |
|-------------|--------------|
| `MP-DESCRICAO` | `descricao` |
| `MP-UNIDADE` | `unidade` |
| `MP-ESPESSURA` | `espessura` |
| `MP-COMPRIMENTO` | `comprimento` |
| `MP-QUALIDADE` | `qualidade` |
| `MP-QUANTIDADE` | `quantidade` (saldo) |
| `MP-ESTOQUE-MIN/MAX` | `estoqueMin` / `estoqueMax` |

Complementos: `PCPA22II.DAT` (descrições longas, preço), `PCPA22B.DAT` (desenho cliente).

---

## Entidade: Programação (`PCPA66I`)

| Campo COBOL | Campo Prisma |
|-------------|--------------|
| `PROGRAMA-DATA` | `dataProgramacao` |
| `PROGRAMA-GRUPO/CLASSIF/ITEM` | `grupoCodigo`, `classificacaoCodigo`, `itemCodigo` |
| `PROGRAMA-QTDE` | `quantidade` |
| `PROGRAMA-QTDE-ENTREGUE` | `qtdeEntregue` |
| `PROGRAMA-QTDE-APRODUZIR` | `qtdeAProduzir` |
| `PROGRAMA-PEDIDO` | `pedidoRef` |
| `PROGRAMA-DES-CLI` | `desenhoCliente` |

---

## Entidade: Matéria-prima × peça (`PCPA103I` — PRIMA-PECA)

Tabela de junção pura (sem campos extras): liga uma peça (`CHAVE-PECA`,
mesma referência X15 usada em `OP-PRODUTO`/`PROCESSO-PRODUTO` — em geral o
desenho do cliente) a uma matéria-prima (`CHAVE-PRIMA` = classe letra +
classe número + item).

| Campo COBOL | Campo Prisma |
|-------------|--------------|
| `CHAVE-PECA` | `produtoCodigo` (+ `produtoId` resolvido por lookup) |
| `PP-CLASSE-L/N` + `PP-ITEN` | `classeLetra`/`classeNumero`/`itemCodigo` (+ `materiaPrimaId` resolvido) |

`produtoId` e `materiaPrimaId` são FKs opcionais — nem toda referência do
legado bate com um `Produto`/`MateriaPrima` migrado (ver nota na auditoria,
[`19-auditoria-completude-op.md`](./19-auditoria-completude-op.md)).

---

## Tabela de controle: `MigracaoLog`

Registra cada execução de script de migração:

- Arquivo origem
- Registros lidos / OK / com erro
- Data/hora

Útil para auditoria e para comparar com o legado na homologação.
