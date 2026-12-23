# 02 — Decisões de arquitetura

Registro de **todas as decisões** tomadas até aqui. Se algo mudar, atualize este arquivo.

---

## Decisão 1 — Projeto separado do Synex

| | |
|---|---|
| **Decisão** | Criar repositório `pcp-homol` independente do Synex |
| **Motivo** | Homologar com a FANANDRI antes de generalizar como SaaS |
| **Consequência** | Stack pode diferir do Synex nesta fase; incorporação é fase posterior |
| **Data** | Julho/2026 |

---

## Decisão 2 — Stack tecnológica do piloto

| Camada | Tecnologia | Observação |
|--------|------------|------------|
| Backend | **Node.js + TypeScript + NestJS** | API REST modular |
| Frontend | **React + Vite + TypeScript** | SPA web |
| Banco | **PostgreSQL 16** | Mesma família do Synex |
| ORM | **Prisma** | Migrations versionadas |
| Infra local | **Docker Compose** | Apenas PostgreSQL no container |
| Auth (futuro) | JWT + perfis | Substituir senhas fixas do COBOL |

> O Synex usa Django/Python. Esta diferença é **intencional** no piloto. Na incorporação, portamos regras validadas — não necessariamente o código Node linha a linha.

---

## Decisão 3 — Local e nome do projeto

| | |
|---|---|
| **Caminho** | `/Users/scominato/pcp-homol` |
| **Nome da pasta** | `pcp-homol` (homologação) |
| **Subpastas ativas** | `pcp-homol-api`, `pcp-homol-web`, `pcp-homol-migracao`, `pcp-homol-docs` |

---

## Decisão 4 — Escopo funcional

| Incluído | Excluído (por enquanto) |
|----------|-------------------------|
| Todo o módulo PCP | Faturamento |
| Programação de entregas | Fiscal (ICMS, IPI, DARF) |
| Almoxarifado de MP usado pelo PCP | Fluxo de caixa / duplicatas |
| Compras de MP ligadas ao PCP (requisição, posição) | Remessa bancária |
| Cadastros compartilhados necessários ao PCP | Módulo condomínio |

**Resposta do cliente:** programação **entra** no PCP; **toda** a parte PCP é prioridade.

---

## Decisão 5 — Fonte de dados para migração

| | |
|---|---|
| **Decisão** | Usar os `.DAT`/`.IDX` da pasta **em uso hoje** (`/Users/scominato/FANANDRI`) |
| **Motivo** | Sistema COBOL ainda roda; esses são os dados mais atuais |
| **Não usar** | Backups antigos (`BACKUP20251107`, `backup20230111`, etc.) como fonte primária |

Variável de ambiente: `LEGACY_DATA_PATH=/Users/scominato/FANANDRI`

---

## Decisão 6 — Estratégia de migração de dados

| | |
|---|---|
| **Abordagem** | Engenharia reversa dos `FD` COBOL → schema PostgreSQL → scripts Node em `pcp-homol-migracao/` |
| **Não fazer** | Traduzir COBOL linha a linha para TypeScript |
| **Fazer** | Extrair **regras de negócio** e **reimplementar** com testes |
| **Validação** | Comparar totais e amostras com o sistema legado ainda em execução |

**Descoberta técnica:** arquivos `.DAT` são **INDEXED** (Micro Focus), não texto sequencial simples. Ex.: `PCPA28I.DAT` tem registro físico de **64 bytes** (62 de dados + 2 de controle). Calibrar layouts antes de cada carga.

---

## Decisão 7 — Documentação como fonte da verdade

| | |
|---|---|
| **Decisão** | Pasta `docs/` na raiz do `pcp-homol` concentra decisões, escopo e plano |
| **Mesmo princípio do Synex** | Antes de implementar algo complexo, consultar e atualizar `docs/` |

---

## Decisão 8 — Emissão fiscal

| | |
|---|---|
| **Decisão** | Não desenvolver emissão fiscal neste piloto |
| **Alinhamento Synex** | Fiscal será via API de parceiro no produto final |

O PCP pode **referenciar** pedidos e notas, mas NF não é escopo desta homologação.

---

## Decisão 9 — Um repositório, pastas independentes (revista em 11/08/2026)

| | |
|---|---|
| **Decisão original (jul/2026)** | Não usar monorepo — backend, frontend e migração em repositórios Git distintos |
| **Decisão atual (11/08/2026)** | **Um único repositório** (`github.com/scominatoo/pcp-fan`) com as pastas `pcp-homol-api`, `pcp-homol-web`, `pcp-homol-migracao` e `pcp-homol-docs` |
| **Motivo da revisão** | Os repositórios locais separados nunca ganharam remoto e se desencontraram; um repositório mantém tudo na mesma versão |
| **O que continua valendo** | Front e back não compartilham código; cada pasta tem `package.json`, `.env` e deploy próprios |
| **Detalhes** | Ver `11-repositorios-separados.md` |

---

## Decisão 10 — Ambiente local instalado (08/07/2026)

| Componente | Status |
|------------|--------|
| Docker Desktop 29.6 | ✅ Instalado e rodando |
| PostgreSQL 16 (container `pcp-homol-db`) | ✅ |
| Node.js 20.19.2 (portátil em `.tools/node`) | ✅ |
| Backend NestJS — dependências + build + migrate | ✅ |
| Frontend React — dependências + build | ✅ |
| API health `database: ok` | ✅ |
| Frontend http://localhost:5173 | ✅ |
| Migração cadastros | ✅ (09/07/2026; completada com todos os campos do legado em 22/12/2026 — doc 22) |

---

## Decisão 11 — Respostas do cliente à Etapa 0 do plano (23/12/2026)

Respostas às perguntas da Etapa 0 do [doc 24](24-plano-ajustes-pendentes.md), com base no [doc 23](23-rotinas-em-uso.md).

| # | Pergunta | Decisão | Efeito no plano |
|---|----------|---------|-----------------|
| 0.1 | Consultas e relatórios sem equivalente (doc 23 §B, 19 itens) | **Usa todos** | Os 19 entram na Etapa 3 (3.1); nada fica fora de escopo (3.2 sem itens) |
| 0.2 | Rotinas paradas no legado | **Vão usar** a programação de entregas (PC1066, com PC1089, PC1095 e PC1097), a baixa por operação da OP (PC1132) e a baixa de MP na OP (PC1109) | Entram o 2.10 e as Etapas 5.4 e 5.5; entram no treinamento |
| 0.3 | B8 — conferência visual no COBOL | **Aceita a conferência técnica** (`verificar:b8` + docs 21 e 22); sem conferência de amostras com o cliente | B8 fechado |
| 0.4 | G3 — pedido de venda (PCPA23I) | **Não vai usar** | Fica só no histórico (`/legado`), sem tela própria; G3 fechado |
| 0.5 | Usuários e perfis | **Já feito** | 6.6 resolvido |
| 0.6 | Impressão de OP | **Layout atual aprovado** (OP + requisição de material, impressas juntas) | Decisão pendente #2 fechada |
| 0.7 | Zeramento de estoque (PC1055) | **Usa** | Entra o 2.8 |
| 0.8 | Convivência e corte | **Corte em 06/07/2026** (última OP no legado), já feito; sem convivência. A cópia `FANANDRI` fica guardada **só para leitura** | Decisões pendentes #3 e #4 fechadas |
| extra | Status de ferramentas (PC1131) | **Entra** | Novo item 2.11 |
| 0.2 | Movimento de MP por lote NRMP (PC1073/PC1076), respondido depois | **Vai usar** | Novo item 2.12 |
| 0.1 | 9 relatórios que leem arquivos parados (PC1123, PC1134, PC1039, PC1121, PC1037/PC1037M, PC1088, PC1083, PC1084), perguntado em 23/12/2026 | **Entram com os dados antigos** | Item 3.1; relatórios marcados "histórico" (docs/16 §8.11) |

## Decisões pendentes (a definir com o cliente)

Nenhuma. As quatro que estavam aqui (usuários e perfis, impressão de OP, convivência e corte) foram respondidas em
23/12/2026 — ver Decisão 11.
