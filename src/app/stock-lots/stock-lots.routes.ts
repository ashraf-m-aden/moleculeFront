import { Routes } from '@angular/router';

// Module en lecture seule pour l'essentiel (consultation des lots/mouvements
// déjà créés par la réception, historique des livraisons) — seule exception
// : la saisie d'un comptage d'inventaire (`inventaires/nouveau`), gardée côté
// composant (peutCompter()) et côté serveur (POST /inventaires), pas par un
// guard de route dédié — même niveau 'ecriture' que le reste du module.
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
  {
    path: 'livraisons',
    loadComponent: () => import('./livraisons/livraison-list/livraison-list.component').then((m) => m.LivraisonListComponent),
  },
  {
    path: 'livraisons/:id',
    loadComponent: () => import('./livraisons/livraison-detail/livraison-detail.component').then((m) => m.LivraisonDetailComponent),
  },
  {
    path: 'inventaires',
    loadComponent: () => import('./inventaires/inventaire-list/inventaire-list.component').then((m) => m.InventaireListComponent),
  },
  {
    path: 'inventaires/nouveau',
    loadComponent: () => import('./inventaires/inventaire-form/inventaire-form.component').then((m) => m.InventaireFormComponent),
  },
  {
    path: 'inventaires/:id',
    loadComponent: () => import('./inventaires/inventaire-detail/inventaire-detail.component').then((m) => m.InventaireDetailComponent),
  },
];
