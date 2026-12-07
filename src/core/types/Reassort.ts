// Reflet de GET /commandes-fournisseur/reassort — détection du besoin « sur
// seuil » (docs/metier-officine.md §5.2, chemin 2 des 3 prévus). Rien ici ne
// crée de commande : ça reste un signal à lire, pas une automatisation.

export interface ProduitReassort {
  _id: string;
  nom: string;
  codeInterne: string;
  rayon: string;
  indispensable: boolean;
}

export interface LigneReassort {
  produit: ProduitReassort;
  stockActuel: number;
  stockMinimum: number;
  /** `null` quand ni quantiteReassort ni stockMaximum ne sont renseignés sur le produit — jamais une estimation inventée. */
  quantiteSuggeree: number | null;
  fournisseurPrefere?: { _id: string; raisonSociale: string } | null;
}
