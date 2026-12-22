import { listarEntradasMp } from '../../api/compras';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { formatarData } from '../../lib/formatar';
import { useBuscaPaginada } from '../../lib/useBuscaPaginada';
import { ItensMp } from './ItensMp';

/** Entradas de MP por pedido (PCPA53I, PC1038) — somente consulta. */
export function EntradasMpPage() {
  const { data, isLoading, isError, error, search, setSearch, aplicarBusca, setPage } =
    useBuscaPaginada('entradas-mp', listarEntradasMp);

  return (
    <>
      <PageHeader
        eyebrow="Compras"
        title="Entradas de matéria-prima"
        subtitle="Pedidos de entrada de MP do sistema antigo (PCPA53I, 2010–2016), com fornecedor e preço. Somente consulta."
      />
      <section className="card">
        <form className="search-form" onSubmit={aplicarBusca}>
          <input
            type="search"
            placeholder="Nº do pedido, código do fornecedor ou requisitante…"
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
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} entradas</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>Data</th>
                    <th>Fornecedor</th>
                    <th>Requisitante</th>
                    <th>Itens (MP × quantidade @ preço)</th>
                    <th>Observações</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((e) => (
                    <tr key={e.id}>
                      <td className="mono">{e.codigo ?? '—'}</td>
                      <td>{formatarData(e.dataPedido)}</td>
                      <td>
                        {e.fornecedor ?? (e.codFornecedor ? `#${e.codFornecedor}` : '—')}
                        {e.fornecedor && <div className="meta">cód. {e.codFornecedor}</div>}
                      </td>
                      <td>{e.requisitante ?? '—'}</td>
                      <td>
                        <ItensMp itens={e.itens} />
                      </td>
                      <td>
                        {e.mensagens.length ? e.mensagens.map((m, k) => <div key={k}>{m}</div>) : '—'}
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
