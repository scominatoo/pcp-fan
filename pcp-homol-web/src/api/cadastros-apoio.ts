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

/** Um dia do TAB-HOR-TRAB (minutos zerados não vêm no JSON). */
export type HorarioDia = {
  ocorrencia: number;
  hrEnt?: string;
  mnEnt?: string;
  hrSai?: string;
  mnSai?: string;
  hrEnt1?: string;
  mnEnt1?: string;
  hrSai1?: string;
  mnSai1?: string;
};

/** Equipamento (PCPA64I). Decimais como string. */
export type Equipamento = {
  id: number;
  grupoCodigo: number;
  codigo: number;
  descricao: string | null;
  modelo: string | null;
  marca: string | null;
  ano: number | null;
  capacidade: string | null;
  quantidade: number | null;
  custoHora: string | null;
  custoM: string | null;
  custoS: string | null;
  horarioTrabalho: HorarioDia[] | null;
};

export type EquipamentoGrupo = { eqptoCodigo: number; eqptoDescricao: string | null };

/** Seção (PCPA69I). */
export type Secao = {
  id: number;
  codigo: number;
  descricao: string | null;
  responsavel1: string | null;
  responsavel2: string | null;
  maquinas: { ocorrencia: number; grupoMaq?: string; eqtoMaq?: string; qtdeMaq?: string }[] | null;
};

/** Desenho do cliente (PCPA106I). */
export type DesenhoCliente = {
  id: number;
  desenhoCliente: string;
  descricao: string | null;
  unidade: string | null;
  qtdeEstoque: string | null;
  qtdeMinEstoque: string | null;
  qtdeMaxEstoque: string | null;
  dataUltimaEntrada: string | null;
  dataUltimaSaida: string | null;
  amostra: string | null;
  dataAmostra: string | null;
  sufixo: string | null;
};

export const listarEquipamentos = (p: ListaParams) =>
  apiFetch<PaginatedResponse<Equipamento>>(`/api/equipamentos${qs(p)}`);
export const listarGruposEquipamento = () => apiFetch<EquipamentoGrupo[]>('/api/equipamentos/grupos');
export const listarSecoes = (p: ListaParams) => apiFetch<PaginatedResponse<Secao>>(`/api/secoes${qs(p)}`);
export const listarDesenhosCliente = (p: ListaParams) =>
  apiFetch<PaginatedResponse<DesenhoCliente>>(`/api/desenhos-cliente${qs(p)}`);
