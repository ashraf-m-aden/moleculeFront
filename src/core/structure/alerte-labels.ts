// Libellés + badges pour TypeAlerte/CriticiteAlerte/StatutAlerte — même
// pattern que commande-fournisseur-labels.ts (Record qui force une erreur de
// compilation si une valeur est ajoutée sans son libellé), même précédent
// déjà établi : ces libellés-ci restent en français en dur plutôt que via
// i18n, cohérent avec STATUT_COMMANDE_LABELS/STATUT_LOT_LABELS existants.

import { TypeAlerte, CriticiteAlerte, StatutAlerte } from 'core/types/Alerte';

export const TYPE_ALERTE_LABELS: Record<TypeAlerte, string> = {
  rupture: 'Rupture de stock',
  sous_seuil: 'Sous le seuil',
  peremption_proche: 'Péremption proche',
  lot_perime: 'Lot périmé en stock',
  ecart_inventaire: "Écart d'inventaire",
  ecart_caisse: 'Écart de caisse',
  session_non_fermee: 'Session de caisse non fermée',
  commande_retard: 'Commande en retard',
};

export const CRITICITE_ALERTE_LABELS: Record<CriticiteAlerte, string> = {
  basse: 'Basse',
  moyenne: 'Moyenne',
  haute: 'Haute',
  critique: 'Critique',
};

/** Classe de badge (voir _shared-ui.scss) associée à chaque criticité. */
export const CRITICITE_ALERTE_BADGE: Record<CriticiteAlerte, string> = {
  basse: 'badge--muted',
  moyenne: 'badge--warning',
  haute: 'badge--danger',
  critique: 'badge--danger',
};

export const STATUT_ALERTE_LABELS: Record<StatutAlerte, string> = {
  nouvelle: 'Nouvelle',
  vue: 'Vue',
  traitee: 'Traitée',
  ignoree: 'Ignorée',
};

export const STATUT_ALERTE_BADGE: Record<StatutAlerte, string> = {
  nouvelle: 'badge--danger',
  vue: 'badge--info',
  traitee: 'badge--success',
  ignoree: 'badge--muted',
};

export const TYPE_ALERTE_OPTIONS = (Object.entries(TYPE_ALERTE_LABELS) as [TypeAlerte, string][]).map(([value, label]) => ({
  value,
  label,
}));

export const CRITICITE_ALERTE_OPTIONS = (Object.entries(CRITICITE_ALERTE_LABELS) as [CriticiteAlerte, string][]).map(
  ([value, label]) => ({ value, label }),
);

export const STATUT_ALERTE_OPTIONS = (Object.entries(STATUT_ALERTE_LABELS) as [StatutAlerte, string][]).map(([value, label]) => ({
  value,
  label,
}));
