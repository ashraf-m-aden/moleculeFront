import { HttpInterceptorFn, HttpErrorResponse, HttpEvent } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'services/core/auth.service';
import { catchError, switchMap, throwError, BehaviorSubject, filter, take, Observable } from 'rxjs';

let isRefreshing = false;
let refreshTokenSubject = new BehaviorSubject<any>(null);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  // Résolu à la demande (`injector.get(...)`, pas `inject(AuthService)` ici) :
  // AuthService injecte lui-même TranslateService, dont la construction
  // déclenche un appel HTTP (chargement de fr.json) qui repasse par cet
  // intercepteur — injecter AuthService à chaud à ce moment précis
  // provoquait un NG0200 (dépendance circulaire, AuthService déjà en cours
  // de construction). Reporter la résolution à l'intérieur du catchError,
  // où elle n'a lieu qu'en cas d'erreur réelle, évite ce cas.
  const injector = inject(Injector);

  const authReq = req.clone({ withCredentials: true });

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const authService = injector.get(AuthService);

      if (
        error.status === 401 &&
        (error.error?.code === 'TOKEN_EXPIRED' || error.error?.code === 'NO_TOKEN') &&
        !req.url.includes('/refresh')
      ) {
        return handle401Error(authReq, next, authService, router);
      }

      if (error.status === 401) {
        authService.logout().subscribe({
          complete: () => router.navigate(['/connection']),
          error: () => {
            authService.clearLocalData();
            router.navigate(['/connection']);
          },
        });
        return throwError(() => error);
      }

      return throwError(() => error);
    }),
  );
};

function handle401Error(
  request: any,
  next: any,
  authService: AuthService,
  router: Router,
): Observable<HttpEvent<unknown>> {
  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null);

    return authService.refreshToken().pipe(
      switchMap((): Observable<HttpEvent<unknown>> => {
        isRefreshing = false;
        refreshTokenSubject.next(true);
        return next(request.clone({ withCredentials: true }));
      }),
      catchError((err) => {
        isRefreshing = false;
        refreshTokenSubject.next(null);

        authService.logout().subscribe({
          complete: () => router.navigate(['/connection']),
          error: () => {
            authService.clearLocalData();
            router.navigate(['/connection']);
          },
        });

        return throwError(() => err);
      }),
    );
  }

  return refreshTokenSubject.pipe(
    filter((result) => result !== null),
    take(1),
    switchMap(() => next(request.clone({ withCredentials: true }))),
  ) as Observable<HttpEvent<unknown>>;
}
