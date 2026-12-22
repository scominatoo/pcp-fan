import { Link } from 'react-router-dom';
import { listarFornecedores } from '../../api/compras';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { useBuscaPaginada } from '../../lib/useBuscaPaginada';

/** Fornecedores migrados do PCPA05I (PC1005) — somente consulta. */
export function FornecedoresPage() {
  const { data, isLoading, isError, error, search, setSearch, aplicarBusca, setPage } =
    useBuscaPaginada('fornecedores', listarFornecedores);

  return (
    <>
      <PageHeader
        eyebrow="Compras"
        title="Fornecedores"
        subtitle="Cadastro de fornecedores do sistema antigo (PCPA05I). Somente consulta."
      />
      <section className="card">
        <form className="search-form" onSubmit={aplicarBusca}>
          <input
            type="search"
            placeholder="Código, nome, CNPJ ou cidade…"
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
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} fornecedores</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Empresa</th>
                    <th>CNPJ</th>
                    <th>Cidade / UF</th>
                    <th>Telefone</th>
                    <th>Contato</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((f) => (
                    <tr key={f.id}>
                      <td className="mono">{f.codigo ?? '—'}</td>
                      <td>
                        {f.empresa ?? '—'}
                        {f.sufixo && <div className="meta">{f.sufixo}</div>}
                      </td>
                      <td className="mono">{f.cgc ?? '—'}</td>
                      <td>{[f.cidade, f.estado].filter(Boolean).join(' / ') || '—'}</td>
                      <td>{[f.ddd ? `(${f.ddd})` : null, f.fone1].filter(Boolean).join(' ') || '—'}</td>
                      <td>{f.contato1 ?? '—'}</td>
                      <td>
                        <Link to={`/compras/fornecedores/${f.id}`} className="link">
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
