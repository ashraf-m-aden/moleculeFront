import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from 'services/core/auth.service';

export const authenticatedGuardGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const isConnected = await authService.isAuthenticated();

  if (isConnected) {
    return true;
  }

  router.navigate(['/connection']);
  return false;
};
