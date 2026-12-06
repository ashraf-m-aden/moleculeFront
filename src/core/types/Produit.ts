// Reflet du schéma molecule-plus-back/app/models/produit.js.
// Volontairement AUCUN champ de quantité/lot/péremption ici — voir
// docs/metier-officine.md §3 « Règle importante » et docs/reuse-totalis.md
// (section referentiel) pour l'anti-pattern Totalis à ne pas reproduire.

export type Rayon =
  | 'medicament'
  | 'parapharmacie'
  | 'dispositif_medical'
  | 'lait_infantile'
  | 'complement_alimentaire'
  | 'materiel'
  | 'veterinaire';

export type ListeReglementaire = 'hors_liste' | 'liste_I' | 'liste_II' | 'stupefiant';

export interface Produit {
  _id: string;
  nom: string;
  dci?: string;
  dosage?: string;
  formeGalenique?: string;
  conditionnement?: string;
  uniteAchat?: string;
  uniteStock?: string;
  uniteDelivrance?: string;
  facteurConversion: number;
  codeBarre?: string;
  codeInterne: string;
  classeTherapeutique?: string;
  rayon: Rayon;
  groupeGenerique?: string | null;
  ordonnanceObligatoire: boolean;
  listeReglementaire: ListeReglementaire;
  renouvellementAutorise: boolean;
  chaineDuFroid: boolean;
  conditionsConservation?: string;
  prixAchatHT?: number;
  coefficient?: number;
  prixVenteTTC?: number;
  tauxTVA: number;
  stockMinimum: number;
  stockMaximum?: number;
  quantiteReassort?: number;
  fournisseurPrefere?: string | null;
  indispensable: boolean;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Ce que le formulaire envoie — pas d'_id/timestamps/enabled (géré par les routes dédiées). */
export type ProduitInput = Omit<Produit, '_id' | 'createdAt' | 'updatedAt' | 'enabled'>;
