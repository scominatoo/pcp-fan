import { useQuery } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { relatorioTabela, type ColunaRelatorio } from '../../api/relatorios';
import { PageHeader } from '../../components/PageHeader';
import { formatarData, formatarNumero } from '../../lib/formatar';
import type { DefinicaoRelatorioTabela } from './relatoriosTabela';

function celula(c: ColunaRelatorio, linha: Record<string, unknown>) {
  const v = linha[c.campo];
  if (v == null || v === '') return c.tipo === 'numero' ? '' : '—';
  const texto =
    c.tipo === 'data' ? formatarData(String(v)) : c.tipo === 'numero' ? formatarNumero(Number(v), c.casas ?? 0) : String(v);
  const id = c.link ? linha[c.link.campoId] : null;
  return id != null ? (
    <Link to={`${c.link!.prefixo}${id}`} className="link">
      {texto}
    </Link>
  ) : (
    texto
  );
}

/** Tela genérica dos relatórios em tabela (colunas vêm da API). */
export function RelatorioTabelaPage({ def }: { def: DefinicaoRelatorioTabela }) {
  const inicial = Object.fromEntries(def.filtros.map((f) => [f.nome, f.padrao ?? '']));
  const [valores, setValores] = useState<Record<string, string>>(inicial);
  const faltaObrigatorio = (v: Record<string, string>) => def.filtros.some((f) => f.obrigatorio && !v[f.nome]);
  const [aplicado, setAplicado] = useState<Record<string, string> | null>(faltaObrigatorio(inicial) ? null : inicial);

  const rel = useQuery({
    queryKey: ['relatorio-tabela', def.slug, aplicado],
    queryFn: () => relatorioTabela(def.slug, aplicado!),
    enabled: aplicado != null,
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setAplicado({ ...valores });
  }
  const set = (nome: string, valor: string) => setValores((v) => ({ ...v, [nome]: valor }));
  const r = rel.data;
  const colunaTotal = (campo: string) => r?.colunas.findIndex((c) => c.campo === campo) ?? -1;

  return (
    <>
      <PageHeader
        eyebrow={`Relatório · ${def.referencia}`}
        title={def.titulo}
        subtitle={def.descricao}
        actions={
          <>
            <Link to="/relatorios" className="btn btn-sm">
              Voltar
            </Link>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()} disabled={!r}>
              Imprimir
            </button>
          </>
        }
      />
      <section className="card">
        <form className="search-form" onSubmit={onSubmit}>
          {def.filtros.map((f) =>
            f.tipo === 'checkbox' ? (
              <label key={f.nome} className="checkbox-inline">
                <input type="checkbox" checked={valores[f.nome] === 'true'} onChange={(e) => set(f.nome, e.target.checked ? 'true' : '')} />{' '}
                {f.rotulo}
              </label>
            ) : f.tipo === 'select' ? (
              <select key={f.nome} value={valores[f.nome]} onChange={(e) => set(f.nome, e.target.value)} aria-label={f.rotulo}>
                {f.opcoes?.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.rotulo}
                  </option>
                ))}
              </select>
            ) : (
              <input
                key={f.nome}
                type={f.tipo === 'data' ? 'date' : f.tipo === 'numero' ? 'number' : 'text'}
                placeholder={f.rotulo}
                title={f.rotulo}
                aria-label={f.rotulo}
                maxLength={f.maxLength}
                required={f.obrigatorio}
                value={valores[f.nome]}
                onChange={(e) => set(f.nome, e.target.value)}
              />
            ),
          )}
          <button type="submit" className="btn">
            Gerar
          </button>
        </form>

        {aplicado == null && <p className="muted">Preencha os filtros e clique em Gerar.</p>}
        {rel.isLoading && <p>Carregando...</p>}
        {rel.isError && <p className="erro">{(rel.error as Error).message}</p>}
        {r && (
          <>
            <p className="meta">
              {r.itens.length.toLocaleString('pt-BR')} linha(s)
              {def.totais &&
                r.totais &&
                Object.entries(def.totais)
                  .filter(([k]) => r.totais![k] != null)
                  .map(([k, rotulo]) => ` · ${rotulo}: ${formatarNumero(r.totais![k], Number.isInteger(r.totais![k]) ? 0 : 3)}`)
                  .join('')}
            </p>
            {r.aviso && <p className="muted">{r.aviso}</p>}
            {r.itens.length === 0 ? (
              <p className="muted">Nada encontrado com esses filtros.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {r.colunas.map((c) => (
                        <th key={c.campo} className={c.tipo === 'numero' ? 'num' : undefined}>
                          {c.rotulo}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {r.itens.map((linha, i) => (
                      <tr key={i}>
                        {r.colunas.map((c) => (
                          <td key={c.campo} className={c.tipo === 'numero' ? 'num' : c.tipo === 'mono' ? 'mono' : undefined}>
                            {celula(c, linha)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  {r.totais && Object.keys(r.totais).some((k) => colunaTotal(k) >= 0) && (
                    <tfoot>
                      <tr>
                        {r.colunas.map((c, i) => (
                          <td key={c.campo} className={c.tipo === 'numero' ? 'num' : undefined}>
                            {i === 0 ? <strong>Total</strong> : r.totais![c.campo] != null ? <strong>{formatarNumero(r.totais![c.campo], c.casas ?? 0)}</strong> : ''}
                          </td>
                        ))}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
