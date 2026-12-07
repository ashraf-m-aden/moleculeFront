// Reflet du schéma molecule-plus-back/app/models/commandeFournisseur.js.

export type StatutCommandeFournisseur = 'brouillon' | 'envoyee' | 'partiellement_livree' | 'livree' | 'soldee' | 'annulee';

/** Produit tel que retourné par GET /commandes-fournisseur/:id (populate partiel). */
export interface ProduitLigneCommande {
  _id: string;
  nom: string;
  codeInterne: string;
  codeBarre?: string;
  rayon: string;
  prixVenteTTC?: number;
  chaineDuFroid?: boolean;
}

export interface LigneCommandeFournisseur {
  _id?: string;
  /** Simple id sur la liste/le formulaire, objet populé sur le détail. */
  produit: string | ProduitLigneCommande;
  quantiteCommandee: number;
  prixAchatConvenu: number;
  quantiteRecue: number;
}

export interface CommandeFournisseur {
  _id: string;
  fournisseur: string | { _id: string; raisonSociale: string };
  statut: StatutCommandeFournisseur;
  dateCommande: string;
  dateLivraisonAttendue?: string | null;
  auteur: string;
  lignes: LigneCommandeFournisseur[];
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Ce que le formulaire de création/édition envoie. */
export interface LigneCommandeFournisseurInput {
  produit: string;
  quantiteCommandee: number;
  prixAchatConvenu: number;
}

export interface CommandeFournisseurInput {
  fournisseur: string;
  dateLivraisonAttendue?: string | null;
  notes?: string | null;
  lignes: LigneCommandeFournisseurInput[];
}
