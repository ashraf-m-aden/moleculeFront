// Contrat de POST /commandes-fournisseur/:id/reception — voir
// molecule-plus-back/app/routes/commande-fournisseur.js. Une ligne de
// commande peut arriver en plusieurs lots (péremptions différentes) : le
// corps reflète directement cette contrainte (docs/metier-officine.md §5.4)
// — "ligne de réception → n sous-lignes de lot", jamais un lot unique par
// ligne.

import { Emplacement } from './MouvementStock';
import { CommandeFournisseur } from './CommandeFournisseur';

export interface LotReceptionInput {
  quantite: number;
  numeroLot: string;
  datePeremption?: string | null;
  prixAchatReel: number;
  emplacement: Emplacement;
  /** Omis = conforme. Explicitement `false` seulement quand le pharmacien décoche la case. */
  chaineDuFroidRespectee?: boolean;
  etatConforme?: boolean;
  /** Contournement explicite et tracé du refus de péremption trop courte (§5.4) — jamais vrai par défaut. */
  accepterPeremptionCourte?: boolean;
}

export interface LigneReceptionInput {
  produit: string;
  lots: LotReceptionInput[];
}

export interface ReceptionInput {
  lignes: LigneReceptionInput[];
}

export interface LotCree {
  _id: string;
  produit: string;
  numeroLot: string;
  datePeremption?: string | null;
  prixAchatReel: number;
  emplacement: Emplacement;
  quantite: number;
  mouvementStockId: string;
}

export interface AvertissementPeremption {
  produit: string;
  numeroLot: string;
  joursRestants: number;
  /** Présent et vrai si ce lot n'a été accepté que grâce à `accepterPeremptionCourte` — contournement tracé, pas une alerte ordinaire. */
  refusContourne?: boolean;
}

export type MotifRefusLigne = 'chaineDuFroidRompue' | 'etatNonConforme' | 'peremptionTropCourte';

export interface LigneRefusee {
  produit: string;
  numeroLot: string;
  motif: MotifRefusLigne;
  joursRestants?: number;
}

export interface AvertissementMargeNegative {
  produit: string;
  pmpAvant: number | null;
  pmpApres: number;
  prixVenteTTC: number;
}

export interface ReceptionResultat {
  commande: CommandeFournisseur;
  lotsCrees: LotCree[];
  lignesRefusees: LigneRefusee[];
  avertissements: {
    peremptionProche: AvertissementPeremption[];
    margeNegative: AvertissementMargeNegative[];
  };
}
