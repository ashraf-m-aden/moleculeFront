/** Jusqu'à 2 initiales majuscules depuis un nom complet (ex. "Pharmacien Titulaire" → "PT") — même logique reprise dans profil.component.ts et le châssis (avatar). */
export function initialesDe(nom: string | null | undefined): string {
  return (nom ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot[0]?.toUpperCase())
    .join('');
}
