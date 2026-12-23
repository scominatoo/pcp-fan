# 11 — Repositório do projeto (decisão revista)

## Decisão atual

| | |
|---|---|
| **Decisão** | **Um único repositório Git** — `github.com/scominatoo/pcp-fan` — com uma pasta por parte: `pcp-homol-api`, `pcp-homol-web`, `pcp-homol-migracao`, `pcp-homol-docs` |
| **Motivo** | Os quatro repositórios locais criados em 09/07/2026 nunca ganharam remoto e foram se desencontrando. Um repositório só mantém API, web, migração e docs na mesma versão, com um PR por mudança |
| **Data** | 11/08/2026 (decisão original de repositórios separados: julho/2026) |
| **Estrutura** | `04-estrutura-projeto.md` e `README.md` da raiz |

O que continua valendo da decisão original: as partes **não se acoplam** por código. Cada pasta tem seu
`package.json`, seu `.env` e seu ciclo:

| Pasta | Conteúdo | Vai para produção? |
|-------|----------|--------------------|
| `pcp-homol-api` | NestJS, Prisma, `schema.prisma`, migrations, `docker-compose.yml` (PostgreSQL de dev) | Sim — `pcp-api.service` |
| `pcp-homol-web` | React + Vite | Sim — build estático servido pelo nginx |
| `pcp-homol-migracao` | Scripts `.DAT` → PostgreSQL, conferências (`conferir`, `rotinas`) | Não — roda só na máquina com a cópia do legado |
| `pcp-homol-docs` | Documentação e geradores dos `.docx` do cliente | Não |

```mermaid
flowchart LR
    WEB[pcp-homol-web] -->|HTTP REST /api| API[pcp-homol-api]
    MIG[pcp-homol-migracao] -->|carga e conferência| DB[(PostgreSQL)]
    API --> DB
    DOCS[pcp-homol-docs] -.->|fonte da verdade| API
    DOCS -.->|fonte da verdade| WEB
```

Deploy: `scripts/deploy.sh` (ver `20-producao.md`). CI: `scripts/ci/github-actions-ci.yml`, a ativar (C5).

---

## Contrato entre frontend e backend

- API REST em `/api/*`
- Frontend **não** acessa o banco
- `schema.prisma` da API é a fonte da verdade; a cópia em `pcp-homol-migracao/prisma/` deve ficar igual

## O que não fazer

- Não criar pacote npm compartilhado entre front e back só por conveniência (acopla de novo)
- Não colocar Prisma no frontend
- Não levar os scripts de migração para o deploy da API

---

## Histórico

| Data | O que aconteceu |
|------|-----------------|
| Jul/2026 | Projeto começa como pasta única `pcp-homol/` (`backend/`, `frontend/`, `tools/migracao/`, `docs/`) |
| 09/07/2026 | Decisão "não monorepo": as pastas viram quatro repositórios locais `pcp-homol-*` |
| 10/07/2026 | Repositórios agrupados sob `/Users/scominato/pcp-homol/`; pastas antigas removidas |
| 14/07/2026 | Primeiro commit do repositório `pcp-fan` (api, web, migração, docs) |
| 11/08/2026 | As quatro pastas, que tinham virado repositórios locais sem remoto, são reunidas de novo no `pcp-fan` — decisão revista |
