/**
 * Parte da conferência (npm run conferir) que prova que NADA do PCP antigo ficou de fora:
 *
 *   4. Arquivo completo: cada registro ativo/sobrescrito de cada .DAT do PCP está no LegadoRegistro
 *   5. Tabelas novas (geradas dos FDs): linhas e preenchimento campo a campo × legado
 *   6. Inventário: todo .DAT citado nos programas do PCP (PC1*.COB) e o destino dele
 *
 * Somente leitura.
 */

import * as fs from 'fs';
import { join, resolve } from 'path';
import { PrismaClient } from '@prisma/client';
import { caminhoLegado } from './parse-dat';
import { lerRegistrosMicroFocus } from './micro-focus';
import { decodificarCampo } from './cobol/fd';
import { ARQUIVOS_PCP, ler } from './migrar-legado';
import type { ModeloGerado } from './gerar-modelos-legado';

const MODELOS: ModeloGerado[] = JSON.parse(
  fs.readFileSync(resolve(__dirname, 'cobol/modelos-gerados.json'), 'utf8'),
);

export type Completude = { markdown: string; problemas: number };

const vazio = (v: string | null) => v == null || /^[0\s.,+-]*$/.test(v);

export async function conferirCompletude(prisma: PrismaClient): Promise<Completude> {
  const L: string[] = [];
  let problemas = 0;

  // ---------------------------------------------------------------- 4
  const noBanco = await prisma.$queryRawUnsafe<{ arquivo: string; situacao: string; n: number }[]>(
    `select arquivo, situacao::text, count(*)::int n from "LegadoRegistro" group by 1, 2`,
  );
  const contaBanco = (a: string, s: string) => noBanco.find((x) => x.arquivo === a && x.situacao === s)?.n ?? 0;

  L.push('## 4. Arquivo completo (LegadoRegistro)');
  L.push('');
  L.push('Cada registro de cada arquivo do PCP antigo, decodificado pelo FD COBOL, guardado em JSON (`LegadoRegistro.dados`).');
  L.push('"Ativos" = referenciados pelo .IDX; "sobrescritos" = cópias antigas fora do índice (histórico);');
  L.push('"órfãos" = ativos cuja OP já não existe no PCPA28I. Registros **excluídos** pelo usuário no sistema antigo não entram.');
  L.push('');
  L.push('| Arquivo | FD | Ativos no legado | Sobrescritos no legado | Outro tamanho (ignorado) | Ativo no banco | Órfão no banco | Sobrescrito no banco | Situação |');
  L.push('|---|---|---:|---:|---:|---:|---:|---:|---|');
  for (const [arquivo, programa] of ARQUIVOS_PCP) {
    const caminho = caminhoLegado(arquivo);
    if (!fs.existsSync(caminho)) {
      L.push(`| ${arquivo} | — | — | — | — | — | — | — | arquivo não existe |`);
      continue;
    }
    const mf = lerRegistrosMicroFocus(caminho);
    const lido = ler(arquivo, programa);
    const at = lido?.ativos.length ?? 0;
    const so = lido?.sobrescritos.length ?? 0;
    const outro = mf.ativos.length + mf.foraDoIndice.length - at - so;
    const bA = contaBanco(arquivo, 'ATIVO');
    const bO = contaBanco(arquivo, 'ORFAO');
    const bS = contaBanco(arquivo, 'SOBRESCRITO');
    const ok = bA + bO === at && bS === so;
    if (!ok) problemas++;
    L.push(
      `| ${arquivo} | ${lido?.fd.programa ?? '—'} | ${at} | ${so} | ${outro || ''} | ${bA} | ${bO || ''} | ${bS || ''} | ${ok ? 'ok' : '**DIFERENTE**'} |`,
    );
  }

  // ---------------------------------------------------------------- 5
  L.push('');
  L.push('## 5. Tabelas novas (geradas dos FDs)');
  L.push('');
  L.push('Arquivos que não tinham migração própria. Linhas = chaves distintas do legado (fica o último registro por chave).');
  L.push('Campos = colunas cujo preenchimento no banco é igual ao do legado (número de registros com valor).');
  L.push('');
  L.push('| Arquivo | Tabela | Chaves no legado | Linhas no banco | Campos iguais | Campos diferentes | Situação |');
  L.push('|---|---|---:|---:|---:|---|---|');
  for (const m of MODELOS) {
    const lido = ler(m.arquivo, m.programa);
    const ativos = lido?.ativos ?? [];
    // último registro por chave (mesma regra da carga)
    const porChave = new Map<string, Buffer>();
    for (const r of ativos) {
      const k = lido!.fd.chave
        .map((n) => {
          const c = lido!.fd.campos.find((x) => x.nome === n);
          return c ? (decodificarCampo(r.dados, c) ?? '') : '';
        })
        .join('|');
      porChave.set(k, r.dados);
    }
    const linhas = await prisma.$queryRawUnsafe<{ n: number }[]>(`select count(*)::int n from "${m.modelo}"`);
    const nBanco = linhas[0]?.n ?? 0;

    const campos = m.colunas.filter((c) => c.tipo === 'campo');
    const sel = campos.map((c) => `count("${c.coluna}")::int as "${c.coluna}"`).join(', ');
    const contagens = sel
      ? (await prisma.$queryRawUnsafe<Record<string, number>[]>(`select ${sel} from "${m.modelo}"`))[0]
      : {};
    const diferentes: string[] = [];
    let iguais = 0;
    for (const c of campos) {
      const campoFd = lido?.fd.campos.find((x) => x.caminho === c.origem);
      if (!campoFd) continue;
      let nLeg = 0;
      for (const buf of porChave.values()) {
        const v = decodificarCampo(buf, campoFd);
        // texto só com zeros conta como valor no banco (VarChar guarda "000"), número zero não
        if (campoFd.tipo === 'texto' ? v != null && v.trim() !== '' : !vazio(v)) nLeg++;
      }
      const nBan = contagens[c.coluna] ?? 0;
      if (nLeg === nBan) iguais++;
      else diferentes.push(`${c.coluna} (${nLeg}→${nBan})`);
    }
    const ok = nBanco === porChave.size && diferentes.length === 0;
    if (!ok) problemas++;
    L.push(
      `| ${m.arquivo} | \`${m.modelo}\` | ${porChave.size} | ${nBanco} | ${iguais} | ${diferentes.join(', ') || '—'} | ${ok ? 'ok' : '**VER**'} |`,
    );
  }

  // ---------------------------------------------------------------- 6
  L.push('');
  L.push('## 6. Inventário: todos os arquivos usados pelos programas do PCP');
  L.push('');
  L.push('Todo `.DAT` citado em `SELECT ... ASSIGN` dos fontes `PC1*.COB`, com o destino no sistema novo.');
  L.push('');
  const dirFontes = resolve(process.env.LEGACY_DATA_PATH ?? '', 'FONTES');
  const citados = new Set<string>();
  for (const f of fs.readdirSync(dirFontes).filter((x) => /^PC1.*\.cob$/i.test(x))) {
    const src = fs.readFileSync(join(dirFontes, f), 'latin1');
    for (const m of src.matchAll(/"([A-Z0-9_-]+\.DAT)"/gi)) citados.add(m[1].toUpperCase());
  }
  const carregados = new Set(ARQUIVOS_PCP.map(([a]) => a));
  const grupos: Record<string, string[]> = {
    'Carregado (tabela própria e/ou LegadoRegistro)': [],
    'Vazio no legado (nenhum registro ativo: só cabeçalho ou registros excluídos)': [],
    'Temporário/auxiliar (TMP, AUX, SORT, CTRL…) — gerado pelo sistema em tempo de execução': [],
    'Não existe na cópia': [],
    '**Com dados e NÃO carregado**': [],
  };
  for (const a of [...citados].sort()) {
    const caminho = caminhoLegado(a);
    if (carregados.has(a)) grupos['Carregado (tabela própria e/ou LegadoRegistro)'].push(a);
    else if (!fs.existsSync(caminho)) grupos['Não existe na cópia'].push(a);
    else if (/^(TMP|AUX|SORT|CTRL|TEMP|WORK|INSTALL|L-)/i.test(a) || /TMP|AUX|SORT/i.test(a))
      grupos['Temporário/auxiliar (TMP, AUX, SORT, CTRL…) — gerado pelo sistema em tempo de execução'].push(a);
    else {
      let ativos = -1;
      try {
        ativos = lerRegistrosMicroFocus(caminho).ativos.length;
      } catch {
        /* não é indexado Micro Focus */
      }
      if (ativos <= 0) grupos['Vazio no legado (nenhum registro ativo: só cabeçalho ou registros excluídos)'].push(a);
      else {
        grupos['**Com dados e NÃO carregado**'].push(`${a} (${ativos} registros)`);
        problemas++;
      }
    }
  }
  for (const [titulo, lista] of Object.entries(grupos)) {
    L.push(`- ${titulo}: ${lista.length}${lista.length ? ' — ' + lista.join(', ') : ''}`);
  }
  L.push('');
  return { markdown: L.join('\n'), problemas };
}
