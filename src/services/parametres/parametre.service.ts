import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Parametre, ParametreInput } from 'core/types/Parametre';

@Injectable({ providedIn: 'root' })
export class ParametreService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/parametres`;

  /** Toujours un seul document — pas de notion d'id, le backend le crée au premier appel s'il n'existe pas encore. */
  get(): Observable<Parametre> {
    return this.http.get<Parametre>(this.baseUrl);
  }

  update(input: ParametreInput): Observable<Parametre> {
    return this.http.put<Parametre>(this.baseUrl, input);
  }

  /**
   * Action séparée et volontaire : réécrit `tauxTVA` sur tous les produits
   * actifs avec la valeur de `tauxTVADefaut` déjà enregistrée. Ne JAMAIS
   * appeler automatiquement après `update()` — voir CLAUDE.md, "imposer
   * globalement" admettait 3 lectures possibles, celle-ci est la plus
   * radicale et ne doit jamais arriver sans un geste explicite de l'opérateur.
   */
  appliquerTauxTVA(): Observable<{ produitsModifies: number }> {
    return this.http.post<{ produitsModifies: number }>(`${this.baseUrl}/appliquer-tva`, {});
  }
}
