/**
 * Evidência de uso de cada arquivo do legado — SOMENTE LEITURA.
 *
 * As datas dos arquivos no disco não servem (relógio do DOS/cópias: PCPA28I.DAT com data de 2007
 * guarda OPs de 2026). O uso é medido pelo conteúdo:
 *   1. Datas dentro dos registros (LegadoRegistro.dados, situação ATIVO): todo trio ano/mês/dia
 *      ou par ano/mês do mesmo objeto JSON (ex.: opAno/opMes/opDia, anoPedido/mesPedido/diaPedido).
 *   2. Registros novos/alterados entre as cópias do legado (junho2017 → … → BACKUP20251107 → raiz),
 *      comparando o conteúdo de cada registro ativo — vale também para cadastros sem data.
 *      A data de cada cópia é a da última OP do PCPA28I que ela contém.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import { join } from 'path';
import type { PrismaClient } from '@prisma/client';
import { lerRegistrosMicroFocus } from '../micro-focus';
import { lerFdsDoPrograma, registroParaObjeto } from '../cobol/fd';

export type CampoData = { campo: string; max: string; naJanela: number; total: number };

export type EvidenciaArquivo = {
  arquivo: string;
  registros: number;
  /** Campo de data com a data mais recente (null = arquivo sem data) */
  data: CampoData | null;
  porAno: Record<string, number>;
  /** Diferença entre cada par de cópias consecutivas (null = arquivo ausente em alguma delas) */
  periodos: Periodo[];
};

export type Copia = { dir: string; nome: string; data: string };
export type Periodo = { de: string; ate: string; novos: number; removidos: number };

export type Janela = { ini: string; fim: string };

/** Data ISO válida (1990 ≤ ano ≤ 2030) ou null. */
function iso(ano: unknown, mes: unknown, dia: unknown): string | null {
  const a = Number(ano);
  const m = Number(mes);
  const d = dia === undefined ? 1 : Number(dia);
  if (!Number.isInteger(a) || a < 1990 || a > 2030) return null;
  if (!Number.isInteger(m) || m < 1 || m > 12) return null;
  if (!Number.isInteger(d) || d < 1 || d > 31) return null;
  return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Variantes do nome com Ano → Mes/Dia: opAno→opMes, anoPedido→mesPedido, baixaOpAnoLcto→baixaOpMesLcto. */
function irmaos(k: string): { mes: string; dia: string } | null {
  if (/^ano/.test(k)) return { mes: k.replace(/^ano/, 'mes'), dia: k.replace(/^ano/, 'dia') };
  if (/Ano/.test(k)) return { mes: k.replace('Ano', 'Mes'), dia: k.replace('Ano', 'Dia') };
  return null;
}

/** Percorre o JSON (objetos aninhados; listas só no 1º item, para não contar itens como registros). */
function datasDoRegistro(obj: unknown, prefixo: string, out: Map<string, string>) {
  if (Array.isArray(obj)) {
    if (obj.length) datasDoRegistro(obj[0], `${prefixo}[]`, out);
    return;
  }
  if (!obj || typeof obj !== 'object') return;
  const o = obj as Record<string, unknown>;
  for (const [k, v] of Object.entries(o)) {
    if (v && typeof v === 'object') {
      datasDoRegistro(v, prefixo ? `${prefixo}.${k}` : k, out);
      continue;
    }
    const ir = irmaos(k);
    if (!ir || !(ir.mes in o)) continue;
    const d = iso(v, o[ir.mes], o[ir.dia]);
    if (d) out.set(prefixo ? `${prefixo}.${k}` : k, d);
  }
}

export async function evidenciaPorDatas(
  prisma: PrismaClient,
  janela: Janela,
): Promise<Map<string, EvidenciaArquivo>> {
  const res = new Map<string, EvidenciaArquivo>();
  const arquivos = await prisma.$queryRaw<{ arquivo: string; n: bigint }[]>`
    SELECT arquivo, count(*) AS n FROM "LegadoRegistro" WHERE situacao = 'ATIVO' GROUP BY arquivo ORDER BY arquivo`;
  const anoFim = Number(janela.fim.slice(0, 4));
  for (const { arquivo, n } of arquivos) {
    const campos = new Map<string, { max: string; naJanela: number; total: number; porAno: Record<string, number> }>();
    let ultimoId = 0;
    for (;;) {
      const lote = await prisma.$queryRaw<{ id: number; dados: unknown }[]>`
        SELECT id, dados FROM "LegadoRegistro"
        WHERE arquivo = ${arquivo} AND situacao = 'ATIVO' AND id > ${ultimoId}
        ORDER BY id LIMIT 20000`;
      if (!lote.length) break;
      ultimoId = lote[lote.length - 1].id;
      for (const r of lote) {
        const ds = new Map<string, string>();
        datasDoRegistro(r.dados, '', ds);
        for (const [campo, d] of ds) {
          let c = campos.get(campo);
          if (!c) campos.set(campo, (c = { max: d, naJanela: 0, total: 0, porAno: {} }));
          c.total++;
          if (d > c.max && d <= `${anoFim + 2}-12-31`) c.max = d;
          if (d >= janela.ini && d <= janela.fim) c.naJanela++;
          const ano = d.slice(0, 4);
          c.porAno[ano] = (c.porAno[ano] ?? 0) + 1;
        }
      }
    }
    // Campo representativo: o que tem mais registros na janela; empate → data mais recente
    let melhor: [string, (typeof campos extends Map<string, infer V> ? V : never)] | null = null;
    for (const e of campos) {
      if (!melhor || e[1].naJanela > melhor[1].naJanela || (e[1].naJanela === melhor[1].naJanela && e[1].max > melhor[1].max))
        melhor = e;
    }
    res.set(arquivo, {
      arquivo,
      registros: Number(n),
      data: melhor ? { campo: melhor[0], max: melhor[1].max, naJanela: melhor[1].naJanela, total: melhor[1].total } : null,
      porAno: melhor ? melhor[1].porAno : {},
      periodos: [],
    });
  }
  return res;
}

function acharArquivo(dir: string, nome: string): string | null {
  if (!fs.existsSync(dir)) return null;
  const f = fs.readdirSync(dir).find((x) => x.toUpperCase() === nome.toUpperCase());
  return f ? join(dir, f) : null;
}

const cacheHashes = new Map<string, Map<string, number> | null>();

function hashes(caminho: string): Map<string, number> | null {
  if (cacheHashes.has(caminho)) return cacheHashes.get(caminho)!;
  let m: Map<string, number> | null = new Map();
  try {
    for (const r of lerRegistrosMicroFocus(caminho).ativos) {
      const h = crypto.createHash('sha1').update(r.dados).digest('hex');
      m.set(h, (m.get(h) ?? 0) + 1);
    }
  } catch {
    m = null;
  }
  cacheHashes.set(caminho, m);
  return m;
}

/** Data de cada cópia = última OP (OP-DATA) no PCPA28I dela. Ordena da mais antiga para a final. */
export function datarCopias(dirLegado: string, subpastas: string[]): Copia[] {
  const fd = lerFdsDoPrograma(join(dirLegado, 'FONTES', 'PC1028.COB'), 'PCPA28I.DAT')[0];
  const copias: Copia[] = [];
  for (const sub of [...subpastas, '.']) {
    const dir = join(dirLegado, sub);
    const arq = acharArquivo(dir, 'PCPA28I.DAT');
    if (!arq) continue;
    let max = '';
    for (const r of lerRegistrosMicroFocus(arq).ativos) {
      const o = registroParaObjeto(r.dados, fd) as Record<string, unknown>;
      const d = iso(o.opAno, o.opMes, o.opDia);
      if (d && d > max) max = d;
    }
    copias.push({ dir, nome: sub === '.' ? 'cópia final' : sub, data: max });
  }
  return copias.sort((a, b) => a.data.localeCompare(b.data));
}

/** Para cada par de cópias consecutivas: registros ativos novos/alterados e removidos. */
export function periodosDeAlteracao(copias: Copia[], arquivo: string): Periodo[] {
  const res: Periodo[] = [];
  for (let i = 1; i < copias.length; i++) {
    const a = acharArquivo(copias[i - 1].dir, arquivo);
    const d = acharArquivo(copias[i].dir, arquivo);
    const ha = a ? hashes(a) : null;
    const hd = d ? hashes(d) : null;
    if (!ha || !hd) continue;
    let novos = 0;
    let removidos = 0;
    for (const [h, n] of hd) novos += Math.max(0, n - (ha.get(h) ?? 0));
    for (const [h, n] of ha) removidos += Math.max(0, n - (hd.get(h) ?? 0));
    res.push({ de: copias[i - 1].data, ate: copias[i].data, novos, removidos });
  }
  return res;
}
