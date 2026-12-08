import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from 'environments/environment';
import { UserLoad } from 'core/types/User';
import { AuthService } from 'services/core/auth.service';

export interface ChangementMotDePasse {
  ancien: string;
  nouveau: string;
}

export interface Preferences {
  theme?: string;
  langue?: string;
}

// Libre-service — reflet de molecule-plus-back/app/routes/profil.js.
// Jamais name/login/roles ici : voir CompteService (services/admin/) pour
// ça, réservé à admin/comptes.
@Injectable({ providedIn: 'root' })
export class ProfilService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${environment.apiUrl}/user/moi`;

  changerMotDePasse(input: ChangementMotDePasse): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`${this.baseUrl}/mot-de-passe`, input);
  }

  /** Met à jour le signal utilisateur local au retour — évite de recharger /user/:id juste pour ça. */
  changerPreferences(preferences: Preferences): Observable<UserLoad> {
    return this.http
      .patch<UserLoad>(`${this.baseUrl}/preferences`, preferences)
      .pipe(tap((user) => this.auth.mettreAJourPreferences(user)));
  }
}
