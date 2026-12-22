/**
 * Remove processos produtivos criados a partir de LIXO pela leitura antiga por passo fixo
 * (PCPA70XI/PCPA70C desalinhados geravam "códigos" como "00000 000000000" ou "1525   P1").
 *
 * Só apaga o processo que atende TODAS as condições:
 *   1. o produtoCodigo não existe em nenhum registro ATIVO de PCPA70I, PCPA70XI ou PCPA70C;
 *   2. nenhuma OP usa esse produtoCodigo;
 *   3. não tem produto vinculado (produtoId nulo);
 *   4. foi criado ANTES de --ate (padrão 2026-08-01): processos criados no sistema novo
 *      depois da migração nunca são tocados.
 * As operações do processo saem junto (onDelete: Cascade). A lista apagada vai para
 * conferencia/processos-lixo-removidos.csv.
 *
 * Uso: npm run limpar:processos-lixo [-- --aplicar] [-- --ate=2026-08-01]
 */

import { config } from 'dotenv';
import * as fs from 'fs';
import { join, resolve } from 'path';
import { PrismaClient } from '@prisma/client';
import { caminhoLegado, parseRegistro } from './parse-dat';
import {
  INDEXED_PCPA70C,
  INDEXED_PCPA70I,
  INDEXED_PCPA70XI,
  lerRegistrosIndexados,
} from './ler-indexed-dat';
import { LAYOUT_PCPA70I } from './layouts/pcpa70i';
import { LAYOUT_PCPA70XI } from './layouts/pcpa70xi';
import { LAYOUT_PCPA70C } from './layouts/pcpa70c';
import { normalizarProdutoCodigo } from './migracao-utils';

config({ path: resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const APLICAR = process.argv.includes('--aplicar');
const ATE = process.argv.find((a) => a.startsWith('--ate='))?.slice(6) ?? '2026-08-01';

function codigosLegado(): Set<string> {
  const codigos = new Set<string>();
  const fontes = [
    ['PCPA70I.DAT', INDEXED_PCPA70I, LAYOUT_PCPA70I],
    ['PCPA70XI.DAT', INDEXED_PCPA70XI, LAYOUT_PCPA70XI],
    ['PCPA70C.DAT', INDEXED_PCPA70C, LAYOUT_PCPA70C],
  ] as const;
  for (const [arquivo, cfg, layout] of fontes) {
    for (const buf of lerRegistrosIndexados(caminhoLegado(arquivo), cfg)) {
      const r = parseRegistro(buf, layout);
      const c = normalizarProdutoCodigo(String(r.produto ?? ''));
      if (c) codigos.add(c);
    }
  }
  return codigos;
}

async function main() {
  console.log(APLICAR ? 'Modo: APLICAR' : 'Modo: simulação (use -- --aplicar para apagar)');
  console.log(`Só processos criados antes de ${ATE}`);
  const legado = codigosLegado();

  const candidatos = await prisma.$queryRawUnsafe<
    { id: number; codigo: string; operacoes: number; criado: Date }[]
  >(
    `select p.id, p."produtoCodigo" as codigo, p."createdAt" as criado,
            (select count(*) from "ProcessoOperacao" o where o."processoId" = p.id)::int as operacoes
       from "ProcessoProdutivo" p
      where p."produtoId" is null
        and p."createdAt" < $1::date
        and not exists (select 1 from "OrdemProducao" op where op."produtoCodigo" = p."produtoCodigo")`,
    ATE,
  );
  const lixo = candidatos.filter((c) => !legado.has(normalizarProdutoCodigo(c.codigo)));

  fs.mkdirSync(resolve(__dirname, '../conferencia'), { recursive: true });
  fs.writeFileSync(
    join(resolve(__dirname, '../conferencia'), 'processos-lixo-removidos.csv'),
    '﻿id;produtoCodigo;operacoes;criado\n' +
      lixo.map((l) => `${l.id};"${l.codigo.replace(/"/g, '""')}";${l.operacoes};${l.criado.toISOString().slice(0, 10)}`).join('\n') +
      '\n',
  );

  const ops = lixo.reduce((a, l) => a + l.operacoes, 0);
  console.log(`  ${legado.size} códigos de processo ativos no legado`);
  console.log(`  ${lixo.length} processos lixo (${ops} operações junto)`);

  if (APLICAR && lixo.length) {
    const r = await prisma.processoProdutivo.deleteMany({ where: { id: { in: lixo.map((l) => l.id) } } });
    console.log(`✓ ${r.count} processos apagados`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
