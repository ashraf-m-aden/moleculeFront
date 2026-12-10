// Libellés + badge pour StatutOrdonnance — même pattern que
// commande-fournisseur-labels.ts/alerte-labels.ts (Record qui force une
// erreur de compilation si une valeur est ajoutée sans son libellé).

import { StatutOrdonnance } from 'core/types/Ordonnance';

export const STATUT_ORDONNANCE_LABELS: Record<StatutOrdonnance, string> = {
  ouverte: 'Ouverte',
  soldee: 'Soldée',
};

export const STATUT_ORDONNANCE_BADGE: Record<StatutOrdonnance, string> = {
  ouverte: 'badge--warning',
  soldee: 'badge--success',
};

export const STATUT_ORDONNANCE_OPTIONS = (Object.entries(STATUT_ORDONNANCE_LABELS) as [StatutOrdonnance, string][]).map(
  ([value, label]) => ({ value, label }),
);
