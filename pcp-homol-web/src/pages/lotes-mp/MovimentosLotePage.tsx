import { useQuery } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { relatorioMovimentosLote } from '../../api/lotes-mp';
import { PageHeader } from '../../components/PageHeader';
import { formatarData, formatarNumero } from '../../lib/formatar';

/** Relatório de saídas / retornos de MP por lote no período (PC1076 opções 3 e 4). */
export function MovimentosLotePage() {
  const [filtro, setFiltro] = useState({ tipo: 'B', inicio: '', fim: '' });
  const [aplicado, setAplicado] = useState(filtro);
  const rel = useQuery({ queryKey: ['lotes-mp-movimentos', aplicado], queryFn: () => relatorioMovimentosLote(aplicado) });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setAplicado(filtro);
  }
  const titulo = aplicado.tipo === 'R' ? 'Retornos de matéria-prima' : aplicado.tipo === 'B' ? 'Saídas de matéria-prima' : 'Saídas e retornos de matéria-prima';

  return (
    <>
      <PageHeader
        eyebrow="Almoxarifado"
        title={titulo}
        subtitle="Baixas e retornos de MP por lote NRMP no período (PC1076)."
        actions={
          <Link to="/lotes-mp" className="link">
            Voltar
          </Link>
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={onSubmit}>
          <select value={filtro.tipo} onChange={(e) => setFiltro((f) => ({ ...f, tipo: e.target.value }))} aria-label="Tipo">
            <option value="B">Saídas (baixas)</option>
            <option value="R">Retornos</option>
            <option value="">Os dois</option>
          </select>
          <input type="date" value={filtro.inicio} onChange={(e) => setFiltro((f) => ({ ...f, inicio: e.target.value }))} aria-label="De" />
          <input type="date" value={filtro.fim} onChange={(e) => setFiltro((f) => ({ ...f, fim: e.target.value }))} aria-label="Até" />
          <button type="submit" className="btn">
            Filtrar
          </button>
          <button type="button" className="btn" onClick={() => window.print()}>
            Imprimir
          </button>
        </form>
        {rel.isLoading && <p>Carregando...</p>}
        {rel.isError && <p className="erro">{(rel.error as Error).message}</p>}
        {rel.data && (
          <>
            <p className="meta">
              {rel.data.total.toLocaleString('pt-BR')} movimento(s) · total {formatarNumero(rel.data.quantidadeTotal, 2)}
              {rel.data.itens.length < rel.data.total && ` · mostrando os ${rel.data.itens.length} mais recentes`}
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Lote</th>
                    <th>Tipo</th>
                    <th>MP</th>
                    <th className="num">Quantidade</th>
                    <th>Documento</th>
                  </tr>
                </thead>
                <tbody>
                  {rel.data.itens.map((m) => (
                    <tr key={m.id}>
                      <td>{formatarData(m.data)}</td>
                      <td className="mono">
                        {m.loteId ? (
                          <Link to={`/lotes-mp/${m.loteId}`} className="link">
                            {m.lote}
                          </Link>
                        ) : (
                          <span title="Lote não existe mais no cadastro">{m.lote}</span>
                        )}
                      </td>
                      <td>{m.tipo === 'B' ? 'Baixa' : 'Retorno'}</td>
                      <td>
                        <span className="mono">{m.materiaPrimaCodigo}</span>
                        {m.materiaPrimaDescricao && <div className="meta">{m.materiaPrimaDescricao}</div>}
                      </td>
                      <td className="num">
                        {formatarNumero(m.quantidade, 2)} {m.unidade ?? ''}
                      </td>
                      <td className="mono">{m.documento ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </>
  );
}
