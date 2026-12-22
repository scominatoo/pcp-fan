/**
 * Menu do legado (PC1000.COB) → programas → arquivos que cada programa lê e grava.
 * SOMENTE LEITURA dos fontes em FANANDRI/FONTES.
 */

import * as fs from 'fs';
import { join } from 'path';
import { decodificarLegado } from '../parse-dat';
import { linhasCobol, sentencas } from '../cobol/fd';

export type OpcaoMenu = {
  menu: string;
  opcao: string;
  rotulo: string;
  programas: string[];
  /** De onde veio a opção: fonte PC1000.COB (2006) ou só no PC1000.EXE (2022) */
  origem: 'COB' | 'EXE';
};

export type Programa = {
  nome: string;
  funcao: string;
  existeCob: boolean;
  existeExe: boolean;
  /** .DAT que o programa grava (WRITE/REWRITE/DELETE), incluindo sub-programas chamados */
  grava: string[];
  /** .DAT só lidos */
  le: string[];
  relatorio: boolean;
  subprogramas: string[];
};

/** Seção do PC1000 → nome do menu (login do sistema). */
export const MENUS: Record<string, string> = {
  'INICIO-P': 'PRODUÇÃO',
  'INICIO-G': 'PROGRAMAÇÃO',
  'INICIO-ALMOX': 'ALMOXARIFADO',
  'INICIO-C': 'COMPRAS',
  'INICIO-ESTOQUE': 'ESTOQUE',
  'INICIO-QUALIDADE': 'QUALIDADE',
  'INICIO-MATERIAL': 'MATERIAIS',
  INICIO: 'FLUXO',
  'INICIO-F': 'FATURAMENTO',
  'INICIO-FI': 'FISCAL',
  'INICIO-VENDAS': 'VENDAS',
  'INICIO-MAGNETICO': 'MAGNÉTICO',
};

/** Menus do PCP (entram sempre). Os demais só quando gravam arquivo que um programa do PCP grava. */
export const MENUS_PCP = new Set(['PRODUÇÃO', 'PROGRAMAÇÃO', 'ALMOXARIFADO', 'COMPRAS', 'ESTOQUE', 'QUALIDADE', 'MATERIAIS']);

/**
 * Opções que existem só no PC1000.EXE de 21/12/2022 (o fonte é de 2006).
 * 162: rótulo "162 = RELATORIO DE POSICAO OP" nas strings do EXE; a lista de CALLs do EXE traz
 * PC1078G logo depois do PC1121 (última opção de COMPRAS) e antes do PC1065 (1ª de PRODUÇÃO).
 */
const OPCOES_SO_NO_EXE: OpcaoMenu[] = [
  { menu: 'COMPRAS', opcao: '162', rotulo: 'RELATORIO DE POSICAO OP', programas: ['PC1078G'], origem: 'EXE' },
];

function lerFonte(caminho: string): string {
  return decodificarLegado(fs.readFileSync(caminho));
}

function acharArquivo(dir: string, nome: string): string | null {
  const alvo = nome.toUpperCase();
  return fs.readdirSync(dir).find((f) => f.toUpperCase() === alvo) ?? null;
}

/** Rótulos "NNN = TEXTO" da tela de cada menu (VALUE das linhas PALT dentro do 01 TELA-MOSTRA-*). */
function rotulosPorOpcao(fonte: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const r of fonte.matchAll(/"(\d{3}) = ([^"]*)"/g)) {
    const txt = r[2].replace(/\s+/g, ' ').trim();
    if (!m.has(r[1])) m.set(r[1], txt);
  }
  return m;
}

export function lerMenu(dirLegado: string): OpcaoMenu[] {
  const fonte = lerFonte(join(dirLegado, 'FONTES', 'PC1000.COB'));
  const linhas = fonte.split(/\r?\n/).filter((l) => l.length < 7 || l[6] !== '*');
  const rotulosGerais = rotulosPorOpcao(fonte);

  // Rótulos por menu: as telas TELA-MOSTRA-x ficam na SCREEN SECTION; o mesmo número pode ter
  // texto diferente em cada menu. Guardamos o texto de cada tela quando dá para identificar.
  const opcoes: OpcaoMenu[] = [];
  let menu: string | null = null;
  let opcaoAtual: string | null = null;
  for (const l of linhas) {
    const sec = l.match(/^ {7}(INICIO[-A-Z]*)\.\s*$/);
    if (sec) {
      menu = MENUS[sec[1]] ?? null;
      opcaoAtual = null;
      continue;
    }
    if (!menu) continue;
    const op = l.match(/IF\s+WK-OPCAO\s*=\s*"(\d{3})"/);
    if (op) {
      opcaoAtual = op[1];
      continue;
    }
    const call = l.match(/CALL\s+"(PC[A-Z0-9]+)"/);
    if (call && opcaoAtual) {
      let o = opcoes.find((x) => x.menu === menu && x.opcao === opcaoAtual);
      if (!o) {
        o = { menu, opcao: opcaoAtual, rotulo: rotulosGerais.get(opcaoAtual) ?? '', programas: [], origem: 'COB' };
        opcoes.push(o);
      }
      if (!o.programas.includes(call[1])) o.programas.push(call[1]);
    }
  }
  // Rótulo específico do menu: procura a tela do menu (TELA-MOSTRA-<sufixo>) e os VALUE dela
  const telas = telasPorMenu(fonte);
  for (const o of opcoes) {
    const r = telas.get(o.menu)?.get(o.opcao);
    if (r) o.rotulo = r;
  }
  return [...opcoes, ...OPCOES_SO_NO_EXE];
}

/** TELA-MOSTRA-P → PRODUÇÃO etc. Cada tela referencia PALTnn; os PALT têm o texto. */
function telasPorMenu(fonte: string): Map<string, Map<string, string>> {
  const sufixo: Record<string, string> = {
    P: 'PRODUÇÃO', G: 'PROGRAMAÇÃO', ALMOX: 'ALMOXARIFADO', C: 'COMPRAS', ESTOQUE: 'ESTOQUE',
    QUALIDADE: 'QUALIDADE', MATERIAL: 'MATERIAIS', F: 'FATURAMENTO', FI: 'FISCAL', VENDAS: 'VENDAS',
    MAGNETICO: 'MAGNÉTICO',
  };
  // PALT: nível 1 com VALUE "NNN = ..."; agrupados em 01 de WORKING-STORAGE por menu (ex.: 01 TAB-P)
  const valores = new Map<string, string>();
  for (const r of fonte.matchAll(/\b(PALT[A-Z0-9-]*)\s+PIC\s+X\(\d+\)\s+VALUE\s+"(\d{3}) = ([^"]*)"/gi)) {
    valores.set(r[1].toUpperCase(), `${r[2]}|${r[3].replace(/\s+/g, ' ').trim()}`);
  }
  const res = new Map<string, Map<string, string>>();
  const blocos = fonte.split(/\n\s+01\s+TELA-MOSTRA-/i).slice(1);
  for (const b of blocos) {
    const suf = b.match(/^([A-Z]+)/i)?.[1]?.toUpperCase() ?? '';
    const nome = sufixo[suf];
    if (!nome) continue;
    const corpo = b.split(/\n\s+01\s/)[0];
    const m = new Map<string, string>();
    for (const r of corpo.matchAll(/\b(PALT[A-Z0-9-]*)\b/gi)) {
      const v = valores.get(r[1].toUpperCase());
      if (!v) continue;
      const [op, txt] = v.split('|');
      if (!m.has(op)) m.set(op, txt);
    }
    for (const r of corpo.matchAll(/"(\d{3}) = ([^"]*)"/g)) {
      if (!m.has(r[1])) m.set(r[1], r[2].replace(/\s+/g, ' ').trim());
    }
    res.set(nome, m);
  }
  return res;
}

type AnaliseCob = {
  funcao: string;
  grava: Set<string>;
  le: Set<string>;
  relatorio: boolean;
  chamados: string[];
};

/**
 * SELECT lógico → .DAT (pelo FILE-ID do FD ou literal no ASSIGN), registros 01 de cada FD,
 * e os verbos WRITE/REWRITE (registro) e DELETE (arquivo) da PROCEDURE DIVISION.
 * OPEN OUTPUT/I-O sozinho não conta como gravação: o legado abre OUTPUT para criar o arquivo ausente.
 */
function analisarCob(caminho: string): AnaliseCob {
  const bruto = lerFonte(caminho);
  const funcao = bruto.match(/Funcao\s*:\s*([^\r\n]*)/i)?.[1]?.replace(/[│|�]+\s*$/g, '').replace(/\s+/g, ' ').trim() ?? '';
  const ss = sentencas(linhasCobol(caminho));

  const datPorSelect = new Map<string, string>();
  const impressora = new Set<string>();
  for (const s of ss) {
    const m = s.match(/\bSELECT\s+(?:OPTIONAL\s+)?([A-Z0-9-]+)\s+ASSIGN\s+(?:TO\s+)?(\S+)/i);
    if (!m) continue;
    const sel = m[1].toUpperCase();
    const alvo = m[2].toUpperCase();
    if (/PRINTER|LPT|PRN/.test(alvo)) impressora.add(sel);
    const lit = alvo.match(/"([^"]+\.DAT)"/i)?.[1];
    if (lit) datPorSelect.set(sel, lit.toUpperCase());
  }
  const regPorSelect = new Map<string, Set<string>>();
  let fdAtual: string | null = null;
  for (const s of ss) {
    const fd = s.match(/^(?:FD|SD)\s+([A-Z0-9-]+)\b/i);
    if (fd) {
      fdAtual = fd[1].toUpperCase();
      const fileId = s.match(/FILE-ID\s+(?:IS\s+)?"([^"]+)"/i)?.[1];
      if (fileId && /\.DAT$/i.test(fileId)) datPorSelect.set(fdAtual, fileId.toUpperCase());
      regPorSelect.set(fdAtual, new Set());
      continue;
    }
    if (/^(WORKING-STORAGE|LINKAGE|SCREEN|PROCEDURE)/i.test(s)) fdAtual = null;
    if (!fdAtual) continue;
    // Um "01 NOME" pode estar no meio da sentença anterior (o ponto vem depois do PIC)
    for (const r of s.matchAll(/(?:^|\s)0?1\s+([A-Z][A-Z0-9-]*)/gi)) {
      regPorSelect.get(fdAtual)!.add(r[1].toUpperCase());
    }
  }
  const selPorReg = new Map<string, string>();
  for (const [sel, regs] of regPorSelect) for (const r of regs) selPorReg.set(r, sel);

  const proc = ss.slice(Math.max(0, ss.findIndex((s) => /^PROCEDURE\s+DIVISION/i.test(s)))).join(' ');
  const gravaSel = new Set<string>();
  for (const r of proc.matchAll(/\b(?:WRITE|REWRITE)\s+([A-Z][A-Z0-9-]*)/gi)) {
    const sel = selPorReg.get(r[1].toUpperCase());
    if (sel) gravaSel.add(sel);
  }
  for (const r of proc.matchAll(/\bDELETE\s+([A-Z][A-Z0-9-]*)/gi)) {
    const sel = r[1].toUpperCase();
    if (datPorSelect.has(sel)) gravaSel.add(sel);
  }
  const usados = new Set<string>();
  for (const r of proc.matchAll(/\bOPEN\s+((?:(?:INPUT|OUTPUT|I-O|EXTEND)\s+(?:[A-Z][A-Z0-9-]*\s*)+)+)/gi)) {
    for (const t of r[1].split(/\s+/)) if (datPorSelect.has(t.toUpperCase())) usados.add(t.toUpperCase());
  }
  const grava = new Set<string>();
  const le = new Set<string>();
  for (const [sel, dat] of datPorSelect) {
    if (dat === 'INSTALL.DAT') continue;
    if (gravaSel.has(sel)) grava.add(dat);
    else if (usados.has(sel)) le.add(dat);
  }
  const relatorio =
    [...impressora].some((s) => regPorSelect.has(s)) || /ASSIGN\s+(?:TO\s+)?PRINTER/i.test(ss.join(' '));
  const chamados = [...new Set([...proc.matchAll(/\bCALL\s+"(PC[A-Z0-9]+)"/gi)].map((r) => r[1].toUpperCase()))];
  return { funcao, grava, le, relatorio, chamados };
}

/** Analisa os programas chamados pelo menu, seguindo os CALL internos (sub-menus como PC1128). */
export function lerProgramas(dirLegado: string, nomes: string[]): Map<string, Programa> {
  const dirFontes = join(dirLegado, 'FONTES');
  const cache = new Map<string, AnaliseCob | null>();
  const analisar = (nome: string) => {
    if (!cache.has(nome)) {
      const cob = acharArquivo(dirFontes, `${nome}.COB`);
      cache.set(nome, cob ? analisarCob(join(dirFontes, cob)) : null);
    }
    return cache.get(nome)!;
  };
  const res = new Map<string, Programa>();
  for (const nome of nomes) {
    const a = analisar(nome);
    const grava = new Set(a?.grava ?? []);
    const le = new Set(a?.le ?? []);
    let relatorio = a?.relatorio ?? false;
    const subs: string[] = [];
    const fila = [...(a?.chamados ?? [])];
    while (fila.length) {
      const s = fila.shift()!;
      if (s === nome || subs.includes(s) || s === 'PC1000') continue;
      subs.push(s);
      const b = analisar(s);
      if (!b) continue;
      b.grava.forEach((x) => grava.add(x));
      b.le.forEach((x) => le.add(x));
      relatorio ||= b.relatorio;
      fila.push(...b.chamados);
    }
    for (const g of grava) le.delete(g);
    res.set(nome, {
      nome,
      funcao: a?.funcao ?? '',
      existeCob: !!a,
      existeExe: !!acharArquivo(dirLegado, `${nome}.EXE`),
      grava: [...grava].sort(),
      le: [...le].sort(),
      relatorio,
      subprogramas: subs,
    });
  }
  return res;
}
