import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { Vente, VenteInput } from 'core/types/Vente';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class VenteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/ventes`;

  creer(input: VenteInput): Observable<Vente> {
    return this.http.post<Vente>(this.baseUrl, input);
  }

  get(id: string): Observable<Vente> {
    return this.http.get<Vente>(`${this.baseUrl}/${id}`);
  }

  listPagine(query: { sessionCaisse?: string; page?: number; limite?: number } = {}): Observable<Page<Vente>> {
    let params = new HttpParams();
    if (query.sessionCaisse) params = params.set('sessionCaisse', query.sessionCaisse);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<Vente[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  annuler(id: string, motif: string): Observable<Vente> {
    return this.http.post<Vente>(`${this.baseUrl}/${id}/annuler`, { motif });
  }
}
