import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { MouvementStock } from 'core/types/MouvementStock';

@Injectable({ providedIn: 'root' })
export class MouvementStockService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/mouvements-stock`;

  /** L'API exige produit OU lot — jamais les deux absents (évite un export complet du journal). */
  list(query: { produit?: string; lot?: string }): Observable<MouvementStock[]> {
    let params = new HttpParams();
    if (query.produit) params = params.set('produit', query.produit);
    if (query.lot) params = params.set('lot', query.lot);

    return this.http.get<MouvementStock[]>(this.baseUrl, { params });
  }
}
