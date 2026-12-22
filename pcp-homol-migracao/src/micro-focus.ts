/**
 * Leitura estrutural de arquivos .DAT indexados do Micro Focus COBOL (IDXFORMAT 3/4).
 *
 * Cada registro físico começa com um cabeçalho de 2 bytes (4 quando o registro
 * máximo passa de 4095 bytes):
 *   - 4 bits altos = tipo do registro
 *   - demais bits  = tamanho do registro lógico
 * e o próximo registro começa alinhado em múltiplo de 4 bytes.
 *
 * Tipos (documentação Micro Focus "File Structures"):
 *   1 = sistema, 2 = EXCLUÍDO, 3 = cabeçalho/sistema, 4 = registro normal,
 *   5 = registro reduzido, 6 = ponteiro, 7 = normal via ponteiro, 8 = reduzido via ponteiro
 *
 * A leitura por "passo fixo" (ler-indexed-dat.ts) não enxerga esse tipo e por isso
 * importa registros EXCLUÍDOS como se fossem válidos. Esta leitura devolve só os
 * registros ativos (4, 5, 7, 8).
 *
 * Além disso, o .DAT pode guardar CÓPIAS VELHAS de um registro com tipo "normal" que o
 * índice (.IDX) já não referencia — ex.: PCPA41I tem 85.582 registros normais mas só
 * 24.035 pedidos; o índice aponta só para o último de cada chave. Quando existe o .IDX,
 * mantemos apenas os registros cuja posição aparece nele como ponteiro (4 bytes BE).
 */

import * as fs from 'fs';

export const TIPOS_ATIVOS = new Set([4, 5, 7, 8]);
export const TIPO_EXCLUIDO = 2;

export type RegistroMicroFocus = {
  /** Posição do início dos dados (após o cabeçalho) no arquivo */
  posicao: number;
  tipo: number;
  tamanho: number;
  dados: Buffer;
};

export type ResultadoMicroFocus = {
  /** Registros ativos (tipos 4/5/7/8) */
  ativos: RegistroMicroFocus[];
  /** Registros marcados como excluídos (tipo 2) */
  excluidos: RegistroMicroFocus[];
  /** Contagem de todos os tipos encontrados (inclui sistema/cabeçalho) */
  tipos: Record<string, number>;
  /** true se a varredura parou antes do fim por cabeçalho inválido */
  interrompido: boolean;
  /** Registros "normais" que o .IDX não referencia (cópias velhas) — descartados de `ativos` */
  foraDoIndice: RegistroMicroFocus[];
  /** false quando não havia .IDX ao lado do .DAT (sem validação pelo índice) */
  validadoPeloIndice: boolean;
};

/** Procura o .IDX irmão do .DAT (mesmo nome, extensão em maiúscula ou minúscula). */
function caminhoIndice(caminhoDat: string): string | null {
  for (const ext of ['.IDX', '.idx']) {
    const c = caminhoDat.replace(/\.dat$/i, ext);
    if (c !== caminhoDat && fs.existsSync(c)) return c;
  }
  return null;
}

/**
 * Posições (do cabeçalho do registro no .DAT) referenciadas pelo .IDX.
 * O nó folha guarda chave + ponteiro de 4 bytes big-endian para o cabeçalho do registro.
 * Varre o índice inteiro procurando valores que coincidem com posições reais de registro;
 * coincidência por acaso é rara e só pode MANTER um registro a mais, nunca descartar um vivo.
 */
function posicoesNoIndice(caminhoIdx: string, posicoes: Set<number>): Set<number> {
  const idx = fs.readFileSync(caminhoIdx);
  const achadas = new Set<number>();
  for (let o = 0; o + 4 <= idx.length; o++) {
    const v = idx.readUInt32BE(o);
    if (posicoes.has(v)) achadas.add(v);
  }
  return achadas;
}

function lerCabecalho(buf: Buffer, pos: number, tamCab: number) {
  const valor = tamCab === 2 ? buf.readUInt16BE(pos) : buf.readUInt32BE(pos);
  const bitsTamanho = tamCab * 8 - 4;
  return { tipo: valor >>> bitsTamanho, tamanho: valor & ((1 << bitsTamanho) - 1) };
}

/** Detecta se o arquivo usa cabeçalho de 2 ou 4 bytes (o 1º registro é sempre tipo 3). */
function detectarTamanhoCabecalho(buf: Buffer): 2 | 4 | null {
  if (buf.length < 4) return null;
  if (lerCabecalho(buf, 0, 2).tipo === 3) return 2;
  if (lerCabecalho(buf, 0, 4).tipo === 3) return 4;
  return null;
}

export function ehArquivoMicroFocus(caminho: string): boolean {
  return detectarTamanhoCabecalho(fs.readFileSync(caminho)) !== null;
}

/**
 * Percorre o arquivo registro a registro seguindo os cabeçalhos Micro Focus.
 * Blocos zerados (preenchimento) são pulados de 4 em 4 bytes.
 */
export function lerRegistrosMicroFocus(
  caminho: string,
  opcoes: { validarIndice?: boolean } = {},
): ResultadoMicroFocus {
  const buf = fs.readFileSync(caminho);
  const tamCab = detectarTamanhoCabecalho(buf);
  if (!tamCab) {
    throw new Error(`${caminho}: não parece um arquivo indexado Micro Focus`);
  }

  const alinhar = (n: number) => Math.ceil(n / 4) * 4;
  let ativos: RegistroMicroFocus[] = [];
  const excluidos: RegistroMicroFocus[] = [];
  const tipos: Record<string, number> = {};
  let interrompido = false;

  const cab = lerCabecalho(buf, 0, tamCab);
  let pos = alinhar(tamCab + cab.tamanho);

  while (pos + tamCab <= buf.length) {
    const { tipo, tamanho } = lerCabecalho(buf, pos, tamCab);
    if (tipo === 0 && tamanho === 0) {
      pos += 4;
      continue;
    }
    const inicio = pos + tamCab;
    if (inicio + tamanho > buf.length) {
      interrompido = true;
      break;
    }
    tipos[tipo] = (tipos[tipo] ?? 0) + 1;
    const reg = { posicao: inicio, tipo, tamanho, dados: buf.subarray(inicio, inicio + tamanho) };
    // posicao aponta para os dados; o índice aponta para o cabeçalho (inicio - tamCab)
    if (TIPOS_ATIVOS.has(tipo)) ativos.push(reg);
    else if (tipo === TIPO_EXCLUIDO) excluidos.push(reg);
    pos = alinhar(inicio + tamanho);
  }

  let foraDoIndice: RegistroMicroFocus[] = [];
  let validadoPeloIndice = false;
  const idx = opcoes.validarIndice === false ? null : caminhoIndice(caminho);
  if (idx) {
    validadoPeloIndice = true;
    const noIndice = posicoesNoIndice(idx, new Set(ativos.map((r) => r.posicao - tamCab)));
    foraDoIndice = ativos.filter((r) => !noIndice.has(r.posicao - tamCab));
    if (foraDoIndice.length) {
      const fora = new Set(foraDoIndice);
      ativos = ativos.filter((r) => !fora.has(r));
    }
  }

  return { ativos, excluidos, tipos, interrompido, foraDoIndice, validadoPeloIndice };
}
