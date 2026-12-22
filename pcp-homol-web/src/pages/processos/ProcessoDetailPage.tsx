import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { excluirProcesso, obterProcesso } from '../../api/processos';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmarExclusao } from '../../components/ConfirmarExclusao';
import { PageHeader } from '../../components/PageHeader';

/** Formata segundos do legado em mm:ss (preparação / produção). */
function formatarSegundos(seg: number | null | undefined): string {
  if (seg == null || Number.isNaN(seg)) return '—';
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ProcessoDetailPage() {
  const { id } = useParams();
  const processoId = Number(id);
  const { can } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['processo', processoId],
    queryFn: () => obterProcesso(processoId),
    enabled: Number.isFinite(processoId) && processoId > 0,
  });

  const excluir = useMutation({
    mutationFn: () => excluirProcesso(processoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['processos'] });
      queryClient.removeQueries({ queryKey: ['processo', processoId] });
      navigate('/processos');
    },
  });

  const mps = data?.itensMp ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title={
          data
            ? `Processo ${data.produtoCodigo}`
            : 'Processo produtivo'
        }
        subtitle={data?.produto?.descricao ?? 'Roteiro de operações (PC1070)'}
        actions={
          <Link to="/processos" className="link">
            Voltar
          </Link>
        }
      />

      <section className="card">
        {isLoading && <p>Carregando...</p>}
        {isError && (
          <p className="erro">
            {(error as Error).message ?? 'Erro ao carregar'}
          </p>
        )}

        {data && (
          <>
            <div className="form-row">
              <p className="meta">
                Desenho cliente:{' '}
                <strong className="mono">
                  {data.produto?.desenhoCliente ?? data.produtoCodigo}
                </strong>
              </p>
              <p className="meta">
                Sparta:{' '}
                <strong className="mono">
                  {data.produto?.desenhoSparta ?? '—'}
                </strong>
              </p>
            </div>
            <p className="meta">
              Peso bruto: {data.pesoBruto ?? '—'} · Peso líquido:{' '}
              {data.pesoLiquido ?? '—'} · Produção/h: {data.producaoHr ?? '—'}
            </p>

            <h3>Operações do roteiro</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Descrição</th>
                    <th>Ferramenta</th>
                    <th>Equipamentos</th>
                    <th>Seção</th>
                    <th>Prep.</th>
                    <th>Prod.</th>
                    <th>Peças</th>
                  </tr>
                </thead>
                <tbody>
                  {data.operacoes.map((op) => (
                    <tr key={op.id}>
                      <td>{op.numeroOperacao}</td>
                      <td>
                        {op.descricao ?? '—'}
                        {op.observacao1 ? (
                          <div className="muted">{op.observacao1}</div>
                        ) : null}
                      </td>
                      <td>
                        {op.ferramenta ? (
                          <>
                            <span className="mono">
                              {op.ferramenta.fabrica} {op.ferramenta.numero}{' '}
                              {String(op.ferramenta.matricula).padStart(2, '0')}
                            </span>
                            {op.ferramenta.descricao ? (
                              <div className="muted">{op.ferramenta.descricao}</div>
                            ) : null}
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {op.equipamentos.length
                          ? op.equipamentos.map((e, i) => (
                              <div key={e.codigo}>
                                {e.codigo} {e.descricao ?? ''}
                                {op.equipamentoEscolhido === i + 1 ? (
                                  <span className="muted"> (padrão)</span>
                                ) : null}
                              </div>
                            ))
                          : '—'}
                      </td>
                      <td>
                        {op.secaoCodigo ?? '—'}
                        {op.secaoDescricao ? <div className="muted">{op.secaoDescricao}</div> : null}
                      </td>
                      <td>{formatarSegundos(op.preparacaoSegundos)}</td>
                      <td>{formatarSegundos(op.producaoSegundos)}</td>
                      <td>{op.pecas ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {mps.length > 0 && (
              <>
                <h3>Matérias-primas do processo</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Código</th>
                        <th>Descrição</th>
                        <th>Peso por peça</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mps.map((m, i) => (
                        <tr key={i}>
                          <td className="mono">
                            {m.classeLetra}
                            {String(m.classeNumero).padStart(2, '0')}
                            {String(m.itemCodigo).padStart(5, '0')}
                          </td>
                          <td>{m.descricao ?? '—'}</td>
                          <td>{m.peso ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <div className="form-actions">
              <Link
                to={`/ordens-producao/novo`}
                className="btn btn-primary"
                state={{ desenho: data.produtoCodigo }}
              >
                Criar OP com este desenho
              </Link>
              {can('processos.editar') && (
                <Link to={`/processos/${processoId}/editar`} className="btn">
                  Alterar processo
                </Link>
              )}
              {can('processos.excluir') && (
                <ConfirmarExclusao
                  pergunta="Excluir o processo e todas as operações?"
                  pendente={excluir.isPending}
                  onConfirmar={() => excluir.mutate()}
                />
              )}
            </div>
            {excluir.isError && <p className="erro">{(excluir.error as Error).message}</p>}
          </>
        )}
      </section>
    </>
  );
}
