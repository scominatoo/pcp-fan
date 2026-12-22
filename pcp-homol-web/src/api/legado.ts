import { apiFetch } from './http';
import type { PaginatedResponse } from './types';

export type ArquivoLegado = {
  arquivo: string;
  descricao: string;
  /** Tabela tipada no sistema novo (sem ela, o dado está só no histórico) */
  tabela?: string;
  ativos: number;
  sobrescritos: number;
  orfaos: number;
};

export type SituacaoLegado = 'ATIVO' | 'SOBRESCRITO' | 'ORFAO';

export type RegistroLegado = {
  id: number;
  chave: string;
  situacao: SituacaoLegado;
  posicao: number;
  dados: Record<string, unknown>;
};

export const listarArquivosLegado = () => apiFetch<ArquivoLegado[]>('/api/legado/arquivos');

export function listarRegistrosLegado(p: {
  arquivo: string;
  situacao?: SituacaoLegado;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const q = new URLSearchParams({ arquivo: p.arquivo });
  if (p.situacao) q.set('situacao', p.situacao);
  if (p.search) q.set('search', p.search);
  if (p.page) q.set('page', String(p.page));
  if (p.limit) q.set('limit', String(p.limit));
  return apiFetch<PaginatedResponse<RegistroLegado> & { arquivo: Omit<ArquivoLegado, 'ativos' | 'sobrescritos' | 'orfaos'> }>(
    `/api/legado/registros?${q}`,
  );
}
