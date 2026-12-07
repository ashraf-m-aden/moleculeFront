import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Lot } from 'core/types/Lot';

@Injectable({ providedIn: 'root' })
export class LotService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/lots`;

  list(query: { q?: string; produit?: string; statut?: string } = {}): Observable<Lot[]> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);
    if (query.produit) params = params.set('produit', query.produit);
    if (query.statut) params = params.set('statut', query.statut);

    return this.http.get<Lot[]>(this.baseUrl, { params });
  }

  get(id: string): Observable<Lot> {
    return this.http.get<Lot>(`${this.baseUrl}/${id}`);
  }
}
