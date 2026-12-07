import { Routes } from '@angular/router';

// Garde de module déjà posée en amont (route parente dans app.routes.ts).
// Pas de rolesGuard supplémentaire sur ces routes : les permissions fines
// (annulation, fermeture de session d'autrui, dispensation) sont vérifiées
// côté serveur et masquées côté composant (peutAnnuler(), peutFermer()),
// jamais bloquées au niveau de la route elle-même — contrairement à
// approvisionnement/commandes/nouvelle, ici chaque rôle `ecriture` du module
// peut légitimement atteindre chaque écran, seule l'action change.
export const venteCaisseRoutes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./vente-accueil/vente-accueil.component').then((m) => m.VenteAccueilComponent) },
  {
    path: 'comptoir',
    loadComponent: () => import('./vente-comptoir/vente-comptoir.component').then((m) => m.VenteComptoirComponent),
  },
  {
    path: 'ventes',
    loadComponent: () => import('./vente-list/vente-list.component').then((m) => m.VenteListComponent),
  },
  {
    path: 'ventes/:id',
    loadComponent: () => import('./vente-detail/vente-detail.component').then((m) => m.VenteDetailComponent),
  },
  {
    path: 'sessions',
    loadComponent: () => import('./session-list/session-list.component').then((m) => m.SessionListComponent),
  },
  {
    path: 'sessions/:id',
    loadComponent: () => import('./session-detail/session-detail.component').then((m) => m.SessionDetailComponent),
  },
];
