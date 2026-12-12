/** Lit `?page=` de façon sûre (1 à 500). */
export function numeroPage(v: string | string[] | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n >= 1 && n <= 500 ? n : 1;
}
