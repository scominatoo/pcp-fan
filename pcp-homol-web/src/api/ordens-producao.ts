import { apiFetch } from './http';

export type OrdemProducaoOperacao = {
  id: number;
  numeroOperacao: number;
  equipamentoGrupo: number | null;
  equipamentoCodigo: number | null;
  indice: number | null;
  ferramentaFabrica: string | null;
  ferramentaNumero: string | null;
  ferramentaMatricula: number | null;
  dataEncerramento: string | null;
};

export type OrdemProducao = {
  id: number;
  codigo: number;
  produtoCodigo: string;
  produtoId: number | null;
  produtoDescricao: string | null;
  produtoCodigoFormatado: string | null;
  quantidade: number;
  dataAbertura: string | null;
  horaAbertura: string | null;
  baixada: boolean;
  baixadaMp: boolean;
  baixadaProduto: boolean;
  tipoProc: string | null;
  tipo: string | null;
  clienteNome: string | null;
  operacoes?: OrdemProducaoOperacao[];
};

/** MP do processo com peso por peça e estoque atual (alerta do PC1028). */
export type EstoqueMp = {
  materiaPrimaId: number | null;
  codigo: string;
  descricao: string | null;
  unidade: string | null;
  peso: number | null;
  estoque: number | null;
};

export type PrepararCriacaoOp = {
  produtoCodigo: string;
  produtoDescricao: string;
  produtoCodigoFormatado: string;
  materiasPrimas: unknown;
  estoqueMp: EstoqueMp[];
  operacoes: Array<{
    numeroOperacao: number;
    descricao: string | null;
    secaoCodigo: number | null;
    equipamentoPadraoIndice: number;
    alternativas: Array<{
      indice: number;
      equipamentoGrupo: number;
      equipamentoCodigo: number;
      ferramentaNumero: string | null;
      label: string;
    }>;
  }>;
};

/** Peso da peça (kg) do cadastro de processo — null quando não cadastrado. */
export type PesoPeca = { bruto: number | null; liquido: number | null };

export type EmissaoOp = {
  op: OrdemProducao;
  tipoLabel: string;
  pesoPeca: PesoPeca;
  materiasPrimas: Array<{
    materiaPrimaId: number | null;
    codigo: string;
    descricao: string | null;
    descricaoComplementar: string | null;
    unidade: string | null;
    peso: number | null;
    /** quantidade da OP × consumo por peça */
    pesoTotal: number | null;
  }>;
  operacoes: Array<{
    numeroOperacao: number;
    descricao: string | null;
    observacao1: string | null;
    observacao2: string | null;
    plano: string | null;
    secaoCodigo: number | null;
    secaoDescricao: string | null;
    preparacao: string;
    producao: string;
    equipamento: string;
    ferramenta: string | null;
    dataEncerramento: string | null;
  }>;
  requisicoes: Array<{
    itemOrdem: number;
    numeroFormatado: string;
    codigo: string;
    descricao: string | null;
    descricaoComplementar: string | null;
    unidade: string | null;
    quantidade: number | null;
  }>;
  emitidoEm: string;
};

type Paginated<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export function listarOps(params: {
  page?: number;
  limit?: number;
  search?: string;
  aberta?: boolean;
}) {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.search) qs.set('search', params.search);
  if (params.aberta === true) qs.set('aberta', 'true');
  if (params.aberta === false) qs.set('aberta', 'false');
  return apiFetch<Paginated<OrdemProducao>>(
    `/api/ordens-producao${qs.toString() ? `?${qs}` : ''}`,
  );
}

export function obterOp(id: number) {
  return apiFetch<OrdemProducao>(`/api/ordens-producao/${id}`);
}

export function proximoCodigoOp() {
  return apiFetch<{ codigo: number }>('/api/ordens-producao/proximo-codigo');
}

export function prepararCriacaoOp(produtoCodigo: string) {
  const qs = new URLSearchParams({ produtoCodigo });
  return apiFetch<PrepararCriacaoOp>(
    `/api/ordens-producao/preparar-criacao?${qs}`,
  );
}

/** Sugestão do autocomplete de desenho do cliente (PCPA106I). */
export type DesenhoClienteSugestao = {
  desenhoCliente: string;
  descricao: string | null;
  unidade: string | null;
  /** true se já existe roteiro (PC1070) para esse desenho */
  temRoteiro: boolean;
};

export function buscarDesenhosCliente(q: string, limit = 15) {
  const qs = new URLSearchParams({ q, limit: String(limit) });
  return apiFetch<DesenhoClienteSugestao[]>(
    `/api/ordens-producao/buscar-desenhos?${qs}`,
  );
}

export type CriarOpPayload = {
  codigo?: number;
  produtoCodigo: string;
  quantidade: number;
  tipo?: string;
  clienteNome?: string;
  operacoes?: Array<{
    numeroOperacao: number;
    indice?: number;
    equipamentoGrupo?: number;
    equipamentoCodigo?: number;
  }>;
};

export function criarOp(payload: CriarOpPayload) {
  return apiFetch<OrdemProducao>('/api/ordens-producao', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export const TIPOS_OP = [
  { value: 'PRD', label: 'PRD — Produção' },
  { value: 'PRO', label: 'PRO — Protótipo' },
  { value: 'PIL', label: 'PIL — Piloto' },
  { value: 'TRY', label: 'TRY — Try-out' },
];

export type AlterarOpPayload = {
  produtoCodigo?: string;
  quantidade?: number;
  tipo?: string;
  clienteNome?: string;
};

/** PC1028 alteração. Trocar o desenho refaz o roteiro e descarta as requisições de MP. */
export function alterarOp(id: number, payload: AlterarOpPayload) {
  return apiFetch<OrdemProducao>(`/api/ordens-producao/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

/** PC1028 exclusão. A API recusa OP baixada ou com baixas. */
export function excluirOp(id: number) {
  return apiFetch<{ ok: boolean }>(`/api/ordens-producao/${id}`, { method: 'DELETE' });
}

export function obterEmissaoOp(id: number) {
  return apiFetch<EmissaoOp>(`/api/ordens-producao/${id}/emissao`);
}

export type BaixaOperacaoResumo = {
  id: number;
  dataLancamento: string | null;
  dataInicio: string | null;
  horaInicio: string | null;
  dataFim: string | null;
  horaFim: string | null;
  qtdeSaida: number;
  pesoSaida: number | null;
  qtdeEntrada: number;
  pesoEntrada: number | null;
  atualizouEstoque: boolean;
};

export type OpBaixas = {
  op: {
    id: number;
    codigo: number;
    baixada: boolean;
    baixadaMp: boolean;
    baixadaProduto: boolean;
    quantidade: number;
  };
  consolidada: {
    dataBaixa: string | null;
    horaBaixa: string | null;
    pecasProduzidas: number;
    mpConsumida: number;
    rolos: number;
    temposOperacoes: unknown;
    turno1: number;
    turno2: number;
  } | null;
  operacoes: Array<{
    numeroOperacao: number;
    equipamentoGrupo: number | null;
    equipamentoCodigo: number | null;
    dataEncerramento: string | null;
    baixa: BaixaOperacaoResumo | null;
  }>;
};

export function obterBaixasOp(id: number) {
  return apiFetch<OpBaixas>(`/api/ordens-producao/${id}/baixas`);
}

export type BaixaOperacaoPayload = {
  numeroOperacao: number;
  qtdeSaida: number;
  qtdeEntrada?: number;
  pesoSaida?: number;
  pesoEntrada?: number;
  dataInicio?: string;
  horaInicio?: string;
  dataFim?: string;
  horaFim?: string;
  equipamentoGrupo?: number;
  equipamentoCodigo?: number;
  atualizouEstoque?: boolean;
};

export function baixarOperacaoOp(id: number, payload: BaixaOperacaoPayload) {
  return apiFetch<OpBaixas>(`/api/ordens-producao/${id}/baixas/operacao`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export type EncerrarOpPayload = {
  pecasProduzidas: number;
  mpConsumida?: number;
  rolos?: number;
  turno1?: number;
  turno2?: number;
  baixadaMp?: boolean;
  baixadaProduto?: boolean;
  dataBaixa?: string;
  horaBaixa?: string;
};

export function encerrarOp(id: number, payload: EncerrarOpPayload) {
  return apiFetch<OpBaixas>(`/api/ordens-producao/${id}/encerrar`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export type OpBaixasMp = {
  op: {
    id: number;
    codigo: number;
    baixadaMp: boolean;
    produtoCodigo: string;
  };
  pesoPeca: PesoPeca;
  estoqueMp: EstoqueMp[];
  materiasPrimasSugeridas: Array<{
    materiaPrimaId: number | null;
    codigo: string;
    descricao: string | null;
    unidade: string | null;
    peso: number | null;
    /** quantidade da OP × consumo por peça */
    pesoTotal: number | null;
  }>;
  baixas: Array<{
    id: number;
    materiaPrimaId: number;
    materiaPrimaCodigo: string;
    materiaPrimaDescricao: string;
    quantidade: number;
    qtdeRolos: number;
    dataBaixa: string | null;
  }>;
  movimentos: Array<{
    id: number;
    tipo: string;
    origem: string;
    materiaPrimaCodigo: string;
    quantidade: number;
    qtdeRolos: number;
    dataMovimento: string | null;
    lote: string | null;
  }>;
};

export function obterBaixasMpOp(id: number) {
  return apiFetch<OpBaixasMp>(`/api/ordens-producao/${id}/baixas-mp`);
}

export type BaixaMateriaPrimaPayload = {
  materiaPrimaId: number;
  quantidade: number;
  qtdeRolos?: number;
  dataBaixa?: string;
};

export function baixarMateriaPrimaOp(
  id: number,
  payload: BaixaMateriaPrimaPayload,
) {
  return apiFetch<OpBaixasMp>(`/api/ordens-producao/${id}/baixas-mp`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
