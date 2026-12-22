/**
 * Conferência legado (FANANDRI .DAT) × banco novo (PostgreSQL) — SOMENTE LEITURA.
 *
 * Para cada arquivo migrado:
 *   A. Estrutura: registros ativos × excluídos (cabeçalho Micro Focus) × leitura por passo fixo × linhas no banco
 *   B. Cadastros (detalhado):
 *      - chaves que existem no legado e faltam no banco (e o contrário)
 *      - chaves excluídas no legado que ainda estão no banco
 *      - cobertura de cada campo do layout: % preenchido no legado × % na coluna do banco
 *        (campo sem coluna = NÃO MIGRADO)
 *      - divergência de textos (com detecção de acento corrompido Latin-1 × CP850)
 *   C. Completude (conferir-completude.ts): LegadoRegistro × .DAT, tabelas novas campo a campo,
 *      inventário de todos os .DAT citados pelos programas do PCP
 *
 * Saídas:
 *   ../pcp-homol-docs/docs/21-conferencia-migracao.md  (resumo)
 *   ./conferencia/*.csv                                (detalhes)
 *
 * Uso: npm run conferir
 */

import { config } from 'dotenv';
import * as fs from 'fs';
import { resolve, join } from 'path';
import { PrismaClient } from '@prisma/client';
import { caminhoLegado, parseRegistro, type LayoutRegistro } from './parse-dat';
import { lerRegistrosMicroFocus } from './micro-focus';
import * as IDX from './ler-indexed-dat';
import { sanitizarTexto } from './migracao-utils';
import { conferirCompletude } from './conferir-completude';
import { LAYOUT_PCPA18I } from './layouts/pcpa18i';
import { LAYOUT_PCPA19I } from './layouts/pcpa19i';
import { LAYOUT_PCPA20I } from './layouts/pcpa20i';
import { LAYOUT_PCPA22I } from './layouts/pcpa22i';
import { LAYOUT_PCPA22II } from './layouts/pcpa22ii';
import { LAYOUT_PCPA22B } from './layouts/pcpa22b';
import { LAYOUT_PCPA04I } from './layouts/pcpa04i';
import { LAYOUT_PCPA106I } from './layouts/pcpa106i';
import { LAYOUT_PCPA64I } from './layouts/pcpa64i';
import { LAYOUT_PCPA69I } from './layouts/pcpa69i';
import { LAYOUT_PCPA129I } from './layouts/pcpa129i';

config({ path: resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const DIR_CSV = resolve(__dirname, '../conferencia');
const ARQ_RELATORIO = resolve(__dirname, '../../pcp-homol-docs/docs/21-conferencia-migracao.md');

/** Campos do layout que não carregam dado (não entram na cobertura). */
const CAMPOS_IGNORADOS = new Set(['filler', 'fillerFinal', 'branco']);

type Reg = Record<string, string | number>;

type ConfCadastro = {
  arquivo: string;
  titulo: string;
  layout: LayoutRegistro;
  tabela: string;
  /** Campos do layout que formam a chave */
  camposChave: string[];
  /** Chave do registro legado (null = slot vazio) */
  chave: (r: Reg) => string | null;
  /** Expressão SQL que monta a mesma chave no banco */
  chaveSql: string;
  /** campo do layout → expressão SQL da coluna (null = não migrado) */
  campos: Record<string, string | null>;
  /** Descrição curta para listar nos CSVs */
  rotulo: (r: Reg) => string;
};

const txt = (v: unknown) => sanitizarTexto(String(v ?? ''));
const vazio = (v: unknown) => {
  if (typeof v === 'number') return v === 0;
  const s = txt(v);
  return s === '' || /^0+$/.test(s.replace(/[.,\s]/g, ''));
};
const col = (c: string) => `"${c}"`;
const jsonCol = (c: string, k: string) => `"${c}"->>'${k}'`;

const chaveMp = (r: Reg) => {
  const l = txt(r.classeLetra).slice(0, 1);
  const n = Number(r.classeNumero) || 0;
  const i = Number(r.item) || 0;
  if (!l && !n && !i) return null;
  return `${l || ' '}|${n}|${i}`;
};
const chaveMpSql = `"classeLetra" || '|' || "classeNumero" || '|' || "itemCodigo"`;

const CADASTROS: ConfCadastro[] = [
  {
    arquivo: 'PCPA19I.DAT',
    titulo: 'Grupos de produto',
    layout: LAYOUT_PCPA19I,
    tabela: 'ProdutoGrupo',
    camposChave: ['codigo'],
    chave: (r) => (Number(r.codigo) ? String(r.codigo) : null),
    chaveSql: `"codigo"::text`,
    campos: { descricao: col('descricao'), explosao: col('explosao') },
    rotulo: (r) => txt(r.descricao),
  },
  {
    arquivo: 'PCPA20I.DAT',
    titulo: 'Classificações de produto',
    layout: LAYOUT_PCPA20I,
    tabela: 'ProdutoClassificacao',
    camposChave: ['codigo'],
    chave: (r) => (Number(r.codigo) ? String(r.codigo) : null),
    chaveSql: `"codigo"::text`,
    campos: { descricao: col('descricao') },
    rotulo: (r) => txt(r.descricao),
  },
  {
    arquivo: 'PCPA18I.DAT',
    titulo: 'Produtos',
    layout: LAYOUT_PCPA18I,
    tabela: 'Produto',
    camposChave: ['grupo', 'classificacao', 'item'],
    chave: (r) =>
      !Number(r.grupo) && !Number(r.item) ? null : `${Number(r.grupo)}|${Number(r.classificacao)}|${Number(r.item)}`,
    chaveSql: `"grupoCodigo" || '|' || "classificacaoCodigo" || '|' || "itemCodigo"`,
    campos: {
      descricao: col('descricao'),
      unidade: col('unidade'),
      precoCusto: col('precoCusto'),
      estoqueProcesso: col('estoqueProcesso'),
      precoVenda: col('precoVenda'),
      codigoFiscal: col('codigoFiscal'),
      codigoTribut: col('codigoTributario'),
      classifAbc: col('classifAbc'),
      percentIpi: col('percentualIpi'),
      peso: col('peso'),
      dataUltEnt: col('dataUltimaEntrada'),
      dataUltSai: col('dataUltimaSaida'),
      estoqueMin: col('estoqueMin'),
      estoqueMax: col('estoqueMax'),
      quantidade: col('quantidadeEstoque'),
      valor: col('valorEstoque'),
      desenhoSparta: col('desenhoSparta'),
      desenhoCliente: col('desenhoCliente'),
      planejamento: col('planejamento'),
      pesoBruto: col('pesoBruto'),
      qtdeEmbInt: col('qtdeEmbalagemInterna'),
      descarga: col('descarga'),
      dtUltPreco: col('dataUltimoPreco'),
      classifAbc2: col('classifAbc2'),
      almox: col('almoxarifado'),
      delivery: col('delivery'),
      using: col('usingLegado'),
      embalagem: col('embalagem'),
      eqpto: col('equipamento'),
      ferramenta: col('ferramenta'),
    },
    rotulo: (r) => txt(r.descricao),
  },
  {
    arquivo: 'PCPA22I.DAT',
    titulo: 'Matéria-prima (cadastro principal)',
    layout: LAYOUT_PCPA22I,
    tabela: 'MateriaPrima',
    camposChave: ['classeLetra', 'classeNumero', 'item'],
    chave: chaveMp,
    chaveSql: chaveMpSql,
    campos: {
      descricao: col('descricao'),
      unidade: col('unidade'),
      espessura: col('espessura'),
      previsao: col('previsao'),
      comprimento: col('comprimento'),
      qualidade: col('qualidade'),
      dureza: col('dureza'),
      quantidade: col('quantidade'),
      estoqueMin: col('estoqueMin'),
      estoqueMax: col('estoqueMax'),
      anoEnt: col('dataUltimaEntrada'),
      mesEnt: col('dataUltimaEntrada'),
      diaEnt: col('dataUltimaEntrada'),
      anoSai: col('dataUltimaSaida'),
      mesSai: col('dataUltimaSaida'),
      diaSai: col('dataUltimaSaida'),
      pecasOcorrencias: `"pecasLegado"::text`,
      fornecedores: `nullif(array_to_string("fornecedoresCodigos", ','), '')`,
      qtdeRolos: col('qtdeRolos'),
      pesoBruto: col('pesoBruto'),
      largura: col('largura'),
      espesMa: col('espessuraTolMais'),
      espesMe: col('espessuraTolMenos'),
      largMa: col('larguraTolMais'),
      largMe: col('larguraTolMenos'),
      ipi: col('ipi'),
      classeFiscal: col('classeFiscal'),
    },
    rotulo: (r) => txt(r.descricao),
  },
  {
    arquivo: 'PCPA22II.DAT',
    titulo: 'Matéria-prima (descrições longas / preço)',
    layout: LAYOUT_PCPA22II,
    tabela: 'MateriaPrima',
    camposChave: ['classeLetra', 'classeNumero', 'item'],
    chave: chaveMp,
    chaveSql: chaveMpSql,
    campos: {
      descricao1: col('descricaoCompl1'),
      descricao2: col('descricaoCompl2'),
      tolCompMax: col('comprimentoTolMax'),
      tolCompMin: col('comprimentoTolMin'),
      roloDExt: col('roloDiametroExterno'),
      roloDInt: col('roloDiametroInterno'),
      roloPeso: col('roloPeso'),
      precoCompra: col('precoCompra'),
    },
    rotulo: (r) => txt(r.descricao1),
  },
  {
    arquivo: 'PCPA22B.DAT',
    titulo: 'Matéria-prima (desenho / textos / embalagem)',
    layout: LAYOUT_PCPA22B,
    tabela: 'MateriaPrima',
    camposChave: ['classeLetra', 'classeNumero', 'item'],
    chave: chaveMp,
    chaveSql: chaveMpSql,
    campos: {
      desenhoCliente: col('desenhoCliente'),
      ...Object.fromEntries(
        ['descricao3', 'descricao4', 'descricao5', 'descricao6', 'embalagem1', 'embalagem2', 'embalagem3', 'embalagem4', 'embalagem5', 'embalagem6'].map(
          (k) => [k, jsonCol('complementoExtra', k)],
        ),
      ),
    },
    rotulo: (r) => txt(r.desenhoCliente),
  },
  {
    arquivo: 'PCPA04I.DAT',
    titulo: 'Clientes',
    layout: LAYOUT_PCPA04I,
    tabela: 'Cliente',
    camposChave: ['codigo'],
    chave: (r) => (Number(r.codigo) && txt(r.empresa) ? String(r.codigo) : null),
    chaveSql: `"codigo"::text`,
    campos: {
      empresa: col('empresa'),
      sufixo: col('sufixo'),
      endereco: col('endereco'),
      enderecoCobranca: col('enderecoCobranca'),
      cidade: col('cidade'),
      estado: col('estado'),
      cep1: col('cep'),
      cep2: col('cep'),
      telefone1: col('telefone1'),
      telefone2: col('telefone2'),
      telefone3: col('telefone3'),
      telefone4: col('telefone4'),
      telefone5: col('telefone5'),
      ddd: col('ddd'),
      vendedor: col('vendedorCodigo'),
      ccm: col('ccm'),
      inscricao: col('inscricaoEstadual'),
      cgc: col('cgc'),
      contato1: col('contato1'),
      contato2: col('contato2'),
      contato3: col('contato3'),
      ddi: col('ddi'),
      fax: col('fax'),
      telex: col('telex'),
      sparta: col('codigoSparta'),
      entrega: col('enderecoEntrega'),
      comissao: col('comissao'),
      fatura: col('faturamento'),
      anoUltCompra: `extract(year from "dataUltimaCompra")`,
      mesUltCompra: `extract(month from "dataUltimaCompra")`,
      diaUltCompra: `extract(day from "dataUltimaCompra")`,
      acumulo: col('acumulado'),
      pgto: col('condicaoPagamento'),
      transportadora: col('transportadoraCodigo'),
      tipo: col('tipo'),
      cidade2: col('cidade2'),
      estado2: col('estado2'),
      cep22: `substr("cep2", 1, 5)`,
      cep221: `substr("cep2", 6, 3)`,
      bairro: col('bairro'),
    },
    rotulo: (r) => txt(r.empresa),
  },
  {
    arquivo: 'PCPA106I.DAT',
    titulo: 'Desenhos do cliente',
    layout: LAYOUT_PCPA106I,
    tabela: 'DesenhoCliente',
    camposChave: ['desenhoCliente'],
    chave: (r) => {
      const d = txt(r.desenhoCliente);
      return d.length >= 2 ? d : null;
    },
    chaveSql: `"desenhoCliente"`,
    campos: {
      descricao: col('descricao'),
      unidade: col('unidade'),
      qtdeEstoque: col('qtdeEstoque'),
      qtdeMin: col('qtdeMinEstoque'),
      qtdeMax: col('qtdeMaxEstoque'),
      anoUltEnt: `extract(year from "dataUltimaEntrada")`,
      mesUltEnt: `extract(month from "dataUltimaEntrada")`,
      diaUltEnt: `extract(day from "dataUltimaEntrada")`,
      anoUltSai: `extract(year from "dataUltimaSaida")`,
      mesUltSai: `extract(month from "dataUltimaSaida")`,
      diaUltSai: `extract(day from "dataUltimaSaida")`,
      amostra: col('amostra'),
      anoAmostra: `extract(year from "dataAmostra")`,
      mesAmostra: `extract(month from "dataAmostra")`,
      diaAmostra: `extract(day from "dataAmostra")`,
      sufixo: col('sufixo'),
    },
    rotulo: (r) => txt(r.descricao),
  },
  {
    arquivo: 'PCPA69I.DAT',
    titulo: 'Seções',
    layout: LAYOUT_PCPA69I,
    tabela: 'Secao',
    camposChave: ['codigo'],
    chave: (r) => (Number(r.codigo) ? String(r.codigo) : null),
    chaveSql: `"codigo"::text`,
    campos: {
      descricao: col('descricao'),
      responsavel1: col('responsavel1'),
      responsavel2: col('responsavel2'),
      maquinas: `"maquinas"::text`,
    },
    rotulo: (r) => txt(r.descricao),
  },
  {
    arquivo: 'PCPA64I.DAT',
    titulo: 'Equipamentos',
    layout: LAYOUT_PCPA64I,
    tabela: 'Equipamento',
    camposChave: ['grupoCodigo', 'codigo'],
    chave: (r) => (txt(r.descricao) ? `${Number(r.grupoCodigo)}|${Number(r.codigo)}` : null),
    chaveSql: `"grupoCodigo" || '|' || "codigo"`,
    campos: {
      descricao: col('descricao'),
      modelo: col('modelo'),
      marca: col('marca'),
      ano: col('ano'),
      capacidade: col('capacidade'),
      qtde: col('quantidade'),
      restante: `coalesce("custoHora"::text, "custoM"::text, "custoS"::text, "horarioTrabalho"::text)`,
    },
    rotulo: (r) => txt(r.descricao),
  },
  {
    arquivo: 'PCPA129I.DAT',
    titulo: 'Ferramentas',
    layout: LAYOUT_PCPA129I,
    tabela: 'Ferramenta',
    camposChave: ['fabrica', 'numero', 'matricula'],
    chave: (r) => {
      const numero = txt(r.numero);
      if (!numero) return null;
      const fabrica = String(r.fabrica ?? '').slice(0, 1) || ' ';
      return `${fabrica}|${numero}|${Number(r.matricula) || 0}`;
    },
    chaveSql: `"fabrica" || '|' || "numero" || '|' || "matricula"`,
    campos: {
      cavidade: col('cavidade'),
      sufixo: col('sufixo'),
      descricao: col('descricao'),
      checkList: col('checkList'),
      tabMp: `"materiasPrimas"::text`,
      tabRel: `"relacionamentos"::text`,
      limiteAfiacao: col('limiteAfiacao'),
      acumGolpes: col('acumGolpes'),
      anoIni: col('dataInicio'),
      mesIni: col('dataInicio'),
      diaIni: col('dataInicio'),
      anoFin: col('dataFim'),
      mesFin: col('dataFim'),
      diaFin: col('dataFim'),
      plContNr: col('plContNr'),
    },
    rotulo: (r) => txt(r.descricao),
  },
];

/** Arquivos de movimento: só contagem (estrutura × banco). */
const MOVIMENTOS: { arquivo: string; tabela: string; obs?: string }[] = [
  { arquivo: 'PCPA28I.DAT', tabela: 'OrdemProducao' },
  { arquivo: 'PCPA28II.DAT', tabela: 'OrdemProducao', obs: 'complemento (update na OP)' },
  { arquivo: 'PCPA28E.DAT', tabela: 'OrdemProducaoOperacao' },
  { arquivo: 'PCPA71I.DAT', tabela: 'OrdemProducaoBaixaConsolidada' },
  { arquivo: 'PCPA132I.DAT', tabela: 'OrdemProducaoBaixaOperacao' },
  { arquivo: 'PCPA76I.DAT', tabela: 'MovimentoMateriaPrima', obs: 'junto com PCPA109I' },
  { arquivo: 'PCPA109I.DAT', tabela: 'OrdemProducaoBaixaMateriaPrima' },
  { arquivo: 'PCPA66I.DAT', tabela: 'ProgramacaoEntrega' },
  { arquivo: 'PCPA70I.DAT', tabela: 'ProcessoProdutivo' },
  { arquivo: 'PCPA70C.DAT', tabela: 'ProcessoProdutivo', obs: 'complemento' },
  { arquivo: 'PCPA70XI.DAT', tabela: 'ProcessoOperacao' },
  { arquivo: 'PCPA103I.DAT', tabela: 'MateriaPrimaPeca' },
  { arquivo: 'PCPA41I.DAT', tabela: 'PedidoCompra' },
  { arquivo: 'PCPA41II.DAT', tabela: 'PedidoMpAberto' },
  { arquivo: 'PCPA73I.DAT', tabela: 'Nrmp' },
  { arquivo: 'PCPA73II.DAT', tabela: 'NrmpConsulta' },
  { arquivo: 'PCPA68I.DAT', tabela: 'SaldoPlanejamento' },
];

// ---------------------------------------------------------------------------

/** Mesmo parse do layout, mas como o código antigo lia (Latin-1) — para detectar acento corrompido. */
function parseLatin1(buf: Buffer, layout: LayoutRegistro): Reg {
  const r: Reg = {};
  let off = 0;
  for (const c of layout.campos) {
    r[c.nome] = buf.toString('latin1', off, off + c.tamanho).trim();
    off += c.tamanho;
  }
  return r;
}

function configIndexed(arquivo: string): IDX.ConfigArquivoIndexed | undefined {
  return Object.values(IDX).find(
    (v): v is IDX.ConfigArquivoIndexed =>
      typeof v === 'object' && v !== null && (v as IDX.ConfigArquivoIndexed).nomeArquivo === arquivo,
  );
}

/**
 * Simula a leitura antiga por passo fixo e classifica cada posição pelo cabeçalho
 * Micro Focus que deveria estar logo antes dos dados.
 */
function analisarPassoFixo(caminho: string, cfg: IDX.ConfigArquivoIndexed) {
  const buf = fs.readFileSync(caminho);
  let total = 0;
  let excluidos = 0;
  let desalinhados = 0;
  for (let off = cfg.offsetInicial; off + (cfg.skipIndiceBytes ?? 0) + cfg.tamanhoLogico <= buf.length; off += cfg.passoFisico) {
    total++;
    const posCab = off + (cfg.skipIndiceBytes ?? 0) - 2;
    const cab = buf.readUInt16BE(posCab);
    const tipo = cab >>> 12;
    const tamanho = cab & 0xfff;
    // Registro "encaixa" no passo se o tamanho real (+ cabeçalho, alinhado em 4) é o passo,
    // mesmo quando o layout lê só os primeiros N bytes (ex.: PCPA132I: real 200, layout 194)
    const encaixa =
      tamanho === cfg.tamanhoLogico ||
      (tamanho > cfg.tamanhoLogico && Math.ceil((tamanho + 2) / 4) * 4 === cfg.passoFisico);
    if (tipo === 2 && encaixa) excluidos++;
    else if (!([4, 5, 7, 8].includes(tipo) && encaixa)) desalinhados++;
  }
  return { total, excluidos, desalinhados };
}

async function contarTabela(tabela: string): Promise<number | null> {
  try {
    const r = await prisma.$queryRawUnsafe<{ n: bigint }[]>(`select count(*) n from "${tabela}"`);
    return Number(r[0].n);
  } catch {
    return null;
  }
}

function csv(nome: string, cabecalho: string[], linhas: (string | number)[][]) {
  fs.mkdirSync(DIR_CSV, { recursive: true });
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const corpo = [cabecalho, ...linhas].map((l) => l.map(esc).join(';')).join('\n');
  // BOM para o Excel abrir com acentos
  fs.writeFileSync(join(DIR_CSV, nome), '﻿' + corpo + '\n');
}

const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(0)}%` : '—');

type ResultadoEstrutura = {
  arquivo: string;
  tabela: string;
  ativos: number;
  excluidos: number;
  passoFixo: number;
  /** Posições da leitura antiga que caem num registro excluído */
  passoFixoExcluidos: number;
  /** Posições da leitura antiga que não caem no início de um registro (lixo) */
  passoFixoDesalinhados: number;
  banco: number | null;
  obs?: string;
};

async function conferirEstrutura(arquivo: string, tabela: string, obs?: string): Promise<ResultadoEstrutura | null> {
  const caminho = caminhoLegado(arquivo);
  if (!fs.existsSync(caminho)) return null;
  const mf = lerRegistrosMicroFocus(caminho);
  const cfg = configIndexed(arquivo);
  const pf = cfg ? analisarPassoFixo(caminho, cfg) : { total: 0, excluidos: 0, desalinhados: 0 };
  return {
    arquivo,
    tabela,
    ativos: mf.ativos.length,
    excluidos: mf.excluidos.length,
    passoFixo: pf.total,
    passoFixoExcluidos: pf.excluidos,
    passoFixoDesalinhados: pf.desalinhados,
    banco: await contarTabela(tabela),
    obs,
  };
}

type ResultadoCadastro = {
  conf: ConfCadastro;
  ativosValidos: number;
  chavesLegado: number;
  duplicadas: number;
  linhasBanco: number;
  faltando: number;
  sobrando: number;
  excluidosNoBanco: number;
  cobertura: { campo: string; coluna: string | null; legado: number; banco: number }[];
  divergenciasTexto: number;
  acentoCorrompido: number;
};

async function conferirCadastro(conf: ConfCadastro): Promise<ResultadoCadastro> {
  const caminho = caminhoLegado(conf.arquivo);
  const mf = lerRegistrosMicroFocus(caminho);
  const tamLogico = conf.layout.tamanhoRegistro;

  // Legado: registros ativos, indexados pela chave
  const legado = new Map<string, { r: Reg; l1: Reg }>();
  let duplicadas = 0;
  let ativosValidos = 0;
  for (const reg of mf.ativos) {
    if (reg.tamanho < tamLogico) continue;
    const dados = reg.dados.subarray(0, tamLogico);
    const r = parseRegistro(dados, conf.layout);
    const k = conf.chave(r);
    if (!k) continue;
    ativosValidos++;
    if (legado.has(k)) duplicadas++;
    legado.set(k, { r, l1: parseLatin1(dados, conf.layout) });
  }
  const excluidos = new Map<string, Reg>();
  for (const reg of mf.excluidos) {
    if (reg.tamanho < tamLogico) continue;
    const r = parseRegistro(reg.dados.subarray(0, tamLogico), conf.layout);
    const k = conf.chave(r);
    if (k && !legado.has(k)) excluidos.set(k, r);
  }

  // Banco
  const colunas = [...new Set(Object.values(conf.campos).filter((c): c is string => !!c))];
  const sel = colunas.map((c, i) => `(${c})::text as c${i}`).join(', ');
  const linhas = await prisma.$queryRawUnsafe<Record<string, string | null>[]>(
    `select (${conf.chaveSql}) as k${sel ? ', ' + sel : ''} from "${conf.tabela}"`,
  );
  const banco = new Map<string, Record<string, string | null>>();
  for (const l of linhas) {
    const row: Record<string, string | null> = {};
    colunas.forEach((c, i) => (row[c] = l[`c${i}`]));
    banco.set(String(l.k), row);
  }

  // Chaves
  const faltando = [...legado.keys()].filter((k) => !banco.has(k));
  // Para arquivos complementares (22II/22B) a tabela tem mais linhas que o arquivo: "sobrando" não se aplica
  const complementar = conf.tabela === 'MateriaPrima' && conf.arquivo !== 'PCPA22I.DAT';
  const sobrando = complementar ? [] : [...banco.keys()].filter((k) => !legado.has(k));
  const excluidosNoBanco = [...excluidos.keys()].filter((k) => banco.has(k));

  const base = conf.arquivo.replace('.DAT', '');
  csv(
    `${base}-faltando-no-banco.csv`,
    ['chave', 'descricao'],
    faltando.map((k) => [k, conf.rotulo(legado.get(k)!.r)]),
  );
  if (!complementar) {
    csv(
      `${base}-sobrando-no-banco.csv`,
      ['chave', 'excluido_no_legado', 'descricao_legado_excluido'],
      sobrando.map((k) => [k, excluidos.has(k) ? 'SIM' : 'não', excluidos.has(k) ? conf.rotulo(excluidos.get(k)!) : '']),
    );
  }

  // Cobertura + divergências
  const cobertura: ResultadoCadastro['cobertura'] = [];
  const divergencias: (string | number)[][] = [];
  let acentoCorrompido = 0;
  const camposTexto = new Set(conf.layout.campos.filter((c) => c.tipo === 'texto').map((c) => c.nome));

  for (const campo of conf.layout.campos) {
    if (CAMPOS_IGNORADOS.has(campo.nome) || conf.camposChave.includes(campo.nome)) continue;
    const coluna = campo.nome in conf.campos ? conf.campos[campo.nome] : null;
    let nLeg = 0;
    let nBan = 0;
    for (const [k, { r, l1 }] of legado) {
      if (!vazio(r[campo.nome])) nLeg++;
      if (!coluna) continue;
      const b = banco.get(k);
      const vb = b?.[coluna];
      if (b && vb != null && !vazio(vb)) nBan++;

      // Divergência de texto (só campos texto mapeados 1:1)
      const umParaUm = Object.values(conf.campos).filter((c) => c === coluna).length === 1;
      if (b && camposTexto.has(campo.nome) && umParaUm && !coluna.includes('::text')) {
        const esperado = txt(r[campo.nome]);
        const atual = (vb ?? '').trim();
        // Campo numérico guardado como texto no layout (ex.: PIC 9(07)V999) — não é comparação de texto
        // (inclui sinal embutido COBOL no último byte: 'p'..'y', '{', '}', 'A'..'R')
        const soDigitos = /^[\d\s.,+-]*[p-y{}A-R]?$/.test(esperado) && /\d/.test(esperado);
        if (!soDigitos && esperado !== atual) {
          const antigo = txt(l1[campo.nome]);
          const corrompido = antigo === atual && antigo !== esperado;
          if (corrompido) acentoCorrompido++;
          divergencias.push([k, campo.nome, esperado, atual, corrompido ? 'acento (Latin-1×CP850)' : 'valor diferente']);
        }
      }
    }
    cobertura.push({ campo: campo.nome, coluna, legado: nLeg, banco: nBan });
  }

  csv(`${base}-divergencias-texto.csv`, ['chave', 'campo', 'legado', 'banco', 'tipo'], divergencias);
  csv(
    `${base}-cobertura-campos.csv`,
    ['campo_legado', 'coluna_banco', 'preenchidos_legado', 'preenchidos_banco', 'situacao'],
    cobertura.map((c) => [c.campo, c.coluna ?? '', c.legado, c.banco, situacao(c)]),
  );

  return {
    conf,
    ativosValidos,
    chavesLegado: legado.size,
    duplicadas,
    linhasBanco: banco.size,
    faltando: faltando.length,
    sobrando: sobrando.length,
    excluidosNoBanco: excluidosNoBanco.length,
    cobertura,
    divergenciasTexto: divergencias.length,
    acentoCorrompido,
  };
}

function situacao(c: { coluna: string | null; legado: number; banco: number }): string {
  if (c.legado === 0) return 'vazio no legado';
  if (!c.coluna) return 'NÃO MIGRADO (sem coluna)';
  if (c.banco === 0) return 'NÃO MIGRADO (coluna vazia)';
  if (c.banco < c.legado * 0.98) return 'PARCIAL';
  return 'ok';
}

function relatorio(estrutura: ResultadoEstrutura[], cadastros: ResultadoCadastro[]): string {
  const hoje = new Date().toISOString().slice(0, 10);
  const L: string[] = [];
  L.push('# 21 — Conferência legado × sistema novo');
  L.push('');
  L.push(`Gerado por \`npm run conferir\` (pcp-homol-migracao) em ${hoje}.`);
  L.push(`Origem: \`${process.env.LEGACY_DATA_PATH}\`. Detalhes linha a linha em \`pcp-homol-migracao/conferencia/*.csv\`.`);
  L.push('');
  L.push('## 1. Cadastros: resumo');
  L.push('');
  L.push('| Arquivo | Cadastro | Ativos no legado | No banco | Faltando no banco | Sobrando no banco | Excluídos no legado presentes no banco | Campos não migrados | Textos divergentes (acento) |');
  L.push('|---|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const c of cadastros) {
    const naoMig = c.cobertura.filter((x) => situacao(x).startsWith('NÃO MIGRADO')).length;
    const comDado = c.cobertura.filter((x) => x.legado > 0).length;
    L.push(
      `| ${c.conf.arquivo} | ${c.conf.titulo} | ${c.chavesLegado} | ${c.linhasBanco} | ${c.faltando} | ${c.conf.tabela === 'MateriaPrima' && c.conf.arquivo !== 'PCPA22I.DAT' ? '—' : c.sobrando} | ${c.excluidosNoBanco} | ${naoMig} de ${comDado} | ${c.divergenciasTexto} (${c.acentoCorrompido}) |`,
    );
  }
  L.push('');
  L.push('## 2. Cadastros: cobertura por campo');
  L.push('');
  L.push('Só aparecem campos que têm dado no legado. "Preenchido" = texto não vazio ou número diferente de zero, contado sobre os registros ativos.');
  for (const c of cadastros) {
    L.push('');
    L.push(`### ${c.conf.arquivo} — ${c.conf.titulo}`);
    L.push('');
    L.push('| Campo legado | Coluna no banco | Preenchido no legado | Preenchido no banco | Situação |');
    L.push('|---|---|---:|---:|---|');
    for (const x of c.cobertura.filter((x) => x.legado > 0)) {
      L.push(
        `| ${x.campo} | ${x.coluna ? '`' + x.coluna.replace(/"/g, '') + '`' : '—'} | ${x.legado} (${pct(x.legado, c.chavesLegado)}) | ${x.coluna ? `${x.banco} (${pct(x.banco, c.chavesLegado)})` : '—'} | ${situacao(x)} |`,
      );
    }
  }
  L.push('');
  L.push('## 3. Estrutura dos arquivos (todos os migrados)');
  L.push('');
  L.push('"Ativos"/"Excluídos" vêm do cabeçalho Micro Focus de cada registro. "Passo fixo" é o que a leitura antiga (`lerRegistrosIndexados`) enxerga:');
  L.push('quantas posições lê, quantas caem num registro **excluído** e quantas caem **desalinhadas** (fora do início de um registro: dado lido como lixo e, em geral, descartado).');
  L.push('');
  L.push('| Arquivo | Tabela | Ativos | Excluídos | Passo fixo: posições | … excluídas | … desalinhadas | Linhas no banco | Obs. |');
  L.push('|---|---|---:|---:|---:|---:|---:|---:|---|');
  for (const e of estrutura) {
    const alerta = e.passoFixoDesalinhados > 0 ? ' ⚠' : '';
    L.push(
      `| ${e.arquivo} | ${e.tabela} | ${e.ativos} | ${e.excluidos} | ${e.passoFixo} | ${e.passoFixoExcluidos} | ${e.passoFixoDesalinhados}${alerta} | ${e.banco ?? 'n/d'} | ${e.obs ?? ''} |`,
    );
  }
  L.push('');
  return L.join('\n');
}

async function main() {
  console.log('Conferência legado × banco (somente leitura)');
  console.log('Origem:', process.env.LEGACY_DATA_PATH);

  const cadastros: ResultadoCadastro[] = [];
  for (const conf of CADASTROS) {
    process.stdout.write(`  ${conf.arquivo}... `);
    const r = await conferirCadastro(conf);
    cadastros.push(r);
    console.log(`legado ${r.chavesLegado} | banco ${r.linhasBanco} | faltando ${r.faltando} | sobrando ${r.sobrando} | divergências ${r.divergenciasTexto}`);
  }

  const estrutura: ResultadoEstrutura[] = [];
  const vistos = new Set<string>();
  for (const c of CADASTROS) {
    if (vistos.has(c.arquivo)) continue;
    vistos.add(c.arquivo);
    const e = await conferirEstrutura(c.arquivo, c.tabela);
    if (e) estrutura.push(e);
  }
  for (const m of MOVIMENTOS) {
    const e = await conferirEstrutura(m.arquivo, m.tabela, m.obs);
    if (e) estrutura.push(e);
  }

  console.log('  Completude (LegadoRegistro, tabelas novas, inventário)...');
  const completude = await conferirCompletude(prisma);
  console.log(`  → ${completude.problemas} problema(s)`);

  fs.writeFileSync(ARQ_RELATORIO, relatorio(estrutura, cadastros) + '\n' + completude.markdown);
  console.log(`\n✓ Relatório: ${ARQ_RELATORIO}`);
  console.log(`✓ CSVs: ${DIR_CSV}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
