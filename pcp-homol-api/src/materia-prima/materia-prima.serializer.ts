import { MateriaPrima } from '@prisma/client';
import { decimalToString } from '../common/serialize-decimal';

/** Código legado: I0100001 */
export function formatarCodigoMateriaPrima(mp: MateriaPrima): string {
  return (
    mp.classeLetra +
    String(mp.classeNumero).padStart(2, '0') +
    String(mp.itemCodigo).padStart(5, '0')
  );
}

const dataIso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

type ComplementoExtra = Partial<
  Record<
    | 'descricao3'
    | 'descricao4'
    | 'descricao5'
    | 'descricao6'
    | 'embalagem1'
    | 'embalagem2'
    | 'embalagem3'
    | 'embalagem4'
    | 'embalagem5'
    | 'embalagem6',
    string | null
  >
>;

/**
 * PCPA22B guarda descrições 3–6 e embalagens 1–6 em JSON.
 * Devolvemos como listas sem vazios para a tela mostrar na ordem do legado.
 */
function complementos(json: unknown) {
  const c = (json ?? {}) as ComplementoExtra;
  const lista = (prefixo: 'descricao' | 'embalagem', de: number, ate: number) => {
    const out: string[] = [];
    for (let i = de; i <= ate; i++) {
      const v = c[`${prefixo}${i}` as keyof ComplementoExtra];
      if (v) out.push(v);
    }
    return out;
  };
  return {
    descricoesExtras: lista('descricao', 3, 6),
    embalagens: lista('embalagem', 1, 6),
  };
}

export function serializeMateriaPrima(mp: MateriaPrima) {
  return {
    id: mp.id,
    codigo: formatarCodigoMateriaPrima(mp),
    classeLetra: mp.classeLetra,
    classeNumero: mp.classeNumero,
    itemCodigo: mp.itemCodigo,
    descricao: mp.descricao,
    unidade: mp.unidade,
    qualidade: mp.qualidade,
    dureza: mp.dureza,

    // Dimensões e tolerâncias
    espessura: decimalToString(mp.espessura),
    espessuraTolMais: decimalToString(mp.espessuraTolMais),
    espessuraTolMenos: decimalToString(mp.espessuraTolMenos),
    largura: decimalToString(mp.largura),
    larguraTolMais: decimalToString(mp.larguraTolMais),
    larguraTolMenos: decimalToString(mp.larguraTolMenos),
    comprimento: mp.comprimento,
    comprimentoTolMax: decimalToString(mp.comprimentoTolMax),
    comprimentoTolMin: decimalToString(mp.comprimentoTolMin),

    // Rolo
    qtdeRolos: mp.qtdeRolos,
    pesoBruto: decimalToString(mp.pesoBruto),
    roloDiametroExterno: decimalToString(mp.roloDiametroExterno),
    roloDiametroInterno: decimalToString(mp.roloDiametroInterno),
    roloPeso: decimalToString(mp.roloPeso),

    // Estoque
    quantidade: decimalToString(mp.quantidade),
    estoqueMin: decimalToString(mp.estoqueMin),
    estoqueMax: decimalToString(mp.estoqueMax),
    previsao: mp.previsao,
    dataUltimaEntrada: dataIso(mp.dataUltimaEntrada),
    dataUltimaSaida: dataIso(mp.dataUltimaSaida),

    // Compras / fiscal
    precoCompra: decimalToString(mp.precoCompra),
    ipi: decimalToString(mp.ipi),
    classeFiscal: mp.classeFiscal,
    fornecedoresCodigos: mp.fornecedoresCodigos,

    // Textos complementares (PCPA22II / PCPA22B)
    descricaoCompl1: mp.descricaoCompl1,
    descricaoCompl2: mp.descricaoCompl2,
    desenhoCliente: mp.desenhoCliente,
    ...complementos(mp.complementoExtra),

    /** MP-PECA (PCPA22I): produtos vinculados no cadastro da MP */
    pecasLegado: (mp.pecasLegado ?? []) as {
      grupo: number;
      classificacao: number;
      item: number;
    }[],

    createdAt: mp.createdAt,
    updatedAt: mp.updatedAt,
  };
}
