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
  /** PC1102 — peças (desenhos) que usam a ferramenta. */
  pecas: Array<{ desenho: string; descricao: string | null; processoId: number | null; operacoes: number[]; noCadastroAntigo: boolean }>;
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

/** PC1131 — status de ferramentas (PM, PP, M ou vazio). */
export const STATUS_FERRAMENTA: Record<string, string> = { PM: 'Pronto montado', PP: 'Pronto prateleira', M: 'Manutenção' };
export type LancamentoStatus = {
  id: number;
  ordem: number;
  status: string;
  statusRotulo: string | null;
  data: string | null;
  hora: string | null;
  observacao: string | null;
  op: number | null;
  opId: number | null;
  desenho: string | null;
  pecas: number | null;
};
export type StatusDaFerramenta = {
  atual: { status: string; statusRotulo: string | null } | null;
  lancamentos: LancamentoStatus[];
};
export type StatusInput = {
  status: string;
  data: string;
  hora: string;
  observacao?: string | null;
  op?: number | null;
  pecas?: number | null;
};
export type LinhaRelatorioStatus = LancamentoStatus & {
  ferramenta: { fabrica: string; numero: string; matricula: number; id: number | null; descricao: string | null };
};

const qsPeriodo = (p: { inicio?: string; fim?: string; fabrica?: string }) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : '';
};
export const listarStatusFerramenta = (id: number, p: { inicio?: string; fim?: string } = {}) =>
  apiFetch<StatusDaFerramenta>(`/api/ferramentas/${id}/status${qsPeriodo(p)}`);
export const incluirStatusFerramenta = (id: number, data: StatusInput) =>
  apiFetch<StatusDaFerramenta>(`/api/ferramentas/${id}/status`, { method: 'POST', body: JSON.stringify(data) });
export const alterarStatusFerramenta = (id: number, statusId: number, data: StatusInput) =>
  apiFetch<StatusDaFerramenta>(`/api/ferramentas/${id}/status/${statusId}`, { method: 'PATCH', body: JSON.stringify(data) });
export const relatorioStatusFerramentas = (p: { inicio?: string; fim?: string; fabrica?: string }) =>
  apiFetch<LinhaRelatorioStatus[]>(`/api/ferramentas/status${qsPeriodo(p)}`);
