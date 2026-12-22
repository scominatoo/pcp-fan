# pcp-homol-migracao

Ferramenta CLI para migrar arquivos `.DAT` do COBOL (Micro Focus) para o PostgreSQL da API.

> **Não vai para produção** — roda poucas vezes na homologação e no corte de dados.

## Repositórios relacionados

| Repo | Função |
|------|--------|
| [pcp-homol-api](../pcp-homol-api) | Dono do `schema.prisma` e das migrations |
| [pcp-homol-docs](../pcp-homol-docs) | Layouts e calibração INDEXED |

## Pré-requisitos

- Node.js 20+
- PostgreSQL rodando (`docker compose up -d` na API)
- Migrations aplicadas na API (`npx prisma migrate dev`)
- Pasta legada em `LEGACY_DATA_PATH` (padrão: `/Users/scominato/FANANDRI`)

## Primeira execução

```bash
cp .env.example .env
npm install
npm run prisma:generate
npm run migrar:cadastros
```

## Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run migrar:cadastros` | Grupos, classificações, produtos e matéria-prima |
| `npm run validar:indexed` | Valida calibração INDEXED (`PCPA18I`, `PCPA22I`) |
| `npm run validar:arquivo` | Valida tamanho sequencial (`PCPA28I.DAT 64`) |
| `npm run gerar:modelos-legado` | Gera `prisma/legado-gerado.prisma` + `src/cobol/modelos-gerados.json` a partir dos FDs COBOL (`ARQUIVOS_NOVOS`) |
| `npm run migrar:legado` | **Rodar por último.** Tabelas novas, `LegadoRegistro` (todos os arquivos, inclusive cópias sobrescritas e órfãos) e complemento dos cadastros (`--so-tipadas`, `--so-arquivo`, `--so-complementos`) |
| `npm run limpar:processos-lixo` | Apaga `ProcessoProdutivo` lixo (sem processo no legado, sem OP, sem produto) |
| `npm run conferir` | Conferência legado × banco (só leitura) → `docs/21-conferencia-migracao.md` + `conferencia/*.csv` |
| `npm run corrigir:chaves-acento` | Corrige códigos com acento corrompido (simula; `-- --aplicar` grava) |
| `npm run prisma:generate` | Regenera cliente Prisma |

## Schema Prisma

O arquivo `prisma/schema.prisma` é uma **cópia** do repositório `pcp-homol-api`.  
Quando o schema mudar na API, copie novamente antes de rodar a migração de dados.

## Documentação

Calibração INDEXED e ordem de carga: **[06-migracao-dados-legados.md](../pcp-homol-docs/docs/06-migracao-dados-legados.md)**
