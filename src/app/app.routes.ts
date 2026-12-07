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
        path: 'vente-caisse',
        canActivate: [moduleAccessGuard(ModuleName.VENTE_CAISSE)],
        loadChildren: () => import('./vente-caisse/vente-caisse.routes').then((m) => m.venteCaisseRoutes),
      },
      {
        path: 'admin',
        canActivate: [moduleAccessGuard(ModuleName.ADMIN)],
        loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes),
      },
    ],
  },
  { path: '**', redirectTo: 'connection' },
];
