import type { ItemMpLegado } from '../../api/compras';
import { formatarNumero } from '../../lib/formatar';

/** Lista compacta de itens de MP (código × quantidade @ preço). */
export function ItensMp({ itens }: { itens: ItemMpLegado[] }) {
  if (!itens.length) return <>—</>;
  return (
    <>
      {itens.map((i, k) => (
        <div key={k} className="mono">
          {i.materiaPrima} × {formatarNumero(i.quantidade, 3)}
          {i.preco ? ` @ ${formatarNumero(i.preco)}` : ''}
          {i.descricao ? ` — ${i.descricao}` : ''}
        </div>
      ))}
    </>
  );
}
