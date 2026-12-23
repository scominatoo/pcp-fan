import { Link } from 'react-router-dom';
import { listarLotesMp } from '../../api/lotes-mp';
import { useAuth } from '../../auth/AuthContext';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { formatarData, formatarNumero } from '../../lib/formatar';
import { useBuscaPaginada } from '../../lib/useBuscaPaginada';

/** Lotes de MP/componente — NRMP (PC1073). */
export function LotesMpPage() {
  const { can } = useAuth();
  const { data, isLoading, isError, error, search, setSearch, aplicarBusca, setPage } = useBuscaPaginada('lotes-mp', listarLotesMp);

  return (
    <>
      <PageHeader
        eyebrow="Almoxarifado"
        title="Lotes de MP (NRMP)"
        subtitle="Entrada do lote com fornecedor, nota e corrida (PC1073); baixa e retorno por lote na ficha (PC1076)."
        actions={
          <>
            <Link to="/lotes-mp/por-mp" className="btn">
              Consulta por MP
            </Link>
            <Link to="/lotes-mp/movimentos" className="btn">
              Saídas e retornos
            </Link>
            <Link to="/lotes-mp/emissao" className="btn">
              Emitir fichas
            </Link>
            {can('lotes_mp.criar') && (
              <Link to="/lotes-mp/novo" className="btn btn-primary">
                Novo lote
              </Link>
            )}
          </>
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={aplicarBusca}>
          <input
            type="search"
            placeholder="Lote (S-987), MP (P4500387), nota, corrida ou OF…"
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
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} lotes</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Lote</th>
                    <th>Entrada</th>
                    <th>MP</th>
                    <th>Fornecedor</th>
                    <th>Nota</th>
                    <th>Corrida</th>
                    <th className="num">Qtde.</th>
                    <th className="num">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((l) => (
                    <tr key={l.id}>
                      <td className="mono">
                        <Link to={`/lotes-mp/${l.id}`} className="link">
                          {l.codigo}
                        </Link>
                      </td>
                      <td>{formatarData(l.dataEntrada)}</td>
                      <td>
                        <span className="mono">{l.materiaPrimaCodigo ?? '—'}</span>
                        {l.materiaPrimaDescricao && <div className="meta">{l.materiaPrimaDescricao}</div>}
                      </td>
                      <td>{l.fornecedorNome ?? l.fornecedorCodigo ?? '—'}</td>
                      <td className="mono">
                        {l.nota ?? '—'}
                        {l.serie ? `/${l.serie}` : ''}
                      </td>
                      <td>{l.corrida ?? '—'}</td>
                      <td className="num">
                        {formatarNumero(l.quantidade, 3)} {l.unidade ?? ''}
                      </td>
                      <td className="num">{formatarNumero(l.saldo, 3)}</td>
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
