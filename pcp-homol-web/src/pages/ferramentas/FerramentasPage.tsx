import { useQuery } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarFerramentas } from '../../api/ferramentas';
import { useAuth } from '../../auth/AuthContext';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';

/** Ferramentas (PCPA129I) — listagem por fábrica, como o relatório PC1130. */
export function FerramentasPage() {
  const { can } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [busca, setBusca] = useState('');
  const [fabrica, setFabrica] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['ferramentas', page, busca, fabrica],
    queryFn: () => listarFerramentas({ page, limit: 20, search: busca || undefined, fabrica: fabrica || undefined }),
  });

  function aplicarBusca(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setBusca(search.trim());
  }

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Ferramentas"
        subtitle="Ferramentas e dispositivos (PC1129 / PC1130): MPs e grupos de equipamento em que trabalham."
        actions={
          <>
            <Link to="/ferramentas/status" className="btn">
              Status de ferramentas
            </Link>
            {can('ferramentas.criar') && (
              <Link to="/ferramentas/novo" className="btn btn-primary">
                Nova ferramenta
              </Link>
            )}
          </>
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={aplicarBusca}>
          <select
            value={fabrica}
            onChange={(e) => {
              setPage(1);
              setFabrica(e.target.value);
            }}
            aria-label="Fábrica"
          >
            <option value="">Todas as fábricas</option>
            {data?.fabricas.map((f) => (
              <option key={f.fabrica} value={f.fabrica}>
                {f.fabrica} ({f.total.toLocaleString('pt-BR')})
              </option>
            ))}
          </select>
          <input
            type="search"
            placeholder="Número, descrição ou sufixo…"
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
            <p className="meta">{data.meta.total.toLocaleString('pt-BR')} ferramentas</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ferramenta</th>
                    <th>Descrição</th>
                    <th className="num">Cavid.</th>
                    <th>Sufixo</th>
                    <th>Check-list</th>
                    <th>Equipamentos</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((f) => (
                    <tr key={f.id}>
                      <td className="mono">
                        <Link to={`/ferramentas/${f.id}`} className="link">
                          {f.fabrica} {f.numero} {String(f.matricula).padStart(2, '0')}
                        </Link>
                      </td>
                      <td>{f.descricao ?? '—'}</td>
                      <td className="num">{f.cavidade || '—'}</td>
                      <td>{f.sufixo ?? '—'}</td>
                      <td>{f.checkList ?? '—'}</td>
                      <td>{f.gruposEquipamento.length ? f.gruposEquipamento.join(', ') : '—'}</td>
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
