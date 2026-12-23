import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  alterarStatusFerramenta,
  incluirStatusFerramenta,
  listarStatusFerramenta,
  STATUS_FERRAMENTA,
  type LancamentoStatus,
  type StatusInput,
} from '../../api/ferramentas';
import { formatarData } from '../../lib/formatar';

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const agora = () => new Date().toTimeString().slice(0, 8);

export function rotuloStatus(status: string) {
  return status ? `${status} — ${STATUS_FERRAMENTA[status] ?? status}` : 'sem status';
}

/** Status da ferramenta (PC1131): status atual, lançamentos e inclusão/alteração. */
export function StatusFerramenta({ ferramentaId, podeEditar }: { ferramentaId: number; podeEditar: boolean }) {
  const queryClient = useQueryClient();
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [editando, setEditando] = useState<LancamentoStatus | 'novo' | null>(null);
  const chave = ['ferramenta-status', ferramentaId, inicio, fim];
  const status = useQuery({ queryKey: chave, queryFn: () => listarStatusFerramenta(ferramentaId, { inicio, fim }) });

  const d = status.data;
  return (
    <>
      <h3>
        Status{' '}
        {d?.atual && (
          <span className={`badge ${d.atual.status === 'M' ? 'badge-warning' : d.atual.status ? 'badge-success' : 'badge-neutral'}`}>
            {rotuloStatus(d.atual.status)}
          </span>
        )}
      </h3>
      <div className="search-form">
        <label>
          De <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
        </label>
        <label>
          até <input type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
        </label>
        {podeEditar && !editando && (
          <button type="button" className="btn btn-primary" onClick={() => setEditando('novo')}>
            Lançar status
          </button>
        )}
      </div>

      {editando && (
        <FormStatus
          ferramentaId={ferramentaId}
          lancamento={editando === 'novo' ? null : editando}
          onFechar={() => setEditando(null)}
          onSalvo={() => {
            queryClient.invalidateQueries({ queryKey: ['ferramenta-status', ferramentaId] });
            queryClient.invalidateQueries({ queryKey: ['ferramentas-status-relatorio'] });
            setEditando(null);
          }}
        />
      )}

      {status.isError && <p className="erro">{(status.error as Error).message}</p>}
      {d && d.lancamentos.length === 0 && <p className="muted">Nenhum lançamento{inicio || fim ? ' no período' : ''}.</p>}
      {d && d.lancamentos.length > 0 && <TabelaLancamentos linhas={d.lancamentos} onAlterar={podeEditar ? setEditando : undefined} />}
    </>
  );
}

export function TabelaLancamentos({
  linhas,
  onAlterar,
  colunaFerramenta,
}: {
  linhas: LancamentoStatus[];
  onAlterar?: (l: LancamentoStatus) => void;
  colunaFerramenta?: (l: LancamentoStatus) => React.ReactNode;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {colunaFerramenta && <th>Ferramenta</th>}
            <th className="num">Ordem</th>
            <th>Status</th>
            <th>Data / hora</th>
            <th>Observação</th>
            <th>OP</th>
            <th className="num">Peças</th>
            {onAlterar && <th />}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.id}>
              {colunaFerramenta && <td>{colunaFerramenta(l)}</td>}
              <td className="num mono">{l.ordem}</td>
              <td>{rotuloStatus(l.status)}</td>
              <td>
                {formatarData(l.data)} {l.hora ?? ''}
              </td>
              <td>{l.observacao ?? '—'}</td>
              <td className="mono">
                {l.op ? (
                  l.opId ? (
                    <Link to={`/ordens-producao/${l.opId}`} className="link">
                      {l.op}
                    </Link>
                  ) : (
                    l.op
                  )
                ) : (
                  '—'
                )}
                {l.desenho && <div className="meta">{l.desenho}</div>}
              </td>
              <td className="num">{l.pecas != null ? l.pecas.toLocaleString('pt-BR') : '—'}</td>
              {onAlterar && (
                <td>
                  <button type="button" className="btn btn-sm" onClick={() => onAlterar(l)}>
                    Alterar
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FormStatus({
  ferramentaId,
  lancamento,
  onFechar,
  onSalvo,
}: {
  ferramentaId: number;
  lancamento: LancamentoStatus | null;
  onFechar: () => void;
  onSalvo: () => void;
}) {
  const [status, setStatus] = useState(lancamento?.status ?? '');
  const [data, setData] = useState(lancamento?.data ?? hoje());
  const [hora, setHora] = useState(lancamento?.hora ?? agora());
  const [observacao, setObservacao] = useState(lancamento?.observacao ?? '');
  const [op, setOp] = useState(lancamento?.op ? String(lancamento.op) : '');
  const [pecas, setPecas] = useState(lancamento?.pecas ? String(lancamento.pecas) : '');

  const salvar = useMutation({
    mutationFn: (payload: StatusInput) =>
      lancamento ? alterarStatusFerramenta(ferramentaId, lancamento.id, payload) : incluirStatusFerramenta(ferramentaId, payload),
    onSuccess: onSalvo,
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    salvar.mutate({
      status,
      data,
      hora,
      observacao: observacao.trim() || null,
      op: op ? Number(op) : null,
      pecas: op && pecas ? Number(pecas) : null,
    });
  }

  return (
    <form className="form form-largo cartao-operacao" onSubmit={onSubmit}>
      <h4>{lancamento ? `Alterar lançamento nº ${lancamento.ordem}` : 'Novo lançamento'}</h4>
      <div className="form-row">
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">— sem status</option>
            {Object.entries(STATUS_FERRAMENTA).map(([k, v]) => (
              <option key={k} value={k}>
                {k} — {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Data
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
        </label>
        <label>
          Hora
          <input type="time" step={1} value={hora} onChange={(e) => setHora(e.target.value)} required />
        </label>
      </div>
      <div className="form-row">
        <label>
          Observação
          <input type="text" maxLength={50} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
        </label>
        <label>
          OP
          <input type="number" min={1} max={99999999} value={op} onChange={(e) => setOp(e.target.value)} />
        </label>
        <label>
          Peças
          <input
            type="number"
            min={0}
            max={9999999}
            value={pecas}
            onChange={(e) => setPecas(e.target.value)}
            disabled={!op}
            title={op ? undefined : 'Informe a OP para lançar peças'}
          />
        </label>
      </div>
      {salvar.isError && <p className="erro">{(salvar.error as Error).message}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
          {salvar.isPending ? 'Salvando...' : 'Salvar'}
        </button>
        <button type="button" className="btn" onClick={onFechar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
