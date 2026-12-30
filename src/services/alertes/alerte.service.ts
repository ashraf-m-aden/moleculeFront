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
   * Redéclenche la détection côté serveur à chaque appel — voir
   * molecule-plus-back/app/services/alertes.js : pas de planificateur, la
   * fraîcheur de la liste dépend de sa consultation.
   */
  listPagine(
    query: { statut?: StatutAlerte | 'active'; criticite?: CriticiteAlerte; type?: TypeAlerte; page?: number; limite?: number } = {},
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
   * Compte seul, sans redéclencher la détection — voir le commentaire de la
   * route. Sans `statut` : nouvelle+vue ("encore active"). Avec
   * `statut: 'nouvelle'` : strictement "jamais encore vue" — ce que demande
   * la cloche du châssis.
   */
  compte(statut?: StatutAlerte): Observable<{ total: number }> {
    let params = new HttpParams();
    if (statut) params = params.set('statut', statut);
    return this.http.get<{ total: number }>(`${this.baseUrl}/compte`, { params });
  }

  repartition(query: { statut?: StatutAlerte | 'active'; type?: TypeAlerte } = {}): Observable<Record<CriticiteAlerte, number>> {
    let params = new HttpParams();
    if (query.statut) params = params.set('statut', query.statut);
    if (query.type) params = params.set('type', query.type);
    return this.http.get<Record<CriticiteAlerte, number>>(`${this.baseUrl}/repartition`, { params });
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
