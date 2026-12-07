// Libellés de TypeMouvement — docs/metier-officine.md §6.2. Même pattern
// que lot-labels.ts (Record qui force une erreur de compilation si un type
// est ajouté sans son libellé). Seul "reception" est réellement écrit par du
// code à ce jour ; les autres existent déjà pour que l'affichage n'ait pas à
// être retouché quand vente/inventaire/destruction arriveront.

import { TypeMouvement } from 'core/types/MouvementStock';

export const TYPE_MOUVEMENT_LABELS: Record<TypeMouvement, string> = {
  reception: 'Réception',
  vente: 'Vente',
  retour_client: 'Retour client',
  retour_fournisseur: 'Retour fournisseur',
  transfert: 'Transfert',
  ajustement_inventaire: "Ajustement d'inventaire",
  destruction: 'Destruction',
  consommation_interne: 'Consommation interne',
  don_echantillon: 'Don / échantillon',
};
