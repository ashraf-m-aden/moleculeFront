// core/guard/roles.guard.ts
//
// Même forme que module-access.guard.ts, mais piloté par une liste de rôles
// explicite plutôt que par ModuleName — pour les quelques contrôles plus fins
// qu'un module entier (voir role.ts, hasAnyRole). À ne poser qu'en complément
// d'un moduleAccessGuard déjà présent sur la route parente, jamais seul.

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from 'services/core/auth.service';
import { Role, hasAnyRole } from 'core/structure/role';

export function rolesGuard(...roles: Role[]): CanActivateFn {
  return async () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const isConnected = await authService.isAuthenticated();
    if (!isConnected) {
      router.navigate(['/connection']);
      return false;
    }

    const userRoles = authService.user()?.roles ?? [];
    if (hasAnyRole(userRoles, ...roles)) {
      return true;
    }

    router.navigate(['/approvisionnement/commandes']);
    return false;
  };
}
