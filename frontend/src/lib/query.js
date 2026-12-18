/** { a: 1, b: '', c: null } -> '?a=1' (nilai kosong dibuang). Tanpa parameter -> ''. */
export function toQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}
