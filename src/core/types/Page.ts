/** Résultat paginé générique — `total` vient de l'en-tête `X-Total-Count` (voir les routes backend concernées), jamais recalculé côté client. */
export interface Page<T> {
  items: T[];
  total: number;
}
