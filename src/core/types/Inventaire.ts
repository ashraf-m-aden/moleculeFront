// Reflet de molecule-plus-back/app/models/inventaire.js. Volontairement pas
// de mouvement d'ajustement de stock relié ici — ce document compare, il ne
// corrige pas (voir docs/metier-officine.md §6.4, étape "validation" pas
// encore construite).

import { ProduitLot } from './Lot';

export interface LigneInventaire {
  texteProduit: string;
  texteLot: string;
  produit: string | ProduitLot | null;
  lot: string | { _id: string; numeroLot: string; datePeremption?: string | null; statut: string } | null;
  quantiteComptee: number;
  quantiteSysteme: number;
  ecart: number;
}

export interface Inventaire {
  _id: string;
  dateComptage: string;
  utilisateur: string | { _id: string; name: string };
  lignes: LigneInventaire[];
  createdAt: string;
  updatedAt: string;
}

/** Vue résumée renvoyée par `GET /inventaires` (sans le détail des lignes). */
export interface InventaireResume {
  _id: string;
  dateComptage: string;
  utilisateur: string | { _id: string; name: string };
  nombreLignes: number;
  nombreEcarts: number;
}

export interface LigneComptageInput {
  produit: string;
  numeroLot: string;
  quantiteComptee: number;
}

export interface InventaireInput {
  lignes: LigneComptageInput[];
}
