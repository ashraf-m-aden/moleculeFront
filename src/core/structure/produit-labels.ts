// Libellés français des enums de Produit — même pattern que ROLE_LABELS
// dans role.ts (Record qui force une erreur de compilation si une valeur
// d'enum est ajoutée sans son libellé). Pas branché sur ngx-translate pour
// l'instant, comme getRoleLabel côté rôles : un libellé français fixe suffit
// tant qu'il n'y a pas de vrai besoin multilingue sur ces champs précis.

import { ListeReglementaire, Rayon } from 'core/types/Produit';

export const RAYON_LABELS: Record<Rayon, string> = {
  medicament: 'Médicament',
  parapharmacie: 'Parapharmacie',
  dispositif_medical: 'Dispositif médical',
  lait_infantile: 'Lait infantile',
  complement_alimentaire: 'Complément alimentaire',
  materiel: 'Matériel',
  veterinaire: 'Vétérinaire',
};

export const LISTE_REGLEMENTAIRE_LABELS: Record<ListeReglementaire, string> = {
  hors_liste: 'Hors liste (vente libre)',
  liste_I: 'Liste I',
  liste_II: 'Liste II',
  stupefiant: 'Stupéfiant',
};

export const RAYON_OPTIONS = (Object.entries(RAYON_LABELS) as [Rayon, string][]).map(([value, label]) => ({
  value,
  label,
}));

export const LISTE_REGLEMENTAIRE_OPTIONS = (Object.entries(LISTE_REGLEMENTAIRE_LABELS) as [ListeReglementaire, string][]).map(
  ([value, label]) => ({ value, label }),
);
