import { Link } from 'react-router-dom';
import { listarPedidosCompra } from '../../api/compras';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { formatarData } from '../../lib/formatar';
import { useBuscaPaginada } from '../../lib/useBuscaPaginada';

/** Pedidos de compra de MP migrados do PCPA41I — somente consulta. */
export function PedidosCompraPage() {
  const { data, isLoading, isError, error, search, setSearch, aplicarBusca, setPage } =
    useBuscaPaginada('pedidos-compra', listarPedidosCompra);

  return (
    <>
      <PageHeader
        eyebrow="Compras"
        title="Pedidos de compra"
        subtitle="Pedidos de matéria-prima do sistema antigo (PCPA41I), de 2003 a 28/08/2025. Somente consulta."
      />
      <section className="card">
        <form className="search-form" onSubmit={aplicarBusca}>
          <input
            type="search"
            placeholder="Nº do pedido, nº da OP ou local de entrega…"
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
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} pedidos</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Pedido</th>
                    <th>Data</th>
                    <th>Entrega</th>
                    <th>OP</th>
                    <th>Fornecedor</th>
                    <th className="num">Itens</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((p) => (
                    <tr key={p.id}>
                      <td className="mono">{p.codigo}</td>
                      <td>{formatarData(p.dataPedido)}</td>
                      <td>{formatarData(p.dataEntrega)}</td>
                      <td className="mono">{p.ordemProducaoCodigo ?? '—'}</td>
                      <td>{p.nomeFornecedor ?? (p.codFornecedor ? `#${p.codFornecedor}` : '—')}</td>
                      <td className="num">{p.qtdeItens}</td>
                      <td>
                        <Link to={`/compras/pedidos/${p.id}`} className="link">
                          Abrir
                        </Link>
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
