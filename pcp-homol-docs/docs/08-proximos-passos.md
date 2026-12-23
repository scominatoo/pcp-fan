# 08 — Próximos passos

Ações na ordem recomendada. Atualize este arquivo conforme for concluindo.

---

## Onde estamos agora (22/12/2026)

| Dimensão | Situação |
|----------|----------|
| **Desenvolvimento Fases 1–5** | ✅ Cadastros, OP (criação, emissão com requisição de MP), baixas, programação, relatórios |
| **Usuários e permissões** | ✅ Login JWT, menu Usuários com permissões por área (05/11/2026) |
| **Dados do legado** | ✅ Todos os 77 arquivos do PCP com dados carregados; conferência campo a campo (docs 21 e 22) |
| **Telas de consulta do legado** | ✅ Clientes, fornecedores, compras, desenhos, equipamentos, seções, histórico `/legado` (22/12/2026) |
| **Rotinas em uso × novo** | ✅ Levantamento feito (doc 23) — lacunas viram a Etapa 2 do doc 24 |
| **Homologação técnica** | ✅ Fases 2 (E5), 3a, 3b e 5 (F3.7, F3b.7, F5.4 — doc 25, 23/12/2026) |
| **Aceite funcional FANANDRI** | ⬜ Pendente (Fases 1–5) |
| **B8** | ✅ fechado — cliente aceitou a conferência técnica (23/12/2026) |
| **Bloco G (auditoria completude OP)** | ✅ G1, G2 e G3 (G3: pedido de venda não será usado, fica no histórico) |
| **Produção** | 🔄 Deploy preparado (doc 20); checklist de virada pendente |
| **Legado** | Corte oficial em 06/07/2026 (última OP); cópia `FANANDRI` só para leitura |
| **Decisões do cliente** | ✅ Etapa 0 do doc 24 respondida em 23/12/2026 (doc 02, Decisão 11) |

**Lista de pendências, em ordem:** [`24-plano-ajustes-pendentes.md`](./24-plano-ajustes-pendentes.md).

**Repositório:** único, `github.com/scominatoo/pcp-fan` (ver `04-estrutura-projeto.md`).

---

- ⬜ Pendente  
- 🔄 Em andamento / parcial  
- ✅ Concluído  

---

## Bloco A — Ambiente local

| # | Ação | Detalhe | Status |
|---|------|---------|--------|
| A1 | Node.js 20 | Portátil em `pcp-homol/.tools/node` (v20.19.2) — ou instalar globalmente | ✅ |
| A2 | Docker Desktop | Instalado; daemon em `/Applications/Docker.app/.../docker` | ✅ |
| A3 | PostgreSQL via Docker | `docker compose up -d` — container `pcp-homol-db` | ✅ |
| A4 | Dependências npm | `backend`, `frontend`, `tools/migracao` — `npm install` | ✅ |
| A5 | Build backend + frontend | `npm run build` sem erros | ✅ |
| A6 | Prisma migrate | Migration `20260708151518_init` aplicada | ✅ |
| A7 | Backend rodando | http://localhost:3000/api/health → `database: ok` | ✅ |
| A8 | Frontend rodando | http://localhost:5173 | ✅ |

> Bloco A registra a instalação de julho/2026 (pastas e portas daquela época). Para subir hoje,
> use `04-estrutura-projeto.md` (API na porta 3000, frontend em 5176).

---

## Bloco B — Calibração da migração

| # | Ação | Detalhe | Status |
|---|------|---------|--------|
| B1 | Validar `PCPA28I.DAT` | 64 bytes/registro — **72.005 OPs** | ✅ |
| B2 | Validar `PCPA22I.DAT` | Lógico **391** bytes, passo físico **396**, offset **130** | ✅ |
| B3 | Validar `PCPA18I.DAT` | Lógico **287** bytes, passo físico **292**, offset **130** | ✅ |
| B3b | Validar `PCPA19I` / `PCPA20I` | Lógico 101/100 bytes, passo físico **104** (FK produtos) | ✅ |
| B4 | Carga `migrar:cadastros` | Grupos → classificações → produtos → MP | ✅ |
| B5 | Produtos no PostgreSQL | **1.834** gravados, 0 erros | ✅ |
| B6 | Matéria-prima no PostgreSQL | **3.298** gravados, 0 erros | ✅ |
| B7 | Exportar via `rebuild` (`POWER.BAT`) | Não necessário — leitura INDEXED calibrada | ✅ (dispensado) |
| B8 | Conferir totais com COBOL | Parte técnica (leitura direta do `.DAT` vs. banco) ✅ — cliente aceitou como suficiente (23/12/2026) | ✅ |

### Calibração INDEXED (09/07/2026)

Arquivos Micro Focus usam **passo físico** maior que o registro lógico do FD COBOL:

| Arquivo | Offset | Passo físico | Tamanho lógico | Registros |
|---------|--------|--------------|----------------|-----------|
| `PCPA19I.DAT` | 130 | 104 | 101 | 256 grupos |
| `PCPA20I.DAT` | 130 | 104 | 100 | 35 classificações |
| `PCPA18I.DAT` | 130 | 292 | 287 | 1.834 produtos |
| `PCPA22I.DAT` | 130 | 396 | 391 | 3.298 MPs |

Implementação: `pcp-homol-migracao/src/ler-indexed-dat.ts` + `npm run validar:indexed` (em 22/12/2026 substituída pela leitura estrutural de `micro-focus.ts` — doc 22).

### Resultado da migração em 09/07/2026

| Arquivo | Lidos | Gravados OK | Erros |
|---------|-------|-------------|-------|
| `PCPA19I.DAT` | 256 | 256 | 0 |
| `PCPA20I.DAT` | 35 | 35 | 0 |
| `PCPA18I.DAT` | 1.834 | 1.834 | 0 |
| `PCPA22I.DAT` | 3.298 | 3.298 | 0 |

**Status B8 (12/08/2026):** parte técnica concluída via `npm run verificar:b8`
(leitura direta do `.DAT` vs. PostgreSQL) — contagens batendo (produtos e MP
100%; OP 72.002/72.003, divergência de 2 registros explicada e dentro do
critério `>99%`) e amostra de 10 itens 100% campo a campo em produtos, MP
e OP. Detalhe completo em
[`07-plano-homologacao.md`](./07-plano-homologacao.md#resultado-técnico--b8-conferência-independente-legado--postgresql).
Falta só a conferência visual do usuário-chave FANANDRI no COBOL (não
automatizável neste ambiente).

---

## Bloco C — Repositórios (decisão revista em 11/08/2026: repositório único)

| # | Ação | Detalhe | Status |
|---|------|---------|--------|
| C0 | Documentar estratégia | `11-repositorios-separados.md` | ✅ |
| C1 | Criar repo `pcp-homol-api` | `backend/` + `docker-compose.yml` + Prisma | ✅ |
| C2 | Criar repo `pcp-homol-web` | `frontend/` | ✅ |
| C3 | Criar repo `pcp-homol-migracao` | `tools/migracao/` | ✅ |
| C4 | Repo `pcp-homol-docs` separado | `docs/` → `pcp-homol/pcp-homol-docs` | ✅ |
| C5 | Ajustar CI/CD | `scripts/deploy.sh` ✅; workflow pronto em `scripts/ci/github-actions-ci.yml`, falta ativar no GitHub — ver `20-producao.md` | 🔄 |

> C1–C4 foram feitos em 09/07/2026 como repositórios locais separados. Em 11/08/2026 as quatro pastas
> voltaram para um repositório só (`pcp-fan`) — ver `11-repositorios-separados.md`. C5 continua valendo.

---

## Bloco D — Desenvolvimento Fase 1 (cadastros)

| # | Ação | Detalhe | Status |
|---|------|---------|--------|
| D1 | API CRUD `Produto` | Módulo NestJS `produtos` | ✅ |
| D2 | API CRUD `MateriaPrima` | Módulo `materia-prima` | ✅ |
| D3 | API CRUD `Equipamento` + `Secao` | Módulos correspondentes | ✅ |
| D4 | Telas React — produtos | Rota `/produtos` | ✅ |
| D5 | Telas React — matéria-prima | Rota `/materia-prima` | ✅ |
| D6 | Homologação Fase 1 com cliente | `07-plano-homologacao.md` | ⬜ |

*B8 fechado em 23/12/2026 com a conferência técnica; D6 depende só do aceite do cliente.*

---

## Bloco E — Fase 2 (OP)

| # | Ação | Status |
|---|------|--------|
| E1 | Schema processo (`PCPA70I`, `PCPA70XI`) | ✅ |
| E2 | Script `migrar:processo` + `migrar:ops` | ✅ |
| E3 | Engenharia reversa PC1028 + PC1041 | ✅ (`12-engenharia-reversa-op.md`) |
| E4 | API + telas ordem de produção (listagem/detalhe) | ✅ |
| E4b | Criação + emissão de OP (PC1028/PC1041) | ✅ |
| E5 | Homologação técnica Fase 2 | ✅ |

---

## Bloco F3 — Baixas de OP (Fase 3a)

| # | Ação | Status |
|---|------|--------|
| F3.1 | Engenharia reversa PC1132/PC1028 (`13-engenharia-reversa-baixas.md`) | ✅ |
| F3.2 | Schema Prisma + migration `baixas_op` | ✅ |
| F3.3 | Layouts `PCPA71I` + `PCPA132I` + calibração INDEXED | ✅ |
| F3.4 | Script `migrar:baixas` | ✅ (26.350 consolidadas + 20.825 por operação) |
| F3.5 | API: `GET /baixas`, `POST /baixas/operacao`, `POST /encerrar` | ✅ |
| F3.6 | Tela de baixas no detalhe da OP | ✅ |
| F3.7 | Homologação técnica Fase 3a | ✅ (doc 25) |
| F3.8 | Aceite funcional FANANDRI | ⬜ |

---

## Bloco F3b — Baixa de MP (Fase 3b)

| # | Ação | Status |
|---|------|--------|
| F3b.1 | Engenharia reversa PC1076/PC1109 (`14-engenharia-reversa-baixa-mp.md`) | ✅ |
| F3b.2 | Schema Prisma + migration `baixas_mp` | ✅ |
| F3b.3 | Layouts `PCPA76I` + `PCPA109I` + calibração INDEXED | ✅ |
| F3b.4 | Script `migrar:baixas-mp` | ✅ (1.562 movimentos PCPA76I) |
| F3b.5 | API: `GET/POST /baixas-mp` + atualização estoque | ✅ |
| F3b.6 | Tela baixa MP no detalhe da OP | ✅ |
| F3b.7 | Homologação técnica Fase 3b | ✅ (doc 25) |

---

## Bloco F4 — Programação (Fase 4)

| # | Ação | Status |
|---|------|--------|
| F4.1 | Engenharia reversa PC1066/PC1133 (`15-engenharia-reversa-programacao.md`) | ✅ |
| F4.2 | Layout `PCPA66I` + calibração INDEXED (passo 108) | ✅ |
| F4.3 | Script `migrar:programacao` | ✅ (1.383 registros) |
| F4.4 | API: listar, resumo, atrasos, criar, entrega | ✅ |
| F4.5 | Telas: lista, nova, detalhe + entrega | ✅ |
## Bloco G — Gaps de importação encontrados na auditoria de OP (12/08/2026)

Detalhes completos, layout COBOL e plano em [`19-auditoria-completude-op.md`](./19-auditoria-completude-op.md).

| # | Ação | Detalhe | Status |
|---|------|---------|--------|
| G1 | Migrar `PCPA103I` → `MateriaPrimaPeca` | Calibrar INDEXED (offset 128, passo 28, skip 2), layout, script `migrar:prima-peca`, model Prisma | ✅ (2.892 registros) |
| G2 | Investigar `ABERTO.DAT`/`CONT_OP5.DAT` | Layout decodificado por engenharia reversa; conjunto de OPs por produto confirmado idêntico ao banco — **decisão: não migrar** | ✅ |
| G3 | Decisão de negócio: `PCPA23I` (pedido de venda) | Cliente não vai usar (23/12/2026): fica só no histórico `/legado`, sem tela | ✅ |

---

## Bloco F5 — Relatórios (Fase 5)

| # | Ação | Status |
|---|------|--------|
| F5.1 | Engenharia reversa PC1078/PC1071/PC1135/PC1059 (`16-engenharia-reversa-relatorios.md`) | ✅ |
| F5.2 | API: op abertas, op baixadas, produção setor, MP crítico, programação sintético | ✅ |
| F5.3 | Telas: hub `/relatorios` + relatórios com filtros e impressão | ✅ |
| F5.4 | Homologação técnica Fase 5 | ✅ (doc 25) |

---

|---|------|------------|--------|
| F1 | Migração + API programação | Fase 4 | ✅ |
| F2 | Baixas OP e MP | Fase 3 | ✅ |
| F3 | Relatórios críticos | Fase 5 | ✅ |
| F4 | Aceite final FANANDRI | Fase 6 | ⬜ |

---

## O que fazer agora (resumo)

Desde 22/12/2026 a lista de pendências está em [`24-plano-ajustes-pendentes.md`](./24-plano-ajustes-pendentes.md),
em ordem: decisões com o cliente → docs → desenvolvimento das lacunas do doc 23 → homologação técnica →
aceite → produção.

Concluídos: ambiente (A), migração de cadastros (B, com B8 fechado pela conferência técnica), repositório (C, menos C5), Fase 1 (D1–D5),
OP (E), baixas (F3, F3b), programação (F4), relatórios (F5), auditoria de OP (G1, G2, G3), migração completa do
legado e telas de consulta (docs 21–22), levantamento de rotinas em uso (doc 23).

### Calibração INDEXED — OP, baixas, programação e processo (09–10/07/2026)

| Arquivo | Offset | Passo físico | Lógico | Registros | Notas |
|---------|--------|--------------|--------|-----------|-------|
| `PCPA28I.DAT` | 130 | 64 | 62 | 72.000 | Cabeçalho OP |
| `PCPA28II.DAT` | 130 | 172 | 168 | 79.796 | Cliente OP |
| `PCPA28E.DAT` | 130 | 76 | 74 | 125.549 | Operações OP (overhead 2 bytes) |
| `PCPA71I.DAT` | 130 | 312 | 310 | 26.353 | Baixa consolidada OP |
| `PCPA132I.DAT` | 130 | 204 | 194 | 71.429 | Baixa por operação |
| `PCPA76I.DAT` | 130 | 76 | 66 | 1.563 | Movimento MP |
| `PCPA109I.DAT` | 130 | 54 | 54 | 1 | Baixa MP por OP |
| `PCPA66I.DAT` | 130 | 108 | 105 | 1.383 | Programação entregas |
| `PCPA70I.DAT` | 130 | 148 | 146 | 1.858 | Processo (enriquecimento) |
| `PCPA70XI.DAT` | 128 | 672 | 668 | 12.618 | Roteiro (`skipIndiceBytes=2`) |

**Descoberta:** `OP-PRODUTO` e `PROCESSO-PRODUTO` usam o **desenho do cliente** (ex.: `90531014`), não o código `001-01-00001`.

### Resultado migração processo + OP (09/07/2026)

| Entidade | Gravados |
|----------|----------|
| Processos produtivos | 1.794 |
| Operações de processo | 12.312 |
| Ordens de produção | 72.000 |
| Operações de OP | **125.244** |

> **Refino 09/07/2026:** `PCPA28E` estava com `passoFisico=78` (incorreto). Corrigido para **76** (74 lógico + 2 overhead, mesmo padrão de `PCPA28I`). Antes: 5.097 operações. Ignorados: 305 (órfãos sem OP pai ou slots vazios).

---

## Registro de progresso

| Data | O que foi feito |
|------|-----------------|
| Jul/2026 | Projeto `pcp-homol` criado; documentação `docs/` estruturada |
| Jul/2026 | Node portátil v20 em `.tools/node`; `npm install` nos 3 pacotes; builds OK |
| 08/07/2026 | Docker Desktop instalado e iniciado; PostgreSQL container `pcp-homol-db` |
| 08/07/2026 | Prisma migration `init` aplicada; tabelas criadas |
| 08/07/2026 | Backend e frontend rodando; health `database: ok` |
| 08/07/2026 | `PCPA28I` validado (64 bytes); primeira `migrar:cadastros` (parcial) |
| 09/07/2026 | Calibração INDEXED; migração cadastros OK: 256 grupos, 35 classif., 1.834 produtos, 3.298 MPs |
| 09/07/2026 | **Bloco C** — repos `pcp-homol-api`, `pcp-homol-web`, `pcp-homol-migracao`, `pcp-homol-docs` |
| 09/07/2026 | **Bloco E3** — engenharia reversa PC1028/PC1041 (`12-engenharia-reversa-op.md`) |
| 09/07/2026 | **Refino PCPA28E** — calibração `passoFisico` 78→76; migração de 125.244 operações de OP |
| 09/07/2026 | **E5** — homologação técnica OP: API, frontend, criação, emissão, bloqueio de OP baixada e consistência de dados |
| 10/07/2026 | **Reorganização** — repos `pcp-homol-*` movidos para dentro de `/Users/scominato/pcp-homol/`; pastas legadas do monorepo removidas; sistema revalidado (API, frontend, migração) |
| 10/07/2026 | **Fase 3a** — baixas OP: doc 13, schema/migration, `migrar:baixas`, API e tela no detalhe da OP |
| 10/07/2026 | **Fase 3b** — baixa MP: doc 14, schema/migration, `migrar:baixas-mp`, API e tela no detalhe da OP |
| 10/07/2026 | **Fase 4** — programação: doc 15, `migrar:programacao`, API e telas de programação |
| 10/07/2026 | **Fase 5** — relatórios: doc 16, API `/relatorios/*` e telas no frontend |
| 12/08/2026 | **Incidente de infra** — banco `pcp-homol-db` estava vazio (volume Docker órfão após reorganização de pastas); restaurado de `backups/pcp_homol_full_20260721-1004.dump` + `prisma migrate deploy`; nome do volume travado em `docker-compose.yml` para não repetir. Detalhes em [`19-auditoria-completude-op.md`](./19-auditoria-completude-op.md#6-incidente-12082026--banco-local-zerado-resolvido) |
| 12/08/2026 | **Bloco G1** — migração `PCPA103I` (PRIMA-PECA) → tabela `MateriaPrimaPeca`: calibração INDEXED, layout, script `migrar:prima-peca`, model Prisma + migration; 2.892 registros gravados |
| 12/08/2026 | **B8 (parte técnica)** — script `verificar-b8.ts`: leitura direta dos `.DAT` vs. PostgreSQL para produtos, MP e OP; contagens e amostra de 10 itens conferindo (>99%, divergência de 2 OPs explicada e documentada) |
| 12/08/2026 | **Bloco G2** — `ABERTO.DAT`/`CONT_OP5.DAT` decodificados por engenharia reversa (sem `.COB` fonte); conjunto de OPs por produto confirmado idêntico ao PostgreSQL em amostra real — decisão: não migrar (cache derivado) |
| 12/08/2026 | **Emissão de OP** — `MateriaPrimaPeca` (`PCPA103I`) conectada como fonte complementar do bloco de matérias-primas na impressão, além de `materiasPrimas`/`materiasPrimasComplemento` do processo; confirmado no banco que **42.287 OPs em aberto** tinham os dois campos do processo vazios e agora recebem dados via PRIMA-PECA |
| 11/08/2026 | **Emissão de OP** — descrição da MP, carimbo de aprovação por operação e **requisição de material** numerada (`RequisicaoMaterial`, paridade `IMPRIME-REQUISICAO`); as quatro pastas `pcp-homol-*` voltam para o repositório único `pcp-fan` |
| 19–20/08/2026 | Impressão da OP: escala corrigida, MP em uma folha, requisições agrupadas |
| 05/11/2026 | OPs do backup novo importadas; peso de MP por peça e total na OP; menu **Usuários** com permissões; bloqueio de estoque negativo em baixas simultâneas; preparação de produção (segurança, backup, deploy, testes — doc 20) |
| 22/12/2026 | **Migração completa do legado** guiada pelos FD COBOL: 77 arquivos em `LegadoRegistro`, 49 tabelas novas, +81 colunas, CP850, registros sobrescritos/órfãos no histórico (docs 21–22) |
| 22/12/2026 | Telas de consulta: MP/produto completos, clientes, compras (pedidos, requisições, entradas de MP), fornecedores, transportadoras, desenhos, equipamentos, seções, histórico `/legado` |
| 22/12/2026 | **Rotinas em uso × sistema novo** (doc 23, `npm run rotinas`) e plano de pendências (doc 24); docs revisados (repositório único, portas, status) |
| 22/12/2026 | Alterar/excluir OP na tela (troca de desenho refaz o roteiro; exclusão bloqueada com baixas) e excluir produto/MP com bloqueio de itens em uso (doc 24, itens 2.2 e 2.7) |
| 22/12/2026 | Cadastro de processo (PC1070): incluir, alterar roteiro e MPs, excluir, com as validações do legado (doc 24, item 2.3) |
| 22/12/2026 | Cadastro de desenho do cliente (PC1106) e conferência de amostra aprovada na abertura da OP (doc 24, itens 2.4 e 2.2) |
| 22/12/2026 | Ferramentas (PC1129 cadastro, PC1130 consulta por fábrica) — doc 24, item 2.5 |
| 22/12/2026 | Peças × MP (PC1103) na ficha do desenho e da MP — doc 24, item 2.6 |
| 22/12/2026 | Equipamentos (PC1064), grupos (PC1065) e seções (PC1069): incluir/alterar/excluir na tela — doc 24, item 2.9 |
| 22/12/2026 | Alerta de estoque de MP na OP (PC1028 `MOSTRA-PROCESSO`) — doc 24, item 2.2 concluído |
| 23/12/2026 | Respostas do cliente à Etapa 0 do doc 24 registradas (doc 02, Decisão 11); docs atualizados (itens 1.3–1.5): B8 e G3 fechados, corte em 06/07/2026 |
| 23/12/2026 | Programação: alterar e excluir na tela (PC1066) — doc 24, item 2.10; datas "só dia" mostradas um dia antes nas telas de OP/programação/relatórios corrigidas |
| 23/12/2026 | Zeramento de estoque dos desenhos (PC1055) — doc 24, item 2.8 |
| 23/12/2026 | Status de ferramentas (PC1131): lançar/alterar na ficha e relatório por período — doc 24, item 2.11 |
| 23/12/2026 | Lotes de MP — NRMP: cadastro do lote (PC1073), baixa/retorno por lote e relatório de saídas/retornos (PC1076) — doc 24, item 2.12 |
| 23/12/2026 | Relatórios da Etapa 3: 10 dos 19 feitos (PC1105, PC1171, PC1146, PC1079, PC1056, PC1081, PC1102, PC1085, PC1077, PC1096); 9 leem arquivos parados e esperam o cliente — doc 24, item 3.1; filtro "até" dos relatórios de OP passa a contar o dia inteiro |
| 23/12/2026 | Relatórios da Etapa 3: os 9 restantes entram com os dados antigos (PC1123, PC1134, PC1039, PC1121, PC1037/PC1037M, PC1088, PC1083, PC1084), com aviso de histórico — doc 24, item 3.1 concluído |
| 23/12/2026 | Homologação técnica (Etapa 4 do doc 24): baixas de OP, baixa de MP e relatórios conferidos legado × banco pelo FD do fonte — doc 25 (`npm run homologar`); 84/84 testes; doc 21 e 23 sem regressão |
| 23/12/2026 | Etapa 5, item 5.1: checklist de homologação (doc 17) e manual do usuário (doc 18) reescritos com o sistema atual; 5.2–5.7 aguardam a sessão com a FANANDRI |
