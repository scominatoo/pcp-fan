import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { listarMateriaPrima } from '../../api/materia-prima';
import type { MateriaPrima } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';

export function MateriaPrimaPage() {
  const { can } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [busca, setBusca] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['materia-prima', page, busca],
    queryFn: () =>
      listarMateriaPrima({ page, limit: 20, search: busca || undefined }),
  });

  function aplicarBusca(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setBusca(search);
  }

  return (
    <>
      <PageHeader eyebrow="Cadastros" title="Matéria-prima" />

      <section className="card">
      <div className="toolbar">
        <h2>Listagem</h2>
        {can('materia_prima.criar') && (
          <Link to="/materia-prima/novo" className="btn btn-primary">
            Novo item
          </Link>
        )}
      </div>

      <form className="search-form" onSubmit={aplicarBusca}>
        <input
          type="search"
          placeholder="Buscar por código (ex.: P4500160, P45), descrição, qualidade ou desenho..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn">
          Buscar
        </button>
      </form>

      {isLoading && <p>Carregando...</p>}
      {isError && (
        <p className="erro">{(error as Error).message ?? 'Erro ao carregar'}</p>
      )}

      {data && (
        <>
          <p className="meta">
            {data.meta.total.toLocaleString('pt-BR')} itens cadastrados
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Descrição</th>
                  <th>Un.</th>
                  <th>Qualidade</th>
                  <th>Dureza</th>
                  <th>Esp. × Larg. (mm)</th>
                  <th className="num">Estoque</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((mp) => (
                  <tr key={mp.id}>
                    <td className="mono">{mp.codigo}</td>
                    <td>
                      {mp.descricao}
                      {mp.descricaoCompl1 && <div className="meta">{mp.descricaoCompl1}</div>}
                    </td>
                    <td>{mp.unidade ?? '—'}</td>
                    <td>{mp.qualidade ?? '—'}</td>
                    <td>{mp.dureza ?? '—'}</td>
                    <td className="mono">{dimensoes(mp)}</td>
                    <td className={`num${mp.quantidade != null && Number(mp.quantidade) < 0 ? ' erro' : ''}`}>
                      {mp.quantidade == null
                        ? '—'
                        : Number(mp.quantidade).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <Link to={`/materia-prima/${mp.id}`} className="link">
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </section>
    </>
  );
}

/** "0,40 × 63,000" — espessura × largura (e comprimento, quando houver) */
function dimensoes(mp: MateriaPrima) {
  const fmt = (v: string | number | null) =>
    v == null ? null : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const partes = [fmt(mp.espessura), fmt(mp.largura), fmt(mp.comprimento)].filter(Boolean);
  return partes.length ? partes.join(' × ') : '—';
}
