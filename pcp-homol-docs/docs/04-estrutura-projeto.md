# 04 — Estrutura do projeto

Como o projeto está organizado (atualizado em 22/12/2026).

> **Decisão:** um **único repositório Git** (`github.com/scominatoo/pcp-fan`) com uma pasta por parte do sistema.
> A decisão original de repositórios separados foi revista em 11/08/2026 — ver `11-repositorios-separados.md`.

---

## Pastas do repositório

```
pcp-fan/                                 # raiz do clone
├── pcp-homol-api/                       # API NestJS + Prisma + Docker PostgreSQL
├── pcp-homol-web/                       # Frontend React + Vite
├── pcp-homol-migracao/                  # CLI migração .DAT → PostgreSQL, conferências
├── pcp-homol-docs/                      # Documentação (fonte da verdade)
│   ├── docs/                            # Arquivos .md numerados (01–24) + .docx do cliente
│   └── scripts/                         # Geradores do checklist (17) e do manual (18)
├── scripts/                             # deploy.sh, backup/, ci/, nginx/, systemd/, env-node.sh
└── README.md                            # instalação, dependências e produção
```

Pastas fora do Git (`.gitignore`): `.env` de cada pacote, `node_modules/`, `.tools/` (Node portátil opcional,
usado por `scripts/env-node.sh`), `pcp-homol-migracao/conferencia/` (CSVs gerados) e dumps de banco.

> **Histórico:** em 10/07/2026 as pastas do primeiro monorepo (`backend/`, `frontend/`, `tools/`, `docs/`) foram
> renomeadas para `pcp-homol-*`. Em 11/08/2026 as quatro pastas, que tinham virado repositórios locais sem
> remoto, foram reunidas de novo neste repositório.

---

### pcp-homol-api

```
pcp-homol-api/
├── src/                    # Um módulo NestJS por domínio (ordens-producao, programacao, compras, legado…)
├── prisma/
│   ├── schema.prisma       # Fonte da verdade do banco
│   └── migrations/
├── docker-compose.yml      # PostgreSQL de desenvolvimento
├── .env.example
└── package.json
```

### pcp-homol-web

```
pcp-homol-web/
├── src/                    # Rotas em App.tsx; páginas em src/pages/<área>
├── vite.config.ts          # proxy /api → 127.0.0.1:3000
├── .env.example
└── package.json
```

### pcp-homol-migracao

```
pcp-homol-migracao/
├── src/
│   ├── migrar-*.ts                 # Cargas por pacote (ordem em 22-conferencia-achados.md)
│   ├── conferir-migracao.ts        # npm run conferir → docs/21
│   ├── levantar-rotinas-em-uso.ts  # npm run rotinas → docs/23
│   ├── cobol/fd.ts                 # Parser dos FD COBOL
│   ├── micro-focus.ts              # Leitura dos .DAT indexados
│   ├── rotinas/                    # Menu do legado, evidência de uso, cobertura no novo
│   └── layouts/
├── prisma/schema.prisma            # Cópia — manter igual à da API
└── package.json
```

---

## Pré-requisitos

| Ferramenta | Versão |
|------------|--------|
| Node.js | 20 LTS |
| Docker Desktop | 29.x+ (só desenvolvimento) |
| Pasta FANANDRI (só para migração/conferência) | `LEGACY_DATA_PATH`, padrão `/Users/scominato/FANANDRI` |

---

## Variáveis de ambiente por pacote

Copie o `.env.example` de cada pacote para `.env`. Nunca versionar `.env`.

### pcp-homol-api (`.env`)

| Variável | Padrão |
|----------|--------|
| `DATABASE_URL` | `postgresql://pcp:...@localhost:5432/pcp_homol?schema=public` |
| `POSTGRES_PORT` | `5432` (porta publicada pelo `docker-compose.yml`) |
| `BACKEND_PORT` | `3000` |
| `CORS_ORIGIN` | `http://localhost:5175` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD_HASH` | primeiro administrador (só com a tabela de usuários vazia) |

### pcp-homol-web (`.env`)

| Variável | Uso |
|----------|-----|
| `VITE_API_URL` | Deixar vazio em dev: o Vite faz proxy de `/api` para a porta 3000 |
| `VITE_AMBIENTE` | Selo no menu lateral (ex.: `Homologação`); vazio em produção |

### pcp-homol-migracao (`.env`)

| Variável | Padrão |
|----------|--------|
| `DATABASE_URL` | mesmo da API |
| `LEGACY_DATA_PATH` | pasta com a cópia final do legado |
| `LEGACY_DATA_PATH_FALLBACK` | cópia anterior, só para arquivos ausentes na final |

---

## Subir o ambiente (dia a dia)

A partir da raiz do clone:

```bash
# 1. Banco
cd pcp-homol-api
docker compose up -d

# 2. API (terminal 1)
npm run start:dev

# 3. Frontend (terminal 2)
cd ../pcp-homol-web
npm run dev
```

---

## URLs em desenvolvimento

| Serviço | URL |
|---------|-----|
| API health | http://localhost:3000/api/health |
| Frontend (`npm run dev`) | http://localhost:5176 |
| Frontend (`vite preview`) | http://localhost:5175 |
| PostgreSQL | `localhost:${POSTGRES_PORT}` / DB `pcp_homol` |

Produção (nginx + systemd): `20-producao.md`.

---

## Convenções

| Pasta | Convenção |
|-------|-----------|
| API | Módulos NestJS por domínio PCP |
| Web | Rotas por área; consome só REST |
| Migração | CLI; não vai para produção; conferências são somente leitura |
| Docs | Atualizar antes de implementar |

Próximos passos: `08-proximos-passos.md` e `24-plano-ajustes-pendentes.md`.
