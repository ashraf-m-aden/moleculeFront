// Reflet du schéma molecule-plus-back/app/models/lot.js. Volontairement
// AUCUN champ de quantité — voir docs/metier-officine.md §6.2/§7 : la
// quantité d'un lot est toujours la somme des MouvementStock qui le
// référencent, jamais une valeur stockée sur le lot lui-même.

export type StatutLot = 'actif' | 'quarantaine' | 'perime' | 'bloque' | 'detruit' | 'retourne';

export interface Lot {
  _id: string;
  produit: string | { _id: string; nom: string; codeInterne: string };
  numeroLot: string;
  datePeremption?: string | null;
  prixAchatReel: number;
  fournisseur?: string | null;
  commandeFournisseur?: string | null;
  statut: StatutLot;
  dateReception: string;
  createdAt: string;
  updatedAt: string;
}
