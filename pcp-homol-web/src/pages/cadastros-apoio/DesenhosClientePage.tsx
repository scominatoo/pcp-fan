import { Link } from 'react-router-dom';
import { listarDesenhosCliente } from '../../api/cadastros-apoio';
import { useAuth } from '../../auth/AuthContext';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { formatarData, formatarNumero } from '../../lib/formatar';
import { useBuscaPaginada } from '../../lib/useBuscaPaginada';

/** Desenhos do cliente (PCPA106I / PC1106). */
export function DesenhosClientePage() {
  const { can } = useAuth();
  const { data, isLoading, isError, error, search, setSearch, aplicarBusca, setPage } =
    useBuscaPaginada('desenhos-cliente', listarDesenhosCliente);

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Desenhos do cliente"
        subtitle="Desenho, estoque, datas e amostra (PC1106). Sem amostra preenchida não se abre OP do desenho."
        actions={
          <>
            {can('desenhos_cliente.zerar_estoque') && (
              <Link to="/desenhos-cliente/zerar-estoque" className="btn">
                Zerar estoque
              </Link>
            )}
            {can('desenhos_cliente.criar') && (
              <Link to="/desenhos-cliente/novo" className="btn btn-primary">
                Novo desenho
              </Link>
            )}
          </>
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={aplicarBusca}>
          <input
            type="search"
            placeholder="Desenho, descrição, sufixo ou amostra…"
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
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} desenhos</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Desenho</th>
                    <th>Descrição</th>
                    <th>Un.</th>
                    <th className="num">Estoque</th>
                    <th className="num">Mín. / máx.</th>
                    <th>Últ. entrada</th>
                    <th>Últ. saída</th>
                    <th>Amostra</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((d) => (
                    <tr key={d.id}>
                      <td className="mono">
                        <Link to={`/desenhos-cliente/${d.id}`} className="link">
                          {d.desenhoCliente}
                        </Link>
                      </td>
                      <td>
                        {d.descricao ?? '—'}
                        {d.sufixo && <div className="meta">{d.sufixo}</div>}
                      </td>
                      <td>{d.unidade ?? '—'}</td>
                      <td className={`num${Number(d.qtdeEstoque) < 0 ? ' erro' : ''}`}>
                        {formatarNumero(d.qtdeEstoque, 0)}
                      </td>
                      <td className="num">
                        {d.qtdeMinEstoque || d.qtdeMaxEstoque
                          ? `${formatarNumero(d.qtdeMinEstoque, 0)} / ${formatarNumero(d.qtdeMaxEstoque, 0)}`
                          : '—'}
                      </td>
                      <td>{formatarData(d.dataUltimaEntrada)}</td>
                      <td>{formatarData(d.dataUltimaSaida)}</td>
                      <td>
                        {d.amostra ? `${d.amostra} (${formatarData(d.dataAmostra)})` : '—'}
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
