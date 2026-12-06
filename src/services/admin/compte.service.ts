import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { UserCreateInput, UserLoad, UserUpdateInput } from 'core/types/User';

@Injectable({ providedIn: 'root' })
export class CompteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  list(): Observable<UserLoad[]> {
    return this.http.get<UserLoad[]>(this.baseUrl);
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
