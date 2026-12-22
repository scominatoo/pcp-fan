/**
 * Carga do PCP antigo guiada pelos FDs COBOL.
 *
 *   1. Tabelas tipadas dos arquivos que não tinham migração (ARQUIVOS_NOVOS → modelos-gerados.json)
 *   2. LegadoRegistro: TODOS os registros de TODOS os arquivos do PCP, decodificados em JSON:
 *        ATIVO       — referenciado pelo .IDX
 *        SOBRESCRITO — cópia antiga fora do .IDX (ex.: pedidos com número reaproveitado)
 *        ORFAO       — ativo, mas a OP pai não existe mais no PCPA28I
 *      Registros marcados como excluídos (tipo 2) não entram: foram apagados pelo usuário.
 *
 * Idempotente: cada tabela/arquivo é apagado e recarregado.
 *   3. Complemento dos cadastros já migrados com os campos que faltavam (completar-cadastros-legado.ts)
 *
 * Uso: npm run migrar:legado [-- --so-tipadas | --so-arquivo | --so-complementos]
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import * as fs from 'fs';
import { Prisma, PrismaClient } from '@prisma/client';
import { caminhoLegado } from './parse-dat';
import { lerRegistrosMicroFocus, type RegistroMicroFocus } from './micro-focus';
import { acharFd, decodificarCampo, nomeCampo, registroParaObjeto, type Fd } from './cobol/fd';
import type { ModeloGerado } from './gerar-modelos-legado';
import { completarCadastros } from './completar-cadastros-legado';
import { ARQUIVOS_NOVOS } from './cobol/arquivos-novos';

config({ path: resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const DIR_FONTES = resolve(process.env.LEGACY_DATA_PATH ?? '/Users/scominato/FANANDRI', 'FONTES');
const LOTE = 1000;

/** Todos os arquivos do PCP que vão para o LegadoRegistro (programa preferido para o FD). */
export const ARQUIVOS_PCP: [string, string][] = ([
  ['PCPA04I.DAT', 'PC1004'], ['PCPA05I.DAT', 'PC1005'], ['PCPA15I.DAT', 'PC1004'], ['PCPA17I.DAT', 'PC1004'],
  ['PCPA18I.DAT', 'PC1018'], ['PCPA18M.DAT', 'PC1018'], ['PCPA19I.DAT', 'PC1019'], ['PCPA19II.DAT', 'PC1019'],
  ['PCPA20I.DAT', 'PC1020'], ['PCPA22I.DAT', 'PC1022'], ['PCPA22II.DAT', 'PC1022'], ['PCPA22B.DAT', 'PC1022'],
  ['PCPA23I.DAT', 'PC1025'], ['PCPA28I.DAT', 'PC1028'], ['PCPA28II.DAT', 'PC1028'], ['PCPA28E.DAT', 'PC1028'],
  ['PCPA33I.DAT', 'PC1033'], ['PCPA34I.DAT', 'PC1034'], ['PCPA34II.DAT', 'PC1034'], ['PCPA34M.DAT', 'PC1034'],
  ['PCPA34A.DAT', 'PC1034'], ['IND-COMP.DAT', 'PC1034'], ['PCPA41I.DAT', 'PC1041'], ['PCPA41II.DAT', 'PC1041'],
  ['PCPA50I.DAT', 'PC1050'], ['PCPA53I.DAT', 'PC1038'], ['PCPA53II.DAT', 'PC1038'], ['PCPA53A.DAT', 'PC1038'],
  ['PCPA64I.DAT', 'PC1064'], ['PCPA65I.DAT', 'PC1065'], ['PCPA66I.DAT', 'PC1066'], ['PCPA68I.DAT', 'PC1068'],
  ['PCPA69I.DAT', 'PC1069'], ['PCPA70I.DAT', 'PC1070'], ['PCPA70XI.DAT', 'PC1070'], ['PCPA70C.DAT', 'PC1070'],
  ['PCPA71I.DAT', 'PC1071'], ['PCPA73I.DAT', 'PC1073'], ['PCPA73II.DAT', 'PC1073'], ['PCPA76I.DAT', 'PC1076'],
  ['PCPA86I.DAT', 'PC1086'], ['PCPA94I.DAT', 'PC1094'], ['PCPA102I.DAT', 'PC1102'], ['PCPA103I.DAT', 'PC1103'],
  ['PCPA106I.DAT', 'PC1106'], ['PCPA109I.DAT', 'PC1109'], ['PCPA113I.DAT', 'PC1113'], ['PCPA129I.DAT', 'PC1129'],
  ['PCPA132I.DAT', 'PC1132'], ['CONT_OP5.DAT', 'PC1028'], ['ABERTO.DAT', 'PC1028'], ['DEL70XI.DAT', 'PC1070'],
  // Demais arquivos com dados citados pelos PC1*.COB (financeiro/fiscal/antigos) — ver ARQUIVOS_NOVOS
  ...ARQUIVOS_NOVOS.map((a): [string, string] => [a.arquivo, a.programa]),
] as [string, string][]).filter(([a], i, todos) => todos.findIndex(([b]) => b === a) === i);

/** Arquivos cujo 1º campo da chave é o código da OP (PCPA28I) — registro sem OP = ORFAO. */
const ARQUIVOS_DE_OP = new Set(['PCPA28II.DAT', 'PCPA28E.DAT', 'PCPA71I.DAT', 'PCPA132I.DAT']);

type Lido = { fd: Fd; ativos: RegistroMicroFocus[]; sobrescritos: RegistroMicroFocus[] };

export function ler(arquivo: string, programa: string): Lido | null {
  const caminho = caminhoLegado(arquivo);
  if (!fs.existsSync(caminho)) return null;
  const mf = lerRegistrosMicroFocus(caminho);
  const todos = mf.ativos.concat(mf.foraDoIndice);
  if (!todos.length) return null;
  const freq = new Map<number, number>();
  for (const r of todos) freq.set(r.tamanho, (freq.get(r.tamanho) ?? 0) + 1);
  const tamanho = [...freq.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const fd = acharFd(DIR_FONTES, arquivo, tamanho, [programa]);
  if (!fd) throw new Error(`${arquivo}: FD de ${tamanho} bytes não encontrado`);
  // Registros de outro tamanho (lixo/sistema intercalado) não são do layout
  const doLayout = (r: RegistroMicroFocus) => r.tamanho === fd.tamanho;
  return { fd, ativos: mf.ativos.filter(doLayout), sobrescritos: mf.foraDoIndice.filter(doLayout) };
}

function valoresChave(fd: Fd, dados: Buffer): string[] {
  return fd.chave.map((k) => {
    const c = fd.campos.find((x) => x.nome === k);
    return c ? (decodificarCampo(dados, c) ?? '') : '';
  });
}

// ---------------------------------------------------------------------------
// 1. Tabelas tipadas

function converter(valor: string | null, prismaTipo: string): unknown {
  if (valor == null) return null;
  if (prismaTipo.startsWith('Int')) {
    const n = Number(valor);
    return Number.isInteger(n) && Math.abs(n) <= 2147483647 ? n : null;
  }
  if (prismaTipo.startsWith('BigInt')) return /^-?\d+$/.test(valor) ? BigInt(valor) : null;
  if (prismaTipo.startsWith('Decimal')) {
    const m = prismaTipo.match(/Decimal\((\d+), (\d+)\)/);
    if (m) {
      const inteiros = Number(m[1]) - Number(m[2]);
      if (valor.replace('-', '').split('.')[0].replace(/^0+/, '').length > inteiros) return null;
    }
    return valor;
  }
  const max = Number(prismaTipo.match(/VarChar\((\d+)\)/)?.[1] ?? 0);
  return max ? valor.slice(0, max) : valor;
}

async function carregarTipadas() {
  const modelos: ModeloGerado[] = JSON.parse(
    fs.readFileSync(resolve(__dirname, 'cobol/modelos-gerados.json'), 'utf8'),
  );
  for (const m of modelos) {
    const lido = ler(m.arquivo, m.programa);
    const delegate = (prisma as unknown as Record<string, { deleteMany: () => Promise<unknown>; createMany: (a: { data: unknown[] }) => Promise<{ count: number }> }>)[
      m.modelo[0].toLowerCase() + m.modelo.slice(1)
    ];
    await delegate.deleteMany();
    if (!lido) {
      console.log(`  ${m.arquivo.padEnd(13)} vazio`);
      continue;
    }
    // Por chave fica o último registro (o que o .IDX referencia)
    const porChave = new Map<string, RegistroMicroFocus>();
    for (const r of lido.ativos) porChave.set(valoresChave(lido.fd, r.dados).join('|') || `@${r.posicao}`, r);

    const porCaminho = new Map(lido.fd.campos.map((c) => [c.caminho, c]));
    const linhas = [...porChave.values()].map((r) => {
      const obj = registroParaObjeto(r.dados, lido.fd);
      const linha: Record<string, unknown> = { posicaoLegado: r.posicao };
      for (const col of m.colunas) {
        if (col.tipo === 'campo') {
          const c = porCaminho.get(col.origem);
          linha[col.coluna] = c ? converter(decodificarCampo(r.dados, c), col.prisma) : null;
        } else {
          const v = obj[nomeCampo(col.origem.split('.').pop()!)];
          linha[col.coluna] = Array.isArray(v) && v.length ? (v as Prisma.InputJsonValue) : Prisma.DbNull;
        }
      }
      return linha;
    });
    let n = 0;
    for (let i = 0; i < linhas.length; i += LOTE) n += (await delegate.createMany({ data: linhas.slice(i, i + LOTE) })).count;
    await prisma.migracaoLog.create({
      data: {
        arquivoOrigem: m.arquivo,
        registrosLidos: lido.ativos.length,
        registrosOk: n,
        registrosErro: 0,
        mensagem: `tabela ${m.modelo} (FD ${lido.fd.programa}); ${lido.ativos.length - n} chaves repetidas (mantido o último)`,
      },
    });
    console.log(`  ${m.arquivo.padEnd(13)} → ${m.modelo.padEnd(26)} ${n} registros`);
  }
}

// ---------------------------------------------------------------------------
// 2. LegadoRegistro (arquivo completo)

async function carregarArquivoCompleto() {
  // OPs existentes no PCPA28I (para marcar órfãos)
  const op = ler('PCPA28I.DAT', 'PC1028');
  const opsVivas = new Set(op ? op.ativos.map((r) => valoresChave(op.fd, r.dados)[0]) : []);

  const resumo: string[] = [];
  for (const [arquivo, programa] of ARQUIVOS_PCP) {
    const lido = ler(arquivo, programa);
    await prisma.legadoRegistro.deleteMany({ where: { arquivo } });
    if (!lido) continue;

    const conta = { ATIVO: 0, SOBRESCRITO: 0, ORFAO: 0 };
    const linhas: Prisma.LegadoRegistroCreateManyInput[] = [];
    const empilhar = (r: RegistroMicroFocus, base: 'ATIVO' | 'SOBRESCRITO') => {
      const chave = valoresChave(lido.fd, r.dados);
      const situacao =
        base === 'ATIVO' && ARQUIVOS_DE_OP.has(arquivo) && !opsVivas.has(chave[0]) ? 'ORFAO' : base;
      conta[situacao]++;
      linhas.push({
        arquivo,
        programa: lido.fd.programa,
        chave: chave.join('|').slice(0, 200),
        situacao,
        posicao: r.posicao,
        dados: registroParaObjeto(r.dados, lido.fd) as Prisma.InputJsonValue,
      });
    };
    lido.ativos.forEach((r) => empilhar(r, 'ATIVO'));
    lido.sobrescritos.forEach((r) => empilhar(r, 'SOBRESCRITO'));

    for (let i = 0; i < linhas.length; i += LOTE) {
      await prisma.legadoRegistro.createMany({ data: linhas.slice(i, i + LOTE) });
    }
    const txt = `${arquivo}: ${conta.ATIVO} ativos, ${conta.SOBRESCRITO} sobrescritos, ${conta.ORFAO} órfãos (FD ${lido.fd.programa})`;
    resumo.push(txt);
    console.log('  ' + txt);
  }
  await prisma.migracaoLog.create({
    data: {
      arquivoOrigem: 'LegadoRegistro',
      registrosLidos: 0,
      registrosOk: await prisma.legadoRegistro.count(),
      registrosErro: 0,
      mensagem: resumo.join('; ').slice(0, 5000),
    },
  });
}

async function main() {
  console.log('Carga do PCP antigo guiada pelos FDs COBOL');
  console.log('Origem:', process.env.LEGACY_DATA_PATH);
  const so = process.argv.find((a) => a.startsWith('--so-'))?.slice(5);
  if (!so || so === 'tipadas') {
    console.log('--- Tabelas tipadas (arquivos sem migração própria)');
    await carregarTipadas();
  }
  if (!so || so === 'arquivo') {
    console.log('--- LegadoRegistro (arquivo completo)');
    await carregarArquivoCompleto();
  }
  if (!so || so === 'complementos') {
    console.log('--- Complemento dos cadastros já migrados');
    await completarCadastros(prisma);
  }
  console.log('✓ Concluído');
}

if (require.main === module) {
  main()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
