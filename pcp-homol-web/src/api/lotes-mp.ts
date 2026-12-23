import { apiFetch } from './http';
import type { PaginatedResponse } from './types';

/** Lote de MP/componente — NRMP (PC1073). */
export type LoteMp = {
  id: number;
  codigo: string;
  letra: string;
  numero: number;
  letra2: string;
  dataEntrada: string | null;
  fornecedorCodigo: number | null;
  fornecedorId: number | null;
  fornecedorNome: string | null;
  nota: number | null;
  serie: string | null;
  corrida: string | null;
  materiaPrimaCodigo: string | null;
  materiaPrimaId: number | null;
  materiaPrimaDescricao: string | null;
  unidade: string | null;
  quantidade: number | null;
  ofCodigo: string | null;
  baixado: number;
  retornado: number;
  saldo: number | null;
};
export type MovimentoLote = {
  id: number;
  indice: number;
  tipo: 'B' | 'R';
  data: string | null;
  quantidade: number;
  documento: number | null;
  origem: string;
};
export type LoteMpDetalhe = LoteMp & { movimentos: MovimentoLote[]; movimentosDeOutroLote: number };

export type LoteMpInput = {
  letra?: string;
  numero?: number;
  letra2?: string;
  fornecedorCodigo?: number;
  nota?: number;
  serie?: string | null;
  dataEntrada?: string;
  corrida?: string | null;
  classeLetra?: string;
  classeNumero?: number;
  itemCodigo?: number;
  quantidade?: number;
  ofCodigo?: string | null;
};
export type MovimentoInput = { tipo: 'B' | 'R'; data: string; quantidade: number; documento?: number | null };
export type LinhaRelatorioMovimento = {
  id: number;
  lote: string;
  loteId: number | null;
  indice: number;
  tipo: 'B' | 'R';
  data: string | null;
  documento: number | null;
  corrida?: string | null;
  materiaPrimaCodigo: string | null;
  materiaPrimaId: number | null;
  materiaPrimaDescricao: string | null;
  unidade: string | null;
  quantidade: number;
};

type ListaParams = { page?: number; limit?: number; search?: string; mp?: string; comSaldo?: string };
const qs = (p: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== '') q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : '';
};

export const listarLotesMp = (p: ListaParams) => apiFetch<PaginatedResponse<LoteMp> & { saldoTotal?: number }>(`/api/lotes-mp${qs(p)}`);
/** PC1077 — fichas NRMP de uma faixa de lotes da mesma letra (ex.: S-120 a S-130). */
export const emissaoLotesMp = (de: string, ate: string) => apiFetch<LoteMp[]>(`/api/lotes-mp/emissao${qs({ de, ate })}`);
export const obterLoteMp = (id: number) => apiFetch<LoteMpDetalhe>(`/api/lotes-mp/${id}`);
export const proximoNumeroLote = (letra: string) =>
  apiFetch<{ letra: string; numero: number }>(`/api/lotes-mp/proximo-numero${qs({ letra })}`);
export const criarLoteMp = (data: LoteMpInput) =>
  apiFetch<LoteMpDetalhe>('/api/lotes-mp', { method: 'POST', body: JSON.stringify(data) });
export const atualizarLoteMp = (id: number, data: LoteMpInput) =>
  apiFetch<LoteMpDetalhe>(`/api/lotes-mp/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const excluirLoteMp = (id: number) => apiFetch<{ ok: true }>(`/api/lotes-mp/${id}`, { method: 'DELETE' });
export const movimentarLoteMp = (id: number, data: MovimentoInput) =>
  apiFetch<LoteMpDetalhe>(`/api/lotes-mp/${id}/movimentos`, { method: 'POST', body: JSON.stringify(data) });
export const relatorioMovimentosLote = (p: { tipo?: string; inicio?: string; fim?: string; mp?: string; limit?: number }) =>
  apiFetch<{ total: number; quantidadeTotal: number; itens: LinhaRelatorioMovimento[] }>(`/api/lotes-mp/movimentos${qs(p)}`);
