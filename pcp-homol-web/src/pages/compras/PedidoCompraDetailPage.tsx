import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { obterPedidoCompra, type PedidoCompraItem } from '../../api/compras';
import { PageHeader } from '../../components/PageHeader';
import { formatarData, formatarNumero } from '../../lib/formatar';

const codigoMp = (i: PedidoCompraItem) =>
  `${i.classeLetra}${String(i.classeNumero).padStart(2, '0')}${String(i.itemCodigo).padStart(5, '0')}`;

const valor = (v: string | number | null | undefined) => (v == null || v === '' ? '—' : String(v));

/** Detalhe somente leitura de um pedido de compra (PCPA41I). */
export function PedidoCompraDetailPage() {
  const { id } = useParams();
  const pedidoId = Number(id);
  const { data: p, isLoading, isError, error } = useQuery({
    queryKey: ['pedido-compra', pedidoId],
    queryFn: () => obterPedidoCompra(pedidoId),
    enabled: Number.isFinite(pedidoId) && pedidoId > 0,
  });

  if (isLoading) return <p>Carregando pedido…</p>;
  if (isError || !p) return <p className="erro">{(error as Error)?.message ?? 'Pedido não encontrado'}</p>;

  const itens = p.itens ?? [];
  const condicoes = [p.condicoes1, p.condicoes2, p.condicoes3].filter(Boolean).join(' / ');

  return (
    <>
      <PageHeader
        eyebrow="Compras"
        title={`Pedido de compra ${p.codigo}`}
        subtitle={`Emitido em ${formatarData(p.dataPedido)} · origem PCPA41I`}
        actions={
          <Link to="/compras/pedidos" className="link">
            Voltar à lista
          </Link>
        }
      />

      <section className="card">
        <h2>Cabeçalho</h2>
        <dl className="detail-grid">
          <dt>OP</dt>
          <dd className="mono">{valor(p.ordemProducaoCodigo)}</dd>
          <dt>Fornecedor</dt>
          <dd>
            {p.fornecedor ? (
              <Link to={`/compras/fornecedores/${p.fornecedor.id}`} className="link">
                {p.fornecedor.codigo} — {p.fornecedor.empresa}
              </Link>
            ) : (
              valor(p.nomeFornecedor ?? p.codFornecedor)
            )}
          </dd>
          <dt>Pedido no fornecedor</dt>
          <dd className="mono">{valor(p.pedidoFornecedor)}</dd>
          <dt>Requisição / liberação</dt>
          <dd>
            {formatarData(p.dataRequisicao)} / {formatarData(p.dataLiberacao)}
          </dd>
          <dt>Entrega</dt>
          <dd>{formatarData(p.dataEntrega)}</dd>
          <dt>Local de entrega</dt>
          <dd>{valor(p.localEntrega)}</dd>
          <dt>Cond. de entrega</dt>
          <dd>{valor(p.condEntrega)}</dd>
          <dt>Cliente</dt>
          <dd className="mono">{valor(p.clienteCodigo)}</dd>
          <dt>Depto / setor</dt>
          <dd>{[p.depto, p.setor].filter(Boolean).join(' / ') || '—'}</dd>
          <dt>Transportadora</dt>
          <dd>
            {p.transportadora
              ? `${p.transportadora.codigo} — ${p.transportadora.empresa}`
              : valor(p.transportadoraCodigo)}
          </dd>
          <dt>Condições de pagamento</dt>
          <dd>{condicoes || '—'}</dd>
          <dt>IPI / desconto / desp. financeiras (%)</dt>
          <dd>
            {formatarNumero(p.ipi, 2)} / {formatarNumero(p.desconto, 2)} /{' '}
            {formatarNumero(p.despesasFinanceiras, 2)}
          </dd>
          <dt>Frete</dt>
          <dd>{formatarNumero(p.frete, 2)}</dd>
        </dl>
      </section>

      <section className="card">
        <h2>Itens ({itens.length})</h2>
        {itens.length === 0 ? (
          <p className="muted">Sem itens.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>MP</th>
                  <th>Descrição</th>
                  <th className="num">Quantidade</th>
                  <th className="num">Preço</th>
                  <th className="num">Esp.</th>
                  <th className="num">Larg.</th>
                  <th className="num">Compr.</th>
                  <th>Qualidade</th>
                  <th>Dureza</th>
                  <th>Cond. ent.</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((i, k) => (
                  <tr key={k}>
                    <td className="mono">{codigoMp(i)}</td>
                    <td>{valor(i.descricao)}</td>
                    <td className="num">{formatarNumero(i.quantidade, 3)}</td>
                    <td className="num">{formatarNumero(i.preco)}</td>
                    <td className="num">{formatarNumero(i.espessura, 2)}</td>
                    <td className="num">{formatarNumero(i.largura, 3)}</td>
                    <td className="num">{valor(i.comprimento)}</td>
                    <td>{valor(i.qualidade)}</td>
                    <td>{valor(i.dureza)}</td>
                    <td>{valor(i.condEntrega)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {(p.mensagens.length > 0 || (p.notasFiscais?.length ?? 0) > 0) && (
        <section className="card">
          <h2>Mensagens e notas fiscais</h2>
          {p.mensagens.map((m, k) => (
            <p key={k}>{m || ' '}</p>
          ))}
          {p.notasFiscais && p.notasFiscais.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>NF do fornecedor</th>
                    <th>Peso líquido</th>
                    <th>Peso bruto</th>
                  </tr>
                </thead>
                <tbody>
                  {p.notasFiscais.map((n) => (
                    <tr key={n.ocorrencia}>
                      <td>{n.ocorrencia}</td>
                      <td className="mono">{valor(n.pdNfFornecedor)}</td>
                      <td className="mono">{valor(n.pdNfPesoLiq)}</td>
                      <td className="mono">{valor(n.pdNfPesoBruto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {p.versoesAnteriores.length > 0 && (
        <section className="card">
          <h2>Versões anteriores deste número ({p.versoesAnteriores.length})</h2>
          <p className="muted">
            O sistema antigo reaproveitava o número do pedido e gravava por cima do pedido antigo.
            Estas são as versões antigas encontradas no arquivo, só para consulta.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>OP</th>
                  <th>Fornecedor</th>
                  <th>Itens (MP × quantidade)</th>
                </tr>
              </thead>
              <tbody>
                {p.versoesAnteriores.map((v) => (
                  <tr key={v.id}>
                    <td>{formatarData(v.dataPedido)}</td>
                    <td className="mono">{valor(v.ordemProducaoCodigo)}</td>
                    <td>{valor(v.nomeFornecedor ?? v.codFornecedor)}</td>
                    <td className="mono">
                      {v.itens.map((i) => `${i.materiaPrima} × ${formatarNumero(i.quantidade, 3)}`).join(', ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
