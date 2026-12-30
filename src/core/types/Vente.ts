import { References } from './TiersPayant';
// Reflet de molecule-plus-back/app/models/vente.js —
// docs/metier-officine.md §8.2/§8.3. Une ligne vend des LOTS, pas un produit
// (§7.1) : `lots[]` peut couvrir plusieurs lots si le FEFO doit enchaîner,
// même pattern que "ligne de commande → n sous-lignes de lot" en réception.

import { TypePaiement } from './TypePaiement';

export type StatutVente = 'finalisee' | 'annulee';

export interface ProduitLigneVente {
  _id: string;
  nom: string;
  codeInterne: string;
  rayon?: string;
}

export interface LotLigneVente {
  lot: string | { _id: string; numeroLot: string; datePeremption?: string | null };
  quantite: number;
}

export interface LigneVente {
  produit: string | ProduitLigneVente;
  quantite: number;
  prixUnitaire: number;
  lots: LotLigneVente[];
  motifOrdonnance?: string | null;
}

export interface PaiementVente {
  typePaiement: string | TypePaiement;
  montant: number;
  montantRecu?: number | null;
}

export interface Vente {
  _id: string;
  numero: number;
  sessionCaisse: string | { _id: string; poste: string };
  utilisateur: string | { _id: string; name: string };
  dateVente: string;
  statut: StatutVente;
  lignes: LigneVente[];
  paiements: PaiementVente[];
  total: number;
  /** `paiements` ne porte que la part du client. */
  tiersPayant?: References & {
    organisme: string | { _id: string; nom: string };
    montant: number;
    taux: number;
  };
  gratuite?: { motif: string; accordeePar: string | { _id: string; name: string } };
  motifAnnulation?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Ce que le comptoir envoie à POST /ventes. */
export interface LigneVenteInput {
  produit: string;
  quantite: number;
  motifOrdonnance?: string;
  /** Ligne d'ordonnance délivrée par cette ligne. */
  ligneOrdonnance?: string;
  substitutionMotif?: string;
}

export interface PaiementVenteInput {
  typePaiement: string;
  montant: number;
  montantRecu?: number;
}

export interface VenteInput {
  ordonnance?: string;
  lignes: LigneVenteInput[];
  paiements: PaiementVenteInput[];
  tiersPayant?: { organisme: string; montant: number } & References;
  gratuite?: { motif: string };
}
