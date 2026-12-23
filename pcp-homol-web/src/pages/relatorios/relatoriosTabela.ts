/** Filtro de um relatório em tabela. `obrigatorio` = só gera depois de preenchido. */
export type FiltroRelatorio = {
  nome: string;
  rotulo: string;
  tipo: 'data' | 'texto' | 'numero' | 'select' | 'checkbox';
  opcoes?: Array<{ valor: string; rotulo: string }>;
  padrao?: string;
  obrigatorio?: boolean;
  maxLength?: number;
};

export type DefinicaoRelatorioTabela = {
  slug: string;
  titulo: string;
  referencia: string;
  descricao: string;
  filtros: FiltroRelatorio[];
  /** Nome dos totais do backend → rótulo exibido. */
  totais?: Record<string, string>;
};

/** Relatórios do legado aprovados na Etapa 0 (doc 24, item 3.1), todos em formato tabela. */
export const RELATORIOS_TABELA: DefinicaoRelatorioTabela[] = [
  {
    slug: 'compras-mp-programacao',
    titulo: 'Compras de MP pela programação',
    referencia: 'PC1105',
    descricao: 'MP a comprar para a programação do período: peso bruto × a produzir, menos o estoque da MP.',
    filtros: [
      { nome: 'dataInicio', rotulo: 'De', tipo: 'data', obrigatorio: true },
      { nome: 'dataFim', rotulo: 'Até', tipo: 'data', obrigatorio: true },
      { nome: 'incluirAtrasos', rotulo: 'Incluir atrasos (programação anterior ainda com saldo)', tipo: 'checkbox' },
    ],
    totais: { produtos: 'Produtos', aProduzir: 'A produzir', comprar: 'Comprar' },
  },
  {
    slug: 'op-necessidade-mp',
    titulo: 'Relatório da posição da OP',
    referencia: 'PC1171',
    descricao: 'OPs de uma faixa com desenho, baixa e a MP necessária (quantidade × peso bruto do processo).',
    filtros: [
      { nome: 'opInicio', rotulo: 'OP de', tipo: 'numero', obrigatorio: true },
      { nome: 'opFim', rotulo: 'OP até', tipo: 'numero', obrigatorio: true },
    ],
    totais: { ops: 'OPs', quantidade: 'Peças' },
  },
  {
    slug: 'op-por-desenho',
    titulo: 'Consulta da OP por desenho do cliente',
    referencia: 'PC1146',
    descricao: 'OPs abertas no período, agrupadas por desenho (um desenho ou todos).',
    filtros: [
      { nome: 'dataInicio', rotulo: 'De', tipo: 'data', obrigatorio: true },
      { nome: 'dataFim', rotulo: 'Até', tipo: 'data', obrigatorio: true },
      { nome: 'desenho', rotulo: 'Desenho (opcional)', tipo: 'texto', maxLength: 15 },
    ],
    totais: { quantidade: 'Peças' },
  },
  {
    slug: 'mp-compras',
    titulo: 'Relatório de MP para compras',
    referencia: 'PC1079',
    descricao: 'MPs com estoque abaixo do máximo e a quantidade a comprar (máximo − estoque).',
    filtros: [
      { nome: 'classeLetra', rotulo: 'Classe (letra)', tipo: 'texto', maxLength: 1 },
      { nome: 'classeNumero', rotulo: 'Classe (número)', tipo: 'numero' },
    ],
    totais: { comprar: 'Comprar' },
  },
  {
    slug: 'desenhos-min-max',
    titulo: 'Posição do estoque mín./máx.',
    referencia: 'PC1056',
    descricao: 'Desenhos do cliente com estoque até o mínimo (ou até o máximo) e quanto falta.',
    filtros: [
      {
        nome: 'tipo',
        rotulo: 'Tipo',
        tipo: 'select',
        padrao: 'MN',
        opcoes: [
          { valor: 'MN', rotulo: 'Estoque mínimo' },
          { valor: 'MX', rotulo: 'Estoque máximo' },
        ],
      },
    ],
    totais: { estoque: 'Estoque', falta: 'Falta' },
  },
  {
    slug: 'desenhos-estoque',
    titulo: 'Posição do estoque',
    referencia: 'PC1081',
    descricao: 'Estoque de cada desenho do cliente, com as datas de última entrada e saída.',
    filtros: [{ nome: 'somenteComEstoque', rotulo: 'Só desenhos com estoque', tipo: 'checkbox', padrao: 'true' }],
    totais: { estoque: 'Estoque total' },
  },
  // --- Histórico: leem arquivos do sistema antigo que ninguém grava mais (decisão do cliente, 23/12/2026)
  {
    slug: 'posicao-compras',
    titulo: 'Posição de compras',
    referencia: 'PC1123',
    descricao: 'Histórico: itens das requisições de compra de MP (até 2010) e a situação de cada um.',
    filtros: [
      { nome: 'dataInicio', rotulo: 'De (opcional)', tipo: 'data' },
      { nome: 'dataFim', rotulo: 'Até (opcional)', tipo: 'data' },
      { nome: 'mp', rotulo: 'MP (opcional, ex.: P4500387)', tipo: 'texto', maxLength: 8 },
    ],
  },
  {
    slug: 'mp-ultima-compra',
    titulo: 'Última compra de MP',
    referencia: 'PC1134',
    descricao: 'Histórico: pedidos de compra da MP (até 2016), o mais recente primeiro, com fornecedor e preço.',
    filtros: [{ nome: 'mp', rotulo: 'MP (ex.: P4500387)', tipo: 'texto', maxLength: 8, obrigatorio: true }],
  },
  {
    slug: 'entradas-mp',
    titulo: 'Relatório de entradas de MP',
    referencia: 'PC1039',
    descricao: 'Histórico: entradas de MP pelos pedidos de entrada (até 2016), com quantidade, preço e valor.',
    filtros: [
      { nome: 'dataInicio', rotulo: 'De (opcional)', tipo: 'data' },
      { nome: 'dataFim', rotulo: 'Até (opcional)', tipo: 'data' },
      { nome: 'mp', rotulo: 'MP (opcional, ex.: P4500387)', tipo: 'texto', maxLength: 8 },
    ],
    totais: { valor: 'Valor total' },
  },
  {
    slug: 'mapa-compras',
    titulo: 'Mapa de compras',
    referencia: 'PC1121',
    descricao: 'Histórico: itens dos pedidos de compra de MP por fornecedor (até 2016), com a entrega.',
    filtros: [
      { nome: 'dataInicio', rotulo: 'De (opcional)', tipo: 'data' },
      { nome: 'dataFim', rotulo: 'Até (opcional)', tipo: 'data' },
      { nome: 'mp', rotulo: 'MP (opcional, ex.: P4500387)', tipo: 'texto', maxLength: 8 },
    ],
  },
  {
    slug: 'cotacao-compra',
    titulo: 'Cotação para compra',
    referencia: 'PC1037',
    descricao: 'Histórico: itens da requisição de compra com as medidas da MP, para cotar com o fornecedor (até 2010).',
    filtros: [{ nome: 'requisicao', rotulo: 'Requisição (em branco = todas)', tipo: 'numero' }],
  },
  {
    slug: 'requisicao-estoque',
    titulo: 'Requisição de estoque de MP',
    referencia: 'PC1088',
    descricao: 'Histórico: requisições de estoque de MP do sistema antigo.',
    filtros: [{ nome: 'requisicao', rotulo: 'Requisição (em branco = todas)', tipo: 'numero' }],
  },
  {
    slug: 'entradas-estoque',
    titulo: 'Relatório de entradas de estoque',
    referencia: 'PC1083',
    descricao: 'Histórico: entradas de estoque de produto (até 1999).',
    filtros: [
      { nome: 'dataInicio', rotulo: 'De (opcional)', tipo: 'data' },
      { nome: 'dataFim', rotulo: 'Até (opcional)', tipo: 'data' },
    ],
    totais: { quantidade: 'Quantidade' },
  },
  {
    slug: 'saidas-estoque',
    titulo: 'Relatório de saídas de estoque',
    referencia: 'PC1084',
    descricao: 'Histórico: saídas de estoque de produto (até 1999).',
    filtros: [
      { nome: 'dataInicio', rotulo: 'De (opcional)', tipo: 'data' },
      { nome: 'dataFim', rotulo: 'Até (opcional)', tipo: 'data' },
    ],
    totais: { quantidade: 'Quantidade' },
  },
];

export const RELATORIO_TABELA_POR_SLUG = new Map(RELATORIOS_TABELA.map((r) => [r.slug, r]));
