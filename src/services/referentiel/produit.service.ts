import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { Produit, ProduitInput } from 'core/types/Produit';
import { RapportImport } from 'core/types/Import';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class ProduitService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/produits`;

  list(query: { q?: string; rayon?: string; enabled?: boolean } = {}): Observable<Produit[]> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);
    if (query.rayon) params = params.set('rayon', query.rayon);
    if (query.enabled !== undefined) params = params.set('enabled', String(query.enabled));

    return this.http.get<Produit[]>(this.baseUrl, { params });
  }

  /**
   * Variante paginée, pour l'écran de liste principal uniquement — les
   * autres usages de `list()` (ex. `<select>` de formulaire) ont besoin du
   * catalogue entier et restent inchangés. `total` vient de l'en-tête
   * `X-Total-Count`, posé par le backend seulement quand `limite` est fourni
   * (voir `routes/produit.js`) — absent sinon, jamais recalculé ici.
   */
  listPagine(
    query: {
      q?: string;
      rayon?: string;
      listeReglementaire?: string;
      ordonnanceObligatoire?: boolean;
      indispensable?: boolean;
      page?: number;
      limite?: number;
    } = {},
  ): Observable<Page<Produit>> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);
    if (query.rayon) params = params.set('rayon', query.rayon);
    if (query.listeReglementaire) params = params.set('listeReglementaire', query.listeReglementaire);
    if (query.ordonnanceObligatoire !== undefined) params = params.set('ordonnanceObligatoire', String(query.ordonnanceObligatoire));
    if (query.indispensable !== undefined) params = params.set('indispensable', String(query.indispensable));
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<Produit[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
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
