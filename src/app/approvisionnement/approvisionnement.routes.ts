import { Routes } from '@angular/router';
import { rolesGuard } from 'core/guard/roles.guard';
import { ROLES_GESTION_COMMANDES } from 'core/structure/approvisionnement-roles';

// Garde de module déjà posée en amont (route parente 'approvisionnement' dans
// app.routes.ts). Seules les routes de création/modification d'une commande
// exigent en plus le rôle Titulaire/Gestionnaire (voir
// core/structure/approvisionnement-roles.ts) — la réception reste ouverte à
// tout le niveau "ecriture" du module.
export const approvisionnementRoutes: Routes = [
  { path: '', redirectTo: 'commandes', pathMatch: 'full' },
  {
    path: 'reassort',
    canActivate: [rolesGuard(...ROLES_GESTION_COMMANDES)],
    loadComponent: () => import('./reassort/reassort-list/reassort-list.component').then((m) => m.ReassortListComponent),
  },
  {
    path: 'commandes',
    loadComponent: () =>
      import('./commandes/commande-list/commande-list.component').then((m) => m.CommandeListComponent),
  },
  {
    path: 'commandes/nouvelle',
    canActivate: [rolesGuard(...ROLES_GESTION_COMMANDES)],
    loadComponent: () =>
      import('./commandes/commande-form/commande-form.component').then((m) => m.CommandeFormComponent),
  },
  {
    path: 'commandes/:id',
    loadComponent: () =>
      import('./commandes/commande-detail/commande-detail.component').then((m) => m.CommandeDetailComponent),
  },
  {
    path: 'commandes/:id/modifier',
    canActivate: [rolesGuard(...ROLES_GESTION_COMMANDES)],
    loadComponent: () =>
      import('./commandes/commande-form/commande-form.component').then((m) => m.CommandeFormComponent),
  },
  {
    path: 'commandes/:id/reception',
    loadComponent: () => import('./commandes/reception/reception.component').then((m) => m.ReceptionComponent),
  },
];
