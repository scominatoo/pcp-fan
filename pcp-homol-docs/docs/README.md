# Documentação — PCP Homologação (fonte da verdade)

Esta pasta `docs/` é a **memória de longo prazo** do projeto `pcp-homol`.  
Toda decisão de arquitetura, escopo, modelo de dados e plano de execução deve ser registrada aqui antes de ser implementada.

> **Cliente:** Indústria Metalúrgica FANANDRI Ltda.  
> **Sistema legado:** COBOL/DOS em `/Users/scominato/FANANDRI`  
> **Objetivo:** Homologar o módulo PCP completo antes de incorporar ao Synex.

---

## Índice

| # | Documento | Conteúdo |
|---|-----------|----------|
| 01 | [Visão geral](01-visao-geral.md) | Contexto, objetivo, história do legado |
| 02 | [Decisões de arquitetura](02-decisoes-arquitetura.md) | Stack, escopo, fonte de dados — o que decidimos |
| 03 | [Escopo do módulo PCP](03-escopo-pcp.md) | Menus, programas COBOL, fluxos de negócio |
| 04 | [Estrutura do projeto](04-estrutura-projeto.md) | Pastas, como subir, variáveis de ambiente |
| 05 | [Modelo de dados](05-modelo-dados.md) | Arquivos `.DAT` → tabelas PostgreSQL |
| 06 | [Migração dos dados legados](06-migracao-dados-legados.md) | Como extrair `.DAT`/`.IDX` para o banco novo |
| 07 | [Plano de homologação](07-plano-homologacao.md) | Fases, critérios de aceite com o cliente |
| 08 | [Próximos passos](08-proximos-passos.md) | Ações imediatas e ordem de execução |
| 09 | [Relação com o Synex](09-relacao-synex.md) | Por que projeto separado e como incorporar depois |
| 10 | [Referência do sistema legado](10-sistema-legado-referencia.md) | Resumo técnico do COBOL analisado |
| 11 | [Repositório do projeto](11-repositorios-separados.md) | Repositório único `pcp-fan` com pastas independentes (decisão revista em 11/08/2026) |
| 12 | [Engenharia reversa OP](12-engenharia-reversa-op.md) | Regras PC1028 (cadastro) e PC1041 (emissão) |
| 13 | [Engenharia reversa baixas OP](13-engenharia-reversa-baixas.md) | Regras PC1132 (operação) e PC1028 baixa (consolidada) |
| 14 | [Engenharia reversa baixa MP](14-engenharia-reversa-baixa-mp.md) | Regras PC1076 (movimento) e PC1109 (baixa na OP) |
| 15 | [Engenharia reversa programação](15-engenharia-reversa-programacao.md) | Regras PC1066 e PC1133 (`PCPA66I`) |
| 16 | [Engenharia reversa relatórios](16-engenharia-reversa-relatorios.md) | Regras PC1078, PC1071, PC1135, PC1059, PC1067 |
| 17 | Checklist homologação cliente | `17-checklist-homologacao-cliente.docx` — validação com FANANDRI |
| 18 | Manual do usuário | `18-manual-usuario-pcp-homol.docx` — passo a passo de uso do sistema |
| 19 | [Auditoria de completude da OP](19-auditoria-completude-op.md) | Inventário físico × banco para OP; gaps G1–G3; incidente do banco de 12/08/2026 |
| 20 | [Produção](20-producao.md) | Servidor, `.env`, backup, deploy e checklist de virada |
| 21 | [Conferência da migração](21-conferencia-migracao.md) | Gerado por `npm run conferir` — legado × banco, arquivo a arquivo e campo a campo |
| 22 | [Conferência: achados e correções](22-conferencia-achados.md) | O que faltava na migração, o que foi corrigido e as decisões do cliente |
| 23 | [Rotinas em uso × sistema novo](23-rotinas-em-uso.md) | O que o cliente ainda usava no legado (pelos dados) e a cobertura de cada programa no novo — `npm run rotinas` |
| 24 | [Plano dos ajustes pendentes](24-plano-ajustes-pendentes.md) | Checklist, em ordem, de tudo que está pendente nos docs |
| 25 | [Homologação técnica](25-homologacao-tecnica.md) | Etapa 4: legado × banco (contagem, amostra campo a campo, totais dos relatórios) e testes — `npm run homologar` |

---

## Regras desta documentação

1. **Decidiu algo novo?** Atualize o arquivo correspondente (principalmente `02-decisoes-arquitetura.md`).
2. **Mudou o schema do banco?** Atualize `05-modelo-dados.md` e `pcp-homol-api/prisma/schema.prisma` (e a cópia em `pcp-homol-migracao/prisma/`).
3. **Novo programa COBOL mapeado?** Atualize `03-escopo-pcp.md`.
4. **Concluiu uma fase ou um item pendente?** Marque em `07-plano-homologacao.md`, `08-proximos-passos.md` e `24-plano-ajustes-pendentes.md`.

---

## Status atual do projeto

**Atualizado em 22/12/2026**

### Onde estamos na homologação

| Fase | Nome | Desenvolvimento | Aceite cliente |
|------|------|-----------------|----------------|
| 0 | Fundação | ✅ | — |
| 1 | Cadastros | ✅ | ⬜ pendente (D6) |
| 2 | Processo + OP | ✅ | ⬜ pendente |
| 3 | Baixas | ✅ | ⬜ |
| 4 | Programação | ✅ | ⬜ |
| 5 | Relatórios | ✅ | ⬜ |
| 6 | Aceite final | ⬜ | ⬜ |

**Resumo:** Fases 1–5 concluídas no código. Todo o PCP antigo está no banco novo (docs 21–22) e o levantamento das rotinas que o cliente usava no fim do legado (doc 23) mostrou as lacunas que faltam desenvolver. Aceite FANANDRI pendente para Fases 1–5. O legado está parado desde 06/07/2026. Pendências em ordem: [doc 24](24-plano-ajustes-pendentes.md).

### Entregas já concluídas

| Item | Status |
|------|--------|
| Repositório único `pcp-fan` (GitHub) | ✅ |
| Docker + PostgreSQL | ✅ |
| Migração cadastros (grupos, classif., produtos, MP) | ✅ |
| Migração Pacote A (desenhos, seções, equipamentos) | ✅ |
| Migração processo + OP (125.244 operações) | ✅ |
| Migração Pacote B (ferramentas + complemento processo) | ✅ |
| Migração Pacote C (complemento MP + clientes) | ✅ |
| Migração Pacote D (pedidos, NRMP, saldo) | ✅ |
| Migração matéria-prima × peça (`PCPA103I` — Bloco G1) | ✅ |
| API + telas cadastros (Fase 1) | ✅ |
| API + telas OP + criação + emissão (Fase 2) | ✅ |
| Homologação técnica Fase 2 (E5) | ✅ |
| Migração + API + tela baixas OP (Fase 3a) | ✅ |
| Migração + API + tela baixa MP (Fase 3b) | ✅ |
| Migração + API + telas programação (Fase 4) | ✅ |
| API + telas relatórios (Fase 5) | ✅ |
| B8 — conferência técnica legado × banco (produtos, MP, OP); aceita pelo cliente como suficiente | ✅ |
| Auditoria de completude de dados de OP (Bloco G) | ✅ G1, G2 e G3 |
| CI/CD GitHub | ⬜ pendente (C5) |
| Homologação funcional com cliente | ⬜ pendente |
| Requisição de material na emissão da OP | ✅ (11/08/2026) |
| Usuários e permissões | ✅ (05/11/2026) |
| Migração completa do legado — 77 arquivos, histórico `/legado` (docs 21–22) | ✅ (22/12/2026) |
| Telas de consulta: clientes, compras, fornecedores, desenhos, equipamentos, seções | ✅ (22/12/2026) |
| Rotinas em uso no legado × sistema novo (doc 23) | ✅ (22/12/2026) |

Mapa detalhado arquivo → tabela: [05-modelo-dados.md](05-modelo-dados.md).

### Incidente recente

Em 12/08/2026 o banco local (`pcp-homol-db`) foi encontrado vazio — volume
Docker órfão após a reorganização de pastas. Restaurado do backup mais
recente (21/07/2026) sem perda de dados; causa raiz corrigida travando o
nome do volume no `docker-compose.yml`. Detalhes em
[19-auditoria-completude-op.md](19-auditoria-completude-op.md#6-incidente-12082026--banco-local-zerado-resolvido).

### Próximas ações

Lista completa e em ordem em [24-plano-ajustes-pendentes.md](24-plano-ajustes-pendentes.md). Em resumo:

1. ~~Decisões com o cliente~~ — respondidas em 23/12/2026 (doc 02, Decisão 11)
2. **Desenvolvimento** — zeramento de estoque (2.8), programação na tela (2.10), status de ferramentas (2.11) e os 19
   relatórios/consultas da Etapa 3
3. **Homologação técnica** F3.7, F3b.7, F5.4 e **aceite** D6 → F4
4. **Produção** — checklist do doc 20 e CI/CD (C5)

Ver detalhes em [08-proximos-passos.md](08-proximos-passos.md).
