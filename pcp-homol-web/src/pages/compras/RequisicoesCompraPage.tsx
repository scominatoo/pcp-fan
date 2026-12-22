import { useQuery } from '@tanstack/react-query';
import { listarRequisicoesCompra } from '../../api/compras';
import { PageHeader } from '../../components/PageHeader';
import { formatarData } from '../../lib/formatar';
import { ItensMp } from './ItensMp';

/** Requisições de compra do sistema antigo (PCPA34I/34M) — somente consulta. */
export function RequisicoesCompraPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['requisicoes-compra'],
    queryFn: listarRequisicoesCompra,
  });

  return (
    <>
      <PageHeader
        eyebrow="Compras"
        title="Requisições de compra"
        subtitle="Requisições de matéria-prima do sistema antigo (PCPA34I, 2010). Somente consulta."
      />
      <section className="card">
        {isLoading && <p>Carregando...</p>}
        {isError && <p className="erro">{(error as Error).message}</p>}
        {data && (
          <>
            <p className="meta">{data.length} requisições</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>Data</th>
                    <th>Entrega</th>
                    <th>Requisitante</th>
                    <th>Itens (MP × quantidade)</th>
                    <th>Observações</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">{r.codigo}</td>
                      <td>{formatarData(r.dataPedido)}</td>
                      <td>{formatarData(r.dataEntrega)}</td>
                      <td>{r.requisitante ?? '—'}</td>
                      <td>
                        <ItensMp itens={r.itens} />
                      </td>
                      <td>
                        {r.mensagens.length ? r.mensagens.map((m, k) => <div key={k}>{m}</div>) : '—'}
                      </td>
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
