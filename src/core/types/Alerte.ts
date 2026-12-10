// Reflet de molecule-plus-back/app/models/alerte.js —
// docs/metier-officine.md §11. Première tranche : seuls les 8 types dont
// toutes les données existent déjà (stock, péremption, caisse, commandes) —
// les 7 autres du §11 dépendent de modules pas encore construits.

export type TypeAlerte =
  | 'rupture'
  | 'sous_seuil'
  | 'peremption_proche'
  | 'lot_perime'
  | 'ecart_inventaire'
  | 'ecart_caisse'
  | 'session_non_fermee'
  | 'commande_retard';

export type CriticiteAlerte = 'basse' | 'moyenne' | 'haute' | 'critique';
export type StatutAlerte = 'nouvelle' | 'vue' | 'traitee' | 'ignoree';

export type DocumentTypeAlerte = 'Produit' | 'Lot' | 'Inventaire' | 'SessionCaisse' | 'CommandeFournisseur';

export interface Alerte {
  _id: string;
  type: TypeAlerte;
  message: string;
  criticite: CriticiteAlerte;
  destinatairesRoles: string[];
  documentType: DocumentTypeAlerte | null;
  documentId: string | null;
  statut: StatutAlerte;
  luPar: { user: string; date: string }[];
  traitePar: { user: string | null; date: string | null };
  ignorePar: { user: string | null; date: string | null; motif: string | null };
  createdAt: string;
  updatedAt: string;
}
