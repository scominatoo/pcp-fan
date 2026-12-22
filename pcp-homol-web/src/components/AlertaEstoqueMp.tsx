import { Link } from 'react-router-dom';
import type { EstoqueMp } from '../api/ordens-producao';

export type LinhaAlertaEstoque = EstoqueMp & {
  necessidade: number | null;
  /** quanto falta comprar (necessidade − estoque); 0 = estoque cobre */
  falta: number | null;
};

/**
 * Alerta informativo do PC1028 (MOSTRA-PROCESSO): para cada MP do processo,
 * necessidade = qtde da OP × peso bruto por peça (3 casas, WQTDE-CONSULTA 9(06)V999).
 * Se passa do estoque (MP-QUANTIDADE) → "processar a requisição de compra" pela diferença;
 * senão → "processar a baixa da MP". Não bloqueia nada, como no legado.
 */
export function calcularAlertaEstoque(itens: EstoqueMp[], quantidadeOp: number): LinhaAlertaEstoque[] {
  return itens.map((m) => {
    if (m.peso == null || !(quantidadeOp > 0)) return { ...m, necessidade: null, falta: null };
    const necessidade = Math.round(quantidadeOp * m.peso * 1000) / 1000;
    const estoque = m.estoque ?? 0;
    const falta = necessidade > estoque ? Math.round((necessidade - estoque) * 1000) / 1000 : 0;
    return { ...m, necessidade, falta };
  });
}

const num = (v: number | null, casas = 3) =>
  v == null ? '—' : v.toLocaleString('pt-BR', { maximumFractionDigits: casas });

export function AlertaEstoqueMp({ itens, quantidade }: { itens: EstoqueMp[]; quantidade: number }) {
  if (!itens.length) return null;
  const linhas = calcularAlertaEstoque(itens, quantidade);
  const comprar = linhas.filter((l) => (l.falta ?? 0) > 0).length;

  return (
    <div className="alerta-estoque" role="status">
      <h4>
        Estoque de matéria-prima{' '}
        {comprar > 0 ? (
          <span className="badge badge-warning">{comprar === 1 ? '1 MP para comprar' : `${comprar} MPs para comprar`}</span>
        ) : (
          linhas.some((l) => l.necessidade != null) && <span className="badge badge-success">estoque cobre</span>
        )}
      </h4>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>MP</th>
              <th>Descrição</th>
              <th className="num">Necessidade</th>
              <th className="num">Estoque</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.codigo}>
                <td className="mono">
                  {l.materiaPrimaId ? (
                    <Link to={`/materia-prima/${l.materiaPrimaId}`} className="link">
                      {l.codigo}
                    </Link>
                  ) : (
                    l.codigo
                  )}
                </td>
                <td>{l.descricao ?? <span className="muted">não cadastrada</span>}</td>
                <td className="num">
                  {num(l.necessidade)} {l.necessidade != null && l.unidade}
                </td>
                <td className="num">
                  {num(l.estoque, 2)} {l.estoque != null && l.unidade}
                </td>
                <td>
                  {l.necessidade == null ? (
                    <span className="muted">sem peso no processo</span>
                  ) : (l.falta ?? 0) > 0 ? (
                    <strong>
                      Processar requisição de compra: {num(l.falta)} {l.unidade}
                    </strong>
                  ) : (
                    'Processar a baixa da MP'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">Só informativo, como no sistema antigo: não impede a OP.</p>
    </div>
  );
}
