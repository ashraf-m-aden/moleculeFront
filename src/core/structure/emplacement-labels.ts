// Libellés de Emplacement (core/types/MouvementStock.ts) — §6.1. Nommé
// EMPLACEMENT_* et non RAYON_* : "rayon" est une valeur possible ici (lieu
// physique) mais désigne aussi, sans rapport, la catégorie de Produit.rayon
// (RAYON_LABELS dans produit-labels.ts) — deux concepts différents qui
// partagent le même mot français, à ne pas mélanger dans le code.

import { Emplacement } from 'core/types/MouvementStock';

export const EMPLACEMENT_LABELS: Record<Emplacement, string> = {
  rayon: 'Rayon',
  reserve: 'Réserve',
  refrigerateur: 'Réfrigérateur',
  coffre: 'Coffre',
};

export const EMPLACEMENT_OPTIONS = (Object.entries(EMPLACEMENT_LABELS) as [Emplacement, string][]).map(([value, label]) => ({
  value,
  label,
}));
