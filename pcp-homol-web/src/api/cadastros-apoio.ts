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

/** Campos editáveis do desenho (PC1106). Números como number, datas como AAAA-MM-DD. */
export type DesenhoClienteInput = {
  desenhoCliente?: string;
  sufixo?: string | null;
  descricao?: string | null;
  unidade?: string | null;
  qtdeEstoque?: number | null;
  qtdeMinEstoque?: number | null;
  qtdeMaxEstoque?: number | null;
  dataUltimaEntrada?: string | null;
  dataUltimaSaida?: string | null;
  amostra?: string | null;
  dataAmostra?: string | null;
};

export const obterDesenhoCliente = (id: number) =>
  apiFetch<DesenhoCliente & { processoId: number | null }>(`/api/desenhos-cliente/${id}`);
export const criarDesenhoCliente = (data: DesenhoClienteInput) =>
  apiFetch<DesenhoCliente>('/api/desenhos-cliente', { method: 'POST', body: JSON.stringify(data) });
export const atualizarDesenhoCliente = (id: number, data: DesenhoClienteInput) =>
  apiFetch<DesenhoCliente>(`/api/desenhos-cliente/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const excluirDesenhoCliente = (id: number) =>
  apiFetch<{ ok: true }>(`/api/desenhos-cliente/${id}`, { method: 'DELETE' });

/** PC1103 — MPs ligadas ao desenho (PCPA103I). */
export type MpDaPeca = {
  id: number;
  codigo: string;
  classeLetra: string;
  classeNumero: number;
  itemCodigo: number;
  materiaPrimaId: number | null;
  descricao: string | null;
  unidade: string | null;
};
export const listarMpsDoDesenho = (id: number) => apiFetch<MpDaPeca[]>(`/api/desenhos-cliente/${id}/materias-primas`);
export const incluirMpNoDesenho = (id: number, mp: { classeLetra: string; classeNumero: number; itemCodigo: number }) =>
  apiFetch<MpDaPeca[]>(`/api/desenhos-cliente/${id}/materias-primas`, { method: 'POST', body: JSON.stringify(mp) });
export const excluirMpDoDesenho = (id: number, pecaId: number) =>
  apiFetch<MpDaPeca[]>(`/api/desenhos-cliente/${id}/materias-primas/${pecaId}`, { method: 'DELETE' });

/** PC1064 — horários "HH:MM" por dia (1 = segunda). */
export type HorarioDiaInput = { dia: number; entrada?: string; saida?: string; entrada1?: string; saida1?: string };
export type EquipamentoInput = {
  grupoCodigo?: number;
  codigo?: number;
  descricao?: string | null;
  modelo?: string | null;
  marca?: string | null;
  ano?: number | null;
  capacidade?: string | null;
  quantidade?: number | null;
  custoHora?: number | null;
  horarioTrabalho?: HorarioDiaInput[] | null;
};
export const obterEquipamento = (id: number) => apiFetch<Equipamento>(`/api/equipamentos/${id}`);
export const criarEquipamento = (data: EquipamentoInput) =>
  apiFetch<Equipamento>('/api/equipamentos', { method: 'POST', body: JSON.stringify(data) });
export const atualizarEquipamento = (id: number, data: EquipamentoInput) =>
  apiFetch<Equipamento>(`/api/equipamentos/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const excluirEquipamento = (id: number) => apiFetch<{ ok: true }>(`/api/equipamentos/${id}`, { method: 'DELETE' });

/** PC1065 — grupos de equipamento. */
export const criarGrupoEquipamento = (data: { codigo: number; descricao: string | null }) =>
  apiFetch<EquipamentoGrupo>('/api/equipamentos/grupos', { method: 'POST', body: JSON.stringify(data) });
export const atualizarGrupoEquipamento = (codigo: number, descricao: string | null) =>
  apiFetch<EquipamentoGrupo>(`/api/equipamentos/grupos/${codigo}`, { method: 'PATCH', body: JSON.stringify({ descricao }) });
export const excluirGrupoEquipamento = (codigo: number) =>
  apiFetch<{ ok: true }>(`/api/equipamentos/grupos/${codigo}`, { method: 'DELETE' });

/** PC1069 — seção e suas máquinas (até 14). */
export type SecaoInput = {
  codigo?: number;
  descricao?: string | null;
  responsavel1?: string | null;
  responsavel2?: string | null;
  maquinas?: { grupo: number; quantidade: number }[];
};
export const obterSecao = (id: number) => apiFetch<Secao>(`/api/secoes/${id}`);
export const criarSecao = (data: SecaoInput) => apiFetch<Secao>('/api/secoes', { method: 'POST', body: JSON.stringify(data) });
export const atualizarSecao = (id: number, data: SecaoInput) =>
  apiFetch<Secao>(`/api/secoes/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const excluirSecao = (id: number) => apiFetch<{ ok: true }>(`/api/secoes/${id}`, { method: 'DELETE' });

/** PC1055 — zeramento do estoque de todos os desenhos. */
export type PreviaZerarEstoque = {
  total: number;
  afetados: number;
  itens: Array<{
    desenhoCliente: string;
    descricao: string | null;
    unidade: string | null;
    qtdeEstoque: string | null;
    dataUltimaEntrada: string | null;
    dataUltimaSaida: string | null;
  }>;
};
export const previaZerarEstoque = () => apiFetch<PreviaZerarEstoque>('/api/desenhos-cliente/zerar-estoque');
export const zerarEstoqueDesenhos = () =>
  apiFetch<{ alterados: number }>('/api/desenhos-cliente/zerar-estoque', {
    method: 'POST',
    body: JSON.stringify({ confirmacao: 'ZERAR' }),
  });
