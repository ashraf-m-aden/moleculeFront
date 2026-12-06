// core/guard/module-access.guard.ts
//
// Guard générique piloté par une table déclarative, même esprit que
// authenticated.guard.ts mais pour l'autorisation (quel rôle peut faire quoi)
// plutôt que l'authentification (es-tu connecté). Les deux se composent :
//
//   canActivate: [authenticatedGuardGuard, moduleAccessGuard(ModuleName.ADMIN)]
//
// Pattern de guard générique + table déclarative repris de Totalis
// (core/guard/has-role-guard.guard.ts), adapté à l'état actuel du repo :
// pas de store NgRx branché, donc lecture du rôle via le signal exposé par
// AuthService plutôt que via un sélecteur de store.

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from 'services/core/auth.service';
import { ModuleName, ModuleAccessLevel, hasModuleAccess } from 'core/structure/module-access';

export function moduleAccessGuard(module: ModuleName, level: ModuleAccessLevel = 'any'): CanActivateFn {
  return async () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const isConnected = await authService.isAuthenticated();
    if (!isConnected) {
      router.navigate(['/connection']);
      return false;
    }

    const roles = authService.user()?.roles ?? [];
    if (hasModuleAccess(roles, module, level)) {
      return true;
    }

    router.navigate(['/dashboard']);
    return false;
  };
}
