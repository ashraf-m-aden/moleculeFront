// Grain plus fin que ModuleName.APPROVISIONNEMENT (voir role.ts, hasAnyRole) :
// seuls Titulaire/Gestionnaire créent/modifient/envoient/annulent/clôturent
// une commande fournisseur (docs/metier-officine.md §4, ligne "Commandes
// fournisseur") — la réception, elle, reste ouverte à tout le niveau
// "ecriture" du module (Adjoint/Préparateur/Magasinier compris).

import { Role } from './role';

export const ROLES_GESTION_COMMANDES: readonly Role[] = [Role.TITULAIRE, Role.GESTIONNAIRE];
