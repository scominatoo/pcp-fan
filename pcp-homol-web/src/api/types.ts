export type PaginatedMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type PaginatedResponse<T> = {
  data: T[];
  meta: PaginatedMeta;
};

export type Produto = {
  id: number;
  codigo: string;
  grupoCodigo: number;
  classificacaoCodigo: number;
  itemCodigo: number;
  descricao: string;
  unidade: string | null;
  desenhoSparta: string | null;
  desenhoCliente: string | null;
  planejamento: string | null;
  grupoDescricao: string | null;
  classificacaoDescricao: string | null;

  // Decimais chegam como string
  precoCusto: string | null;
  precoVenda: string | null;
  quantidadeEstoque: string | null;
  estoqueMin: string | null;
  estoqueMax: string | null;
  estoqueProcesso: string | null;
  valorEstoque: string | null;
  peso: string | null;
  pesoBruto: string | null;
  percentualIpi: string | null;
  codigoFiscal: string | null;
  codigoTributario: string | null;
  classifAbc: string | null;
  classifAbc2: string | null;
  /** Datas ISO (yyyy-mm-dd) */
  dataUltimaEntrada: string | null;
  dataUltimaSaida: string | null;
  dataUltimoPreco: string | null;
  qtdeEmbalagemInterna: number | null;
  embalagem: number | null;
  descarga: string | null;
  almoxarifado: string | null;
  delivery: string | null;
  usingLegado: string | null;
  equipamento: string | null;
  ferramenta: string | null;
};

export type ProdutoGrupo = {
  id: number;
  codigo: number;
  descricao: string;
};

export type ProdutoClassificacao = {
  id: number;
  codigo: number;
  descricao: string;
};

export type MateriaPrima = {
  id: number;
  codigo: string;
  classeLetra: string;
  classeNumero: number;
  itemCodigo: number;
  descricao: string;
  unidade: string | null;
  qualidade: string | null;
  dureza: string | null;

  // Dimensões e tolerâncias (decimais chegam como string)
  espessura: string | null;
  espessuraTolMais: string | null;
  espessuraTolMenos: string | null;
  largura: string | null;
  larguraTolMais: string | null;
  larguraTolMenos: string | null;
  comprimento: number | null;
  comprimentoTolMax: string | null;
  comprimentoTolMin: string | null;

  // Rolo
  qtdeRolos: number | null;
  pesoBruto: string | null;
  roloDiametroExterno: string | null;
  roloDiametroInterno: string | null;
  roloPeso: string | null;

  // Estoque
  quantidade: string | null;
  estoqueMin: string | null;
  estoqueMax: string | null;
  previsao: number | null;
  dataUltimaEntrada: string | null;
  dataUltimaSaida: string | null;

  // Compras / fiscal
  precoCompra: string | null;
  ipi: string | null;
  classeFiscal: string | null;
  fornecedoresCodigos: number[];

  // Textos complementares
  descricaoCompl1: string | null;
  descricaoCompl2: string | null;
  desenhoCliente: string | null;
  descricoesExtras: string[];
  embalagens: string[];
  pecasLegado: { grupo: number; classificacao: number; item: number }[];
};
