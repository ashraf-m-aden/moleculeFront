import { HttpInterceptorFn, HttpErrorResponse, HttpEvent } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'services/core/auth.service';
import { catchError, switchMap, throwError, BehaviorSubject, filter, take, Observable } from 'rxjs';

let isRefreshing = false;
let refreshTokenSubject = new BehaviorSubject<any>(null);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  const authReq = req.clone({ withCredentials: true });

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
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
