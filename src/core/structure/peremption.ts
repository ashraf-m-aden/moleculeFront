// Paliers de surveillance de péremption — docs/metier-officine.md §7.3.
// Centralisé ici (plutôt que dupliqué dans lot-list et lot-detail) parce que
// les deux écrans doivent rester synchronisés sur les mêmes seuils. Purement
// informatif à l'affichage : rien ici ne modifie `Lot.statut`, qui reste géré
// séparément (aucune tâche planifiée ne le fait basculer automatiquement).

const SEUIL_A_ECOULER_JOURS = 90;
const SEUIL_A_RETIRER_JOURS = 30;

/** Jours restants avant péremption, ou `null` si le lot n'en porte pas (parapharmacie par ex.). Négatif si déjà périmé. */
export function joursAvantPeremption(datePeremption: string | null | undefined): number | null {
  if (!datePeremption) return null;
  const diff = new Date(datePeremption).getTime() - Date.now();
  return Math.floor(diff / 86400000);
}

/** Classe de badge informative sur la proximité de péremption — distincte du badge de `statut`. */
export function classeBadgePeremption(jours: number | null): string | null {
  if (jours === null) return null;
  if (jours <= SEUIL_A_RETIRER_JOURS) return 'badge--danger';
  if (jours <= SEUIL_A_ECOULER_JOURS) return 'badge--warning';
  return null;
}

/** Même paliers, déclinés pour le bandeau de péremption de lot-detail (3 états, jamais absent dès qu'une date existe). */
export function classeBandeauPeremption(jours: number | null): 'ok' | 'warning' | 'danger' | null {
  if (jours === null) return null;
  if (jours <= SEUIL_A_RETIRER_JOURS) return 'danger';
  if (jours <= SEUIL_A_ECOULER_JOURS) return 'warning';
  return 'ok';
}
