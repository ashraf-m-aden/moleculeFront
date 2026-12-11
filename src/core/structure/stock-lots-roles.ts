// Grain plus fin que ModuleName.STOCK_LOTS (voir role.ts, hasAnyRole), même
// pattern que approvisionnement-roles.ts : déclarer un rappel sanitaire sur
// un lot est un geste réglementaire engageant le pharmacien responsable
// (docs/metier-officine.md §11 #5 et §14), pas une manipulation de stock
// ordinaire — le niveau "ecriture" du module (Adjoint/Préparateur/
// Magasinier compris) serait trop large. La même liste garde la route côté
// serveur : `requireRoles("TITULAIRE")` dans app/routes/lot.js.

import { Role } from './role';

export const ROLES_DECLARATION_RAPPEL: readonly Role[] = [Role.TITULAIRE];
