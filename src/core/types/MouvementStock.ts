// Reflet du schéma molecule-plus-back/app/models/mouvementStock.js — le
// journal des mouvements, source de vérité du stock (docs/metier-officine.md
// §6.2). Lecture seule côté frontend : aucune route d'édition n'existe.

export type TypeMouvement =
  | 'reception'
  | 'vente'
  | 'retour_client'
  | 'retour_fournisseur'
  | 'transfert'
  | 'ajustement_inventaire'
  | 'destruction'
  | 'consommation_interne'
  | 'don_echantillon';

export type Emplacement = 'rayon' | 'reserve' | 'refrigerateur' | 'coffre';

export interface MouvementStock {
  _id: string;
  produit: string;
  lot: string;
  type: TypeMouvement;
  quantite: number;
  emplacement: Emplacement;
  utilisateur: string | { _id: string; name: string };
  documentType?: string | null;
  documentId?: string | null;
  motif?: string | null;
  createdAt: string;
  updatedAt: string;
}
