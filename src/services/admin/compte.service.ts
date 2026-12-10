import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'environments/environment';
import { UserCreateInput, UserLoad, UserUpdateInput } from 'core/types/User';
import { Page } from 'core/types/Page';

@Injectable({ providedIn: 'root' })
export class CompteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  list(): Observable<UserLoad[]> {
    return this.http.get<UserLoad[]>(this.baseUrl);
  }

  /** Variante paginée pour l'écran de liste — voir ProduitService.listPagine pour le détail du contrat. */
  listPagine(query: { role?: string; enabled?: boolean; page?: number; limite?: number } = {}): Observable<Page<UserLoad>> {
    let params = new HttpParams();
    if (query.role) params = params.set('role', query.role);
    if (query.enabled !== undefined) params = params.set('enabled', String(query.enabled));
    params = params.set('page', String(query.page ?? 1));
    params = params.set('limite', String(query.limite ?? 50));

    return this.http.get<UserLoad[]>(this.baseUrl, { params, observe: 'response' }).pipe(
      map((reponse) => ({
        items: reponse.body ?? [],
        total: Number(reponse.headers.get('X-Total-Count') ?? reponse.body?.length ?? 0),
      })),
    );
  }

  get(id: string): Observable<UserLoad> {
    return this.http.get<UserLoad>(`${this.baseUrl}/${id}`);
  }

  create(input: UserCreateInput): Observable<UserLoad> {
    return this.http.post<UserLoad>(this.baseUrl, input);
  }

  update(id: string, input: UserUpdateInput): Observable<UserLoad> {
    return this.http.put<UserLoad>(`${this.baseUrl}/${id}`, input);
  }

  /** Désactivation (soft delete) — un compte désactivé ne peut plus se connecter. */
  disable(id: string): Observable<UserLoad> {
    return this.http.delete<UserLoad>(`${this.baseUrl}/${id}`);
  }

  enable(id: string): Observable<UserLoad> {
    return this.http.put<UserLoad>(`${this.baseUrl}/${id}`, { enabled: true });
  }
}
