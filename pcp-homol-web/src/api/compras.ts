import { apiFetch } from './http';
import type { PaginatedResponse } from './types';

type ListaParams = { page?: number; limit?: number; search?: string };

function qs(params: ListaParams) {
  const q = new URLSearchParams();
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  if (params.search) q.set('search', params.search);
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Pedido de compra de MP (PCPA41I) na listagem. */
export type PedidoCompraResumo = {
  id: number;
  codigo: number;
  dataPedido: string | null;
  dataEntrega: string | null;
  codFornecedor: number | null;
  nomeFornecedor: string | null;
  ordemProducaoCodigo: number | null;
  cancela: string | null;
  liberacao: string | null;
  qtdeItens: number;
};

/** Item do pedido (PD-TAB-COMPLEMETAR × 8). Decimais como string. */
export type PedidoCompraItem = {
  status: string | null;
  classeLetra: string;
  classeNumero: number;
  itemCodigo: number;
  quantidade: string | null;
  preco: string | null;
  descricao: string | null;
  espessura: string | null;
  largura: string | null;
  comprimento: number | null;
  qualidade: string | null;
  dureza: string | null;
  condEntrega: string | null;
};

export type PedidoCompraNotaFiscal = {
  ocorrencia: number;
  pdNfFornecedor?: string;
  pdNfPesoLiq?: string;
  pdNfPesoBruto?: string;
};

export type Fornecedor = {
  id: number;
  codigo: number | null;
  empresa: string | null;
  sufixo: string | null;
  endereco: string | null;
  cobrcf: string | null;
  cidade: string | null;
  estado: string | null;
  cep1: number | null;
  cep2: number | null;
  fone1: string | null;
  fone2: string | null;
  fone3: string | null;
  fone4: string | null;
  fone5: string | null;
  ddd: number | null;
  ddi: number | null;
  inscr: string | null;
  cgc: string | null;
  contato1: string | null;
  contato2: string | null;
  contato3: string | null;
  fax: string | null;
  telex: string | null;
  bairro: string | null;
};

export type Transportadora = {
  id: number;
  codigo: number | null;
  empresa: string | null;
  endereco: string | null;
  cidade: string | null;
  estado: string | null;
  cep: number | null;
  cep2: number | null;
  fone1: string | null;
  fone2: string | null;
  ddd: number | null;
  cgc: string | null;
  inscricao: string | null;
  bairro: string | null;
  tipo: string | null;
  sufixo: string | null;
};

/** Versão antiga do pedido (número reaproveitado no legado), vinda do histórico. */
export type PedidoCompraVersao = {
  id: number;
  dataPedido: string | null;
  codFornecedor: number | null;
  nomeFornecedor: string | null;
  ordemProducaoCodigo: number | null;
  itens: { materiaPrima: string; descricao: string | null; quantidade: string | null; preco: string | null }[];
};

export type PedidoCompra = Omit<PedidoCompraResumo, 'qtdeItens'> & {
  pedidoFornecedor: number | null;
  flag: string | null;
  localEntrega: string | null;
  dataLiberacao: string | null;
  dataRequisicao: string | null;
  clienteCodigo: number | null;
  depto: string | null;
  setor: string | null;
  condEntrega: string | null;
  itens: PedidoCompraItem[] | null;
  ipi: string | null;
  despesasFinanceiras: string | null;
  frete: string | null;
  desconto: string | null;
  transportadoraCodigo: number | null;
  condicoes1: number | null;
  condicoes2: number | null;
  condicoes3: number | null;
  mensagemFlag: string | null;
  mensagens: string[];
  notasFiscais: PedidoCompraNotaFiscal[] | null;
  fornecedor: Fornecedor | null;
  transportadora: Transportadora | null;
  versoesAnteriores: PedidoCompraVersao[];
};

export const listarPedidosCompra = (p: ListaParams) =>
  apiFetch<PaginatedResponse<PedidoCompraResumo>>(`/api/compras/pedidos${qs(p)}`);
export const obterPedidoCompra = (id: number) => apiFetch<PedidoCompra>(`/api/compras/pedidos/${id}`);
export const listarFornecedores = (p: ListaParams) =>
  apiFetch<PaginatedResponse<Fornecedor>>(`/api/compras/fornecedores${qs(p)}`);
export const obterFornecedor = (id: number) => apiFetch<Fornecedor>(`/api/compras/fornecedores/${id}`);
export const listarTransportadoras = (p: ListaParams) =>
  apiFetch<PaginatedResponse<Transportadora>>(`/api/compras/transportadoras${qs(p)}`);

/** Item de requisição/entrada de MP (tabela OCCURS do legado). */
export type ItemMpLegado = {
  materiaPrima: string;
  descricao: string | null;
  quantidade: string | null;
  preco: string | null;
};

/** Requisição de compra (PCPA34I/34M, PC1034). */
export type RequisicaoCompra = {
  id: number;
  codigo: number;
  dataPedido: string | null;
  dataEntrega: string | null;
  requisitante: string | null;
  codFornecedor: number | null;
  localEntrega: string | null;
  depto: string | null;
  setor: string | null;
  mensagens: string[];
  itens: ItemMpLegado[];
};

/** Entrada de MP por pedido (PCPA53I, PC1038). */
export type EntradaMp = {
  id: number;
  codigo: number | null;
  dataPedido: string | null;
  requisitante: string | null;
  codFornecedor: number | null;
  fornecedor: string | null;
  pedidoFornecedor: number | null;
  ipi: string | null;
  frete: string | null;
  mensagens: string[];
  itens: ItemMpLegado[];
};

export const listarRequisicoesCompra = () => apiFetch<RequisicaoCompra[]>('/api/compras/requisicoes');
export const listarEntradasMp = (p: ListaParams) =>
  apiFetch<PaginatedResponse<EntradaMp>>(`/api/compras/entradas-mp${qs(p)}`);
