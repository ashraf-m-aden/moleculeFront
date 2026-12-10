import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { Ordonnance, OrdonnanceInput, DelivranceInput, StatutOrdonnance } from 'core/types/Ordonnance';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class OrdonnanceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/ordonnances`;

  creer(input: OrdonnanceInput): Observable<Ordonnance> {
    return this.http.post<Ordonnance>(this.baseUrl, input);
  }

  listPagine(
    query: { patient?: string; statut?: StatutOrdonnance; dateDebut?: string; dateFin?: string; page?: number; limite?: number } = {},
  ): Observable<Page<Ordonnance>> {
    let params = new HttpParams();
    if (query.patient) params = params.set('patient', query.patient);
    if (query.statut) params = params.set('statut', query.statut);
    if (query.dateDebut) params = params.set('dateDebut', query.dateDebut);
    if (query.dateFin) params = params.set('dateFin', query.dateFin);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<Ordonnance[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  get(id: string): Observable<Ordonnance> {
    return this.http.get<Ordonnance>(`${this.baseUrl}/${id}`);
  }

  /** Enregistre une ou plusieurs délivrances (partielles ou complètes) sur le cycle courant — toutes validées avant d'en appliquer aucune. */
  delivrer(id: string, lignes: DelivranceInput[]): Observable<Ordonnance> {
    return this.http.post<Ordonnance>(`${this.baseUrl}/${id}/delivrer`, { lignes });
  }

  /** Ouvre un nouveau cycle — refusé (409) si épuisé ou trop précoce. */
  renouveler(id: string): Observable<Ordonnance> {
    return this.http.post<Ordonnance>(`${this.baseUrl}/${id}/renouveler`, {});
  }
}
