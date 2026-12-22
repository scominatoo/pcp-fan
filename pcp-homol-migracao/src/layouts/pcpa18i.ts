/**
 * Layout do arquivo PCPA18I.DAT — cadastro de produtos (PC1018.COB)
 * Tamanho do registro lógico: 287 bytes (FD REG-PRODUTOS)
 * Passo físico no arquivo indexado: 292 bytes (ver ler-indexed-dat.ts)
 */

import type { LayoutRegistro } from '../parse-dat';

export const LAYOUT_PCPA18I: LayoutRegistro = {
  nomeArquivo: 'PCPA18I.DAT',
  tamanhoRegistro: 287,
  campos: [
    { nome: 'grupo', tipo: 'numerico', tamanho: 3 },
    { nome: 'classificacao', tipo: 'numerico', tamanho: 2 },
    { nome: 'item', tipo: 'numerico', tamanho: 5 },
    { nome: 'descricao', tipo: 'texto', tamanho: 40 },
    { nome: 'unidade', tipo: 'texto', tamanho: 3 },
    { nome: 'precoCusto', tipo: 'texto', tamanho: 10 }, // PIC 9(08)V99
    { nome: 'estoqueProcesso', tipo: 'texto', tamanho: 8 }, // PIC S9(06)V99
    { nome: 'precoVenda', tipo: 'texto', tamanho: 10 }, // PIC 9(08)V99
    { nome: 'codigoFiscal', tipo: 'texto', tamanho: 1 },
    { nome: 'codigoTribut', tipo: 'texto', tamanho: 1 },
    { nome: 'classifAbc', tipo: 'texto', tamanho: 1 },
    { nome: 'percentIpi', tipo: 'texto', tamanho: 3 }, // PIC 9(02)V9
    { nome: 'peso', tipo: 'texto', tamanho: 7 }, // PIC 9(04)V999
    { nome: 'dataUltEnt', tipo: 'numerico', tamanho: 8 },
    { nome: 'dataUltSai', tipo: 'numerico', tamanho: 8 },
    { nome: 'estoqueMin', tipo: 'texto', tamanho: 9 }, // PIC 9(06)V999
    { nome: 'estoqueMax', tipo: 'texto', tamanho: 9 }, // PIC 9(06)V999
    { nome: 'quantidade', tipo: 'texto', tamanho: 12 }, // PIC S9(09)V999
    { nome: 'valor', tipo: 'texto', tamanho: 14 }, // PIC S9(12)V99
    { nome: 'desenhoSparta', tipo: 'texto', tamanho: 15 },
    { nome: 'desenhoCliente', tipo: 'texto', tamanho: 15 },
    { nome: 'planejamento', tipo: 'texto', tamanho: 1 },
    { nome: 'pesoBruto', tipo: 'texto', tamanho: 6 }, // PIC 9(03)V999
    { nome: 'qtdeEmbInt', tipo: 'numerico', tamanho: 8 },
    { nome: 'descarga', tipo: 'texto', tamanho: 15 },
    { nome: 'dtUltPreco', tipo: 'numerico', tamanho: 8 },
    { nome: 'classifAbc2', tipo: 'texto', tamanho: 1 },
    { nome: 'almox', tipo: 'texto', tamanho: 4 },
    { nome: 'delivery', tipo: 'texto', tamanho: 6 },
    { nome: 'using', tipo: 'texto', tamanho: 6 },
    { nome: 'embalagem', tipo: 'numerico', tamanho: 6 },
    { nome: 'eqpto', tipo: 'texto', tamanho: 6 },
    { nome: 'ferramenta', tipo: 'texto', tamanho: 10 },
    { nome: 'filler', tipo: 'texto', tamanho: 26 },
  ],
};