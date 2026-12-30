import { Routes } from '@angular/router';
import { authenticatedGuardGuard } from 'core/guard/authenticated.guard';
import { moduleAccessGuard } from 'core/guard/module-access.guard';
import { ModuleName } from 'core/structure/module-access';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'connection' },
  {
    path: 'connection',
    loadComponent: () => import('./authentication/login/login.component').then((m) => m.LoginComponent),
  },
  {
    // Châssis persistant (sidebar + contenu) pour tout l'espace authentifié —
    // un seul `authenticatedGuardGuard` ici protège toutes les routes filles,
    // plutôt que de le répéter sur chacune.
    path: '',
    canActivate: [authenticatedGuardGuard],
    loadComponent: () => import('./layout/shell/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        // Hors MODULE_ACCESS, comme "dashboard" ci-dessus : mot de passe,
        // thème et langue personnels, accessible à n'importe quel rôle connecté.
        path: 'profil',
        loadComponent: () => import('./profil/profil.component').then((m) => m.ProfilComponent),
      },
      {
        path: 'referentiel',
        canActivate: [moduleAccessGuard(ModuleName.REFERENTIEL)],
        loadChildren: () => import('./referentiel/referentiel.routes').then((m) => m.referentielRoutes),
      },
      {
        path: 'approvisionnement',
        canActivate: [moduleAccessGuard(ModuleName.APPROVISIONNEMENT)],
        loadChildren: () => import('./approvisionnement/approvisionnement.routes').then((m) => m.approvisionnementRoutes),
      },
      {
        path: 'stock-lots',
        canActivate: [moduleAccessGuard(ModuleName.STOCK_LOTS)],
        loadChildren: () => import('./stock-lots/stock-lots.routes').then((m) => m.stockLotsRoutes),
      },
      {
        // Module à un seul écran pour l'instant (lecture seule + state
        // machine nouvelle/vue/traitée/ignorée) — pas de sous-routes dédiées
        // comme stock-lots/vente-caisse, chargé directement ici comme /profil.
        path: 'alertes',
        canActivate: [moduleAccessGuard(ModuleName.ALERTES)],
        loadComponent: () => import('./alertes/alerte-list/alerte-list.component').then((m) => m.AlerteListComponent),
      },
      {
        path: 'pilotage',
        canActivate: [moduleAccessGuard(ModuleName.PILOTAGE)],
        loadComponent: () => import('./pilotage/pilotage.component').then((m) => m.PilotageComponent),
      },
      {
        path: 'vente-caisse',
        canActivate: [moduleAccessGuard(ModuleName.VENTE_CAISSE)],
        loadChildren: () => import('./vente-caisse/vente-caisse.routes').then((m) => m.venteCaisseRoutes),
      },
      {
        path: 'ordonnances',
        canActivate: [moduleAccessGuard(ModuleName.ORDONNANCES)],
        loadChildren: () => import('./ordonnances/ordonnances.routes').then((m) => m.ordonnancesRoutes),
      },
      {
        path: 'tiers-payant',
        canActivate: [moduleAccessGuard(ModuleName.CLIENTS)],
        loadChildren: () => import('./tiers-payant/tiers-payant.routes').then((m) => m.tiersPayantRoutes),
      },
      {
        path: 'admin',
        canActivate: [moduleAccessGuard(ModuleName.ADMIN)],
        loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes),
      },
      {
        path: 'parametres',
        canActivate: [moduleAccessGuard(ModuleName.PARAMETRES)],
        loadChildren: () => import('./parametres/parametres.routes').then((m) => m.parametresRoutes),
      },
    ],
  },
  { path: '**', redirectTo: 'connection' },
];
