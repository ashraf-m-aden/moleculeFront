import { Routes } from '@angular/router';

export const ordonnancesRoutes: Routes = [
  { path: '', redirectTo: 'liste', pathMatch: 'full' },
  {
    path: 'liste',
    loadComponent: () => import('./ordonnance-list/ordonnance-list.component').then((m) => m.OrdonnanceListComponent),
  },
  {
    path: 'nouvelle',
    loadComponent: () => import('./ordonnance-form/ordonnance-form.component').then((m) => m.OrdonnanceFormComponent),
  },
  {
    path: ':id',
    loadComponent: () => import('./ordonnance-detail/ordonnance-detail.component').then((m) => m.OrdonnanceDetailComponent),
  },
];
