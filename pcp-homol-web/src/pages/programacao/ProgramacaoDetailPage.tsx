import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  alterarProgramacao,
  excluirProgramacao,
  obterProgramacao,
  registrarEntregaProgramacao,
  type ProgramacaoEntrega,
} from '../../api/programacao';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { formatarData } from '../../lib/formatar';
import { PageHeader } from '../../components/PageHeader';
import { LoadingState } from '../../components/StateMessage';


export function ProgramacaoDetailPage() {
  const { can } = useAuth();
  const { id } = useParams();
  const progId = Number(id);
  const queryClient = useQueryClient();
  const [qtdeEntrega, setQtdeEntrega] = useState(0);
  const [alterando, setAlterando] = useState(false);
  const navigate = useNavigate();

  const { data: prog, isLoading, isError, error } = useQuery({
    queryKey: ['programacao', progId],
    queryFn: () => obterProgramacao(progId),
    enabled: !Number.isNaN(progId),
  });

  const entrega = useMutation({
    mutationFn: () => registrarEntregaProgramacao(progId, qtdeEntrega),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programacao', progId] });
      queryClient.invalidateQueries({ queryKey: ['programacao'] });
      queryClient.invalidateQueries({ queryKey: ['programacao-resumo'] });
      queryClient.invalidateQueries({ queryKey: ['programacao-atrasos'] });
      setQtdeEntrega(0);
    },
  });

  const invalidarListas = () => {
    queryClient.invalidateQueries({ queryKey: ['programacao'] });
    queryClient.invalidateQueries({ queryKey: ['programacao-resumo'] });
    queryClient.invalidateQueries({ queryKey: ['programacao-atrasos'] });
  };
  const excluir = useMutation({
    mutationFn: () => excluirProgramacao(progId),
    onSuccess: () => {
      invalidarListas();
      navigate('/programacao');
    },
  });

  function submitEntrega(e: FormEvent) {
    e.preventDefault();
    entrega.mutate();
  }

  if (isLoading) return <LoadingState message="Carregando programação…" />;
  if (isError) return <p className="erro">{(error as Error).message}</p>;
  if (!prog) return null;

  const podeEntregar = prog.saldoPendente > 0;

  return (
    <>
      <PageHeader
        eyebrow="Programação"
        title={`Entrega #${prog.id}`}
        subtitle={prog.desenhoCliente ?? prog.produtoCodigoFormatado ?? undefined}
        actions={
          <>
            {prog.atrasado && (
              <span className="badge badge-warning">Atrasado</span>
            )}
            <Link to="/programacao" className="link">
              Voltar
            </Link>
          </>
        }
      />

      <section className="card">
      {prog.atrasado && (
        <p className="erro">Atenção: data vencida com quantidade a produzir.</p>
      )}

      <dl className="detail-grid">
        <dt>Data</dt>
        <dd>{formatarData(prog.dataProgramacao)}</dd>
        <dt>Produto</dt>
        <dd className="mono">{prog.produtoCodigoFormatado ?? '—'}</dd>
        <dt>Descrição</dt>
        <dd>{prog.produtoDescricao ?? '—'}</dd>
        <dt>Desenho cliente</dt>
        <dd className="mono">{prog.desenhoCliente ?? '—'}</dd>
        <dt>Plano</dt>
        <dd>{prog.plano ?? '—'}</dd>
        <dt>Flag</dt>
        <dd>{prog.flag ?? '—'}</dd>
        <dt>Pedido</dt>
        <dd>{prog.pedidoRef ?? '—'}</dd>
        <dt>Pedido cliente</dt>
        <dd>{prog.pedidoRef2 ?? '—'}</dd>
        <dt>Quantidade programada</dt>
        <dd>{prog.quantidade.toLocaleString('pt-BR')}</dd>
        <dt>Entregue</dt>
        <dd>{prog.qtdeEntregue.toLocaleString('pt-BR')}</dd>
        <dt>A produzir</dt>
        <dd>{prog.qtdeAProduzir.toLocaleString('pt-BR')}</dd>
        <dt>Saldo pendente</dt>
        <dd>{prog.saldoPendente.toLocaleString('pt-BR')}</dd>
        <dt>Devolvido</dt>
        <dd>{prog.devolvido ? 'Sim' : 'Não'}</dd>
      </dl>

      {alterando ? (
        <FormAlterar
          prog={prog}
          onCancelar={() => setAlterando(false)}
          onSalvo={(salvo) => {
            queryClient.setQueryData(['programacao', progId], salvo);
            invalidarListas();
            setAlterando(false);
          }}
        />
      ) : (
        <div className="form-actions">
          {can('programacao.editar') && (
            <button type="button" className="btn" onClick={() => setAlterando(true)}>
              Alterar
            </button>
          )}
          {can('programacao.excluir') &&
            (prog.qtdeEntregue > 0 ? (
              <span className="muted">Não pode excluir: já houve entrega deste programa.</span>
            ) : (
              <ConfirmarExclusao
                pergunta="Excluir esta programação?"
                pendente={excluir.isPending}
                onConfirmar={() => excluir.mutate()}
              />
            ))}
        </div>
      )}
      {excluir.isError && <p className="erro">{(excluir.error as Error).message}</p>}

      {podeEntregar && can('programacao.registrar_entrega') && (
        <>
          <h3>Registrar entrega</h3>
          <form className="form-grid" onSubmit={submitEntrega}>
            <label>
              Quantidade entregue
              <input
                type="number"
                min={1}
                max={prog.saldoPendente}
                value={qtdeEntrega || ''}
                onChange={(e) => setQtdeEntrega(Number(e.target.value))}
                required
              />
            </label>
            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={entrega.isPending}
              >
                {entrega.isPending ? 'Gravando...' : 'Registrar entrega'}
              </button>
            </div>
            {entrega.isError && (
              <p className="erro">{(entrega.error as Error).message}</p>
            )}
          </form>
        </>
      )}
    </section>
    </>
  );
}

/** Alteração da programação (PC1066 "DE-PARA"). */
function FormAlterar({
  prog,
  onCancelar,
  onSalvo,
}: {
  prog: ProgramacaoEntrega;
  onCancelar: () => void;
  onSalvo: (p: ProgramacaoEntrega) => void;
}) {
  const [data, setData] = useState(prog.dataProgramacao.slice(0, 10));
  const [plano, setPlano] = useState(prog.plano?.trim() ?? '');
  const [quantidade, setQuantidade] = useState(String(prog.quantidade));
  const [pedido, setPedido] = useState(prog.pedidoRef?.trim() ?? '');
  const [pedido2, setPedido2] = useState(prog.pedidoRef2?.trim() ?? '');
  const houveEntrega = prog.qtdeEntregue > 0;

  const salvar = useMutation({
    mutationFn: () =>
      alterarProgramacao(prog.id, {
        dataProgramacao: data,
        plano: plano.trim() || null,
        quantidade: Number(quantidade),
        ...(houveEntrega ? {} : { pedidoRef: pedido.trim() || null }),
        pedidoRef2: pedido2.trim() || null,
      }),
    onSuccess: onSalvo,
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    salvar.mutate();
  }

  return (
    <>
      <h3>Alterar programação</h3>
      <p className="muted">
        Produto e flag não mudam aqui; para trocar, exclua e inclua de novo.
        {houveEntrega && ` Já houve entrega de ${prog.qtdeEntregue.toLocaleString('pt-BR')}: a quantidade não pode ficar abaixo disso e o pedido não muda.`}
      </p>
      <form className="form-grid" onSubmit={onSubmit}>
        <label>
          Data
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
        </label>
        <label>
          Plano
          <input type="text" maxLength={2} value={plano} onChange={(e) => setPlano(e.target.value.toUpperCase())} />
        </label>
        <label>
          Quantidade
          <input
            type="number"
            min={Math.max(1, prog.qtdeEntregue)}
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            required
          />
        </label>
        <label>
          Pedido
          <input type="text" maxLength={15} value={pedido} onChange={(e) => setPedido(e.target.value)} disabled={houveEntrega} />
        </label>
        <label>
          Pedido cliente
          <input type="text" maxLength={15} value={pedido2} onChange={(e) => setPedido2(e.target.value)} />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </button>
          <button type="button" className="btn" onClick={onCancelar}>
            Cancelar
          </button>
        </div>
        {salvar.isError && <p className="erro">{(salvar.error as Error).message}</p>}
      </form>
    </>
  );
}
