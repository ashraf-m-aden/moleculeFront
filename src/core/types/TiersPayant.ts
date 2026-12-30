export const CHAMPS_PRISE_EN_CHARGE = ['beneficiaire', 'matricule', 'numeroPriseEnCharge', 'numeroBon'] as const;
export type ChampPriseEnCharge = (typeof CHAMPS_PRISE_EN_CHARGE)[number];
export type ReglageChamp = 'masque' | 'facultatif' | 'obligatoire';
export type ChampsOrganisme = Record<ChampPriseEnCharge, ReglageChamp>;
export type References = Partial<Record<ChampPriseEnCharge, string | null>>;

export const CHAMPS_PAR_DEFAUT: ChampsOrganisme = {
  beneficiaire: 'obligatoire',
  matricule: 'facultatif',
  numeroPriseEnCharge: 'facultatif',
  numeroBon: 'facultatif',
};

export const LIBELLES_CHAMPS: Record<ChampPriseEnCharge, string> = {
  beneficiaire: 'VENTE_CAISSE.COMPTOIR.PEC.BENEFICIAIRE',
  matricule: 'VENTE_CAISSE.COMPTOIR.PEC.MATRICULE',
  numeroPriseEnCharge: 'VENTE_CAISSE.COMPTOIR.PEC.NUMERO_PRISE_EN_CHARGE',
  numeroBon: 'VENTE_CAISSE.COMPTOIR.PEC.NUMERO_BON',
};

export interface Organisme {
  _id: string;
  nom: string;
  tauxPriseEnCharge: number;
  contact?: string | null;
  telephone?: string | null;
  adresse?: string | null;
  champs: ChampsOrganisme;
  mentions?: { nif: boolean; banque: boolean };
  enabled: boolean;
}

export type OrganismeInput = Omit<Organisme, '_id'>;

export interface SoldeOrganisme {
  _id: string;
  nom: string;
  aFacturer: number;
  aEncaisser: number;
}

export interface LigneFacture extends References {
  vente: string;
  numeroVente: number;
  dateVente: string;
  taux: number;
  totalVente: number;
  montant: number;
}

/** Une vente prise en charge, avec l'enveloppe qui la porte. */
export interface Facture extends LigneFacture {
  enveloppe: { _id: string; numero: number; nom: string } | null;
  recouvree: boolean;
  refus: { motif: string; date: string } | null;
}

export interface FactureRefusee {
  vente: string;
  numeroVente: number;
  beneficiaire?: string | null;
  montant: number;
  motif: string;
  date: string;
}

export type StatutEnveloppe = 'emise' | 'partiellement_reglee' | 'reglee' | 'annulee';

export interface Reglement {
  _id: string;
  date: string;
  montant: number;
  typePaiement: { _id: string; nom: string };
  reference?: string | null;
  utilisateur: { _id: string; name: string };
}

export interface Enveloppe {
  _id: string;
  numero: number;
  nom: string;
  organisme: Organisme;
  lignes: LigneFacture[];
  refusees?: FactureRefusee[];
  total: number;
  montantRegle: number;
  reste: number;
  statut: StatutEnveloppe;
  reglements: Reglement[];
  motifAnnulation?: string | null;
  createdAt: string;
}
