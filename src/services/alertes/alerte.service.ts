import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { Alerte, TypeAlerte, CriticiteAlerte, StatutAlerte } from 'core/types/Alerte';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class AlerteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/alertes`;

  /**
   * LECTURE SEULE. Cette méthode redéclenchait la détection côté serveur à
   * chaque appel ; ce n'est plus le cas depuis que le backend a un
   * planificateur (`services/planificateur-alertes.js`). Deux conséquences
   * pour cet écran : ouvrir la liste ne coûte plus un balayage du catalogue,
   * et la fraîcheur ne dépend plus de qui regarde — mais il faut `detecter()`
   * pour forcer un balayage immédiat après une action.
   */
  listPagine(
    query: { statut?: StatutAlerte; criticite?: CriticiteAlerte; type?: TypeAlerte; page?: number; limite?: number } = {},
  ): Observable<Page<Alerte>> {
    let params = new HttpParams();
    if (query.statut) params = params.set('statut', query.statut);
    if (query.criticite) params = params.set('criticite', query.criticite);
    if (query.type) params = params.set('type', query.type);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<Alerte[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  /**
   * Compte seul. Sans `statut` : nouvelle+vue ("encore active"). Avec
   * `statut: 'nouvelle'` : strictement "jamais encore vue" — ce que demande
   * la cloche du châssis.
   */
  compte(statut?: StatutAlerte): Observable<{ total: number }> {
    let params = new HttpParams();
    if (statut) params = params.set('statut', statut);
    return this.http.get<{ total: number }>(`${this.baseUrl}/compte`, { params });
  }

  /**
   * Force un balayage immédiat côté serveur (« Rafraîchir »). Le
   * planificateur couvre le cas général ; celui-ci couvre le cas où
   * l'opérateur VIENT d'agir et veut voir le résultat sans attendre le
   * prochain tour d'horloge — il réceptionne une livraison, revient sur les
   * alertes, et la rupture doit avoir disparu. Sans danger à répéter : le
   * serveur partage un balayage déjà en cours au lieu d'en lancer un second.
   */
  detecter(): Observable<{ total: number }> {
    return this.http.post<{ total: number }>(`${this.baseUrl}/detecter`, {});
  }

  marquerVue(id: string): Observable<Alerte> {
    return this.http.post<Alerte>(`${this.baseUrl}/${id}/vue`, {});
  }

  /** Bascule en masse toutes les "nouvelle" visibles par l'appelant vers "vue" — jamais les traitées/ignorées. */
  marquerToutesVues(): Observable<{ misesAJour: number }> {
    return this.http.post<{ misesAJour: number }>(`${this.baseUrl}/marquer-toutes-vues`, {});
  }

  traiter(id: string): Observable<Alerte> {
    return this.http.post<Alerte>(`${this.baseUrl}/${id}/traiter`, {});
  }

  ignorer(id: string, motif: string): Observable<Alerte> {
    return this.http.post<Alerte>(`${this.baseUrl}/${id}/ignorer`, { motif });
  }
}
