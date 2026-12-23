/**
 * Rotinas do sistema antigo em uso × sistema novo — SOMENTE LEITURA.
 *
 * 1. Menu PC1000 → programas → arquivos que cada um grava (rotinas/legado-programas.ts)
 * 2. Evidência de uso de cada arquivo: datas nos registros e registros alterados entre as cópias
 *    do legado (2017, 11/2022, 01/2023, 11/2025, final) (rotinas/evidencia-uso.ts)
 * 3. Classificação de cada programa e comparação com o sistema novo (rotinas/cobertura-novo.ts)
 *
 * Janela "em uso": 12 meses até a última OP cadastrada no legado (PCPA28I).
 *
 * Saídas:
 *   ../pcp-homol-docs/docs/23-rotinas-em-uso.md
 *   ./conferencia/rotinas-em-uso.csv
 *
 * Uso: npm run rotinas
 */

import { config } from 'dotenv';
import * as fs from 'fs';
import { resolve, join } from 'path';
import { Prisma, PrismaClient } from '@prisma/client';
import { lerMenu, lerProgramas, MENUS_PCP, type OpcaoMenu, type Programa } from './rotinas/legado-programas';
import {
  evidenciaPorDatas,
  datarCopias,
  periodosDeAlteracao,
  type Copia,
  type EvidenciaArquivo,
  type Janela,
  type Periodo,
} from './rotinas/evidencia-uso';
import { COBERTURA, FORA_DO_ESCOPO, type ItemCobertura } from './rotinas/cobertura-novo';

config({ path: resolve(__dirname, '../.env') });

const DIR_LEGADO = process.env.LEGACY_DATA_PATH ?? '/Users/scominato/FANANDRI';
/** Cópias antigas do legado (subpastas), comparadas em sequência até a cópia final (raiz). */
const COPIAS = ['junho2017', 'backupfanandri', 'backup20230111', 'BACKUP20251107'];
const ARQ_DOC = resolve(__dirname, '../../pcp-homol-docs/docs/23-rotinas-em-uso.md');
const ARQ_CSV = resolve(__dirname, '../conferencia/rotinas-em-uso.csv');

/** Arquivos de trabalho do próprio programa (não indicam uso por si). */
const TEMPORARIO = /^(TMP|AUX|SORT|CTRL|IND-|L-ESTOUR|C-PROD|DEL70XI|ABERTO|CONT_OP5|REQUIS)/i;

type Classe = 'EM USO' | 'INCERTO' | 'INDÍCIO' | 'USO ANTIGO' | 'SEM RASTRO' | 'SEM DADOS' | 'INEXISTENTE';

type Linha = {
  opcoes: OpcaoMenu[];
  prog: Programa;
  classe: Classe;
  provavel: boolean;
  ultimo: string | null;
  /** Último período entre cópias em que algum arquivo próprio mudou */
  ultimaAlteracao: Periodo | null;
  naJanela: number;
  novosRecentes: number;
  evidencia: string;
  cobertura: ItemCobertura;
};

type Indicadores = {
  primeira: number;
  ultima: number;
  total: number;
  baixada: number;
  baixadaMp: number;
  baixadaProd: number;
  opEm2007: number;
  req: number;
  reqEm2007: number;
};

const prisma = new PrismaClient();

const br = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '—');
const n = (x: number) => x.toLocaleString('pt-BR');
const periodo = (p: Periodo) => `${br(p.de)}–${br(p.ate)}`;
const mudou = (p: Periodo) => p.novos + p.removidos > 0;
/** Uso = inclusão/alteração. Só exclusão (ex.: expurgo de 192 mil baixas do PCPA132I) não conta. */
const incluiu = (p: Periodo) => p.novos > 0;
const numeroPrograma = (p: string) => p.match(/^PC(\d{4})/)?.[1] ?? null;
const numeroArquivo = (a: string) => a.match(/^PCPA(\d+)/)?.[1]?.padStart(4, '0').replace(/^0(\d{3})$/, '1$1') ?? null;

async function main() {
  // ------------------------------------------------------------ janela
  const [{ fim }] = await prisma.$queryRaw<{ fim: Date }[]>`
    SELECT max(make_date((dados->>'opAno')::int, (dados->>'opMes')::int, (dados->>'opDia')::int)) AS fim
    FROM "LegadoRegistro"
    WHERE arquivo = 'PCPA28I.DAT' AND situacao = 'ATIVO'
      AND dados->>'opAno' ~ '^(199|20[0-3])[0-9]$'
      AND dados->>'opMes' ~ '^[0-9]{1,2}$' AND (dados->>'opMes')::int BETWEEN 1 AND 12
      AND dados->>'opDia' ~ '^[0-9]{1,2}$' AND (dados->>'opDia')::int BETWEEN 1 AND 28`;
  const fimIso = fim.toISOString().slice(0, 10);
  const ini = new Date(fim);
  ini.setUTCFullYear(ini.getUTCFullYear() - 1);
  ini.setUTCDate(ini.getUTCDate() + 1);
  const janela: Janela = { ini: ini.toISOString().slice(0, 10), fim: fimIso };
  console.log(`Janela: ${janela.ini} a ${janela.fim}`);

  // ------------------------------------------------------------ menu e programas
  const menu = lerMenu(DIR_LEGADO);
  const programas = lerProgramas(DIR_LEGADO, [...new Set(menu.flatMap((o) => o.programas))]);
  const gravadosPcp = new Set<string>();
  for (const o of menu.filter((x) => MENUS_PCP.has(x.menu)))
    for (const p of o.programas) programas.get(p)!.grava.forEach((a) => gravadosPcp.add(a));
  const relevante = (p: Programa, o: OpcaoMenu) =>
    MENUS_PCP.has(o.menu) || p.grava.some((a) => gravadosPcp.has(a) && !TEMPORARIO.test(a));

  // ------------------------------------------------------------ evidência por arquivo
  console.log('Datando as cópias do legado…');
  const copias = datarCopias(DIR_LEGADO, COPIAS);
  const final = copias[copias.length - 1];
  console.log(copias.map((c) => `  ${c.nome}: ${c.data}`).join('\n'));
  console.log('Lendo datas do LegadoRegistro…');
  const evid = await evidenciaPorDatas(prisma, janela);
  const arquivosGravados = new Set([...programas.values()].flatMap((p) => p.grava).filter((a) => !TEMPORARIO.test(a)));
  console.log(`Comparando ${arquivosGravados.size} arquivos entre ${copias.length} cópias…`);
  for (const a of arquivosGravados) {
    const e: EvidenciaArquivo = evid.get(a) ?? { arquivo: a, registros: 0, data: null, porAno: {}, periodos: [] };
    e.periodos = periodosDeAlteracao(copias, a);
    evid.set(a, e);
  }
  const recentes = (e: EvidenciaArquivo | undefined) => e?.periodos.find((p) => p.ate === final.data)?.novos ?? 0;
  const ultimaAlteracao = (e: EvidenciaArquivo | undefined) => [...(e?.periodos ?? [])].reverse().find(incluiu) ?? null;
  const arquivoEmUso = (a: string) => {
    const e = evid.get(a);
    return !!e && ((e.data?.naJanela ?? 0) > 0 || recentes(e) > 0);
  };

  // Dono do arquivo: o gravador cujo número bate com o do arquivo (PCPA22I ↔ PC1022, PCPA129I ↔ PC1129
  // dentro do PC1128); sem correspondência, o único gravador; senão, compartilhado.
  const gravadores = new Map<string, string[]>();
  for (const p of programas.values()) for (const a of p.grava) gravadores.set(a, [...(gravadores.get(a) ?? []), p.nome]);
  const donos = (a: string): string[] => {
    const g = gravadores.get(a) ?? [];
    const num = numeroArquivo(a);
    const porNumero = g.filter((p) => {
      const pr = programas.get(p)!;
      return [p, ...pr.subprogramas].some((x) => numeroPrograma(x) === num);
    });
    if (porNumero.length) return porNumero;
    return g.length === 1 ? g : [];
  };

  // ------------------------------------------------------------ classificação
  const porPrograma = new Map<string, OpcaoMenu[]>();
  for (const o of menu)
    for (const p of o.programas) {
      if (!relevante(programas.get(p)!, o)) continue;
      porPrograma.set(p, [...(porPrograma.get(p) ?? []), o]);
    }

  const linhas: Linha[] = [];
  for (const [nome, opcoes] of porPrograma) {
    const prog = programas.get(nome)!;
    const dados = prog.grava.filter((a) => !TEMPORARIO.test(a));
    const proprios = dados.filter((a) => donos(a).includes(nome));
    const compartilhados = dados.filter((a) => !proprios.includes(a));
    let ultimo: string | null = null;
    let ultAlt: Periodo | null = null;
    let naJanela = 0;
    let novos = 0;
    const partes: string[] = [];
    for (const a of proprios) {
      const e = evid.get(a);
      if (!e) continue;
      if (e.data && (!ultimo || e.data.max > ultimo)) ultimo = e.data.max;
      naJanela += e.data?.naJanela ?? 0;
      novos += recentes(e);
      const ua = ultimaAlteracao(e);
      if (ua && (!ultAlt || ua.ate > ultAlt.ate)) ultAlt = ua;
      const bits: string[] = [];
      if (e.data) bits.push(`últ. data ${br(e.data.max)}, ${n(e.data.naJanela)} na janela`);
      if (e.periodos.length) {
        const r = recentes(e);
        bits.push(r ? `${n(r)} reg. novos/alterados após ${br(e.periodos[e.periodos.length - 1].de)}` : ua ? `última alteração ${periodo(ua)}` : 'sem alteração desde 2017');
      }
      if (!e.data && !e.periodos.length) bits.push(e.registros ? `${n(e.registros)} reg., sem data` : 'vazio');
      partes.push(`${a.replace('.DAT', '')}: ${bits.join('; ')}`);
    }
    const compartEmUso = compartilhados.filter(arquivoEmUso);
    if (compartEmUso.length)
      partes.push(`compartilhado e alterado na janela: ${compartEmUso.map((a) => a.replace('.DAT', '')).join(', ')}`);

    const temDados = proprios.some((a) => (evid.get(a)?.registros ?? 0) > 0 || (evid.get(a)?.periodos.length ?? 0) > 0);
    let classe: Classe;
    if (!prog.existeCob && !prog.existeExe) classe = 'INEXISTENTE';
    else if (naJanela > 0 || novos > 0) classe = 'EM USO';
    else if (ultAlt && ultAlt.ate >= janela.ini) classe = 'INCERTO';
    else if (proprios.length && (ultimo || ultAlt || temDados)) classe = 'USO ANTIGO';
    else if (compartEmUso.length) classe = 'INDÍCIO';
    else if (!dados.length) classe = 'SEM RASTRO';
    else classe = 'SEM DADOS';
    const provavel = classe === 'SEM RASTRO' && prog.le.some(arquivoEmUso);
    if (classe === 'SEM RASTRO')
      partes.push(provavel ? 'só lê; lê arquivos em uso → provável em uso' : 'só lê; arquivos lidos sem movimento na janela');

    const ehPcp = opcoes.some((o) => MENUS_PCP.has(o.menu));
    linhas.push({
      opcoes,
      prog,
      classe,
      provavel,
      ultimo,
      ultimaAlteracao: ultAlt,
      naJanela,
      novosRecentes: novos,
      evidencia: partes.join(' · '),
      cobertura: COBERTURA[nome] ?? (ehPcp ? { cobertura: 'NÃO EXISTE', novo: '—', falta: '(sem mapeamento)' } : FORA_DO_ESCOPO),
    });
  }

  // ------------------------------------------------------------ indicadores da OP
  // O relógio do micro do legado voltou para 01/01/2007 a partir de ~09/2025: OPs e requisições desse
  // período ficaram com data de 2007. Por isso as OPs da janela são contadas pelo NÚMERO: da menor OP
  // com data dentro da janela em diante.
  const OP_OK = Prisma.sql`
    arquivo = 'PCPA28I.DAT' AND situacao = 'ATIVO' AND dados->>'opCodigo' ~ '^[0-9]+$'
    AND dados->>'opAno' ~ '^[0-9]{4}$' AND dados->>'opMes' ~ '^[0-9]{1,2}$' AND dados->>'opDia' ~ '^[0-9]{1,2}$'
    AND (dados->>'opMes')::int BETWEEN 1 AND 12 AND (dados->>'opDia')::int BETWEEN 1 AND 31`;
  const dataOp = Prisma.sql`(make_date((dados->>'opAno')::int, (dados->>'opMes')::int, 1) + ((dados->>'opDia')::int - 1))`;
  const [{ primeira }] = await prisma.$queryRaw<{ primeira: number }[]>`
    SELECT min((dados->>'opCodigo')::int) AS primeira FROM "LegadoRegistro"
    WHERE ${OP_OK} AND (dados->>'opAno')::int BETWEEN 1990 AND 2030
      AND ${dataOp} BETWEEN ${janela.ini}::date AND ${janela.fim}::date`;
  const [ind] = await prisma.$queryRaw<
    { total: bigint; baixada: bigint; baixadaMp: bigint; baixadaProd: bigint; em2007: bigint; ultima: number }[]
  >`
    SELECT count(*) AS total,
           count(*) FILTER (WHERE dados->>'opBaixada' = 'S') AS baixada,
           count(*) FILTER (WHERE dados->>'opBaixadaMp' = 'S') AS "baixadaMp",
           count(*) FILTER (WHERE dados->>'opBaixadaProduto' = 'S') AS "baixadaProd",
           count(*) FILTER (WHERE dados->>'opAno' = '2007') AS em2007,
           max((dados->>'opCodigo')::int) AS ultima
    FROM "LegadoRegistro" WHERE ${OP_OK} AND (dados->>'opCodigo')::int >= ${primeira}`;
  const [req] = await prisma.$queryRaw<{ total: bigint; em2007: bigint }[]>`
    SELECT count(*) AS total, count(*) FILTER (WHERE dados->>'anoPedido' = '2007') AS em2007
    FROM "LegadoRegistro"
    WHERE arquivo = 'PCPA41I.DAT' AND situacao = 'ATIVO' AND dados->>'pdOp' ~ '^[0-9]{1,9}$'
      AND (dados->>'pdOp')::int >= ${primeira}`;
  const indicadores: Indicadores = {
    primeira,
    ultima: ind.ultima,
    total: Number(ind.total),
    baixada: Number(ind.baixada),
    baixadaMp: Number(ind.baixadaMp),
    baixadaProd: Number(ind.baixadaProd),
    opEm2007: Number(ind.em2007),
    req: Number(req.total),
    reqEm2007: Number(req.em2007),
  };

  escrever(linhas, janela, evid, indicadores, copias);
}

const ORDEM_CLASSE: Classe[] = ['EM USO', 'INCERTO', 'INDÍCIO', 'SEM RASTRO', 'USO ANTIGO', 'SEM DADOS', 'INEXISTENTE'];
const LACUNA = new Set(['NÃO EXISTE', 'PARCIAL', 'SÓ CONSULTA', 'SÓ HISTÓRICO']);
const FEITO = new Set(['COMPLETO', 'PARCIAL', 'SUBSTITUÍDO']);

function escrever(
  linhas: Linha[],
  janela: Janela,
  evid: Map<string, EvidenciaArquivo>,
  ind: Indicadores,
  copias: Copia[],
) {
  const ordemMenu = ['PRODUÇÃO', 'PROGRAMAÇÃO', 'ALMOXARIFADO', 'COMPRAS', 'ESTOQUE', 'QUALIDADE', 'MATERIAIS'];
  const chaveMenu = (l: Linha) => {
    const o = [...l.opcoes].sort((a, b) => ordemMenu.indexOf(a.menu) - ordemMenu.indexOf(b.menu))[0];
    const i = ordemMenu.indexOf(o.menu);
    return `${String(i < 0 ? 99 : i).padStart(2, '0')}-${o.opcao}-${l.prog.nome}`;
  };
  linhas.sort((a, b) => chaveMenu(a).localeCompare(chaveMenu(b)));
  for (const l of linhas) l.opcoes.sort((a, b) => (ordemMenu.indexOf(a.menu) + 100) % 100 - (ordemMenu.indexOf(b.menu) + 100) % 100);
  const opc = (l: Linha) => l.opcoes.map((o) => `${o.menu} ${o.opcao}${o.origem === 'EXE' ? '*' : ''}`).join('<br>');
  const rot = (l: Linha) => l.opcoes[0].rotulo || l.prog.funcao;
  const cel = (s: string | undefined) => (s ?? '').replace(/\|/g, '\\|');
  const ultimaAtividade = (l: Linha) => {
    const p: string[] = [];
    if (l.ultimo) p.push(`data ${br(l.ultimo)}`);
    if (l.ultimaAlteracao) p.push(`alterado ${periodo(l.ultimaAlteracao)}`);
    return p.join('; ') || '—';
  };
  const falta = (l: Linha) => cel(l.cobertura.falta ?? l.cobertura.obs);
  const final = copias[copias.length - 1];

  const L: string[] = [];
  L.push('# 23 — Rotinas do sistema antigo em uso × sistema novo');
  L.push('');
  L.push('> Gerado por `pcp-homol-migracao` → `npm run rotinas` (somente leitura). Não editar à mão.');
  L.push('> Onde está cada coisa no sistema novo: `src/rotinas/cobertura-novo.ts` (mantido à mão).');
  L.push('');
  L.push('## Critério');
  L.push('');
  L.push(`- **Período de uso:** ${br(janela.ini)} a ${br(janela.fim)} — os 12 meses até a última OP cadastrada no legado (PCPA28I).`);
  L.push('- As datas dos arquivos no disco **não** servem (PCPA28I.DAT está com data de 2007 e guarda OPs de 2026). O uso é medido pelo **conteúdo**:');
  L.push('  1. **datas gravadas nos registros** (ano/mês/dia de cada registro ativo, via `LegadoRegistro`);');
  L.push('  2. **registros novos ou alterados entre as cópias** do legado — vale para cadastros que não têm data. Data de cada cópia = última OP que ela contém:');
  for (const c of copias) L.push(`     - \`${c.nome}\`: ${br(c.data)}`);
  L.push('- Programa → arquivos: `SELECT`/`FD` dos fontes e os comandos `WRITE`/`REWRITE`/`DELETE` (inclui sub-programas chamados por `CALL`).');
  L.push('  O arquivo conta para o programa "dono" (mesmo número: PCPA22I ↔ PC1022; PCPA129I ↔ PC1129, chamado pelo PC1128). Arquivo gravado por vários programas sem dono claro conta só como **indício**.');
  L.push('');
  L.push('| Classe | Significado |');
  L.push('|---|---|');
  L.push(`| EM USO | Arquivo próprio teve registros com data na janela, ou registros novos/alterados depois de ${br(copias[copias.length - 2]?.data ?? null)} |`);
  L.push(`| INCERTO | Sem data na janela e sem alteração depois de ${br(copias[copias.length - 2]?.data ?? null)}, mas alterado no período anterior (que pega o começo da janela) |`);
  L.push('| INDÍCIO | Só grava arquivos compartilhados, e algum deles mudou na janela (não dá para saber qual programa gravou) |');
  L.push('| SEM RASTRO | Consulta/relatório: não grava nada. "provável" = lê arquivos que estavam sendo movimentados |');
  L.push('| USO ANTIGO | Tem dados, mas a última data e a última alteração são anteriores à janela |');
  L.push('| SEM DADOS | Os arquivos que grava estão vazios |');
  L.push('| INEXISTENTE | O menu chama, mas o programa não existe no legado |');
  L.push('');

  // ------------------------------------------------------------ resumo
  L.push('## Resumo');
  L.push('');
  const coberturas = ['COMPLETO', 'SUBSTITUÍDO', 'PARCIAL', 'SÓ CONSULTA', 'SÓ HISTÓRICO', 'NÃO EXISTE', 'INEXISTENTE'];
  L.push(`| Classe no legado | Programas | ${coberturas.join(' | ')} |`);
  L.push(`|---|---|${coberturas.map(() => '---').join('|')}|`);
  for (const c of ORDEM_CLASSE) {
    const ls = linhas.filter((l) => l.classe === c);
    if (!ls.length) continue;
    const nome = c === 'SEM RASTRO' ? `SEM RASTRO (${ls.filter((l) => l.provavel).length} prováveis)` : c;
    L.push(`| ${nome} | ${ls.length} | ${coberturas.map((k) => ls.filter((l) => l.cobertura.cobertura === k).length || '').join(' | ')} |`);
  }
  L.push(`| **Total** | **${linhas.length}** | ${coberturas.map((k) => linhas.filter((l) => l.cobertura.cobertura === k).length || '').join(' | ')} |`);
  L.push('');
  const pct = (x: number) => (ind.total ? `${Math.round((100 * x) / ind.total)}%` : '—');
  L.push(
    `OPs da janela (nº ${ind.primeira} a ${ind.ultima}): **${n(ind.total)}**. Encerradas (OP-BAIXADA = S, gravado pelo PC1028 ao encerrar): ${n(ind.baixada)} (${pct(ind.baixada)}); ` +
      `com MP baixada (OP-BAIXADA-MP): ${n(ind.baixadaMp)}; com produto baixado (OP-BAIXADA-PRODUTO): ${n(ind.baixadaProd)}. ` +
      `Requisições de MP geradas na emissão dessas OPs (PCPA41I, PC1041): **${n(ind.req)}**.`,
  );
  L.push('');
  L.push(
    `> **Relógio do legado:** a partir de ~09/2025 o micro do sistema antigo estava com a data em 01/01/2007. ${n(ind.opEm2007)} das ${n(ind.total)} OPs da janela e ` +
      `${n(ind.reqEm2007)} das ${n(ind.req)} requisições de MP ficaram gravadas com ano 2007 (as datas dos arquivos no disco também). Por isso a evidência por data subestima o uso recente; ` +
      'a comparação entre cópias e a contagem pelo número da OP não dependem do relógio.',
  );
  L.push('');

  // ------------------------------------------------------------ A
  const gravacao = linhas.filter((l) => ['EM USO', 'INCERTO', 'INDÍCIO'].includes(l.classe) && LACUNA.has(l.cobertura.cobertura));
  L.push('## A. Lacunas — o legado gravava dados no fim e o novo não faz tudo');
  L.push('');
  L.push('Programas com gravação comprovada (EM USO), provável (INCERTO) ou possível (INDÍCIO), e cobertura parcial, só consulta, só histórico ou inexistente no novo. **Prioridade para o go-live.**');
  L.push('');
  L.push('| Opção | Programa | Função | Uso no legado | Última atividade | Novo | Cobertura | O que falta |');
  L.push('|---|---|---|---|---|---|---|---|');
  for (const l of gravacao)
    L.push(`| ${opc(l)} | ${l.prog.nome} | ${cel(rot(l))} | ${l.classe} | ${ultimaAtividade(l)} | ${cel(l.cobertura.novo)} | **${l.cobertura.cobertura}** | ${falta(l)} |`);
  if (!gravacao.length) L.push('| — | | | | | | | |');
  L.push('');

  // ------------------------------------------------------------ B
  const consultas = linhas.filter((l) => l.provavel && LACUNA.has(l.cobertura.cobertura));
  L.push('## B. Consultas e relatórios sem equivalente — confirmar com o cliente');
  L.push('');
  L.push('Não gravam nada, então os dados não mostram se eram usados; mostram que os arquivos que eles leem estavam sendo movimentados. Perguntar ao cliente quais ainda tirava.');
  L.push('');
  L.push('| Opção | Programa | Função | Novo | Cobertura | O que falta |');
  L.push('|---|---|---|---|---|---|');
  for (const l of consultas) L.push(`| ${opc(l)} | ${l.prog.nome} | ${cel(rot(l))} | ${cel(l.cobertura.novo)} | **${l.cobertura.cobertura}** | ${falta(l)} |`);
  if (!consultas.length) L.push('| — | | | | | |');
  L.push('');

  // ------------------------------------------------------------ C
  const parados = linhas.filter((l) => ['USO ANTIGO', 'SEM DADOS'].includes(l.classe) && FEITO.has(l.cobertura.cobertura));
  L.push('## C. Feito no novo, mas parado no legado');
  L.push('');
  L.push('Rotinas que o sistema novo já tem, mas que o cliente **não usava mais** no legado. Na homologação, confirmar se vão passar a ser usadas (treinamento) ou se ficam fora do roteiro.');
  L.push('');
  L.push('| Opção | Programa | Função | Classe | Última atividade | Novo | Cobertura |');
  L.push('|---|---|---|---|---|---|---|');
  for (const l of parados) L.push(`| ${opc(l)} | ${l.prog.nome} | ${cel(rot(l))} | ${l.classe} | ${ultimaAtividade(l)} | ${cel(l.cobertura.novo)} | ${l.cobertura.cobertura} |`);
  if (!parados.length) L.push('| — | | | | | | |');
  L.push('');

  // ------------------------------------------------------------ tabela completa
  L.push('## Programa por programa');
  L.push('');
  L.push('`*` = opção que só existe no PC1000.EXE de 2022 (não está no fonte de 2006).');
  L.push('');
  L.push('| Opção | Programa | Função | Tipo | Grava | Classe | Evidência | Novo | Cobertura | Obs. / o que falta |');
  L.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const l of linhas) {
    const dados = l.prog.grava.filter((a) => !TEMPORARIO.test(a));
    const tipo = dados.length ? (l.prog.relatorio ? 'tela + impressão' : 'tela') : l.prog.relatorio ? 'relatório' : 'consulta';
    const classe = l.provavel ? 'SEM RASTRO (provável)' : l.classe;
    const obs = [l.cobertura.falta, l.cobertura.obs].filter(Boolean).join('. ');
    L.push(
      `| ${opc(l)} | ${l.prog.nome} | ${cel(rot(l))} | ${tipo} | ${dados.map((a) => a.replace('.DAT', '')).join(', ') || '—'} | ${classe} | ${cel(l.evidencia) || '—'} | ${cel(l.cobertura.novo)} | ${l.cobertura.cobertura} | ${cel(obs) || '—'} |`,
    );
  }
  L.push('');

  // ------------------------------------------------------------ arquivos
  L.push('## Apêndice A — atividade por arquivo');
  L.push('');
  L.push('Registros ativos com data por ano (campo de data com mais registros na janela) e registros novos/alterados entre cada par de cópias.');
  L.push('');
  const anos = Array.from({ length: 5 }, (_, i) => String(Number(janela.fim.slice(0, 4)) - 4 + i));
  const pares = copias.slice(1).map((c, i) => `${br(copias[i].data).slice(3)}→${c === final ? 'final' : br(c.data).slice(3)}`);
  L.push(`| Arquivo | Registros | Campo de data | Última data | Na janela | ${anos.join(' | ')} | ${pares.join(' | ')} |`);
  L.push(`|---|---|---|---|---|${anos.map(() => '---').join('|')}|${pares.map(() => '---').join('|')}|`);
  const gravados = new Set(linhas.flatMap((l) => l.prog.grava));
  for (const e of [...evid.values()].filter((x) => gravados.has(x.arquivo)).sort((a, b) => a.arquivo.localeCompare(b.arquivo))) {
    const porPar = copias.slice(1).map((c) => {
      const p = e.periodos.find((x) => x.ate === c.data);
      return p ? (mudou(p) ? `${n(p.novos)}${p.removidos ? ` (−${n(p.removidos)})` : ''}` : '0') : '—';
    });
    L.push(
      `| ${e.arquivo} | ${n(e.registros)} | ${e.data?.campo ?? '—'} | ${br(e.data?.max ?? null)} | ${e.data ? n(e.data.naJanela) : '—'} | ${anos.map((a) => (e.porAno[a] ? n(e.porAno[a]) : '')).join(' | ')} | ${porPar.join(' | ')} |`,
    );
  }
  L.push('');
  L.push('## Apêndice B — observações do método');
  L.push('');
  L.push('- O fonte `PC1000.COB` é de 2006; o `PC1000.EXE` em uso é de 21/12/2022 e traz a opção **162 = RELATORIO DE POSICAO OP** (`PC1078G`, fonte de 21/12/2022). A posição do `PC1078G` na lista de `CALL` do EXE (depois do PC1121, antes do PC1065) indica o menu COMPRAS.');
  L.push('- `OPEN OUTPUT`/`I-O` sozinho não conta como gravação: o legado abre `OUTPUT` para criar o arquivo quando ele não existe.');
  L.push('- PCPA66I (programação) e PCPA68I (saldo) guardam data de **entrega/competência**, não de digitação. PCPA66I é gravado por PC1066, PC1097, PC1115, PC1133/PC1133D, PC1050 e por programas do faturamento (PC1023, PC1087, PC1049).');
  L.push('- Arquivos de trabalho (TMP, AUX, SORT, IND-, CTRL, ABERTO, CONT_OP5…) não entram como evidência.');
  L.push('- Exclusões entre cópias aparecem no Apêndice A como (−n) mas **não contam como uso**: ex.: o PCPA132I (baixa de operações) perdeu 192 mil registros entre 01/2023 e 11/2025 — expurgo, sem nenhuma baixa nova.');
  L.push('- "Alterado" entre cópias = registro ativo cujo conteúdo não existe igual na cópia anterior (inclusão ou alteração). Reorganização do arquivo sem mudar o conteúdo não conta.');
  L.push('- Menus FLUXO, FATURAMENTO, FISCAL, VENDAS e MAGNÉTICO só entram quando o programa grava um arquivo que algum programa do PCP também grava.');
  L.push('');

  fs.writeFileSync(ARQ_DOC, L.join('\n'));

  fs.mkdirSync(resolve(ARQ_CSV, '..'), { recursive: true });
  const csv = ['menu;opcao;programa;funcao;grava;classe;provavel;ultima_data;ultima_alteracao;na_janela;novos_ultima_copia;cobertura;novo;falta;evidencia'];
  const q = (s: unknown) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  for (const l of linhas)
    for (const o of l.opcoes)
      csv.push(
        [
          o.menu, o.opcao, l.prog.nome, rot(l), l.prog.grava.join(' '), l.classe, l.provavel ? 'S' : 'N', l.ultimo ?? '',
          l.ultimaAlteracao ? periodo(l.ultimaAlteracao) : '', l.naJanela, l.novosRecentes, l.cobertura.cobertura,
          l.cobertura.novo, l.cobertura.falta ?? l.cobertura.obs ?? '', l.evidencia,
        ]
          .map(q)
          .join(';'),
      );
  fs.writeFileSync(ARQ_CSV, csv.join('\n'));
  console.log(`OK: ${ARQ_DOC}\n    ${ARQ_CSV}\n    ${linhas.length} programas; A=${gravacao.length} B=${consultas.length} C=${parados.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
