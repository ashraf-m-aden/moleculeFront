import { Routes } from '@angular/router';
import { moduleAccessGuard } from 'core/guard/module-access.guard';
import { ModuleName } from 'core/structure/module-access';

// Garde de module déjà posée en amont (sur la route parente 'referentiel' dans
// app.routes.ts) avec le niveau par défaut 'any' — lecture ou écriture suffit
// pour voir les listes. Seules les routes de formulaire exigent explicitement
// 'ecriture', puisque Caissier/Magasinier/Comptable etc. n'ont que la lecture
// sur ce module (voir core/structure/module-access.ts).
export const referentielRoutes: Routes = [
  { path: '', redirectTo: 'produits', pathMatch: 'full' },
  {
    path: 'produits',
    loadComponent: () =>
      import('./produits/produit-list/produit-list.component').then((m) => m.ProduitListComponent),
  },
  {
    path: 'produits/nouveau',
    canActivate: [moduleAccessGuard(ModuleName.REFERENTIEL, 'ecriture')],
    loadComponent: () =>
      import('./produits/produit-form/produit-form.component').then((m) => m.ProduitFormComponent),
  },
  {
    path: 'produits/:id',
    canActivate: [moduleAccessGuard(ModuleName.REFERENTIEL, 'ecriture')],
    loadComponent: () =>
      import('./produits/produit-form/produit-form.component').then((m) => m.ProduitFormComponent),
  },
  {
    path: 'fournisseurs',
    loadComponent: () =>
      import('./fournisseurs/fournisseur-list/fournisseur-list.component').then((m) => m.FournisseurListComponent),
  },
  {
    path: 'fournisseurs/nouveau',
    canActivate: [moduleAccessGuard(ModuleName.REFERENTIEL, 'ecriture')],
    loadComponent: () =>
      import('./fournisseurs/fournisseur-form/fournisseur-form.component').then((m) => m.FournisseurFormComponent),
  },
  {
    path: 'fournisseurs/:id',
    canActivate: [moduleAccessGuard(ModuleName.REFERENTIEL, 'ecriture')],
    loadComponent: () =>
      import('./fournisseurs/fournisseur-form/fournisseur-form.component').then((m) => m.FournisseurFormComponent),
  },
];
