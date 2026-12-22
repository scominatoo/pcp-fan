/**
 * Layout PCPA22I.DAT — matéria-prima (POWPRIMA.COB / PC1022.COB)
 * Tamanho do registro lógico: 391 bytes (FD REG-PRIMA)
 * Passo físico no arquivo indexado: 396 bytes (ver ler-indexed-dat.ts)
 *
 * Campos decimais/assinados vêm como 'texto' (dígitos crus) e são convertidos com
 * decimalCobol() — lerNumerico() perderia as casas implícitas e o sinal.
 */

import type { LayoutRegistro } from '../parse-dat';

export const LAYOUT_PCPA22I: LayoutRegistro = {
  nomeArquivo: 'PCPA22I.DAT',
  tamanhoRegistro: 391,
  campos: [
    { nome: 'classeLetra', tipo: 'texto', tamanho: 1 },
    { nome: 'classeNumero', tipo: 'numerico', tamanho: 2 },
    { nome: 'item', tipo: 'numerico', tamanho: 5 },
    { nome: 'descricao', tipo: 'texto', tamanho: 40 },
    { nome: 'unidade', tipo: 'texto', tamanho: 3 },
    { nome: 'espessura', tipo: 'texto', tamanho: 5 }, // PIC 9(03)V99
    { nome: 'previsao', tipo: 'numerico', tamanho: 5 },
    { nome: 'comprimento', tipo: 'numerico', tamanho: 5 },
    { nome: 'qualidade', tipo: 'texto', tamanho: 10 },
    { nome: 'dureza', tipo: 'texto', tamanho: 10 },
    { nome: 'quantidade', tipo: 'texto', tamanho: 11 }, // PIC S9(09)V99 — sinal embutido no último dígito
    { nome: 'estoqueMin', tipo: 'texto', tamanho: 8 }, // PIC 9(06)V99
    { nome: 'estoqueMax', tipo: 'texto', tamanho: 8 }, // PIC 9(06)V99
    { nome: 'anoEnt', tipo: 'numerico', tamanho: 4 },
    { nome: 'mesEnt', tipo: 'numerico', tamanho: 2 },
    { nome: 'diaEnt', tipo: 'numerico', tamanho: 2 },
    { nome: 'anoSai', tipo: 'numerico', tamanho: 4 },
    { nome: 'mesSai', tipo: 'numerico', tamanho: 2 },
    { nome: 'diaSai', tipo: 'numerico', tamanho: 2 },
    // MP-PECA OCCURS 20 × (grupo 9(03), classif 9(02), item 9(05)) — ver extrairPecasMp()
    { nome: 'pecasOcorrencias', tipo: 'texto', tamanho: 200 },
    // MP-FORNECEDOR OCCURS 5 × MP-CODFOR 9(05)
    { nome: 'fornecedores', tipo: 'texto', tamanho: 25 },
    { nome: 'qtdeRolos', tipo: 'texto', tamanho: 2 }, // PIC S9(02) — sinal embutido
    { nome: 'pesoBruto', tipo: 'texto', tamanho: 7 }, // PIC 9(04)V999
    { nome: 'largura', tipo: 'texto', tamanho: 8 }, // PIC 9(05)V999
    { nome: 'espesMa', tipo: 'texto', tamanho: 3 }, // PIC 9(01)V99
    { nome: 'espesMe', tipo: 'texto', tamanho: 3 }, // PIC 9(01)V99
    { nome: 'largMa', tipo: 'texto', tamanho: 3 }, // PIC 9(01)V99
    { nome: 'largMe', tipo: 'texto', tamanho: 3 }, // PIC 9(01)V99
    { nome: 'ipi', tipo: 'texto', tamanho: 4 }, // PIC 9(02)V99
    { nome: 'classeFiscal', tipo: 'texto', tamanho: 2 },
    { nome: 'filler', tipo: 'texto', tamanho: 2 },
  ],
};
