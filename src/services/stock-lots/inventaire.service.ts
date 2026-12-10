import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { Inventaire, InventaireInput, InventaireResume } from 'core/types/Inventaire';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class InventaireService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/inventaires`;

  list(): Observable<InventaireResume[]> {
    return this.http.get<InventaireResume[]>(this.baseUrl);
  }

  /** Variante paginée pour l'écran de liste — voir ProduitService.listPagine pour le détail du contrat. */
  listPagine(
    query: { dateDebut?: string; dateFin?: string; avecEcarts?: boolean; page?: number; limite?: number } = {},
  ): Observable<Page<InventaireResume>> {
    let params = new HttpParams();
    if (query.dateDebut) params = params.set('dateDebut', query.dateDebut);
    if (query.dateFin) params = params.set('dateFin', query.dateFin);
    if (query.avecEcarts) params = params.set('avecEcarts', String(query.avecEcarts));
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<InventaireResume[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  get(id: string): Observable<Inventaire> {
    return this.http.get<Inventaire>(`${this.baseUrl}/${id}`);
  }

  creer(input: InventaireInput): Observable<Inventaire> {
    return this.http.post<Inventaire>(this.baseUrl, input);
  }
}
