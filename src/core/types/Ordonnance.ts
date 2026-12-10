// Reflet de molecule-plus-back/app/models/ordonnance.js —
// docs/metier-officine.md §9.1/§9.2. Dispensation normale seulement (scope
// choisi explicitement avec l'utilisateur) : prescripteur/patient/lignes
// prescrit→délivré, substitution tracée, délivrance partielle,
// renouvellement. Les stupéfiants (§9.3) restent hors scope.

export interface ProduitOrdonnance {
  _id: string;
  nom: string;
  codeInterne: string;
  dosage?: string;
  formeGalenique?: string;
  groupeGenerique?: string | null;
}

export type StatutOrdonnance = 'ouverte' | 'soldee';

export interface DelivranceOrdonnance {
  _id: string;
  cycle: number;
  quantite: number;
  produitDelivre: string | ProduitOrdonnance;
  substitutionMotif: string | null;
  utilisateur: string | { _id: string; name: string };
  vente: string | null;
  date: string;
}

export interface LigneOrdonnance {
  _id: string;
  produitPrescrit: string | ProduitOrdonnance;
  posologie: string;
  dureeJours: number | null;
  quantitePrescrite: number;
  delivrances: DelivranceOrdonnance[];
  /** Calculé côté serveur pour le cycle courant — jamais stocké, voir `statutOrdonnance()` backend. */
  resteADelivrer: number;
}

export interface Ordonnance {
  _id: string;
  prescripteurNom: string;
  prescripteurSpecialite: string | null;
  prescripteurEtablissement: string | null;
  prescripteurNumeroOrdre: string | null;
  patientNom: string;
  patientAge: number | null;
  patientPoidsKg: number | null;
  datePrescription: string;
  dureeTraitementJours: number | null;
  renouvellementsAutorises: number;
  renouvellementsEffectues: number;
  dateDerniereDelivrance: string | null;
  lignes: LigneOrdonnance[];
  utilisateurCreation: string | { _id: string; name: string };
  /** Calculé côté serveur ("ouverte" si au moins une ligne a un reste sur le cycle courant). */
  statut: StatutOrdonnance;
  createdAt: string;
  updatedAt: string;
}

export interface LigneOrdonnanceInput {
  produitPrescrit: string;
  posologie: string;
  dureeJours?: number | null;
  quantitePrescrite: number;
}

export interface OrdonnanceInput {
  prescripteurNom: string;
  prescripteurSpecialite?: string | null;
  prescripteurEtablissement?: string | null;
  prescripteurNumeroOrdre?: string | null;
  patientNom: string;
  patientAge?: number | null;
  patientPoidsKg?: number | null;
  datePrescription: string;
  dureeTraitementJours?: number | null;
  renouvellementsAutorises?: number;
  lignes: LigneOrdonnanceInput[];
}

export interface DelivranceInput {
  ligneId: string;
  quantite: number;
  /** Omis = produit tel que prescrit. Fourni et différent de `produitPrescrit` = substitution, `substitutionMotif` alors obligatoire. */
  produitDelivre?: string;
  substitutionMotif?: string;
  vente?: string;
}
