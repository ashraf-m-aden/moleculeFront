// Reflet du schéma molecule-plus-back/app/models/fournisseur.js.

export type TypeFournisseur = 'grossiste_repartiteur' | 'importateur_laboratoire';

export interface Fournisseur {
  _id: string;
  raisonSociale: string;
  type: TypeFournisseur;
  contactNom?: string;
  contactEmail?: string;
  contactTelephone?: string;
  delaiLivraisonMoyenJours?: number;
  conditionsPaiement?: string;
  remisesNegociees?: string;
  notes?: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type FournisseurInput = Omit<Fournisseur, '_id' | 'createdAt' | 'updatedAt' | 'enabled'>;
