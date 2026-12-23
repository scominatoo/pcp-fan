import { useQuery } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { relatorioStatusFerramentas, type LinhaRelatorioStatus } from '../../api/ferramentas';
import { PageHeader } from '../../components/PageHeader';
import { TabelaLancamentos } from './StatusFerramenta';

/** Relatório de status de ferramentas no período (PC1131, opção 2). */
export function RelatorioStatusPage() {
  const [filtro, setFiltro] = useState({ fabrica: '', inicio: '', fim: '' });
  const [aplicado, setAplicado] = useState(filtro);
  const rel = useQuery({ queryKey: ['ferramentas-status-relatorio', aplicado], queryFn: () => relatorioStatusFerramentas(aplicado) });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setAplicado(filtro);
  }
  const ferr = (l: LinhaRelatorioStatus) => {
    const nome = `${l.ferramenta.fabrica} ${l.ferramenta.numero} ${String(l.ferramenta.matricula).padStart(2, '0')}`;
    return (
      <>
        {l.ferramenta.id ? (
          <Link to={`/ferramentas/${l.ferramenta.id}`} className="link mono">
            {nome}
          </Link>
        ) : (
          <span className="mono">{nome}</span>
        )}
        {l.ferramenta.descricao && <div className="meta">{l.ferramenta.descricao}</div>}
      </>
    );
  };

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Status de ferramentas"
        subtitle="Lançamentos de status (pronto montado, pronto prateleira, manutenção) no período (PC1131). O lançamento é feito na ficha da ferramenta."
        actions={
          <Link to="/ferramentas" className="link">
            Voltar
          </Link>
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={onSubmit}>
          <input
            type="text"
            maxLength={1}
            placeholder="Fábrica"
            value={filtro.fabrica}
            onChange={(e) => setFiltro((f) => ({ ...f, fabrica: e.target.value.toUpperCase() }))}
            aria-label="Fábrica"
          />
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
            <p className="meta">{rel.data.length} lançamento(s)</p>
            {rel.data.length > 0 && <TabelaLancamentos linhas={rel.data} colunaFerramenta={(l) => ferr(l as LinhaRelatorioStatus)} />}
          </>
        )}
      </section>
    </>
  );
}
