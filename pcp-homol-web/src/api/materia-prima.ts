import { apiFetch } from './http';
import type { MateriaPrima, PaginatedResponse } from './types';

export type MateriaPrimaInput = {
  classeLetra: string;
  classeNumero: number;
  itemCodigo: number;
  descricao: string;
  unidade?: string | null;
  qualidade?: string | null;
  dureza?: string | null;
  espessura?: number | null;
  espessuraTolMais?: number | null;
  espessuraTolMenos?: number | null;
  largura?: number | null;
  larguraTolMais?: number | null;
  larguraTolMenos?: number | null;
  comprimento?: number | null;
  comprimentoTolMax?: number | null;
  comprimentoTolMin?: number | null;
  qtdeRolos?: number | null;
  pesoBruto?: number | null;
  roloDiametroExterno?: number | null;
  roloDiametroInterno?: number | null;
  roloPeso?: number | null;
  estoqueMin?: number | null;
  estoqueMax?: number | null;
  previsao?: number | null;
  precoCompra?: number | null;
  ipi?: number | null;
  classeFiscal?: string | null;
  descricaoCompl1?: string | null;
  descricaoCompl2?: string | null;
  desenhoCliente?: string | null;
};

export function listarMateriaPrima(params: {
  page?: number;
  limit?: number;
  search?: string;
}) {
  const q = new URLSearchParams();
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  if (params.search) q.set('search', params.search);
  const qs = q.toString();
  return apiFetch<PaginatedResponse<MateriaPrima>>(
    `/api/materia-prima${qs ? `?${qs}` : ''}`,
  );
}

export function obterMateriaPrima(id: number) {
  return apiFetch<MateriaPrima>(`/api/materia-prima/${id}`);
}

export function criarMateriaPrima(data: MateriaPrimaInput) {
  return apiFetch<MateriaPrima>('/api/materia-prima', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function atualizarMateriaPrima(
  id: number,
  data: Partial<MateriaPrimaInput>,
) {
  return apiFetch<MateriaPrima>(`/api/materia-prima/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function excluirMateriaPrima(id: number) {
  return apiFetch<{ ok: boolean }>(`/api/materia-prima/${id}`, {
    method: 'DELETE',
  });
}

/** Desenhos (peças) que usam a MP — PCPA103I. */
export function listarPecasDaMateriaPrima(id: number) {
  return apiFetch<Array<{ desenho: string; desenhoId: number | null; descricao: string | null }>>(
    `/api/materia-prima/${id}/pecas`,
  );
}
