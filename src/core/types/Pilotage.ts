// Reflet de molecule-plus-back/app/services/pilotage.js — §13, tout est calculé côté API.
import { Rayon } from './Produit';

export interface Activite {
  ca: number;
  tickets: number;
  panierMoyen: number;
  marge: number;
  tauxMarge: number | null;
  gratuites: number;
}

export interface CumulVentes {
  ca: number;
  marge: number;
  quantite: number;
}

export interface Pilotage {
  activite: Activite;
  precedente: Activite;
  jours: { jour: string; ca: number }[];
  heures: { heure: number; ca: number }[];
  operateurs: { _id: string; nom: string; ca: number; tickets: number }[];
  rayons: (CumulVentes & { rayon: Rayon })[];
  meilleursProduits: (CumulVentes & { _id: string; nom: string })[];
  faiblesProduits: (CumulVentes & { _id: string; nom: string })[];
  stock: {
    valeur: number;
    rotation: number | null;
    couvertureJours: number | null;
    perimant90: number;
    perime: number;
    ruptures: number;
    tauxRupture: number | null;
    rupturesIndispensables: { _id: string; nom: string }[];
    dormants: { _id: string; nom: string; valeur: number }[];
  };
  tiersPayant: { total: number; recent: number; moyen: number; ancien: number };
  qualite: {
    annulations: number;
    tauxSubstitution: number | null;
    sessionsFermees: number;
    ecartCaisse: number;
  };
}
