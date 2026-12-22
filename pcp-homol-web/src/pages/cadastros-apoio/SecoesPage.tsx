import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { listarGruposEquipamento, listarSecoes } from '../../api/cadastros-apoio';
import { useAuth } from '../../auth/AuthContext';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { useBuscaPaginada } from '../../lib/useBuscaPaginada';

/** Seções (PCPA69I / PC1069) com as máquinas de cada uma. */
export function SecoesPage() {
  const { can } = useAuth();
  const { data, isLoading, isError, error, search, setSearch, aplicarBusca, setPage } =
    useBuscaPaginada('secoes', listarSecoes, 50);
  const { data: grupos } = useQuery({ queryKey: ['equipamento-grupos'], queryFn: listarGruposEquipamento });
  const nomeGrupo = (g?: string) =>
    grupos?.find((x) => x.eqptoCodigo === Number(g))?.eqptoDescricao ?? `Grupo ${g ?? '?'}`;

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Seções"
        subtitle="Seções da fábrica e as máquinas de cada uma (PC1069). O processo usa as máquinas para achar a seção da operação."
        actions={
          can('secoes.criar') ? (
            <Link to="/secoes/novo" className="btn btn-primary">
              Nova seção
            </Link>
          ) : undefined
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={aplicarBusca}>
          <input
            type="search"
            placeholder="Descrição ou responsável…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn">
            Buscar
          </button>
        </form>

        {isLoading && <p>Carregando...</p>}
        {isError && <p className="erro">{(error as Error).message}</p>}

        {data && (
          <>
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} seções</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Descrição</th>
                    <th>Responsáveis</th>
                    <th>Máquinas (grupo × qtde.)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((s) => (
                    <tr key={s.id}>
                      <td className="mono">
                        <Link to={`/secoes/${s.id}`} className="link">
                          {s.codigo}
                        </Link>
                      </td>
                      <td>{s.descricao ?? '—'}</td>
                      <td>{[s.responsavel1, s.responsavel2].filter(Boolean).join(' · ') || '—'}</td>
                      <td>
                        {s.maquinas?.length
                          ? s.maquinas.map((m) => (
                              <div key={m.ocorrencia}>
                                {nomeGrupo(m.grupoMaq)}
                                {m.eqtoMaq ? ` (eqpto ${m.eqtoMaq})` : ''} × {m.qtdeMaq ?? '?'}
                              </div>
                            ))
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPageChange={setPage} />
          </>
        )}
      </section>
    </>
  );
}
