# 25 — Homologação técnica (Etapa 4 do doc 24)

Gerado por `pcp-homol-migracao/src/homologar-tecnica.ts` (`npm run homologar`) em 23/12/2026. Somente leitura.

Critérios do doc 07: **contagem** igual e **amostra** de 10 registros campo a campo. O legado é lido pelo FD do
fonte COBOL (leitor do histórico `/legado`), independente dos layouts usados pelos scripts `migrar:*`. A
comparação cobre só o que veio do legado: OPs até a 79860 que existem no PCPA28I; o que foi gravado no
sistema novo depois do corte (06/07/2026) fica de fora.

## Resumo

| Item | Resultado | |
|---|---|---|
| F3.7 PCPA71I | contagem 26350 × 26350; amostra 10/10 | ✅ |
| F3.7 PCPA132I | contagem 20825 × 20825; amostra 10/10 | ✅ |
| F3b.7 PCPA76I | contagem 1562 × 1562; amostra 10/10 | ✅ |
| F3b.7 PCPA109I | contagem 0 × 0 | ✅ |
| F5.4 PC1078 OP em aberto | OPs: 45642 × 45642 | ✅ |
| F5.4 PC1078 OP em aberto | peças programadas: 1432073177 × 1432073177 | ✅ |
| F5.4 PC1071 OP baixadas | OPs: 26358 × 26358 | ✅ |
| F5.4 PC1071 OP baixadas | peças produzidas (PCPA71I): 586108761 × 586108761 | ✅ |
| F5.4 PC1135 produção por setor | qtde de saída (PCPA132I): 744323911 × 744323911 | ✅ |
| F5.4 PC1059 MP crítica | abaixo do mínimo: 9 × 9 | ✅ |
| F5.4 PC1059 MP crítica | acima do máximo: 6 × 6 | ✅ |
| F5.4 PC1067 programação sintética | registros: 1383 × 1383 | ✅ |
| F5.4 PC1067 programação sintética | programado: 4833360 × 4833360 | ✅ |
| F5.4 PC1067 programação sintética | entregue: 0 × 0 | ✅ |
| F5.4 PC1067 programação sintética | a produzir: 4833360 × 4833360 | ✅ |
| 4.4 testes das rotinas | 84/84 | ✅ |

## 1. Fase 3a — Baixas de OP (F3.7)

### 1.1 Baixa consolidada da OP — PCPA71I (PC1028 `ENTRA-BAIXA-OP`)

| | Legado | Banco |
|---|---|---|
| Registros ativos no .DAT | 26352 | |
| Com OP existente | 26350 | 26350 ✅ |

**Amostra (PCPA71I):** 10/10 registros iguais em todos os campos (data, hora, peças, MP, rolos).

Registros conferidos: OP 9722, OP 12529, OP 15730, OP 24601, OP 27413, OP 29488, OP 24139, OP 44368, OP 51587, OP 48675.

### 1.2 Baixa por operação — PCPA132I (PC1132)

| | Legado | Banco |
|---|---|---|
| Registros ativos no .DAT | 71429 | |
| Com OP existente | 20825 | 20825 ✅ |
| Sem OP no PCPA28I (órfãos, ficam no histórico — doc 21) | 50604 | |

**Amostra (PCPA132I):** 10/10 registros iguais em todos os campos (datas, horas, equipamento, quantidades, pesos, atualizou estoque).

Registros conferidos: OP 7288/2, OP 8619/1, OP 8946/6, OP 9276/2, OP 9613/4, OP 9951/6, OP 10282/2, OP 10603/1, OP 10947/2, OP 11331/3.

## 2. Fase 3b — Baixa de MP (F3b.7)

### 2.1 Movimento de MP por lote — PCPA76I (PC1076)

| | Legado | Banco |
|---|---|---|
| Registros ativos no .DAT | 1563 | |
| Movimentos (sem os registros em branco) | 1562 | 1562 ✅ |

1 registro(s) do .DAT com a chave toda zerada (sem lote, data nem MP) não são movimento e não foram migrados.

**Amostra (PCPA76I):** 10/10 registros iguais em todos os campos (nota, MP, rolos, quantidade, flag).

Registros conferidos: B-98/1B, C-13/4B, C-121/1B, I-442/1B, J-50/1B, J-124/16B, J-189/2B, J-323/1B, J-518/1B, J4-109/1B.

### 2.2 Baixa de MP da OP — PCPA109I (PC1109)

Legado: 1 registro(s) ativo(s), 0 com baixa de fato; banco (OPs do legado): 0. ✅

Registro(s) só com a chave, sem MP nem quantidade (não são baixa): OP 66520.

## 3. Fase 5 — Relatórios (F5.4)

Cada total é calculado duas vezes: direto dos .DAT (regra do programa COBOL) e no banco (regra da API, em
`relatorios.service.ts`), sobre o mesmo universo de registros do legado.

| Relatório | Total | Legado | Banco | |
|---|---|---|---|---|
| PC1078 OP em aberto | OPs | 45.642 | 45.642 | ✅ |
| PC1078 OP em aberto | peças programadas | 1.432.073.177 | 1.432.073.177 | ✅ |
| PC1071 OP baixadas | OPs | 26.358 | 26.358 | ✅ |
| PC1071 OP baixadas | peças produzidas (PCPA71I) | 586.108.761 | 586.108.761 | ✅ |
| PC1135 produção por setor | qtde de saída (PCPA132I) | 744.323.911 | 744.323.911 | ✅ |
| PC1059 MP crítica | abaixo do mínimo | 9 | 9 | ✅ |
| PC1059 MP crítica | acima do máximo | 6 | 6 | ✅ |
| PC1067 programação sintética | registros | 1.383 | 1.383 | ✅ |
| PC1067 programação sintética | programado | 4.833.360 | 4.833.360 | ✅ |
| PC1067 programação sintética | entregue | 0 | 0 | ✅ |
| PC1067 programação sintética | a produzir | 4.833.360 | 4.833.360 | ✅ |

## 4. Rotinas das Etapas 2 e 3 (item 4.4)

Testes de integração da API (`pcp-homol-api`, `npx jest`, banco de teste): cada rotina é exercida de ponta a
ponta pela API (inclusão, alteração, exclusão, regras de bloqueio, permissões).

**84/84 testes passando.**

| Grupo | Testes |
|---|---|
| autenticação | 4/4 ✅ |
| ordem de produção | 9/9 ✅ |
| alterar e excluir OP (PC1028) | 7/7 ✅ |
| excluir produto e matéria-prima em uso | 3/3 ✅ |
| consultas do sistema antigo (compras e histórico) | 3/3 ✅ |
| consultas de apoio (requisições, entradas de MP, desenhos) | 3/3 ✅ |
| cadastro de processo (PC1070) | 12/12 ✅ |
| desenho do cliente (PC1106) e amostra aprovada na OP | 4/4 ✅ |
| ferramentas (PC1129 / PC1130) | 7/7 ✅ |
| peças × MP (PC1103) | 1/1 ✅ |
| equipamentos, grupos e seções (PC1064 / PC1065 / PC1069) | 3/3 ✅ |
| alerta de estoque de MP (PC1028 MOSTRA-PROCESSO) | 1/1 ✅ |
| programação: alterar e excluir (PC1066 MENU-ALTERA) | 1/1 ✅ |
| zeramento de estoque dos desenhos (PC1055) | 1/1 ✅ |
| status de ferramentas (PC1131) | 1/1 ✅ |
| lotes de MP — NRMP (PC1073 / PC1076) | 1/1 ✅ |
| relatórios da Etapa 3 (PC1079 / PC1056 / PC1081 / PC1146 / PC1171 / PC1105 / PC1102 / PC1085 / PC1077) | 7/7 ✅ |
| relatórios do histórico de compras e estoque (PC1039 / PC1121 / PC1134 / PC1123 / PC1037 / PC1088 / PC1083 / PC1084) | 4/4 ✅ |
| requisição de material na emissão da OP (PC1041) | 1/1 ✅ |
| parseCodigoMateriaPrima | 5/5 ✅ |
| validateEnv | 6/6 ✅ |
