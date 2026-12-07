// Reflet de molecule-plus-back/app/models/livraison.js — un reçu historique
// créé automatiquement à chaque réception de commande (voir
// commande-fournisseur.js), jamais une deuxième source de vérité sur le
// stock : `quantite` ci-dessous est une photo gelée, pas une valeur live
// (contrairement à `Lot.quantite`, calculée à chaque lecture).

import { ProduitLot } from './Lot';

export interface LigneLivraison {
  lot: string;
  produit: string | ProduitLot;
  numeroLot: string;
  datePeremption?: string | null;
  prixAchatReel: number;
  emplacement: string;
  quantite: number;
}

export interface Livraison {
  _id: string;
  commandeFournisseur: string;
  fournisseur: string | { _id: string; raisonSociale: string };
  dateReception: string;
  utilisateur: string | { _id: string; name: string };
  lots: LigneLivraison[];
  createdAt: string;
  updatedAt: string;
}
