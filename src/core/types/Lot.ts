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

/** Rappel sanitaire déclaré sur un lot (§11 #5, §14) — `null` tant qu'il n'y en a aucun. */
export interface RappelLot {
  motif: string;
  date: string;
  declarePar: string | { _id: string; name: string } | null;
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
  /** Déclarer un rappel passe `statut` à `bloque`, ce qui suffit à sortir le lot du FEFO côté serveur. */
  rappel?: RappelLot | null;
  /** Calculée côté serveur (somme des mouvements) — jamais stockée. */
  quantite: number;
  createdAt: string;
  updatedAt: string;
}
