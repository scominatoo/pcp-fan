# 21 — Conferência legado × sistema novo

Gerado por `npm run conferir` (pcp-homol-migracao) em 2026-12-23.
Origem: `/Users/scominato/FANANDRI`. Detalhes linha a linha em `pcp-homol-migracao/conferencia/*.csv`.

## 1. Cadastros: resumo

| Arquivo | Cadastro | Ativos no legado | No banco | Faltando no banco | Sobrando no banco | Excluídos no legado presentes no banco | Campos não migrados | Textos divergentes (acento) |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| PCPA19I.DAT | Grupos de produto | 248 | 250 | 0 | 2 | 2 | 0 de 2 | 0 (0) |
| PCPA20I.DAT | Classificações de produto | 1 | 2 | 0 | 1 | 1 | 0 de 1 | 0 (0) |
| PCPA18I.DAT | Produtos | 1834 | 1834 | 0 | 0 | 0 | 1 de 25 | 0 (0) |
| PCPA22I.DAT | Matéria-prima (cadastro principal) | 3298 | 3298 | 0 | 0 | 0 | 0 de 25 | 1 (0) |
| PCPA22II.DAT | Matéria-prima (descrições longas / preço) | 3297 | 3298 | 1 | — | 0 | 0 de 8 | 0 (0) |
| PCPA22B.DAT | Matéria-prima (desenho / textos / embalagem) | 2128 | 3298 | 0 | — | 0 | 0 de 5 | 0 (0) |
| PCPA04I.DAT | Clientes | 813 | 813 | 0 | 0 | 0 | 0 de 34 | 0 (0) |
| PCPA106I.DAT | Desenhos do cliente | 2763 | 2763 | 0 | 0 | 0 | 0 de 16 | 0 (0) |
| PCPA69I.DAT | Seções | 22 | 22 | 0 | 0 | 0 | 0 de 3 | 0 (0) |
| PCPA64I.DAT | Equipamentos | 191 | 191 | 0 | 0 | 0 | 0 de 7 | 0 (0) |
| PCPA129I.DAT | Ferramentas | 2052 | 2052 | 0 | 0 | 0 | 0 de 8 | 0 (0) |

## 2. Cadastros: cobertura por campo

Só aparecem campos que têm dado no legado. "Preenchido" = texto não vazio ou número diferente de zero, contado sobre os registros ativos.

### PCPA19I.DAT — Grupos de produto

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| descricao | `descricao` | 248 (100%) | 248 (100%) | ok |
| explosao | `explosao` | 248 (100%) | 248 (100%) | ok |

### PCPA20I.DAT — Classificações de produto

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| descricao | `descricao` | 1 (100%) | 1 (100%) | ok |

### PCPA18I.DAT — Produtos

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| descricao | `descricao` | 1827 (100%) | 1827 (100%) | ok |
| unidade | `unidade` | 1834 (100%) | 1834 (100%) | ok |
| estoqueProcesso | `estoqueProcesso` | 2 (0%) | 2 (0%) | ok |
| precoVenda | `precoVenda` | 1655 (90%) | 1655 (90%) | ok |
| codigoFiscal | `codigoFiscal` | 2 (0%) | 2 (0%) | ok |
| codigoTribut | `codigoTributario` | 1754 (96%) | 1754 (96%) | ok |
| classifAbc | `classifAbc` | 462 (25%) | 462 (25%) | ok |
| percentIpi | `percentualIpi` | 1536 (84%) | 1536 (84%) | ok |
| peso | `peso` | 1381 (75%) | 1381 (75%) | ok |
| dataUltEnt | `dataUltimaEntrada` | 4 (0%) | 4 (0%) | ok |
| dataUltSai | `dataUltimaSaida` | 166 (9%) | 166 (9%) | ok |
| quantidade | `quantidadeEstoque` | 5 (0%) | 5 (0%) | ok |
| desenhoSparta | `desenhoSparta` | 1832 (100%) | 1832 (100%) | ok |
| desenhoCliente | `desenhoCliente` | 1832 (100%) | 1832 (100%) | ok |
| planejamento | `planejamento` | 1832 (100%) | 1832 (100%) | ok |
| pesoBruto | `pesoBruto` | 6 (0%) | 6 (0%) | ok |
| qtdeEmbInt | `qtdeEmbalagemInterna` | 174 (9%) | 174 (9%) | ok |
| descarga | `descarga` | 2 (0%) | 2 (0%) | ok |
| dtUltPreco | `dataUltimoPreco` | 2 (0%) | 0 (0%) | NÃO MIGRADO (coluna vazia) |
| classifAbc2 | `classifAbc2` | 1684 (92%) | 1684 (92%) | ok |
| almox | `almoxarifado` | 1 (0%) | 1 (0%) | ok |
| delivery | `delivery` | 93 (5%) | 93 (5%) | ok |
| using | `usingLegado` | 58 (3%) | 58 (3%) | ok |
| embalagem | `embalagem` | 38 (2%) | 38 (2%) | ok |
| eqpto | `equipamento` | 175 (10%) | 175 (10%) | ok |

### PCPA22I.DAT — Matéria-prima (cadastro principal)

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| descricao | `descricao` | 3294 (100%) | 3294 (100%) | ok |
| unidade | `unidade` | 3152 (96%) | 3152 (96%) | ok |
| espessura | `espessura` | 2456 (74%) | 2456 (74%) | ok |
| previsao | `previsao` | 13 (0%) | 13 (0%) | ok |
| comprimento | `comprimento` | 458 (14%) | 458 (14%) | ok |
| qualidade | `qualidade` | 2492 (76%) | 2492 (76%) | ok |
| dureza | `dureza` | 803 (24%) | 803 (24%) | ok |
| quantidade | `quantidade` | 498 (15%) | 498 (15%) | ok |
| estoqueMin | `estoqueMin` | 16 (0%) | 16 (0%) | ok |
| estoqueMax | `estoqueMax` | 16 (0%) | 16 (0%) | ok |
| anoEnt | `dataUltimaEntrada` | 491 (15%) | 491 (15%) | ok |
| mesEnt | `dataUltimaEntrada` | 491 (15%) | 491 (15%) | ok |
| diaEnt | `dataUltimaEntrada` | 491 (15%) | 491 (15%) | ok |
| anoSai | `dataUltimaSaida` | 640 (19%) | 639 (19%) | ok |
| mesSai | `dataUltimaSaida` | 640 (19%) | 639 (19%) | ok |
| diaSai | `dataUltimaSaida` | 640 (19%) | 639 (19%) | ok |
| pecasOcorrencias | `pecasLegado::text` | 66 (2%) | 66 (2%) | ok |
| fornecedores | `nullif(array_to_string(fornecedoresCodigos, ','), '')` | 1 (0%) | 1 (0%) | ok |
| qtdeRolos | `qtdeRolos` | 10 (0%) | 10 (0%) | ok |
| pesoBruto | `pesoBruto` | 27 (1%) | 26 (1%) | PARCIAL |
| largura | `largura` | 2398 (73%) | 2398 (73%) | ok |
| espesMa | `espessuraTolMais` | 1512 (46%) | 1512 (46%) | ok |
| espesMe | `espessuraTolMenos` | 1503 (46%) | 1503 (46%) | ok |
| largMa | `larguraTolMais` | 1305 (40%) | 1305 (40%) | ok |
| largMe | `larguraTolMenos` | 1163 (35%) | 1163 (35%) | ok |

### PCPA22II.DAT — Matéria-prima (descrições longas / preço)

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| descricao1 | `descricaoCompl1` | 2514 (76%) | 2514 (76%) | ok |
| descricao2 | `descricaoCompl2` | 1457 (44%) | 1457 (44%) | ok |
| tolCompMax | `comprimentoTolMax` | 93 (3%) | 93 (3%) | ok |
| tolCompMin | `comprimentoTolMin` | 163 (5%) | 163 (5%) | ok |
| roloDExt | `roloDiametroExterno` | 960 (29%) | 960 (29%) | ok |
| roloDInt | `roloDiametroInterno` | 960 (29%) | 960 (29%) | ok |
| roloPeso | `roloPeso` | 635 (19%) | 635 (19%) | ok |
| precoCompra | `precoCompra` | 511 (15%) | 510 (15%) | ok |

### PCPA22B.DAT — Matéria-prima (desenho / textos / embalagem)

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| desenhoCliente | `desenhoCliente` | 894 (42%) | 894 (42%) | ok |
| descricao3 | `complementoExtra->>'descricao3'` | 1090 (51%) | 1090 (51%) | ok |
| descricao4 | `complementoExtra->>'descricao4'` | 640 (30%) | 640 (30%) | ok |
| embalagem1 | `complementoExtra->>'embalagem1'` | 18 (1%) | 18 (1%) | ok |
| embalagem2 | `complementoExtra->>'embalagem2'` | 16 (1%) | 16 (1%) | ok |

### PCPA04I.DAT — Clientes

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| empresa | `empresa` | 813 (100%) | 813 (100%) | ok |
| sufixo | `sufixo` | 813 (100%) | 813 (100%) | ok |
| endereco | `endereco` | 813 (100%) | 813 (100%) | ok |
| enderecoCobranca | `enderecoCobranca` | 813 (100%) | 813 (100%) | ok |
| cidade | `cidade` | 813 (100%) | 813 (100%) | ok |
| estado | `estado` | 813 (100%) | 813 (100%) | ok |
| cep1 | `cep` | 798 (98%) | 798 (98%) | ok |
| cep2 | `cep` | 561 (69%) | 798 (98%) | ok |
| telefone1 | `telefone1` | 264 (32%) | 264 (32%) | ok |
| telefone2 | `telefone2` | 40 (5%) | 40 (5%) | ok |
| telefone3 | `telefone3` | 11 (1%) | 11 (1%) | ok |
| telefone4 | `telefone4` | 10 (1%) | 10 (1%) | ok |
| ddd | `ddd` | 248 (31%) | 248 (31%) | ok |
| ccm | `ccm` | 2 (0%) | 2 (0%) | ok |
| inscricao | `inscricaoEstadual` | 809 (100%) | 809 (100%) | ok |
| cgc | `cgc` | 812 (100%) | 812 (100%) | ok |
| contato1 | `contato1` | 16 (2%) | 16 (2%) | ok |
| contato2 | `contato2` | 5 (1%) | 5 (1%) | ok |
| ddi | `ddi` | 26 (3%) | 26 (3%) | ok |
| fax | `fax` | 88 (11%) | 88 (11%) | ok |
| entrega | `enderecoEntrega` | 4 (0%) | 4 (0%) | ok |
| fatura | `faturamento` | 714 (88%) | 714 (88%) | ok |
| anoUltCompra | `extract(year from dataUltimaCompra)` | 714 (88%) | 714 (88%) | ok |
| mesUltCompra | `extract(month from dataUltimaCompra)` | 714 (88%) | 714 (88%) | ok |
| diaUltCompra | `extract(day from dataUltimaCompra)` | 714 (88%) | 714 (88%) | ok |
| acumulo | `acumulado` | 674 (83%) | 674 (83%) | ok |
| pgto | `condicaoPagamento` | 755 (93%) | 755 (93%) | ok |
| transportadora | `transportadoraCodigo` | 401 (49%) | 401 (49%) | ok |
| tipo | `tipo` | 813 (100%) | 813 (100%) | ok |
| cidade2 | `cidade2` | 812 (100%) | 812 (100%) | ok |
| estado2 | `estado2` | 812 (100%) | 812 (100%) | ok |
| cep22 | `substr(cep2, 1, 5)` | 798 (98%) | 798 (98%) | ok |
| cep221 | `substr(cep2, 6, 3)` | 562 (69%) | 562 (69%) | ok |
| bairro | `bairro` | 307 (38%) | 307 (38%) | ok |

### PCPA106I.DAT — Desenhos do cliente

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| descricao | `descricao` | 2758 (100%) | 2758 (100%) | ok |
| unidade | `unidade` | 2719 (98%) | 2719 (98%) | ok |
| qtdeEstoque | `qtdeEstoque` | 1064 (39%) | 1064 (39%) | ok |
| qtdeMin | `qtdeMinEstoque` | 64 (2%) | 64 (2%) | ok |
| qtdeMax | `qtdeMaxEstoque` | 64 (2%) | 64 (2%) | ok |
| anoUltEnt | `extract(year from dataUltimaEntrada)` | 1064 (39%) | 1064 (39%) | ok |
| mesUltEnt | `extract(month from dataUltimaEntrada)` | 1064 (39%) | 1064 (39%) | ok |
| diaUltEnt | `extract(day from dataUltimaEntrada)` | 1064 (39%) | 1064 (39%) | ok |
| anoUltSai | `extract(year from dataUltimaSaida)` | 2 (0%) | 2 (0%) | ok |
| mesUltSai | `extract(month from dataUltimaSaida)` | 2 (0%) | 2 (0%) | ok |
| diaUltSai | `extract(day from dataUltimaSaida)` | 2 (0%) | 2 (0%) | ok |
| amostra | `amostra` | 1796 (65%) | 1796 (65%) | ok |
| anoAmostra | `extract(year from dataAmostra)` | 1834 (66%) | 1829 (66%) | ok |
| mesAmostra | `extract(month from dataAmostra)` | 1834 (66%) | 1829 (66%) | ok |
| diaAmostra | `extract(day from dataAmostra)` | 1834 (66%) | 1829 (66%) | ok |
| sufixo | `sufixo` | 954 (35%) | 954 (35%) | ok |

### PCPA69I.DAT — Seções

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| descricao | `descricao` | 22 (100%) | 22 (100%) | ok |
| responsavel1 | `responsavel1` | 13 (59%) | 13 (59%) | ok |
| maquinas | `maquinas::text` | 20 (91%) | 20 (91%) | ok |

### PCPA64I.DAT — Equipamentos

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| descricao | `descricao` | 191 (100%) | 191 (100%) | ok |
| modelo | `modelo` | 89 (47%) | 89 (47%) | ok |
| marca | `marca` | 142 (74%) | 142 (74%) | ok |
| ano | `ano` | 75 (39%) | 75 (39%) | ok |
| capacidade | `capacidade` | 140 (73%) | 140 (73%) | ok |
| qtde | `quantidade` | 135 (71%) | 135 (71%) | ok |
| restante | `coalesce(custoHora::text, custoM::text, custoS::text, horarioTrabalho::text)` | 73 (38%) | 73 (38%) | ok |

### PCPA129I.DAT — Ferramentas

| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |
|---|---|---:|---:|---|
| cavidade | `cavidade` | 1981 (97%) | 1981 (97%) | ok |
| sufixo | `sufixo` | 1215 (59%) | 1215 (59%) | ok |
| descricao | `descricao` | 1946 (95%) | 1946 (95%) | ok |
| checkList | `checkList` | 5 (0%) | 5 (0%) | ok |
| tabMp | `materiasPrimas::text` | 1443 (70%) | 2052 (100%) | ok |
| tabRel | `relacionamentos::text` | 1953 (95%) | 1953 (95%) | ok |
| limiteAfiacao | `limiteAfiacao` | 20 (1%) | 20 (1%) | ok |
| plContNr | `plContNr` | 137 (7%) | 137 (7%) | ok |

## 3. Estrutura dos arquivos (todos os migrados)

"Ativos"/"Excluídos" vêm do cabeçalho Micro Focus de cada registro. "Passo fixo" é o que a leitura antiga (`lerRegistrosIndexados`) enxerga:
quantas posições lê, quantas caem num registro **excluído** e quantas caem **desalinhadas** (fora do início de um registro: dado lido como lixo e, em geral, descartado).

| Arquivo | Tabela | Ativos | Excluídos | Passo fixo: posições | … excluídas | … desalinhadas | Linhas no banco | Obs. |
|---|---|---:|---:|---:|---:|---:|---:|---|
| PCPA19I.DAT | ProdutoGrupo | 248 | 8 | 256 | 8 | 0 | 250 |  |
| PCPA20I.DAT | ProdutoClassificacao | 1 | 34 | 35 | 34 | 0 | 2 |  |
| PCPA18I.DAT | Produto | 1834 | 0 | 1834 | 0 | 0 | 1834 |  |
| PCPA22I.DAT | MateriaPrima | 3298 | 0 | 3298 | 0 | 0 | 3298 |  |
| PCPA22II.DAT | MateriaPrima | 3297 | 43 | 3340 | 43 | 0 | 3298 |  |
| PCPA22B.DAT | MateriaPrima | 2128 | 1 | 2129 | 1 | 0 | 3298 |  |
| PCPA04I.DAT | Cliente | 813 | 1 | 814 | 1 | 0 | 813 |  |
| PCPA106I.DAT | DesenhoCliente | 2764 | 7 | 2771 | 7 | 0 | 2763 |  |
| PCPA69I.DAT | Secao | 22 | 0 | 22 | 0 | 0 | 22 |  |
| PCPA64I.DAT | Equipamento | 191 | 0 | 191 | 0 | 0 | 191 |  |
| PCPA129I.DAT | Ferramenta | 2052 | 0 | 2052 | 0 | 0 | 2052 |  |
| PCPA28I.DAT | OrdemProducao | 72000 | 3 | 72003 | 3 | 0 | 72081 |  |
| PCPA28II.DAT | OrdemProducao | 79794 | 2 | 79796 | 2 | 0 | 72081 | complemento (update na OP) |
| PCPA28E.DAT | OrdemProducaoOperacao | 125544 | 0 | 125549 | 0 | 5 ⚠ | 125781 |  |
| PCPA71I.DAT | OrdemProducaoBaixaConsolidada | 26352 | 1 | 26353 | 1 | 0 | 26350 |  |
| PCPA132I.DAT | OrdemProducaoBaixaOperacao | 71429 | 0 | 71429 | 0 | 0 | 20825 |  |
| PCPA76I.DAT | MovimentoMateriaPrima | 1563 | 0 | 1563 | 0 | 0 | 1562 | junto com PCPA109I |
| PCPA109I.DAT | OrdemProducaoBaixaMateriaPrima | 1 | 0 | 1 | 0 | 0 | 0 |  |
| PCPA66I.DAT | ProgramacaoEntrega | 1383 | 0 | 1383 | 0 | 0 | 1383 |  |
| PCPA70I.DAT | ProcessoProdutivo | 1853 | 1 | 1854 | 1 | 0 | 1859 |  |
| PCPA70C.DAT | ProcessoProdutivo | 1 | 0 | 1 | 0 | 0 | 1859 | complemento |
| PCPA70XI.DAT | ProcessoOperacao | 12527 | 34 | 12618 | 19 | 28 ⚠ | 12527 |  |
| PCPA103I.DAT | MateriaPrimaPeca | 2896 | 0 | 2896 | 0 | 0 | 2892 |  |
| PCPA41I.DAT | PedidoCompra | 24046 | 343 | 85601 | 0 | 74203 ⚠ | 24034 |  |
| PCPA41II.DAT | PedidoMpAberto | 83321 | 0 | 83321 | 0 | 0 | 83321 |  |
| PCPA73I.DAT | Nrmp | 4277 | 43432 | 15262 | 0 | 12207 ⚠ | 4276 |  |
| PCPA73II.DAT | NrmpConsulta | 1 | 0 | 1 | 0 | 0 | 1 |  |
| PCPA68I.DAT | SaldoPlanejamento | 8 | 0 | 8 | 0 | 0 | 7 |  |

## 4. Arquivo completo (LegadoRegistro)

Cada registro de cada arquivo do PCP antigo, decodificado pelo FD COBOL, guardado em JSON (`LegadoRegistro.dados`).
"Ativos" = referenciados pelo .IDX; "sobrescritos" = cópias antigas fora do índice (histórico);
"órfãos" = ativos cuja OP já não existe no PCPA28I. Registros **excluídos** pelo usuário no sistema antigo não entram.

| Arquivo | FD | Ativos no legado | Sobrescritos no legado | Outro tamanho (ignorado) | Ativo no banco | Órfão no banco | Sobrescrito no banco | Situação |
|---|---|---:|---:|---:|---:|---:|---:|---|
| PCPA04I.DAT | PC1004 | 813 | 0 |  | 813 |  |  | ok |
| PCPA05I.DAT | PC1005 | 246 | 0 |  | 246 |  |  | ok |
| PCPA15I.DAT | PC1004 | 28 | 0 |  | 28 |  |  | ok |
| PCPA17I.DAT | PC1004 | 137 | 0 |  | 137 |  |  | ok |
| PCPA18I.DAT | PC1018 | 1834 | 0 |  | 1834 |  |  | ok |
| PCPA18M.DAT | PC1018 | 1 | 0 |  | 1 |  |  | ok |
| PCPA19I.DAT | PC1019 | 248 | 0 |  | 248 |  |  | ok |
| PCPA19II.DAT | PC1019 | 62 | 0 |  | 62 |  |  | ok |
| PCPA20I.DAT | PC1020 | 1 | 0 |  | 1 |  |  | ok |
| PCPA22I.DAT | PC1022 | 3298 | 0 |  | 3298 |  |  | ok |
| PCPA22II.DAT | PC1022 | 3297 | 0 |  | 3297 |  |  | ok |
| PCPA22B.DAT | PC1022 | 2128 | 0 |  | 2128 |  |  | ok |
| PCPA23I.DAT | PC1025 | 5 | 0 |  | 5 |  |  | ok |
| PCPA28I.DAT | PC1028 | 72000 | 0 |  | 72000 |  |  | ok |
| PCPA28II.DAT | PC1028 | 79794 | 0 |  | 71977 | 7817 |  | ok |
| PCPA28E.DAT | PC1028 | 125544 | 0 |  | 125244 | 300 |  | ok |
| PCPA33I.DAT | PC1033 | 79 | 0 |  | 79 |  |  | ok |
| PCPA34I.DAT | PC1034 | 9 | 0 |  | 9 |  |  | ok |
| PCPA34II.DAT | PC1034 | 29 | 0 |  | 29 |  |  | ok |
| PCPA34M.DAT | PC1034 | 8 | 0 |  | 8 |  |  | ok |
| PCPA34A.DAT | PC1034 | 8 | 0 |  | 8 |  |  | ok |
| IND-COMP.DAT | PC1034 | 8 | 0 |  | 8 |  |  | ok |
| PCPA41I.DAT | PC1041 | 24046 | 61536 |  | 24046 |  | 61536 | ok |
| PCPA41II.DAT | PC1041 | 83321 | 0 |  | 83321 |  |  | ok |
| PCPA50I.DAT | PC1050 | 2 | 0 |  | 2 |  |  | ok |
| PCPA53I.DAT | PC1038 | 123 | 0 |  | 123 |  |  | ok |
| PCPA53II.DAT | PC1038 | 831 | 0 |  | 831 |  |  | ok |
| PCPA53A.DAT | PC1038 | 123 | 0 |  | 123 |  |  | ok |
| PCPA64I.DAT | PC1064 | 191 | 0 |  | 191 |  |  | ok |
| PCPA65I.DAT | PC1065 | 66 | 0 |  | 66 |  |  | ok |
| PCPA66I.DAT | PC1066 | 1383 | 0 |  | 1383 |  |  | ok |
| PCPA68I.DAT | PC1023 | 8 | 0 |  | 8 |  |  | ok |
| PCPA69I.DAT | PC1069 | 22 | 0 |  | 22 |  |  | ok |
| PCPA70I.DAT | PC1070 | 1853 | 0 |  | 1853 |  |  | ok |
| PCPA70XI.DAT | PC1070 | 12527 | 0 | 9 | 12527 |  |  | ok |
| PCPA70C.DAT | PC1070 | 1 | 0 |  | 1 |  |  | ok |
| PCPA71I.DAT | PC1071 | 26352 | 0 |  | 26350 | 2 |  | ok |
| PCPA73I.DAT | PC1073 | 4277 | 1 | 7 | 4277 |  | 1 | ok |
| PCPA73II.DAT | PC1073 | 1 | 0 |  | 1 |  |  | ok |
| PCPA76I.DAT | PC1076 | 1563 | 0 |  | 1563 |  |  | ok |
| PCPA86I.DAT | PC1086 | 1 | 0 |  | 1 |  |  | ok |
| PCPA94I.DAT | PC1094 | 3325 | 0 |  | 3325 |  |  | ok |
| PCPA102I.DAT | PC1102 | 12471 | 0 |  | 12471 |  |  | ok |
| PCPA103I.DAT | PC1103 | 2896 | 0 |  | 2896 |  |  | ok |
| PCPA106I.DAT | PC1106 | 2764 | 0 |  | 2764 |  |  | ok |
| PCPA109I.DAT | PC1109 | 1 | 0 |  | 1 |  |  | ok |
| PCPA113I.DAT | PC1113 | 15 | 0 |  | 15 |  |  | ok |
| PCPA129I.DAT | PC1129 | 2052 | 0 |  | 2052 |  |  | ok |
| PCPA132I.DAT | PC1132 | 71429 | 0 |  | 20825 | 50604 |  | ok |
| CONT_OP5.DAT | PC1028 | 1947 | 0 |  | 1947 |  |  | ok |
| ABERTO.DAT | PC1028 | 1320 | 0 |  | 1320 |  |  | ok |
| DEL70XI.DAT | PC1070 | 3 | 0 |  | 3 |  |  | ok |
| DES-CLI.DAT | PC1023C | 1753 | 0 |  | 1753 |  |  | ok |
| PCPA02I.DAT | PC1002 | 4 | 0 |  | 4 |  |  | ok |
| PCPA03I.DAT | PC1003 | 39 | 0 |  | 39 |  |  | ok |
| PCPA06I.DAT | PC1006 | 60647 | 0 |  | 60647 |  |  | ok |
| PCPA07I.DAT | PC1007 | 1 | 0 |  | 1 |  |  | ok |
| PCPA107I.DAT | PC1054 | 66 | 0 |  | 66 |  |  | ok |
| PCPA136I.DAT | PC1136 | 1 | 0 |  | 1 |  |  | ok |
| PCPA137I.DAT | PC1137 | 4390 | 0 |  | 4390 |  |  | ok |
| PCPA138I.DAT | PC1138 | 69 | 0 |  | 69 |  |  | ok |
| PCPA140I.DAT | PC1140 | 1 | 0 |  | 1 |  |  | ok |
| PCPA141I.DAT | PC1141 | 11184 | 0 |  | 11184 |  |  | ok |
| PCPA142B.DAT | PC1142 | 10137 | 0 |  | 10137 |  |  | ok |
| PCPA148I.DAT | PC1148 | 1 | 0 |  | 1 |  |  | ok |
| PCPA149I.DAT | PC1149 | 34632 | 0 |  | 34632 |  |  | ok |
| PCPA150I.DAT | PC1142 | 334 | 0 |  | 334 |  |  | ok |
| PCPA150N.DAT | PC1142 | 1120 | 0 |  | 1120 |  |  | ok |
| PCPA23II.DAT | PC1012 | 2 | 0 |  | 2 |  |  | ok |
| PCPA23X.DAT | PC1012 | 3 | 0 |  | 3 |  |  | ok |
| PCPA49I.DAT | PC1049 | 11 | 0 |  | 11 |  |  | ok |
| PCPA60I.DAT | PC1021 | 14 | 0 |  | 14 |  |  | ok |
| PCPA61I.DAT | PC1061 | 140 | 0 |  | 140 |  |  | ok |
| PCPA80I.DAT | PC1080 | 7 | 0 |  | 7 |  |  | ok |
| PCPA99I.DAT | PC1021 | 45 | 0 |  | 45 |  |  | ok |
| SALDO.DAT | PC1046 | 1 | 0 |  | 1 |  |  | ok |
| STATUS.DAT | PC1131 | 6 | 0 |  | 6 |  |  | ok |

## 5. Tabelas novas (geradas dos FDs)

Arquivos que não tinham migração própria. Linhas = chaves distintas do legado (fica o último registro por chave).
Campos = colunas cujo preenchimento no banco é igual ao do legado (número de registros com valor).

| Arquivo | Tabela | Chaves no legado | Linhas no banco | Campos iguais | Campos diferentes | Situação |
|---|---|---:|---:|---:|---|---|
| PCPA05I.DAT | `Fornecedor` | 246 | 246 | 24 | — | ok |
| PCPA15I.DAT | `IcmsEstado` | 28 | 28 | 2 | — | ok |
| PCPA17I.DAT | `Transportadora` | 137 | 137 | 15 | — | ok |
| PCPA18M.DAT | `ProdutoCadastroLancamento` | 1 | 1 | 10 | — | ok |
| PCPA19II.DAT | `ProdutoGrupoAuxiliar` | 62 | 62 | 4 | — | ok |
| PCPA23I.DAT | `PedidoPlanejamento` | 5 | 5 | 44 | — | ok |
| PCPA33I.DAT | `ClasseMateriaPrima` | 79 | 79 | 3 | — | ok |
| PCPA34I.DAT | `RequisicaoCompra` | 9 | 9 | 37 | — | ok |
| PCPA34II.DAT | `RequisicaoCompraItem` | 29 | 29 | 7 | — | ok |
| PCPA34M.DAT | `RequisicaoCompraMensagem` | 8 | 8 | 6 | — | ok |
| PCPA34A.DAT | `RequisicaoCompraAberta` | 8 | 8 | 4 | — | ok |
| IND-COMP.DAT | `RequisicaoCompraIndice` | 8 | 8 | 2 | — | ok |
| PCPA50I.DAT | `AtrasoProgramacao` | 2 | 2 | 11 | — | ok |
| PCPA53I.DAT | `EntradaMpPedido` | 123 | 123 | 33 | — | ok |
| PCPA53II.DAT | `EntradaMpItemAberto` | 831 | 831 | 7 | — | ok |
| PCPA53A.DAT | `EntradaMpAberto` | 123 | 123 | 4 | — | ok |
| PCPA65I.DAT | `EquipamentoGrupo` | 66 | 66 | 3 | — | ok |
| PCPA86I.DAT | `RequisicaoEstoque` | 1 | 1 | 36 | — | ok |
| PCPA94I.DAT | `AlmoxarifadoFerramenta` | 3325 | 3325 | 5 | — | ok |
| PCPA102I.DAT | `FerramentaPeca` | 12471 | 12471 | 4 | — | ok |
| PCPA113I.DAT | `LocalEntrega` | 15 | 15 | 4 | — | ok |
| CONT_OP5.DAT | `OpControleProduto` | 1944 | 1944 | 11 | — | ok |
| ABERTO.DAT | `OpAbertaProduto` | 1320 | 1320 | 6 | — | ok |
| DEL70XI.DAT | `ProcessoOperacaoExcluida` | 3 | 3 | 17 | — | ok |
| DES-CLI.DAT | `DesenhoClienteProduto` | 1753 | 1753 | 4 | — | ok |
| PCPA02I.DAT | `LocalCadastro` | 4 | 4 | 2 | — | ok |
| PCPA03I.DAT | `NaturezaOperacao` | 39 | 39 | 2 | — | ok |
| PCPA06I.DAT | `Duplicata` | 60647 | 60647 | 32 | — | ok |
| PCPA07I.DAT | `Beneficiamento` | 1 | 1 | 7 | — | ok |
| PCPA107I.DAT | `MaterialCadastro` | 66 | 66 | 40 | — | ok |
| PCPA136I.DAT | `RemessaItau` | 1 | 1 | 18 | — | ok |
| PCPA137I.DAT | `EntradaDuplicataItau` | 4390 | 4390 | 17 | — | ok |
| PCPA138I.DAT | `ArquivoRemessaItau` | 69 | 69 | 3 | — | ok |
| PCPA140I.DAT | `RemessaBradesco` | 1 | 1 | 19 | — | ok |
| PCPA141I.DAT | `EntradaDuplicataBradesco` | 11184 | 11184 | 16 | — | ok |
| PCPA142B.DAT | `DuplicataBanco` | 10137 | 10137 | 6 | — | ok |
| PCPA148I.DAT | `RemessaBradesco2` | 1 | 1 | 19 | — | ok |
| PCPA149I.DAT | `EntradaDuplicataBradesco2` | 34632 | 34632 | 16 | — | ok |
| PCPA150I.DAT | `ArquivoRemessaBradesco2` | 334 | 334 | 3 | — | ok |
| PCPA150N.DAT | `SequenciaTransmissaoBradesco2` | 1120 | 1120 | 1 | — | ok |
| PCPA23II.DAT | `PedidoAuxiliar` | 2 | 2 | 15 | — | ok |
| PCPA23X.DAT | `PedidoAuxiliarProduto` | 3 | 3 | 5 | — | ok |
| PCPA49I.DAT | `CancelamentoNotaFiscal` | 11 | 11 | 2 | — | ok |
| PCPA60I.DAT | `MensagemNotaFiscal` | 14 | 14 | 1 | — | ok |
| PCPA61I.DAT | `EntradaEstoque` | 140 | 140 | 7 | — | ok |
| PCPA80I.DAT | `SaidaEstoque` | 7 | 7 | 7 | — | ok |
| PCPA99I.DAT | `ClassificacaoFiscal` | 45 | 45 | 2 | — | ok |
| SALDO.DAT | `SaldoControle` | 1 | 1 | 6 | — | ok |
| STATUS.DAT | `StatusFerramenta` | 6 | 6 | 15 | — | ok |

## 6. Inventário: todos os arquivos usados pelos programas do PCP

Todo `.DAT` citado em `SELECT ... ASSIGN` dos fontes `PC1*.COB`, com o destino no sistema novo.

- Carregado (tabela própria e/ou LegadoRegistro): 77 — ABERTO.DAT, CONT_OP5.DAT, DEL70XI.DAT, DES-CLI.DAT, IND-COMP.DAT, PCPA02I.DAT, PCPA03I.DAT, PCPA04I.DAT, PCPA05I.DAT, PCPA06I.DAT, PCPA07I.DAT, PCPA102I.DAT, PCPA103I.DAT, PCPA106I.DAT, PCPA107I.DAT, PCPA109I.DAT, PCPA113I.DAT, PCPA129I.DAT, PCPA132I.DAT, PCPA136I.DAT, PCPA137I.DAT, PCPA138I.DAT, PCPA140I.DAT, PCPA141I.DAT, PCPA142B.DAT, PCPA148I.DAT, PCPA149I.DAT, PCPA150I.DAT, PCPA150N.DAT, PCPA15I.DAT, PCPA17I.DAT, PCPA18I.DAT, PCPA18M.DAT, PCPA19I.DAT, PCPA19II.DAT, PCPA20I.DAT, PCPA22B.DAT, PCPA22I.DAT, PCPA22II.DAT, PCPA23I.DAT, PCPA23II.DAT, PCPA23X.DAT, PCPA28E.DAT, PCPA28I.DAT, PCPA28II.DAT, PCPA33I.DAT, PCPA34A.DAT, PCPA34I.DAT, PCPA34II.DAT, PCPA34M.DAT, PCPA41I.DAT, PCPA41II.DAT, PCPA49I.DAT, PCPA50I.DAT, PCPA53A.DAT, PCPA53I.DAT, PCPA53II.DAT, PCPA60I.DAT, PCPA61I.DAT, PCPA64I.DAT, PCPA65I.DAT, PCPA66I.DAT, PCPA68I.DAT, PCPA69I.DAT, PCPA70C.DAT, PCPA70I.DAT, PCPA70XI.DAT, PCPA71I.DAT, PCPA73I.DAT, PCPA73II.DAT, PCPA76I.DAT, PCPA80I.DAT, PCPA86I.DAT, PCPA94I.DAT, PCPA99I.DAT, SALDO.DAT, STATUS.DAT
- Vazio no legado (nenhum registro ativo: só cabeçalho ou registros excluídos): 32 — C-PROD.DAT, IND-REQ.DAT, INDICE.DAT, MAQUINA2.DAT, PCA111II.DAT, PCPA01I.DAT, PCPA08I.DAT, PCPA104I.DAT, PCPA111I.DAT, PCPA114I.DAT, PCPA115I.DAT, PCPA116I.DAT, PCPA122I.DAT, PCPA16I.DAT, PCPA23A.DAT, PCPA23E.DAT, PCPA23I2.DAT, PCPA23L.DAT, PCPA24I.DAT, PCPA34B.DAT, PCPA35I.DAT, PCPA38I.DAT, PCPA40I.DAT, PCPA48I.DAT, PCPA53B.DAT, PCPA53R.DAT, PCPA86A.DAT, PCPA86B.DAT, PCPA86II.DAT, PCPA88IE.DAT, PCPTOTI.DAT, REQUIS.DAT
- Temporário/auxiliar (TMP, AUX, SORT, CTRL…) — gerado pelo sistema em tempo de execução: 9 — AUX-38I.DAT, AUX-50I.DAT, AUX-PROD.DAT, AUX-SORT.DAT, CTRL-38I.DAT, INSTALL.DAT, L-ESTOUR.DAT, TMP103I.DAT, TMP41I.DAT
- Não existe na cópia: 12 — HIST-129.DAT, OP.DAT, OS-129I.DAT, PCP22B.DAT, PCP22II.DAT, SORT107I.DAT, SORT22I.DAT, TMP06I.DAT, TMP112I.DAT, TMP66I.DAT, TMPENT.DAT, TMPSAI.DAT
- **Com dados e NÃO carregado**: 0
