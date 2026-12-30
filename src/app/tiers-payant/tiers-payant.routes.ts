import { Routes } from '@angular/router';

export const tiersPayantRoutes: Routes = [
  { path: '', redirectTo: 'organismes', pathMatch: 'full' },
  {
    path: 'organismes',
    loadComponent: () => import('./organisme-list/organisme-list.component').then((m) => m.OrganismeListComponent),
  },
  {
    path: 'factures',
    loadComponent: () => import('./facture-list/facture-list.component').then((m) => m.FactureListComponent),
  },
  {
    path: 'enveloppes',
    loadComponent: () => import('./enveloppe-list/enveloppe-list.component').then((m) => m.EnveloppeListComponent),
  },
  {
    path: 'enveloppes/:id',
    loadComponent: () => import('./enveloppe-detail/enveloppe-detail.component').then((m) => m.EnveloppeDetailComponent),
  },
];
