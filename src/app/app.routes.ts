import { Routes } from '@angular/router';
import { authenticatedGuardGuard } from 'core/guard/authenticated.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'connection', pathMatch: 'full' },
  {
    path: 'connection',
    loadComponent: () => import('./authentication/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authenticatedGuardGuard],
    loadComponent: () => import('./dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  { path: '**', redirectTo: 'connection' },
];
