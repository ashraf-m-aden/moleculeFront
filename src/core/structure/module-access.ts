// core/structure/module-access.ts
//
// Table déclarative unique : qui a accès en écriture / lecture / en tant que
// destinataire d'alerte, module par module. Reflet direct de la matrice de
// docs/metier-officine.md §4 — si cette matrice change, ce fichier change
// avec elle, jamais l'inverse.
//
// Pattern de guard générique piloté par cette table repris de Totalis
// (core/guard/has-role-guard.guard.ts + structure/module-roles.ts), sans la
// logique de souscription SaaS multi-tenant de Totalis (modulesSontSouscrits)
// qui est hors périmètre — voir docs/reuse-totalis.md#admin--comptes-rôles-permissions.
//
// Module "auth" volontairement absent : accessible à tout utilisateur connecté,
// pas de notion d'accès graduée.

import { Role } from './role';

export enum ModuleName {
  REFERENTIEL = 'referentiel',
  APPROVISIONNEMENT = 'approvisionnement',
  STOCK_LOTS = 'stock-lots',
  VENTE_CAISSE = 'vente-caisse',
  ORDONNANCES = 'ordonnances',
  CLIENTS = 'clients',
  ALERTES = 'alertes',
  PILOTAGE = 'pilotage',
  ADMIN = 'admin',
  PARAMETRES = 'parametres',
}

export type ModuleAccessLevel = 'ecriture' | 'lecture' | 'destinataire' | 'any';

type ModuleAccessRules = Partial<Record<ModuleAccessLevel, readonly Role[]>>;

/**
 * Le Record force une erreur de compilation si un module est ajouté à
 * ModuleName sans sa ligne ici — même intention que ROLE_LABELS dans role.ts.
 */
export const MODULE_ACCESS: Record<ModuleName, ModuleAccessRules> = {
  [ModuleName.REFERENTIEL]: {
    ecriture: [Role.TITULAIRE, Role.GESTIONNAIRE],
    lecture: [Role.ADJOINT, Role.PREPARATEUR, Role.CAISSIER, Role.MAGASINIER, Role.COMPTABLE],
  },
  [ModuleName.APPROVISIONNEMENT]: {
    ecriture: [Role.TITULAIRE, Role.ADJOINT, Role.PREPARATEUR, Role.MAGASINIER, Role.GESTIONNAIRE],
  },
  [ModuleName.STOCK_LOTS]: {
    ecriture: [Role.TITULAIRE, Role.ADJOINT, Role.PREPARATEUR, Role.MAGASINIER],
    lecture: [Role.GESTIONNAIRE],
  },
  [ModuleName.VENTE_CAISSE]: {
    ecriture: [Role.TITULAIRE, Role.ADJOINT, Role.PREPARATEUR, Role.CAISSIER],
    lecture: [Role.COMPTABLE],
  },
  [ModuleName.ORDONNANCES]: {
    ecriture: [Role.TITULAIRE, Role.ADJOINT, Role.PREPARATEUR],
  },
  [ModuleName.CLIENTS]: {
    ecriture: [Role.TITULAIRE],
    lecture: [Role.ADJOINT, Role.CAISSIER, Role.GESTIONNAIRE, Role.COMPTABLE],
  },
  [ModuleName.ALERTES]: {
    // CAISSIER et MAGASINIER ajoutés avec le type d'alerte #5 (lot rappelé),
    // dont le §11 fixe le destinataire à "Titulaire, tous les postes" : une
    // alerte qu'un caissier ne peut pas lire ne l'empêche pas de délivrer le
    // lot rappelé. Ils ne voient QUE les alertes dont leur rôle est
    // destinataire (le filtre est côté serveur) — en pratique, ce seul type.
    // Même table côté backend : app/structure/module-access.js.
    destinataire: [Role.TITULAIRE, Role.ADJOINT, Role.PREPARATEUR, Role.GESTIONNAIRE, Role.CAISSIER, Role.MAGASINIER],
  },
  [ModuleName.PILOTAGE]: {
    lecture: [Role.TITULAIRE, Role.GESTIONNAIRE, Role.COMPTABLE],
  },
  [ModuleName.ADMIN]: {
    ecriture: [Role.TITULAIRE, Role.ADMIN],
  },
  // Identité de l'officine (nom/logo) et fiscalité globale (taux de TVA par
  // défaut) — même périmètre que ADMIN. "Mon profil" (mot de passe, thème,
  // langue personnels) n'est volontairement PAS dans ce module ni dans
  // MODULE_ACCESS : route `/profil` accessible à tout rôle connecté, même
  // principe que `/dashboard` plus haut.
  [ModuleName.PARAMETRES]: {
    ecriture: [Role.TITULAIRE, Role.ADMIN],
  },
};

/**
 * `userRoles` est typé `string[]` (pas `Role[]`) parce qu'il vient tel quel
 * de l'API (`UserLoad.roles`) — un rôle legacy ou mal orthographié ne doit
 * pas planter le guard, juste ne matcher aucune règle.
 *
 * `level` par défaut à `'any'` : "a accès au module, peu importe le niveau"
 * — un rôle en écriture a forcément aussi accès en lecture, donc `'any'`
 * n'est PAS la simple lecture de `lecture`, c'est l'union des trois niveaux.
 * Un premier essai de ce fichier défaultait à `'ecriture'`, ce qui aurait
 * bloqué Titulaire/Gestionnaire de la page même en lecture simple (ils ne
 * sont que dans `ecriture`, pas dans `lecture`) — corrigé avant le premier
 * vrai usage, par le module `referentiel`.
 *
 * Ce contrôle est côté client : de l'UX (cacher ce que l'utilisateur ne peut
 * pas faire), pas de la sécurité. L'API molecule-plus-back doit refaire le
 * même contrôle côté serveur avant d'exécuter l'action — voir l'avertissement
 * « un rôle masqué dans le template n'est pas un rôle bloqué » dans l'artifact
 * d'architecture.
 */
export function hasModuleAccess(
  userRoles: readonly string[],
  module: ModuleName,
  level: ModuleAccessLevel = 'any',
): boolean {
  const rules = MODULE_ACCESS[module];
  const allowed: readonly Role[] =
    level === 'any' ? [...(rules.ecriture ?? []), ...(rules.lecture ?? []), ...(rules.destinataire ?? [])] : rules[level] ?? [];

  return userRoles.some((role) => allowed.includes(role as Role));
}
