import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { previaZerarEstoque, zerarEstoqueDesenhos, type PreviaZerarEstoque } from '../../api/cadastros-apoio';
import { PageHeader } from '../../components/PageHeader';
import { formatarData, formatarNumero } from '../../lib/formatar';

/** CSV (separador ;) com os valores atuais, para guardar antes de zerar. */
function baixarCsv(itens: PreviaZerarEstoque['itens']) {
  const esc = (v: string | null) => `"${(v ?? '').replace(/"/g, '""')}"`;
  const linhas = [
    'desenho;descricao;unidade;estoque;ultima_entrada;ultima_saida',
    ...itens.map((i) =>
      [
        esc(i.desenhoCliente),
        esc(i.descricao),
        esc(i.unidade),
        (i.qtdeEstoque ?? '').replace('.', ','),
        i.dataUltimaEntrada ? formatarData(i.dataUltimaEntrada) : '',
        i.dataUltimaSaida ? formatarData(i.dataUltimaSaida) : '',
      ].join(';'),
    ),
  ];
  const blob = new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `estoque-desenhos-antes-de-zerar-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Zeramento do estoque de produtos (PC1055, ESTOQUE 090). */
export function ZerarEstoquePage() {
  const queryClient = useQueryClient();
  const previa = useQuery({ queryKey: ['zerar-estoque-previa'], queryFn: previaZerarEstoque });
  const [baixou, setBaixou] = useState(false);
  const [texto, setTexto] = useState('');

  const zerar = useMutation({
    mutationFn: zerarEstoqueDesenhos,
    onSuccess: () => {
      setTexto('');
      setBaixou(false);
      queryClient.invalidateQueries({ queryKey: ['zerar-estoque-previa'] });
      queryClient.invalidateQueries({ queryKey: ['desenhos-cliente'] });
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (texto === 'ZERAR') zerar.mutate();
  }

  const p = previa.data;
  return (
    <>
      <PageHeader
        eyebrow="Estoque"
        title="Zerar estoque dos desenhos"
        subtitle="Zera o estoque e as datas de última entrada e saída de TODOS os desenhos do cliente, como o PC1055 (ESTOQUE 090). Não tem volta."
        actions={
          <Link to="/desenhos-cliente" className="link">
            Voltar
          </Link>
        }
      />
      <section className="card">
        {previa.isLoading && <p>Carregando...</p>}
        {previa.isError && <p className="erro">{(previa.error as Error).message}</p>}
        {zerar.isSuccess && (
          <p className="badge badge-success">Estoque zerado em {zerar.data.alterados.toLocaleString('pt-BR')} desenho(s).</p>
        )}

        {p && p.afetados === 0 && <p>Nenhum desenho com estoque ou datas para zerar.</p>}
        {p && p.afetados > 0 && (
          <>
            <p>
              <strong>{p.afetados.toLocaleString('pt-BR')}</strong> de {p.total.toLocaleString('pt-BR')} desenhos têm estoque
              ou datas de última entrada/saída e serão zerados.
            </p>

            <h3>1. Guardar os valores atuais</h3>
            <p className="muted">Baixe a planilha antes de zerar. Depois do zeramento não há como recuperar os valores.</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                baixarCsv(p.itens);
                setBaixou(true);
              }}
            >
              Baixar planilha (CSV)
            </button>

            <h3>2. Confirmar</h3>
            <form className="search-form" onSubmit={onSubmit}>
              <input
                type="text"
                placeholder='Digite ZERAR para confirmar'
                value={texto}
                onChange={(e) => setTexto(e.target.value.toUpperCase())}
                aria-label="Confirmação"
              />
              <button type="submit" className="btn btn-danger" disabled={texto !== 'ZERAR' || !baixou || zerar.isPending}>
                {zerar.isPending ? 'Zerando...' : `Zerar estoque de ${p.afetados.toLocaleString('pt-BR')} desenhos`}
              </button>
            </form>
            {!baixou && <p className="muted">O botão libera depois de baixar a planilha.</p>}
            {zerar.isError && <p className="erro">{(zerar.error as Error).message}</p>}

            <h3>Desenhos afetados</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Desenho</th>
                    <th>Descrição</th>
                    <th className="num">Estoque</th>
                    <th>Últ. entrada</th>
                    <th>Últ. saída</th>
                  </tr>
                </thead>
                <tbody>
                  {p.itens.slice(0, 200).map((i) => (
                    <tr key={i.desenhoCliente}>
                      <td className="mono">{i.desenhoCliente}</td>
                      <td>{i.descricao ?? '—'}</td>
                      <td className="num">
                        {formatarNumero(i.qtdeEstoque, 3)} {i.unidade ?? ''}
                      </td>
                      <td>{formatarData(i.dataUltimaEntrada)}</td>
                      <td>{formatarData(i.dataUltimaSaida)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {p.itens.length > 200 && <p className="meta">Mostrando 200 de {p.itens.length}; a planilha tem todos.</p>}
          </>
        )}
      </section>
    </>
  );
}
