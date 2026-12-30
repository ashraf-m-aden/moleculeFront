/** Date locale au format `yyyy-MM-dd` (celui d'un `<input type="date">`), `joursAvant` jours avant aujourd'hui. */
export function jourLocal(joursAvant = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - joursAvant);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
