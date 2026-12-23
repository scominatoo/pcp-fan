import { useQuery } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarLotesMp, relatorioMovimentosLote } from '../../api/lotes-mp';
import { PageHeader } from '../../components/PageHeader';
import { formatarData, formatarNumero } from '../../lib/formatar';

/** PC1085 — consulta de MP por lote: lotes em aberto (com saldo) ou baixas da MP. */
export function ConsultaMpPorLotePage() {
  const [mp, setMp] = useState('');
  const [opcao, setOpcao] = useState<'aberto' | 'baixado'>('aberto');
  const [aplicado, setAplicado] = useState<{ mp: string; opcao: 'aberto' | 'baixado' } | null>(null);

  const abertos = useQuery({
    queryKey: ['lotes-mp-aberto', aplicado?.mp],
    queryFn: () => listarLotesMp({ mp: aplicado!.mp, comSaldo: 'true', limit: 100 }),
    enabled: aplicado?.opcao === 'aberto',
  });
  const baixas = useQuery({
    queryKey: ['lotes-mp-baixas', aplicado?.mp],
    queryFn: () => relatorioMovimentosLote({ mp: aplicado!.mp, tipo: 'B', limit: 2000 }),
    enabled: aplicado?.opcao === 'baixado',
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setAplicado({ mp: mp.trim().toUpperCase(), opcao });
  }
  const consulta = aplicado?.opcao === 'baixado' ? baixas : abertos;

  return (
    <>
      <PageHeader
        eyebrow="Almoxarifado"
        title="Consulta de MP por lote"
        subtitle="Lotes da MP que ainda têm saldo, ou as baixas da MP por lote (PC1085)."
        actions={
          <Link to="/lotes-mp" className="link">
            Voltar
          </Link>
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={onSubmit}>
          <input type="text" maxLength={8} placeholder="MP (ex.: P4500387)" value={mp} onChange={(e) => setMp(e.target.value.toUpperCase())} required aria-label="MP" />
          <select value={opcao} onChange={(e) => setOpcao(e.target.value as 'aberto' | 'baixado')} aria-label="Opção">
            <option value="aberto">Lotes em aberto (com saldo)</option>
            <option value="baixado">Baixas da MP</option>
          </select>
          <button type="submit" className="btn">
            Consultar
          </button>
        </form>
        {consulta.isLoading && <p>Carregando...</p>}
        {consulta.isError && <p className="erro">{(consulta.error as Error).message}</p>}

        {aplicado?.opcao === 'aberto' && abertos.data && (
          <>
            <p className="meta">
              {abertos.data.meta.total} lote(s) com saldo · saldo total {formatarNumero(abertos.data.saldoTotal ?? 0, 3)}
              {abertos.data.data[0]?.materiaPrimaDescricao ? ` · ${abertos.data.data[0].materiaPrimaDescricao}` : ''}
              {abertos.data.meta.total > abertos.data.data.length && ` · mostrando os ${abertos.data.data.length} mais recentes`}
            </p>
            {abertos.data.data.length === 0 ? (
              <p className="muted">Nenhum lote desta MP com saldo.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Lote</th>
                      <th>Entrada</th>
                      <th>Fornecedor</th>
                      <th>Nota</th>
                      <th>Corrida</th>
                      <th className="num">Qtde.</th>
                      <th className="num">Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {abertos.data.data.map((l) => (
                      <tr key={l.id}>
                        <td className="mono">
                          <Link to={`/lotes-mp/${l.id}`} className="link">
                            {l.codigo}
                          </Link>
                        </td>
                        <td>{formatarData(l.dataEntrada)}</td>
                        <td>{l.fornecedorNome ?? l.fornecedorCodigo ?? '—'}</td>
                        <td className="mono">{l.nota ?? '—'}</td>
                        <td>{l.corrida ?? '—'}</td>
                        <td className="num">{formatarNumero(l.quantidade, 3)}</td>
                        <td className="num">{formatarNumero(l.saldo, 3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {aplicado?.opcao === 'baixado' && baixas.data && (
          <>
            <p className="meta">
              {baixas.data.total} baixa(s) · total {formatarNumero(baixas.data.quantidadeTotal, 2)}
              {baixas.data.itens.length < baixas.data.total && ` · mostrando as ${baixas.data.itens.length} mais recentes`}
            </p>
            {baixas.data.itens.length === 0 ? (
              <p className="muted">Nenhuma baixa por lote desta MP.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Lote</th>
                      <th>Corrida</th>
                      <th className="num">Quantidade</th>
                      <th>Documento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {baixas.data.itens.map((m) => (
                      <tr key={m.id}>
                        <td>{formatarData(m.data)}</td>
                        <td className="mono">
                          {m.loteId ? (
                            <Link to={`/lotes-mp/${m.loteId}`} className="link">
                              {m.lote}
                            </Link>
                          ) : (
                            m.lote
                          )}
                        </td>
                        <td>{m.corrida ?? '—'}</td>
                        <td className="num">{formatarNumero(m.quantidade, 2)}</td>
                        <td className="mono">{m.documento ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
