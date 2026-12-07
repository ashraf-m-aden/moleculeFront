// Libellés + badge par statut de StatutCommandeFournisseur — même pattern que
// produit-labels.ts (Record qui force une erreur de compilation si un statut
// est ajouté sans son libellé).

import { StatutCommandeFournisseur } from 'core/types/CommandeFournisseur';

export const STATUT_COMMANDE_LABELS: Record<StatutCommandeFournisseur, string> = {
  brouillon: 'Brouillon',
  envoyee: 'Envoyée',
  partiellement_livree: 'Partiellement livrée',
  livree: 'Livrée',
  soldee: 'Soldée',
  annulee: 'Annulée',
};

/** Classe de badge (voir _shared-ui.scss) associée à chaque statut. */
export const STATUT_COMMANDE_BADGE: Record<StatutCommandeFournisseur, string> = {
  brouillon: 'badge--muted',
  envoyee: 'badge--info',
  partiellement_livree: 'badge--warning',
  livree: 'badge--success',
  soldee: 'badge--muted',
  annulee: 'badge--danger',
};

export const STATUT_COMMANDE_OPTIONS = (Object.entries(STATUT_COMMANDE_LABELS) as [StatutCommandeFournisseur, string][]).map(
  ([value, label]) => ({ value, label }),
);
