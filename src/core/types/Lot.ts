// Reflet du schéma molecule-plus-back/app/models/lot.js. Volontairement
// AUCUN champ de quantité stocké — voir docs/metier-officine.md §6.2/§7 : la
// quantité d'un lot est toujours la somme des MouvementStock qui le
// référencent. `quantite` ci-dessous est calculée côté serveur à la lecture
// (agrégation sur MouvementStock), jamais persistée sur le document Lot.

export type StatutLot = 'actif' | 'quarantaine' | 'perime' | 'bloque' | 'detruit' | 'retourne';

export interface ProduitLot {
  _id: string;
  nom: string;
  codeInterne: string;
  rayon: string;
}

export interface Lot {
  _id: string;
  produit: string | ProduitLot;
  numeroLot: string;
  datePeremption?: string | null;
  prixAchatReel: number;
  fournisseur?: string | { _id: string; raisonSociale: string } | null;
  commandeFournisseur?: string | null;
  statut: StatutLot;
  dateReception: string;
  /** Calculée côté serveur (somme des mouvements) — jamais stockée. */
  quantite: number;
  createdAt: string;
  updatedAt: string;
}
