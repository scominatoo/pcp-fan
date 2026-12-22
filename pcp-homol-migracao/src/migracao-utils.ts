/**
 * Utilitários compartilhados pelos scripts de migração.
 */

/** Converte data COBOL (ano/mês/dia) em Date ou null se inválida. */
export function dataCobol(
  ano: number,
  mes: number,
  dia: number,
): Date | null {
  if (ano < 1900 || ano > 2100 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return null;
  }
  return new Date(Date.UTC(ano, mes - 1, dia));
}

/** Formata hora COBOL HH:MM:SS */
export function horaCobol(hr: number, mn: number, sg: number): string | null {
  if (hr === 0 && mn === 0 && sg === 0) return null;
  return [
    String(hr).padStart(2, '0'),
    String(mn).padStart(2, '0'),
    String(sg).padStart(2, '0'),
  ].join(':');
}

/** Segundos totais a partir de HR/MN/SG COBOL */
export function segundosCobol(hr: number, mn: number, sg: number): number | null {
  if (hr === 0 && mn === 0 && sg === 0) return null;
  return hr * 3600 + mn * 60 + sg;
}

/** Remove bytes nulos e caracteres de controle de strings legadas */
export function sanitizarTexto(valor: string): string {
  return valor.replace(/[\x00-\x1f]/g, '').trim();
}

/** Normaliza código de produto legado */
export function normalizarProdutoCodigo(raw: string): string {
  return sanitizarTexto(raw);
}

/**
 * Monta chave compacta para lookup: GGGCCIIIII (10 dígitos)
 * a partir de grupo(3) + classificação(2) + item(5).
 */
export function chaveProdutoCompacta(
  grupo: number,
  classificacao: number,
  item: number,
): string {
  return [
    String(grupo).padStart(3, '0'),
    String(classificacao).padStart(2, '0'),
    String(item).padStart(5, '0'),
  ].join('');
}

/**
 * Tenta interpretar OP-PRODUTO / PROCESSO-PRODUTO (X15) como chave compacta.
 * Aceita "90531014", "0090531014", "009-05-31014", etc.
 */
export function parseProdutoLegado(codigo: string): {
  grupo: number;
  classificacao: number;
  item: number;
} | null {
  const limpo = normalizarProdutoCodigo(codigo);
  if (!limpo) return null;

  const comTracos = limpo.match(/^(\d{1,3})-(\d{1,2})-(\d{1,5})$/);
  if (comTracos) {
    return {
      grupo: parseInt(comTracos[1], 10),
      classificacao: parseInt(comTracos[2], 10),
      item: parseInt(comTracos[3], 10),
    };
  }

  const digitos = limpo.replace(/\D/g, '');
  if (digitos.length < 8) return null;

  const padded = digitos.padStart(10, '0').slice(-10);
  return {
    grupo: parseInt(padded.slice(0, 3), 10),
    classificacao: parseInt(padded.slice(3, 5), 10),
    item: parseInt(padded.slice(5, 10), 10),
  };
}

/** Parseia PIC 9(n)V9(m) de campo texto COBOL */
export function parseDecimalCobol(
  raw: string,
  casasDecimais: number,
): string | null {
  const digitos = raw.replace(/\D/g, '');
  if (!digitos || /^0+$/.test(digitos)) return null;
  const padded = digitos.padStart(casasDecimais + 1, '0');
  const intPart = padded.slice(0, -casasDecimais) || '0';
  const decPart = padded.slice(-casasDecimais);
  const valor = parseFloat(intPart + '.' + decPart);
  if (Number.isNaN(valor) || valor > 999.999) return null;
  return valor.toFixed(casasDecimais);
}

/** Flag S/N COBOL → boolean */
export function flagSn(valor: string): boolean {
  return valor.trim().toUpperCase() === 'S';
}

/** Extrai MPs do layout PCPA70I */
/**
 * Peso bruto da MP por peça — PIC 9(03)V9(08): 11 dígitos, 8 decimais implícitos.
 * Retorna null para zero ou conteúdo não numérico (lixo de registro).
 */
export function parsePesoMpCobol(raw: string): number | null {
  const texto = raw.trim();
  if (!/^\d+$/.test(texto)) return null;
  const valor = parseInt(texto, 10) / 1e8;
  return valor > 0 ? valor : null;
}

export function extrairMpsProcesso(r: Record<string, string | number>) {
  const mps = [];
  for (let i = 1; i <= 5; i++) {
    const classe = String(r[`mp${i}Classe`]).trim();
    const item = r[`mp${i}Item`] as number;
    if (!classe || !item) continue;
    const letra = classe.charAt(0) || ' ';
    const numero = parseInt(classe.slice(1), 10) || 0;
    mps.push({
      classeLetra: letra,
      classeNumero: numero,
      itemCodigo: item,
      peso: parsePesoMpCobol(String(r[`mp${i}Peso`])),
    });
  }
  return mps.length ? mps : null;
}

/** Parseia bloco PROC-OP-TAB (360 bytes) em array de alternativas */
export function parseTabEquipamentos(tabRaw: string) {
  const tab = [];
  for (let i = 0; i < 15; i++) {
    const chunk = tabRaw.slice(i * 24, (i + 1) * 24);
    const equipamentoGrupo = parseInt(chunk.slice(0, 2).replace(/\s/g, ''), 10) || 0;
    const equipamentoCodigo = parseInt(chunk.slice(2, 6).replace(/\s/g, ''), 10) || 0;
    const ferramentaFabrica = chunk.charAt(6).trim();
    const ferramentaNumero = chunk.slice(7, 22).trim();
    const ferramentaMatricula =
      parseInt(chunk.slice(22, 24).replace(/\s/g, ''), 10) || 0;
    if (
      equipamentoGrupo === 0 &&
      equipamentoCodigo === 0 &&
      !ferramentaNumero
    ) {
      continue;
    }
    tab.push({
      equipamentoGrupo,
      equipamentoCodigo,
      ferramentaFabrica: ferramentaFabrica ? sanitizarTexto(ferramentaFabrica) : null,
      ferramentaNumero: ferramentaNumero ? sanitizarTexto(ferramentaNumero) : null,
      ferramentaMatricula: ferramentaMatricula || null,
    });
  }
  return tab.length ? tab : null;
}

/**
 * Converte campo numérico COBOL DISPLAY (dígitos crus) em string decimal.
 *
 * - casasDecimais: quantidade de casas do "V" implícito (PIC 9(06)V99 → 2)
 * - sinal embutido (PIC S9...): o último byte carrega o sinal. No Micro Focus ASCII,
 *   negativo = 0x70..0x79 ('p'..'y' ⇒ dígitos 0..9). Também aceita a convenção
 *   EBCDIC ('{','A'..'I' positivos; '}','J'..'R' negativos).
 *
 * Retorna null para vazio, zero ou conteúdo não numérico (lixo de registro).
 *   decimalCobol('0000020040p', 2) → '-2004.00'
 *   decimalCobol('00150', 2)       → '1.50'
 */
export function decimalCobol(raw: unknown, casasDecimais: number): string | null {
  let texto = String(raw ?? '').replace(/\s/g, '');
  if (!texto) return null;

  let negativo = false;
  const ultimo = texto.charCodeAt(texto.length - 1);
  let digitoFinal: number | null = null;
  if (ultimo >= 0x70 && ultimo <= 0x79) {
    negativo = true;
    digitoFinal = ultimo - 0x70;
  } else if (texto.endsWith('}')) {
    negativo = true;
    digitoFinal = 0;
  } else if (texto.endsWith('{')) {
    digitoFinal = 0;
  } else if (/[J-R]$/.test(texto)) {
    negativo = true;
    digitoFinal = ultimo - 'J'.charCodeAt(0) + 1;
  } else if (/[A-I]$/.test(texto)) {
    digitoFinal = ultimo - 'A'.charCodeAt(0) + 1;
  }
  if (digitoFinal !== null) texto = texto.slice(0, -1) + String(digitoFinal);

  if (!/^\d+$/.test(texto) || /^0+$/.test(texto)) return null;

  const padded = texto.padStart(casasDecimais + 1, '0');
  const inteiro = casasDecimais ? padded.slice(0, -casasDecimais) : padded;
  const decimal = casasDecimais ? padded.slice(-casasDecimais) : '';
  const valor = `${BigInt(inteiro).toString()}${decimal ? '.' + decimal : ''}`;
  return negativo ? `-${valor}` : valor;
}

/** Como decimalCobol, para campos inteiros (sem casas): devolve number ou null. */
export function inteiroCobol(raw: unknown): number | null {
  const v = decimalCobol(raw, 0);
  return v === null ? null : parseInt(v, 10);
}

/** MP-PECA OCCURS 20 × (grupo 9(03), classif 9(02), item 9(05)) do PCPA22I. */
export function extrairPecasMp(raw: unknown) {
  const texto = String(raw ?? '');
  const pecas: { grupo: number; classificacao: number; item: number }[] = [];
  for (let i = 0; i + 10 <= texto.length; i += 10) {
    const bloco = texto.slice(i, i + 10);
    if (!/^\d{10}$/.test(bloco)) continue;
    const grupo = parseInt(bloco.slice(0, 3), 10);
    const classificacao = parseInt(bloco.slice(3, 5), 10);
    const item = parseInt(bloco.slice(5, 10), 10);
    if (!grupo && !item) continue;
    pecas.push({ grupo, classificacao, item });
  }
  return pecas.length ? pecas : null;
}

/** MP-FORNECEDOR OCCURS 5 × MP-CODFOR 9(05) do PCPA22I. */
export function extrairFornecedoresMp(raw: unknown): number[] {
  const texto = String(raw ?? '');
  const codigos: number[] = [];
  for (let i = 0; i + 5 <= texto.length; i += 5) {
    const n = parseInt(texto.slice(i, i + 5), 10);
    if (n) codigos.push(n);
  }
  return codigos;
}
