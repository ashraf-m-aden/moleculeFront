// core/structure/dashboard-modules.ts
//
// Catalogue des modules affichés sur le tableau de bord. Chaque entrée est
// filtrée à l'affichage par `hasModuleAccess()` (voir dashboard.component.ts)
// — un module où l'utilisateur n'a aucun accès (ni écriture, ni lecture, ni
// destinataire) n'apparaît pas du tout, cohérent avec le reste de
// l'architecture (menu et guard de route s'accordent toujours).
//
// `routerLink`/`subLinks` à `null` = le module n'a pas encore d'écran réel
// (lots à venir, voir docs/metier-officine.md §16) ; la carte reste visible
// (pour prévisualiser ce qui arrive) mais sans lien cliquable.

import { hasModuleAccess, ModuleName } from './module-access';

// "caisse" est une 5e famille à part entière, pas un cas particulier de
// "commerce" caché derrière un attribut CSS : Totalis colore déjà la caisse
// différemment du reste du commerce dans son propre code (role-card.scss,
// `[data-role*="CAISSE"]` → gradient ambre), on reprend la même distinction
// ici plutôt que de l'inventer.
export type DashboardModuleCategory = 'stock' | 'reglementaire' | 'commerce' | 'caisse' | 'technique';

export type DashboardModuleIcon =
  | 'referentiel'
  | 'approvisionnement'
  | 'stock-lots'
  | 'vente-caisse'
  | 'alertes'
  | 'ordonnances'
  | 'clients'
  | 'pilotage'
  | 'admin';

export interface DashboardSubLink {
  labelKey: string;
  routerLink: string[];
}

export interface DashboardModuleDescriptor {
  module: ModuleName;
  category: DashboardModuleCategory;
  icon: DashboardModuleIcon;
  nameKey: string;
  descKey: string;
  /** Étiquette de roadmap affichée tant que le module n'est pas construit — pas traduite, c'est un repère de suivi interne, pas une vraie copie utilisateur. */
  lotLabel: string | null;
  routerLink: string[] | null;
  subLinks?: DashboardSubLink[];
}

export const DASHBOARD_MODULES: readonly DashboardModuleDescriptor[] = [
  {
    module: ModuleName.REFERENTIEL,
    category: 'stock',
    icon: 'referentiel',
    nameKey: 'DASHBOARD.MODULES.REFERENTIEL.NAME',
    descKey: 'DASHBOARD.MODULES.REFERENTIEL.DESC',
    lotLabel: null,
    routerLink: ['/referentiel/produits'],
    subLinks: [
      { labelKey: 'REFERENTIEL.PRODUITS.TITLE', routerLink: ['/referentiel/produits'] },
      { labelKey: 'REFERENTIEL.FOURNISSEURS.TITLE', routerLink: ['/referentiel/fournisseurs'] },
    ],
  },
  {
    module: ModuleName.APPROVISIONNEMENT,
    category: 'stock',
    icon: 'approvisionnement',
    nameKey: 'DASHBOARD.MODULES.APPROVISIONNEMENT.NAME',
    descKey: 'DASHBOARD.MODULES.APPROVISIONNEMENT.DESC',
    lotLabel: null,
    routerLink: ['/approvisionnement/commandes'],
  },
  {
    module: ModuleName.STOCK_LOTS,
    category: 'stock',
    icon: 'stock-lots',
    nameKey: 'DASHBOARD.MODULES.STOCK_LOTS.NAME',
    descKey: 'DASHBOARD.MODULES.STOCK_LOTS.DESC',
    lotLabel: null,
    routerLink: ['/stock-lots/lots'],
    subLinks: [
      { labelKey: 'STOCK_LOTS.LOTS.TITLE', routerLink: ['/stock-lots/lots'] },
      { labelKey: 'STOCK_LOTS.LIVRAISONS.TITLE', routerLink: ['/stock-lots/livraisons'] },
      { labelKey: 'STOCK_LOTS.INVENTAIRES.TITLE', routerLink: ['/stock-lots/inventaires'] },
    ],
  },
  {
    module: ModuleName.VENTE_CAISSE,
    category: 'caisse',
    icon: 'vente-caisse',
    nameKey: 'DASHBOARD.MODULES.VENTE_CAISSE.NAME',
    descKey: 'DASHBOARD.MODULES.VENTE_CAISSE.DESC',
    lotLabel: null,
    routerLink: ['/vente-caisse'],
    subLinks: [
      { labelKey: 'VENTE_CAISSE.COMPTOIR.TITLE', routerLink: ['/vente-caisse/comptoir'] },
      { labelKey: 'VENTE_CAISSE.VENTES.TITLE', routerLink: ['/vente-caisse/ventes'] },
      { labelKey: 'VENTE_CAISSE.SESSIONS.TITLE', routerLink: ['/vente-caisse/sessions'] },
    ],
  },
  {
    module: ModuleName.ALERTES,
    category: 'reglementaire',
    icon: 'alertes',
    nameKey: 'DASHBOARD.MODULES.ALERTES.NAME',
    descKey: 'DASHBOARD.MODULES.ALERTES.DESC',
    lotLabel: null,
    routerLink: ['/alertes'],
  },
  {
    module: ModuleName.ORDONNANCES,
    category: 'reglementaire',
    icon: 'ordonnances',
    nameKey: 'DASHBOARD.MODULES.ORDONNANCES.NAME',
    descKey: 'DASHBOARD.MODULES.ORDONNANCES.DESC',
    lotLabel: null,
    routerLink: ['/ordonnances/liste'],
  },
  {
    module: ModuleName.CLIENTS,
    category: 'commerce',
    icon: 'clients',
    nameKey: 'DASHBOARD.MODULES.CLIENTS.NAME',
    descKey: 'DASHBOARD.MODULES.CLIENTS.DESC',
    lotLabel: null,
    routerLink: ['/tiers-payant/organismes'],
    subLinks: [
      { labelKey: 'TIERS_PAYANT.ORGANISMES.TITLE', routerLink: ['/tiers-payant/organismes'] },
      { labelKey: 'TIERS_PAYANT.FACTURES.TITLE', routerLink: ['/tiers-payant/factures'] },
      { labelKey: 'TIERS_PAYANT.ENVELOPPES.TITLE', routerLink: ['/tiers-payant/enveloppes'] },
    ],
  },
  {
    module: ModuleName.PILOTAGE,
    category: 'commerce',
    icon: 'pilotage',
    nameKey: 'DASHBOARD.MODULES.PILOTAGE.NAME',
    descKey: 'DASHBOARD.MODULES.PILOTAGE.DESC',
    lotLabel: null,
    routerLink: ['/pilotage'],
  },
  // Administration regroupe désormais comptes ET paramètres (identité de
  // l'officine, fiscalité) — même périmètre de rôles exact (TITULAIRE/ADMIN
  // dans MODULE_ACCESS, voir module-access.ts), fusionnés sur demande
  // explicite de l'utilisateur plutôt que deux entrées de menu séparées pour
  // un seul public. `ModuleName.PARAMETRES` reste un module à part entière
  // pour les guards de route (`/parametres/**`) — seule la navigation
  // (sidebar + tableau de bord) fusionne les deux, pas les droits d'accès.
  {
    module: ModuleName.ADMIN,
    category: 'technique',
    icon: 'admin',
    nameKey: 'DASHBOARD.MODULES.ADMIN.NAME',
    descKey: 'DASHBOARD.MODULES.ADMIN.DESC',
    lotLabel: null,
    routerLink: ['/admin/comptes'],
    subLinks: [
      { labelKey: 'ADMIN.COMPTES.TITLE', routerLink: ['/admin/comptes'] },
      { labelKey: 'ADMIN.JOURNAL.TITLE', routerLink: ['/admin/journal'] },
      { labelKey: 'PARAMETRES.CENTRE.TITLE', routerLink: ['/parametres/centre'] },
      { labelKey: 'PARAMETRES.FISCALITE.TITLE', routerLink: ['/parametres/fiscalite'] },
    ],
  },
];

export interface DashboardModuleView extends DashboardModuleDescriptor {
  disponible: boolean;
}

/**
 * Catalogue filtré par rôle, avec `disponible` dérivé. Seule source utilisée
 * à la fois par le tableau de bord (qui montre aussi les modules "Bientôt",
 * pour prévisualiser la roadmap) et par la sidebar (qui ne garde que les
 * modules disponibles — naviguer vers un écran qui n'existe pas n'a pas de
 * sens dans un menu).
 */
export function accessibleDashboardModules(roles: readonly string[]): DashboardModuleView[] {
  return DASHBOARD_MODULES.filter((m) => hasModuleAccess(roles, m.module)).map((m) => ({
    ...m,
    disponible: m.routerLink !== null,
  }));
}
