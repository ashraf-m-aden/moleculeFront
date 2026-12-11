// Reflet de molecule-plus-back/app/models/alerte.js —
// docs/metier-officine.md §11. 13 des 15 types sont couverts ; les 2
// manquants attendent une collection qui n'existe pas encore (#13 le
// registre des stupéfiants, #14 un modèle Client avec son plafond), pas un
// réglage.

export type TypeAlerte =
  | 'rupture' // #1
  | 'sous_seuil' // #2
  | 'peremption_proche' // #3
  | 'lot_perime' // #4
  | 'lot_rappele' // #5
  | 'dormant_surstock' // #6
  | 'ecart_inventaire' // #7
  | 'ecart_caisse' // #8
  | 'session_non_fermee' // #9
  | 'marge_negative' // #10
  | 'fiche_incomplete' // #11
  | 'commande_retard' // #12
  | 'contournement_regle'; // #15

export type CriticiteAlerte = 'basse' | 'moyenne' | 'haute' | 'critique';

/**
 * `resolue` est un 5e état en plus des 4 du §11 : la condition a disparu
 * d'elle-même (produit réapprovisionné, lot écoulé, commande enfin livrée)
 * sans que personne ait eu à agir. Distinct de `traitee`, qui reste la trace
 * d'un geste humain.
 */
export type StatutAlerte = 'nouvelle' | 'vue' | 'traitee' | 'ignoree' | 'resolue';

export type DocumentTypeAlerte = 'Produit' | 'Lot' | 'Inventaire' | 'SessionCaisse' | 'CommandeFournisseur' | 'Vente';

export interface Alerte {
  _id: string;
  type: TypeAlerte;
  message: string;
  /** Le geste attendu, pas le constat — §11 l'exige au même titre que le destinataire et l'état. */
  actionAttendue: string;
  criticite: CriticiteAlerte;
  destinatairesRoles: string[];
  documentType: DocumentTypeAlerte | null;
  documentId: string | null;
  statut: StatutAlerte;
  luPar: { user: string; date: string }[];
  traitePar: { user: string | null; date: string | null };
  ignorePar: { user: string | null; date: string | null; motif: string | null };
  /** Renseigné par la détection elle-même, jamais par une action d'écran. */
  resolueLe: string | null;
  createdAt: string;
  updatedAt: string;
}
