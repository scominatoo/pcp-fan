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
/**
 * Data dd/mm/aaaa. Datas "só dia" (migradas do legado ou digitadas) chegam como meia-noite UTC
 * e são lidas pelo texto, sem fuso — senão no horário de Brasília apareceriam um dia antes.
 * Instantes de verdade (ex.: "agora" ao gravar) são mostrados no fuso local.
 */
export function formatarData(iso: string | null | undefined) {
  if (!iso) return '—';
  if (iso.length > 10 && !/T00:00:00(\.0+)?Z$/.test(iso)) {
    const dt = new Date(iso);
    if (!Number.isNaN(dt.getTime())) return dt.toLocaleDateString('pt-BR');
  }
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}
