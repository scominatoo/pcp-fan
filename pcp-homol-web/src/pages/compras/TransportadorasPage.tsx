import { listarTransportadoras } from '../../api/compras';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { useBuscaPaginada } from '../../lib/useBuscaPaginada';

/** Transportadoras migradas do PCPA17I — somente consulta. */
export function TransportadorasPage() {
  const { data, isLoading, isError, error, search, setSearch, aplicarBusca, setPage } =
    useBuscaPaginada('transportadoras', listarTransportadoras);

  return (
    <>
      <PageHeader
        eyebrow="Compras"
        title="Transportadoras"
        subtitle="Cadastro de transportadoras do sistema antigo (PCPA17I). Somente consulta."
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
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} transportadoras</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Empresa</th>
                    <th>Tipo</th>
                    <th>CNPJ</th>
                    <th>Endereço</th>
                    <th>Cidade / UF</th>
                    <th>Telefone</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((t) => (
                    <tr key={t.id}>
                      <td className="mono">{t.codigo ?? '—'}</td>
                      <td>
                        {t.empresa ?? '—'}
                        {t.sufixo && <div className="meta">{t.sufixo}</div>}
                      </td>
                      <td>{t.tipo ?? '—'}</td>
                      <td className="mono">{t.cgc ?? '—'}</td>
                      <td>{[t.endereco, t.bairro].filter(Boolean).join(' — ') || '—'}</td>
                      <td>{[t.cidade, t.estado].filter(Boolean).join(' / ') || '—'}</td>
                      <td>
                        {[t.ddd ? `(${t.ddd})` : null, [t.fone1, t.fone2].filter(Boolean).join(' · ')]
                          .filter(Boolean)
                          .join(' ') || '—'}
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
