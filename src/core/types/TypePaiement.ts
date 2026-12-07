// Reflet de molecule-plus-back/app/models/typePaiement.js — catalogue des
// moyens de paiement, seedé (seed-types-paiement.js) avec especes + les 17
// entrées réelles de Totalis (moyensPaiementDjibouti). Pas de CRUD dans cette
// tranche, lecture seule.

export interface TypePaiement {
  _id: string;
  nom: string;
  code: string;
  enabled: boolean;
  ordre: number;
}

/** Code pivot du moyen de paiement de base — traité à part dans l'UI (calcul du rendu). */
export const CODE_ESPECES = 'ESPECES';
