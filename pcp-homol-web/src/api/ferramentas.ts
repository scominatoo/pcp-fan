import { apiFetch } from './http';
import type { PaginatedResponse } from './types';

export type FerramentaResumo = {
  id: number;
  fabrica: string;
  numero: string;
  matricula: number;
  cavidade: number | null;
  sufixo: string | null;
  descricao: string | null;
  checkList: string | null;
  limiteAfiacao: number | null;
  plContNr: number | null;
  gruposEquipamento: number[];
};

export type FerramentaDetalhe = FerramentaResumo & {
  acumGolpes: number | null;
  dataInicio: string | null;
  dataFim: string | null;
  materiasPrimas: Array<{
    classeLetra: string;
    classeNumero: number;
    itemCodigo: number;
    codigo: string;
    materiaPrimaId: number | null;
    descricao: string | null;
  }>;
  equipamentos: Array<{ codigo: number; descricao: string | null }>;
  /** Operações de processo que usam a ferramenta (até 200). */
  processos: Array<{ id: number; produtoCodigo: string; numeroOperacao: number }>;
};

export type FerramentaInput = {
  fabrica?: string;
  numero?: string;
  matricula?: number;
  cavidade?: number | null;
  sufixo?: string | null;
  descricao?: string | null;
  checkList?: string | null;
  limiteAfiacao?: number | null;
  plContNr?: number | null;
  materiasPrimas?: Array<{ classeLetra: string; classeNumero: number; itemCodigo: number }>;
  equipamentos?: number[];
};

export function listarFerramentas(p: { page?: number; limit?: number; search?: string; fabrica?: string }) {
  const q = new URLSearchParams();
  if (p.page) q.set('page', String(p.page));
  if (p.limit) q.set('limit', String(p.limit));
  if (p.search) q.set('search', p.search);
  if (p.fabrica) q.set('fabrica', p.fabrica);
  const s = q.toString();
  return apiFetch<PaginatedResponse<FerramentaResumo> & { fabricas: Array<{ fabrica: string; total: number }> }>(
    `/api/ferramentas${s ? `?${s}` : ''}`,
  );
}

export const opcoesFerramenta = () =>
  apiFetch<{ gruposEquipamento: Array<{ codigo: number; descricao: string | null }> }>('/api/ferramentas/opcoes');
export const obterFerramenta = (id: number) => apiFetch<FerramentaDetalhe>(`/api/ferramentas/${id}`);
export const criarFerramenta = (data: FerramentaInput) =>
  apiFetch<FerramentaDetalhe>('/api/ferramentas', { method: 'POST', body: JSON.stringify(data) });
export const atualizarFerramenta = (id: number, data: FerramentaInput) =>
  apiFetch<FerramentaDetalhe>(`/api/ferramentas/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const excluirFerramenta = (id: number) =>
  apiFetch<{ ok: true }>(`/api/ferramentas/${id}`, { method: 'DELETE' });
