// Grains plus fins que ModuleName.VENTE_CAISSE (voir role.ts, hasAnyRole) —
// miroir de approvisionnement-roles.ts. Trois permissions réelles de la
// matrice §4 qu'un seul niveau `ecriture` ne sait pas exprimer.

import { Role } from './role';

/** "Annulation après encaissement" — Titulaire/Adjoint seulement, ni Préparateur ni Caissier. */
export const ROLES_ANNULATION_VENTE: readonly Role[] = [Role.TITULAIRE, Role.ADJOINT];

/** "Fermeture de caisse" d'un AUTRE opérateur — Caissier n'a que "sa session" (matrice §4). */
export const ROLES_FERMETURE_SESSION_AUTRUI: readonly Role[] = [Role.TITULAIRE, Role.ADJOINT, Role.PREPARATEUR];

/** Rôles habilités à la dispensation sur ordonnance — palliatif en attendant la vraie capture d'ordonnance (lot 6). */
export const ROLES_DISPENSATION: readonly Role[] = [Role.TITULAIRE, Role.ADJOINT, Role.PREPARATEUR];
