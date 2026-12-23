/**
 * Parser de FD COBOL (Micro Focus) → layout com offsets, e decodificador de registro.
 *
 * Fonte da verdade do formato de cada .DAT: o FD nos programas em FANANDRI/FONTES.
 * Suporta: níveis 01–49 (inclusive "5"/"9" sem zero), PIC X/9/S9/V/Z (DISPLAY),
 * COMP-3 (decimal compactado), COMP/BINARY, OCCURS n [TIMES], REDEFINES (ignorado:
 * vale a definição original) e FILLER.
 */

import * as fs from 'fs';
import * as path from 'path';
import { decodificarLegado } from '../parse-dat';

export type TipoCampo = 'texto' | 'numero' | 'comp3' | 'binario';

export type CampoFd = {
  /** Nome COBOL (ex.: FOR-CODIGO) */
  nome: string;
  /** Caminho com índices de OCCURS achatado (ex.: PD-TAB-COMPLEMETAR[3].PD-ITEM) */
  caminho: string;
  offset: number;
  tamanho: number;
  tipo: TipoCampo;
  /** Dígitos inteiros + decimais (numéricos) */
  digitos: number;
  decimais: number;
  sinal: boolean;
  filler: boolean;
};

type No = {
  nivel: number;
  nome: string;
  pic?: string;
  uso?: 'comp3' | 'binario';
  occurs: number;
  redefines: boolean;
  filhos: No[];
};

export type Fd = {
  /** Nome do FD (ex.: FORNECEDOR) */
  fd: string;
  /** Nome do registro 01 */
  registro: string;
  programa: string;
  /** Árvore do registro (para montar objetos com OCCURS como array) */
  raiz: No;
  /** Campos elementares achatados */
  campos: CampoFd[];
  tamanho: number;
  /** Campos da RECORD KEY (nomes elementares, na ordem) */
  chave: string[];
};

// ---------------------------------------------------------------------------
// Leitura do fonte

export function linhasCobol(arquivoCob: string): string[] {
  const bruto = decodificarLegado(fs.readFileSync(arquivoCob));
  return bruto
    .split(/\r?\n/)
    .filter((l) => l.length < 7 || (l[6] !== '*' && l[6] !== '/'))
    .map((l) => l.slice(6, 72));
}

/** Junta as linhas em sentenças COBOL (terminadas por ponto). */
export function sentencas(linhas: string[]): string[] {
  const texto = linhas.join(' ');
  return texto
    .split(/\.(?=\s|$)/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** Expande PIC: "9(05)V99" → { inteiros: 5, decimais: 2 }; "X(10)" → { x: 10 } */
function analisarPic(pic: string) {
  const exp = pic.toUpperCase().replace(/([X9AZB*$,.\-+])\((\d+)\)/g, (_, c, n) => c.repeat(Number(n)));
  const sinal = exp.startsWith('S');
  const corpo = exp.replace(/^S/, '');
  if (/[XAB]/.test(corpo)) return { texto: true as const, tamanho: corpo.length, sinal: false, inteiros: 0, decimais: 0 };
  const [int, dec = ''] = corpo.split('V');
  const conta = (s: string) => s.replace(/[^9Z*$,.\-+]/g, '').length;
  // Editados (Z, ., ,) ocupam bytes mas são lidos como texto numérico
  const editado = /[Z*$,.\-+]/.test(corpo.replace('V', ''));
  return {
    texto: false as const,
    editado,
    tamanho: conta(int) + conta(dec),
    sinal,
    inteiros: (int.match(/[9Z]/g) ?? []).length,
    decimais: (dec.match(/9/g) ?? []).length,
  };
}

function parseItens(corpo: string[]): No {
  const raiz: No = { nivel: 0, nome: 'RAIZ', occurs: 1, redefines: false, filhos: [] };
  const pilha: No[] = [raiz];
  for (const s of corpo) {
    const m = s.match(/^(\d{1,2})\s+([A-Z0-9][A-Z0-9-]*)\b(.*)$/i);
    if (!m) continue;
    const nivel = Number(m[1]);
    if (nivel === 66 || nivel === 77 || nivel === 88) continue;
    const resto = m[3];
    const pic = resto.match(/\bPIC(?:TURE)?\s+(?:IS\s+)?(\S+)/i)?.[1];
    const occurs = Number(resto.match(/\bOCCURS\s+(\d+)/i)?.[1] ?? 1);
    const uso = /\bCOMP(UTATIONAL)?-3\b|\bPACKED-DECIMAL\b/i.test(resto)
      ? 'comp3'
      : /\bCOMP(UTATIONAL)?(-[45X])?\b|\bBINARY\b/i.test(resto)
        ? 'binario'
        : undefined;
    const no: No = {
      nivel,
      nome: m[2].toUpperCase(),
      pic,
      uso,
      occurs,
      redefines: /\bREDEFINES\b/i.test(resto),
      filhos: [],
    };
    while (pilha.length > 1 && pilha[pilha.length - 1].nivel >= nivel) pilha.pop();
    pilha[pilha.length - 1].filhos.push(no);
    pilha.push(no);
  }
  return raiz.filhos[0] ?? raiz;
}

/** Tamanho em bytes de um nó (considerando OCCURS e COMP-3). */
function tamanhoNo(no: No): number {
  let base: number;
  if (no.pic) {
    const p = analisarPic(no.pic);
    if (no.uso === 'comp3') base = Math.floor((p.tamanho) / 2) + 1;
    else if (no.uso === 'binario') base = p.tamanho <= 4 ? 2 : p.tamanho <= 9 ? 4 : 8;
    else base = p.tamanho + (p.texto ? 0 : 0);
  } else {
    base = no.filhos.filter((f) => !f.redefines).reduce((a, f) => a + tamanhoNo(f), 0);
  }
  return base * no.occurs;
}

function achatar(no: No, offset: number, prefixo: string, out: CampoFd[]) {
  const passo = tamanhoNo(no) / no.occurs;
  for (let i = 0; i < no.occurs; i++) {
    const nome = no.occurs > 1 ? `${no.nome}[${i}]` : no.nome;
    const caminho = prefixo ? `${prefixo}.${nome}` : nome;
    const base = offset + i * passo;
    if (no.pic) {
      const p = analisarPic(no.pic);
      out.push({
        nome: no.nome,
        caminho,
        offset: base,
        tamanho: passo,
        tipo: no.uso ?? (p.texto || ('editado' in p && p.editado) ? 'texto' : 'numero'),
        digitos: p.texto ? 0 : p.inteiros + p.decimais,
        decimais: p.texto ? 0 : p.decimais,
        sinal: p.sinal,
        filler: no.nome === 'FILLER',
      });
    } else {
      let off = base;
      for (const f of no.filhos) {
        if (f.redefines) continue;
        achatar(f, off, caminho, out);
        off += tamanhoNo(f);
      }
    }
  }
}

function nomesElementares(no: No): string[] {
  if (no.pic) return [no.nome];
  return no.filhos.filter((f) => !f.redefines).flatMap(nomesElementares);
}

function acharNo(no: No, nome: string): No | null {
  if (no.nome === nome) return no;
  for (const f of no.filhos) {
    const r = acharNo(f, nome);
    if (r) return r;
  }
  return null;
}

/**
 * Lê todos os FDs de um programa que apontam para `arquivoDat` (pode haver mais de um
 * 01 com REDEFINES implícito — devolve cada registro 01).
 */
export function lerFdsDoPrograma(arquivoCob: string, arquivoDat: string): Fd[] {
  const ss = sentencas(linhasCobol(arquivoCob));
  const alvo = arquivoDat.toUpperCase();
  const resultado: Fd[] = [];

  // SELECT x ASSIGN ... RECORD KEY IS y
  const chavePorFd = new Map<string, string>();
  for (const s of ss) {
    const m = s.match(/\bSELECT\s+([A-Z0-9-]+)\b.*?\bRECORD\s+KEY\s+(?:IS\s+)?([A-Z0-9-]+)/i);
    if (m) chavePorFd.set(m[1].toUpperCase(), m[2].toUpperCase());
  }

  for (let i = 0; i < ss.length; i++) {
    const m = ss[i].match(/^(?:FD|SD)\s+([A-Z0-9-]+)\b(.*)$/i);
    if (!m) continue;
    const fileId = ss[i].match(/FILE-ID\s+(?:IS\s+)?"([^"]+)"/i)?.[1]?.toUpperCase();
    if (fileId !== alvo) continue;
    const nomeFd = m[1].toUpperCase();

    // Registros 01 até o próximo FD/SD/SECTION
    const corpo: string[] = [];
    for (let j = i + 1; j < ss.length; j++) {
      if (/^(FD|SD)\s|SECTION$|^WORKING-STORAGE|^PROCEDURE/i.test(ss[j])) break;
      corpo.push(ss[j]);
    }
    const blocos: string[][] = [];
    for (const s of corpo) {
      if (/^0?1\s/.test(s)) blocos.push([]);
      blocos[blocos.length - 1]?.push(s);
    }
    for (const b of blocos) {
      const raiz = parseItens(b);
      const campos: CampoFd[] = [];
      achatar(raiz, 0, '', campos);
      const chaveNo = chavePorFd.has(nomeFd) ? acharNo(raiz, chavePorFd.get(nomeFd)!) : null;
      resultado.push({
        fd: nomeFd,
        registro: raiz.nome,
        programa: path.basename(arquivoCob, path.extname(arquivoCob)),
        raiz,
        campos,
        tamanho: tamanhoNo(raiz),
        chave: chaveNo ? nomesElementares(chaveNo) : [],
      });
    }
  }
  return resultado;
}

/**
 * Procura, entre os fontes, o FD do arquivo cujo tamanho bate com o registro real.
 * Prefere os programas da lista `preferidos` (ex.: o programa de cadastro do arquivo).
 */
export function acharFd(
  dirFontes: string,
  arquivoDat: string,
  tamanhoReal: number,
  preferidos: string[] = [],
): Fd | null {
  const fontes = fs
    .readdirSync(dirFontes)
    .filter((f) => /\.cob$/i.test(f))
    .sort((a, b) => {
      const pa = preferidos.indexOf(a.replace(/\.cob$/i, '').toUpperCase());
      const pb = preferidos.indexOf(b.replace(/\.cob$/i, '').toUpperCase());
      // Depois dos preferidos: programas do PCP (PC1xxx) antes dos de conversão (CONV*, POW*)
      const ra = /^PC1/i.test(a) ? 0 : 1;
      const rb = /^PC1/i.test(b) ? 0 : 1;
      return (pa < 0 ? 999 : pa) - (pb < 0 ? 999 : pb) || ra - rb || a.localeCompare(b);
    });
  const alvo = new RegExp(`"${arquivoDat.replace('.', '\\.')}"`, 'i');
  for (const f of fontes) {
    const cam = path.join(dirFontes, f);
    if (!alvo.test(decodificarLegado(fs.readFileSync(cam)))) continue;
    const fds = lerFdsDoPrograma(cam, arquivoDat).filter((d) => d.tamanho === tamanhoReal);
    if (fds.length) return fds[0];
  }
  return null;
}

// ---------------------------------------------------------------------------
// Decodificação

/** COMP-3: dois dígitos por byte, último nibble = sinal (C/F positivo, D negativo). */
function decodificarComp3(buf: Buffer, decimais: number): string | null {
  let digitos = '';
  for (let i = 0; i < buf.length; i++) {
    const hi = buf[i] >> 4;
    const lo = buf[i] & 0x0f;
    if (i < buf.length - 1) {
      if (hi > 9 || lo > 9) return null;
      digitos += `${hi}${lo}`;
    } else {
      if (hi > 9) return null;
      digitos += `${hi}`;
      if (lo === 0x0d) digitos = '-' + digitos;
      else if (lo !== 0x0c && lo !== 0x0f) return null;
    }
  }
  return formatarDecimal(digitos, decimais);
}

function formatarDecimal(digitosComSinal: string, decimais: number): string | null {
  const negativo = digitosComSinal.startsWith('-');
  const d = digitosComSinal.replace('-', '');
  if (!/^\d+$/.test(d) || /^0+$/.test(d)) return null;
  const p = d.padStart(decimais + 1, '0');
  const int = BigInt(decimais ? p.slice(0, -decimais) : p).toString();
  const v = decimais ? `${int}.${p.slice(-decimais)}` : int;
  return negativo ? `-${v}` : v;
}

/** DISPLAY numérico com sinal embutido (overpunch) no último byte. */
function decodificarDisplay(texto: string, decimais: number): string | null {
  let t = texto.replace(/\s/g, '');
  if (!t) return null;
  const u = t.charCodeAt(t.length - 1);
  let neg = false;
  if (u >= 0x70 && u <= 0x79) {
    neg = true;
    t = t.slice(0, -1) + String(u - 0x70);
  } else if (t.endsWith('}')) {
    neg = true;
    t = t.slice(0, -1) + '0';
  } else if (t.endsWith('{')) t = t.slice(0, -1) + '0';
  else if (/[J-R]$/.test(t)) {
    neg = true;
    t = t.slice(0, -1) + String(u - 0x4a + 1);
  } else if (/[A-I]$/.test(t)) t = t.slice(0, -1) + String(u - 0x41 + 1);
  if (!/^\d+$/.test(t)) return null;
  return formatarDecimal((neg ? '-' : '') + t, decimais);
}

/** Valor de um campo elementar: string (texto/decimal) ou null quando vazio/zero/inválido. */
export function decodificarCampo(registro: Buffer, c: CampoFd): string | null {
  const bytes = registro.subarray(c.offset, c.offset + c.tamanho);
  if (bytes.length < c.tamanho) return null;
  switch (c.tipo) {
    case 'texto': {
      const s = decodificarLegado(bytes).replace(/[\x00-\x1f]/g, '').trim();
      return s || null;
    }
    case 'comp3':
      return decodificarComp3(bytes, c.decimais);
    case 'binario': {
      let n = 0n;
      for (const b of bytes) n = (n << 8n) | BigInt(b);
      if (c.sinal && bytes[0] & 0x80) n -= 1n << BigInt(bytes.length * 8);
      return n === 0n ? null : formatarDecimal(n.toString(), c.decimais);
    }
    default:
      return decodificarDisplay(decodificarLegado(bytes), c.decimais);
  }
}

/** Nome COBOL → camelCase sem o prefixo do arquivo (FOR-CODIGO → codigo quando prefixo=FOR). */
export function nomeCampo(nomeCobol: string, prefixos: string[] = []): string {
  let n = nomeCobol.toUpperCase();
  for (const p of prefixos) {
    if (n.startsWith(p + '-') && n.length > p.length + 1) {
      n = n.slice(p.length + 1);
      break;
    }
  }
  const partes = n.toLowerCase().split('-').filter(Boolean);
  return partes.map((p, i) => (i ? p[0].toUpperCase() + p.slice(1) : p)).join('');
}

/**
 * Monta objeto JSON do registro inteiro (OCCURS viram arrays; FILLER e vazios omitidos).
 * Usado em `dadosLegado` e no histórico — guarda tudo o que o registro tem.
 */
export function registroParaObjeto(registro: Buffer, fd: Fd): Record<string, unknown> {
  const porCaminho = new Map(fd.campos.map((c) => [c.caminho, c]));
  // Nomes elementares repetidos fora de OCCURS (ex.: CI-DATA-ULT-SAI reaproveita os nomes de
  // CI-DATA-ULT-ENT): grupos que os contêm ficam SEMPRE aninhados, para não trocar um pelo outro
  const contagem = new Map<string, number>();
  for (const c of fd.campos) if (!c.caminho.includes('[')) contagem.set(c.nome, (contagem.get(c.nome) ?? 0) + 1);
  const temRepetido = (no: No): boolean =>
    no.pic ? (contagem.get(no.nome) ?? 0) > 1 : no.filhos.some((f) => !f.redefines && temRepetido(f));
  const visitar = (no: No, caminhoPai: string, offsetIgnorado = 0): unknown => {
    const montar = (nomeItem: string): unknown => {
      const caminho = caminhoPai ? `${caminhoPai}.${nomeItem}` : nomeItem;
      if (no.pic) {
        const c = porCaminho.get(caminho);
        return c ? decodificarCampo(registro, c) : null;
      }
      const obj: Record<string, unknown> = {};
      for (const f of no.filhos) {
        if (f.redefines || f.nome === 'FILLER') continue;
        const v = visitar(f, caminho, offsetIgnorado);
        if (v == null || (Array.isArray(v) && v.length === 0) || (typeof v === 'object' && !Array.isArray(v) && Object.keys(v as object).length === 0)) continue;
        // Grupo sem OCCURS: "achata" os filhos no objeto pai para não criar níveis artificiais
        const achatar =
          !f.pic && f.occurs === 1 && typeof v === 'object' && !Array.isArray(v) && !temRepetido(f);
        if (achatar) Object.assign(obj, v);
        else obj[nomeCampo(f.nome)] = v;
      }
      return obj;
    };
    if (no.occurs > 1) {
      const itens = [];
      for (let i = 0; i < no.occurs; i++) itens.push(montar(`${no.nome}[${i}]`));
      // Remove ocorrências vazias do fim (tabelas OCCURS costumam ter só as primeiras preenchidas)
      while (itens.length && isVazio(itens[itens.length - 1])) itens.pop();
      return itens.map((x) => (isVazio(x) ? null : x));
    }
    return montar(no.nome);
  };
  return (visitar(fd.raiz, '') as Record<string, unknown>) ?? {};
}

function isVazio(v: unknown): boolean {
  if (v == null) return true;
  // Texto só com zeros (ex.: PIC X(10) "0000000000" em pesos) = ocorrência não usada
  if (typeof v === 'string') return /^[0\s.,]*$/.test(v);
  if (Array.isArray(v)) return v.every(isVazio);
  if (typeof v === 'object') return Object.values(v as object).every(isVazio);
  return false;
}
