import { listarDesenhosCliente } from '../../api/cadastros-apoio';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { formatarData, formatarNumero } from '../../lib/formatar';
import { useBuscaPaginada } from '../../lib/useBuscaPaginada';

/** Desenhos do cliente (PCPA106I) — somente consulta. */
export function DesenhosClientePage() {
  const { data, isLoading, isError, error, search, setSearch, aplicarBusca, setPage } =
    useBuscaPaginada('desenhos-cliente', listarDesenhosCliente);

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Desenhos do cliente"
        subtitle="Desenhos do sistema antigo (PCPA106I), com estoque, datas e amostra. Somente consulta."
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
                      <td className="mono">{d.desenhoCliente}</td>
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
