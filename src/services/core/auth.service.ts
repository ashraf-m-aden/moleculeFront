import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { TranslateService } from '@ngx-translate/core';
import { environment } from 'environments/environment';
import { UserLoad } from 'core/types/User';
import { ThemeService } from 'services/core/theme.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly themeService = inject(ThemeService);
  private readonly translate = inject(TranslateService);

  private readonly userSignal = signal<UserLoad | null>(null);
  readonly user = this.userSignal.asReadonly();

  private isAuthenticatedEnCours: Promise<boolean> | null = null;

  /**
   * Seul point d'entrée qui pose `userSignal` — applique aussi le thème et
   * la langue enregistrés sur le compte à chaque chargement (connexion,
   * reprise de session, ou modification depuis /profil), pour qu'aucun
   * appelant n'ait à y penser séparément.
   */
  private definirUtilisateur(user: UserLoad): void {
    this.userSignal.set(user);
    this.themeService.appliquer(user.theme);
    this.translate.use(user.langue || 'fr');
  }

  login(login: string, password: string): Observable<{ user: UserLoad }> {
    return this.http
      .post<{ user: UserLoad }>(
        `${environment.apiUrl}/user/login`,
        { login, password },
        { withCredentials: true },
      )
      .pipe(
        tap(({ user }) => {
          this.definirUtilisateur(user);
          localStorage.setItem('id', user._id);
        }),
      );
  }

  /** Appelé par ProfilService après un changement de thème/langue réussi — évite un aller-retour réseau superflu. */
  mettreAJourPreferences(partiel: Partial<Pick<UserLoad, 'theme' | 'langue'>>): void {
    const actuel = this.userSignal();
    if (!actuel) return;
    this.definirUtilisateur({ ...actuel, ...partiel });
  }

  logout(): Observable<any> {
    return this.http.post(`${environment.apiUrl}/user/logout`, {}, { withCredentials: true }).pipe(
      tap(() => this.clearLocalData()),
      catchError(() => {
        this.clearLocalData();
        return of({ success: false });
      }),
    );
  }

  refreshToken(): Observable<any> {
    return this.http.post(`${environment.apiUrl}/user/refresh`, {}, { withCredentials: true }).pipe(
      catchError((err) => {
        this.clearLocalData();
        throw err;
      }),
    );
  }

  /**
   * Un seul appel réseau en vol même si plusieurs guards s'évaluent pour
   * la même navigation — même pattern que Totalis (AuthService.isAuthenticated).
   */
  isAuthenticated(): Promise<boolean> {
    if (this.isAuthenticatedEnCours) {
      return this.isAuthenticatedEnCours;
    }

    this.isAuthenticatedEnCours = this.verifierAuthentification().finally(() => {
      this.isAuthenticatedEnCours = null;
    });

    return this.isAuthenticatedEnCours;
  }

  private async verifierAuthentification(): Promise<boolean> {
    if (this.userSignal()) {
      return true;
    }

    const userId = localStorage.getItem('id');
    if (!userId) {
      return false;
    }

    try {
      const user = await firstValueFrom(
        this.http.get<UserLoad>(`${environment.apiUrl}/user/${userId}`, { withCredentials: true }),
      );

      if (!user) {
        this.clearLocalData();
        return false;
      }

      this.definirUtilisateur(user);
      return true;
    } catch {
      this.clearLocalData();
      return false;
    }
  }

  isLoggedIn(): boolean {
    return !!this.userSignal();
  }

  clearLocalData(): void {
    this.userSignal.set(null);
    localStorage.removeItem('id');
  }
}
