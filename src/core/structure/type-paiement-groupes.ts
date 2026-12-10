// Regroupement purement visuel des moyens de paiement (écran session-detail,
// comptage de fermeture) — aucune donnée nouvelle, `TypePaiement` ne porte
// aucun champ "catégorie" côté backend. Basé sur le code de chaque moyen
// (seed-types-paiement.js) : si un nouveau moyen est ajouté sans mise à jour
// de ce fichier, il retombe simplement dans le groupe "Autres", jamais caché.

export type GroupePaiement = 'cartes' | 'mobile' | 'international' | 'autre';

const CODES_CARTES = ['VISA', 'MASTERCARD'];
const CODES_MOBILE = [
  'BCIMR_CONNECT', 'BRED_MOBILE', 'BOA_MOBILE_APP', 'EXIM_PAY', 'SABA_PAY',
  'CAC_PAY', 'E_DAHAB', 'ZAAD', 'WAAFI', 'D_MONEY', 'SALAAM_WALLET',
];
const CODES_INTERNATIONAL = ['PAYPAL', 'WORLDREMIT', 'DAHABSHIIL', 'MONEYGRAM'];

export function groupePaiement(code: string): GroupePaiement {
  if (CODES_CARTES.includes(code)) return 'cartes';
  if (CODES_MOBILE.includes(code)) return 'mobile';
  if (CODES_INTERNATIONAL.includes(code)) return 'international';
  return 'autre';
}

export const ORDRE_GROUPES: readonly GroupePaiement[] = ['cartes', 'mobile', 'international', 'autre'];

export const LIBELLE_GROUPE: Record<GroupePaiement, string> = {
  cartes: 'VENTE_CAISSE.SESSIONS.DETAIL.GROUPE_CARTES',
  mobile: 'VENTE_CAISSE.SESSIONS.DETAIL.GROUPE_MOBILE',
  international: 'VENTE_CAISSE.SESSIONS.DETAIL.GROUPE_INTERNATIONAL',
  autre: 'VENTE_CAISSE.SESSIONS.DETAIL.GROUPE_AUTRE',
};
