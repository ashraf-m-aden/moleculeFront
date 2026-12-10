import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { Fournisseur, FournisseurInput } from 'core/types/Fournisseur';
import { RapportImport } from 'core/types/Import';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class FournisseurService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/fournisseurs`;

  list(query: { q?: string } = {}): Observable<Fournisseur[]> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);

    return this.http.get<Fournisseur[]>(this.baseUrl, { params });
  }

  /** Variante paginée pour l'écran de liste principal — voir ProduitService.listPagine pour le détail du contrat. */
  listPagine(
    query: { q?: string; type?: string; enabled?: boolean; page?: number; limite?: number } = {},
  ): Observable<Page<Fournisseur>> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);
    if (query.type) params = params.set('type', query.type);
    if (query.enabled !== undefined) params = params.set('enabled', String(query.enabled));
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<Fournisseur[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  get(id: string): Observable<Fournisseur> {
    return this.http.get<Fournisseur>(`${this.baseUrl}/${id}`);
  }

  create(input: FournisseurInput): Observable<Fournisseur> {
    return this.http.post<Fournisseur>(this.baseUrl, input);
  }

  update(id: string, input: FournisseurInput): Observable<Fournisseur> {
    return this.http.put<Fournisseur>(`${this.baseUrl}/${id}`, input);
  }

  disable(id: string): Observable<Fournisseur> {
    return this.http.delete<Fournisseur>(`${this.baseUrl}/${id}`);
  }

  enable(id: string): Observable<Fournisseur> {
    return this.http.put<Fournisseur>(`${this.baseUrl}/${id}`, { enabled: true });
  }

  importer(csv: string): Observable<RapportImport> {
    return this.http.post<RapportImport>(`${this.baseUrl}/import`, { csv });
  }
}
