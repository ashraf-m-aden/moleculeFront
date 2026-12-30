import { Routes } from '@angular/router';
import { moduleAccessGuard } from 'core/guard/module-access.guard';
import { ModuleName } from 'core/structure/module-access';

// Le module "admin" n'a qu'un niveau 'ecriture' dans MODULE_ACCESS (pas de 'lecture' séparée) —
// la garde posée sur la route parente (app.routes.ts, niveau par défaut 'any') suffit donc déjà à
// n'autoriser que Titulaire/Admin à voir la liste ; les routes de formulaire répètent 'ecriture'
// explicitement par cohérence avec le module referentiel, même si ici les deux ensembles de rôles
// sont identiques.
export const adminRoutes: Routes = [
  {
    path: 'journal',
    loadComponent: () => import('./journal/journal-list.component').then((m) => m.JournalListComponent),
  },
  { path: '', redirectTo: 'comptes', pathMatch: 'full' },
  {
    path: 'comptes',
    loadComponent: () => import('./comptes/compte-list/compte-list.component').then((m) => m.CompteListComponent),
  },
  {
    path: 'comptes/nouveau',
    canActivate: [moduleAccessGuard(ModuleName.ADMIN, 'ecriture')],
    loadComponent: () => import('./comptes/compte-form/compte-form.component').then((m) => m.CompteFormComponent),
  },
  {
    path: 'comptes/:id',
    canActivate: [moduleAccessGuard(ModuleName.ADMIN, 'ecriture')],
    loadComponent: () => import('./comptes/compte-form/compte-form.component').then((m) => m.CompteFormComponent),
  },
];
