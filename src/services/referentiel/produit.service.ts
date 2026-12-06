import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Produit, ProduitInput } from 'core/types/Produit';
import { RapportImport } from 'core/types/Import';

@Injectable({ providedIn: 'root' })
export class ProduitService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/produits`;

  list(query: { q?: string; rayon?: string } = {}): Observable<Produit[]> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);
    if (query.rayon) params = params.set('rayon', query.rayon);

    return this.http.get<Produit[]>(this.baseUrl, { params });
  }

  get(id: string): Observable<Produit> {
    return this.http.get<Produit>(`${this.baseUrl}/${id}`);
  }

  create(input: ProduitInput): Observable<Produit> {
    return this.http.post<Produit>(this.baseUrl, input);
  }

  update(id: string, input: ProduitInput): Observable<Produit> {
    return this.http.put<Produit>(`${this.baseUrl}/${id}`, input);
  }

  /** Désactivation (soft delete) — jamais de suppression définitive, voir le modèle backend. */
  disable(id: string): Observable<Produit> {
    return this.http.delete<Produit>(`${this.baseUrl}/${id}`);
  }

  enable(id: string): Observable<Produit> {
    return this.http.put<Produit>(`${this.baseUrl}/${id}`, { enabled: true });
  }

  importer(csv: string): Observable<RapportImport> {
    return this.http.post<RapportImport>(`${this.baseUrl}/import`, { csv });
  }
}
