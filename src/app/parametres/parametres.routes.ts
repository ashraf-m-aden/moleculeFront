import { Routes } from '@angular/router';

// Le module "parametres" n'a qu'un niveau 'ecriture' dans MODULE_ACCESS
// (même raisonnement que "admin") — la garde posée sur la route parente
// (app.routes.ts) suffit déjà, pas de garde supplémentaire par écran ici.
export const parametresRoutes: Routes = [
  { path: '', redirectTo: 'centre', pathMatch: 'full' },
  {
    path: 'centre',
    loadComponent: () => import('./centre/centre.component').then((m) => m.CentreComponent),
  },
  {
    path: 'fiscalite',
    loadComponent: () => import('./fiscalite/fiscalite.component').then((m) => m.FiscaliteComponent),
  },
  {
    // Seuils de déclenchement des alertes (§11). Vit dans "parametres" et
    // pas dans le module "alertes" : c'est un réglage d'officine décidé par
    // le titulaire, pas une action sur une alerte — et le module alertes
    // n'a qu'un niveau "destinataire", qui n'autorise aucune écriture.
    path: 'alertes',
    loadComponent: () => import('./alertes/parametres-alertes.component').then((m) => m.ParametresAlertesComponent),
  },
];
