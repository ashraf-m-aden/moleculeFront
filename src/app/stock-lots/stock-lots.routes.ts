import { Routes } from '@angular/router';

// Module en lecture seule pour l'instant (consultation des lots/mouvements
// déjà créés par la réception, voir CLAUDE.md) — aucune route d'écriture,
// garde de module déjà posée en amont sur la route parente dans app.routes.ts.
export const stockLotsRoutes: Routes = [
  { path: '', redirectTo: 'lots', pathMatch: 'full' },
  {
    path: 'lots',
    loadComponent: () => import('./lots/lot-list/lot-list.component').then((m) => m.LotListComponent),
  },
  {
    path: 'lots/:id',
    loadComponent: () => import('./lots/lot-detail/lot-detail.component').then((m) => m.LotDetailComponent),
  },
];
