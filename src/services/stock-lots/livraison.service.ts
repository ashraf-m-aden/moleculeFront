import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { Livraison } from 'core/types/Livraison';
import { Page } from 'core/types/Page';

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

  /** Variante paginée pour l'écran de liste — voir ProduitService.listPagine pour le détail du contrat. */
  listPagine(
    query: {
      commandeFournisseur?: string;
      fournisseur?: string;
      dateDebut?: string;
      dateFin?: string;
      page?: number;
      limite?: number;
    } = {},
  ): Observable<Page<Livraison>> {
    let params = new HttpParams();
    if (query.commandeFournisseur) params = params.set('commandeFournisseur', query.commandeFournisseur);
    if (query.fournisseur) params = params.set('fournisseur', query.fournisseur);
    if (query.dateDebut) params = params.set('dateDebut', query.dateDebut);
    if (query.dateFin) params = params.set('dateFin', query.dateFin);
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<Livraison[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  get(id: string): Observable<Livraison> {
    return this.http.get<Livraison>(`${this.baseUrl}/${id}`);
  }
}
