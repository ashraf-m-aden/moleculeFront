import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Livraison } from 'core/types/Livraison';

@Injectable({ providedIn: 'root' })
export class LivraisonService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/livraisons`;

  list(query: { commandeFournisseur?: string; fournisseur?: string } = {}): Observable<Livraison[]> {
    let params = new HttpParams();
    if (query.commandeFournisseur) params = params.set('commandeFournisseur', query.commandeFournisseur);
    if (query.fournisseur) params = params.set('fournisseur', query.fournisseur);

    return this.http.get<Livraison[]>(this.baseUrl, { params });
  }

  get(id: string): Observable<Livraison> {
    return this.http.get<Livraison>(`${this.baseUrl}/${id}`);
  }
}
