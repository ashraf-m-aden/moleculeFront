// Libellés + badge par statut de StatutLot — même pattern que
// commande-fournisseur-labels.ts (Record qui force une erreur de
// compilation si un statut est ajouté sans son libellé).

import { StatutLot } from 'core/types/Lot';

export const STATUT_LOT_LABELS: Record<StatutLot, string> = {
  actif: 'Actif',
  quarantaine: 'Quarantaine',
  perime: 'Périmé',
  bloque: 'Bloqué',
  detruit: 'Détruit',
  retourne: 'Retourné',
};

/** Classe de badge (voir _shared-ui.scss) associée à chaque statut. */
export const STATUT_LOT_BADGE: Record<StatutLot, string> = {
  actif: 'badge--success',
  quarantaine: 'badge--warning',
  perime: 'badge--danger',
  bloque: 'badge--danger',
  detruit: 'badge--muted',
  retourne: 'badge--muted',
};

export const STATUT_LOT_OPTIONS = (Object.entries(STATUT_LOT_LABELS) as [StatutLot, string][]).map(([value, label]) => ({
  value,
  label,
}));
