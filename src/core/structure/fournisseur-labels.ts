import { TypeFournisseur } from 'core/types/Fournisseur';

export const TYPE_FOURNISSEUR_LABELS: Record<TypeFournisseur, string> = {
  grossiste_repartiteur: 'Grossiste-répartiteur',
  importateur_laboratoire: 'Importateur / laboratoire',
};

export const TYPE_FOURNISSEUR_OPTIONS = (Object.entries(TYPE_FOURNISSEUR_LABELS) as [TypeFournisseur, string][]).map(
  ([value, label]) => ({ value, label }),
);
