/** Permissão de cada relatório, a partir do slug da URL (op-abertas → relatorios.op_abertas). */
export function permissaoRelatorio(slug: string) {
  return `relatorios.${slug.replace(/-/g, '_')}`;
}

export const PERMISSOES_RELATORIOS = [
  'op-abertas',
  'op-baixadas',
  'producao-setor',
  'mp-estoque-critico',
  'programacao-sintetico',
  'compras-mp-programacao',
  'op-necessidade-mp',
  'op-por-desenho',
  'mp-compras',
  'desenhos-min-max',
  'desenhos-estoque',
  'etiquetas-gm',
  'posicao-compras',
  'mp-ultima-compra',
  'entradas-mp',
  'mapa-compras',
  'cotacao-compra',
  'requisicao-estoque',
  'entradas-estoque',
  'saidas-estoque',
].map(permissaoRelatorio);
