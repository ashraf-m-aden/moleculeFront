// Reflet de molecule-plus-back/app/models/sessionCaisse.js —
// docs/metier-officine.md §8.1. Entièrement greenfield (reuse-totalis.md
// confirme qu'aucun modèle de session de caisse n'existe chez Totalis).

import { TypePaiement } from './TypePaiement';

export type StatutSessionCaisse = 'ouverte' | 'fermee';

export interface LigneComptage {
  typePaiement: string | TypePaiement;
  montant: number;
}

export interface SessionCaisse {
  _id: string;
  poste: string;
  utilisateur: string | { _id: string; name: string };
  fondCaisseOuverture: number;
  dateOuverture: string;
  statut: StatutSessionCaisse;
  dateFermeture?: string | null;
  comptageFermeture: LigneComptage[];
  theoriqueFermeture: LigneComptage[];
  ecartTotal: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface OuvertureSessionInput {
  poste: string;
  fondCaisseOuverture: number;
}

export interface FermetureSessionInput {
  comptage: { typePaiement: string; montant: number }[];
}
