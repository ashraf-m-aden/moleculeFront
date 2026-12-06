import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { Fournisseur, FournisseurInput } from 'core/types/Fournisseur';
import { RapportImport } from 'core/types/Import';

@Injectable({ providedIn: 'root' })
export class FournisseurService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/fournisseurs`;

  list(query: { q?: string } = {}): Observable<Fournisseur[]> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);

    return this.http.get<Fournisseur[]>(this.baseUrl, { params });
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
