/** Helpers de formulário/exibição compartilhados pelos cadastros. */

/** Input vazio → null; aceita vírgula decimal. */
export const numero = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));
export const texto = (s: string) => (s.trim() === '' ? null : s.trim());

export function formatarNumero(v: string | number | null | undefined, casas?: number) {
  if (v == null || v === '') return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return n.toLocaleString(
    'pt-BR',
    casas != null ? { minimumFractionDigits: casas, maximumFractionDigits: casas } : undefined,
  );
}

/** yyyy-mm-dd → dd/mm/aaaa */
export function formatarData(iso: string | null | undefined) {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}
