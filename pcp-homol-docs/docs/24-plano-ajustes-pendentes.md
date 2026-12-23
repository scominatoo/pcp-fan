# 24 — Plano dos ajustes pendentes (checklist)

Consolidação, em 22/12/2026, de **tudo que está pendente nos docs 01–23**, em ordem de execução.
Marque `[x]` ao concluir. Cada item diz **onde** mexer e **quando está pronto**.

Fontes: 02 (decisões pendentes), 05 (ainda pendente), 07/08 (fases e blocos ⬜/🔄), 12 §6 (paridade OP),
19 §4 (G3, B8), 20 (checklist de produção), 22 (achados), 23 (rotinas em uso × novo).

Ordem: **Etapa 0** destrava as outras. A **Etapa 1** é só texto e pode ser feita já. As Etapas 2–3 são
desenvolvimento. As Etapas 4–6 são homologação e produção.

---

## Etapa 0 — Decisões com o cliente (reunião única)

Levar o doc 23 impresso. Registrar cada resposta em `02-decisoes-arquitetura.md` (seção "Decisões pendentes").

- [x] **0.1 Consultas e relatórios (doc 23 §B, 19 itens).** Para cada um: "usa?" sim/não.
      **Resposta: usa todos os 19** → todos entram na Etapa 3. (respondido 23/12/2026 — doc 02, Decisão 11)
      Pronto quando: lista dos que entram na Etapa 3 registrada no doc 02.
- [x] **0.2 Rotinas que estavam paradas no legado (doc 23 §C).** Programação de entregas (sem lançamento
      desde 2000), baixa por operação (desde 2005), baixa de MP na OP: o cliente vai passar a usar?
      Pronto quando: cada uma marcada como "entra no treinamento" ou "fica fora do roteiro".
      **Resposta: vão usar as três** (programação com PC1089/PC1095/PC1097, baixa por operação, baixa de MP). (respondido 23/12/2026 — doc 02, Decisão 11)
      Movimento de MP por lote NRMP (PC1073/PC1076): **vai usar** (respondido depois, 23/12/2026) → item 2.12.
- [x] **0.3 B8 — conferência visual no COBOL.** O cliente não usa mais o legado (doc 22). Decidir: aceitar a
      conferência técnica (`verificar:b8` + docs 21/22) como suficiente, **ou** fazer a conferência de 10
      amostras com o cliente olhando uma tela/relatório do COBOL na cópia final.
      **Resposta: aceita a conferência técnica.** (respondido 23/12/2026 — doc 02, Decisão 11)
- [x] **0.4 G3 — pedido de venda (`PCPA23I`).** Os 5 pedidos (1998–2000) já estão no histórico (`/legado`,
      doc 21). Propor fechar como "consultável no histórico, sem tela própria".
      **Resposta: não vai usar** → fica só no histórico, sem tela. (respondido 23/12/2026 — doc 02, Decisão 11)
- [x] **0.5 Usuários e perfis** (doc 02 #1, doc 20 "lista de usuários"). Quem acessa o quê.
      Pronto quando: planilha usuário × permissões para cadastrar em `/usuarios`.
      **Resposta: já feito.** (respondido 23/12/2026 — doc 02, Decisão 11)
- [x] **0.6 Impressão de OP** (doc 02 #2). Validar com o cliente o layout atual da web (OP + requisição de material,
      já impressa junto desde 11/08/2026).
      **Resposta: aprovado.** (respondido 23/12/2026 — doc 02, Decisão 11)
- [x] **0.7 Zeramento de estoque (PC1055)** (doc 23 §A, só indício). Ainda era usado?
      **Resposta: sim** → entra o 2.8. (respondido 23/12/2026 — doc 02, Decisão 11)
- [x] **0.8 Convivência e corte** (doc 02 #3–#4, doc 20). Na prática o legado parou em 06/07/2026 (última OP).
      Confirmar essa data como corte oficial e se a cópia `FANANDRI` fica guardada só para leitura.
      **Resposta: corte em 06/07/2026 (já feito); `FANANDRI` fica só para leitura.** (respondido 23/12/2026 — doc 02, Decisão 11)

---

## Etapa 1 — Atualizar os docs desatualizados (só texto)

- [x] **1.1 Repositório único.** O código está num só repositório (`github.com/scominatoo/pcp-fan`), mas os docs
      ainda dizem "não monorepo / repos separados".
      Onde: `02` (Decisão 9), `04-estrutura-projeto.md`, `11-repositorios-separados.md`, `08` (Bloco C), `README` (índice item 11 e "Entregas").
      Pronto quando: decisão registrada como revista (com data) e a estrutura descrita é a do `README.md` da raiz.
- [x] **1.2 Caminhos.** Trocar `/Users/scominato/pcp-homol/...` pelo caminho do clone (`pcp-fan/...`) ou por caminhos relativos.
      Onde: `04`, `08` (A1, comandos), `09` (linha "Documentação"), `11`.
- [x] **1.3 Corte e convivência** (depois de 0.8). Onde: `02` decisões #3–#4, `07` linha "Corte (futuro)", `20` checklist "Definir data da virada". Feito 23/12/2026.
- [x] **1.4 G3** (depois de 0.4). Onde: `08` (G3 e quadro "Onde estamos"), `19` §4.3, `20` checklist, `README` ("Próximas ações" e "Entregas"). Feito 23/12/2026.
- [x] **1.5 B8** (depois de 0.3). Onde: `07` "Pendência", `08` B8, `05` "Ainda pendente", `19` §4.4, `20` checklist, `README`. Feito 23/12/2026.
- [x] **1.6 Status antigos.** `02` "Migração cadastros 🔄 Parcial" → ✅. `05` "API/telas para Cliente, Ferramenta, Pedido, NRMP ⬜" →
      Cliente e Pedido têm tela de consulta; Ferramenta e NRMP só histórico (ver doc 23). `12` §6 "Baixa de OP (flags)" → feito.
      `13` linha "Status implementação" alinhada com o 08.
- [x] **1.7 `08` — "Onde estamos agora".** Data 12/08/2026 → atualizar com as rodadas de 22/12/2026 (docs 21, 22, 23) e
      acrescentar o bloco de ajustes deste doc.
- [x] **1.8 `README` — índice.** Faltam os docs 19, 20, 21, 22 e 24. Atualizar o quadro "Onde estamos na homologação".
- [x] **1.9 `05-modelo-dados.md`.** Incluir os 77 arquivos do histórico (`LegadoRegistro`), as 49 tabelas novas e as +81 colunas
      (docs 22 #13–#14), com link para o doc 21.

Pronto quando: `grep -n "pcp-homol/\|não monorepo\|Parcial" pcp-homol-docs/docs/*.md` só retorna texto histórico (com data).

> **22/12/2026:** 1.1, 1.2 e 1.6–1.9 feitos (docs 02, 04, 05, 08, 09, 11, 12, 13 e README). 1.3, 1.4 e 1.5 esperam as
> decisões 0.8, 0.4 e 0.3. Na revisão apareceu que a requisição de MP na emissão (antigo item 2.1) **já existe**
> desde 11/08/2026 — docs 12 e 23 corrigidos.

---

## Etapa 2 — Desenvolvimento: lacunas do doc 23 §A (usado no fim do legado)

Para cada item: implementar → atualizar `pcp-homol-migracao/src/rotinas/cobertura-novo.ts` → `npm run rotinas`
(o item sai do §A do doc 23) → anotar no `08`.

- [x] ~~**2.1 Requisição de MP na emissão da OP (PC1041).**~~ Já feito em 11/08/2026: requisição numerada gravada em
      `RequisicaoMaterial` e impressa com a OP (paridade `IMPRIME-REQUISICAO`). Conferir na homologação (4.4).
- [x] **2.2 Cadastro de OP (PC1028), o que falta** (a OP é a rotina mais usada no fim: 592 OPs no último ano).
      - [x] alterar/excluir OP na tela — feito 22/12/2026 (botões Alterar/Excluir no detalhe da OP; regras em docs/12 §6)
      - [x] conferência de amostra aprovada (`D-AMOSTRA`) — feito 22/12/2026: OP só abre (e só troca de desenho) se o desenho
        estiver em Desenhos do cliente com amostra preenchida; qualquer texto vale, como no legado
      - [x] alerta de estoque de MP, informativo (`MOSTRA-PROCESSO`, baixa) — feito 22/12/2026: quadro "Estoque de
        matéria-prima" no formulário da OP (recalcula ao digitar a quantidade) e no detalhe da OP aberta
      - [x] alterar só o produto (`GRAVA-ALT`) — feito 22/12/2026: trocar o desenho refaz o roteiro; bloqueado se a OP tem baixa
- [x] **2.3 Cadastro de processo (PC1070).** Feito 22/12/2026: incluir, alterar (MPs e roteiro: incluir operação no
      meio, mover, remover — renumera como o legado) e excluir. Mesmas validações do PC1070: desenho cadastrado, MP
      cadastrada, ferramenta cadastrada, 1º equipamento precisa constar na ferramenta, equipamentos da mesma seção
      (a seção é calculada). Grava a relação peça × MP (só inclui, como o legado). Operação migrada que não muda não é
      revalidada (~2% do legado não segue as regras). OPs já abertas não mudam. Fica de fora o relatório impresso do
      processo (opção do próprio PC1070).
      Onde: `processos` (API, hoje só `GET`) + `ProcessoDetailPage.tsx`.
- [x] **2.4 Desenho do cliente (PC1106).** Feito 22/12/2026: incluir, alterar (estoque, datas, amostra) e excluir; a exclusão
      recusa desenho com processo ou OP (o legado não conferia). Permissão nova `desenhos_cliente` (a consulta continua
      aceitando `clientes.ver`). Fica de fora o relatório impresso do PC1106.
- [x] **2.5 Ferramentas (PC1128 → PC1129/1130/1131).** Feito 22/12/2026: cadastro (PC1129: incluir, alterar, excluir; até
      10 MPs e 8 grupos de equipamento, conferidos e sem repetir) e consulta (PC1130: listagem por fábrica e ficha com os
      processos que usam a ferramenta). A exclusão recusa ferramenta usada em processo ou OP (o legado não conferia).
      Permissão nova `ferramentas`. **Fora:** status (PC1131 — `STATUS.DAT` sem registro desde 1998) e o relatório
      impresso; a ficha na tela substitui. Golpes acumulados e datas de início/fim só aparecem (o PC1129 também não edita).
- [x] **2.6 Peças × MP (PC1103).** Feito 22/12/2026: na ficha do desenho, seção "Matérias-primas da peça" (consultar,
      incluir, remover — MP precisa existir; repetir não duplica); na ficha da MP, "Usada nas peças". Permissão: editar
      desenho (`desenhos_cliente.editar`).
- [x] **2.7 Excluir MP e produto na tela (PC1022, PC1018).** Feito 22/12/2026: botão Excluir (com confirmação) nas telas;
      a API recusa produto/MP em uso (OPs, processos, programação, baixas, movimentos, requisições, peças).
- [x] **2.8 Zeramento de estoque (PC1055).** Entra: 0.7 = sim.
      Feito 23/12/2026: `/desenhos-cliente/zerar-estoque` (botão "Zerar estoque" na lista de desenhos). Mesma regra do
      PC1055: em **todos** os desenhos, estoque = 0 e datas de última entrada/saída apagadas, sem volta. A mais que o
      legado: permissão própria (`desenhos_cliente.zerar_estoque`), prévia com os afetados, planilha CSV dos valores
      atuais obrigatória antes, confirmação digitando ZERAR e registro no log da API (usuário e quantidade).

Menor prioridade (o legado não mexia nisso no último ano, doc 23):
- [x] **2.9** Equipamentos e seções: incluir/alterar/excluir na tela (a API já tem).
      Feito: `/equipamentos/novo|:id` (PC1064, com horário e custo/min e /s calculados), `/equipamentos/grupos` (PC1065)
      e `/secoes/novo|:id` (PC1069, máquinas até 14). A API ganhou os campos que faltavam (ano, capacidade, qtde, custo,
      horário, máquinas), o cadastro de grupos e travas de exclusão que o legado não tinha (item em uso).
- [x] **2.10** Programação: alterar/excluir na tela (a API já tem). Entra: 0.2 = vão usar.
      Feito 23/12/2026: botões Alterar e Excluir no detalhe (`/programacao/:id`). Regras do PC1066 (`DE-PARA`): muda data,
      plano, quantidade (não abaixo do já entregue; a produzir é refeita) e pedido (só sem entrega); produto e flag não
      mudam (excluir e incluir). Exclusão recusada se já houve entrega. De quebra: as telas de OP, programação e
      relatórios mostravam as datas do legado um dia antes (fuso); corrigido em `lib/formatar.ts`.
- [x] **2.11 Status de ferramentas (PC1131).** Entra (resposta extra de 23/12/2026). Hoje o arquivo `STATUS.DAT` está
      parado desde 1998; completa o PC1128, último PARCIAL do doc 23 §A.
      Feito 23/12/2026: seção "Status" na ficha da ferramenta (status atual, lançamentos com filtro de período, Lançar
      status / Alterar) e `/ferramentas/status` (relatório por fábrica e período). Regras do PC1131: status PM/PP/M/vazio,
      nº de ordem do contador geral (registro de controle do STATUS.DAT), data válida, hora, obs. até 50, OP precisa
      existir, peças só com OP; o status atual (registro SF-SEQ 0) recebe o status do último lançamento salvo. Sem
      exclusão, como no legado.
- [x] **2.12 Lote de MP — NRMP (PC1073 cadastro do lote, PC1076 movimento de baixa/retorno por lote).** Entra (0.2).
      Feito 23/12/2026: tela `/lotes-mp` (menu Compras → "Lotes de MP (NRMP)"). Cadastro: letra + número (em branco =
      próximo livre da letra) + letra 2; fornecedor e MP têm de existir; chave não muda depois de gravada; exclusão
      recusada se o lote já tem baixa/retorno. Baixa/retorno na ficha do lote (permissão nova "Baixa/retorno de MP por
      lote"): grava o movimento com índice sequencial do lote, baixa tira do estoque da MP e retorno devolve (estoque
      pode ficar negativo, como no legado); saldo = entrada − baixado + retornado. Relatório de saídas/retornos no
      período em `/lotes-mp/movimentos`. Dos 1.562 movimentos migrados, só 5 batem com um lote cadastrado e são de
      código reaproveitado (outra MP) — por isso o saldo considera só movimentos da mesma MP; o histórico antigo aparece
      no relatório sem vínculo com lote. A emissão do lote (PC1077) continua na Etapa 3.

---

## Etapa 3 — Consultas e relatórios aprovados em 0.1

- [x] **3.1** Implementar os 19 (0.1 = usa todos). Feito 23/12/2026 (regras em docs/16 §8).
      - [x] Com dados vivos: PC1105 compras de MP pela programação · PC1171 posição da OP · PC1146 OP por desenho ·
            PC1079 MP para compras · PC1056 estoque mín./máx. · PC1081 posição do estoque · PC1102 ferramenta × peças
            (na ficha da ferramenta) · PC1085 MP por lote · PC1077 ficha NRMP · PC1096 etiquetas GM (arquivo ZPL)
      - [x] Histórico (arquivos que ninguém grava; o cliente pediu com os dados antigos, doc 02): PC1123, PC1134, PC1039,
            PC1121, PC1037/PC1037M, PC1088, PC1083, PC1084 — cada um mostra o aviso com a data do último registro
- [x] ~~**3.2**~~ Sem itens: o cliente usa todos (0.1). Os marcados "não usa": registrar no doc 02 como fora de escopo e trocar a cobertura para `SUBSTITUÍDO`/fora de escopo
      no `cobertura-novo.ts`, para o doc 23 refletir.

---

## Etapa 4 — Homologação técnica (doc 08)

Roteiro e critérios: `07-plano-homologacao.md`.

> **23/12/2026: Etapa 4 concluída.** Resultado em [`25-homologacao-tecnica.md`](./25-homologacao-tecnica.md), gerado por
> `npm run homologar` (pcp-homol-migracao, somente leitura): o legado é lido pelo FD do fonte COBOL, independente
> dos layouts da migração, e comparado com o banco.

- [x] **4.1 F3.7** Fase 3a: PCPA71I 26.350 × 26.350 e PCPA132I 20.825 × 20.825 (com OP existente); amostra 10/10 em
      cada, campo a campo. Hora zerada no legado = não informada (vazio no banco).
- [x] **4.2 F3b.7** Fase 3b: PCPA76I 1.562 × 1.562 (1 registro em branco no .DAT, sem lote/data/MP); amostra 10/10.
      PCPA109I: o único registro só tem a chave (OP 66520, sem MP) — não é baixa.
- [x] **4.3 F5.4** Fase 5: OP em aberto, OP baixadas, produção por setor, MP crítica e programação sintética
      calculados direto do legado batem com o banco (11 totais).
- [x] **4.4** Etapas 2–3: 84/84 testes de integração da API (cada rotina de ponta a ponta, com bloqueios e
      permissões); novo teste da requisição de material na emissão da OP (numeração, quantidade, reemissão).
- [x] **4.5** `npm run conferir` (doc 21: 0 problemas) e `npm run rotinas` (doc 23: A=0, B=0) sem regressão.

---

## Etapa 5 — Aceite do cliente

- [x] **5.1 Regerar os documentos do cliente** com as telas novas:
      `scripts/gerar-checklist-homologacao.py` → `17-checklist-homologacao-cliente.docx`;
      `scripts/gerar-manual-usuario.py` → `18-manual-usuario-pcp-homol.docx`.
      Feito 23/12/2026: os dois reescritos com o sistema atual (Etapas 2–3: cadastros com edição, OP com
      amostra/alterar/excluir e requisição, baixas, lotes NRMP, programação com alterar/excluir, os 21 relatórios,
      permissões e Histórico do sistema antigo). O checklist foca na operação: a conferência dos dados já foi
      aceita (0.3, docs 21/22/25). Caminhos e "COBOL em paralelo" removidos (legado parado desde 06/07/2026).
> 5.2–5.7: sessão com a FANANDRI usando o checklist do doc 17 (uma fase por item).

- [ ] **5.2 D6** Fase 1 (cadastros).
- [ ] **5.3** Fase 2 (processo + OP): amostra de OPs legado × novo.
- [ ] **5.4 F3.8** Fases 3a/3b (baixas). Só o que entrou em 0.2.
- [ ] **5.5** Fase 4 (programação). Só se entrou em 0.2.
- [ ] **5.6 F5.6** Fase 5 (relatórios).
- [ ] **5.7 F4** Aceite final (Fase 6).

---

## Etapa 6 — Produção (doc 20)

- [ ] **6.1** `.env` de produção conforme a tabela do doc 20.
- [ ] **6.2** `BACKUP_REMOTO` configurado e **um restore testado**.
- [ ] **6.3** nginx novo no ar e `pcp-web.service` removido.
- [ ] **6.4** Monitoração externa de `https://pcp.synnex.com.br/api/health` com aviso por e-mail.
- [ ] **6.5** `journald` com `SystemMaxUse=500M`.
- [x] **6.6** Usuários e permissões cadastrados (de 0.5). Já feito, segundo o cliente (23/12/2026).
- [ ] **6.7 C5 CI/CD.** Ativar `scripts/ci/github-actions-ci.yml` em `.github/workflows/` do repositório `pcp-fan` e ver a primeira execução verde.
- [ ] **6.8** Dia da virada: seguir a seção "Dia da virada" do doc 20.

---

## Fechamento

- [ ] Todos os ⬜/🔄 do `08` e do `README` resolvidos ou com justificativa.
- [ ] Doc 23 regenerado: §A vazio, §B só com itens recusados pelo cliente.
- [ ] Este doc com todos os itens marcados (ou riscados com o motivo).

---

## Anexo — folha de respostas da Etapa 0

Imprimir esta seção para a reunião. Depois, passar as respostas para o doc 02 e marcar os itens 0.x acima.

### 0.1 — Consultas e relatórios do legado sem equivalente no novo

| Programa | Função | Menu / opção | Ainda usava? | Observação (para que, com que frequência) |
|---|---|---|---|---|
| PC1077 | Emissao De Lote Mprima/Comp. | PRODUÇÃO 114, ALMOXARIFADO 114 | ☒ sim ☐ não | |
| PC1102 | Consulta De Ferr. X Pecas | PRODUÇÃO 119 | ☒ sim ☐ não | |
| PC1105 | Compras De Mprima Progr. | PRODUÇÃO 121 | ☒ sim ☐ não | |
| PC1123 | Consulta Da Posicao Compras | PRODUÇÃO 133, ALMOXARIFADO 133, COMPRAS 133 | ☒ sim ☐ não | |
| PC1134 | Consulta Da Ult.Compra Mp | PRODUÇÃO 137, COMPRAS 137 | ☒ sim ☐ não | |
| PC1171 | Relatorio Da Posicao Op | PRODUÇÃO 160 | ☒ sim ☐ não | |
| PC1146 | Consulta Op P/Des.Cliente | PRODUÇÃO 161 | ☒ sim ☐ não | |
| PC1096 | Etiquetas De Cacambas Gm | PROGRAMAÇÃO 076 | ☒ sim ☐ não | |
| PC1039 | Relatorio De Entrada Mprima | ALMOXARIFADO 099, COMPRAS 099 | ☒ sim ☐ não | |
| PC1085 | Consulta De Mprima Por Lote | ALMOXARIFADO 127 | ☒ sim ☐ não | |
| PC1088 | Emissao De Req.Estoque Mp. | ALMOXARIFADO 129 | ☒ sim ☐ não | |
| PC1121 | Emissao Do Mapa Compras | ALMOXARIFADO 159, COMPRAS 159 | ☒ sim ☐ não | |
| PC1079 | Relatorio De Compras | COMPRAS 092 | ☒ sim ☐ não | |
| PC1037 | Emissao Da Cotacao P/Compra | COMPRAS 095 | ☒ sim ☐ não | |
| PC1037M | Emissao Da Cotacao P/Compra | COMPRAS 095 | ☒ sim ☐ não | |
| PC1056 | Posicao Do Estoque Min/Max | ESTOQUE 063 | ☒ sim ☐ não | |
| PC1081 | Relatorio Da Posicao Estoque | ESTOQUE 071 | ☒ sim ☐ não | |
| PC1083 | Relatorio De Entradas Estque | ESTOQUE 125 | ☒ sim ☐ não | |
| PC1084 | Relatorio De Saidas Estoque | ESTOQUE 126 | ☒ sim ☐ não | |

### 0.2 — Rotinas que existem no novo, mas estavam paradas no legado

| Rotina | Último uso no legado | Vai usar no novo? |
|---|---|---|
| Programação de entregas (PC1066) | 12/2000 | ☒ sim ☐ não |
| Baixa por operação da OP (PC1132) | 2005 | ☒ sim ☐ não |
| Baixa de MP na OP (PC1109) | sem uso | ☒ sim ☐ não |
| Movimento de MP por lote NRMP (PC1073/PC1076) | 2014–2018 | ☒ sim ☐ não |

### 0.3 a 0.8

| # | Pergunta | Resposta |
|---|---|---|
| 0.3 | B8: a conferência técnica (docs 21 e 22) basta, ou quer conferir 10 itens numa tela/relatório do COBOL? | Basta a conferência técnica |
| 0.4 | G3: os 5 pedidos de venda de 1998–2000 podem ficar só no histórico (`/legado`)? | Não vai usar; fica no histórico |
| 0.5 | Usuários: nome, área e o que cada um pode fazer (anexar planilha) | Já feito |
| 0.6 | A impressão atual da OP + requisição de material está boa? O que mudar? | Aprovada |
| 0.7 | O zeramento de estoque de produto (ESTOQUE 090) ainda era usado? | Sim |
| 0.8 | Corte oficial em 06/07/2026? A cópia do legado fica guardada só para consulta? Por quanto tempo? | Corte em 06/07/2026; cópia só leitura (prazo não informado) |

