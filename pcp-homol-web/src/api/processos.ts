import { apiFetch } from './http';
import type { PaginatedResponse } from './types';

/** Resumo na listagem de processos (PC1070). */
export type ProcessoResumo = {
  id: number;
  produtoCodigo: string;
  pesoBruto: string | null;
  pesoLiquido: string | null;
  qtdeOp: number | null;
  producaoHr: number | null;
  produtoId: number | null;
  produtoDescricao: string | null;
  desenhoCliente: string | null;
  desenhoSparta: string | null;
  qtdeOperacoes: number;
};

/** Detalhe com operações do roteiro. */
export type ProcessoDetalhe = {
  id: number;
  produtoCodigo: string;
  pesoBruto: string | null;
  pesoLiquido: string | null;
  qtdeOp: number | null;
  producaoHr: number | null;
  materiasPrimas: unknown;
  materiasPrimasComplemento: unknown;
  /** MPs do PCPA70I + PCPA70C, com a descrição do cadastro. */
  itensMp: ProcessoMp[];
  produto: {
    id: number;
    descricao: string;
    desenhoCliente: string | null;
    desenhoSparta: string | null;
    grupoCodigo: number;
    classificacaoCodigo: number;
    itemCodigo: number;
  } | null;
  operacoes: Array<{
    id: number;
    numeroOperacao: number;
    descricao: string | null;
    observacao1: string | null;
    observacao2: string | null;
    plano: string | null;
    secaoCodigo: number | null;
    preparacaoSegundos: number | null;
    producaoSegundos: number | null;
    cacamba: string | null;
    pecas: number | null;
    equipamentoEscolhido: number | null;
    equipamentosTab: unknown;
    ferramenta: (ProcessoFerramenta & { descricao: string | null }) | null;
    /** Grupos de equipamento (PCPA65I), na ordem do roteiro. */
    equipamentos: Array<{ codigo: number; descricao: string | null }>;
    secaoDescricao: string | null;
  }>;
};

export type ProcessoMp = {
  classeLetra: string;
  classeNumero: number;
  itemCodigo: number;
  peso: number | null;
  descricao?: string | null;
};

export type ProcessoFerramenta = { fabrica: string; numero: string; matricula: number };

export type ProcessoPayload = {
  materiasPrimas: ProcessoMp[];
  operacoes: Array<{
    id?: number;
    descricao: string;
    observacao1?: string | null;
    ferramenta?: ProcessoFerramenta | null;
    equipamentos: number[];
  }>;
};

export type FerramentaBusca = ProcessoFerramenta & {
  descricao: string | null;
  /** Grupos de equipamento em que a ferramenta trabalha (o 1º do roteiro precisa estar aqui). */
  equipamentos: number[];
};

export function listarProcessos(params: {
  page?: number;
  limit?: number;
  search?: string;
}) {
  const q = new URLSearchParams();
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  if (params.search) q.set('search', params.search);
  const qs = q.toString();
  return apiFetch<PaginatedResponse<ProcessoResumo>>(
    `/api/processos${qs ? `?${qs}` : ''}`,
  );
}

export function obterProcesso(id: number) {
  return apiFetch<ProcessoDetalhe>(`/api/processos/${id}`);
}

export function criarProcesso(data: ProcessoPayload & { desenho: string }) {
  return apiFetch<ProcessoDetalhe>('/api/processos', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function atualizarProcesso(id: number, data: ProcessoPayload) {
  return apiFetch<ProcessoDetalhe>(`/api/processos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function excluirProcesso(id: number) {
  return apiFetch<{ ok: true }>(`/api/processos/${id}`, { method: 'DELETE' });
}

export function opcoesProcesso() {
  return apiFetch<{ gruposEquipamento: Array<{ codigo: number; descricao: string | null }> }>(
    '/api/processos/opcoes',
  );
}

export function buscarFerramentas(search: string) {
  return apiFetch<FerramentaBusca[]>(
    `/api/processos/ferramentas?search=${encodeURIComponent(search)}`,
  );
}
