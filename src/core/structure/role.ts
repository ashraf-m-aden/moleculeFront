// core/structure/role.ts
//
// Les 8 rôles métier de docs/metier-officine.md §4. Pattern repris de Totalis
// (core/structure/role.ts) : enum + Record de labels qui force une erreur de
// compilation si un rôle est ajouté sans son libellé français.

export enum Role {
  TITULAIRE = 'TITULAIRE',
  ADJOINT = 'ADJOINT',
  PREPARATEUR = 'PREPARATEUR',
  CAISSIER = 'CAISSIER',
  MAGASINIER = 'MAGASINIER',
  GESTIONNAIRE = 'GESTIONNAIRE',
  COMPTABLE = 'COMPTABLE',
  ADMIN = 'ADMIN',
}

export const ROLE_LABELS: Record<Role, string> = {
  [Role.TITULAIRE]: 'Pharmacien titulaire',
  [Role.ADJOINT]: 'Pharmacien adjoint',
  [Role.PREPARATEUR]: 'Préparateur',
  [Role.CAISSIER]: 'Caissier',
  [Role.MAGASINIER]: 'Magasinier',
  [Role.GESTIONNAIRE]: 'Gestionnaire',
  [Role.COMPTABLE]: 'Comptable',
  [Role.ADMIN]: 'Administrateur',
};

export interface RoleOption {
  value: Role;
  label: string;
}

/**
 * Toutes les options de rôles, triées par label — prêtes pour un <mat-select>
 * le jour où l'écran de gestion des comptes (module admin) existe.
 */
export const ROLE_OPTIONS: ReadonlyArray<RoleOption> = (
  Object.entries(ROLE_LABELS) as [Role, string][]
)
  .map(([value, label]) => ({ value, label }))
  .sort((a, b) => a.label.localeCompare(b.label, 'fr'));

/**
 * Libellé affichable d'un rôle. Repli sur la valeur brute si le rôle n'est
 * pas connu (compte créé avec un rôle legacy ou mal orthographié côté API).
 */
export function getRoleLabel(role: Role | string | undefined | null): string {
  if (!role) return '';
  return ROLE_LABELS[role as Role] ?? String(role);
}
