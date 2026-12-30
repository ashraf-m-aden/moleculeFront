import { Routes } from '@angular/router';

export const ordonnancesRoutes: Routes = [
  { path: '', redirectTo: 'liste', pathMatch: 'full' },
  {
    path: 'liste',
    loadComponent: () => import('./ordonnance-list/ordonnance-list.component').then((m) => m.OrdonnanceListComponent),
  },
  // La saisie se fait en dialogue depuis la liste.
  { path: 'nouvelle', redirectTo: 'liste' },
  {
    path: ':id',
    loadComponent: () => import('./ordonnance-detail/ordonnance-detail.component').then((m) => m.OrdonnanceDetailComponent),
  },
];
