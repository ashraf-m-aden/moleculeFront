import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { LigneReassort } from 'core/types/Reassort';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class ReassortService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/commandes-fournisseur/reassort`;

  listPagine(query: { criticite?: string; page?: number; limite?: number } = {}): Observable<Page<LigneReassort>> {
    let params = new HttpParams();
    if (query.criticite) params = params.set('criticite', query.criticite);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<LigneReassort[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }
}
