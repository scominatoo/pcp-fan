# 23 — Rotinas do sistema antigo em uso × sistema novo

> Gerado por `pcp-homol-migracao` → `npm run rotinas` (somente leitura). Não editar à mão.
> Onde está cada coisa no sistema novo: `src/rotinas/cobertura-novo.ts` (mantido à mão).

## Critério

- **Período de uso:** 07/07/2025 a 06/07/2026 — os 12 meses até a última OP cadastrada no legado (PCPA28I).
- As datas dos arquivos no disco **não** servem (PCPA28I.DAT está com data de 2007 e guarda OPs de 2026). O uso é medido pelo **conteúdo**:
  1. **datas gravadas nos registros** (ano/mês/dia de cada registro ativo, via `LegadoRegistro`);
  2. **registros novos ou alterados entre as cópias** do legado — vale para cadastros que não têm data. Data de cada cópia = última OP que ela contém:
     - `junho2017`: 31/05/2017
     - `backupfanandri`: 29/11/2022
     - `backup20230111`: 11/01/2023
     - `BACKUP20251107`: 06/11/2025
     - `cópia final`: 06/07/2026
- Programa → arquivos: `SELECT`/`FD` dos fontes e os comandos `WRITE`/`REWRITE`/`DELETE` (inclui sub-programas chamados por `CALL`).
  O arquivo conta para o programa "dono" (mesmo número: PCPA22I ↔ PC1022; PCPA129I ↔ PC1129, chamado pelo PC1128). Arquivo gravado por vários programas sem dono claro conta só como **indício**.

| Classe | Significado |
|---|---|
| EM USO | Arquivo próprio teve registros com data na janela, ou registros novos/alterados depois de 06/11/2025 |
| INCERTO | Sem data na janela e sem alteração depois de 06/11/2025, mas alterado no período anterior (que pega o começo da janela) |
| INDÍCIO | Só grava arquivos compartilhados, e algum deles mudou na janela (não dá para saber qual programa gravou) |
| SEM RASTRO | Consulta/relatório: não grava nada. "provável" = lê arquivos que estavam sendo movimentados |
| USO ANTIGO | Tem dados, mas a última data e a última alteração são anteriores à janela |
| SEM DADOS | Os arquivos que grava estão vazios |
| INEXISTENTE | O menu chama, mas o programa não existe no legado |

## Resumo

| Classe no legado | Programas | COMPLETO | SUBSTITUÍDO | PARCIAL | SÓ CONSULTA | SÓ HISTÓRICO | NÃO EXISTE | INEXISTENTE |
|---|---|---|---|---|---|---|---|---|
| EM USO | 7 | 7 |  |  |  |  |  |  |
| INDÍCIO | 1 | 1 |  |  |  |  |  |  |
| SEM RASTRO (28 prováveis) | 34 | 9 |  | 4 |  |  | 21 |  |
| USO ANTIGO | 30 | 9 |  |  | 7 | 8 | 6 |  |
| SEM DADOS | 10 | 1 | 1 | 1 |  |  | 7 |  |
| INEXISTENTE | 1 |  |  |  |  |  |  | 1 |
| **Total** | **83** | 27 | 1 | 5 | 7 | 8 | 34 | 1 |

OPs da janela (nº 79268 a 79860): **592**. Encerradas (OP-BAIXADA = S, gravado pelo PC1028 ao encerrar): 74 (13%); com MP baixada (OP-BAIXADA-MP): 74; com produto baixado (OP-BAIXADA-PRODUTO): 0. Requisições de MP geradas na emissão dessas OPs (PCPA41I, PC1041): **843**.

> **Relógio do legado:** a partir de ~09/2025 o micro do sistema antigo estava com a data em 01/01/2007. 109 das 592 OPs da janela e 771 das 843 requisições de MP ficaram gravadas com ano 2007 (as datas dos arquivos no disco também). Por isso a evidência por data subestima o uso recente; a comparação entre cópias e a contagem pelo número da OP não dependem do relógio.

## A. Lacunas — o legado gravava dados no fim e o novo não faz tudo

Programas com gravação comprovada (EM USO), provável (INCERTO) ou possível (INDÍCIO), e cobertura parcial, só consulta, só histórico ou inexistente no novo. **Prioridade para o go-live.**

| Opção | Programa | Função | Uso no legado | Última atividade | Novo | Cobertura | O que falta |
|---|---|---|---|---|---|---|---|
| — | | | | | | | |

## B. Consultas e relatórios sem equivalente — confirmar com o cliente

Não gravam nada, então os dados não mostram se eram usados; mostram que os arquivos que eles leem estavam sendo movimentados. Perguntar ao cliente quais ainda tirava.

| Opção | Programa | Função | Novo | Cobertura | O que falta |
|---|---|---|---|---|---|
| PRODUÇÃO 114<br>ALMOXARIFADO 114 | PC1077 | EMISSAO DE LOTE MPRIMA/COMP. | — | **NÃO EXISTE** | emissão (impressão) do lote NRMP |
| PRODUÇÃO 119 | PC1102 | CONSULTA DE FERR. X PECAS | — | **NÃO EXISTE** | consulta ferramentas × peças (dados em PCPA102I no banco) |
| PRODUÇÃO 121 | PC1105 | COMPRAS DE MPRIMA PROGR. | — | **NÃO EXISTE** | relatório de compras de MP pela programação |
| PRODUÇÃO 133<br>ALMOXARIFADO 133<br>COMPRAS 133 | PC1123 | CONSULTA DA POSICAO COMPRAS | /compras/requisicoes, /compras/entradas-mp | **PARCIAL** | consulta única da posição de compras por MP |
| PRODUÇÃO 137<br>COMPRAS 137 | PC1134 | CONSULTA DA ULT.COMPRA MP | /materia-prima/:id (dados do legado) | **PARCIAL** | consulta da última compra de MP (preço/fornecedor por entrada) |
| PRODUÇÃO 160 | PC1171 | RELATORIO DA POSICAO OP | — | **NÃO EXISTE** | sintéticos da produção / posição da OP (impresso) |
| PRODUÇÃO 161 | PC1146 | CONSULTA OP P/DES.CLIENTE | /ordens-producao (busca por desenho) | **PARCIAL** | consulta das operações baixadas por desenho do cliente |
| PROGRAMAÇÃO 076 | PC1096 | ETIQUETAS DE CACAMBAS GM | — | **NÃO EXISTE** | etiquetas de caçambas GM |
| ALMOXARIFADO 099<br>COMPRAS 099 | PC1039 | RELATORIO DE ENTRADA MPRIMA | — | **NÃO EXISTE** | relatório de entradas de MP |
| ALMOXARIFADO 127 | PC1085 | CONSULTA DE MPRIMA POR LOTE | — | **NÃO EXISTE** | consulta de MP por lote |
| ALMOXARIFADO 129 | PC1088 | EMISSAO DE REQ.ESTOQUE MP. | — | **NÃO EXISTE** | emissão da requisição de estoque de MP |
| ALMOXARIFADO 159<br>COMPRAS 159 | PC1121 | EMISSAO DO MAPA COMPRAS | — | **NÃO EXISTE** | mapa de compras |
| COMPRAS 092 | PC1079 | RELATORIO DE COMPRAS | — | **NÃO EXISTE** | relatório de MP para compras |
| COMPRAS 095 | PC1037 | EMISSAO DA COTACAO P/COMPRA | — | **NÃO EXISTE** | emissão da requisição/cotação de compra |
| COMPRAS 095 | PC1037M | EMISSAO DA COTACAO P/COMPRA | — | **NÃO EXISTE** | emissão da requisição/cotação de compra (impressora matricial) |
| ESTOQUE 063 | PC1056 | POSICAO DO ESTOQUE MIN/MAX | — | **NÃO EXISTE** | posição do estoque mín./máx. de produto |
| ESTOQUE 071 | PC1081 | RELATORIO DA POSICAO ESTOQUE | — | **NÃO EXISTE** | relatório da posição de estoque |
| ESTOQUE 125 | PC1083 | RELATORIO DE ENTRADAS ESTQUE | — | **NÃO EXISTE** | relatório de entradas de estoque |
| ESTOQUE 126 | PC1084 | RELATORIO DE SAIDAS ESTOQUE | — | **NÃO EXISTE** | relatório de saídas de estoque |

## C. Feito no novo, mas parado no legado

Rotinas que o sistema novo já tem, mas que o cliente **não usava mais** no legado. Na homologação, confirmar se vão passar a ser usadas (treinamento) ou se ficam fora do roteiro.

| Opção | Programa | Função | Classe | Última atividade | Novo | Cobertura |
|---|---|---|---|---|---|---|
| PRODUÇÃO 100<br>ALMOXARIFADO 100<br>COMPRAS 100 | PC1109 | BAIXA DE MATERIA PRIMA | USO ANTIGO | — | /ordens-producao/:id (Baixar MP), POST /ordens-producao/:id/baixas-mp | COMPLETO |
| PRODUÇÃO 102<br>QUALIDADE 102 | PC1065 | CADASTRO DE GRUPO EQUIPTO | USO ANTIGO | — | /equipamentos/grupos | COMPLETO |
| PRODUÇÃO 103<br>QUALIDADE 103 | PC1064 | CADASTRO DE EQUIPAMENTOS | USO ANTIGO | — | /equipamentos, /equipamentos/novo, /equipamentos/:id | COMPLETO |
| PRODUÇÃO 104<br>QUALIDADE 104 | PC1069 | CADASTRO DE SECOES | USO ANTIGO | — | /secoes, /secoes/novo, /secoes/:id | COMPLETO |
| PRODUÇÃO 112 | PC1132 | BAIXA DE OPERACOES OP. | USO ANTIGO | data 09/05/2005; alterado 31/05/2017–29/11/2022 | /ordens-producao/:id (Baixar operação), POST /ordens-producao/:id/baixas/operacao | COMPLETO |
| PRODUÇÃO 113<br>ALMOXARIFADO 113 | PC1073 | CADASTRO DE LOTE MPRIMA/COMP. | USO ANTIGO | data 23/07/2018; alterado 31/05/2017–29/11/2022 | /lotes-mp, /lotes-mp/novo, /lotes-mp/:id | COMPLETO |
| PRODUÇÃO 117<br>ALMOXARIFADO 117 | PC1076 | BAIXA DE LOTE MPRIMA/COMP. | USO ANTIGO | data 13/01/2014 | /lotes-mp/:id (baixa/retorno), /lotes-mp/movimentos (relatório) | COMPLETO |
| PROGRAMAÇÃO 056 | PC1066 | ENTRADA E BAIXA PROGRAMACAO | USO ANTIGO | data 18/12/2000 | /programacao, /programacao/novo, /programacao/:id (Registrar entrega, Alterar, Excluir) | COMPLETO |
| PROGRAMAÇÃO 066 | PC1089 | CONSULTA DO PLANEJ.PRODUCAO | SEM DADOS | — | /programacao | PARCIAL |
| PROGRAMAÇÃO 067 | PC1095 | CONSULTA DA PROG. DIA/MENSAL | SEM DADOS | — | /programacao (lista, resumo, atrasos) | COMPLETO |
| PROGRAMAÇÃO 068 | PC1097 | MANUTENC. DO SALDO PLANEJ. | SEM DADOS | — | GET /programacao/resumo | SUBSTITUÍDO |
| PRODUÇÃO 021<br>PROGRAMAÇÃO 021<br>ESTOQUE 021<br>VENDAS 021 | PC1018 | CADASTRO DE PRODUTOS | USO ANTIGO | data 01/04/1998 | /produtos, /produtos/:id | COMPLETO |

## Programa por programa

`*` = opção que só existe no PC1000.EXE de 2022 (não está no fonte de 2006).

| Opção | Programa | Função | Tipo | Grava | Classe | Evidência | Novo | Cobertura | Obs. / o que falta |
|---|---|---|---|---|---|---|---|---|---|
| PRODUÇÃO 088<br>COMPRAS 088<br>QUALIDADE 088<br>MATERIAIS 088 | PC1033 | CADASTRO DE CLASSE MPRIMA | tela + impressão | PCPA33I | USO ANTIGO | PCPA33I: sem alteração desde 2017 | /legado (PCPA33I) | SÓ HISTÓRICO | cadastro de classes de MP |
| PRODUÇÃO 091<br>ALMOXARIFADO 091<br>COMPRAS 091<br>QUALIDADE 091 | PC1022 | CADASTRO DE MATERIA PRIMA | tela + impressão | PCPA22B, PCPA22I, PCPA22II | EM USO | PCPA22B: 15 reg. novos/alterados após 06/11/2025 · PCPA22I: últ. data 17/03/2026, 43 na janela; 59 reg. novos/alterados após 06/11/2025 · PCPA22II: 15 reg. novos/alterados após 06/11/2025 | /materia-prima, /materia-prima/:id | COMPLETO | excluir recusa MP com baixas, movimentos ou requisições |
| PRODUÇÃO 095<br>COMPRAS 094 | PC1034 | REQUISICAO DE COMPRAS MPRIMA | tela + impressão | PCPA34A, PCPA34I, PCPA34II, PCPA34M | USO ANTIGO | PCPA34A: últ. data 09/04/2010, 0 na janela; sem alteração desde 2017 · PCPA34I: últ. data 09/04/2010, 0 na janela; sem alteração desde 2017 · PCPA34II: sem alteração desde 2017 · PCPA34M: sem alteração desde 2017 | /compras/requisicoes | SÓ CONSULTA | incluir/alterar requisição de compra |
| PRODUÇÃO 100<br>ALMOXARIFADO 100<br>COMPRAS 100 | PC1109 | BAIXA DE MATERIA PRIMA | tela + impressão | PCPA109I, PCPA22I | USO ANTIGO | PCPA109I: sem alteração desde 2017 · compartilhado e alterado na janela: PCPA22I | /ordens-producao/:id (Baixar MP), POST /ordens-producao/:id/baixas-mp | COMPLETO | — |
| PRODUÇÃO 102<br>QUALIDADE 102 | PC1065 | CADASTRO DE GRUPO EQUIPTO | tela + impressão | PCPA65I | USO ANTIGO | PCPA65I: sem alteração desde 2017 | /equipamentos/grupos | COMPLETO | exclusão recusa grupo usado em equipamento, seção, ferramenta ou processo |
| PRODUÇÃO 103<br>QUALIDADE 103 | PC1064 | CADASTRO DE EQUIPAMENTOS | tela + impressão | PCPA64I | USO ANTIGO | PCPA64I: sem alteração desde 2017 | /equipamentos, /equipamentos/novo, /equipamentos/:id | COMPLETO | custo/min e /s calculados como no legado; exclusão recusa máquina com OP ou baixa; relatório impresso não |
| PRODUÇÃO 104<br>QUALIDADE 104 | PC1069 | CADASTRO DE SECOES | tela + impressão | PCPA69I | USO ANTIGO | PCPA69I: sem alteração desde 2017 | /secoes, /secoes/novo, /secoes/:id | COMPLETO | grupos das máquinas precisam existir; código não muda; exclusão recusa seção com processo; relatório impresso não |
| PRODUÇÃO 105<br>QUALIDADE 105 | PC1070 | CADASTRO DE PROCESSO PROD. | tela + impressão | PCPA102I, PCPA103I, PCPA106I, PCPA22I, PCPA70C, PCPA70I, PCPA70XI | EM USO | PCPA102I: 79 reg. novos/alterados após 06/11/2025 · PCPA106I: últ. data 17/03/2026, 50 na janela; 59 reg. novos/alterados após 06/11/2025 · PCPA70C: sem alteração desde 2017 · PCPA70I: 14 reg. novos/alterados após 06/11/2025 · PCPA70XI: 113 reg. novos/alterados após 06/11/2025 · compartilhado e alterado na janela: PCPA103I, PCPA22I | /processos, /processos/novo, /processos/:id/editar | COMPLETO | mesmas validações do legado (desenho, MP, ferramenta × equipamento, seção); relatório impresso do processo não |
| PRODUÇÃO 106<br>QUALIDADE 106 | PC1128 | CADASTRO DE FERRAMENTAS | tela + impressão | PCPA129I, STATUS | EM USO | PCPA129I: 17 reg. novos/alterados após 06/11/2025 · STATUS: últ. data 30/10/1998, 0 na janela; sem alteração desde 2017 | /ferramentas, /ferramentas/novo, /ferramentas/:id, /ferramentas/status | COMPLETO | cadastro (PC1129), consulta por fábrica/ficha (PC1130) e status (PC1131: lançar/alterar na ficha, relatório por período); exclusão recusa ferramenta usada em processo ou OP |
| PRODUÇÃO 107 | PC1028 | CADASTRO DE ORDEM PRODUCAO | tela | PCPA106I, PCPA22I, PCPA28E, PCPA28I, PCPA28II, PCPA70XI, PCPA71I | EM USO | PCPA28E: 2.755 reg. novos/alterados após 06/11/2025 · PCPA28I: últ. data 06/07/2026, 481 na janela; 452 reg. novos/alterados após 06/11/2025 · PCPA28II: 451 reg. novos/alterados após 06/11/2025 · PCPA71I: últ. data 17/03/2026, 75 na janela; 75 reg. novos/alterados após 06/11/2025 · compartilhado e alterado na janela: PCPA106I, PCPA22I, PCPA70XI | /ordens-producao, /ordens-producao/novo, /ordens-producao/:id (Alterar, Excluir, Encerrar OP) | COMPLETO | alerta de estoque de MP informativo no formulário e no detalhe da OP aberta (docs/12 §6) |
| PRODUÇÃO 108 | PC1041 | LIBERACAO DE ORDEM PRODUCAO | tela + impressão | PCPA41I, PCPA41II | EM USO | PCPA41I: últ. data 28/08/2025, 63 na janela; 722 reg. novos/alterados após 06/11/2025 · PCPA41II: 722 reg. novos/alterados após 06/11/2025 | /ordens-producao/:id/emissao (OP + requisição de material) | COMPLETO | a requisição de MP da OP é gravada em RequisicaoMaterial (numerada) e impressa com a OP desde 11/08/2026; as requisições antigas do legado (PCPA41I) ficam em /compras/pedidos |
| PRODUÇÃO 110 | PC1078 | RELATORIO DE OP EM ABERTO | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /relatorios/op-abertas | COMPLETO | — |
| PRODUÇÃO 111 | PC1071 | RELATORIO DE OP BAIXADAS | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /relatorios/op-baixadas | COMPLETO | — |
| PRODUÇÃO 112 | PC1132 | BAIXA DE OPERACOES OP. | tela + impressão | PCPA132I | USO ANTIGO | PCPA132I: últ. data 09/05/2005, 0 na janela; última alteração 31/05/2017–29/11/2022 | /ordens-producao/:id (Baixar operação), POST /ordens-producao/:id/baixas/operacao | COMPLETO | o relatório PC1101 chamado no fim da baixa não tem equivalente |
| PRODUÇÃO 113<br>ALMOXARIFADO 113 | PC1073 | CADASTRO DE LOTE MPRIMA/COMP. | tela | PCPA73I, PCPA73II | USO ANTIGO | PCPA73I: últ. data 23/07/2018, 0 na janela; última alteração 31/05/2017–29/11/2022 · PCPA73II: últ. data 13/01/2014, 0 na janela; sem alteração desde 2017 | /lotes-mp, /lotes-mp/novo, /lotes-mp/:id | COMPLETO | cadastro de lote de MP/componente (NRMP) — entrada do lote com nota, corrida e fornecedor |
| PRODUÇÃO 114<br>ALMOXARIFADO 114 | PC1077 | EMISSAO DE LOTE MPRIMA/COMP. | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | emissão (impressão) do lote NRMP |
| PRODUÇÃO 117<br>ALMOXARIFADO 117 | PC1076 | BAIXA DE LOTE MPRIMA/COMP. | tela + impressão | PCPA22I, PCPA73II, PCPA76I | USO ANTIGO | PCPA76I: últ. data 13/01/2014, 0 na janela; sem alteração desde 2017 · compartilhado e alterado na janela: PCPA22I | /lotes-mp/:id (baixa/retorno), /lotes-mp/movimentos (relatório) | COMPLETO | movimento de baixa/retorno de MP por lote NRMP (PCPA76I), com saldo do lote |
| PRODUÇÃO 118 | PC1094 | ALMOXARIFADO DE FERRAMENTA | tela + impressão | PCPA94I | USO ANTIGO | PCPA94I: sem alteração desde 2017 | /legado (PCPA94I) | SÓ HISTÓRICO | almoxarifado de ferramentas |
| PRODUÇÃO 119 | PC1102 | CONSULTA DE FERR. X PECAS | consulta | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | consulta ferramentas × peças (dados em PCPA102I no banco) |
| PRODUÇÃO 120 | PC1103 | CONSULTA DE PECAS X MPRIMA | tela | PCPA103I | EM USO | PCPA103I: 27 reg. novos/alterados após 06/11/2025 | /desenhos-cliente/:id (Matérias-primas da peça); /materia-prima/:id (Usada nas peças) | COMPLETO | também alimentado pelo cadastro de processo; usado na emissão da OP |
| PRODUÇÃO 121 | PC1105 | COMPRAS DE MPRIMA PROGR. | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | relatório de compras de MP pela programação |
| PRODUÇÃO 122<br>ESTOQUE 122<br>QUALIDADE 122 | PC1106 | CADASTRO DE DES. CLIENTE | tela + impressão | PCPA106I | EM USO | PCPA106I: últ. data 17/03/2026, 50 na janela; 59 reg. novos/alterados após 06/11/2025 | /desenhos-cliente, /desenhos-cliente/novo, /desenhos-cliente/:id | COMPLETO | exclusão recusa desenho com processo ou OP; relatório impresso não |
| PRODUÇÃO 128<br>ALMOXARIFADO 128 | PC1086 | REQUISICAO DE ESTOQUE MPRIMA | tela + impressão | PCPA86A, PCPA86I, PCPA86II | USO ANTIGO | PCPA86A: sem alteração desde 2017 · PCPA86I: sem alteração desde 2017 · PCPA86II: sem alteração desde 2017 | /legado (PCPA86I) | SÓ HISTÓRICO | requisição de estoque de MP |
| PRODUÇÃO 133<br>ALMOXARIFADO 133<br>COMPRAS 133 | PC1123 | CONSULTA DA POSICAO COMPRAS | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /compras/requisicoes, /compras/entradas-mp | PARCIAL | consulta única da posição de compras por MP |
| PRODUÇÃO 136<br>PROGRAMAÇÃO 136 | PC1135 | CONSULTA PRODUCAO P/SETOR | consulta | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /relatorios/producao-setor | COMPLETO | — |
| PRODUÇÃO 137<br>COMPRAS 137 | PC1134 | CONSULTA DA ULT.COMPRA MP | consulta | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /materia-prima/:id (dados do legado) | PARCIAL | consulta da última compra de MP (preço/fornecedor por entrada) |
| PRODUÇÃO 160 | PC1171 | RELATORIO DA POSICAO OP | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | sintéticos da produção / posição da OP (impresso) |
| PRODUÇÃO 161 | PC1146 | CONSULTA OP P/DES.CLIENTE | consulta | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /ordens-producao (busca por desenho) | PARCIAL | consulta das operações baixadas por desenho do cliente |
| PROGRAMAÇÃO 015 | PC1050 | ACERTO DE ATRASO PROGRAMA | tela + impressão | PCPA50I, PCPA66I | USO ANTIGO | PCPA50I: últ. data 01/06/2000, 0 na janela; sem alteração desde 2017 | — | NÃO EXISTE | acerto de atraso / inicialização mensal (PCPA50I) |
| PROGRAMAÇÃO 056 | PC1066 | ENTRADA E BAIXA PROGRAMACAO | tela | PCPA106I, PCPA18I, PCPA66I, PCPA68I | USO ANTIGO | PCPA66I: últ. data 18/12/2000, 0 na janela; sem alteração desde 2017 · PCPA68I: últ. data 01/06/2000, 0 na janela; sem alteração desde 2017 · compartilhado e alterado na janela: PCPA106I | /programacao, /programacao/novo, /programacao/:id (Registrar entrega, Alterar, Excluir) | COMPLETO | alterar: data, plano, qtde (não abaixo do entregue) e pedido (só sem entrega); produto e flag: excluir e incluir |
| PROGRAMAÇÃO 057 | PC1067 | LISTAGEM DA PROG. DIA/MENSAL | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /relatorios/programacao-sintetico | COMPLETO | — |
| PROGRAMAÇÃO 058 | PC1068 | CONSULTA DE PLANEJ.ENTREGAS | consulta | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /programacao (lista, resumo, atrasos) | COMPLETO | — |
| PROGRAMAÇÃO 062 | PC1025 | VALORIZ. DE PLANEJAMENTO | relatório | — | SEM RASTRO | só lê; arquivos lidos sem movimento na janela | — | NÃO EXISTE | valorização do planejamento (R$) |
| PROGRAMAÇÃO 066 | PC1089 | CONSULTA DO PLANEJ.PRODUCAO | tela | PCPA66I | SEM DADOS | — | /programacao | PARCIAL | consulta planejamento × produção na mesma tela |
| PROGRAMAÇÃO 067 | PC1095 | CONSULTA DA PROG. DIA/MENSAL | tela | PCPA104I | SEM DADOS | — | /programacao (lista, resumo, atrasos) | COMPLETO | — |
| PROGRAMAÇÃO 068 | PC1097 | MANUTENC. DO SALDO PLANEJ. | tela | PCPA66I | SEM DADOS | — | GET /programacao/resumo | SUBSTITUÍDO | saldo calculado a partir das programações e entregas, sem manutenção manual |
| PROGRAMAÇÃO 069 | PC1098 | RELATORIO DA POSICAO PLANEJ. | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /relatorios/programacao-sintetico | COMPLETO | — |
| PROGRAMAÇÃO 076 | PC1096 | ETIQUETAS DE CACAMBAS GM | consulta | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | etiquetas de caçambas GM |
| PROGRAMAÇÃO 081 | PC1104 | CADASTRO DE MENSAGEN PLANEJ. | tela | PCPA104I | USO ANTIGO | PCPA104I: sem alteração desde 2017 | — | NÃO EXISTE | mensagens de clientes no planejamento (PCPA104I vazio) |
| PROGRAMAÇÃO 115 | PC1115 | DEVOLUCAO DE ENTREGA PLANEJ. | tela | PCPA115I, PCPA66I | USO ANTIGO | PCPA115I: sem alteração desde 2017 | — | NÃO EXISTE | devolução de entrega planejada (NF devolvida) |
| PROGRAMAÇÃO 135 | PC1112 | CONSULTA PRODUCAO P/SETOR-P | consulta | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /relatorios/producao-setor | COMPLETO | mesma consulta do PC1135 no menu PROGRAMAÇÃO |
| PROGRAMAÇÃO 138 | PC1133 | GERADOR PROGRAMACAO MENSAL | tela + impressão | PCPA50I, PCPA66I | SEM DADOS | — | — | NÃO EXISTE | gerador da programação mensal |
| PROGRAMAÇÃO 139 | PC1133D | GERADOR PROGRAMACAO DIARIA | tela + impressão | PCPA50I, PCPA66I | SEM DADOS | — | — | NÃO EXISTE | gerador da programação diária |
| PROGRAMAÇÃO 140 | PC1113 | CADASTRO LOCAIS ENTREGA | tela + impressão | PCPA113I | USO ANTIGO | PCPA113I: sem alteração desde 2017 | /legado (PCPA113I) | SÓ HISTÓRICO | cadastro de locais de entrega |
| PROGRAMAÇÃO 141 | PC1166 | TRANSFERE DATA PROGRAMACAO | consulta | — | INEXISTENTE | — | — | INEXISTENTE | opção 141 do menu chama PC1166, que não tem .COB nem .EXE: a opção falhava no legado |
| ALMOXARIFADO 098<br>COMPRAS 098 | PC1038 | MOVIMENTO DE ENTRADA MPRIMA | tela | PCPA22I, PCPA22II, PCPA38I, PCPA53A, PCPA53B, PCPA53I, PCPA53II, PCPA53R | USO ANTIGO | PCPA38I: sem alteração desde 2017 · compartilhado e alterado na janela: PCPA22I, PCPA22II | /compras/entradas-mp | SÓ CONSULTA | lançar entrada/saída de MP (atualiza estoque da MP e o pedido) |
| ALMOXARIFADO 099<br>COMPRAS 099 | PC1039 | RELATORIO DE ENTRADA MPRIMA | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | relatório de entradas de MP |
| ALMOXARIFADO 101<br>COMPRAS 101 | PC1059 | RELATORIO DE ESTOQUE MIN/MAX | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /relatorios/mp-estoque-critico | COMPLETO | — |
| ALMOXARIFADO 127 | PC1085 | CONSULTA DE MPRIMA POR LOTE | consulta | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | consulta de MP por lote |
| ALMOXARIFADO 129 | PC1088 | EMISSAO DE REQ.ESTOQUE MP. | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | emissão da requisição de estoque de MP |
| ALMOXARIFADO 159<br>COMPRAS 159 | PC1121 | EMISSAO DO MAPA COMPRAS | consulta | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | mapa de compras |
| COMPRAS 092 | PC1079 | RELATORIO DE COMPRAS | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | relatório de MP para compras |
| COMPRAS 093 | PC1114 | EMISSAO REQUISICAO COMPRAS | tela + impressão | PCPA114I | SEM DADOS | PCPA114I: vazio | — | NÃO EXISTE | emissão de requisição de compras (PCPA114I) |
| COMPRAS 095 | PC1037 | EMISSAO DA COTACAO P/COMPRA | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | emissão da requisição/cotação de compra |
| COMPRAS 095 | PC1037M | EMISSAO DA COTACAO P/COMPRA | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | emissão da requisição/cotação de compra (impressora matricial) |
| COMPRAS 096 | PC1053 | ENTRADA DE PEDIDO DE COMPRA | tela + impressão | PCPA34I, PCPA53A, PCPA53B, PCPA53I, PCPA53II, PCPA53R | USO ANTIGO | PCPA53A: últ. data 20/01/2016, 0 na janela; sem alteração desde 2017 · PCPA53B: sem alteração desde 2017 · PCPA53I: últ. data 20/01/2016, 0 na janela; sem alteração desde 2017 · PCPA53II: sem alteração desde 2017 · PCPA53R: sem alteração desde 2017 | /compras/entradas-mp | SÓ CONSULTA | incluir/alterar pedido de compra (PCPA53I) |
| COMPRAS 097 | PC1054 | EMISSAO DE PEDIDO DE COMPRA | tela + impressão | PCPA53I | SEM DADOS | — | — | NÃO EXISTE | emissão do pedido de compra |
| COMPRAS 131 | PC1108 | RELATORIO DE COMPRAS PERIODO | relatório | — | SEM RASTRO | só lê; arquivos lidos sem movimento na janela | — | NÃO EXISTE | relatório de compras no período |
| COMPRAS 132 | PC1111 | COTACAO DE COMPRAS VERBAL | tela + impressão | PCA111II, PCPA111I | USO ANTIGO | PCA111II: sem alteração desde 2017 · PCPA111I: sem alteração desde 2017 | — | NÃO EXISTE | cotação de compras verbal |
| COMPRAS 162* | PC1078G | RELATORIO DE POSICAO OP | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | /relatorios/op-abertas | COMPLETO | versão 2022 do relatório de OP em aberto; conferir colunas com o cliente |
| ESTOQUE 022 | PC1007 | CADASTRO DE BENEFICIAMENTO | tela + impressão | PCPA07I | USO ANTIGO | PCPA07I: sem alteração desde 2017 | /legado (PCPA07I) | SÓ HISTÓRICO | cadastro de beneficiamento |
| ESTOQUE 034 | PC1042 | HISTORICO DE PRODUTOS | relatório | — | SEM RASTRO | só lê; arquivos lidos sem movimento na janela | — | NÃO EXISTE | histórico de produtos |
| ESTOQUE 063 | PC1056 | POSICAO DO ESTOQUE MIN/MAX | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | posição do estoque mín./máx. de produto |
| ESTOQUE 071 | PC1081 | RELATORIO DA POSICAO ESTOQUE | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | relatório da posição de estoque |
| ESTOQUE 072 | PC1110 | RELATORIO DE INVENTARIO | relatório | — | SEM RASTRO | só lê; arquivos lidos sem movimento na janela | — | NÃO EXISTE | relatório de inventário |
| ESTOQUE 089 | PC1036 | EMISSAO DO CATALOGO VENDAS | relatório | — | SEM RASTRO | só lê; arquivos lidos sem movimento na janela | — | NÃO EXISTE | tabela/catálogo de vendas |
| ESTOQUE 090 | PC1055 | ZERAMENTO DE QTDE ESTOQUE | tela | PCPA106I | INDÍCIO | compartilhado e alterado na janela: PCPA106I | /desenhos-cliente/zerar-estoque | COMPLETO | zera estoque e datas de última entrada/saída de todos os desenhos; permissão própria, prévia e planilha antes |
| ESTOQUE 123 | PC1061 | ENTRADAS DE ESTOQUE ACABADO | tela | PCPA106I, PCPA61I | USO ANTIGO | PCPA61I: últ. data 14/01/1999, 0 na janela; sem alteração desde 2017 · compartilhado e alterado na janela: PCPA106I | /legado (PCPA61I) | SÓ HISTÓRICO | entrada de estoque acabado |
| ESTOQUE 124 | PC1080 | SAIDAS DE ESTOQUE ACABADO | tela | PCPA106I, PCPA80I | USO ANTIGO | PCPA80I: últ. data 14/01/1999, 0 na janela; sem alteração desde 2017 · compartilhado e alterado na janela: PCPA106I | /legado (PCPA80I) | SÓ HISTÓRICO | saída de estoque acabado |
| ESTOQUE 125 | PC1083 | RELATORIO DE ENTRADAS ESTQUE | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | relatório de entradas de estoque |
| ESTOQUE 126 | PC1084 | RELATORIO DE SAIDAS ESTOQUE | relatório | — | SEM RASTRO (provável) | só lê; lê arquivos em uso → provável em uso | — | NÃO EXISTE | relatório de saídas de estoque |
| ESTOQUE 134 | PC1036T | CONSULTA DO CATALOGO VENDAS | consulta | — | SEM RASTRO | só lê; arquivos lidos sem movimento na janela | /produtos | PARCIAL | consulta da tabela de vendas |
| QUALIDADE 130<br>MATERIAIS 130 | PC1107 | CADASTRO DE MATERIAIS | tela + impressão | PCPA107I | USO ANTIGO | PCPA107I: sem alteração desde 2017 | /legado (PCPA107I) | SÓ HISTÓRICO | cadastro de materiais (qualidade) |
| PROGRAMAÇÃO 004<br>FLUXO 004<br>VENDAS 004 | PC1004 | CADASTRO DE CLIENTES | tela + impressão | PCPA04I | USO ANTIGO | PCPA04I: últ. data 08/05/2015, 0 na janela; última alteração 31/05/2017–29/11/2022 | /clientes, /clientes/:id | SÓ CONSULTA | incluir/alterar cliente |
| COMPRAS 005<br>FLUXO 005<br>FISCAL 005 | PC1005 | CADASTRO DE FORNECEDORES | tela + impressão | PCPA05I | USO ANTIGO | PCPA05I: última alteração 31/05/2017–29/11/2022 | /compras/fornecedores | SÓ CONSULTA | incluir/alterar fornecedor |
| FLUXO 006<br>MAGNÉTICO 006 | PC1006 | MOVIMENTO DE DUPLICATAS | tela | PCPA02I, PCPA03I, PCPA04I, PCPA05I, PCPA06I | USO ANTIGO | PCPA06I: últ. data 07/06/2015, 0 na janela; sem alteração desde 2017 | — | NÃO EXISTE | módulo fora do escopo do PCP (faturamento/fiscal/financeiro); dados em /legado quando o arquivo é do PCP |
| PRODUÇÃO 019<br>ESTOQUE 019<br>VENDAS 019 | PC1019 | CADASTRO DE GRUPOS | tela + impressão | PCPA19I, PCPA19II | USO ANTIGO | PCPA19I: últ. data 01/10/1999, 0 na janela; sem alteração desde 2017 · PCPA19II: sem alteração desde 2017 | /produtos (filtro de grupo), GET /produtos/grupos | SÓ CONSULTA | cadastrar/alterar grupos |
| ESTOQUE 020<br>VENDAS 020 | PC1020 | CADASTRO DE CLASSIFICACOES | tela + impressão | PCPA20I | USO ANTIGO | PCPA20I: sem alteração desde 2017 | GET /produtos/classificacoes | SÓ CONSULTA | cadastrar/alterar classificações |
| PRODUÇÃO 021<br>PROGRAMAÇÃO 021<br>ESTOQUE 021<br>VENDAS 021 | PC1018 | CADASTRO DE PRODUTOS | tela + impressão | PCPA18I, PCPA18M | USO ANTIGO | PCPA18I: últ. data 01/04/1998, 0 na janela; sem alteração desde 2017 · PCPA18M: sem alteração desde 2017 | /produtos, /produtos/:id | COMPLETO | excluir recusa produto em uso (OP, processo, programação) |
| ESTOQUE 035<br>VENDAS 035 | PC1040 | EVOLUCAO DE PRECOS | tela + impressão | PCPA18I, PCPA40I | USO ANTIGO | PCPA40I: sem alteração desde 2017 | — | NÃO EXISTE | evolução de preços |
| FISCAL 041 | PC1051 | MOVIMENTO DE SAIDAS FISCAIS | tela | PCPA04I, PCPA06I | SEM DADOS | — | — | NÃO EXISTE | módulo fora do escopo do PCP (faturamento/fiscal/financeiro); dados em /legado quando o arquivo é do PCP |
| MAGNÉTICO 150 | PC1143 | RETORNO DA COBRANCA | tela + impressão | PCPA04I, PCPA06I | SEM DADOS | — | — | NÃO EXISTE | módulo fora do escopo do PCP (faturamento/fiscal/financeiro); dados em /legado quando o arquivo é do PCP |
| MAGNÉTICO 157 | PC1151 | RETORNO DA COBRANCA | tela + impressão | PCPA04I, PCPA06I | SEM DADOS | — | — | NÃO EXISTE | módulo fora do escopo do PCP (faturamento/fiscal/financeiro); dados em /legado quando o arquivo é do PCP |

## Apêndice A — atividade por arquivo

Registros ativos com data por ano (campo de data com mais registros na janela) e registros novos/alterados entre cada par de cópias.

| Arquivo | Registros | Campo de data | Última data | Na janela | 2022 | 2023 | 2024 | 2025 | 2026 | 05/2017→11/2022 | 11/2022→01/2023 | 01/2023→11/2025 | 11/2025→final |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ABERTO.DAT | 1.320 | — | — | — |  |  |  |  |  | — | — | — | — |
| CONT_OP5.DAT | 1.947 | — | — | — |  |  |  |  |  | — | — | — | — |
| DEL70XI.DAT | 3 | — | — | — |  |  |  |  |  | — | — | — | — |
| IND-COMP.DAT | 8 | — | — | — |  |  |  |  |  | — | — | — | — |
| PCA111II.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA02I.DAT | 4 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA03I.DAT | 39 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA04I.DAT | 813 | cliAnoUltCompra | 08/05/2015 | 0 |  |  |  |  |  | 2 | 0 | 0 | 0 |
| PCPA05I.DAT | 246 | — | — | — |  |  |  |  |  | 18 | 0 | 0 | 0 |
| PCPA06I.DAT | 60.647 | anoVenc | 07/06/2015 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA07I.DAT | 1 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA102I.DAT | 12.471 | — | — | — |  |  |  |  |  | 784 | 12 | 110 (−7) | 79 |
| PCPA103I.DAT | 2.896 | — | — | — |  |  |  |  |  | 296 | 6 | 37 | 27 |
| PCPA104I.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA106I.DAT | 2.764 | dDtUltEntAno | 17/03/2026 | 50 |  |  |  |  | 50 | 133 (−7) | 4 | 18 | 59 (−45) |
| PCPA107I.DAT | 66 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA109I.DAT | 1 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA111I.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA113I.DAT | 15 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA114I.DAT | 0 | — | — | — |  |  |  |  |  | — | — | — | — |
| PCPA115I.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA129I.DAT | 2.052 | — | — | — |  |  |  |  |  | 119 (−3) | 2 | 13 | 17 |
| PCPA132I.DAT | 20.825 | baixaOpAnoFim | 09/05/2005 | 0 |  |  |  |  |  | 1 | 0 | 0 (−192.171) | 0 |
| PCPA18I.DAT | 1.834 | ciDataUltSai.ciAnoUltEnt | 01/04/1998 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA18M.DAT | 1 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA19I.DAT | 248 | anoReajuste | 01/10/1999 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA19II.DAT | 62 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA20I.DAT | 1 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA22B.DAT | 2.128 | — | — | — |  |  |  |  |  | 414 (−30) | 2 | 119 (−2) | 15 |
| PCPA22I.DAT | 3.298 | mpAnoSai | 17/03/2026 | 43 |  |  |  |  | 43 | 420 (−45) | 3 (−1) | 122 (−6) | 59 (−44) |
| PCPA22II.DAT | 3.297 | — | — | — |  |  |  |  |  | 409 (−34) | 2 | 120 (−4) | 15 |
| PCPA28E.DAT | 125.244 | — | — | — |  |  |  |  |  | 23.433 | 29 | 6.221 | 2.755 |
| PCPA28I.DAT | 72.000 | opAno | 06/07/2026 | 481 | 302 | 301 | 323 | 340 | 252 | 3.326 | 4 | 945 | 452 (−1) |
| PCPA28II.DAT | 71.977 | — | — | — |  |  |  |  |  | 3.327 | 4 | 946 | 451 |
| PCPA33I.DAT | 79 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA34A.DAT | 8 | anoAberto | 09/04/2010 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA34I.DAT | 9 | anoPedido | 09/04/2010 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA34II.DAT | 29 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA34M.DAT | 8 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA38I.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA40I.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA41I.DAT | 24.046 | anoPedido | 28/08/2025 | 63 | 492 | 382 | 230 | 253 |  | 5.999 (−61.614) | 11 (−6) | 1.268 (−31) | 722 |
| PCPA41II.DAT | 83.321 | — | — | — |  |  |  |  |  | 5.921 (−58) | 5 | 1.237 (−1) | 722 |
| PCPA50I.DAT | 2 | atrasoPrgAno | 01/06/2000 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA53A.DAT | 123 | anoAberto | 20/01/2016 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA53B.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA53I.DAT | 123 | anoPedido | 20/01/2016 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA53II.DAT | 831 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA53R.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA61I.DAT | 140 | estAnoMovimento | 14/01/1999 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA64I.DAT | 191 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA65I.DAT | 66 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA66I.DAT | 1.383 | programaAno | 18/12/2000 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA68I.DAT | 8 | anoPaiFam | 01/06/2000 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA69I.DAT | 22 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA70C.DAT | 1 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA70I.DAT | 1.853 | — | — | — |  |  |  |  |  | 193 (−58) | 4 | 33 (−16) | 14 |
| PCPA70XI.DAT | 12.527 | — | — | — |  |  |  |  |  | 2.290 (−1.479) | 18 (−6) | 947 (−850) | 113 (−32) |
| PCPA71I.DAT | 26.350 | baixaOpAno | 17/03/2026 | 75 |  |  |  |  | 75 | 1 | 0 | 0 | 75 |
| PCPA73I.DAT | 4.277 | nrmpAno | 23/07/2018 | 0 |  |  |  |  |  | 1.223 (−8) | 0 | 0 | 0 |
| PCPA73II.DAT | 1 | consultaNrmpAno | 13/01/2014 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA76I.DAT | 1.563 | mvAno | 13/01/2014 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA80I.DAT | 7 | estAnoMovimento | 14/01/1999 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA86A.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA86I.DAT | 1 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA86II.DAT | 0 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| PCPA94I.DAT | 3.325 | — | — | — |  |  |  |  |  | 0 | 0 | 0 | 0 |
| STATUS.DAT | 6 | sfAno | 30/10/1998 | 0 |  |  |  |  |  | 0 | 0 | 0 | 0 |

## Apêndice B — observações do método

- O fonte `PC1000.COB` é de 2006; o `PC1000.EXE` em uso é de 21/12/2022 e traz a opção **162 = RELATORIO DE POSICAO OP** (`PC1078G`, fonte de 21/12/2022). A posição do `PC1078G` na lista de `CALL` do EXE (depois do PC1121, antes do PC1065) indica o menu COMPRAS.
- `OPEN OUTPUT`/`I-O` sozinho não conta como gravação: o legado abre `OUTPUT` para criar o arquivo quando ele não existe.
- PCPA66I (programação) e PCPA68I (saldo) guardam data de **entrega/competência**, não de digitação. PCPA66I é gravado por PC1066, PC1097, PC1115, PC1133/PC1133D, PC1050 e por programas do faturamento (PC1023, PC1087, PC1049).
- Arquivos de trabalho (TMP, AUX, SORT, IND-, CTRL, ABERTO, CONT_OP5…) não entram como evidência.
- Exclusões entre cópias aparecem no Apêndice A como (−n) mas **não contam como uso**: ex.: o PCPA132I (baixa de operações) perdeu 192 mil registros entre 01/2023 e 11/2025 — expurgo, sem nenhuma baixa nova.
- "Alterado" entre cópias = registro ativo cujo conteúdo não existe igual na cópia anterior (inclusão ou alteração). Reorganização do arquivo sem mudar o conteúdo não conta.
- Menus FLUXO, FATURAMENTO, FISCAL, VENDAS e MAGNÉTICO só entram quando o programa grava um arquivo que algum programa do PCP também grava.
