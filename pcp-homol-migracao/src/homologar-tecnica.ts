/**
 * Etapa 4 do doc 24 — homologação técnica das Fases 3a (baixas de OP), 3b (baixa de MP) e 5 (relatórios).
 *
 * SOMENTE LEITURA. Lê os .DAT do legado pelo FD do próprio fonte COBOL (leitor Micro Focus + `cobol/fd.ts`,
 * o mesmo do histórico /legado) — independente dos layouts que os scripts `migrar:*` usaram — e compara
 * com o PostgreSQL:
 *   1. contagem (legado × banco);
 *   2. amostra de 10 registros campo a campo (amostra fixa, espalhada pelo arquivo: o doc sai igual a cada execução);
 *   3. relatórios: os totais calculados direto do legado × os mesmos totais no banco.
 * Os registros gravados no sistema novo depois do corte (06/07/2026) ficam de fora: a comparação é só
 * sobre o que veio do legado.
 *
 * Saída: pcp-homol-docs/docs/25-homologacao-tecnica.md
 * Uso: npm run homologar   (opcional: TESTES_JSON=<saída do jest --json> para incluir o resultado dos testes)
 */
import { config } from 'dotenv';
import fs from 'fs';
import { resolve } from 'path';
import { PrismaClient } from '@prisma/client';
import { registroParaObjeto } from './cobol/fd';
import { ler } from './migrar-legado';

config({ path: resolve(__dirname, '../.env') });
const prisma = new PrismaClient();
const SAIDA = resolve(__dirname, '../../pcp-homol-docs/docs/25-homologacao-tecnica.md');

type Reg = Record<string, string | undefined>;
type Linha = { campo: string; legado: unknown; banco: unknown };
type Amostra = { chave: string; ok: boolean; divergencias: Linha[] };

function registros(arquivo: string, programa: string): Reg[] {
  const l = ler(arquivo, programa);
  if (!l) return [];
  return l.ativos.map((r) => registroParaObjeto(r.dados, l.fd) as Reg);
}

const n = (v: unknown) => (v == null || v === '' ? 0 : Number(v));
const t = (v: unknown) => (v == null ? '' : String(v).trim());
function data(a: unknown, m: unknown, d: unknown): string | null {
  const [y, mm, dd] = [n(a), n(m), n(d)];
  if (y < 1900 || mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  return `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}
const dataDb = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);
/** Hora zerada no legado = não informada (a migração grava vazio). */
const hora = (...p: unknown[]) => (p.every((x) => n(x) === 0) ? null : p.map((x) => String(n(x)).padStart(2, '0')).join(':'));
/** 10 posições espalhadas pelo arquivo (determinístico). */
function amostraFixa<T>(lista: T[], qtd = 10): T[] {
  if (lista.length <= qtd) return lista;
  return Array.from({ length: qtd }, (_, i) => lista[Math.floor(((i + 0.5) * lista.length) / qtd)]);
}
function comparar(chave: string, pares: Array<[string, unknown, unknown]>): Amostra {
  const norm = (v: unknown) => (v == null || v === '' ? null : typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
  const divergencias = pares
    .filter(([, a, b]) => {
      const [x, y] = [norm(a), norm(b)];
      return typeof x === 'number' || typeof y === 'number' ? n(x) !== n(y) : String(x ?? '') !== String(y ?? '');
    })
    .map(([campo, legado, banco]) => ({ campo, legado, banco }));
  return { chave, ok: divergencias.length === 0, divergencias };
}

const L: string[] = [];
const resumo: Array<{ item: string; resultado: string; ok: boolean }> = [];
const ok = (b: boolean) => (b ? '✅' : '❌');

function tabelaAmostra(titulo: string, campos: string[], amostras: Amostra[]) {
  const bons = amostras.filter((a) => a.ok).length;
  L.push(`**Amostra (${titulo}):** ${bons}/${amostras.length} registros iguais em todos os campos (${campos.join(', ')}).`, '');
  const ruins = amostras.filter((a) => !a.ok);
  if (ruins.length) {
    L.push('| Registro | Campo | Legado | Banco |', '|---|---|---|---|');
    for (const a of ruins) for (const d of a.divergencias) L.push(`| ${a.chave} | ${d.campo} | ${d.legado ?? '—'} | ${d.banco ?? '—'} |`);
    L.push('');
  } else {
    L.push(`Registros conferidos: ${amostras.map((a) => a.chave).join(', ')}.`, '');
  }
  return bons;
}

async function main() {
  console.log('Lendo PCPA28I (OPs do legado)...');
  const ops = registros('PCPA28I.DAT', 'PC1028');
  const opsLegado = new Map(ops.map((o) => [n(o.opCodigo), o]));
  const codigosLegado = [...opsLegado.keys()];
  const maxOp = Math.max(...codigosLegado);
  const opsBanco = await prisma.ordemProducao.findMany({
    where: { codigo: { in: codigosLegado } },
    select: { id: true, codigo: true, baixada: true, quantidade: true },
  });
  const opPorId = new Map(opsBanco.map((o) => [o.id, o]));
  const idPorCodigo = new Map(opsBanco.map((o) => [o.codigo, o.id]));

  L.push(
    '# 25 — Homologação técnica (Etapa 4 do doc 24)',
    '',
    `Gerado por \`pcp-homol-migracao/src/homologar-tecnica.ts\` (\`npm run homologar\`) em ${new Date().toLocaleDateString('pt-BR')}. Somente leitura.`,
    '',
    'Critérios do doc 07: **contagem** igual e **amostra** de 10 registros campo a campo. O legado é lido pelo FD do',
    'fonte COBOL (leitor do histórico `/legado`), independente dos layouts usados pelos scripts `migrar:*`. A',
    `comparação cobre só o que veio do legado: OPs até a ${maxOp} que existem no PCPA28I; o que foi gravado no`,
    'sistema novo depois do corte (06/07/2026) fica de fora.',
    '',
  );

  // ------------------------------------------------------------------ F3.7 — baixas de OP
  console.log('F3.7: PCPA71I / PCPA132I...');
  L.push('## 1. Fase 3a — Baixas de OP (F3.7)', '');

  const b71 = registros('PCPA71I.DAT', 'PC1071');
  const b71ComOp = b71.filter((r) => idPorCodigo.has(n(r.baixaOpCodigo)));
  const cons = (await prisma.ordemProducaoBaixaConsolidada.findMany()).filter((c) => opPorId.has(c.ordemProducaoId));
  const consPorOp = new Map(cons.map((c) => [opPorId.get(c.ordemProducaoId)!.codigo, c]));
  const cont71 = b71ComOp.length === cons.length;
  L.push(
    '### 1.1 Baixa consolidada da OP — PCPA71I (PC1028 `ENTRA-BAIXA-OP`)',
    '',
    '| | Legado | Banco |',
    '|---|---|---|',
    `| Registros ativos no .DAT | ${b71.length} | |`,
    `| Com OP existente | ${b71ComOp.length} | ${cons.length} ${ok(cont71)} |`,
    '',
  );
  const am71 = amostraFixa(b71ComOp).map((r) => {
    const c = consPorOp.get(n(r.baixaOpCodigo));
    return comparar(`OP ${n(r.baixaOpCodigo)}`, [
      ['existe', 'sim', c ? 'sim' : 'não'],
      ['data', data(r.baixaOpAno, r.baixaOpMes, r.baixaOpDia), dataDb(c?.dataBaixa)],
      ['hora', hora(r.baixaOpHh, r.baixaOpMm), c?.horaBaixa ?? null],
      ['peças', n(r.baixaOpPecas), c?.pecasProduzidas],
      ['MP consumida', n(r.baixaOpMp), c?.mpConsumida],
      ['rolos', n(r.baixaOpRolos), c?.rolos],
    ]);
  });
  const bons71 = tabelaAmostra('PCPA71I', ['data', 'hora', 'peças', 'MP', 'rolos'], am71);
  resumo.push({ item: 'F3.7 PCPA71I', resultado: `contagem ${b71ComOp.length} × ${cons.length}; amostra ${bons71}/10`, ok: cont71 && bons71 === 10 });

  const b132 = registros('PCPA132I.DAT', 'PC1132');
  const b132ComOp = b132.filter((r) => idPorCodigo.has(n(r.baixaOpCodigo)));
  const porOp = (await prisma.ordemProducaoBaixaOperacao.findMany()).filter((b) => opPorId.has(b.ordemProducaoId));
  const porOpChave = new Map(porOp.map((b) => [`${opPorId.get(b.ordemProducaoId)!.codigo}/${b.numeroOperacao}`, b]));
  const cont132 = b132ComOp.length === porOp.length;
  L.push(
    '### 1.2 Baixa por operação — PCPA132I (PC1132)',
    '',
    '| | Legado | Banco |',
    '|---|---|---|',
    `| Registros ativos no .DAT | ${b132.length} | |`,
    `| Com OP existente | ${b132ComOp.length} | ${porOp.length} ${ok(cont132)} |`,
    `| Sem OP no PCPA28I (órfãos, ficam no histórico — doc 21) | ${b132.length - b132ComOp.length} | |`,
    '',
  );
  const am132 = amostraFixa(b132ComOp).map((r) => {
    const chave = `${n(r.baixaOpCodigo)}/${n(r.baixaOpOperacao)}`;
    const b = porOpChave.get(chave);
    return comparar(`OP ${chave}`, [
      ['existe', 'sim', b ? 'sim' : 'não'],
      ['lançamento', data(r.baixaOpAnoLcto, r.baixaOpMesLcto, r.baixaOpDiaLcto), dataDb(b?.dataLancamento)],
      ['início', data(r.baixaOpAnoIni, r.baixaOpMesIni, r.baixaOpDiaIni), dataDb(b?.dataInicio)],
      ['hora início', hora(r.baixaOpHhIni, r.baixaOpMmIni, r.baixaOpSsIni), b?.horaInicio ?? null],
      ['fim', data(r.baixaOpAnoFim, r.baixaOpMesFim, r.baixaOpDiaFim), dataDb(b?.dataFim)],
      ['hora fim', hora(r.baixaOpHhFim, r.baixaOpMmFim, r.baixaOpSsFim), b?.horaFim ?? null],
      ['grupo eqpto', n(r.baixaOpGrupoEqpto), b?.equipamentoGrupo],
      ['eqpto', n(r.baixaOpCodEqpto), b?.equipamentoCodigo],
      ['qtde saída', n(r.baixaOpQtdeSaida), b?.qtdeSaida],
      ['peso saída', n(r.baixaOpPesoSaida), n(b?.pesoSaida)],
      ['qtde entrada', n(r.baixaOpQtdeEntrada), b?.qtdeEntrada],
      ['peso entrada', n(r.baixaOpPesoEntrada), n(b?.pesoEntrada)],
      ['atualizou estoque', t(r.baixaOpAtualizouEst) === 'S', b?.atualizouEstoque],
    ]);
  });
  const bons132 = tabelaAmostra('PCPA132I', ['datas', 'horas', 'equipamento', 'quantidades', 'pesos', 'atualizou estoque'], am132);
  resumo.push({ item: 'F3.7 PCPA132I', resultado: `contagem ${b132ComOp.length} × ${porOp.length}; amostra ${bons132}/10`, ok: cont132 && bons132 === 10 });

  // ------------------------------------------------------------------ F3b.7 — baixa de MP
  console.log('F3b.7: PCPA76I / PCPA109I...');
  L.push('## 2. Fase 3b — Baixa de MP (F3b.7)', '');
  const m76Todos = registros('PCPA76I.DAT', 'PC1076');
  // Registro com a chave toda zerada (sem lote, sem data, sem MP) não é movimento
  const m76 = m76Todos.filter((r) => n(r.mvNumero) !== 0 || data(r.mvAno, r.mvMes, r.mvDia) != null);
  const m76Branco = m76Todos.length - m76.length;
  const movs = await prisma.movimentoMateriaPrima.findMany({ where: { origem: 'PCPA76I' } });
  const chaveMov = (l: unknown, num: unknown, l2: unknown, i: unknown, tipo: unknown, d: string | null) =>
    `${t(l)}-${n(num)}-${t(l2)}/${n(i)}/${t(tipo)}/${d}`;
  const movPorChave = new Map(movs.map((m) => [chaveMov(m.loteLetra, m.loteNumero, m.loteLetra2, m.indice, m.tipo, dataDb(m.dataMovimento)), m]));
  const chaves76 = m76.map((r) => chaveMov(r.mvLetra, r.mvNumero, r.mvLetra2, r.mvIndice, r.mvTipo, data(r.mvAno, r.mvMes, r.mvDia)));
  const faltando = m76.filter((_, i) => !movPorChave.has(chaves76[i]));
  const cont76 = m76.length === movs.length;
  L.push(
    '### 2.1 Movimento de MP por lote — PCPA76I (PC1076)',
    '',
    '| | Legado | Banco |',
    '|---|---|---|',
    `| Registros ativos no .DAT | ${m76Todos.length} | |`,
    `| Movimentos (sem os registros em branco) | ${m76.length} | ${movs.length} ${ok(cont76)} |`,
    '',
  );
  if (m76Branco) L.push(`${m76Branco} registro(s) do .DAT com a chave toda zerada (sem lote, data nem MP) não são movimento e não foram migrados.`, '');
  if (faltando.length) {
    L.push(`Registros do legado que não estão no banco (${faltando.length}):`, '');
    L.push('| Lote | Índice | Tipo | Data | Nota | MP | Qtde |', '|---|---|---|---|---|---|---|');
    for (const r of faltando.slice(0, 10))
      L.push(`| ${t(r.mvLetra)}-${n(r.mvNumero)}${t(r.mvLetra2) ? `-${t(r.mvLetra2)}` : ''} | ${n(r.mvIndice)} | ${t(r.mvTipo)} | ${data(r.mvAno, r.mvMes, r.mvDia) ?? `${t(r.mvDia)}/${t(r.mvMes)}/${t(r.mvAno)}`} | ${n(r.mvNota)} | ${t(r.mvClasseL)}${t(r.mvClasseN)}-${t(r.mvIten)} | ${t(r.mvQtde)} |`);
    L.push('');
  }
  const am76 = amostraFixa(m76.filter((_, i) => movPorChave.has(chaves76[i]))).map((r) => {
    const m = movPorChave.get(chaveMov(r.mvLetra, r.mvNumero, r.mvLetra2, r.mvIndice, r.mvTipo, data(r.mvAno, r.mvMes, r.mvDia)))!;
    return comparar(`${t(r.mvLetra)}-${n(r.mvNumero)}/${n(r.mvIndice)}${t(r.mvTipo)}`, [
      ['nota', n(r.mvNota), m.nota],
      ['MP', `${t(r.mvClasseL)}${n(r.mvClasseN)}-${n(r.mvIten)}`, `${m.classeLetra}${m.classeNumero}-${m.itemCodigo}`],
      ['rolos', n(r.mvQtdeRolo), m.qtdeRolos],
      ['quantidade', n(r.mvQtde), Number(m.quantidade)],
      ['flag', t(r.mvFlag), t(m.flag)],
    ]);
  });
  const bons76 = tabelaAmostra('PCPA76I', ['nota', 'MP', 'rolos', 'quantidade', 'flag'], am76);
  resumo.push({ item: 'F3b.7 PCPA76I', resultado: `contagem ${m76.length} × ${movs.length}; amostra ${bons76}/10`, ok: cont76 && bons76 === 10 });

  const m109Todos = registros('PCPA109I.DAT', 'PC1109');
  // Registro só com a chave (OP), sem MP nem quantidade, não é baixa
  const m109 = m109Todos.filter((r) => Object.keys(r).some((k) => k !== 'mvCodigo' && t(r[k]) !== '' && n(r[k]) !== 0));
  const m109Vazios = m109Todos.filter((r) => !m109.includes(r));
  const mpOp = (await prisma.ordemProducaoBaixaMateriaPrima.findMany({ select: { ordemProducaoId: true } })).filter((b) => opPorId.has(b.ordemProducaoId)).length;
  L.push(
    '### 2.2 Baixa de MP da OP — PCPA109I (PC1109)',
    '',
    `Legado: ${m109Todos.length} registro(s) ativo(s), ${m109.length} com baixa de fato; banco (OPs do legado): ${mpOp}. ${ok(m109.length === mpOp)}`,
    '',
    ...(m109Vazios.length
      ? [`Registro(s) só com a chave, sem MP nem quantidade (não são baixa): ${m109Vazios.map((r) => `OP ${n(r.mvCodigo)}`).join(', ')}.`, '']
      : []),
  );
  resumo.push({ item: 'F3b.7 PCPA109I', resultado: `contagem ${m109.length} × ${mpOp}`, ok: m109.length === mpOp });

  // ------------------------------------------------------------------ F5.4 — relatórios
  console.log('F5.4: relatórios...');
  L.push(
    '## 3. Fase 5 — Relatórios (F5.4)',
    '',
    'Cada total é calculado duas vezes: direto dos .DAT (regra do programa COBOL) e no banco (regra da API, em',
    '`relatorios.service.ts`), sobre o mesmo universo de registros do legado.',
    '',
    '| Relatório | Total | Legado | Banco | |',
    '|---|---|---|---|---|',
  );
  const linhaRel = (rel: string, total: string, a: number, b: number) => {
    const igual = Math.round(a * 1000) === Math.round(b * 1000);
    L.push(`| ${rel} | ${total} | ${a.toLocaleString('pt-BR')} | ${b.toLocaleString('pt-BR')} | ${ok(igual)} |`);
    resumo.push({ item: `F5.4 ${rel}`, resultado: `${total}: ${a} × ${b}`, ok: igual });
    return igual;
  };

  // PC1078 / PC1071 — OP em aberto × baixada (OP-BAIXADA = "S")
  const abertasLeg = ops.filter((o) => t(o.opBaixada) !== 'S' && idPorCodigo.has(n(o.opCodigo)));
  const baixadasLeg = ops.filter((o) => t(o.opBaixada) === 'S' && idPorCodigo.has(n(o.opCodigo)));
  const abertasDb = opsBanco.filter((o) => !o.baixada);
  const baixadasDb = opsBanco.filter((o) => o.baixada);
  linhaRel('PC1078 OP em aberto', 'OPs', abertasLeg.length, abertasDb.length);
  linhaRel('PC1078 OP em aberto', 'peças programadas', abertasLeg.reduce((s, o) => s + n(o.opQuantidade), 0), abertasDb.reduce((s, o) => s + o.quantidade, 0));
  linhaRel('PC1071 OP baixadas', 'OPs', baixadasLeg.length, baixadasDb.length);
  const codBaixadas = new Set(baixadasLeg.map((o) => n(o.opCodigo)));
  linhaRel(
    'PC1071 OP baixadas',
    'peças produzidas (PCPA71I)',
    b71ComOp.filter((r) => codBaixadas.has(n(r.baixaOpCodigo))).reduce((s, r) => s + n(r.baixaOpPecas), 0),
    cons.filter((c) => opPorId.get(c.ordemProducaoId)!.baixada).reduce((s, c) => s + c.pecasProduzidas, 0),
  );

  // PC1135 — produção por setor: soma da qtde de saída das baixas de operação
  linhaRel('PC1135 produção por setor', 'qtde de saída (PCPA132I)', b132ComOp.reduce((s, r) => s + n(r.baixaOpQtdeSaida), 0), porOp.reduce((s, b) => s + b.qtdeSaida, 0));

  // PC1059 — MP abaixo do mínimo / acima do máximo, sobre os valores do legado e do banco
  const mpsLeg = registros('PCPA22I.DAT', 'PC1022');
  const mpsDb = await prisma.materiaPrima.findMany({ select: { classeLetra: true, classeNumero: true, itemCodigo: true, quantidade: true, estoqueMin: true, estoqueMax: true } });
  const critico = (q: number, min: number, max: number) => ({ abaixo: min > 0 && q < min, acima: max > 0 && q > max });
  const critLeg = mpsLeg.map((m) => critico(n(m.mpQuantidade), n(m.mpEstoqueMin), n(m.mpEstoqueMax)));
  const critDb = mpsDb.map((m) => critico(n(m.quantidade), n(m.estoqueMin), n(m.estoqueMax)));
  linhaRel('PC1059 MP crítica', 'abaixo do mínimo', critLeg.filter((c) => c.abaixo).length, critDb.filter((c) => c.abaixo).length);
  linhaRel('PC1059 MP crítica', 'acima do máximo', critLeg.filter((c) => c.acima).length, critDb.filter((c) => c.acima).length);
  const chaveMp = (l: unknown, c: unknown, i: unknown) => `${t(l)}${n(c)}-${n(i)}`;
  const qtdDb = new Map(mpsDb.map((m) => [chaveMp(m.classeLetra, m.classeNumero, m.itemCodigo), n(m.quantidade)]));
  const mpsMudaram = mpsLeg.filter((m) => qtdDb.get(chaveMp(m.mpClasseL, m.mpClasseN, m.mpIten)) !== n(m.mpQuantidade));

  // PC1067 / PC1098 — programação por mês
  const prgLeg = registros('PCPA66I.DAT', 'PC1066');
  const prgDb = await prisma.programacaoEntrega.findMany({ where: { createdAt: { lt: new Date('2026-12-23') } }, select: { quantidade: true, qtdeEntregue: true, qtdeAProduzir: true } });
  linhaRel('PC1067 programação sintética', 'registros', prgLeg.length, prgDb.length);
  linhaRel('PC1067 programação sintética', 'programado', prgLeg.reduce((s, p) => s + n(p.programaQtde), 0), prgDb.reduce((s, p) => s + p.quantidade, 0));
  linhaRel('PC1067 programação sintética', 'entregue', prgLeg.reduce((s, p) => s + n(p.programaQtdeEntregue), 0), prgDb.reduce((s, p) => s + p.qtdeEntregue, 0));
  linhaRel('PC1067 programação sintética', 'a produzir', prgLeg.reduce((s, p) => s + n(p.programaQtdeAproduzir), 0), prgDb.reduce((s, p) => s + p.qtdeAProduzir, 0));
  L.push('');
  if (mpsMudaram.length)
    L.push(
      `Obs.: ${mpsMudaram.length} MP(s) têm estoque diferente do legado no banco — movimentos feitos no sistema novo depois do corte.`,
      `Se o total da MP crítica divergir, é por isso (exemplos: ${mpsMudaram.slice(0, 5).map((m) => `${t(m.mpClasseL)}${String(n(m.mpClasseN)).padStart(2, '0')}${String(n(m.mpIten)).padStart(5, '0')}`).join(', ')}).`,
      '',
    );

  // ------------------------------------------------------------------ testes automatizados (4.4)
  L.push('## 4. Rotinas das Etapas 2 e 3 (item 4.4)', '');
  const arq = process.env.TESTES_JSON;
  if (arq && fs.existsSync(arq)) {
    const j = JSON.parse(fs.readFileSync(arq, 'utf8')) as {
      numTotalTests: number;
      numPassedTests: number;
      numFailedTests: number;
      testResults: Array<{ assertionResults: Array<{ ancestorTitles: string[]; status: string }> }>;
    };
    const grupos = new Map<string, { total: number; ok: number }>();
    for (const tr of j.testResults)
      for (const a of tr.assertionResults) {
        const g = a.ancestorTitles[0] ?? '(sem grupo)';
        const x = grupos.get(g) ?? { total: 0, ok: 0 };
        x.total++;
        if (a.status === 'passed') x.ok++;
        grupos.set(g, x);
      }
    L.push(
      'Testes de integração da API (`pcp-homol-api`, `npx jest`, banco de teste): cada rotina é exercida de ponta a',
      'ponta pela API (inclusão, alteração, exclusão, regras de bloqueio, permissões).',
      '',
      `**${j.numPassedTests}/${j.numTotalTests} testes passando.**`,
      '',
      '| Grupo | Testes |',
      '|---|---|',
      ...[...grupos.entries()].map(([g, x]) => `| ${g} | ${x.ok}/${x.total} ${ok(x.ok === x.total)} |`),
      '',
    );
    resumo.push({ item: '4.4 testes das rotinas', resultado: `${j.numPassedTests}/${j.numTotalTests}`, ok: j.numFailedTests === 0 });
  } else {
    L.push('Rodar com `TESTES_JSON=<saída do jest --json>` para incluir o resultado dos testes.', '');
  }

  // ------------------------------------------------------------------ resumo no topo
  const topo = [
    '## Resumo',
    '',
    '| Item | Resultado | |',
    '|---|---|---|',
    ...resumo.map((r) => `| ${r.item} | ${r.resultado} | ${ok(r.ok)} |`),
    '',
  ];
  const idx = L.findIndex((l) => l.startsWith('## 1.'));
  L.splice(idx, 0, ...topo);
  fs.writeFileSync(SAIDA, L.join('\n'));
  console.log(`OK: ${SAIDA}`);
  for (const r of resumo) console.log(`${r.ok ? '✓' : '✗'} ${r.item}: ${r.resultado}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
