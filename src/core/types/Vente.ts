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

/** Résumé d'ordonnance peuplé sur le ticket (GET /ventes/:id) — assez pour l'identifier à l'écran. */
export interface OrdonnanceLigneVente {
  _id: string;
  patientNom: string;
  prescripteurNom: string;
  datePrescription: string;
}

export interface LigneVente {
  produit: string | ProduitLigneVente;
  quantite: number;
  prixUnitaire: number;
  lots: LotLigneVente[];
  /** Ordonnance que cette ligne a servie (§9.2) — `null` pour une vente libre. */
  ordonnance?: string | OrdonnanceLigneVente | null;
  ligneOrdonnance?: string | null;
  substitutionMotif?: string | null;
  /**
   * Motif de contournement : renseigné SEULEMENT quand le produit exige une
   * ordonnance et qu'aucune n'est rattachée. Jamais les deux en même temps —
   * c'est ce qui permet à l'alerte #15 de ne plus confondre une dispensation
   * justifiée avec un contournement.
   */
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
  motifAnnulation?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Ce que le comptoir envoie à POST /ventes. */
export interface LigneVenteInput {
  produit: string;
  quantite: number;
  /** Les deux vont ensemble : une ligne d'ordonnance n'a pas de sens sans l'ordonnance qui la contient. */
  ordonnance?: string;
  ligneOrdonnance?: string;
  /** Obligatoire si le produit délivré diffère du produit prescrit. */
  substitutionMotif?: string;
  /** Alternative au rattachement, pas complément : le serveur l'ignore si une ordonnance est fournie. */
  motifOrdonnance?: string;
}

export interface PaiementVenteInput {
  typePaiement: string;
  montant: number;
  montantRecu?: number;
}

export interface VenteInput {
  lignes: LigneVenteInput[];
  paiements: PaiementVenteInput[];
}
