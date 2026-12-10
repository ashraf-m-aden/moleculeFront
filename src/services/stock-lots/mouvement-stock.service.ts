import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { MouvementStock } from 'core/types/MouvementStock';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class MouvementStockService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/mouvements-stock`;

  /** L'API exige produit OU lot — jamais les deux absents (évite un export complet du journal). */
  listPagine(query: { produit?: string; lot?: string; page?: number; limite?: number }): Observable<Page<MouvementStock>> {
    let params = new HttpParams();
    if (query.produit) params = params.set('produit', query.produit);
    if (query.lot) params = params.set('lot', query.lot);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 10));

    return this.http.get<MouvementStock[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }
}
